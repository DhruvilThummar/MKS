import Image from "next/image";

const SIZE_CLASSES = {
  header: "h-[22px] w-auto min-[390px]:h-[26px] sm:h-9",
  footer: "h-9 w-auto sm:h-11",
  admin: "h-6 w-auto sm:h-7",
  login: "h-8 w-auto sm:h-9",
} as const;

export function MksBrandLogo({
  variant = "dark",
  size = "header",
  priority = false,
  brandName = "MKS Fine Jewelry",
  className = "",
}: {
  variant?: "dark" | "light";
  size?: keyof typeof SIZE_CLASSES;
  priority?: boolean;
  brandName?: string;
  className?: string;
}) {
  const src =
    variant === "light"
      ? "/images/mks-logo-light.png"
      : "/images/mks-logo-dark.png";

  return (
    <Image
      src={src}
      alt={`${brandName} — Crafted to be yours`}
      width={1801}
      height={310}
      priority={priority}
      unoptimized
      style={{ backgroundColor: "transparent" }}
      className={`object-contain select-none ${SIZE_CLASSES[size]} ${className}`.trim()}
    />
  );
}
