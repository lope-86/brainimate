# Phase 7 — universal production implementation and acceptance ledger

Owner: Codex alone. Branch `phase-7-universal-production`. Rollback: completed
Phase 6 `338189a94407cd3c13b6f269037859c17407bb54`, verified full-history bundle
`/workspace/backups/brainimate-phase-6-release-candidate.bundle` and SHA256.
Phase 6 software validation/delivery is complete; physical review is unrecorded.
The owner's Phase 7 instruction authorizes new development, not an inferred device
PASS or main merge. Preserve RC1 and every prior preview/project/feature.

## Order and completion gates

All entries below are PLANNED until implementation and evidence are recorded.
Internal milestones do not require rebuilding the application or project-specific
code. Stop after implementation/validation for the owner's normal-speed review.

| Milestone | Reusable deliverables and gates | Status |
| --- | --- | --- |
| 7A | Local solid-background isolation, preserved PNG sources, editable part masks/landmarks/pivots, layered image import, reviewable native cutouts and correction/replacement; explicit ambiguous/hidden anatomy diagnostics | WORKING CHECKPOINT; limits below |
| 7B | Validated data-driven skeletal/component catalogs, genuine distinct topologies/body proportions, search/tags/favorites/previews, custom/import/export/versioning; native FK/IK/constraints/pins/attachments, role-compatible retarget/pose mirroring/library | WORKING CHECKPOINT; limits below |
| 7C | Editable motion/pose assets, paths separate from timing, anticipation/contact/compression/acceleration/recovery/follow-through; secondary channels and contact/pose quality diagnostics; inventory with demonstrated coverage | PLANNED |
| 7D | Multi-actor contact/spacing/response choreography and editable shot/key tracks using Director; spatial/character/background continuity and synchronized impact markers | PLANNED |
| 7E | Screenplay/structured parsing with source spans and explicit unsupported instructions, longer scripts/dialogue/motion, multiple camera cues, internal work segmentation and seamless state continuity | PLANNED |
| 7F | Versioned production command interface, reusable assets/consistency references, bounded scene/audio/render scheduling, render checkpoints/resume where supported; honest long-form hardware limits | PLANNED |
| 7G | Full regression, playback/export comparison, licenses, before/after timing/quality/performance, actual editable 25s/2m artifacts and 5m stress; separate preview and owner visual review | PLANNED |

Original acceptance sources: Tovin/Isaac art, yard background, original 25s clip/
project and English dialogue were not found in the checkout, GitHub default-branch
search or connected Drive searches. Source paths/links requested asynchronously.
Do not replace these with Aki/Ren and claim Black Sword Knights acceptance. Other
engine work can proceed while those sources are located. No download/model/paid
operation is authorized merely by the word intelligent; dependencies and weights
need actual license and browser/device feasibility evidence first.

## Initial root-cause audit

- `pro/motion.ts`: motion phase is normalized across the take rather than based on
  independent path, speed and authored contact events. Fixed loops/equal-amplitude
  sine arm swing and weak acting/body turns can look mechanical even at 24 FPS.
  Existing IK keeps bone lengths; reach/angle clamps can still miss foot targets.
- `automation/compiler.ts`: generated motion can be shorter than scene duration;
  extending layer length without new keys produces a last-pose hold. This must be
  classified as generated-motion exhaustion, not silently called intentional acting.
  `hold(doc,...)` currently freezes all source actors when only one actor is replaced.
- `pro/character.ts`: guided mesh weights operate on a complete flat image; opaque
  background pixels can be deformed with limbs. Hidden/overlapping parts are not
  reconstructed. New isolation/cutout paths must retain originals and reject or
  expose unverified segmentation instead of stretching the whole image.
- `render/frame.ts` and `episode/model.ts`: shorter native layer/scene ranges clamp
  to their last frame. Frame identity alone cannot distinguish authored holds,
  animation on twos, static backgrounds, playback stalls or repeated export frames.
  Compare event labels/source timing, actual preview clock and encoded timestamps.
- Director already supports multiple shots/keys per scene. The narrower automation
  camera enum is a script/plan interface limitation, not a missing camera engine.
- Preserve existing intentional holds, original source camera tracks, native skins,
  24-FPS timing and scene-space background positions; changes need measured samples.

## Baseline and quality policy

Fresh pre-edit baseline: 719 tests/110 files PASS, types 0 errors/0 warnings,
production build PASS (existing large-chunk warning). Logs retained alongside new
measurements. Reuse existing Pro/episode/browser/export tooling. Existing Phase 6
126s/21-scene/320px benchmark is historical evidence, not a new Phase 7 improvement.
No physical device performance or production-quality acceptance is inferred.

Measure source pixels/face/proportion consistency, bone lengths, stance drift,
adjacent pose deltas, background scene transforms, audio event offsets, encoded
frame/timestamp continuity, time spent in intentional holds versus unexplained
stops, loading/render time, cache/working-set budgets and cancellation/recovery.
Normal-speed same-art/camera comparisons and owner judgment remain required.

