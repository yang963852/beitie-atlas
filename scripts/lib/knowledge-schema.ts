/**
 * Authoring schema for `knowledge/`.
 *
 * YAML holds only fields a program needs. Prose lives in the Markdown body.
 * The parser is deliberately strict: an unknown field, a broken reference or a
 * misaligned translation is a build error, never a silent fallback.
 */

import { parse } from 'yaml';
import { isDynastyId } from '../../src/domain/dynasties';
import { PROVINCE_IDS } from '../../src/domain/provinces';
import * as VOCAB from '../../src/domain/vocab';
import type {
  Attribution,
  Claim,
  CollectionAssertion,
  Coordinates,
  DateCertainty,
  DateKind,
  DateMeaning,
  DynastyId,
  HistoricalDate,
  MediaItem,
  ObjectRecord,
  ObjectRelationship,
  ObjectType,
  Place,
  ProvenanceEvent,
  ReviewState,
  Source,
  StudyCategory,
  SurvivalStatus,
  VersionAssertion,
  Work,
} from '../../src/domain/types';

/** Format and schema of the compiled interface consumed by the site and checks. */
export const KNOWLEDGE_FORMAT_VERSION = 'beitie-knowledge/1';
export const KNOWLEDGE_SCHEMA_VERSION = 1;
/** Version of the author frontmatter under `knowledge/`, independent of the interface. */
export const AUTHOR_SCHEMA_VERSION = 2;

/**
 * Every top-level frontmatter key each record type may carry.
 *
 * The compiler rejects anything outside this table, so a field that no reader
 * consumes — a leftover nested v1 block, a renamed key, a typo — stops the
 * build instead of vanishing from the site without a trace. Add the name here
 * in the same change that teaches a reader to consume it.
 */
export const FIELD_NAMES: Readonly<Record<string, readonly string[]>> = {
  works: [
    'schemaVersion',
    'titleZh', 'titleEn', 'aliases', 'attribution',
    'studyCategory', 'dynastyId', 'dynastyQualifier', 'script',
    'dateKind', 'dateStart', 'dateMonth', 'dateEnd', 'dateEndMonth',
    'dateEra', 'dateOriginal', 'dateCertainty', 'dateMeaning', 'dateNote',
    'sources', 'claims',
    'reviewState', 'reviewNote', 'reviewNoteZh',
    'guideState', 'guideTimelineYear', 'guidePeople', 'guideObjects', 'guideSources',
  ],
  objects: [
    'schemaVersion',
    'work', 'objectType', 'titleZh', 'titleEn', 'catalogNumber',
    'dateKind', 'dateStart', 'dateMonth', 'dateEnd', 'dateEndMonth',
    'dateEra', 'dateOriginal', 'dateCertainty', 'dateMeaning', 'dateNote',
    'dimensionsRaw', 'dimensionsNote', 'survival',
    'relationships', 'events', 'media',
    'collectionKind', 'collectionPlace', 'collectionSources',
    'collectionAccessedAt', 'collectionAsOf', 'collectionNote', 'collectionNoteZh',
    'attribution',
    'versionLabel', 'versionBasis', 'versionSources', 'versionNote', 'versionNoteZh',
    'reviewState', 'reviewNote', 'reviewNoteZh',
    'claims',
  ],
  people: [
    'schemaVersion', 'titleZh', 'titleEn', 'state', 'sources', 'aliases',
    'dynastyId', 'dynastySource',
  ],
  notes: [
    'schemaVersion', 'titleZh', 'titleEn', 'state', 'works', 'objects', 'sources', 'aliases', 'people',
    'category', 'period', 'order',
  ],
  places: [
    'schemaVersion', 'nameZh', 'nameEn', 'historicalName', 'kind', 'province',
    'sources', 'notes', 'notesZh',
    'coordinateLongitude', 'coordinateLatitude', 'coordinatePrecision', 'coordinateMethod',
    'coordinateVerification', 'coordinateSources', 'coordinateNote', 'coordinateNoteZh',
  ],
  sources: [
    'schemaVersion', 'kind', 'title', 'publisher', 'url',
    'publicationDate', 'accessedAt', 'locator', 'note',
  ],
};

/** Keys `knowledge/relations.md` itself may carry. */
export const RELATION_FILE_FIELDS = ['schemaVersion', 'relations'] as const;
/** Keys each entry under `relations:` may carry. */
export const RELATION_FIELDS = ['from', 'to', 'type', 'labelZh', 'labelEn', 'sourceRefs', 'state'] as const;
/** Keys each entry under `attribution:` may carry. */
export const ATTRIBUTION_FIELDS = ['role', 'name', 'nameEn', 'person', 'certainty', 'sources', 'note', 'noteZh'] as const;
/** Keys each entry under `claims:` may carry. */
export const CLAIM_FIELDS = [
  'id', 'kind', 'predicate', 'value', 'voice', 'person', 'stance', 'certainty', 'sources', 'locator', 'note', 'noteZh',
] as const;
/** Keys each entry under `events:` may carry, including its flat `date*` fields. */
export const EVENT_FIELDS = [
  'id', 'type',
  'dateKind', 'dateStart', 'dateMonth', 'dateEnd', 'dateEndMonth',
  'dateEra', 'dateOriginal', 'dateCertainty', 'dateMeaning', 'dateNote',
  'place', 'placeWording', 'referencePlace', 'referenceNote', 'referenceNoteZh',
  'shortLabel', 'shortLabelZh', 'summary', 'summaryZh', 'sources', 'certainty',
] as const;
/** Keys each entry under an object's `relationships:` may carry. */
export const OBJECT_RELATIONSHIP_FIELDS = ['type', 'target', 'sources', 'note'] as const;
/** Keys each entry under `media:` may carry. */
export const MEDIA_FIELDS = [
  'id', 'asset', 'width', 'height', 'creator', 'sources', 'license', 'credit', 'rightsEvidence', 'acquiredAt',
] as const;

