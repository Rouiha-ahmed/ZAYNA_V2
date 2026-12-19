import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { Toaster } from "react-hot-toast";
import ServerActionRecovery from "@/components/ServerActionRecovery";
import { absoluteBrandUrl, brand } from "@/config/brand";

const metadataBase = (() => {
  if (!brand.websiteUrl) return undefined;
  try {
    return new URL(brand.websiteUrl);
  } catch {
    return undefined;
  }
})();

export const metadata: Metadata = {
  metadataBase,
  applicationName: brand.name,
  title: {
    default: brand.name,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  manifest: "/manifest.webmanifest",
  alternates: brand.websiteUrl ? { canonical: brand.websiteUrl } : undefined,
  icons: {
    icon: [
      { url: brand.faviconPath, sizes: "any" },
      { url: brand.iconPath, type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: brand.appleTouchIconPath, type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: brand.name,
    title: brand.name,
    description: brand.description,
    url: brand.websiteUrl || undefined,
    images: [
      {
        url: brand.socialImagePath,
        width: 1200,
        height: 630,
        alt: `${brand.name} — ${brand.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: brand.name,
    description: brand.description,
    images: [brand.socialImagePath],
  },
};

export const viewport: Viewport = {
  themeColor: "#162e6e",
};

const menuFont = Montserrat({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-menu",
  display: "swap",
});

const RootLayout = ({ children }: { children: import("react").ReactNode }) => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand.name,
    alternateName: brand.uppercaseName,
    description: brand.description,
    ...(brand.websiteUrl ? { url: brand.websiteUrl } : {}),
    publisher: {
      "@type": "Organization",
      name: brand.name,
      ...(brand.websiteUrl
        ? {
            url: brand.websiteUrl,
            logo: absoluteBrandUrl(brand.logoPath),
          }
        : {}),
    },
  };

  return (
    <html lang="fr">
      <body className={`font-poppins antialiased ${menuFont.variable}`}>
        <ClerkProvider
          appearance={{
            options: {
              logoImageUrl: brand.logoPath,
            },
          }}
        >
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
            }}
          />
          <ServerActionRecovery />
          {children}
          <Toaster
            position="bottom-right"
            gutter={8}
            toastOptions={{
              duration: 2800,
              style: {
                background: "#ffffff",
                color: "#162E6E",
                fontSize: "13px",
                fontWeight: "500",
                borderRadius: "16px",
                border: "1px solid rgba(77,182,198,0.25)",
                boxShadow: "0 8px 32px -8px rgba(22,46,110,0.18), 0 2px 8px -2px rgba(22,46,110,0.08)",
                padding: "10px 14px",
                maxWidth: "320px",
              },
              success: {
                iconTheme: {
                  primary: "#4DB6C6",
                  secondary: "#ffffff",
                },
              },
              error: {
                iconTheme: {
                  primary: "#e11d48",
                  secondary: "#ffffff",
                },
                style: {
                  background: "#fff1f2",
                  color: "#9f1239",
                  border: "1px solid rgba(225,29,72,0.15)",
                },
              },
            }}
          />
        </ClerkProvider>
      </body>
    </html>
  );
};

export default RootLayout;
