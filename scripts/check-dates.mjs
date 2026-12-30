#!/usr/bin/env node
/**
 * check-dates.mjs — compares the dates in a finished build (./dist).
 *
 * For every page in the sitemap, <lastmod>, the `dateModified` of its JSON-LD and
 * article:modified_time must be the day shown at the foot of the page. The script
 * also lists the pages that show no day (src/lib/page-dates.ts says when a page has
 * none).
 *
 * Run via: npm run check:dates (after npm run build). It exits non-zero on a
 * difference. The CI build does not run it, so it never stops a deploy.
 */

import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const sitemaps = (await readdir(dist)).filter((name) => /^sitemap-\d+\.xml$/.test(name));
const undated = [];
const problems = [];
let pages = 0;

for (const name of sitemaps) {
  const xml = await readFile(path.join(dist, name), 'utf8');
  for (const [, entry] of xml.matchAll(/<url>(.*?)<\/url>/gs)) {
    pages++;
    const { pathname } = new URL(/<loc>(.*?)<\/loc>/.exec(entry)[1]);
    const html = await readFile(path.join(dist, pathname, 'index.html'), 'utf8');
    const foot = html.slice(0, html.lastIndexOf('</main>')).slice(-300);
    const shown = /<time datetime="(\d{4}-\d{2}-\d{2})"/.exec(foot)?.[1];

    const dates = [['sitemap', /<lastmod>(.*?)<\/lastmod>/.exec(entry)?.[1]]];
    const og = /property="article:modified_time" content="([^"]*)"/.exec(html);
    if (og) dates.push(['article:modified_time', og[1]]);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      const node = JSON.parse(json);
      if (node.dateModified) dates.push([`${node['@type']} dateModified`, node.dateModified]);
    }

    for (const [where, value] of dates) {
      if (value?.slice(0, 10) !== shown) {
        problems.push(`${pathname}: page ${shown ?? 'no day'}, ${where} ${value ?? 'no date'}`);
      }
    }
    if (!shown) undated.push(pathname);
  }
}

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(`Pages without a day: ${undated.length ? undated.join(', ') : 'none'}`);
console.log(`${pages} pages in the sitemap, ${problems.length} differences`);
if (problems.length > 0 || pages === 0) process.exit(1);