Rollback without touching current work: open a separate worktree at the Phase 6
commit or clone the verified bundle into a new directory; never reset/overwrite the
active branch or main. Transfer projects through downloaded native files, since
browser data cannot cross preview origins automatically.

## 7A working checkpoint

Implemented local border-connected solid-colour/alpha isolation, sampled custom
background colour, erasing/restoring original pixels, frontal landmark/region
suggestions, editable boundaries/pivots/roles and reviewed native cutout rigs.
Two-finger gestures roll back a started correction. Original-resolution cutouts
encode sequential 512px tiles. Independent rigid pivots do not deform the entire
image/background. Joint-source metadata and original PNG/JPEG/mask bytes survive
native saving, pruning, reusable character profiles and profile import remapping.
A stale preview cannot replace newer edits; Apply is one native Undo step.

OpenRaster visible normal-composite PNG stacks preserve layer files/order/offsets;
aligned PNG layers are accepted. Partial layer opacity, non-normal blends, hidden
stack layers and PSD are explicitly unsupported rather than silently discarded.
Layer masks/boundaries are applied to original layers, never the composite proxy.
Missing artwork can be replaced locally; replacement proportions fit uniformly.
The assembled neutral/gentle-arm test preview is separate from applied neutral rig.

Limits: guesses use frontal geometry, not verified semantic/anatomical detection.
Automatic identification of individual eyes/hair/fingers/garments and hidden surfaces
is NOT implemented. Those need supplied layers/manual regions/replacements. No new
model or software dependency. Extreme poses and seam quality require actual visual
review. Existing character budgets remain; full-resolution originals are retained,
analysis is at most 1024px, per-output tile 512px. Preparation cannot certify all flat
anime art or reconstruct hidden views. No physical-device PASS is recorded.

Validation:729 tests/113 files PASS, types 0/0, production build PASS, five affected
browser suites PASS (production preparation, mobile gestures, character, Pro and
production Pro). Synthetic fixtures verify pixels/UI, not anime quality. Immutable
source bytes and source alpha 128 survive roundtrip. Baseline motion measurements:
3s/72-key walk121.4ms;6s/144-key walk193.6ms, both33.6px root travel;3s take inside
25s scene leaves528 held ticks. Source/camera hold intent still needs artist/script
context. A 1,048,576-pixel isolation took271.9ms on this desktop run. These are actual
measurements without a physical iPhone or a claimed before/after quality improvement.
Evidence is in test-results/phase-7. Continue to 7B; Phase 7 remains IN PROGRESS.

## 7B working checkpoint

Thirteen distinct original MIT normalized rig/control topologies, editable humanoid
proportions, joints/constraints/semantic roles, compatible components/attachment
sockets and geometry, custom/import/export/duplication, search/category/favorites,
versioned local asset storage and retained history are implemented. No source
change is needed to add a validated rig JSON. Existing Bone/FK/IK/skin/profile APIs
are reused. Rigid per-part binding retains/hides the original and uses native Undo.
Target art/unmapped pose channels are retained during semantic pose/native-take
transfer. Unsupported roles/limits are visible; incompatible mirror limits reject.
Socket geometry follows profile fitting. Legacy skeleton budgets are preserved;
validated universal metadata permits 128 joints. Rig data is not character artwork.

741 tests/115 files PASS; types 0/0; production build PASS. Four affected browser
suites pass (rig library, compiled library, compiled preparation and legacy character).
Actual IndexedDB concurrency allows one of two same-revision saves, rejects the
other, and retains revisions 1/2. JSON import/export/favorites/history/custom shapes,
native Undo/Redo, unbound-part binding and cross-project reuse pass at phone/tablet
widths. The initial production harness removed only one native file-picker API;
correcting the Safari simulation to remove both allowed the intended download path.
This was a harness assumption, not a skipped application failure.

Inventory and schema: RIG_ASSET_FORMAT.md. No new packages/models/external art.
The layouts cover body/face/hand/foot/creature/wing/flexible/attachment structures;
they do not certify natural movement, all species anatomy or automatic artwork
fitting. Semantic retargeting is not a foot-contact/view-reconstruction guarantee.
Pose/motion asset authoring and natural motion sampling proceed in 7C. Physical and
normal-speed artistic acceptance remain pending. Phase 7 is IN PROGRESS.

### Proposed 7C design boundary (not implemented at this checkpoint)

Extend native pose sampling with optional validated data motion tracks; keep every
legacy layer unchanged when no track is present. Use physical seconds, independently
editable path/speed, source-preserving role channels, length-preserving constrained
contacts and deterministic secondary sampling. Avoid dense every-frame keys for
long motion; native manual pose/hold overrides must remain authoritative and explicit.
Imported rig/motion assets stay data-only. Reuse native rendering/export/history.
Long-form checkpoints/remux/asset paging belong to 7F; no capacity is claimed yet.
