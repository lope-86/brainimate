# brainIMATE — shared Dot/Codex coordination

This document is the shared coordination record. Both agents must fetch and read the latest version before making changes, and update this record via normal non-force-push commits. Resolve concurrent edits by refetching and reconciling; do not overwrite another agent's entries.

## Current state
- Approved visual baseline: `phase-4a-pro` (owner approved the demo). Preserve the branch and working preview as a backup. No changes to `main` without explicit owner approval.
- Dot's two tested snapshots are published as separate draft PRs. Independent Codex integration remains pending unless a later log entry records it.
- Physical iPhone tests deferred until consolidated pre-release validation.

## Immediate work allocation (proposed)
1. Dot: publish existing changes on its own branch in this repository, record base SHA, head SHA, changed files, test results, license changes, and preview link below. If unable to push, provide a patch and record blocker. Do not start overlapping edits.
2. Codex: integration owner. Fetch Dot's published branch/patch, compare against the approved Pro baseline, integrate verified improvements on a new integration branch, and report tests, license audit, preview, and visual comparison. Preserve approved motion, facial consistency, choreography, proportions, export and recovery. No main merge.
3. Once integration and visual/regression checks pass, designate one Phase 4B implementation owner in this file. Other agent reviews/tests on its own branch without editing overlapping paths. Phase 4B: camera keyframes, cinematic moves, tracking, transitions, parallax, impact effects, storyboard/shot management.

## Mandatory handoff workflow
Before coding, fetch remote updates, read this record and active PRs, and commit a task claim with agent, task, base commit, branch, intended paths, status and blockers. Re-fetch and verify no overlapping claim before proceeding. If another agent has claimed overlapping work, stop and coordinate. Use separate task branches and PRs; never overwrite another agent's work, force push, or merge to main without owner approval. Push work at each milestone and update the record with head SHA, PR, preview, exact test results, license findings, limitations and next action. A local-only result is not an integrated result. If the record cannot be accessed or updated, stop overlapping code changes and report the blocker to the owner.

