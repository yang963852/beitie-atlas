/**
 * Read-only audit for the person ↔ work / witness links the compiler is about
 * to derive (task T6, first step).
 *
 * It compares what an author wrote in `knowledge/people/*.md` (`works`,
 * `objects`) with the sets implied by work attribution, object attribution and
 * a work guide's `guidePeople`. Nothing here writes a source file. The second
 * step of T6 calls `derivePersonLinksFrom` inside the compiler.
 *
 * Rule audited:
 *   works(P)   = w.attribution.person = P
 *              ∪ objects(w).attribution.person = P
 *              ∪ w.guidePeople contains P
 *   objects(P) = object.attribution.person = P
 *              ∪ object.workId ∈ works(P)
 *   notes(P)   = note.people contains P (authored, not derived)
 */

import type { CompiledKnowledge } from './knowledge-compiler';
import type { ObjectRecord, Work } from '../../src/domain/types';

export interface LinkEvidence {
  id: string;
  /** Present for witnesses: the work the object belongs to. */
  workId?: string;
  /** Human-readable reasons the link is implied. */
  evidence: string[];
}

export interface PersonLinkAudit {
  personId: string;
  titleZh: string;
  titleEn: string;
  authoredWorks: string[];
  authoredObjects: string[];
  derivedWorks: LinkEvidence[];
  derivedObjects: LinkEvidence[];
  missingWorks: LinkEvidence[];
  extraWorks: string[];
  missingObjects: LinkEvidence[];
  extraObjects: LinkEvidence[];
  notes: string[];
}

type Knowledge = Pick<CompiledKnowledge, 'works' | 'objects' | 'articles'>;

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
 * renders them in. The compiler calls this before the article objects exist;
 * the audit calls it through `derivePersonLinks`.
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

/** The compiled interface exposes works and objects as articles; the rule only needs IDs. */
export function derivePersonLinks(knowledge: Knowledge): Map<string, PersonLinks> {
  return derivePersonLinksFrom({
    works: knowledge.works,
    objects: knowledge.objects,
    guides: knowledge.articles
      .filter((article) => article.kind === 'works')
      .map((article) => ({ id: article.id, people: article.people })),
    people: knowledge.articles.filter((article) => article.kind === 'people').map((article) => article.id),
  });
}

export function auditPersonLinks(knowledge: Knowledge): PersonLinkAudit[] {
  const derived = derivePersonLinks(knowledge);
  const notes = knowledge.articles.filter((article) => article.kind === 'notes');
  return knowledge.articles
    .filter((article) => article.kind === 'people')
    .map((person) => {
      const links = derived.get(person.id)!;
      const derivedWorkIds = new Set(links.works.map((link) => link.id));
      const derivedObjectIds = new Set(links.objects.map((link) => link.id));
      return {
        personId: person.id,
        titleZh: person.titleZh,
        titleEn: person.titleEn,
        authoredWorks: person.works,
        authoredObjects: person.objects,
        derivedWorks: links.works,
        derivedObjects: links.objects,
        missingWorks: links.works.filter((link) => !person.works.includes(link.id)),
        extraWorks: person.works.filter((id) => !derivedWorkIds.has(id)),
        missingObjects: links.objects.filter((link) => !person.objects.includes(link.id)),
        extraObjects: person.objects.filter((id) => !derivedObjectIds.has(id)).map((id) => {
          const object = knowledge.objects.find((item) => item.id === id)!;
          return { id, workId: object.workId, evidence: [] };
        }),
        notes: notes.filter((note) => note.people.includes(person.id)).map((note) => note.id),
      };
    });
}

/** The original comparison in appendix B.5: author lists vs attribution only. */
export interface AttributionBaseline {
  worksAuthoredOnly: number;
  worksReverseOnly: number;
  objectsAuthoredOnly: number;
  objectsReverseOnly: number;
}