/** Template that documents each record type's field list, for error messages. */
const FIELD_GUIDE: Readonly<Record<string, string>> = {
  works: 'work', objects: 'object', people: 'person', notes: 'note', places: 'place', sources: 'source',
};

/**
 * Reject a frontmatter key that no reader consumes.
 *
 * A key that parses but is never read is the failure mode this guard exists
 * for: the author sees their edit accepted, and the site silently drops it.
 */
export function assertFields(kind: string, fields: Record<string, unknown>, path: string): void {
  const allowed = FIELD_NAMES[kind];
  if (!allowed) throw new Error(path + ': no field list is declared for "' + kind + '"');
  const known = new Set(allowed);
  const unknown = Object.keys(fields).filter((key) => !known.has(key));
  if (unknown.length === 0) return;
  const guide = FIELD_GUIDE[kind] ? 'knowledge/_templates/' + FIELD_GUIDE[kind] + '.md' : 'the schema';
  throw new Error(
    path + ': unknown frontmatter ' + (unknown.length === 1 ? 'field ' : 'fields ') +
    unknown.map((key) => '"' + key + '"').join(', ') +
    '. Author records use flat v2 keys; see ' + guide + '.',
  );
}

/**
 * Reject a key that no reader consumes inside a list entry.
 *
 * `assertFields` guards the top level only. The entry readers below take their
 * optional fields by name, so without this guard a misspelt `certainty` would
 * fall back to `documented`, and a misspelt translation would vanish from the
 * site without a trace.
 */
function assertEntryFields(entry: Record<string, unknown>, allowed: readonly string[], at: string): void {
  const known = new Set<string>(allowed);
  const unknown = Object.keys(entry).filter((key) => !known.has(key));
  if (unknown.length) {
    throw new Error(
      at + ': unknown field(s) ' + unknown.map((key) => '"' + key + '"').join(', ') +
      '; only ' + allowed.join(', ') + ' are read',
    );
  }
}

export interface GuideInput {
  state: ReviewState;
  timelineYear: number | null;
  people: string[];
  objects: string[];
  sources: string[];
}

export interface RawWork {
  id: string;
  fields: Record<string, unknown>;
  body: string;
  path: string;
}

export interface MarkdownRecord {
  id: string;
  fields: Record<string, unknown>;
  body: string;
  path: string;
}

export function stableId(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function splitFrontmatter(text: string): { fields: Record<string, unknown>; body: string } {
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(input);
  if (!header) throw new Error('Missing YAML frontmatter');
  const fields = parse(header[1], { uniqueKeys: true }) as unknown;
  if (!record(fields)) throw new Error('Frontmatter must be a mapping');
  return { fields, body: input.slice(header[0].length) };
}

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(path + ' must be non-empty text');
  return value.trim();
}

export function optionalText(value: unknown, path: string): string | null {
  if (value == null) return null;
  if (typeof value !== 'string') throw new Error(path + ' must be text or null');
  return value.trim() || null;
}

export function optionalNumber(value: unknown, path: string): number | null {
  if (value == null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(path + ' must be a number or null');
  return value;
}

export function integer(value: unknown, path: string): number | null {
  const parsed = optionalNumber(value, path);
  if (parsed != null && !Number.isInteger(parsed)) throw new Error(path + ' must be an integer');
  return parsed;
}

export function stringList(value: unknown, path: string): string[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || !item.trim())) {
    throw new Error(path + ' must be a list of non-empty strings');
  }
  return value.map((item) => (item as string).trim());
}

export function idList(value: unknown, path: string): string[] {
  const list = stringList(value, path);
  for (const id of list) if (!stableId(id)) throw new Error(path + ' contains an invalid stable ID: ' + id);
  if (new Set(list).size !== list.length) throw new Error(path + ' contains a duplicate ID');
  return list;
}

export function reviewState(value: unknown, path: string): ReviewState {
  if (value !== 'draft' && value !== 'reviewed') throw new Error(path + ' must be draft or reviewed');
  return value;
}

export function readReview(fields: Record<string, unknown>): { state: ReviewState; note: string | null; noteZh?: string | null } {
  return {
    state: reviewState(fields.reviewState, 'reviewState'),
    note: optionalText(fields.reviewNote, 'reviewNote'),
    ...(fields.reviewNoteZh == null ? {} : { noteZh: optionalText(fields.reviewNoteZh, 'reviewNoteZh') }),
  };
}

const DATE_KINDS = new Set<DateKind>(VOCAB.DATE_KINDS);
const CERTAINTIES = new Set<DateCertainty>(VOCAB.DATE_CERTAINTIES);
const DATE_MEANINGS = new Set<DateMeaning>(VOCAB.DATE_MEANINGS);

