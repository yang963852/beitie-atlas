/**
 * The rule that derives a person's works and witnesses from the corpus.
 *
 *   works(P)   = w.attribution.person = P
 *              ∪ objects(w).attribution.person = P
 *              ∪ w.guidePeople contains P
 *   objects(P) = object.attribution.person = P
 *              ∪ object.workId ∈ works(P)
 *
 * The compiler calls `derivePersonLinksFrom` while it builds the interface, so
 * an author's `works` and `objects` lists never have to be kept in step by hand.
 */

import type { ObjectRecord, Work } from '../../src/domain/types';

export interface LinkEvidence {
  id: string;
  /** Present for witnesses: the work the object belongs to. */
  workId?: string;
  /** Human-readable reasons the link is implied. */
  evidence: string[];
}

export interface PersonLinks {
  works: LinkEvidence[];
  objects: LinkEvidence[];
}

export interface PersonLinkInput {
  works: Work[];
  objects: ObjectRecord[];
  /** Work articles reduced to the fields the rule reads. */
  guides: Array<{ id: string; people: string[] }>;
  /** People to derive for, in corpus order. */
  people: string[];
}

function roles(credits: Array<{ role: string }>): string {
  return credits.map((credit) => credit.role).join('+');
}

/**
 * Deterministic derivation. Works and objects keep the compiler's corpus order
 * (stable IDs, filename sorted), which is also the order the reader already
 * renders them in.
 */
export function derivePersonLinksFrom({ works, objects, guides, people }: PersonLinkInput): Map<string, PersonLinks> {
  const guidePeople = new Map(guides.map((guide) => [guide.id, guide.people]));
  const objectsByWork = new Map<string, ObjectRecord[]>();
  for (const object of objects) {
    const list = objectsByWork.get(object.workId) ?? [];
    list.push(object);
    objectsByWork.set(object.workId, list);
  }

  const workEvidence = (work: Work, personId: string): string[] => {
    const evidence: string[] = [];
    const attribution = work.attribution.filter((credit) => credit.personId === personId);
    if (attribution.length) evidence.push('work.attribution[' + roles(attribution) + ']');
    const creditedObjects = (objectsByWork.get(work.id) ?? []).filter((object) =>
      (object.attribution ?? []).some((credit) => credit.personId === personId));
    if (creditedObjects.length) {
      evidence.push('object.attribution[' + creditedObjects
        .map((object) => object.id + ':' + roles((object.attribution ?? []).filter((credit) => credit.personId === personId)))
        .join(', ') + ']');
    }
    if (guidePeople.get(work.id)?.includes(personId)) evidence.push('guide.people');
    return evidence;
  };

  const result = new Map<string, PersonLinks>();
  for (const personId of people) {
    const derivedWorks: LinkEvidence[] = [];
    for (const work of works) {
      const evidence = workEvidence(work, personId);
      if (evidence.length) derivedWorks.push({ id: work.id, evidence });
    }
    const derivedWorkIds = new Set(derivedWorks.map((link) => link.id));
    const derivedObjects: LinkEvidence[] = [];
    for (const object of objects) {
      const evidence: string[] = [];
      const attribution = (object.attribution ?? []).filter((credit) => credit.personId === personId);
      if (attribution.length) evidence.push('object.attribution[' + roles(attribution) + ']');
      if (derivedWorkIds.has(object.workId)) {
        const work = works.find((item) => item.id === object.workId)!;
        evidence.push('works[' + object.workId + ' ← ' + workEvidence(work, personId).join('; ') + ']');
      }
      if (evidence.length) derivedObjects.push({ id: object.id, workId: object.workId, evidence });
    }
    result.set(personId, { works: derivedWorks, objects: derivedObjects });
  }
  return result;
}
