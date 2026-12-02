# Phase 4B — Cinematic Director completion

Branch `phase-4b-cinematic-director` preserves approved Pro `54b8866` and reuses
Dot's published `73cb5a9` motion and `0e957f9` Director snapshots by fast-forward.
No animation engine replacement, dependency addition or main merge. Original Pro
branches, preview, demo downloads and archives remain unchanged. A complete Git
backup is `/workspace/backups/brainimate-approved-pro-54b8866.bundle` (verified).

## Reused and completed

Dot supplied camera pan/zoom/roll, wide/medium/close/Dutch framing, keys with
linear/smooth/hold timing, smoothed character follow, shot ranges/duplicate/delete,
cut/dissolve/dip, independent scenery parallax, deterministic impact shake/flash,
local demo, native ZIP persistence and export camera rendering. These implementations
were reviewed/reused, not rebuilt. Editor drawing/rig tools remain in scene space.

Completion adds camera-shot reordering with original segment durations/gaps intact,
20-step draft Undo/Redo, explicit reversible camera output enable, a **single-camera
smooth move** transition, camera-key budgets, and refusal of stale Apply/download
requests after newer edits/undo/document replacement. Apply is one native history
step and checkpoints committed data. Draft saves share the existing global save
lock, use Safari-compatible download/native save, report cancellation/errors/newer
edits, and never mark the open project clean or replace its file handle.

Demo generation now reports progress and cancels without partial/stale application.
Preview decoding and each draw restore the current editor asset library, including
when another document replaces the source. Preview uses one <=704px canvas; assets
are pruned and bounded before decode. Isolated standard character previews remain
in native scene space and do not inherit an output camera. Original formats/tools
retain their paths. No paid APIs, external processing, AI/model downloads or accounts.

## Preservation and visual evaluation

Independent checks compared all **38 bone records /288 editable pose records** of
the Director sample to reused Pro motion, plus **all 144 no-camera rendered frames**:
**0 changed RGBA channels**. Explicitly disabling Director output also matches those
wide frames. No camera operation rewrites source artwork, proportions or pose keys.

Initial visual comparison showed duplicate faces/bodies during the sample's cross
dissolve. The default recovery now uses a single interpolated camera, preserving
one rendered character image. Cross dissolve remains an explicitly labeled optional
effect; it can intentionally show double exposures. Cut and dip remain available.
[Visual comparison](phase-4b-visual-comparison.png) shows establishing framing,
tracked impact/counter, and recovery. Native faces/clothes retain the same drawn
view; shot framing adds emphasis. This is not certification of professional anime
quality. Character articulation/acting limits from Pro remain. 2D pans/roll/zooms
can expose background edges or crop subjects; no new scenery, face angles, depth
occlusion or hidden surfaces are invented. Shake/flash remain bounded artist tools.

## Validation record

Existing frozen-lockfile installation retained (Node 24.22.3 /pnpm 10.34.4).
Pro reuse gate: **40 focused tests PASS**. Director baseline: 626 PASS and one old
image-quality test exceeded its 5s timeout on this Cloud CPU. Both cases in that file
passed unchanged in isolation with a 15s budget. Type check 0 errors/0 warnings and
production build PASS. The initial failure is retained, not counted as a pass.

Focused completion tests and browser checks cover cancellation, protected newer work,
Apply/Undo/Redo, overlapping/cancelled/failed save, shot ordering/history, original-wide
comparison, bounded camera data, disabled camera ZIP persistence, library lifecycle,
and actual local MP4 framing/playback. Final milestone: **641 tests /92 files PASS**
(`pnpm test --testTimeout=30000 --maxWorkers=2`), type check **0 errors/0 warnings**,
production build PASS. All 19 browser suites have passing results. The full round
initially passed 18/19: the old image-sequence color sampler could play past its
requested frame. An unchanged diagnostic rerun and independent FFmpeg decoding
both confirmed the MP4/WebM colors; a paused-only sampler experiment timed out.
The final sampler uses slow playback, a bounded decoded timestamp window, and all
original color/motion assertions. Its targeted recheck passed. App export code was
not changed for this harness issue. Initial failures and rerun logs are retained in
`docs/test-results/phase-4b/`; unaffected checks were not needlessly repeated.

The compiled Director workflow verifies cancellation, shot reorder/history, all four
framing presets, add/duplicate/delete, wide comparison, dissolve/dip and smooth move,
follow/parallax/impacts, actual MP4 motion and framing, source-layer preservation,
Apply/Undo/Redo and native ZIP reopen. FFmpeg decoded all 144 Director MP4 frames:
H.264, 640×360, 24 FPS, exactly six seconds, no audio. Eight prior test archives
retain their original SHA256 values. Separate review publication receipts are recorded
when available. No physical iPhone/iPad PASS is claimed; consolidated
physical validation remains deferred to the 4D/pre-release gate.

No dependency/license change. Original new code/art use MIT; existing font/OFL notices
and matching Mediabunny MPL-2.0 source obligations remain. Distribution audit and
archive byte/hash readback accompany this milestone. Browser cancellation discards
stale results; already-started image/font decoding may finish in the background.
The preview budget bounds embedded input and canvas dimensions, not total Safari heap.
A new preview origin cannot read older previews' local artwork/recovery: open a saved
`.brainimate` copy to move work between them.

## Scope after this milestone

4C scene/episode/audio production is next, after owner milestone acceptance. 4D
consolidation and physical validation follow. The final 15–30s synchronized-audio
acceptance demo is not a 4B result: this Director demo remains six seconds and silent.
Phase 5 AI automation and Phase 6 release require their own scope/cost/release
approval. See [PRODUCTION_ROADMAP.md](PRODUCTION_ROADMAP.md).

## Delivered review milestone

- [Draft PR #9](https://github.com/lope-86/brainimate/pull/9), targeting the preserved
  `phase-4a-pro` baseline. Application commit `0542aae1fa316e6a454772f3118fcfe19734e4bd`;
  later delivery commits only add evidence/documentation. No main merge.
- [Login-free HTTPS studio](https://brainimate-phase-4b-cinematic.gwolajuh863.chatgpt.site/editor).
  Open **Images → Director Mode… → Preview Moonlit demo**. This separate public
  test origin is accessible to anyone with its URL; artwork/rendering stay local.
- Publication version 1: **148 anonymous routes/assets PASS**, exact build-byte
  match, HTTP 200 without redirects, cookies or authentication. Compiled editor and
  Director tools were exercised locally before publication. Approved Pro URL bytes
  remain unchanged. Receipt: `PHASE_4B_PREVIEW_VERIFICATION.json`.
- Portable static build: `artifacts/brainimate-phase-4b-iphone-test.zip` with SHA256
  sidecar, original notices/source/font distribution, editable Director example,
  six-second MP4, earlier test records and consolidated validation plan. Per-file
  checksums and ZIP readback are recorded under `docs/test-results/phase-4b/`.
- **Awaiting owner milestone acceptance before Phase 4C.** No Phase 4C/4D/5/6
  completion, production-quality certification or physical device PASS is claimed.
