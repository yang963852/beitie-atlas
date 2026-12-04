# Public agent contract

Between Steles helps beginners and fellow learners study calligraphy through works, physical witnesses and traceable sources. The [project statement](docs/PROJECT.md) and its [English edition](docs/PROJECT.en.md) define the mission.

## Ten rules

1. Match the requested handoff. Discussion, planning and review can finish with advice or findings. For assigned implementation, carry reversible work through verification. Report a necessary scope change before editing outside the assignment.
2. Start each task from current project `main` on a short-lived `task/NNN-slug` branch. Use a separate checkout per concurrent task. The primary checkout is for coordination. Agree on a lead and owned paths where tasks overlap.
3. Edit authored Markdown in `knowledge/`. Regenerate `knowledge/catalogue/` and `knowledge/README.md` with `npm run knowledge:build` and include their changes. The untracked compiled interfaces in `data/index/` (`knowledge-v1.json`, `knowledge-articles-v1.json`, `knowledge-catalogue-v1.json`) are what the site and downstream tools read.
4. Support each factual claim with a source and a passage locator where needed. Preserve uncertainty, conflicting readings, attribution and item-specific rights.
5. Keep works distinct from physical witnesses. A copy's date, condition and custody belong to that copy. A last-known location or modern reference point cannot establish a current holding or historical event location.
6. Keep the React, TypeScript and Vite stack and npm lockfile. A new dependency, provider, backend, framework or schema field needs a concrete task requirement. Bring material architecture decisions to the maintainer.
7. Keep credentials, personal paths, local instructions, private work and build products out of Git. Use the existing ignore rules and inspect the proposed diff.
8. Run the checks for the changed paths. Implementation requires `npm run check`. A change that reaches the published artifact — the build, the prerender or the knowledge package — also requires `npm run check:artifact`. Preserve checks and report anything untested.
9. Submit one PR per task. Before opening it, incorporate current project `main` if it advanced. Use small conventional commits and preserve pushed history. Give scope, sources or reproduction, actual checks and remaining gaps. Resolve assigned blockers on that PR.
10. Stop at the agreed handoff. The maintainer decides architecture, merge and publication. A checked merge to `main` deploys to GitHub Pages, the sole public host. A formal edition requires a separate decision. Delete the task branch after merge.

## Read by task

| Assignment | Start here and open the affected source |
| --- | --- |
| Coordinate or review | [Contribution workflow](CONTRIBUTING.md#the-technical-workflow-for-those-who-need-it) and the actual assignment or PR diff. A direct PR is welcome. Use the [task brief](templates/task-brief.md) when handing work to someone else. |
| Set up a checkout | [Setup and commands](docs/START-HERE.md). Shared scripts use Node. On Windows use `npm.cmd` in PowerShell. |
| Edit knowledge | [Evidence workflow](docs/atlas-workflow.md), the relevant [template](knowledge/_templates/) and the cited passage. Preserve original wording and aligned translations. |
| Change a reader journey | [Design and verification](docs/design-system.md), the [route table](src/domain/route.ts), the [data boundary](src/domain/data.ts) and the affected component. Keep the declared HTML language aligned with the default interface. |
| Change the compiler or architecture | [Schema](scripts/lib/knowledge-schema.ts), [compiler](scripts/lib/knowledge-compiler.ts), [vocabulary](src/domain/vocab.ts), [labels](src/domain/labels.ts) and the relevant [engineering decision](docs/engineering-plan.md). |
| Prepare an edition | [Release runbook](docs/release.md) and [CHANGELOG](CHANGELOG.md). Read the edition from `package.json`. The release candidate ends at a PR. Published tags are immutable. |

Use English for implementation and technical guidance. Chinese submissions are welcome. Check live versions, branches, PR revisions and CI results in Git, GitHub or the relevant source when they affect the task.
