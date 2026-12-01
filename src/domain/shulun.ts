export const chapters = {
  bifa: { zh: '笔法篇', en: 'Brushwork', scope: '执笔、运腕与点画', scopeEn: 'Grip, wrist movement and strokes' },
  jieti: { zh: '结体篇', en: 'Character structure', scope: '间架、疏密与相让', scopeEn: 'Spacing and balance within a character' },
  zhangfa: { zh: '章法篇', en: 'Composition', scope: '行款、布白与通篇呼应', scopeEn: 'Lines, blank space and the whole composition' },
} as const;

export type Chapter = keyof typeof chapters;
export const chapterIds = Object.keys(chapters) as Chapter[];
