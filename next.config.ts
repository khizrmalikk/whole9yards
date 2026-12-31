import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @react-pdf/renderer draws PDFs with pdfkit, which loads its standard-14
  // fonts (Helvetica, etc.) via require("./standard-fonts/…") relative to its
  // own package. If pdfkit is bundled into the serverless function that
  // relative require breaks and every PDF fails with
  // 'Cannot load the standard font "Helvetica" from pdfkit's package directory'.
  // Mark pdfkit (and fontkit) external so they are loaded from node_modules at
  // runtime, where those files resolve.
  serverExternalPackages: [
    "@supabase/supabase-js",
    "@react-pdf/renderer",
    "pdfkit",
    "fontkit",
  ],

  // Even with pdfkit external, Vercel's file tracer doesn't follow pdfkit's
  // internal require("./standard-fonts/<Name>.cjs") / sRGB ICC loads, so those
  // data files are left out of the serverless bundle and the standard fonts
  // still fail to load. Force pdfkit's runtime files into each PDF route.
  outputFileTracingIncludes: {
    "/api/invoices/[id]/pdf": ["./node_modules/pdfkit/js/**/*"],
    "/api/quotations/[id]/pdf": ["./node_modules/pdfkit/js/**/*"],
    "/api/certificates/[id]/pdf": ["./node_modules/pdfkit/js/**/*"],
  },

  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" },
    ],
  },

  // Old project URLs keep working.
  async redirects() {
    return [{ source: "/project/:id", destination: "/work/:id", permanent: true }];
  },
};

export default nextConfig;