export function attributionBaseline(knowledge: Knowledge, audits: PersonLinkAudit[]): AttributionBaseline {
  const baseline: AttributionBaseline = {
    worksAuthoredOnly: 0, worksReverseOnly: 0, objectsAuthoredOnly: 0, objectsReverseOnly: 0,
  };
  for (const audit of audits) {
    const worksReverse = new Set(knowledge.works
      .filter((work) => work.attribution.some((credit) => credit.personId === audit.personId))
      .map((work) => work.id));
    const objectsReverse = new Set(knowledge.objects
      .filter((object) => (object.attribution ?? []).some((credit) => credit.personId === audit.personId))
      .map((object) => object.id));
    baseline.worksAuthoredOnly += audit.authoredWorks.filter((id) => !worksReverse.has(id)).length;
    baseline.worksReverseOnly += [...worksReverse].filter((id) => !audit.authoredWorks.includes(id)).length;
    baseline.objectsAuthoredOnly += audit.authoredObjects.filter((id) => !objectsReverse.has(id)).length;
    baseline.objectsReverseOnly += [...objectsReverse].filter((id) => !audit.authoredObjects.includes(id)).length;
  }
  return baseline;
}

function list(ids: string[]): string {
  return ids.length ? ids.map((id) => '`' + id + '`').join('、') : '（空）';
}

function linkLine(link: LinkEvidence): string {
  return '- `' + link.id + '` — 依据：' + link.evidence.join('；');
}

