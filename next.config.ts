import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@supabase/supabase-js", "@react-pdf/renderer"],

  // The PDF routes register fonts by reading the .ttf files from public/fonts
  // at request time. On Vercel, public/ is served by the CDN and is NOT part of
  // the serverless function's filesystem, so those reads fail and the PDF never
  // renders. Force the font files into each PDF route's bundle so they are
  // present at runtime next to process.cwd()/public/fonts.
  outputFileTracingIncludes: {
    "/api/invoices/[id]/pdf": ["./public/fonts/**/*"],
    "/api/quotations/[id]/pdf": ["./public/fonts/**/*"],
    "/api/certificates/[id]/pdf": ["./public/fonts/**/*"],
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