/** `date` + `kind` -> `dateKind`; keeps the flat frontmatter and its errors in step. */
function flatKey(prefix: string, name: string): string {
  return prefix + name[0].toUpperCase() + name.slice(1);
}

export function readDate(fields: Record<string, unknown>, prefix: string, at = ''): HistoricalDate {
  const key = (name: string) => at + flatKey(prefix, name);
  const kind = fields[flatKey(prefix, 'kind')];
  if (typeof kind !== 'string' || !DATE_KINDS.has(kind as DateKind)) throw new Error(key('kind') + ' is invalid');
  // A judgement about a date must be chosen by the author. A misspelt or
  // omitted field used to become `documented` without anyone noticing.
  const certainty = fields[flatKey(prefix, 'certainty')];
  if (certainty == null) {
    throw new Error(key('certainty') + ' is required (documented, approximate, disputed or unknown)');
  }
  if (typeof certainty !== 'string' || !CERTAINTIES.has(certainty as DateCertainty)) {
    throw new Error(key('certainty') + ' is invalid');
  }
  const meaning = fields[flatKey(prefix, 'meaning')];
  if (meaning != null && (typeof meaning !== 'string' || !DATE_MEANINGS.has(meaning as DateMeaning))) {
    throw new Error(key('meaning') + ' is invalid');
  }
  const startYear = integer(fields[flatKey(prefix, 'start')], key('start'));
  const startMonth = integer(fields[flatKey(prefix, 'month')], key('month'));
  const written = (name: string) => Object.prototype.hasOwnProperty.call(fields, flatKey(prefix, name));
  // A single date names one moment, so authors only write the start. An omitted
  // end is that same moment; an explicit null stays null so validation can
  // reject it instead of an end being invented.
  const endYear = written('end') ? integer(fields[flatKey(prefix, 'end')], key('end')) : kind === 'single' ? startYear : null;
  const endMonth = written('endMonth') ? integer(fields[flatKey(prefix, 'endMonth')], key('endMonth')) : kind === 'single' ? startMonth : null;
  return {
    kind: kind as DateKind,
    startYear,
    startMonth,
    endYear,
    endMonth,
    eraLabel: optionalText(fields[flatKey(prefix, 'era')], key('era')),
    original: optionalText(fields[flatKey(prefix, 'original')], key('original')),
    certainty: certainty as DateCertainty,
    ...(meaning == null ? {} : { meaning: meaning as DateMeaning }),
    note: optionalText(fields[flatKey(prefix, 'note')], key('note')),
  };
}

const ATTRIBUTION_ROLES = new Set<string>(VOCAB.ATTRIBUTION_ROLES);

export function readAttribution(value: unknown, path: string): Attribution[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error(path + ' must list at least one credit');
  return value.map((item, index) => {
    const at = path + '[' + index + ']';
    if (!record(item)) throw new Error(at + ' must be a mapping');
    assertEntryFields(item, ATTRIBUTION_FIELDS, at);
    const role = text(item.role, at + '.role');
    if (!ATTRIBUTION_ROLES.has(role)) throw new Error(at + '.role is unknown');
    const certainty = item.certainty;
    if (certainty == null) {
      throw new Error(at + '.certainty is required (documented, approximate, disputed or unknown)');
    }
    if (typeof certainty !== 'string' || !CERTAINTIES.has(certainty as DateCertainty)) {
      throw new Error(at + '.certainty is invalid');
    }
    return {
      role: role as Attribution['role'],
      name: text(item.name, at + '.name'),
      nameEn: optionalText(item.nameEn, at + '.nameEn'),
      ...(item.person == null ? {} : { personId: optionalText(item.person, at + '.person') }),
      certainty: certainty as DateCertainty,
      sourceRefs: idList(item.sources, at + '.sources'),
      note: optionalText(item.note, at + '.note'),
      ...(item.noteZh == null ? {} : { noteZh: optionalText(item.noteZh, at + '.noteZh') }),
    };
  });
}

const CLAIM_KINDS = new Set<string>(VOCAB.CLAIM_KINDS);
const CLAIM_STANCES = new Set<string>(VOCAB.CLAIM_STANCES);

export function readClaims(value: unknown, path: string): Claim[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value)) throw new Error(path + ' must be a list');
  return value.map((item, index) => {
    const at = path + '[' + index + ']';
    if (!record(item)) throw new Error(at + ' must be a mapping');
    assertEntryFields(item, CLAIM_FIELDS, at);
    const id = text(item.id, at + '.id');
    const kind = text(item.kind, at + '.kind');
    if (!CLAIM_KINDS.has(kind)) throw new Error(at + '.kind is unknown');
    const stance = item.stance ?? 'neutral';
    if (typeof stance !== 'string' || !CLAIM_STANCES.has(stance)) throw new Error(at + '.stance is invalid');
    const certainty = item.certainty;
    if (certainty == null) {
      throw new Error(at + ' (claim "' + id + '").certainty is required (documented, approximate, disputed or unknown)');
    }
    if (typeof certainty !== 'string' || !CERTAINTIES.has(certainty as DateCertainty)) {
      throw new Error(at + ' (claim "' + id + '").certainty is invalid');
    }
    const sourceRefs = idList(item.sources, at + '.sources');
    if (!sourceRefs.length) throw new Error(at + ' (claim "' + id + '") requires a source');
    return {
      id,
      kind: kind as Claim['kind'],
      predicate: text(item.predicate, at + '.predicate'),
      value: text(item.value, at + '.value'),
      voice: optionalText(item.voice, at + '.voice'),
      ...(item.person == null ? {} : { personId: optionalText(item.person, at + '.person') }),
      stance: stance as Claim['stance'],
      certainty: certainty as DateCertainty,
      sourceRefs,
      locator: text(item.locator, at + ' (claim "' + id + '").locator'),
      note: optionalText(item.note, at + '.note'),
      ...(item.noteZh == null ? {} : { noteZh: optionalText(item.noteZh, at + '.noteZh') }),
    };
  });
}

