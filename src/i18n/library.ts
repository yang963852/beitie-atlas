/**
 * Reading-room copy for the lazy library route.
 *
 * The strings live in `src/i18n` with the rest of the interface wording, but
 * the dictionary is imported only by the lazy reading-room views, so the entry
 * chunk keeps its small first paint.
 */
import { EDITION_LABEL } from '../domain/version';
import { useLocale } from './index';

const words = {
  zh: {
    works: '作品',
    people: '书家',
    notes: '读帖笔记',
    title: '读帖',
    collection: '实物图录',
    beta: EDITION_LABEL.zh,
    feedback: '反馈',
    contribute: '补充资料',
    github: '在 GitHub 阅读',
    download: '下载完整知识库（ZIP）',
    search: {
      works: '搜索作品',
      people: '搜索书家',
      notes: '搜索读帖笔记',
    },
    empty: '未找到相关条目。',
    clear: '清除搜索',
    notesEmptyTitle: '读帖笔记暂未收录',
    notesEmptyBody: '这一轮编辑取舍移除了此前的笔记。若你在临写中有一条具体的观察、出处与可复核的读法，欢迎通过投稿入口写下来；经编辑核对后，这里会自动恢复列表。',
    noteGoneTitle: '这篇笔记已不在收录范围',
    noteGoneBody: '此前的读帖笔记已按编辑取舍移除；作品与书家的记录仍在。你可以返回读帖，或投稿一条新的观察。',
    backChronology: '返回编年',
    objects: '传世实物',
    objectsHeading: '选择一件实物',
    objectsHint: '选择一件实物。每件实物只显示自己的履历。',
    selectedObject: '当前实物',
    objectMap: '在地图与完整记录中查看',
    noObjects: '本项目尚未收录可辨实物。',
    claims: '异说与意见',
    roles: '关联作品与角色',
    relations: '人物往来',
    sources: '参考出处',
    authored: '作品导读',
    none: '条目尚未收录',
    home: '返回读帖',
    unknownPlace: '收藏地待考',
  },
  en: {
    works: 'Works',
    people: 'Calligraphers',
    notes: 'Reading notes',
    title: 'Reading room',
    collection: 'Object catalogue',
    beta: EDITION_LABEL.en,
    feedback: 'Feedback',
    contribute: 'Suggest a source',
    github: 'Read on GitHub',
    download: 'Download the full library (ZIP)',
    search: {
      works: 'Search works',
      people: 'Search calligraphers',
      notes: 'Search reading notes',
    },
    empty: 'No matching entries.',
    clear: 'Clear search',
    notesEmptyTitle: 'Reading notes are not being collected',
    notesEmptyBody: 'This editorial round removed the earlier notes. If a copying session gave you a concrete observation, a source and a checkable reading, send it through the contribution entry; the list returns automatically once an editor verifies the first note.',
    noteGoneTitle: 'This note is no longer collected',
    noteGoneBody: 'The earlier reading notes were removed in this editorial round; work and calligrapher records remain. Return to the reading room, or contribute a new observation.',
    backChronology: 'Back to the chronology',
    objects: 'Surviving witnesses',
    objectsHeading: 'Choose a witness',
    objectsHint: 'Choose a witness. Each witness keeps its own record.',
    selectedObject: 'Selected witness',
    objectMap: 'Open the map and full record',
    noObjects: 'No identifiable witness is catalogued yet.',
    claims: 'Claims and opinions',
    roles: 'Works and roles',
    relations: 'Documented relationships',
    sources: 'Sources',
    authored: 'Reading guide',
    none: 'Entry unavailable',
    home: 'Back to the reading room',
    unknownPlace: 'Holding unknown',
  },
} as const;

export function useLibraryStrings() {
  const { locale } = useLocale();
  return words[locale];
}
