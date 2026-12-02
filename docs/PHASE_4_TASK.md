# Phase 4 — Anime Production Studio

Continue from completed Phase 3C `9b745d6afbc46cf7d81d81631040ac550d4d1157`
on separate branch `phase-4-anime-production`. Preserve the existing engine,
project data, working features and public Phase 3C preview. Do not merge main.

Implement sequentially:

1. **4A — Character animation (current scope):** reusable rigs/saved profiles;
   independent body/head/limb controls; joint controls and existing IK; improved
   keyframe/in-between workflow; walking/running/jumping studies; artwork/face/
   clothing consistency; guarded experimental fight choreography. Reuse native
   rig, skin, tween and export paths. Report perceptual and anatomy limitations.
2. **4B — Camera/director (later):** camera pan/zoom/rotate/tracking, shot sizes,
   keyed transitions, parallax, shake/impact, storyboards and shot management.
3. **4C — Scenes/episodes (later):** scenes/continuous shots, asset/sequence reuse,
   dialogue/effects/music, basic lip sync, scene/combined export.
4. **4D — Reliability/optimization (later):** preserve all 539 Phase 3C tests,
   feature regressions, phone/tablet budgets, autosave/recovery, editable original
   art, progress/cancellation and consolidated pre-release validation.

Final Phase 4 acceptance target: continuous 15–30-second multi-shot anime demo
with character/camera motion and synchronized audio. This requires 4B/4C and must
not be claimed complete from a Phase 4A silent character study or automated tests.

All work is local and free. Prefer verified MIT/BSD/Apache code, no restrictive
license additions without approval, no required accounts or paid APIs. New code
and original test artwork can use the repository MIT license. Preserve existing
font/package/MPL source safeguards. Publish a separate Phase 4 preview under the
user's explicit instruction; keep Phase 3C unchanged. Physical iPhone/iPad testing
is deferred to consolidated pre-release validation; do not request or claim it now.

Baseline before edits: Node 24.22.3, pnpm 10.34.4; existing frozen-lockfile install
from prior phases retained, no dependency inputs changed. 539 tests /77 files,
check 0 errors/0 warnings and production build PASS. Logs:
`/tmp/brainimate-4a-baseline-{test,check,build}.log`.