export function readVersion(fields: Record<string, unknown>): VersionAssertion | null {
  const hasVersion = ['versionLabel', 'versionBasis', 'versionSources', 'versionNote', 'versionNoteZh']
    .some((key) => fields[key] != null);
  if (!hasVersion) return null;
  return {
    label: text(fields.versionLabel, 'versionLabel'),
    basis: optionalText(fields.versionBasis, 'versionBasis'),
    sourceRefs: idList(fields.versionSources, 'versionSources'),
    note: optionalText(fields.versionNote, 'versionNote'),
    ...(fields.versionNoteZh == null ? {} : { noteZh: optionalText(fields.versionNoteZh, 'versionNoteZh') }),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * An ATX heading line. Markdown allows more than one space or tab after the
 * hashes and an optional closing sequence, so those forms are accepted here;
 * they are formatting, not missing content.
 */
function headingLine(level: number, text: string): RegExp {
  return new RegExp('^#{' + level + '}[ \\t]+' + escapeRegExp(text) + '(?:[ \\t]+#+)?[ \\t]*$', 'gm');
}

/** Every H2, including an empty one, for reporting unknown sections. */
const ANY_H2 = /^##(?!#)[ \t]*(.*?)(?:[ \t]+#+)?[ \t]*$/gm;

/**
 * Split a body under one H2 into language halves. Text before the first
 * language heading used to be dropped without a trace, so it is an error here.
 */
function languageHalves(body: string, at: string): { zh: string; en: string; hasZh: boolean; hasEn: boolean } {
  const zhMatches = [...body.matchAll(headingLine(3, '中文'))];
  const enMatches = [...body.matchAll(headingLine(3, 'English'))];
  if (zhMatches.length > 1) throw new Error(at + ': duplicate "### 中文" heading; a second block would be dropped');
  if (enMatches.length > 1) throw new Error(at + ': duplicate "### English" heading; a second block would be dropped');
  const zh = zhMatches[0];
  const en = enMatches[0];
  if (!zh && !en) throw new Error(at + ': expected a "### 中文" or "### English" section');
  const first = zh && en ? (zh.index < en.index ? zh : en) : (zh ?? en);
  const preamble = body.slice(0, first.index).trim();
  if (preamble) {
    throw new Error(
      at + ': text before the first language heading would be dropped ("' + excerpt(preamble) +
      '"); move it under "### 中文" or "### English"',
    );
  }
  const cut = (start: RegExpExecArray, next?: RegExpExecArray) =>
    body.slice(start.index + start[0].length, next?.index).trim();
  return {
    zh: zh ? cut(zh, en && en.index > zh.index ? en : undefined) : '',
    en: en ? cut(en, zh && zh.index > en.index ? zh : undefined) : '',
    hasZh: Boolean(zh),
    hasEn: Boolean(en),
  };
}

/** Split a body under one H2 into the optional `### 中文` and `### English` halves. */
export function languageSections(body: string, at = ''): { zh: string; en: string } {
  const halves = languageHalves(body, at || 'body');
  if (!halves.hasZh) throw new Error((at || 'body') + ': missing "### 中文" section');
  if (!halves.zh) throw new Error((at || 'body') + ': Chinese section is empty');
  return { zh: halves.zh, en: halves.en };
}

/**
 * Notes may be recorded in one language while the translation is still open.
 * A missing half is empty, never machine-filled.
 */
export function optionalLanguageSections(body: string, at = ''): { zh: string; en: string } {
  const halves = languageHalves(body, at || 'body');
  return { zh: halves.zh, en: halves.en };
}

/** One H2 section, rejecting duplicates that would silently lose the second. */
export function h2Section(body: string, heading: string, at = ''): string | null {
  const matches = [...body.matchAll(headingLine(2, heading))];
  if (matches.length > 1) {
    throw new Error((at || 'body') + ': duplicate "## ' + heading + '" sections; only the first was read before, so the second was lost');
  }
  const match = matches[0];
  if (!match) return null;
  const rest = body.slice(match.index + match[0].length);
  const next = /^##(?!#)[ \t]+[^\n]*$/m.exec(rest);
  return rest.slice(0, next?.index).trim();
}

/** Reject prose outside the H2 sections, which no reader would compile. */
export function assertNoStrayPreamble(body: string, at: string): void {
  const firstH2 = /^##(?!#)[ \t]+/m.exec(body);
  const preamble = (firstH2 ? body.slice(0, firstH2.index) : body).trim();
  const withoutTitle = preamble.replace(/^#[ \t]+[^\n]*\n?/, '').trim();
  if (withoutTitle) {
    throw new Error(
      at + ': text before the first "## " section would be dropped ("' + excerpt(withoutTitle) +
      '"); move it into a section',
    );
  }
}

/** Reject an H2 whose text no reader would compile. */
export function assertKnownSections(body: string, allowed: readonly string[], at: string): void {
  const known = new Set(allowed);
  for (const match of body.matchAll(ANY_H2)) {
    const heading = match[1].trim();
    if (!known.has(heading)) {
      throw new Error(
        at + ': unexpected "## ' + heading + '" section; its text is not compiled. Allowed sections: ' +
        allowed.map((name) => '"## ' + name + '"').join(', '),
      );
    }
  }
}

function excerpt(value: string): string {
  const flat = value.replace(/\s+/g, ' ').trim();
  return flat.length > 40 ? flat.slice(0, 40) + '…' : flat;
}

/**
 * Read a `## 待考` list without dropping text.
 *
 * A list item may continue on an indented line or on the immediately following
 * line (Markdown lazy continuation). Anything else is reported with its line
 * number instead of being silently discarded. Nested markers are flattened
 * into separate notes rather than losing their text.
 */
export function bullets(text: string | null, at = ''): string[] {
  if (!text) return [];
  const notes: string[] = [];
  let current = -1;
  let sawBlank = false;
  text.split('\n').forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      sawBlank = true;
      return;
    }
    const item = /^(?:[-*]|\d+[.)])[ \t]+(.*)$/.exec(trimmed);
    if (item) {
      const content = item[1].trim();
      if (!content) {
        throw new Error((at || 'list') + ' line ' + (index + 1) + ': empty list item');
      }
      notes.push(content);
      current = notes.length - 1;
      sawBlank = false;
      return;
    }
    if (current >= 0 && (!sawBlank || /^[ \t]/.test(line))) {
      notes[current] = notes[current] + ' ' + trimmed;
      sawBlank = false;
      return;
    }
    throw new Error(
      (at || 'list') + ' line ' + (index + 1) + ': "' + excerpt(trimmed) +
      '" is not a "- " list item or an indented continuation and would be dropped',
    );
  });
  return notes;
}

