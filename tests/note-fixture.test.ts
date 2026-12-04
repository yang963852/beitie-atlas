import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { cataloguePages } from '../scripts/lib/catalogue';
import { catalogueView, compileKnowledge } from '../scripts/lib/knowledge-compiler';
import { buildZipArchive, packageKnowledgeFiles } from '../scripts/knowledge-package';
import { matchesCatalogueQuery } from '../src/domain/catalogue';

/**
 * A compliant note, created only in a temporary root, proves that the reading
 * room's empty state is data-driven: the catalogue index, search fields, full
 * article and download package all return as soon as one note compiles.
 */
// `packageKnowledgeFiles` asks Git first, so the fixture carries its own index:
// a directory that only inherits this checkout would package the real corpus
// instead of the fixture. `.private/tmp` is the ignored scratch directory the
// build already uses, and it stays writable where a home directory may not.
const scratch = join(process.cwd(), '.private', 'tmp');
mkdirSync(scratch, { recursive: true });
const root = mkdtempSync(join(scratch, 'beitie-note-fixture-'));

function git(args: string[]): void {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  expect(result.status, result.stderr).toBe(0);
}

/** Git writes read-only object files, which a plain recursive delete refuses. */
function removeTree(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) removeTree(path);
    else chmodSync(path, 0o666);
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}

const NOTE = `---
schemaVersion: 2
titleZh: 一次临写观察
titleEn: A copying observation
state: reviewed
category: close-reading
period: tang
order: 1
works: []
objects: []
sources:
  - src-fixture
---

# 一次临写观察

## 中文

临写时先看横画的起笔，记下所据图版。

## English

Read the opening of the horizontal stroke first, and name the plate consulted.
`;

const SOURCE = `---
schemaVersion: 2
kind: web
title: 示例馆藏页
publisher: 示例博物馆
url: https://example.org/record
publicationDate: null
accessedAt: 2026-12-02
locator: 说明第一段
note: null
---

# 示例馆藏页
`;

mkdirSync(join(root, 'knowledge', 'notes'), { recursive: true });
mkdirSync(join(root, 'knowledge', 'sources'), { recursive: true });
writeFileSync(join(root, 'knowledge', 'notes', 'fixture-observation.md'), NOTE, 'utf8');
writeFileSync(join(root, 'knowledge', 'sources', 'src-fixture.md'), SOURCE, 'utf8');
// The index is enough for `git ls-files`; no commit is needed.
git(['init', '--quiet']);
git(['add', '-A']);

afterAll(() => removeTree(root));

describe('one compliant note restores the reading room', () => {
  const result = compileKnowledge(root);

  it('compiles without a broken reference and keeps both language sections', () => {
    expect(result.issues).toEqual([]);
    expect(result.knowledge.counts.noteArticles).toBe(1);
    const note = result.knowledge.articles.find((article) => article.kind === 'notes')!;
    expect(note.id).toBe('fixture-observation');
    expect(note.titleZh).toBe('一次临写观察');
    expect(note.category).toBe('close-reading');
    expect(note.period).toBe('tang');
    expect(note.order).toBe(1);
    expect(note.sources).toEqual(['src-fixture']);
    expect(note.zh).toContain('横画的起笔');
    expect(note.en).toContain('horizontal stroke');
  });

  it('appears in the light catalogue with search terms', () => {
    const catalogue = catalogueView(result.knowledge);
    const note = catalogue.entries.find((entry) => entry.kind === 'notes')!;
    expect(note.titleZh).toBe('一次临写观察');
    expect(note.category).toBe('close-reading');
    expect(note.period).toBe('tang');
    expect(matchesCatalogueQuery(note, '临写')).toBe(true);
    expect(matchesCatalogueQuery(note, '不存在的词')).toBe(false);
  });

  it('is linked from the generated catalogue README', () => {
    const pages = cataloguePages(
      result.knowledge as unknown as Parameters<typeof cataloguePages>[0],
      result.knowledge.articles,
    );
    expect(pages.get('README.md')).toContain('notes/fixture-observation.md');
  });

  it('enters the downloadable author package', () => {
    const pack = packageKnowledgeFiles(root);
    expect(pack.fromGit).toBe(true);
    expect(pack.untracked).toEqual([]);
    expect(pack.files).toContain('knowledge/notes/fixture-observation.md');
    const zip = buildZipArchive(new Map(pack.files.map((file) => [
      file.replace(/^knowledge\//, ''),
      readFileSync(join(root, file)),
    ])));
    expect(zip.includes('notes/fixture-observation.md')).toBe(true);
  });
});
