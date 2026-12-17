const configuredWebsiteUrl = process.env.NEXT_PUBLIC_BASE_URL?.trim().replace(/\/$/, "") || "";

export const brand = {
  name: "Aslinaya",
  uppercaseName: "ASLINAYA",
  slug: "aslinaya",
  description:
    "Boutique en ligne Aslinaya dédiée aux produits de beauté, de soin et de parapharmacie.",
  tagline: "Beauté & Soin",
  logoPath: "/brand/aslinaya-logo.png",
  logoWebpPath: "/brand/aslinaya-logo.webp",
  logoMarkPath: "/brand/aslinaya-mark.png",
  faviconPath: "/favicon.ico",
  iconPath: "/icon.png",
  appleTouchIconPath: "/apple-icon.png",
  socialImagePath: "/brand/aslinaya-og.png",
  websiteUrl: configuredWebsiteUrl,
} as const;

export const absoluteBrandUrl = (path: string) => {
  if (!brand.websiteUrl) return path;
  return new URL(path, `${brand.websiteUrl}/`).toString();
};

