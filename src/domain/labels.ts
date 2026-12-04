/**
 * Bilingual labels for the controlled vocabularies in `src/domain/vocab.ts`.
 *
 * One table per vocabulary, one place per language. The interface
 * dictionaries (`src/i18n/zh.ts`, `src/i18n/en.ts`), the generated GitHub
 * catalogue (`scripts/lib/catalogue.ts`) and the map marker text
 * (`src/map/markers.ts`) all reference these objects instead of keeping their
 * own copies, so a vocabulary key cannot be labelled in one view and missing
 * in another. The interface enforces exact key coverage at compile time;
 * `tests/vocab.test.ts` re-checks it at run time.
 *
 * Pure data only: no imports from React, i18n context or components, so the
 * catalogue generator may use it inside the compiler isolation boundary.
 */

import type {
  ATTRIBUTION_ROLES,
  CLAIM_KINDS,
  CLAIM_STANCES,
  COORDINATE_PRECISIONS,
  DATE_CERTAINTIES,
  DATE_MEANINGS,
  EVENT_TYPES,
  LOCATION_KINDS,
  NOTE_CATEGORIES,
  NOTE_PERIODS,
  OBJECT_TYPES,
  RELATIONSHIP_TYPES,
  STUDY_CATEGORIES,
  SURVIVAL_STATUSES,
} from './vocab';

type Keys<Values extends readonly string[]> = { [Key in Values[number]]: string };

export interface VocabLabels {
  study: Keys<typeof STUDY_CATEGORIES>;
  objectType: Keys<typeof OBJECT_TYPES>;
  survival: Keys<typeof SURVIVAL_STATUSES>;
  locationKind: Keys<typeof LOCATION_KINDS>;
  attributionRole: Keys<typeof ATTRIBUTION_ROLES>;
  attributionRoleShort: Keys<typeof ATTRIBUTION_ROLES>;
  claimKind: Keys<typeof CLAIM_KINDS>;
  claimStance: Keys<typeof CLAIM_STANCES>;
  dateMeaning: Keys<typeof DATE_MEANINGS>;
  eventType: Keys<typeof EVENT_TYPES>;
  certainty: Keys<typeof DATE_CERTAINTIES>;
  precision: Keys<typeof COORDINATE_PRECISIONS>;
  relationship: Keys<typeof RELATIONSHIP_TYPES>;
}

export const zhVocab: VocabLabels = {
  study: { bei: '碑', tie: '帖' },
  objectType: {
    'ink-manuscript': '墨迹',
    'manuscript-copy': '墨迹摹本',
    'original-stele': '原石',
    'cliff-inscription': '摩崖',
    'bronze-vessel': '青铜器',
    recarving: '翻刻',
    rubbing: '拓本',
    fragment: '残石',
  },
  survival: { surviving: '存世', lost: '已佚', unknown: '不详' },
  locationKind: {
    'collection-institution': '收藏机构',
    'in-situ': '原址保存',
    'last-known': '最后已知地点',
    unknown: '地点不详',
  },
  attributionRole: {
    'author-and-calligrapher': '撰文并书丹',
    author: '撰文',
    calligrapher: '书丹',
    copyist: '摹写',
    'colophon-author': '题跋',
    engraver: '刻字',
    'title-writer': '篆额',
    compiler: '集字',
    sponsor: '立石',
    unknown: '未署名',
  },
  attributionRoleShort: {
    'author-and-calligrapher': '撰并书',
    author: '撰',
    calligrapher: '书',
    copyist: '摹',
    'colophon-author': '跋',
    engraver: '刻',
    'title-writer': '篆额',
    compiler: '集',
    sponsor: '立石',
    unknown: '未署名',
  },
  claimKind: {
    'source-report': '来源记载',
    'scholarly-opinion': '学术意见',
    'editor-interpretation': '编辑解释',
  },
  claimStance: { supports: '支持', questions: '质疑', neutral: '陈述' },
  dateMeaning: {
    composition: '创作',
    publication: '刊行',
    colophon: '题跋',
    production: '制作',
    discovery: '出土',
    accession: '入藏',
    other: '其他',
  },
  eventType: {
    composition: '撰书',
    carving: '刻石',
    discovery: '出土',
    relocation: '迁移',
    custody: '保管',
    'rubbing-taken': '拓制',
    accession: '入藏',
    documented: '见于记载',
    other: '其他',
  },
  certainty: {
    documented: '有明确记载',
    approximate: '约略',
    disputed: '有争议',
    unknown: '不详',
  },
  precision: { site: '具体地点', institution: '机构', city: '城市', region: '区域' },
  relationship: { 'rubbing-of': '拓自', 'recarving-of': '翻刻自', 'fragment-of': '残件所属' },
};

