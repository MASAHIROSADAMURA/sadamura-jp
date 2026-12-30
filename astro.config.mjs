// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// The sitemap's <lastmod> is the "last updated" day that the built page shows
// (src/lib/page-dates.ts). A page that shows no day gets no <lastmod>.
/** @param {string} pageUrl */
function shownLastUpdated(pageUrl) {
  try {
    const file = new URL(`./dist${new URL(pageUrl).pathname}index.html`, import.meta.url);
    return readFileSync(file, 'utf8').match(
      /<time datetime="(\d{4}-\d{2}-\d{2})">[^<]*<\/time><\/small>\s*<\/p>\s*<\/main>/
    )?.[1];
  } catch {
    return undefined;
  }
}

// https://astro.build/config
export default defineConfig({
  site: 'https://sadamura.jp',
  output: 'static',
  // `ignore` (the default) accepts `/en` and `/en/` interchangeably. The
  // strict `never` setting confuses Astro's preview server and some hosts
  // for routes that resolve to a directory's index.html. We let canonical
  // URLs (set per page in SEO.astro) handle dedup signaling instead.
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto'
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport'
  },
  i18n: {
    locales: ['ja', 'en', 'zh'],
    defaultLocale: 'ja',
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false
    }
  },
  integrations: [
    mdx(),
    sitemap({
      // Keep the 404 pages out of the sitemap.
      filter: (page) => !page.includes('/404'),
      i18n: {
        defaultLocale: 'ja',
        locales: {
          ja: 'ja-JP',
          en: 'en',
          zh: 'zh-CN'
        }
      },
      changefreq: 'monthly',
      priority: 0.7,
      serialize: (item) => ({ ...item, lastmod: shownLastUpdated(item.url) })
    })
  ],
  vite: {
    build: {
      cssCodeSplit: true
    }
  }
});
