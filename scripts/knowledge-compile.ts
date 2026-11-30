/**
 * Compile the Markdown knowledge library into the versioned web interface.
 *
 *   npm run knowledge:compile            write the record, article and catalogue interfaces
 *   npm run knowledge:compile -- --if-missing   write only when absent
 *   npm run check:interface            verify the local copy is current
 *   npm run check:release              strict draft gate
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { formatReport } from '../src/domain/validate';
import {
  ARTICLES_PATH,
  CATALOGUE_PATH,
  COMPILED_PATH,
  checkCompiledKnowledge,
  compileKnowledge,
  writeCompiledKnowledge,
} from './lib/knowledge-compiler';

const check = process.argv.includes('--check');
const release = process.argv.includes('--release');
const ifMissing = process.argv.includes('--if-missing');
const root = process.cwd();

if (check) {
  const result = checkCompiledKnowledge(root);
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  console.log(result.message);
  process.exit(0);
}

// `pretypecheck` uses this mode: the type check needs the interface file to
// exist, not to be current. Currency is guarded by `npm run check:interface`
// inside `npm run check`, so a pre-hook that rebuilds unconditionally would
// only add a full corpus parse to every type check.
if (!release && ifMissing
  && existsSync(join(root, COMPILED_PATH))
  && existsSync(join(root, ARTICLES_PATH))
  && existsSync(join(root, CATALOGUE_PATH))) {
  console.log('Compiled interface is present; nothing to do.');
  process.exit(0);
}

const result = compileKnowledge(root, { releaseMode: release });
if (result.issues.length) {
  console.error('Knowledge compilation FAILED (' + result.issues.length + ' issue(s)):');
  for (const issue of result.issues) console.error('  [' + issue.code + '] ' + issue.path + ': ' + issue.message);
  process.exit(1);
}
console.log(formatReport(result.validation));
console.log('Knowledge:', result.knowledge.counts.workArticles, 'work guides,',
  result.knowledge.counts.peopleArticles, 'people,', result.knowledge.counts.noteArticles, 'notes,',
  result.knowledge.counts.peopleRelations, 'relationships.');
if (!release) {
  writeCompiledKnowledge(root, result);
  console.log('Wrote data/index/knowledge-v1.json, knowledge-articles-v1.json and knowledge-catalogue-v1.json');
}
