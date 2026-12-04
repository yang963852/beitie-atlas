# Changelog

This file records formal editions. Merging a checked change to `main` deploys the site, but only the maintainer decides when that work becomes a formal edition. The live site may therefore include changes newer than the first version section below; the interface shows both the edition and the revision it was built from.

## Unreleased · 未发布

- The home is now an immersive sunset classroom. A window still is the first paint, the live camera settles over the copying desk and stops, and the reader's click on the paper inks the sheet before the atlas opens. Each tab plays the opening once; reduced motion, missing WebGL or a live frame that takes too long uses the same still desk.
- The checks no longer build the site. `npm run check` keeps the interface, type, data, catalogue, status, isolation, reproducibility, metadata, documentation and test gates; `npm run check:artifact` packages the ZIP and emits the preview build with every prerendered page. A pull request builds the artifact once, and a merge to `main` builds it once in the Pages workflow instead of twice.
- The test suite creates one jsdom per worker instead of one per file, and the note fixture no longer depends on a writable home directory.
- The isolation check now rejects any author Markdown imported into `src/`, not only `knowledge/`. The three 古代书论 chapters under `docs/` are listed as a known exception until they are authored as records.
- The no-JavaScript entry in `index.html` is checked against the compiled records, so a renamed record can no longer leave a dead link on every prerendered page.
- The retired v1 → v2 migration tooling and its person-link audit report are removed; the derivation the compiler calls stays.
- `data/reference/cnshufa-items.csv` leaves the repository. No code reads it, and the reference page records how to recover it from Git history or re-scrape it.
- A release build no longer publishes source maps.

## v2.0.0 · 2.0 版

Edition prepared on 2026-11-30.

Works, calligraphers, reading notes and physical witnesses now have direct page addresses. Their pages carry record-specific titles and can be read with JavaScript disabled. Existing hash bookmarks continue to resolve. An old Yan Qinli journey link opens the original stele record.

### Reading and reuse

