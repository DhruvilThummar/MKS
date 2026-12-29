import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/admin-auth";
import {
  createLocalAdminToken,
  isSupabaseConfigured,
  LOCAL_ADMIN_COOKIE,
  revokeLocalAdminTokenId,
  verifyLocalAdminCredentials,
  verifyLocalAdminToken,
} from "@/lib/local-admin-auth";
import { getPrismaClient } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import { assertSameOrigin } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request) ?? "anonymous";
  const rate = await checkRateLimit({
    scope: "admin_login",
    ip,
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Try again in 15 minutes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  // Standalone local admin login when Supabase is not configured
  if (!isSupabaseConfigured()) {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;
    const email = body?.email ?? "";
    const password = body?.password ?? "";

    const normalizedEmail = email.trim().toLowerCase().slice(0, 200);
    if (normalizedEmail) {
      const emailRate = await checkRateLimit({
        scope: "admin_login_email",
        ip: normalizedEmail,
        limit: 10,
        windowMs: 15 * 60 * 1000,
      });
      if (!emailRate.allowed) {
        return NextResponse.json(
          { error: "Too many authentication attempts for this account. Try again in 15 minutes." },
          { status: 429, headers: { "Retry-After": String(emailRate.retryAfterSeconds) } },
        );
      }
    }

    const verified = verifyLocalAdminCredentials(email, password);
    if (!verified.ok) {
      return NextResponse.json({ error: verified.error }, { status: 401 });
    }

    const token = await createLocalAdminToken(verified.email, verified.role);
    if (!token) {
      return NextResponse.json(
        { error: "Admin session secret is not configured." },
        { status: 503 },
      );
    }

    const response = NextResponse.json({ ok: true, role: verified.role });
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(LOCAL_ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    response.cookies.set("mks_admin_session_at", String(Date.now()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return response;
  }

  const supabase = await createSupabaseServerClient();
  const prisma = getPrismaClient();
  if (!supabase || !prisma) {
    return NextResponse.json({ error: "Auth is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal || aal.currentLevel !== "aal2") {
    return NextResponse.json({ error: "MFA verification required." }, { status: 403 });
  }

  const adminUser = await prisma.adminUser.findUnique({ where: { id: user.id } });
  if (!adminUser) {
    return NextResponse.json({ error: "User is not an authorized admin." }, { status: 403 });
  }

  await recordAuditLog({
    userId: user.id,
    action: "LOGIN",
    entity: "AdminUser",
    entityId: user.id,
    diff: { role: adminUser.role },
  });

  const response = NextResponse.json({ ok: true, role: adminUser.role });
  response.cookies.set("mks_admin_session_at", String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const localToken = request.cookies.get(LOCAL_ADMIN_COOKIE)?.value;
  if (localToken) {
    const parsed = await verifyLocalAdminToken(localToken);
    if (parsed?.jti) {
      revokeLocalAdminTokenId(parsed.jti, parsed.exp);
    }
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut().catch(() => {});
  }

  const response = NextResponse.json({ ok: true });
  response.headers.set("Cache-Control", "no-store");
  response.cookies.delete(LOCAL_ADMIN_COOKIE);
  response.cookies.delete("mks_admin_session_at");
  return response;
}
