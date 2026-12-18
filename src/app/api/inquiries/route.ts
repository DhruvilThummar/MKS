import { NextRequest, NextResponse } from "next/server";
import { sendBespokeInquiryEmails } from "@/lib/email";
import { bespokeInquirySchema } from "@/lib/inquiries";
import { getPrismaClient } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import { assertSameOrigin, sanitizePlainText } from "@/lib/security";
import { getSiteSettings } from "@/lib/settings";

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      ...(ip !== "anonymous" ? { remoteip: ip } : {}),
    });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request) ?? "anonymous";
  const rate = await checkRateLimit({
    scope: "inquiry_submit",
    ip,
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Submission limit reached. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = bespokeInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please check the form fields.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const input = parsed.data;

  // Honeypot check: quietly reject spam bots
  if (input.website && input.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const turnstileOk = await verifyTurnstile(input.turnstileToken ?? "", ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: "Verification check failed. Please try again." },
      { status: 400 },
    );
  }

  const prisma = getPrismaClient();
  if (!prisma) {
    return NextResponse.json(
      { error: "Inquiry storage is not configured." },
      { status: 503 },
    );
  }

  const settings = await getSiteSettings();

  const cleanName = sanitizePlainText(input.name);
  const cleanEmail = sanitizePlainText(input.email);
  const cleanCountry = input.country ? sanitizePlainText(input.country) : null;
  const cleanJewelryType = sanitizePlainText(input.jewelryType);
  const cleanBudget = input.budgetRange ? sanitizePlainText(input.budgetRange) : null;
  const cleanMaterial = input.material ? sanitizePlainText(input.material) : null;
  const cleanDescription = sanitizePlainText(input.description);

  const created = await prisma.inquiry.create({
    data: {
      name: cleanName,
      email: cleanEmail,
      country: cleanCountry,
      jewelryType: cleanJewelryType,
      budgetRange: cleanBudget,
      material: cleanMaterial,
      description: cleanDescription,
      status: "NEW",
      consentAt: new Date(),
      consentVersion: "1.0",
      attachments: {
        create: input.attachments.map((att) => ({
          storageKey: att.storageKey,
          mime: att.mime,
          sizeBytes: att.sizeBytes,
        })),
      },
    },
    select: { id: true },
  });

  await sendBespokeInquiryEmails({
    inquiryId: created.id,
    name: cleanName,
    email: cleanEmail,
    country: cleanCountry,
    jewelryType: cleanJewelryType,
    budgetRange: cleanBudget,
    material: cleanMaterial,
    description: cleanDescription,
    attachmentCount: input.attachments.length,
    responseTime: settings.bespokeResponseTime,
    ownerEmail: settings.contactEmail,
    brandName: settings.brandName,
  });

  return NextResponse.json({
    ok: true,
    inquiryId: created.id,
    responseTime: settings.bespokeResponseTime,
  });
}
