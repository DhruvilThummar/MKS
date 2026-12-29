"use client";

import { useRef, useState } from "react";
import { BUILT_IN_GALLERY_IMAGES } from "@/lib/image-utils";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function AdminImageField({
  label,
  value,
  defaultValue,
  onChange,
  name,
  placeholder = "https://... or /images/...",
  aspectClass = "aspect-square",
}: {
  label?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (nextUrl: string) => void;
  name?: string;
  placeholder?: string;
  aspectClass?: string;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadingRef = useRef(false);
  const [retryFile, setRetryFile] = useState<File | null>(null);
  const [internalValue, setInternalValue] = useState(defaultValue ?? "");
  const currentValue = value !== undefined ? value : internalValue;
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showGallery, setShowGallery] = useState(false);

  function updateValue(nextUrl: string) {
    if (value === undefined) {
      setInternalValue(nextUrl);
    }
    onChange?.(nextUrl);
  }

  async function uploadImageFile(file: File) {
    if (uploadingRef.current) return;
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      setUploadError("Image must be between 1 byte and 5 MB.");
      return;
    }
    if (file.type && !ALLOWED_UPLOAD_TYPES.has(file.type)) {
      setUploadError("Unsupported image format. Use JPG, PNG, WebP, or AVIF.");
      return;
    }
    setRetryFile(file);
    uploadingRef.current = true;
    setUploading(true);
    setUploadError(null);

    try {
      // 1. Try signed Cloudinary upload if configured
      const signRes = await fetch("/api/admin/upload", { method: "POST" });
      if (signRes.ok) {
        const { cloudName, apiKey, timestamp, folder, allowedFormats, signature } =
          (await signRes.json()) as {
            cloudName: string;
            apiKey: string;
            timestamp: number;
            folder: string;
            allowedFormats?: string;
            signature: string;
          };

        const cloudForm = new FormData();
        cloudForm.append("file", file);
        cloudForm.append("api_key", apiKey);
        cloudForm.append("timestamp", String(timestamp));
        cloudForm.append("folder", folder);
        if (allowedFormats) {
          cloudForm.append("allowed_formats", allowedFormats);
        }
        cloudForm.append("signature", signature);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          { method: "POST", body: cloudForm },
        );
        if (!cloudRes.ok) {
          throw new Error("Cloudinary upload failed.");
        }
        const cloudData = (await cloudRes.json()) as { secure_url?: string };
        if (cloudData.secure_url) {
          updateValue(cloudData.secure_url);
          return;
        }
      }

      // 2. Fallback to local server upload (/public/uploads)
      const localForm = new FormData();
      localForm.append("file", file);
      const localRes = await fetch("/api/admin/upload/local", {
        method: "POST",
        body: localForm,
      });
      const localData = (await localRes.json()) as {
        url?: string;
        error?: string;
      };
      if (!localRes.ok || !localData.url) {
        throw new Error(localData.error ?? "Upload failed.");
      }
      updateValue(localData.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void uploadImageFile(file);
  }

  return (
    <div className="space-y-2 text-xs">
      {label && <span className="block font-medium text-text">{label}</span>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`relative w-20 shrink-0 overflow-hidden border border-border bg-surface-alt ${aspectClass}`}
        >
          {currentValue ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentValue}
              alt={label ?? "Preview"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] text-text-muted">
              No img
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            type="text"
            name={name}
            placeholder={placeholder}
            value={currentValue}
            onChange={(e) => updateValue(e.target.value)}
            className="min-h-10 w-full border border-border bg-bg px-3 text-sm text-text"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-8 border border-text bg-bg px-3 text-[11px] font-medium text-text hover:bg-text hover:text-white disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Upload File"}
            </button>
            <button
              type="button"
              onClick={() => setShowGallery((prev) => !prev)}
              className="min-h-8 border border-border bg-surface-alt px-3 text-[11px] font-medium text-text hover:border-text"
            >
              {showGallery ? "Hide Gallery" : "Choose Built-In"}
            </button>
            {currentValue && (
              <button
                type="button"
                onClick={() => updateValue("")}
                className="text-[11px] text-text-muted underline hover:text-text"
              >
                Clear
              </button>
            )}
          </div>

          {uploadError && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-danger" role="alert">
              <span>{uploadError}</span>
              {retryFile && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => void uploadImageFile(retryFile)}
                  className="underline font-medium text-text hover:opacity-80"
                >
                  Retry upload
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {showGallery && (
        <div className="grid grid-cols-3 gap-2 border border-border bg-surface-alt p-2.5 sm:grid-cols-6">
          {BUILT_IN_GALLERY_IMAGES.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => {
                updateValue(item.url);
                setShowGallery(false);
              }}
              className={`group flex flex-col border p-1 text-left transition-colors ${
                currentValue === item.url
                  ? "border-text bg-bg"
                  : "border-border bg-bg hover:border-text"
              }`}
            >
              <div className="aspect-square w-full overflow-hidden bg-surface-alt">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.label}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="mt-1 truncate text-[10px] text-text">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
