import type { Metadata } from "next";
import { ImageProtection } from "@/components/ImageProtection";
import { VisitorTracker } from "@/components/VisitorTracker";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Nibha Raj — Fine Art Portfolio",
    template: "%s | Nibha Raj",
  },
  description:
    "Original paintings, drawings, photography, and botanical studies by contemporary artist Nibha Raj.",
  keywords: [
    "Nibha Raj",
    "Nibha Raj Art",
    "Fine Art Portfolio",
    "Original Paintings",
    "Drawings",
    "Contemporary Artist India",
    "Patna Artist",
    "Art Commissions",
  ],
  authors: [{ name: "Nibha Raj" }],
  creator: "Nibha Raj",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Nibha Raj — Fine Art Studio",
    title: "Nibha Raj — Fine Art Portfolio",
    description:
      "Original paintings, drawings, photography, and botanical studies by contemporary artist Nibha Raj.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nibha Raj — Fine Art Portfolio",
    description:
      "Original paintings, drawings, photography, and botanical studies by contemporary artist Nibha Raj.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "1xA3zFdETzag2rt5ReWAT16WVbb5Qzr7FgVk5HrTkbI",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ImageProtection />
        <VisitorTracker />
        {children}
      </body>
    </html>
  );
}