const GUIDE_KEYS = ['guideState', 'guideTimelineYear', 'guidePeople', 'guideObjects', 'guideSources'] as const;

export function readGuide(fields: Record<string, unknown>, body: string, at = ''): (GuideInput & { zh: string; en: string }) | null {
  const section = h2Section(body, '导读', at || 'guide');
  const configured = GUIDE_KEYS.some((key) => fields[key] != null);
  if (!configured) {
    if (section != null) {
      throw new Error(
        (at || 'guide') + ': body has a "## 导读" section but no guide* frontmatter; the section would be dropped. ' +
        'Add guideState, guideTimelineYear, guidePeople, guideObjects and guideSources, or remove the section.',
      );
    }
    return null;
  }
  if (!section) throw new Error((at || 'guide') + ': guide requires a "## 导读" body section');
  const languages = languageSections(section, at + ' section "导读"');
  const year = fields.guideTimelineYear;
  if (year != null && (typeof year !== 'number' || !Number.isInteger(year) || year === 0)) {
    throw new Error('guideTimelineYear must be a nonzero integer');
  }
  return {
    state: reviewState(fields.guideState, 'guideState'),
    timelineYear: year == null ? null : year,
    people: idList(fields.guidePeople, 'guidePeople'),
    objects: idList(fields.guideObjects, 'guideObjects'),
    sources: idList(fields.guideSources, 'guideSources'),
    zh: languages.zh,
    en: languages.en,
  };
}

function readWorkBody(body: string, at: string): { backgroundZh: string; background: string; notesZh: string[]; notes: string[] } {
  assertNoStrayPreamble(body, at);
  assertKnownSections(body, ['背景', '待考', '导读'], at);
  const backgroundSection = h2Section(body, '背景', at);
  if (!backgroundSection) throw new Error(at + ': work body needs a "## 背景" section');
  const background = optionalLanguageSections(backgroundSection, at + ' section "背景"');
  const notesSection = h2Section(body, '待考', at);
  let notesZh: string[] = [];
  let notes: string[] = [];
  if (notesSection) {
    const languages = optionalLanguageSections(notesSection, at + ' section "待考"');
    const zhNotes = bullets(languages.zh, at + ' section "待考" Chinese');
    const enNotes = bullets(languages.en, at + ' section "待考" English');
    notesZh = zhNotes;
    notes = enNotes.length ? enNotes : zhNotes;
    if (zhNotes.length && enNotes.length && zhNotes.length !== enNotes.length) {
      throw new Error(at + ': work notes must have the same Chinese and English count');
    }
    if (notesZh.length !== notes.length) notesZh = [];
  }
  return {
    backgroundZh: background.zh,
    background: background.en || background.zh,
    notesZh,
    notes,
  };
}

