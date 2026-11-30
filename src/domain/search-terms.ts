/**
 * Query matching without a corpus import.
 *
 * The catalogue index, the reading workspace and the compiler all use the same
 * term rules. Keeping them in a module that imports no dataset means the light
 * catalogue can be built in Node and searched in the browser without pulling
 * the compiled interface into either.
 */

/** Lowercase, strip diacritics and collapses whitespace. Chinese text is matched as-is. */
export function normalize(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Whitespace and punctuation separate query terms; they never have to be typed.
 *
 * An unsegmented Chinese string stays one term and is matched as a substring,
 * which is what a reader expects from a two-character title fragment. A bigram
 * index would only add ranking machinery: the library is searched by title,
 * not by full text, and the corpus is small enough that a scan is instant.
 */
const SEPARATORS = /[\s,.;:!?'"`~@#$%^&*+=_|/\\()[\]{}<>—–\-，。、；：？！《》〈〉「」『』（）【】…·]+/u;

export function queryTerms(query: string): string[] {
  return normalize(query).split(SEPARATORS).filter(Boolean);
}

/**
 * Every term must appear in some field; terms may match different fields.
 *
 * "王羲之 兰亭" therefore finds a record whose attribution names 王羲之 and
 * whose work title is 兰亭序, which a single-phrase comparison would miss.
 */
export function matchesTerms(fields: string[], query: string): boolean {
  if (!query.trim()) return true;
  const terms = queryTerms(query);
  if (terms.length === 0) return false;
  const haystack = fields.map(normalize);
  return terms.every((term) => haystack.some((field) => field.includes(term)));
}
