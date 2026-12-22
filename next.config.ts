import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Served as-is: every poster in public/projects is already a compressed WebP
    // (1600 px wide, 35–80 KB), so Vercel's image optimizer (billed per transformation)
    // isn't needed. next/image still lazy-loads them and `fill` + aspect boxes prevent layout shift.
    unoptimized: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