export const enVocab: VocabLabels = {
  study: { bei: 'Inscriptions', tie: 'Modelbooks' },
  objectType: {
    'ink-manuscript': 'Ink manuscript',
    'manuscript-copy': 'Manuscript copy',
    'original-stele': 'Original stele',
    'cliff-inscription': 'Cliff inscription',
    'bronze-vessel': 'Bronze vessel',
    recarving: 'Recarving',
    rubbing: 'Rubbing',
    fragment: 'Fragment',
  },
  survival: { surviving: 'Surviving', lost: 'Lost', unknown: 'Unknown' },
  locationKind: {
    'collection-institution': 'Collection institution',
    'in-situ': 'In situ',
    'last-known': 'Last known location',
    unknown: 'Unknown location',
  },
  attributionRole: {
    'author-and-calligrapher': 'Text and calligraphy',
    author: 'Text',
    calligrapher: 'Calligraphy',
    copyist: 'Copyist',
    'colophon-author': 'Colophon',
    engraver: 'Carved by',
    'title-writer': 'Seal script',
    compiler: 'Compiled by',
    sponsor: 'Erected by',
    unknown: 'Unrecorded',
  },
  attributionRoleShort: {
    'author-and-calligrapher': 'text and script',
    author: 'text',
    calligrapher: 'script',
    copyist: 'copy',
    'colophon-author': 'colophon',
    engraver: 'carved',
    'title-writer': 'seal',
    compiler: 'compiled',
    sponsor: 'erected',
    unknown: 'unrecorded',
  },
  claimKind: {
    'source-report': 'Source report',
    'scholarly-opinion': 'Scholarly opinion',
    'editor-interpretation': 'Editorial interpretation',
  },
  claimStance: { supports: 'Supports', questions: 'Questions', neutral: 'Reports' },
  dateMeaning: {
    composition: 'Composition',
    publication: 'Publication',
    colophon: 'Colophon',
    production: 'Production',
    discovery: 'Discovery',
    accession: 'Accession',
    other: 'Other',
  },
  eventType: {
    composition: 'Composition',
    carving: 'Carving',
    discovery: 'Discovery',
    relocation: 'Move',
    custody: 'Custody',
    'rubbing-taken': 'Rubbing taken',
    accession: 'Accession',
    documented: 'Documented',
    other: 'Other',
  },
  certainty: {
    documented: 'Documented',
    approximate: 'Approximate',
    disputed: 'Disputed',
    unknown: 'Unknown',
  },
  precision: { site: 'site', institution: 'institution', city: 'city', region: 'region' },
  relationship: { 'rubbing-of': 'Rubbing of', 'recarving-of': 'Recarving of', 'fragment-of': 'Fragment of' },
};

/** Reading-note vocabularies, used only by the lazy library route. */
export interface NoteVocabLabels {
  noteCategory: Keys<typeof NOTE_CATEGORIES>;
  notePeriod: Keys<typeof NOTE_PERIODS>;
}

export const zhNoteVocab: NoteVocabLabels = {
  noteCategory: { topic: '时代专题', path: '阅读路径', 'close-reading': '单篇细读', books: '书库', shulun: '古代书论' },
  notePeriod: {
    'pre-qin': '先秦',
    'qin-han': '秦汉',
    'wei-jin': '魏晋',
    'northern-southern': '南北朝',
    'sui-tang': '隋唐',
    song: '宋代',
    'yuan-ming': '元明',
    'qing-modern': '清近代',
    tang: '唐',
  },
};

export const enNoteVocab: NoteVocabLabels = {
  noteCategory: { topic: 'Period topics', path: 'Reading paths', 'close-reading': 'Close readings', books: 'Bookshelf', shulun: 'Classical writings' },
  notePeriod: {
    'pre-qin': 'Pre-Qin',
    'qin-han': 'Qin and Han',
    'wei-jin': 'Wei and Jin',
    'northern-southern': 'Northern and Southern Dynasties',
    'sui-tang': 'Sui and Tang',
    song: 'Song',
    'yuan-ming': 'Yuan and Ming',
    'qing-modern': 'Qing and modern',
    tang: 'Tang',
  },
};
