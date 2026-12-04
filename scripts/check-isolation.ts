/**
 * Enforce the one-way boundary between author sources and the web.
 *
 *   npm run check:isolation
 *
 * The browser may import the compiled interface. It may not import an author
 * Markdown file, a legacy JSON corpus file, or the special journey JSON. The
 * compiler may use pure domain rules, but not UI, i18n or map code.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { readCompiledKnowledge } from './lib/knowledge-compiler';

const root = process.cwd();
const problems: string[] = [];

function walk(dir: string, extension: RegExp): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path, extension));
    else if (extension.test(name)) out.push(path);
  }
  return out;
}

const forbiddenInWeb = [
  /knowledge\//,
  /data\/(?:works|objects|places|sources|media|knowledge-relations|yan-qinli-journey)/,
  // Author Markdown in any directory, not only `knowledge/`. Without this the
  // boundary held only for the path the compiler owns, and a chapter kept under
  // `docs/` reached the browser as a raw import with no record behind it.
  /\.md(?:\?raw)?$/,
];
/**
 * Known exceptions, each one an unresolved editorial decision rather than a
 * boundary the compiler may keep.
 *
 * `src/components/Shulun.tsx` renders the three 古代书论 chapters straight from
 * `docs/`. They cannot move into `knowledge/notes/` yet: a reviewed page needs a
 * registered source, and the chapters cite their 底本 only inline. Delete this
 * list, and the component with it, once the chapters are authored as records.
 */
const allowedMarkdownImports = new Set([
  'src/components/Shulun.tsx',
]);
const forbiddenInCompiler = [
  /src\/(?:components|i18n|App|styles|map)(?:[/.]|$)/,
];

for (const file of walk(join(root, 'src'), /\.(?:ts|tsx|css)$/)) {
  const text = readFileSync(file, 'utf8');
  const specifiers = [...text.matchAll(/(?:from\s+|import\s*(?:\(|(?=['"]))|import\.meta\.glob\s*\(\s*\[?)\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
  for (const specifier of specifiers) {
    for (const pattern of forbiddenInWeb) {
      if (!pattern.test(specifier)) continue;
      const name = relative(root, file).replace(/\\/g, '/');
      if (/\.md(?:\?raw)?$/.test(specifier) && allowedMarkdownImports.has(name)) continue;
      problems.push(relative(root, file) + ': the web imports ' + specifier + '; consume data/index/knowledge-v1.json instead.');
    }
  }
}

const compilerFiles = [
  'scripts/lib/knowledge-schema.ts',
  'scripts/lib/knowledge-compiler.ts',
  'scripts/lib/knowledge-plugin.ts',
  'scripts/lib/catalogue.ts',
  'scripts/knowledge-compile.ts',
  'scripts/knowledge-catalogue.ts',
  'scripts/knowledge-package.ts',
  'scripts/check-reproducible.ts',
];
for (const file of compilerFiles) {
  let text = '';
  try {
    text = readFileSync(join(root, file), 'utf8');
  } catch {
    continue;
  }
  for (const pattern of forbiddenInCompiler) {
    const specifiers = [...text.matchAll(/(?:from\s+|import\s*(?:\(|(?=['"]))|import\.meta\.glob\s*\(\s*\[?)\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
    if (specifiers.some((specifier) => pattern.test(specifier))) {
      problems.push(file + ': the compiler must not import UI code: ' + pattern);
    }
  }
}

try {
  const compiled = readCompiledKnowledge(root);
  if (compiled.formatVersion !== 'beitie-knowledge/1') problems.push('The compiled interface has an unexpected formatVersion.');
  if (compiled.schemaVersion !== 1) problems.push('The compiled interface has an unexpected schemaVersion.');
} catch (error) {
  problems.push('The compiled interface cannot be read: ' + (error as Error).message);
}

if (problems.length) {
  console.error('Isolation check FAILED (' + problems.length + ' problem(s)):');
  for (const problem of problems) console.error('  - ' + problem);
  process.exit(1);
}
console.log('Isolation check passed: the web reads the compiled interface; the compiler avoids UI code.');
