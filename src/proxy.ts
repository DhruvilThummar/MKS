import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  createLocalAdminToken,
  isSupabaseConfigured,
  LOCAL_ADMIN_COOKIE,
  revokeLocalAdminTokenId,
  shouldRotateLocalAdminToken,
  verifyLocalAdminToken,
} from "@/lib/local-admin-auth";

const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (process.env.NODE_ENV === "production") {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      ?.toLowerCase();
    const hostname =
      request.headers.get("host")?.split(":")[0]?.toLowerCase() ?? "";
    const isLocalHost =
      hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
    if (forwardedProto === "http" && !isLocalHost) {
      const httpsUrl = request.nextUrl.clone();
      httpsUrl.protocol = "https:";
      return NextResponse.redirect(httpsUrl, 308);
    }
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }

  if (!pathname.startsWith("/admin")) {
    return response;
  }

  const isLoginRoute = pathname === "/admin/login" || pathname === "/admin/reset-password";

  // Standalone local admin auth when Supabase is not configured
  if (!isSupabaseConfigured()) {
    const token = request.cookies.get(LOCAL_ADMIN_COOKIE)?.value;
    const localSession = await verifyLocalAdminToken(token);

    if (isLoginRoute) {
      if (localSession) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return response;
    }

    if (!localSession) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    if (shouldRotateLocalAdminToken(localSession)) {
      const rotated = await createLocalAdminToken(
        localSession.email,
        localSession.role,
      );
      if (rotated) {
        revokeLocalAdminTokenId(localSession.jti, localSession.exp);
        response.cookies.set(LOCAL_ADMIN_COOKIE, rotated, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 8 * 60 * 60,
        });
      }
    }

    return response;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  let supabaseResponse = response;
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        supabaseResponse.headers.set("X-Robots-Tag", "noindex, nofollow");
        supabaseResponse.headers.set("Cache-Control", "no-store");
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) {
          supabaseResponse.headers.set(key, value);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isLoginRoute) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (user && !isLoginRoute) {
    const startedAtRaw = request.cookies.get("mks_admin_session_at")?.value;
    if (startedAtRaw) {
      const startedAt = Number(startedAtRaw);
      if (Number.isFinite(startedAt) && Date.now() - startedAt > SESSION_MAX_AGE_MS) {
        await supabase.auth.signOut();
        const expired = NextResponse.redirect(new URL("/admin/login?error=session_expired", request.url));
        expired.cookies.delete("mks_admin_session_at");
        return expired;
      }
    }

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!aal || aal.currentLevel !== "aal2") {
      return NextResponse.redirect(new URL("/admin/login?mfa=required", request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
