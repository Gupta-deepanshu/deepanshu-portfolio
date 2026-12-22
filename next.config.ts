import type { NextConfig } from "next";
import { projects } from "./src/content/projects";

/** Matches any single path segment that isn't one of the project slugs. */
const unknownSlug = `((?!(?:${projects.map((p) => p.slug).join("|")})(?:/|$))[^/]+)`;

const nextConfig: NextConfig = {
  images: {
    // Served as-is: every poster in public/projects is already a compressed WebP
    // (1600 px wide, 35–80 KB), so Vercel's image optimizer (billed per transformation)
    // isn't needed. next/image still lazy-loads them and `fill` + aspect boxes prevent layout shift.
    unoptimized: true,
  },
  /**
   * Unknown project slugs → the static 404 page. Cache Components doesn't allow
   * `dynamicParams = false`, so without this any /projects/<anything> (and its OG image, and
   * /posters/<anything>) would be rendered on demand by a function and stored, and the page
   * would answer 200. Rewrites run in Vercel's router, so this costs no function call.
   */
  async rewrites() {
    return {
      beforeFiles: [
        { source: `/projects/:slug${unknownSlug}`, destination: "/404" },
        { source: `/projects/:slug${unknownSlug}/opengraph-image`, destination: "/404" },
        { source: `/posters/:slug${unknownSlug}`, destination: "/404" },
      ],
      afterFiles: [],
      fallback: [],
    };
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
