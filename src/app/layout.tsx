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

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Interior design studio, Dubai`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} | Interior design studio, Dubai`,
    description: site.description,
    images: ["/bgs/UC_05990.JPG"],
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
