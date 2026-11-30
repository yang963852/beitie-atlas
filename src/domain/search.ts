import { getPlace, getWork } from './data';
import { matchesTerms } from './search-terms';
import type { ObjectRecord, StudyFilter } from './types';

// The term rules live in their own corpus-free module so the compiled
// catalogue index can use the same matching without importing this file.
export { matchesTerms, normalize, queryTerms } from './search-terms';

/**
 * Searches English titles, Chinese titles, aliases, catalogue numbers, and the
 * documented collection name. Traditional/simplified variants are matched only
 * when they are present in the data as aliases; the search does not guess them.
 */
export function matchesQuery(object: ObjectRecord, query: string): boolean {
  const work = getWork(object.workId);
  const place = getPlace(object.currentCollection.placeId);

  return matchesTerms([
    object.titles.zh,
    object.titles.en,
    object.catalogNumber ?? '',
    work?.titles.zh ?? '',
    work?.titles.en ?? '',
    ...(work?.aliases ?? []),
    ...(work?.attribution.flatMap((entry) => [entry.name, entry.nameEn ?? '']) ?? []),
    place?.names.zh ?? '',
    place?.names.en ?? '',
  ], query);
}

export function filterObjects(objects: ObjectRecord[], query: string, category: StudyFilter = 'all'): ObjectRecord[] {
  return objects.filter((object) =>
    (category === 'all' || getWork(object.workId)?.studyCategory === category) && matchesQuery(object, query),
  );
}
