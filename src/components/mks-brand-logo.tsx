import Image from "next/image";

const SIZE_CLASSES = {
  header: "h-[18px] w-auto min-[360px]:h-[22px] min-[400px]:h-[26px] sm:h-9",
  footer: "h-8 w-auto min-[375px]:h-9 sm:h-11",
  admin: "h-6 w-auto sm:h-7",
  login: "h-7 w-auto min-[375px]:h-8 sm:h-9",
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
