import type { SocialPlatform } from "@/lib/settings";

export function SocialIcon({
  platform,
  className = "size-4",
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case "instagram":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
        </svg>
      );
    case "pinterest":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M10.4 17.8l1.3-5.2c-.3-.6-.4-1.3-.4-1.9 0-1.5.9-2.6 2-2.6.9 0 1.4.7 1.4 1.6 0 1-.6 2.4-.9 3.7-.3 1 .5 1.9 1.6 1.9 1.9 0 3.2-2.3 3.2-5 0-2.1-1.5-3.7-4-3.7-2.8 0-4.6 2.1-4.6 4.4 0 .8.2 1.4.6 1.9.2.2.2.3.1.6-.1.3-.2.9-.3 1.1-.1.2-.3.3-.5.2-1.4-.6-2-2.1-2-3.8 0-2.9 2.4-6.3 7.1-6.3 3.8 0 6.3 2.7 6.3 5.7 0 3.9-2.2 6.8-5.4 6.8-1.1 0-2.1-.6-2.5-1.2l-.7 2.8"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "facebook":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M14.5 21v-8h2.6l.4-3h-3V8.2c0-.9.3-1.5 1.6-1.5h1.5V4.1C17 4 16 4 14.9 4c-2.3 0-3.9 1.4-3.9 4v2H8.5v3H11v8h3.5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "tiktok":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M14.5 4v10.2a3.7 3.7 0 1 1-2.7-3.6V7.5a6.8 6.8 0 1 0 5.7 6.7V8.7a6 6 0 0 0 3.5 1.1V6.8A3.6 3.6 0 0 1 17.5 4h-3Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "youtube":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10.2 9.4 15.5 12l-5.3 2.6V9.4Z" fill="currentColor" />
        </svg>
      );
    case "x":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4.5 4.5 19.5 19.5M19.5 4.5 4.5 19.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "threads":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M16.5 11.4c-.3-2.5-2-3.9-4.5-3.9-2.2 0-3.8 1.2-4.1 2.8m8.6 1.1c.2 1.8-.8 3.6-3.1 3.6-1.4 0-2.4-.7-2.4-1.8 0-1.2 1.1-2 2.9-2h2.6m2.5 5.4A8.5 8.5 0 1 1 20.5 12c0 2-.7 3.2-2.1 3.2-1 0-1.9-.8-1.9-2V8.8"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      );
    case "linkedin":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 10.5v6M8 7.8v.1M11.8 16.5v-3.7c0-1.4.9-2.3 2.1-2.3 1.2 0 2 .8 2 2.3v3.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "whatsapp":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 20a8 8 0 1 0-6.8-3.8L4 20l4-.9A8 8 0 0 0 12 20Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M9.3 9.2c.2-.3.5-.3.7 0l.8 1.3c.2.2.1.6-.1.8l-.4.4c.5 1 1.3 1.8 2.3 2.3l.4-.4c.2-.2.6-.3.8-.1l1.3.8c.3.2.3.5 0 .7-.6.6-1.5.9-2.5.5-2-.8-3.7-2.5-4.5-4.5-.4-1-.1-1.9.5-2.5Z"
            fill="currentColor"
          />
        </svg>
      );
    case "etsy":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M9 8h6M9 12h4.5M9 16h6M9 8v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "custom":
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="3.5" ry="8.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M4 12h16" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
  }
}
