/**
 * When the content of a page last changed. BaseLayout.astro shows the day at the
 * foot of the page. The sitemap's <lastmod> is read back from the built pages
 * (astro.config.mjs), so the two always agree.
 *
 * - The time is that of the newest commit to the page's own file under
 *   src/pages/ or to the data the page is built from (its `@data/…` imports, and
 *   the file a content collection is generated from). Shared parts (layouts,
 *   components, styles, i18n, src/lib) do not count.
 * - A commit that leaves what the pages say as it was (comments, markup, links)
 *   is skipped when its message has the line `Last-Updated: unchanged`.
 * - The verification records under /lab/ are not edited after publication. They
 *   keep the day they were published.
 * - When the time cannot be known (no git, a shallow clone, a file that is not
 *   committed yet) there is no date, rather than a wrong one. CI checks out the
 *   full history for this reason.
 * - A page that passes `lastUpdated` to BaseLayout keeps its own value.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Publication day of the verification records. Keys end with `/`. */
const PUBLISHED: Readonly<Record<string, string>> = {
  '/lab/r8-tanto/': '2026-07-24',
  '/en/lab/r8-tanto/': '2026-07-24',
  '/lab/r8-tanto-kekka/': '2026-08-07',
  '/en/lab/r8-tanto-kekka/': '2026-08-07'
};

/** Content collections and the committed file each one is generated from. */
const COLLECTION_SOURCES: Readonly<Record<string, string>> = {
  papers: 'data/papers.bib'
};

/** Modules under src/data/ that only format structured data. They count as shared parts. */
const FORMATTERS = new Set(['src/data/service-schema.ts']);

const UNCHANGED = /^Last-Updated:\s*unchanged\s*$/im;

/** An older commit that changed only comments and does not have that line. */
const COMMENTS_ONLY = '9aa0ea7833b08fa6354fb34a54577819bb7933b9';

const root = process.cwd();

/** `2026-12-30T03:14:19Z` → `2026-12-30T12:14:19+09:00` */
function toJst(iso: string): string {
  return `${new Date(Date.parse(iso) + 9 * 60 * 60 * 1000).toISOString().slice(0, 19)}+09:00`;
}

let times: Map<string, string> | null | undefined;

/** Time (JST) of the newest commit to every file; null when the history is not available. */
function commitTimes(): Map<string, string> | null {
  if (times !== undefined) return times;
  times = null;
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore']
    });
  try {
    // In a shallow clone every file looks as if the latest commit had changed it.
    if (git('rev-parse', '--is-shallow-repository').trim() === 'false') {
      const found = new Map<string, string>();
      const log = git(
        'log', '--format=%x1e%H%x1f%cI%x1f%B%x1f', '--name-only', '--relative',
        '--', 'src/pages', 'src/data', 'data'
      );
      for (const record of log.split('\x1e').slice(1)) {
        const [hash, committed, message = '', files = ''] = record.split('\x1f');
        if (hash === COMMENTS_ONLY || UNCHANGED.test(message)) continue;
        const time = toJst(committed);
        for (const file of files.split('\n').map((line) => line.trim()).filter(Boolean)) {
          if (time > (found.get(file) ?? '')) found.set(file, time);
        }
      }
      times = found;
    }
  } catch {
    // No git, or not a repository.
  }
  if (!times) console.warn('[page-dates] No full git history: the pages show no "last updated" date.');
  return times;
}

/** The file under src/pages/ that renders `pathname`. */
function pageFile(pathname: string): string | undefined {
  const route = pathname.replace(/\/+$/, '').replace(/\.html$/, '') || '/index';
  return [`src/pages${route}.astro`, `src/pages${route}/index.astro`].find((file) =>
    existsSync(join(root, file))
  );
}

/** The committed data files a page is built from; undefined for one that cannot be found. */
function dataFiles(page: string): (string | undefined)[] {
  const source = readFileSync(join(root, page), 'utf8');
  const imports = [...source.matchAll(/from\s+['"]@data\/([^'"]+)['"]/g)].map(([, name]) =>
    [`src/data/${name}`, `src/data/${name}.ts`].find((file) => existsSync(join(root, file)))
  );
  const collections = [...source.matchAll(/getCollection\(\s*['"]([^'"]+)['"]/g)].map(
    ([, name]) => COLLECTION_SOURCES[name]
  );
  return [...imports, ...collections].filter((file) => !file || !FORMATTERS.has(file));
}

/**
 * When the content of the page at `pathname` last changed: `YYYY-MM-DDThh:mm:ss+09:00`,
 * or `YYYY-MM-DD` for the verification records. Undefined when it cannot be known.
 */
export function pageLastModified(pathname: string): string | undefined {
  const published = PUBLISHED[pathname.endsWith('/') ? pathname : `${pathname}/`];
  if (published) return published;
  const page = pageFile(pathname);
  const known = commitTimes();
  if (!page || !known) return undefined;
  let newest = '';
  for (const file of [page, ...dataFiles(page)]) {
    const time = file && known.get(file);
    if (!time) return undefined;
    if (time > newest) newest = time;
  }
  return newest;
}
