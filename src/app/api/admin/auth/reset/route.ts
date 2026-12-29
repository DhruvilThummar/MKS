import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/local-admin-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import { consumeSingleUseResetToken } from "@/lib/reset-tokens";
import { assertSameOrigin } from "@/lib/security";
import { getSiteUrl } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestResetSchema = z.object({
  action: z.literal("request"),
  email: z.string().email().max(255),
});

const completeResetSchema = z.object({
  action: z.literal("complete"),
  token: z.string().min(16).max(1024).optional(),
  newPassword: z.string().min(12).max(128),
});

function getResetSecret(): string | null {
  const configured =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.DRAFT_PREVIEW_SECRET ||
    process.env.RATE_LIMIT_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  return process.env.NODE_ENV !== "production"
    ? "mks-local-dev-reset-token-secret"
    : null;
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIp(request) ?? "anonymous";
  const rate = await checkRateLimit({
    scope: "admin_password_reset",
    ip,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please try again in 15 minutes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const body = await request.json().catch(() => null);
  const reqParsed = requestResetSchema.safeParse(body);

  if (reqParsed.success) {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase.auth
          .resetPasswordForEmail(reqParsed.data.email, {
            redirectTo: `${getSiteUrl()}/admin/reset-password`,
          })
          .catch(() => {});
      }
    }
    const res = NextResponse.json({
      ok: true,
      message:
        "If this admin account supports email recovery, a single-use reset link has been sent.",
    });
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  const completeParsed = completeResetSchema.safeParse(body);
  if (!completeParsed.success) {
    return NextResponse.json(
      { error: completeParsed.error.issues[0]?.message ?? "Invalid reset payload." },
      { status: 400 },
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: "Auth unavailable." }, { status: 503 });
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Recovery session expired or already used. Request a new reset link." },
        { status: 401 },
      );
    }
    const { error } = await supabase.auth.updateUser({
      password: completeParsed.data.newPassword,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await supabase.auth.signOut({ scope: "global" }).catch(() => {});
    const res = NextResponse.json({
      ok: true,
      message: "Password updated and prior sessions invalidated. Please sign in.",
    });
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  const secret = getResetSecret();
  if (!secret || !completeParsed.data.token) {
    return NextResponse.json(
      { error: "Single-use reset token is missing or unavailable." },
      { status: 400 },
    );
  }

  const consumed = await consumeSingleUseResetToken(
    completeParsed.data.token,
    secret,
  );
  if (!consumed) {
    return NextResponse.json(
      { error: "This reset link is invalid, expired, or has already been used." },
      { status: 400 },
    );
  }

  const res = NextResponse.json({
    ok: true,
    message:
      "Reset link verified once and consumed. Update ADMIN_PASSWORD in environment variables to complete standalone rotation.",
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
