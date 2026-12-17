import type { MetadataRoute } from "next";

import { brand } from "@/config/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.name,
    short_name: brand.name,
    description: brand.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#162e6e",
    lang: "fr",
    icons: [
      {
        src: brand.iconPath,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: brand.iconPath,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

