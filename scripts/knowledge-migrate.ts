/**
 * Migrate the author Markdown corpus from author-schema v1 to v2.
 *
 *   npm run knowledge:migrate                rewrite knowledge/**\/*.md in place
 *   npm run knowledge:migrate -- --dry-run   list the files that would change
 *   npm run knowledge:migrate -- --check     exit 1 while any file still needs it
 *   npm run knowledge:migrate -- --person-links [--out <path>]
 *                                            print the read-only audit of the
 *                                            person ↔ work/witness links
 *
 * The transform is idempotent: a second run reports nothing to do.
 * `--person-links` never writes `knowledge/`; it exists for T6 because the
 * audit must run against the author corpus before any field is removed, and a
 * one-off top-level script would not stay runnable on older revisions.
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { compileKnowledge } from './lib/knowledge-compiler';
import { migrateSource } from './lib/knowledge-migrate';
import { renderPersonLinksReport } from './lib/person-links';

const dryRun = process.argv.includes('--dry-run');
const check = process.argv.includes('--check');
const root = process.cwd();
const start = join(root, 'knowledge');

if (process.argv.includes('--person-links')) {
  const outIndex = process.argv.indexOf('--out');
  const out = outIndex >= 0 ? process.argv[outIndex + 1] : null;
  const result = compileKnowledge(root, { releaseMode: false });
  if (result.issues.length) {
    console.error('The corpus has errors; fix them before auditing the links:');
    for (const issue of result.issues) console.error('  [' + issue.code + '] ' + issue.path + ': ' + issue.message);
    process.exit(1);
  }
  const report = renderPersonLinksReport(result.knowledge);
  if (out) {
    writeFileSync(join(root, out), report, 'utf8');
    console.log('Person links report written: ' + out + ' (' + result.knowledge.counts.peopleArticles + ' people).');
  } else {
    console.log(report);
  }
  process.exit(0);
}

function walk(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) found.push(full);
  }
  return found;
}

const files = walk(start).sort();
let pending = 0;
let failed = 0;

for (const file of files) {
  const path = relative(root, file).split(sep).join('/');
  const result = migrateSource(readFileSync(file, 'utf8'), path);
  if (result.errors.length > 0) {
    failed += 1;
    for (const message of result.errors) console.error('error: ' + message);
    continue;
  }
  if (!result.changed) continue;
  pending += 1;
  if (dryRun || check) {
    console.log('would migrate: ' + path);
    continue;
  }
  writeFileSync(file, result.text, 'utf8');
  console.log('migrated: ' + path);
}

const verb = dryRun || check ? 'pending' : 'migrated';
console.log('');
console.log(files.length + ' file(s) scanned, ' + pending + ' ' + verb + ', ' + failed + ' failed.');
if (failed > 0) process.exit(2);
if (check && pending > 0) process.exit(1);
