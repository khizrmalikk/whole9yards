import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/lib/site";
import "./globals.css";

const neueHaas = localFont({
  src: [
    { path: "../../public/fonts/NeueHaasDisplayThin.ttf", weight: "100", style: "normal" },
    { path: "../../public/fonts/NeueHaasDisplayLight.ttf", weight: "300", style: "normal" },
    { path: "../../public/fonts/NeueHaasDisplayRoman.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/NeueHaasDisplayMediu.ttf", weight: "500", style: "normal" },
    { path: "../../public/fonts/NeueHaasDisplayBold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-neue-haas",
  display: "swap",
});

const shareTitle = `${site.name} | Interior design studio, Dubai`;

// The picture shown when a link to the site is shared (WhatsApp, iMessage,
// LinkedIn, X…). 1200×630 is the size those apps expect. To change it,
// replace public/og-image.jpg with another image of the same size.
const shareImage = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "A sunlit living and dining room in soft, warm neutrals",
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: shareTitle,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: shareTitle,
    description: site.description,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: site.description,
    images: [shareImage.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#fafaf7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={neueHaas.variable}>
      <body>{children}</body>
    </html>
  );
}
