"use client";

import type { SocialLink, SocialPlatform } from "@/lib/settings";
import { SocialIcon } from "../social-icons";

const PLATFORM_PRESETS: Array<{
  platform: SocialPlatform;
  label: string;
  defaultHandle: string;
  placeholderUrl: string;
}> = [
  {
    platform: "instagram",
    label: "Instagram",
    defaultHandle: "@mksfinejewelry",
    placeholderUrl: "https://www.instagram.com/mksfinejewelry/",
  },
  {
    platform: "pinterest",
    label: "Pinterest",
    defaultHandle: "@mksfinejewelry",
    placeholderUrl: "https://www.pinterest.com/mksfinejewelry/",
  },
  {
    platform: "facebook",
    label: "Facebook",
    defaultHandle: "MKS Fine Jewelry",
    placeholderUrl: "https://www.facebook.com/mksfinejewelry/",
  },
  {
    platform: "tiktok",
    label: "TikTok",
    defaultHandle: "@mksfinejewelry",
    placeholderUrl: "https://www.tiktok.com/@mksfinejewelry",
  },
  {
    platform: "youtube",
    label: "YouTube",
    defaultHandle: "MKS Fine Jewelry",
    placeholderUrl: "https://www.youtube.com/@mksfinejewelry",
  },
  {
    platform: "x",
    label: "X / Twitter",
    defaultHandle: "@mksfinejewelry",
    placeholderUrl: "https://x.com/mksfinejewelry",
  },
  {
    platform: "threads",
    label: "Threads",
    defaultHandle: "@mksfinejewelry",
    placeholderUrl: "https://www.threads.net/@mksfinejewelry",
  },
  {
    platform: "whatsapp",
    label: "WhatsApp",
    defaultHandle: "MKS Concierge",
    placeholderUrl: "https://wa.me/",
  },
  {
    platform: "linkedin",
    label: "LinkedIn",
    defaultHandle: "MKS Fine Jewelry",
    placeholderUrl: "https://www.linkedin.com/company/mks-fine-jewelry/",
  },
  {
    platform: "etsy",
    label: "Etsy Shop",
    defaultHandle: "MKS on Etsy",
    placeholderUrl: "https://www.etsy.com/shop/",
  },
  {
    platform: "custom",
    label: "Custom Channel",
    defaultHandle: "@mksfinejewelry",
    placeholderUrl: "https://",
  },
];

const inputClass =
  "mt-1 min-h-9 w-full border border-border bg-bg px-3 text-sm text-text";

function nextSocialId(platform: SocialPlatform, existing: SocialLink[]): string {
  const existingIds = new Set(existing.map((item) => item.id));
  let suffix = existing.length + 1;
  while (existingIds.has(`social-${platform}-${suffix}`)) {
    suffix += 1;
  }
  return `social-${platform}-${suffix}`;
}

export function SocialLinksEditor({
  links,
  onChange,
}: {
  links: SocialLink[];
  onChange: (nextLinks: SocialLink[]) => void;
}) {
  function updateItem(index: number, patch: Partial<SocialLink>) {
    const next = [...links];
    const current = next[index];
    if (!current) return;
    next[index] = { ...current, ...patch };
    onChange(next);
  }

  function addPreset(platform: SocialPlatform) {
    if (links.length >= 16) return;
    const preset =
      PLATFORM_PRESETS.find((item) => item.platform === platform) ??
      PLATFORM_PRESETS[PLATFORM_PRESETS.length - 1];
    onChange([
      ...links,
      {
        id: nextSocialId(platform, links),
        platform: preset.platform,
        label: preset.label,
        handle: preset.defaultHandle,
        url: preset.placeholderUrl,
        enabled: true,
      },
    ]);
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-text-muted">
          Quick Add Channel:
        </span>
        {PLATFORM_PRESETS.map((preset) => (
          <button
            key={preset.platform}
            type="button"
            disabled={links.length >= 16}
            onClick={() => addPreset(preset.platform)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 border border-border bg-bg px-2.5 text-[11px] font-medium text-text transition-colors hover:border-text disabled:opacity-40"
          >
            <SocialIcon platform={preset.platform} className="size-3.5" />+{" "}
            {preset.label}
          </button>
        ))}
      </div>

      {links.length === 0 ? (
        <p className="border border-dashed border-border p-4 text-xs text-text-muted">
          No social media channels configured yet. Use a Quick Add button above to add Instagram, Pinterest, Facebook, or another channel.
        </p>
      ) : (
        <div className="space-y-3">
          {links.map((item, idx) => (
            <div
              key={item.id}
              className="space-y-3 border border-border bg-surface-alt p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <SocialIcon platform={item.platform} className="size-4 text-text" />
                  <span className="font-medium text-text">
                    {item.label || "Social Channel"}
                  </span>
                  <label className="ml-2 inline-flex cursor-pointer items-center gap-1.5 font-medium">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={(e) =>
                        updateItem(idx, { enabled: e.target.checked })
                      }
                      className="size-4 accent-text"
                    />
                    Show on storefront
                  </label>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    className="min-h-7 cursor-pointer border border-border bg-bg px-2 disabled:opacity-35"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === links.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    className="min-h-7 cursor-pointer border border-border bg-bg px-2 disabled:opacity-35"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange(links.filter((_, itemIndex) => itemIndex !== idx))
                    }
                    className="min-h-7 cursor-pointer border border-border bg-bg px-2.5 text-red-700 hover:border-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block font-medium">
                  Platform Icon
                  <select
                    value={item.platform}
                    onChange={(e) =>
                      updateItem(idx, {
                        platform: e.target.value as SocialPlatform,
                      })
                    }
                    className={inputClass}
                  >
                    {PLATFORM_PRESETS.map((preset) => (
                      <option key={preset.platform} value={preset.platform}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block font-medium">
                  Display Name *
                  <input
                    type="text"
                    required
                    value={item.label}
                    onChange={(e) =>
                      updateItem(idx, { label: e.target.value })
                    }
                    placeholder="e.g. Pinterest"
                    className={inputClass}
                  />
                </label>

                <label className="block font-medium">
                  Handle / Caption
                  <input
                    type="text"
                    value={item.handle}
                    onChange={(e) =>
                      updateItem(idx, { handle: e.target.value })
                    }
                    placeholder="e.g. @mksfinejewelry"
                    className={inputClass}
                  />
                </label>

                <label className="block font-medium">
                  Profile URL
                  <input
                    type="url"
                    value={item.url}
                    onChange={(e) => updateItem(idx, { url: e.target.value })}
                    placeholder="https://..."
                    className={inputClass}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