export function readWork(recordInput: MarkdownRecord): { work: Work; guide: (GuideInput & { zh: string; en: string }) | null } {
  const f = recordInput.fields;
  const at = recordInput.path;
  const body = readWorkBody(recordInput.body, at);
  const claims = readClaims(f.claims, 'claims');
  const work: Work = {
    id: recordInput.id,
    titles: { zh: text(f.titleZh, 'titleZh'), en: optionalText(f.titleEn, 'titleEn') ?? text(f.titleZh, 'titleZh') },
    aliases: stringList(f.aliases, 'aliases'),
    attribution: readAttribution(f.attribution, 'attribution'),
    studyCategory: text(f.studyCategory, 'studyCategory') as StudyCategory,
    dynastyId: text(f.dynastyId, 'dynastyId') as Work['dynastyId'],
    dynastyQualifier: optionalText(f.dynastyQualifier, 'dynastyQualifier'),
    compositionDate: readDate(f, 'date'),
    script: optionalText(f.script, 'script'),
    background: body.background,
    ...(body.backgroundZh ? { backgroundZh: body.backgroundZh } : {}),
    sourceRefs: idList(f.sources, 'sources'),
    review: readReview(f),
    ...(claims ? { claims } : {}),
    notes: body.notes,
    ...(body.notesZh.length ? { notesZh: body.notesZh } : {}),
  };
  if (work.studyCategory !== 'bei' && work.studyCategory !== 'tie') throw new Error('studyCategory must be bei or tie');
  if (work.notesZh && work.notesZh.length !== work.notes.length) throw new Error('notesZh must align with notes');
  const guide = readGuide(f, recordInput.body, at);
  return { work, guide };
}

const OBJECT_TYPES = new Set<ObjectType>(VOCAB.OBJECT_TYPES);
const SURVIVAL = new Set<SurvivalStatus>(VOCAB.SURVIVAL_STATUSES);
const RELATIONSHIP_TYPES = new Set<string>(VOCAB.RELATIONSHIP_TYPES);
const LOCATION_KINDS = new Set<string>(VOCAB.LOCATION_KINDS);
const EVENT_TYPES = new Set<string>(VOCAB.EVENT_TYPES);

function readCollection(fields: Record<string, unknown>): CollectionAssertion {
  const kind = text(fields.collectionKind, 'collectionKind');
  if (!LOCATION_KINDS.has(kind)) throw new Error('collectionKind is invalid');
  return {
    locationKind: kind as CollectionAssertion['locationKind'],
    placeId: optionalText(fields.collectionPlace, 'collectionPlace'),
    sourceRefs: idList(fields.collectionSources, 'collectionSources'),
    sourceAccessedAt: text(fields.collectionAccessedAt, 'collectionAccessedAt'),
    assertionAsOf: optionalText(fields.collectionAsOf, 'collectionAsOf'),
    note: optionalText(fields.collectionNote, 'collectionNote'),
    ...(fields.collectionNoteZh == null ? {} : { noteZh: optionalText(fields.collectionNoteZh, 'collectionNoteZh') }),
  };
}

function readEvents(value: unknown, objectId: string, path: string): ProvenanceEvent[] {
  if (value == null) return [];
  if (!Array.isArray(value)) throw new Error(path + ' must be a list');
  return value.map((item, index) => {
    const at = path + '[' + index + ']';
    if (!record(item)) throw new Error(at + ' must be a mapping');
    assertEntryFields(item, EVENT_FIELDS, at);
    const type = text(item.type, at + '.type');
    if (!EVENT_TYPES.has(type)) throw new Error(at + '.type is invalid');
    const certainty = item.certainty;
    if (certainty == null) {
      throw new Error(at + '.certainty is required (documented, approximate, disputed or unknown)');
    }
    if (typeof certainty !== 'string' || !CERTAINTIES.has(certainty as DateCertainty)) {
      throw new Error(at + '.certainty is invalid');
    }
    return {
      id: text(item.id, at + '.id'),
      objectId,
      type: type as ProvenanceEvent['type'],
      date: readDate(item, 'date', at + '.'),
      placeId: optionalText(item.place, at + '.place'),
      placeWording: optionalText(item.placeWording, at + '.placeWording'),
      ...(item.referencePlace == null ? {} : { referencePlaceId: optionalText(item.referencePlace, at + '.referencePlace') }),
      referenceNote: optionalText(item.referenceNote, at + '.referenceNote'),
      ...(item.referenceNoteZh == null ? {} : { referenceNoteZh: optionalText(item.referenceNoteZh, at + '.referenceNoteZh') }),
      shortLabel: optionalText(item.shortLabel, at + '.shortLabel'),
      ...(item.shortLabelZh == null ? {} : { shortLabelZh: optionalText(item.shortLabelZh, at + '.shortLabelZh') }),
      summary: text(item.summary, at + '.summary'),
      ...(item.summaryZh == null ? {} : { summaryZh: optionalText(item.summaryZh, at + '.summaryZh') }),
      sourceRefs: idList(item.sources, at + '.sources'),
      certainty: certainty as DateCertainty,
    };
  });
}

