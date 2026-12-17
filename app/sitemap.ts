import type { MetadataRoute } from "next";

import { brand } from "@/config/brand";

const publicRoutes = ["", "/shop", "/deal", "/about", "/contact", "/loyalty", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  if (!brand.websiteUrl) return [];

  const lastModified = new Date();
  return publicRoutes.map((path, index) => ({
    url: `${brand.websiteUrl}${path}`,
    lastModified,
    changeFrequency: index === 0 ? "daily" : "weekly",
    priority: index === 0 ? 1 : path === "/shop" ? 0.9 : 0.7,
  }));
}

