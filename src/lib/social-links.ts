import type { SiteSettings, SocialLink } from "./settings";

export function getActiveSocialLinks(settings: SiteSettings): SocialLink[] {
  const fromList = (settings.socialLinks ?? []).filter(
    (link) => link.enabled && link.url.trim().length > 0,
  );
  if (fromList.length > 0) return fromList;
  if (settings.instagramUrl) {
    return [
      {
        id: "social-instagram-fallback",
        platform: "instagram",
        label: "Instagram",
        handle: settings.instagramHandle || "@mksfinejewelry",
        url: settings.instagramUrl,
        enabled: true,
      },
    ];
  }
  return [];
}
