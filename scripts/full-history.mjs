#!/usr/bin/env node
/**
 * full-history.mjs — runs before `npm run build` (the `prebuild` script).
 *
 * The pages show the day their content last changed (src/lib/page-dates.ts). That
 * day comes from the git history. The deploy job checks out one commit only, so
 * the rest of the history is fetched here. In a full clone this does nothing.
 *
 * When the history cannot be fetched the build goes on, and the pages have no
 * date rather than a wrong one.
 */
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

try {
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    git('fetch', '--quiet', '--no-tags', '--unshallow', 'origin');
    console.log(`Full history fetched: ${git('rev-list', '--count', 'HEAD')} commits`);
  }
} catch {
  console.warn('The git history is not available. The pages will have no date.');
}
