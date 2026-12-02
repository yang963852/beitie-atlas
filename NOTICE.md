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

`src/assets/` ships one WebP file that the interface loads. It is media, not
source code, so the MIT grant above does not settle its rights by itself. The
table records what the repository actually documents, with the commit or pull
request that introduced the file. "Not recorded" means the repository holds no
author, licence or permission statement for that file. It is not a public-domain
claim, and it is not an assumption that the project owns the file. Earlier
interface stills for the retired opening scene are no longer distributed; their
rights notes remain in Git history.

| File | What it is | Creator and licence as recorded | Evidence |
| --- | --- | --- | --- |
| `shenlong-opening.webp` | Opening columns of the Shenlong copy of the Lanting Preface, cropped from a Wikimedia Commons JPEG and mounted on the Shenlong object page. | Tang copy traditionally attributed to Feng Chengsu, after Wang Xizhi. The media record says "Public Domain Mark 1.0 (PD-Art on Wikimedia Commons; a public-domain mark, not a licence; local law may differ)". | `knowledge/objects/witness-lanting.md`, media `media-shenlong-opening` (`rightsEvidence` is the current Commons file page, acquired 2026-11-23 from oldid 1087138769); a separate source check on 2026-11-30 read the current file page and did not reopen the oldid. Crop geometry in `docs/source-audit.md` (archived tag `archive-pre-hygiene-2026-11-25`); PR #26. |

### Rights still to establish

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