- The [public knowledge JSON](https://yang963852.github.io/beitie-atlas/data/knowledge-v1.json) provides records and articles together in the existing `beitie-knowledge/1` format, with an added validation summary. The website loads record data and article text separately, so the witness workspace can open without downloading the articles.
- Calligrapher pages derive their associated works and witnesses from the credits and guide links already recorded in the corpus. The source records preserve the roles, including copyists and colophon writers.
- Single dates can omit the repeated ending year or month. The date templates reflect this shorthand.

### Updating a person draft from an earlier download

Copy your edits onto the latest person template or remove the `works` and `objects` frontmatter blocks from the person file before submitting it. The compiler now rejects those two fields on person files and derives the links instead. To propose a new association, document the credit on the relevant work or witness, or add a sourced guide link where appropriate. Reading notes still accept their own work and object fields. [Contribution guide](docs/CONTRIBUTE.zh-CN.md)

## v1.5.0 · 1.5 版

The 1.5 edition makes the reading room a teaching library. Thirty-three works now carry a work guide that follows one evidence-led sequence — work, date and hand, text, script, witness, sources and a reading suggestion — across seal, clerical, regular, running and cursive script, so a reader can move from a teaching classic to its surviving object without changing method. The guide pages render those sections as one continuous reading layout.

The corpus grows in three directions. Wang Duo gains a fuller biography, four running-and-cursive works and their witnesses; eight running-and-cursive works join them with four new calligrapher pages; and four close readings take a single observable detail as the way into 神策军碑、集王圣教序、张猛龙碑 and 灵飞经. Museum records, the project's own reading and the remaining questions stay separate in every entry.

The reading-notes index now uses the same catalogue as works and calligraphers: the three tabs stay visible, notes sit on two-column ruled shelves by category with a one-line gloss, and the period filter joins the shared search. Formal tags are pinned to the recorded release commit, so an ordinary merge after the release cannot become the tagged target.

### Knowledge

- Wang Duo's person page now carries his life, models and the comments of 黄道周、傅山、龚鼎孳 and 马宗霍, with four works and one witness record each: 《行书送友诗轴》, 《赠张抱一草书诗卷》, 《草书唐人诗卷》 and 《行书临汝帖轴》.
- Four teaching close readings: 读《神策军碑》宋装孤本、从“蓋聞二儀”读《集王圣教序》、读《张猛龙碑》碑额 and 读《灵飞经》四十三行本.
- Eight running-and-cursive works join the library: 邓文原《章草书急就章卷》, 宋克《急就章》, 鲜于枢《行书杜工部行次昭陵诗卷》, 怀素《苦笋帖》, 杨凝式《夏热帖》, 傅山《草书孟浩然诗卷》, 祝允明《牡丹赋》 and 于右任《草书五言联》. Four calligrapher pages accompany them: 邓文原, 宋克, 傅山 and 于右任.

Counts: 173 works, 188 physical witnesses, 59 people, 56 places, 373 sources, 128 events, 33 work guides and 28 notes. [Knowledge library](knowledge/README.md) · [Status report](docs/knowledge-status.md)

## v1.4.1 · 1.4.1 版

A release-integrity patch. It adds no corpus records and changes no public data format. The interface now shows the formal edition together with the build revision it was deployed from, so changes merged after an edition can be told apart from the tagged edition. Release metadata and formal tags are checked before publication, and the release manifest and downloadable library record the edition as `appVersion`. The eight works recorded under Unreleased are not part of this edition; they remain for the next minor edition.

### Added

- `npm run check:version` checks the package version, the npm lockfile and the matching CHANGELOG section. `npm run check:tag -- vX.Y.Z` additionally checks a formal tag against its own commit, edition and `main` ancestry.
- The release manifest and the downloadable knowledge-library ZIP now record the product edition as `appVersion` beside the source revision and corpus counts.

### Changed

- The interface footer, reading-room colophon and build details show the build revision with the formal edition, so a continuously deployed page is not mistaken for the tagged edition.
- The release runbook now defines semantic versioning, the continuous-deployment and formal-release split, the five release phases, and rollback rules.

## v1.4.0 · 1.4 版

The 1.4 edition puts the copying reader first. Eight sourced close-reading notes were added to the 颜勤礼碑、兰亭序、九成宫醴泉铭、张迁碑、乙瑛碑、石门铭、瘗鹤铭 and 郑文公碑 paths. All 55 person pages now carry a bilingual “可临之作 / Works to copy” entry, naming linked works or stating when none is linked. Work reading cards gain a collapsed copying entry that brings together the surviving witness, close-reading notes and an evidenced calligrapher link, while keeping unknown and last-known locations distinct.

The edition also completes 19 exact work-to-person attribution links, raising the connected total to 91 of 180 entries without changing any attribution judgement. Twelve work dates now preserve the cited source wording, and a documentation gate rejects hand-written current edition numbers and stale README corpus counts. The three-section interface—编年 (Chronology), 访碑 (Atlas) and 读帖 (Reading room)—is in place, with the opening desk and chronology handscroll refined and one shared edition value read from `package.json`.

The corpus gained Huang Tingjian with two Northern Song letters, and Zhang Jizhi, Ouyang Tong and three Wei epitaphs. Counts: 133 works, 140 physical witnesses, 55 people, 47 places, 299 sources, 96 events and 24 notes. [Knowledge library](knowledge/README.md) · [Status report](docs/knowledge-status.md)

## v1.3.0 · 1.3 版

The 1.3 edition fills five gaps in the library's cast. New person pages carry Zhong Yao, Yu Shinan, Chu Suiliang, Yang Weizhen and Wang Chong, each with the works that survive and the evidence behind them; nine works and seven physical witnesses join the corpus, from the Tongzhou recension of the Sacred Teaching Preface of 663 to Wang Chong's poem leaf for a disciple. Attribution doubts are recorded rather than resolved: the Tongzhou stele stays marked as attributed because Gu Yanwu dated it five years after Chu Suiliang's death, and Liu Jiuan's doubt about Wang Chong's Baoshan album stands beside the museum's own attribution. Works now link back to their calligraphers throughout the Tang entries, and the Yan Zhenqing page carries its family shrine stele again. The edition also stops tracking the compiled interface: `data/index/knowledge-v1.json` is generated by `npm run knowledge:build`, which `dev`, `build`, `check`, `typecheck` and `test` run themselves, so a clone no longer carries a generated file that conflicts on every content change; the GitHub catalogue and `knowledge/README.md` stay tracked as the reader-facing projection. Counts: 126 works, 133 witnesses, 46 places, 201 sources, 75 events. [Knowledge library](knowledge/README.md) · [Status report](docs/knowledge-status.md)

## v1.2.0 · 1.2 版

The 1.2 edition makes the library easier to edit and easier to query without changing the published data interface. Authors now write flat `schemaVersion: 2` properties, so every record can be edited in Obsidian's property panel; `knowledge/` is the vault and ships its record templates, property types and reading CSS, while per-machine state stays ignored. Search matches every term across a record's titles, aliases, calligraphers, places and catalogue number, so terms may come from different fields. Two tools serve contributors and agents: `npm run knowledge:query` prints one record with its sources, and `/llms.txt` summarises the site, data and rights for machine readers. The compiled interface remains `beitie-knowledge/1`, and the release gate is unchanged. [Knowledge library](knowledge/README.md) · [Engineering decisions](docs/engineering-plan.md)

## v1.1.0 · 1.1 版

The 1.1 edition publishes the whole library: 117 works, 126 physical witnesses, 46 places, 184 sources and 75 provenance events. Every record passes the release gate, so the draft state, the per-entry review labels and the preview draft notice no longer appear to readers. Editorial uncertainty stays in each record's 待考 and claims sections, not in workflow notes. The version is shown as 1.1 on the site. [Knowledge library](knowledge/README.md) · [Status report](docs/knowledge-status.md)

## v0.2.0-beta.1 · 内部测试第一版

The public Pages preview adds a Markdown knowledge library for readers and contributors, with Yan Zhenqing and Shen Yinmo as the first person-led reading paths. Works and physical witnesses retain distinct identities and sources. Contributors can submit evidence in Chinese directly on GitHub, or claim a small web task and hand it to their local agent. The coordinator decides merges. The beta accepts drafts and has its own feedback form. [Knowledge library](knowledge/README.md) · [Chinese submission and testing guide](docs/CONTRIBUTE.zh-CN.md) · [Milestone task](https://github.com/yang963852/beitie-atlas/blob/archive-pre-hygiene-2026-11-25/tasks/036-internal-beta.md)

Earlier entries and dated iteration records remain retrievable from the repository's annotated tags and [GitHub Releases](https://github.com/yang963852/beitie-atlas/releases).
