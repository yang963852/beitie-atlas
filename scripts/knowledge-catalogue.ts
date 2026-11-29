import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Dataset } from '../src/domain/types';
import { cataloguePages, generatedMarker } from './lib/catalogue';
import { COMPILED_PATH, readCompiledKnowledge } from './lib/knowledge-compiler';

const root = process.cwd();
const check = process.argv.includes('--check');

// The catalogue is a projection of the compiled interface, not a second
// opinion about the sources: inside `npm run check` the interface was just
// compiled by `precheck` and verified by `check:interface`, and inside
// `npm run knowledge:build` by the preceding compile step. Reading it here
// keeps one corpus parse per invocation instead of one per consumer.
// Standalone use requires a current interface: run `npm run knowledge:build`
// after editing `knowledge/`.
if (!existsSync(join(root, COMPILED_PATH))) {
  console.error(COMPILED_PATH + ' is missing. Run npm run knowledge:compile (or npm run knowledge:build) first.');
  process.exit(1);
}
const knowledge = readCompiledKnowledge(root);
const pages = cataloguePages(knowledge as unknown as Dataset, knowledge.articles);
const folder = join(root, 'knowledge');
const catalogue = join(folder, 'catalogue');
const outdated: string[] = [];
for (const [path, contents] of pages) {
  const target = join(folder, path);
  const existing = existsSync(target) ? readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : null;
  if (existing === contents) continue;
  if (existing !== null && !existing.startsWith(generatedMarker)) {
    throw new Error('Refusing to replace a hand-authored file: knowledge/' + path);
  }
  outdated.push(path);
  if (!check) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, contents, 'utf8');
  }
}
if (existsSync(catalogue)) {
  for (const name of readdirSync(catalogue).filter(name => name.endsWith('.md'))) {
    const path = 'catalogue/' + name;
    if (pages.has(path)) continue;
    const target = join(catalogue, name);
    if (!readFileSync(target, 'utf8').startsWith(generatedMarker)) {
      throw new Error('Move hand-authored Markdown out of the generated catalogue: knowledge/' + path);
    }
    outdated.push(path);
    if (!check) unlinkSync(target);
  }
}
if (check && outdated.length) {
  console.error('The GitHub knowledge catalogue is out of date. Run npm run knowledge:generate.\n' + outdated.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Knowledge catalogue: ' + pages.size + ' pages checked, ' + outdated.length + ' refreshed.');
}
