import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Dataset } from '../src/domain/types';
import { cataloguePages, generatedMarker } from './lib/catalogue';
import { compileKnowledge, readCompiledKnowledge, type CompiledKnowledge } from './lib/knowledge-compiler';

export function catalogueKnowledge(root: string, fromCompiled: boolean): CompiledKnowledge {
  if (fromCompiled) return readCompiledKnowledge(root);
  const result = compileKnowledge(root, { releaseMode: false });
  if (result.issues.length) {
    throw new Error(result.issues.map((issue) => issue.path + ': ' + issue.message).join('\n'));
  }
  return result.knowledge;
}

export function syncCatalogue(root: string, knowledge: CompiledKnowledge, check: boolean): void {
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
    throw new Error('The GitHub knowledge catalogue is out of date. Run npm run knowledge:generate.\n' + outdated.join('\n'));
  } else {
    console.log('Knowledge catalogue: ' + pages.size + ' pages checked, ' + outdated.length + ' refreshed.');
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = process.cwd();
  try {
    syncCatalogue(root, catalogueKnowledge(root, process.argv.includes('--from-compiled')), process.argv.includes('--check'));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
