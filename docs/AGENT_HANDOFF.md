# brainIMATE — shared Dot/Codex coordination

This document is the shared coordination record. Both agents must fetch and read the latest version before making changes, and update this record via normal non-force-push commits. Resolve concurrent edits by refetching and reconciling; do not overwrite another agent's entries.

## Current state
- Approved visual baseline: `phase-4a-pro` (owner approved the demo). Preserve the branch and working preview as a backup. No changes to `main` without explicit owner approval.
- Dot's latest branch/patch and integration are not verified yet. Do not assume they are complete.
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
| Dot | Publish existing, tested snapshots only; no new development | `54b8866` → `ea4f00b` (Pro); `ea4f00b` → `e4c35b0` (4B) | `dot/phase-4a-motion-polish`, `dot/phase-4b-director-preview` | Acknowledged; claiming publication/handoff only | Independent Codex integration/review has not happened. Phase 4B new implementation paused; no ownership claim. |
| Codex | Review and integrate verified Dot changes | Pending | Pending | Awaiting acknowledgement | Blocked until Dot handoff |
| Phase 4B | Cinematic Director Mode | Pending | Pending | Not assigned | Gate: integration and quality validation |

Dot publication scope (2026-12-02 UTC): existing Pro motion and regression (`src/lib/pro/motion.ts`, `src/lib/pro/motion.test.ts`); existing Director snapshot (`src/lib/director/`, editor entry/dialog, renderer, native project persistence, smoke test, and handoff notes). No new product edits, no changes to Codex branches, and no `main` merge. The owner-private Phase 4B preview is already deployed; publishing a separate review snapshot does not establish shared integration.

This record establishes a coordination process, not proof that agents have acknowledged or adopted it. Both agents must acknowledge it before parallel implementation resumes.
