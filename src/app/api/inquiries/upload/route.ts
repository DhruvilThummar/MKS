import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { MAX_ATTACHMENT_BYTES } from "@/lib/inquiries";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import {
  assertSameOrigin,
  detectImageMimeFromBytes,
  stripImageMetadata,
} from "@/lib/security";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

const BUCKET_NAME = "inquiry-attachments";

const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(request) ?? "anonymous";
  const rate = await checkRateLimit({
    scope: "inquiry_upload",
    ip,
    limit: 15,
    windowMs: 60 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload payload." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing image file." }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_ATTACHMENT_BYTES) {
    return NextResponse.json(
      { error: "Each reference image must be 5 MB or smaller." },
      { status: 400 },
    );
  }

  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(rawBytes);
  if (!detectedMime) {
    return NextResponse.json(
      { error: "Unsupported image format. Please upload JPG, PNG, WebP, or HEIC." },
      { status: 400 },
    );
  }

  const cleanBytes = stripImageMetadata(rawBytes, detectedMime);
  const ext = MIME_EXTENSIONS[detectedMime] ?? "bin";
  const storageKey = `inquiries/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Private attachment storage is not configured." },
      { status: 503 },
    );
  }

  // Ensure private bucket exists; upload via signed upload URL
  await supabase.storage
    .createBucket(BUCKET_NAME, { public: false, fileSizeLimit: MAX_ATTACHMENT_BYTES })
    .catch(() => {});

  const { data: signed, error: signError } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUploadUrl(storageKey);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Could not initialize private upload." },
      { status: 502 },
    );
  }

  const uploadRes = await fetch(signed.signedUrl, {
    method: "PUT",
    headers: {
      "Content-Type": detectedMime,
    },
    body: Buffer.from(cleanBytes),
  });

  if (!uploadRes.ok) {
    return NextResponse.json(
      { error: "Failed to store reference image." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    storageKey,
    mime: detectedMime,
    sizeBytes: cleanBytes.byteLength,
  });
}
