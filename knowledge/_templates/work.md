---
schemaVersion: 2
titleZh: 作品题名
titleEn: English title
aliases: []
studyCategory: bei
dynastyId: tang
dynastyQualifier: null
# 日期只写有出处的部分。single 只写 dateStart（需要月份时写 dateMonth），
# 不再重复写 dateEnd/dateEndMonth；dateMeaning 说明这个年份是创作、刊行还是补跋。
# range 可只写一端：只有下界时省略 dateEnd，只有上界时把 dateStart 写 null。
# 两端都空请用 dateKind: unknown；不要用空 range 表示“不详”，也不要据此写“至今”。
# dateCertainty 必须显式写出，不能依赖默认值。
dateKind: single
dateStart: 779
dateOriginal: 来源原文的年代写法
dateCertainty: documented
dateMeaning: composition
dateNote: 来源如何给出这个年份
script: null
# 至少一条。没有署名时写 role: unknown，不要留空。
attribution:
  - role: author-and-calligrapher
    name: 姓名
    nameEn: Name
    person: person-id
    certainty: documented
    sources:
      - src-example
    note: null
    noteZh: null
sources:
  - src-example
reviewState: draft
reviewNote: 还缺什么证据
reviewNoteZh: 还缺什么证据
# 可选：有出处的异说、学术意见或编辑推定。
claims: []
# 可选：作品导读。没有导读时删除 guideState 起的五个字段。
# 正文写「## 导读 / ### 中文 / ### English」；七段（01 概述 … 07 研究与文献）用 #### 标题，
# 是 docs/CONTRIBUTE.zh-CN.md「导读七段规范」的编辑规范，不是 YAML 字段。
# 03 的审美评价与 05 的临习建议须由有书法实践的人审读；审读前 guideState 写 draft。
guideState: draft
guideTimelineYear: 779
guidePeople: []
guideObjects: []
guideSources: []
---

# 作品题名

## 背景

### 中文

写给读者看的简短背景。每句事实都要能回到 `sources` 里的出处。

### English

The same background in English, without adding a new claim.

## 待考

### 中文

- 尚未确定的年代、别名、书体或馆藏问题。

### English

- The same open questions in English.

## 导读

### 中文

从一件实物、一个字或一次观察进入作品的读法。

### English

The same reading path in English.