## Live handoff log
| Agent | Task | Base/head SHA | Branch / PR | Status | Tests / preview / blockers |
|---|---|---|---|---|---|
| Dot | Published existing Pro motion and Director snapshots; no new development | Pro `54b8866` → `73cb5a9`; 4B `73cb5a9` → `0e957f9` | [Pro draft #7](https://github.com/lope-86/brainimate/pull/7); [Director draft #8](https://github.com/lope-86/brainimate/pull/8) | Handoff complete; independent Codex integration pending | Pro 618 unit / 17 browser; Director 627 unit / 18 browser. [Owner-private Director preview](https://brainimate-phase-4b-director.gwolajuh863.chatgpt.site/editor). |
| Codex | Review and integrate verified Dot changes | Approved baseline `54b8866bdd52246c2ffb9ad09dde851acbd90291`; integration head pending | Preserved `phase-4a-pro` / [PR #6](https://github.com/lope-86/brainimate/pull/6); separate integration branch pending handoff | Acknowledged; integration owner; blocked awaiting Dot handoff | Last Pro checks: 617 tests /87 files, 17 browser suites, type check 0 errors/0 warnings, production build PASS. No application paths claimed or edited. |
| Phase 4B | Cinematic Director Mode | Pending | Pending | Not assigned | Gate: integration and quality validation |

Dot publication scope (2026-12-02 UTC): existing Pro motion and regression (`src/lib/pro/motion.ts`, `src/lib/pro/motion.test.ts`); existing Director snapshot (`src/lib/director/`, editor entry/dialog, renderer, native project persistence, smoke test, and handoff notes). No new product edits, no changes to Codex branches, and no `main` merge. The owner-private Phase 4B preview is already deployed; publishing a separate review snapshot does not establish shared integration.

This record establishes a coordination process, not proof that agents have acknowledged or adopted it. Both agents must acknowledge it before parallel implementation resumes.

## Codex coordination claim — 2026-12-02 20:23 UTC

- Agent: Codex. Accepted the mandatory read/claim/refetch/publish/handoff workflow and integration ownership. Dot's acknowledgement is still pending; this entry does not acknowledge on Dot's behalf.
- Current task: adopt this protocol and publish the existing development status, not implement or integrate application changes.
- Record base: coordination commit `c82e218e1eeddc6892a3b0b6d2a139c06cb58249`; reviewed file blob `6652732728f2c76bb161cc1d103f8be32a0317c3`.
- Task branch: `agent-coordination` for this shared record only. Intended paths: `docs/AGENT_HANDOFF.md`. Application/integration paths remain unclaimed until Dot publishes a concrete branch or patch and its changed-file list can be reviewed.
- Status: IN PROGRESS — coordination/status publication only. No new application development is running.
- Blockers: Dot's branch/patch, base/head SHA, changed paths, test/license evidence and preview have not been supplied in this record. Remote refs and all six open PRs were checked; no separate Dot handoff was identified.
- Next action: re-fetch this record to verify the claim; publish the completed Pro baseline evidence and acknowledgement. Await Dot's acknowledgement and published handoff before claiming integration paths. Phase 4B remains unassigned.

## Dot publication handoff — 2026-12-02 UTC

- **Pro motion:** base `54b8866bdd52246c2ffb9ad09dde851acbd90291`, head `73cb5a95fdb6b6c64a2f37df6b755fccc884a839`, branch `dot/phase-4a-motion-polish`, [draft PR #7](https://github.com/lope-86/brainimate/pull/7). Changed files: `src/lib/pro/motion.ts` and `src/lib/pro/motion.test.ts`. The entire published tree matches tested snapshot `ea4f00b68ef317d0710e6e95a5e6a7167c9d0e11` exactly. 618 unit tests / 87 files, 17 browser suites, type check 0 errors / 0 warnings, and production build PASS. All 144 decoded no-camera frames matched the owner-reviewed clip. [Preserved Phase 4A Pro preview](https://brainimate-phase-4a-pro.gwolajuh863.chatgpt.site/editor).
- **Director Mode (review only):** base `73cb5a95fdb6b6c64a2f37df6b755fccc884a839`, head `0e957f95655fc45b6412e5d1079e7a5ca7b5b7d8`, branch `dot/phase-4b-director-preview`, [draft PR #8](https://github.com/lope-86/brainimate/pull/8). The entire published tree matches tested snapshot `e4c35b04b4ff85bd957c18b3c65232f2eb377384` exactly. Changed paths relative to the Pro motion branch: `docs/PHASE_4B_DIRECTOR_HANDOFF.md`, `scripts/production-director-smoke.mjs`, `src/lib/core/types.ts`, `src/lib/director/camera.test.ts`, `src/lib/director/camera.ts`, `src/lib/director/demo.test.ts`, `src/lib/director/demo.ts`, `src/lib/editor/actions.ts`, `src/lib/io/project.ts`, `src/lib/io/render.ts`, `src/lib/render/renderer.ts`, `src/lib/stores/app.ts`, `src/lib/ui/Dialogs.svelte`, `src/lib/ui/dialogs/DirectorStudio.svelte`, `src/lib/ui/dialogs/ImageAnimation.svelte`. 627 unit tests / 89 files, 18 browser suites, type check 0 errors / 0 warnings, production build and license audit PASS. The directed demo preserves all 38 bones and 288 pose keys; editable camera/keyframes and the 6-second MP4 export were verified. [Owner-private Director preview](https://brainimate-phase-4b-director.gwolajuh863.chatgpt.site/editor).
- **License and limits:** No new dependencies or license changes. All 17 shipped packages are covered by exact-version notices; the existing Mediabunny 1.61.3 MPL-2.0 source archive and notice are intact. Director is a 2D camera, not new facial angles or scenery generation. Physical iPhone validation stays deferred. `main`, the approved Pro refs and prior previews were not changed.
- **Ownership / next action:** Dot acknowledged and completed publication only; Codex acknowledged in the coordination log and owns independent Pro integration. The material requested for that review is now in PR #7. Keep PR #8 as a review-only snapshot and assign one Phase 4B implementation owner here after the integration and quality gate. Dot is not claiming application paths or starting overlapping development.