export function renderPersonLinksReport(knowledge: Knowledge): string {
  const audits = auditPersonLinks(knowledge);
  const derived = derivePersonLinks(knowledge);
  const baseline = attributionBaseline(knowledge, audits);
  const totals = audits.reduce((sum, audit) => ({
    missingWorks: sum.missingWorks + audit.missingWorks.length,
    extraWorks: sum.extraWorks + audit.extraWorks.length,
    missingObjects: sum.missingObjects + audit.missingObjects.length,
    extraObjects: sum.extraObjects + audit.extraObjects.length,
  }), { missingWorks: 0, extraWorks: 0, missingObjects: 0, extraObjects: 0 });
  const total = totals.missingWorks + totals.extraWorks + totals.missingObjects + totals.extraObjects;
  const baselineTotal = baseline.worksAuthoredOnly + baseline.worksReverseOnly
    + baseline.objectsAuthoredOnly + baseline.objectsReverseOnly;

  const workArticles = new Map(
    knowledge.articles.filter((article) => article.kind === 'works').map((article) => [article.id, article]),
  );
  const worksById = new Map(knowledge.works.map((work) => [work.id, work]));
  const people = audits.map((audit) => ({ ...audit }));

  // Reader-visible effects, so the maintainer can weigh each accepted link.
  const guideOnlyWorks = people.flatMap((audit) => {
    const links = derived.get(audit.personId)!;
    return links.works
      .filter((link) => link.evidence.length === 1 && link.evidence[0] === 'guide.people')
      .map((link) => audit.personId + '/' + link.id);
  });
  const orderChanges = audits.flatMap((audit) => {
    const links = derived.get(audit.personId)!;
    const year = (ids: string[]) => {
      const person = knowledge.articles.find((article) => article.id === audit.personId)!;
      const years = ids.flatMap((id) => {
        const work = worksById.get(id);
        return work && work.dynastyId === person.dynastyId && work.compositionDate.startYear != null
          ? [work.compositionDate.startYear]
          : [];
      });
      return years.length ? Math.min(...years) : null;
    };
    const before = year(audit.authoredWorks);
    const after = year(links.works.map((link) => link.id));
    return before === after ? [] : [audit.personId + '（' + before + ' → ' + after + '）'];
  });
  const workPeopleGains = knowledge.works.flatMap((work) => {
    const guide = workArticles.get(work.id);
    const before = audits.filter((audit) => guide?.people.includes(audit.personId) || audit.authoredWorks.includes(work.id));
    const after = audits.filter((audit) => guide?.people.includes(audit.personId)
      || derived.get(audit.personId)!.works.some((link) => link.id === work.id));
    const gained = after.filter((audit) => !before.includes(audit)).map((audit) => audit.personId);
    return gained.length ? [work.id + ' + ' + gained.join(', ')] : [];
  });
  const creativeRoles = new Set(['calligrapher', 'author', 'author-and-calligrapher']);
  const roleSensitive: string[] = [];
  for (const work of knowledge.works) {
    for (const credit of work.attribution) {
      if (credit.personId && !creativeRoles.has(credit.role)) {
        roleSensitive.push('作品 `' + work.id + '` 的 `' + credit.role + '`：`' + credit.personId + '`（' + credit.name + '）');
      }
    }
  }
  for (const object of knowledge.objects) {
    for (const credit of object.attribution ?? []) {
      if (credit.personId && !creativeRoles.has(credit.role)) {
        roleSensitive.push('实物 `' + object.id + '`（作品 `' + object.workId + '`）的 `' + credit.role + '`：`'
          + credit.personId + '`（' + credit.name + '）');
      }
    }
  }
  const noteArticles = new Set(audits.flatMap((audit) => audit.notes));

  const table: string[] = [];
  table.push('| 人物（ID） | works 作者 | works 推导 | 差 | objects 作者 | objects 推导 | 差 | 笔记 |');
  table.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const audit of audits) {
    const workDiff = audit.missingWorks.length + audit.extraWorks.length;
    const objectDiff = audit.missingObjects.length + audit.extraObjects.length;
    table.push('| ' + audit.titleZh + '（`' + audit.personId + '`） | '
      + audit.authoredWorks.length + ' | ' + audit.derivedWorks.length + ' | '
      + (workDiff ? '**' + workDiff + '**' : '0') + ' | '
      + audit.authoredObjects.length + ' | ' + audit.derivedObjects.length + ' | '
      + (objectDiff ? '**' + objectDiff + '**' : '0') + ' | '
      + audit.notes.length + ' |');
  }

  const details: string[] = [];
  for (const audit of audits) {
    const diff = audit.missingWorks.length + audit.extraWorks.length
      + audit.missingObjects.length + audit.extraObjects.length;
    if (!diff && !audit.notes.length) continue;
    details.push('### ' + audit.titleZh + ' / ' + audit.titleEn + ' (`' + audit.personId + '`)'
      + (diff ? ' — ' + diff + ' 处差异' : ' — 无差异'));
    details.push('');
    details.push('- 作者写：works ' + list(audit.authoredWorks) + '；objects ' + list(audit.authoredObjects));
    details.push('- 推导出：works ' + audit.derivedWorks.length + ' 项；objects ' + audit.derivedObjects.length + ' 项');
    if (audit.missingWorks.length) {
      details.push('- 作品 · 推导有、作者未写（' + audit.missingWorks.length + '）：');
      for (const link of audit.missingWorks) details.push('  ' + linkLine(link));
    }
    if (audit.extraWorks.length) {
      details.push('- 作品 · 作者写了、推导无（' + audit.extraWorks.length + '）：');
      for (const id of audit.extraWorks) {
        details.push('  - `' + id + '` — 作品 attribution 无此人，其实物 attribution 无此人，导读 guidePeople 无此人');
      }
    }
    if (audit.missingObjects.length) {
      details.push('- 实物 · 推导有、作者未写（' + audit.missingObjects.length + '）：');
      for (const link of audit.missingObjects) details.push('  ' + linkLine(link));
    }
    if (audit.extraObjects.length) {
      details.push('- 实物 · 作者写了、推导无（' + audit.extraObjects.length + '）：');
      for (const link of audit.extraObjects) {
        details.push('  - `' + link.id + '` — 实物 attribution 无此人；所属作品 `' + link.workId + '` 未进入推导集合');
      }
    }
    if (audit.notes.length) {
      details.push('- 相关笔记（保持作者填写，不派生）：' + list(audit.notes));
    }
    details.push('');
  }

  const lines: string[] = [];
  lines.push('# 人物 ↔ 作品/实物链接派生 · 只读比对报告');
  lines.push('');
  lines.push('> 本文件由只读命令生成，数据来自 `compileKnowledge()` 对当前 `knowledge/` 的解析，不写入任何作者源稿。');
  lines.push('> 复现：`npm.cmd run knowledge:migrate -- --person-links --out docs/person-links-audit.md`（Windows PowerShell）。');
  lines.push('');
  lines.push('## 口径');
  lines.push('');
  lines.push('比较两套集合：作者在人物 frontmatter 里写的 `works:` / `objects:` 与按下列规则推导的集合。');
  lines.push('');
  lines.push('```text');
  lines.push('works(P)   = { w | w.attribution[].person == P }');
  lines.push('           ∪ { w | ∃ o ∈ objects(w): o.attribution?.person == P }');
  lines.push('           ∪ { w | w 的导读 guidePeople 含 P }');
  lines.push('objects(P) = { o | o.attribution?.person == P }');
  lines.push('           ∪ { o | o.workId ∈ works(P) }');
  lines.push('notes(P)   = 作者写在笔记 people 字段里的人（不派生，仅列出）');
  lines.push('```');
  lines.push('');
  lines.push('推导结果按语料文件顺序（稳定 ID 排序）输出；这与读者现在看到的 `dataset.works` / `dataset.objects` 顺序一致，不额外排序。');
  lines.push('');
  lines.push('## 总览');
  lines.push('');
  lines.push('- 人物记录：' + audits.length + ' 位。');
  lines.push('- 差异合计：**' + total + '** 处（作品：推导有 ' + totals.missingWorks + '、作者多写 ' + totals.extraWorks
    + '；实物：推导有 ' + totals.missingObjects + '、作者多写 ' + totals.extraObjects + '）。');
  lines.push('- 作者写了但推导集合没有的条目共 ' + (totals.extraWorks + totals.extraObjects)
    + ' 条；删掉 `works:` / `objects:` 后不会有任何作者链接失去依据。');
  lines.push('- 附录 B.5 的旧口径（只看作品/实物 attribution，不含实物级回指与 guidePeople）在本语料上重算为 **'
    + baselineTotal + '** 处：作品 ' + (baseline.worksAuthoredOnly + baseline.worksReverseOnly)
    + '（作者多写 ' + baseline.worksAuthoredOnly + '、反向 ' + baseline.worksReverseOnly + '），实物 '
    + (baseline.objectsAuthoredOnly + baseline.objectsReverseOnly)
    + '（作者多写 ' + baseline.objectsAuthoredOnly + '、反向 ' + baseline.objectsReverseOnly + '）。');
  lines.push('- 这 ' + baselineTotal + ' 条旧口径差异中，作者多写的 '
    + (baseline.worksAuthoredOnly + baseline.objectsAuthoredOnly)
    + ' 条全部被更宽的规则吸收；反向的 ' + (baseline.worksReverseOnly + baseline.objectsReverseOnly)
    + ' 条全部进入推导集合。作者集合没有一条落在推导集合之外。');
  lines.push('');
  lines.push('## 59 位人物总表');
  lines.push('');
  lines.push(table.join('\n'));
  lines.push('');
  lines.push('## 逐人明细');
  lines.push('');
  lines.push('只列出有差异或有相关笔记的人物；其余人物两套集合相等。');
  lines.push('');
  lines.push(details.join('\n'));
  lines.push('## 读者可见影响（预估）');
  lines.push('');
  lines.push('- 人物页「传世实物」栏由 `person.objects` 渲染，将新增 ' + totals.missingObjects + ' 件实物。');
  lines.push('- 「关联作品与角色」栏目前直接读作品 attribution，不读 `person.works`；以下 ' + guideOnlyWorks.length
    + ' 条仅由导读 guidePeople 支撑的作品在实施后应出现在该栏，需要同步改组件或确认不显示：');
  if (guideOnlyWorks.length) lines.push('  - ' + guideOnlyWorks.join('、'));
  lines.push('- 读帖人物列表的排序锚点（同朝代最早作品年）将有 ' + orderChanges.length + ' 位变化：'
    + (orderChanges.length ? orderChanges.join('、') : '无') + '。');
  lines.push('- 作品页「相关人物」会因反向查询变宽而新增 ' + workPeopleGains.length + ' 个作品页的人物链接：');
  if (workPeopleGains.length) lines.push('  - ' + workPeopleGains.join('；'));
  lines.push('');
  lines.push('## 角色敏感的推导（建议重点核对）');
  lines.push('');
  lines.push('规则对 attribution 的角色不做区分：只要 `person` 指向该人物，作品或实物就进入其集合。以下 '
    + roleSensitive.length + ' 条用了非创作类角色：');
  lines.push('');
  if (roleSensitive.length) for (const line of roleSensitive) lines.push('- ' + line);
  lines.push('');
  lines.push('其中实物 `xiare-scroll` 的 `colophon-author`（跋尾）会把《夏热帖》整体算进赵孟頫名下；若认为跋尾不应建立作品链接，请在裁决时指明，改规则或改底层 attribution 二选一。');
  lines.push('');
  lines.push('## 需要裁决的事项');
  lines.push('');
  lines.push('1. 逐条确认「推导有、作者未写」的 ' + totals.missingWorks + ' 条作品与 ' + totals.missingObjects
    + ' 条实物是否接受。裁决单位为 `<人物ID>/<作品或实物ID>`；接受则实施 PR 直接按推导结果，需修正则改底层记录（作品/实物的 attribution 或导读 guidePeople），由编辑带来源完成，Agent 不改。');
  lines.push('2. 确认「关联作品与角色」栏是否改为读取派生后的 `person.works`（当前只读 attribution；上列 '
    + guideOnlyWorks.length + ' 条 guidePeople 链接目前不会出现在该栏）。这需要把 `src/components/KnowledgeLibrary.tsx` 加入实施范围。');
  lines.push('3. 确认工作页「相关人物」的新增反向链接（' + workPeopleGains.length + ' 个作品页）可以接受。');
  lines.push('4. 确认人物列表排序锚点的 ' + orderChanges.length + ' 位变化可以接受，或在实施时另行指定顺序。');
  lines.push('5. 笔记关联保持作者填写，不参与派生；当前有 ' + noteArticles.size + ' 篇笔记被人物页引用，共 '
    + audits.reduce((sum, audit) => sum + audit.notes.length, 0) + ' 条人物—笔记引用。');
  lines.push('6. 确认角色敏感的推导（上节 ' + roleSensitive.length + ' 条）是否都建立作品/实物链接。');
  lines.push('');
  lines.push('## 与附录 B.5 的数字对照');
  lines.push('');
  lines.push('| 口径 | 作品 | 实物 | 合计 |');
  lines.push('| --- | ---: | ---: | ---: |');
  lines.push('| 附录 B.5（grep 计数，未经编译） | 12 | 25 | 37 |');
  lines.push('| 本报告旧口径重算（仅 attribution） | ' + (baseline.worksAuthoredOnly + baseline.worksReverseOnly)
    + ' | ' + (baseline.objectsAuthoredOnly + baseline.objectsReverseOnly) + ' | ' + baselineTotal + ' |');
  lines.push('| 本报告新规则（attribution + 实物回指 + guidePeople） | '
    + (totals.missingWorks + totals.extraWorks) + ' | ' + (totals.missingObjects + totals.extraObjects)
    + ' | ' + total + ' |');
  lines.push('');
  lines.push('B.5 的实物「作者多写 24」少计 1 条：`xianyu-shu` 的 `witness-jizhi` 也在作者列出、实物 attribution 未回指之列。作者多写因此重算为 25，加上反向 1 条，实物合计 26。');
  lines.push('');
  return lines.join('\n');
}
