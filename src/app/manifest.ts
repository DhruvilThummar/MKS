import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MKS Fine Jewelry",
    short_name: "MKS",
    description:
      "Fine jewelry, made meaningful. Explore curated collections and bespoke creations by MKS Fine Jewelry.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4ef",
    theme_color: "#111111",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