function readRelationships(value: unknown, path: string): ObjectRelationship[] {
  if (value == null) return [];
  if (!Array.isArray(value)) throw new Error(path + ' must be a list');
  return value.map((item, index) => {
    const at = path + '[' + index + ']';
    if (!record(item)) throw new Error(at + ' must be a mapping');
    assertEntryFields(item, OBJECT_RELATIONSHIP_FIELDS, at);
    const type = text(item.type, at + '.type');
    if (!RELATIONSHIP_TYPES.has(type)) throw new Error(at + '.type is invalid');
    return {
      type: type as ObjectRelationship['type'],
      targetObjectId: text(item.target, at + '.target'),
      sourceRefs: idList(item.sources, at + '.sources'),
      note: optionalText(item.note, at + '.note'),
    };
  });
}

function readMedia(value: unknown, objectId: string, path: string): MediaItem[] {
  if (value == null) return [];
  if (!Array.isArray(value)) throw new Error(path + ' must be a list');
  return value.map((item, index) => {
    const at = path + '[' + index + ']';
    if (!record(item)) throw new Error(at + ' must be a mapping');
    assertEntryFields(item, MEDIA_FIELDS, at);
    const asset = text(item.asset, at + '.asset');
    return {
      id: text(item.id, at + '.id'),
      objectId,
      assetPathOrUrl: asset,
      width: integer(item.width, at + '.width'),
      height: integer(item.height, at + '.height'),
      creator: text(item.creator, at + '.creator'),
      sourceRefs: idList(item.sources, at + '.sources'),
      license: text(item.license, at + '.license'),
      credit: text(item.credit, at + '.credit'),
      rightsEvidence: text(item.rightsEvidence, at + '.rightsEvidence'),
      acquiredAt: text(item.acquiredAt, at + '.acquiredAt'),
    };
  });
}

export function readObject(recordInput: MarkdownRecord): { object: ObjectRecord; media: MediaItem[] } {
  const f = recordInput.fields;
  const objectType = text(f.objectType, 'objectType');
  if (!OBJECT_TYPES.has(objectType as ObjectType)) throw new Error('objectType is invalid');
  const survival = text(f.survival, 'survival');
  if (!SURVIVAL.has(survival as SurvivalStatus)) throw new Error('survival is invalid');
  const dimensions = f.dimensionsRaw == null && f.dimensionsNote == null ? null : {
    raw: text(f.dimensionsRaw, 'dimensionsRaw'),
    note: optionalText(f.dimensionsNote, 'dimensionsNote'),
  };
  const version = readVersion(f);
  const at = recordInput.path;
  assertNoStrayPreamble(recordInput.body, at);
  assertKnownSections(recordInput.body, ['待考'], at);
  const notesSection = h2Section(recordInput.body, '待考', at);
  let notesZh: string[] = [];
  let notes: string[] = [];
  if (notesSection) {
    const languages = optionalLanguageSections(notesSection, at + ' section "待考"');
    const zhNotes = bullets(languages.zh, at + ' section "待考" Chinese');
    const enNotes = bullets(languages.en, at + ' section "待考" English');
    notesZh = zhNotes;
    notes = enNotes.length ? enNotes : zhNotes;
    if (zhNotes.length && enNotes.length && zhNotes.length !== enNotes.length) {
      throw new Error(at + ': object notes must have the same Chinese and English count');
    }
    if (notesZh.length !== notes.length) notesZh = [];
  }
  const claims = readClaims(f.claims, 'claims');
  const object: ObjectRecord = {
    id: recordInput.id,
    workId: text(f.work, 'work'),
    objectType: objectType as ObjectType,
    titles: { zh: text(f.titleZh, 'titleZh'), en: optionalText(f.titleEn, 'titleEn') ?? text(f.titleZh, 'titleZh') },
    productionDate: readDate(f, 'date'),
    catalogNumber: optionalText(f.catalogNumber, 'catalogNumber'),
    dimensions,
    survivalStatus: survival as SurvivalStatus,
    relationships: readRelationships(f.relationships, 'relationships'),
    currentCollection: readCollection(f),
    provenanceEvents: readEvents(f.events, recordInput.id, 'events'),
    ...(f.attribution == null ? {} : { attribution: readAttribution(f.attribution, 'attribution') }),
    ...(version ? { version } : {}),
    review: readReview(f),
    ...(claims ? { claims } : {}),
    notes,
    ...(notesZh.length ? { notesZh } : {}),
  };
  return { object, media: readMedia(f.media, recordInput.id, 'media') };
}

/**
 * People and note articles keep the original `## 中文` / `## English` layout so
 * existing GitHub and Obsidian links continue to read naturally.
 */
function articleLanguageSections(body: string): { zh: string; en: string } {
  const zh = /^## 中文[ \t]*$/m.exec(body);
  if (!zh) throw new Error('Missing "## 中文" section');
  const en = /^## English[ \t]*$/m.exec(body);
  const zhBody = body.slice(zh.index + zh[0].length, en?.index).trim();
  const enBody = en ? body.slice(en.index + en[0].length).trim() : '';
  if (!zhBody) throw new Error('Chinese section is empty');
  return { zh: zhBody, en: enBody };
}

