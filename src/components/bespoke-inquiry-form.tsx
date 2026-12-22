"use client";

import Link from "next/link";
import Script from "next/script";
import { useState } from "react";
import {
  BUDGET_RANGES,
  ISO_COUNTRIES,
  JEWELRY_TYPES,
  MAX_ATTACHMENT_BYTES,
  MAX_INQUIRY_ATTACHMENTS,
  PREFERRED_MATERIALS,
} from "@/lib/inquiries";

type UploadedAttachment = {
  name: string;
  storageKey: string;
  mime: "image/jpeg" | "image/png" | "image/webp" | "image/heic";
  sizeBytes: number;
};

const fieldClass =
  "mt-2 min-h-11 w-full border border-border bg-bg px-3.5 py-2.5 text-sm text-text focus:border-text focus:outline-none";

export function BespokeInquiryForm({
  responseTime,
  turnstileSiteKey,
}: {
  responseTime: string;
  turnstileSiteKey?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [jewelryType, setJewelryType] = useState<string>(JEWELRY_TYPES[0]);
  const [budgetRange, setBudgetRange] = useState("");
  const [material, setMaterial] = useState("");
  const [description, setDescription] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    if (attachments.length + files.length > MAX_INQUIRY_ATTACHMENTS) {
      setError(`You may upload up to ${MAX_INQUIRY_ATTACHMENTS} reference images.`);
      return;
    }

    setError(null);
    setUploading(true);
    try {
      for (const file of files) {
        if (file.size > MAX_ATTACHMENT_BYTES) {
          throw new Error(`${file.name} exceeds the 5 MB limit.`);
        }
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/inquiries/upload", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as {
          error?: string;
          storageKey?: string;
          mime?: UploadedAttachment["mime"];
          sizeBytes?: number;
        };
        if (!res.ok || !data.storageKey || !data.mime || !data.sizeBytes) {
          throw new Error(data.error || `Could not upload ${file.name}.`);
        }
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            storageKey: data.storageKey!,
            mime: data.mime!,
            sizeBytes: data.sizeBytes!,
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (description.trim().length < 20) {
      setError("Please describe your design idea in at least 20 characters.");
      return;
    }
    if (!privacyConsent) {
      setError("Please confirm the Privacy Policy consent checkbox.");
      return;
    }

    const turnstileInput = event.currentTarget.elements.namedItem(
      "cf-turnstile-response",
    ) as HTMLInputElement | null;

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          country,
          jewelryType,
          budgetRange,
          material,
          description,
          privacyConsent: true,
          attachments: attachments.map((item) => ({
            storageKey: item.storageKey,
            mime: item.mime,
            sizeBytes: item.sizeBytes,
          })),
          website,
          turnstileToken: turnstileInput?.value ?? "",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Unable to send your inquiry.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="border border-border bg-surface-alt p-8">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-muted">
          Inquiry Received
        </p>
        <h3 className="mt-3 font-serif text-3xl">Thank you, {name}.</h3>
        <p className="mt-4 text-sm leading-6 text-text-muted">
          Your bespoke design inquiry has been received. We will review your notes
          and reply {responseTime}. Submitting an inquiry is not an order or payment commitment.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 border border-border bg-bg p-4 sm:space-y-6 sm:p-8" noValidate>
      {turnstileSiteKey && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
        />
      )}

      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-xs font-medium text-text">
          Full name <span aria-hidden="true">*</span>
          <input
            type="text"
            required
            maxLength={100}
            className={fieldClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        <label className="block text-xs font-medium text-text">
          Email <span aria-hidden="true">*</span>
          <input
            type="email"
            required
            className={fieldClass}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-xs font-medium text-text">
          Country
          <select
            className={fieldClass}
            value={country}
            onChange={(event) => setCountry(event.target.value)}
          >
            <option value="">Select country (optional)</option>
            {ISO_COUNTRIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-text">
          Jewelry type <span aria-hidden="true">*</span>
          <select
            required
            className={fieldClass}
            value={jewelryType}
            onChange={(event) => setJewelryType(event.target.value)}
          >
            {JEWELRY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-xs font-medium text-text">
          Budget range
          <select
            className={fieldClass}
            value={budgetRange}
            onChange={(event) => setBudgetRange(event.target.value)}
          >
            <option value="">Select range (optional)</option>
            {BUDGET_RANGES.map((range) => (
              <option key={range} value={range}>
                {range}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-medium text-text">
          Preferred material
          <select
            className={fieldClass}
            value={material}
            onChange={(event) => setMaterial(event.target.value)}
          >
            <option value="">Select material (optional)</option>
            {PREFERRED_MATERIALS.map((mat) => (
              <option key={mat} value={mat}>
                {mat}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <label className="block text-xs font-medium text-text">
          Design description <span aria-hidden="true">*</span>
          <textarea
            required
            minLength={20}
            maxLength={2000}
            rows={5}
            placeholder="Share your idea, preferred proportions, stones, engraving, or timeline..."
            className={fieldClass}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <p className="mt-1.5 text-xs text-text-muted">
          {description.length} / 2000 characters (minimum 20)
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-text">
          Reference images (up to 3 · JPG, PNG, WebP, HEIC · max 5 MB each)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,.heic"
            multiple
            disabled={uploading || attachments.length >= MAX_INQUIRY_ATTACHMENTS}
            onChange={handleFileChange}
            className="mt-2 block w-full text-xs text-text-muted file:mr-4 file:min-h-10 file:border file:border-border file:bg-surface-alt file:px-4 file:text-xs file:font-medium file:text-text"
          />
        </label>
        {uploading && (
          <p className="mt-2 text-xs text-text-muted">Uploading privately...</p>
        )}
        {attachments.length > 0 && (
          <ul className="mt-3 space-y-2 text-xs">
            {attachments.map((att, index) => (
              <li
                key={att.storageKey}
                className="flex items-center justify-between border border-border bg-surface-alt px-3 py-2"
              >
                <span className="truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((_, i) => i !== index))
                  }
                  className="ml-3 underline underline-offset-4"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="flex items-start gap-3 text-xs leading-5 text-text-muted">
        <input
          type="checkbox"
          required
          checked={privacyConsent}
          onChange={(event) => setPrivacyConsent(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-text"
        />
        <span>
          I consent to MKS Fine Jewelry processing my inquiry and uploaded
          reference images to respond to my request in accordance with the{" "}
          <Link href="/privacy-policy" className="text-text underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      {turnstileSiteKey && (
        <div className="cf-turnstile" data-sitekey={turnstileSiteKey} />
      )}

      {error && (
        <p role="alert" className="border border-text bg-surface-alt px-4 py-3 text-xs text-text">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="inline-flex min-h-12 items-center justify-center bg-text px-7 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Sending inquiry..." : "Submit Bespoke Inquiry"}
        </button>
        <p className="text-xs text-text-muted">
          An inquiry is not an order or a payment commitment. We reply {responseTime}.
        </p>
      </div>
    </form>
  );
}
