# Bounded task brief

Use this in a coordinated Issue. A small PR may state the applicable items in its description.

| Field | Assignment |
| --- | --- |
| Outcome | Give the result a reader or contributor can observe. |
| Track and people | Name a lead when coordinating. Identify independent scopes and any shared file or prerequisite. Name a reviewer if requested. |
| Scope | Name the work, person, witness, files or paths involved and the base revision. |
| Evidence | Cite the source and passage, or give current steps and expected behaviour. |
| Acceptance | Optional. Give one observable example, required checks and relevant failure conditions. |
| Handoff | State whether to return a note, a reviewed diff or a PR. Name the person deciding the merge. |

**Knowledge example.** Verify the production-period wording for the Palace Museum Yan Qinli rubbing 新00045406, citing the catalogue paragraph. Leave an exact year open if the source gives only a period. Edit `knowledge/objects/dpm-rubbing-xin00045406.md`, regenerate with `npm run knowledge:build`, inspect the catalogue diff, and submit the single-witness note in Chinese. Do not reintroduce the retired legacy JSON corpus. [Museum entry](https://www.dpm.org.cn/collection/impres/234175.html)

**Web example.** From `#/person/yan-zhenqing`, reach `#/work/yan-qinli-bei`, refresh and follow a return link with the keyboard. Keep the links readable without a map key. Record the result in a PR for the coordinator.

**Release example.** Prepare the edition the maintainer has authorised without publishing it. Update `package.json`, `package-lock.json` and `CHANGELOG.md`, run `npm run check`, `npm run check:release`, `npm run check:version` and `npm run release`, and open one release PR. Do not merge, tag or create a GitHub Release; stop and report the commands run and any unverified step.

> 可直接转交：请按仓库 AGENTS.md 完成【目标】，范围是【条目或路径】。用【出处、操作步骤或预期结果】核对，交付【建议、审查意见或 PR】，列出待核实之处。并行时注明各自负责的文件和交接顺序。
