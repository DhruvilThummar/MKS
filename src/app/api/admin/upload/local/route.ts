import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { storeUploadedImage } from "@/lib/object-storage";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/redirect-analytics";
import {
  assertSameOrigin,
  detectImageMimeFromBytes,
  stripImageMetadata,
} from "@/lib/security";

const MAX_BYTES = 5 * 1024 * 1024;

function isAvifBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  return (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70 &&
    bytes[8] === 0x61 &&
    bytes[9] === 0x76 &&
    bytes[10] === 0x69 &&
    bytes[11] === 0x66
  );
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const session = await requireAdminApi("EDITOR");
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request) ?? session.userId;
  const rate = await checkRateLimit({
    scope: "admin_upload_local",
    ip,
    limit: 40,
    windowMs: 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file provided." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 5 MB." },
      { status: 400 },
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(buffer);
  const mimeToExt = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  } as const;
  let ext: "jpg" | "png" | "webp" | "avif" | null =
    detectedMime && detectedMime !== "image/heic" ? mimeToExt[detectedMime] : null;
  if (!ext && isAvifBytes(buffer)) {
    ext = "avif";
  }
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported image format. Use JPG, PNG, WebP, or AVIF." },
      { status: 400 },
    );
  }

  const cleanBytes =
    detectedMime && detectedMime !== "image/heic"
      ? stripImageMetadata(buffer, detectedMime)
      : buffer;

  const mimeByExt = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    avif: "image/avif",
  } as const;
  const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;

  try {
    const stored = await storeUploadedImage({
      filename,
      contentType: mimeByExt[ext],
      bytes: cleanBytes,
    });
    return NextResponse.json({ url: stored.url, provider: stored.provider });
  } catch {
    return NextResponse.json(
      {
        error:
          "Server storage is read-only. Configure BLOB_READ_WRITE_TOKEN, Cloudinary credentials, or paste an HTTPS image URL.",
      },
      { status: 503 },
    );
  }
}
