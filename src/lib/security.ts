import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export type AllowedUploadMime = "image/jpeg" | "image/png" | "image/webp" | "image/heic";

/**
 * Verifies same-origin requests on mutating endpoints for CSRF protection.
 */
export function assertSameOrigin(request: NextRequest | Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin) {
    // Non-browser or same-site fetch without Origin: require Sec-Fetch-Site when present
    const secFetchSite = request.headers.get("sec-fetch-site");
    if (!secFetchSite) return true;
    return secFetchSite === "same-origin" || secFetchSite === "none";
  }

  if (!host) return false;
  try {
    const originUrl = new URL(origin);
    return originUrl.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

export function sanitizePlainText(value: string): string {
  return value
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

/**
 * Signs an expiring HMAC token for draft product preview links.
 */
export function createDraftPreviewToken(
  slug: string,
  secret: string,
  ttlSeconds = 3600,
  nowMs = Date.now(),
): string {
  const exp = Math.floor(nowMs / 1000) + ttlSeconds;
  const payload = `${slug}.${exp}`;
  const sig = createHmac("sha256", secret).update(payload).digest("hex");
  return `${exp}.${sig}`;
}

export function verifyDraftPreviewToken(
  token: string,
  slug: string,
  secret: string,
  nowMs = Date.now(),
): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [expRaw, sig] = parts;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Math.floor(nowMs / 1000)) {
    return false;
  }
  const expected = createHmac("sha256", secret).update(`${slug}.${exp}`).digest("hex");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * Inspects file magic bytes to verify actual image format rather than trusting filename/Content-Type.
 */
export function detectImageMimeFromBytes(bytes: Uint8Array): AllowedUploadMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // HEIC / HEIF ISO BMFF: ....ftypheic / ftypheix / ftyphevc / ftypmif1
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === "heic" || brand === "heix" || brand === "hevc" || brand === "mif1") {
      return "image/heic";
    }
  }

  return null;
}

/**
 * Strips EXIF / GPS / XMP / comment metadata segments from JPEG and PNG images.
 * Returns a clean buffer without modifying pixel data.
 */
export function stripImageMetadata(bytes: Uint8Array, mime: AllowedUploadMime): Uint8Array {
  if (mime === "image/jpeg") {
    return stripJpegMetadata(bytes);
  }
  if (mime === "image/png") {
    return stripPngMetadata(bytes);
  }
  if (mime === "image/webp") {
    return stripWebpMetadata(bytes);
  }
  return bytes;
}

function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const chunks: Uint8Array[] = [bytes.slice(0, 2)];
  let offset = 2;

  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];

    // Start of Scan (0xDA) or EOI (0xD9): copy remainder verbatim
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(bytes.slice(offset));
      break;
    }

    // Standalone markers without length
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(bytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }

    const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (segmentLength < 2 || offset + 2 + segmentLength > bytes.length) {
      chunks.push(bytes.slice(offset));
      break;
    }

    // Drop APP1 (EXIF/XMP/GPS), APP2 (ICC/FPXR unless needed), APP12, APP13 (IPTC), COM (0xFE)
    const isMetadataMarker =
      marker === 0xe1 ||
      marker === 0xec ||
      marker === 0xed ||
      marker === 0xfe;

    if (!isMetadataMarker) {
      chunks.push(bytes.slice(offset, offset + 2 + segmentLength));
    }

    offset += 2 + segmentLength;
  }

  return concatUint8Arrays(chunks);
}

function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 8) return bytes;
  const chunks: Uint8Array[] = [bytes.slice(0, 8)];
  let offset = 8;

  while (offset + 12 <= bytes.length) {
    const length =
      ((bytes[offset] << 24) >>> 0) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3];
    const totalLength = 12 + length;
    if (offset + totalLength > bytes.length) {
      chunks.push(bytes.slice(offset));
      break;
    }

    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    );

    const dropTypes = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);
    if (!dropTypes.has(type)) {
      chunks.push(bytes.slice(offset, offset + totalLength));
    }

    offset += totalLength;
    if (type === "IEND") break;
  }

  return concatUint8Arrays(chunks);
}

function stripWebpMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 12) return bytes;
  const keptChunks: Uint8Array[] = [];
  let offset = 12;

  while (offset + 8 <= bytes.length) {
    const fourcc = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    const size =
      bytes[offset + 4] |
      (bytes[offset + 5] << 8) |
      (bytes[offset + 6] << 16) |
      ((bytes[offset + 7] << 24) >>> 0);
    const paddedSize = size + (size % 2);
    const total = 8 + paddedSize;
    if (offset + total > bytes.length) {
      keptChunks.push(bytes.slice(offset));
      break;
    }

    if (fourcc !== "EXIF" && fourcc !== "XMP ") {
      keptChunks.push(bytes.slice(offset, offset + total));
    }
    offset += total;
  }

  const body = concatUint8Arrays(keptChunks);
  const riffSize = 4 + body.length;
  const header = new Uint8Array(12);
  header.set(bytes.slice(0, 4), 0); // RIFF
  header[4] = riffSize & 0xff;
  header[5] = (riffSize >> 8) & 0xff;
  header[6] = (riffSize >> 16) & 0xff;
  header[7] = (riffSize >> 24) & 0xff;
  header.set(bytes.slice(8, 12), 8); // WEBP
  return concatUint8Arrays([header, body]);
}

function concatUint8Arrays(parts: Uint8Array[]): Uint8Array {
  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/**
 * Neutralizes CSV formula injection triggers and escapes RFC 4180 delimiters.
 */
export function sanitizeCsvCell(value: string | number): string {
  let raw = String(value);
  if (/^[\t\r ]*[=+\-@]|^[\t\r]/.test(raw)) {
    raw = `'${raw}`;
  }
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}
