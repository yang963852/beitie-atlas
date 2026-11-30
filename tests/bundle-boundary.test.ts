import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Regression guard for the initial bundle and the split interface.
 *
 * The compiled records and articles reach the browser through `domain/data`
 * and `domain/knowledge`. A static import of either from the entry router puts
 * the corpus back in the first paint; `domain/data` importing
 * `domain/knowledge` would put the article text back on the reading workspace.
 */
describe('entry bundle boundary', () => {
  const entry = readFileSync('src/App.tsx', 'utf8');

  it('does not statically import the corpus boundary from the entry router', () => {
    for (const specifier of ['./domain/data', './domain/knowledge', './domain/library']) {
      expect(entry).not.toMatch(new RegExp(`from\\s+['"]${specifier.replace('.', '\\.')}['"]`));
    }
  });

  it('loads every corpus route lazily', () => {
    expect(entry).toMatch(/lazy\(\s*\(\)\s*=>\s*import\(/);
    expect(entry).toMatch(/import\(['"]\.\/AtlasApp['"]\)/);
    expect(entry).toMatch(/import\(['"]\.\/components\/AtlasTimeline['"]\)/);
    expect(entry).toMatch(/import\(['"]\.\/components\/LibraryIndex['"]\)/);
    expect(entry).toMatch(/import\(['"]\.\/components\/KnowledgeLibrary['"]\)/);
  });

  it('keeps the reading workspace off the article interface', () => {
    const data = readFileSync('src/domain/data.ts', 'utf8');
    expect(data).not.toMatch(/from\s+['"]\.\/knowledge['"]/);
    expect(data).not.toMatch(/knowledge-articles-v1\.json/);

    const knowledge = readFileSync('src/domain/knowledge.ts', 'utf8');
    expect(knowledge).toMatch(/knowledge-articles-v1\.json/);
    expect(knowledge).toMatch(/from\s+['"]\.\/data['"]/);
  });

  it('keeps the catalogue index off the full records and articles', () => {
    const index = readFileSync('src/components/LibraryIndex.tsx', 'utf8');
    for (const specifier of ['../domain/library', '../domain/data', '../domain/knowledge']) {
      expect(index).not.toContain(`from '${specifier}'`);
      expect(index).not.toContain(`from "${specifier}"`);
    }
    const data = readFileSync('src/domain/catalogue-data.ts', 'utf8');
    expect(data).toMatch(/knowledge-catalogue-v1\.json/);
    expect(data).not.toMatch(/knowledge-articles-v1\.json/);
    expect(data).not.toMatch(/knowledge-v1\.json/);
  });
});
