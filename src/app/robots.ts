import type { MetadataRoute } from 'next';
import { site } from '@/content/site';

/** AI training/answer crawlers: blocked everywhere (they add server load, not visitors). */
const AI_CRAWLERS = [
  'GPTBot',
  'ChatGPT-User',
  'CCBot',
  'ClaudeBot',
  'anthropic-ai',
  'Google-Extended',
  'PerplexityBot',
  'Bytespider',
  'Amazonbot',
];

/**
 * Search engines (Googlebot, Bingbot…) may crawl every public page so recruiters can find the
 * site. /api/ is reserved for all bots, and /posters/ only serves generated placeholder images.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_CRAWLERS, disallow: '/' },
      { userAgent: '*', allow: '/', disallow: ['/api/', '/posters/'] },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
