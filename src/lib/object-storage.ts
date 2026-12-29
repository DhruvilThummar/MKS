import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type StoredObjectResult = {
  url: string;
  provider: "vercel-blob" | "cloudinary" | "local";
};

function sanitizeObjectFilename(filename: string): string {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 120);
}

/**
 * Stores uploaded assets in managed object storage when configured (Vercel Blob first,
 * then Cloudinary server upload), falling back to local `/public/uploads/` in dev.
 */
export async function storeUploadedImage(options: {
  filename: string;
  contentType: string;
  bytes: Uint8Array;
}): Promise<StoredObjectResult> {
  const safeName = sanitizeObjectFilename(options.filename);

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    const pathname = `mks-uploads/${safeName}`;
    const res = await fetch(`https://blob.vercel-storage.com/${pathname}`, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${blobToken}`,
        "x-content-type": options.contentType,
        "x-add-random-suffix": "0",
        "x-cache-control-max-age": "31536000",
      },
      body: Buffer.from(options.bytes),
    });
    if (!res.ok) {
      throw new Error(`Vercel Blob upload failed (HTTP ${res.status}).`);
    }
    const payload = (await res.json()) as { url?: string };
    if (!payload.url) {
      throw new Error("Vercel Blob upload did not return an asset URL.");
    }
    return { url: payload.url, provider: "vercel-blob" };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "mks-fine-jewelry";
    const signature = createHash("sha1")
      .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
      .digest("hex");

    const form = new FormData();
    form.append(
      "file",
      new Blob([Buffer.from(options.bytes)], { type: options.contentType }),
      safeName,
    );
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("folder", folder);
    form.append("signature", signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      throw new Error(`Cloudinary upload failed (HTTP ${res.status}).`);
    }
    const payload = (await res.json()) as { secure_url?: string };
    if (!payload.secure_url) {
      throw new Error("Cloudinary upload did not return a secure URL.");
    }
    return { url: payload.secure_url, provider: "cloudinary" };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(path.join(uploadsDir, safeName), options.bytes);
  return { url: `/uploads/${safeName}`, provider: "local" };
}
