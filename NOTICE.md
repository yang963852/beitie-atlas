# Rights and attribution

The MIT license covers this project's original application code, documentation,
and original editorial contributions to the data. It does not grant rights in
third-party quotations, linked museum content, underlying photographs, maps,
provider SDKs, trademarks, or dependencies. Preserve source references and
qualifications when reusing records. Draft records are research material, not
certified collection information.

The compiled knowledge interface can carry media records. Every media record must document creator,
license, credit, source and permission evidence before it enters the build. Source-page availability alone
does not establish reuse permission. Dependencies retain their own licenses.

## Bundled interface images

`src/assets/` ships seven WebP files that the interface loads. They are media, not
source code, so the MIT grant above does not settle their rights by itself. The
table records what the repository actually documents, with the commit or pull
request that introduced the file. "Not recorded" means the repository holds no
author, licence or permission statement for that file. It is not a public-domain
claim, and it is not an assumption that the project owns the file.

| File | What it is | Creator and licence as recorded | Evidence |
| --- | --- | --- | --- |
| `shenlong-opening.webp` | Opening columns of the Shenlong copy of the Lanting Preface, cropped from a Wikimedia Commons JPEG and mounted on the opening desk and the Shenlong object page. | Tang copy traditionally attributed to Feng Chengsu, after Wang Xizhi. The media record says "Public Domain Mark 1.0 (PD-Art on Wikimedia Commons; a public-domain mark, not a licence; local law may differ)". | `knowledge/objects/witness-lanting.md`, media `media-shenlong-opening` (`rightsEvidence` is the current Commons file page, acquired 2026-11-23 from oldid 1087138769); a separate source check on 2026-11-30 read the current file page and did not reopen the oldid. Crop geometry in `docs/source-audit.md` (archived tag `archive-pre-hygiene-2026-11-25`); PR #26. |
| `wood-grain.webp` | WebP diffuse (colour) derivative of a scanned wood texture, used as the desk material map. | Dimitrios Savva and Rico Cilliers, Poly Haven "Wood Table 001", CC0. | `docs/source-audit.md` (same archived tag): "The wood diffuse and OpenGL normal maps are WebP derivatives of Wood Table 001 by Dimitrios Savva and Rico Cilliers", with https://polyhaven.com/a/wood_table_001 and https://polyhaven.com/license; PR #26. |
| `wood-normal.webp` | WebP OpenGL normal map derived from the same Poly Haven scan, used as the desk normal map. | Same as `wood-grain.webp`. | Same as above; the file is loaded as `normalMap` in `src/components/classroom-scene.ts`. |
| `copying-desk.webp` | Decorative overhead desk artwork for the first opening scene; it depicts no collection object. | Generated in-project with the built-in ImageGen tool, and the generation prompt is recorded. No third-party source and no separate licence are recorded. | `docs/delivery-031.md` (archived tag `archive-pre-hygiene-2026-11-25`); commit `06e13e4`, PR #19. |
| `ink-wash.webp` | Procedural alpha ink wash for the ink bloom on the opening desk. | Project-made procedural texture. No third-party source and no separate licence are recorded. | `docs/delivery-031.md` ("The ink texture is a procedural alpha wash"); commit `06e13e4`, PR #19. |
| `sunset-courtyard.webp` | Scenic exterior behind the classroom glazing. | Generated for the project with OpenAI ImageGen. The courtyard depicts an imagined setting. | Art direction: a quiet school courtyard, low layered hills and a hazy dusk sky. The live scene adds the sun. |
| `desk-paper.webp`, `desk-felt.webp` | Baked paper and felt used by the live classroom. | In-project procedural textures. | Generated with `paintDeskSurface` at 768 × 576, then encoded as WebP. |
| `opening-window-landscape.webp` | Landscape sash cutout with transparent panes at the classroom window, shown before the live scene and the same camera pose where the scene starts. | Rendered in-project on 2026-11-30 from the project's own Three.js classroom scene (`src/components/classroom-scene.ts`) with its credited `shenlong-opening.webp` crop; encoded to WebP. No third-party source beyond the scene assets. | Task/PR 160; capture and scene parameters in the PR and `OPENING` in `classroom-scene.ts`. |
| `opening-window-portrait.webp` | Portrait sash cutout for the same window pose, selected by `max-aspect-ratio: 17/20`. | Same in-project render as the landscape still. | Same as above. |
| `window-leaf-shadow.webp` | Soft leaf and twig shadows projected on the opening window. | Original procedural raster drawn for this project. | Task 162. |
| `opening-desk-landscape.webp` | Landscape settled desk still, used when the live scene is too slow, unavailable, or a tab returns to a settled desk. | Same in-project render of the same scene and settled camera. | Same as above; paper anchor measured from the capture in `OpeningDesk.tsx`. |
| `opening-desk-portrait.webp` | Portrait settled desk still. | Same in-project render. | Same as above. |

### Rights still to establish

- `copying-desk.webp` and `ink-wash.webp`: the repository records in-project
  generation, not a third-party rights holder. It does not state whether the
  generator's output terms allow redistribution under the repository licence.
  Confirm those terms and, where appropriate, state that these files are covered
  by the project licence.
- `shenlong-opening.webp`: the media record now states that the Commons Public
  Domain Mark is a public-domain mark, not a licence, and that local law may
  differ; the file page also carries the PD-Art tag. The archived evidence review
  (`docs/research/card-a-evidence-review.zh-CN.md`, row 7, P3) asked for this
  wording to be corrected. A separate source check on 2026-11-30 read the
  current Commons file page; it did not reopen the acquisition oldid
  `1087138769`.

Except where a row names a separate check, these rows repeat what the repository
records; they do not re-verify the external sources. The Commons acquisition date
(2026-11-23) is not a fresh verification date, and source-page availability is
not reuse permission.

Interaction inspiration: https://github.com/DeanChensj/jiangshan-map (GPL-3.0).
No code or assets from that project were intentionally incorporated. Review
any future copying for license compatibility before inclusion.

Design and collaboration references are credited in CONTRIBUTING.md and
docs/design-system.md; project policies are original adaptations.