export function readPerson(recordInput: MarkdownRecord): {
  id: string;
  titleZh: string;
  titleEn: string;
  state: ReviewState;
  works: string[];
  objects: string[];
  sources: string[];
  aliases: string[];
  dynastyId?: DynastyId;
  dynastySource?: string;
  zh: string;
  en: string;
} {
  const f = recordInput.fields;
  const body = articleLanguageSections(recordInput.body);
  const sources = idList(f.sources, 'sources');
  const dynastyValue = optionalText(f.dynastyId, 'dynastyId');
  let dynastyId: DynastyId | undefined;
  if (dynastyValue != null) {
    if (!isDynastyId(dynastyValue)) throw new Error('Unknown dynastyId: ' + dynastyValue);
    dynastyId = dynastyValue;
  }
  const dynastySource = optionalText(f.dynastySource, 'dynastySource') ?? undefined;
  if (dynastySource && !sources.includes(dynastySource)) {
    throw new Error('dynastySource must be listed in sources: ' + dynastySource);
  }
  return {
    id: recordInput.id,
    titleZh: text(f.titleZh, 'titleZh'),
    titleEn: optionalText(f.titleEn, 'titleEn') ?? text(f.titleZh, 'titleZh'),
    state: reviewState(f.state, 'state'),
    works: idList(f.works, 'works'),
    objects: idList(f.objects, 'objects'),
    sources,
    aliases: stringList(f.aliases, 'aliases'),
    dynastyId,
    dynastySource,
    zh: body.zh,
    en: body.en,
  };
}

export function readNote(recordInput: MarkdownRecord): {
  id: string;
  titleZh: string;
  titleEn: string;
  state: ReviewState;
  works: string[];
  objects: string[];
  sources: string[];
  zh: string;
  en: string;
} {
  return readPerson(recordInput);
}

const PLACE_KINDS = new Set<string>(VOCAB.PLACE_KINDS);
const PROVINCES = new Set<string>(PROVINCE_IDS);
const PRECISIONS = new Set<string>(VOCAB.COORDINATE_PRECISIONS);
const METHODS = new Set<string>(VOCAB.COORDINATE_METHODS);
const VERIFICATIONS = new Set<string>(VOCAB.COORDINATE_VERIFICATIONS);

export function readPlace(recordInput: MarkdownRecord): Place {
  const f = recordInput.fields;
  const kind = text(f.kind, 'kind');
  if (!PLACE_KINDS.has(kind)) throw new Error('kind is invalid');
  const province = optionalText(f.province, 'province');
  if (province && !PROVINCES.has(province)) {
    throw new Error('province must be one of: ' + PROVINCE_IDS.join(', '));
  }
  let coordinates: Coordinates | null = null;
  const hasCoordinates = ['coordinateLongitude', 'coordinateLatitude', 'coordinatePrecision', 'coordinateMethod']
    .some((key) => f[key] != null);
  if (hasCoordinates) {
    const precision = text(f.coordinatePrecision, 'coordinatePrecision');
    const method = text(f.coordinateMethod, 'coordinateMethod');
    const verification = text(f.coordinateVerification, 'coordinateVerification');
    if (!PRECISIONS.has(precision)) throw new Error('coordinatePrecision is invalid');
    if (!METHODS.has(method)) throw new Error('coordinateMethod is invalid');
    if (!VERIFICATIONS.has(verification)) throw new Error('coordinateVerification is invalid');
    const longitude = optionalNumber(f.coordinateLongitude, 'coordinateLongitude');
    const latitude = optionalNumber(f.coordinateLatitude, 'coordinateLatitude');
    if (longitude === null || latitude === null) {
      throw new Error('coordinates require both coordinateLongitude and coordinateLatitude');
    }
    coordinates = {
      longitude,
      latitude,
      crs: 'WGS84',
      precision: precision as Coordinates['precision'],
      sourceRefs: idList(f.coordinateSources, 'coordinateSources'),
      method: method as Coordinates['method'],
      verification: verification as Coordinates['verification'],
      note: optionalText(f.coordinateNote, 'coordinateNote'),
      ...(f.coordinateNoteZh == null ? {} : { noteZh: optionalText(f.coordinateNoteZh, 'coordinateNoteZh') }),
    };
  }
  return {
    id: recordInput.id,
    names: { zh: text(f.nameZh, 'nameZh'), en: optionalText(f.nameEn, 'nameEn') ?? text(f.nameZh, 'nameZh') },
    historicalName: optionalText(f.historicalName, 'historicalName'),
    kind: kind as Place['kind'],
    province: province as Place['province'],
    coordinates,
    sourceRefs: idList(f.sources, 'sources'),
    notes: stringList(f.notes, 'notes'),
    ...(f.notesZh == null ? {} : { notesZh: stringList(f.notesZh, 'notesZh') }),
  };
}

export function readSource(recordInput: MarkdownRecord): Source {
  const f = recordInput.fields;
  const kind = optionalText(f.kind, 'kind') ?? 'web';
  if (kind !== 'web' && kind !== 'book') throw new Error('kind must be web or book');
  const url = optionalText(f.url, 'url');
  if (kind === 'web' && !url) throw new Error('A web source needs a URL');
  return {
    id: recordInput.id,
    kind,
    title: text(f.title, 'title'),
    publisher: text(f.publisher, 'publisher'),
    url,
    publicationDate: optionalText(f.publicationDate, 'publicationDate'),
    accessedAt: text(f.accessedAt, 'accessedAt'),
    locator: optionalText(f.locator, 'locator'),
    note: optionalText(f.note, 'note'),
  };
}

/** Deterministic key order for the compiled interface. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, null, 2) + '\n';
}
