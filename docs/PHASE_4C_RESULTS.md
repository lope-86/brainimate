# Phase 4C — Scene and Episode Production

Base: completed 4B `cea31a2f60220800fea296f2fd6796cd36e5b81c`. Separate branch:
`phase-4c-scene-episode-production`. Owner approved this milestone; Codex remains
sole developer. No engine replacement, added dependency, paid operation, main merge,
or change to previous preview origins. Verified full 4B backup bundle retained at
`/workspace/backups/brainimate-completed-4b-cea31a2.bundle`.

## Implemented

- Multiple native scenes in one v1 project, scene names/durations/duplicate/delete/
  reorder and a continuous episode timeline. Root document remains the active native
  scene for all existing drawing, rig, Pro and Director tools. Scene switches and
  metadata changes use existing native history and committed recovery checkpoints.
  Each scene retains its size, FPS, artwork, pose keys, symbols and camera. Episode
  output supports 12/24/30 FPS without rewriting native keys; duration trims/holds
  affect output, preserving original data. Scene boundaries cut; Director transitions
  remain available within each scene. Different aspect ratios are letterboxed.
- Project library stores reusable character, background and complete animation
  sources. Insertion uses existing character cloning with independent layer/bone/
  item/symbol references. Backgrounds insert behind actors. Matching size and native
  FPS are required to preserve geometry/timing. Insertion retains the active camera.
- Local dialogue/music/SFX files, start/offset/duration/gain/mute, episode or scene
  anchors and overlapping mix. Scene anchors move with scene order; episode music
  stays on episode time. Original file bytes remain stored once in native ZIP assets,
  including when used only by inactive scenes or reusable sources.
- Manual editable mouth-cue timing and original/closed/open/wide shapes, applied
  non-destructively during episode preview/export. Editable Mouth paths or mouth
  symbols are required; flattened faces are not separated automatically. Existing
  characters, source faces/hair/clothing and original art remain editable and retained.
- Sound-clock preview, seek/step/loop, individual-scene and combined audiovisual
  export, separate WAV, explicitly silent MP4 option, cancellation/progress and
  accurate download confirmations. Codec errors never silently discard audio.
  Existing single-scene export formats and normal Save/recovery paths remain.

## Demonstration and evaluation

[Visual review](phase-4c-visual-review.png): continuous **18 seconds**, 640×360,
24 FPS /432 frames. Three scenes: 4s establishing, the **unchanged approved 6s
Pro/Director action**, and 8s recovery with camera movement/manual mouth cues.
All 38 action bones and 288 action pose records match reused 4B generation exactly.
Opening/closing use held approved poses; this is not 18 seconds of new full-body
acting. Original synthesized music, frame-timed impact accents and a **nonverbal
mouth timing guide** are included. No spoken dialogue, voice model, speech recognition
or generated language is represented. Import recorded dialogue for actual speech.

WebM/VP9+Opus and explicit silent H.264 were exported by the app. This desktop
browser cannot encode AAC audio: MP4+sound reports the limitation; WebM+sound and WAV
work. The downloadable MP4 example copies that exact browser H.264 video and muxes
the matching WAV to AAC with the existing free local FFmpeg tool. FFmpeg is not an
application dependency. Do not count this mux as passing browser AAC encoding.
Both distributed movies decode all 432 frames and audible sound. MP4 is 18.000s;
WebM has 20ms container padding. Encoded impact alignment was checked against the
original waveform within one 24-FPS frame; exact values are in the audio audit.

Visual review shows consistent original facial/body/clothing geometry, preserved
impact/counter poses, controlled framing and a separate edited mouth. No new dissolve
ghosting is introduced between scenes. Existing 2D anatomy/acting limits, fixed facial
views, hand/limb overlap and some cropping remain. No production-quality certification
is claimed from metrics, a contact sheet or successful generation.

## Validation

Retained frozen installation: Node 24.22.3 /pnpm 10.34.4. Unchanged 4B full baseline
641 tests /92 files is retained. Pre-edit focused baseline **44 tests /9 files PASS**,
check 0 errors/0 warnings and production build PASS. Focused completion **36 tests
/8 files PASS**. Development tests exposed a shared-snapshot Undo bug; snapshots are
now detached before native history commits and regression checks pass. Source/ZIP
preservation, mixed FPS, scene order/holds, media retention, cues, stale operations,
renderer-library lifecycle, exact audio mixing and stalled encoder cancellation are
covered. Initial development failures and affected reruns are retained in
`docs/test-results/phase-4c/`. Final milestone: **667 tests /97 files PASS**, type check **0 errors/0 warnings**,
production build PASS. All **20 browser suites have passing results**: initial run
19/20, then corrected an overly scoped cleanup selector and reran only the compiled
episode suite. App code/build was unchanged by that harness correction. Initial
failures and targeted reruns are retained. Compatibility review also caught unrelated
episode audio entering Character/Pro asset validation; isolated preview documents now
exclude episode metadata while saved projects retain every scene and audio source.
Both Character and Pro preview modes have regressions for this fix. The prior 665-test
checkpoint and final 667-test results are retained.

Real browser tests passed scene operations, reusable insertion/history, exact WAV
import bytes, track timing/gain, lip edits, FPS mapping, four mobile/tablet layouts,
isolated demo/cancel/history, project ZIP reopen and actual combined/scene WebM+audio.
The first reopen test correctly met the unsaved-work guard; the harness was corrected
to save before reopening. The app guard was preserved. Final compiled checks include
explicit export cancellation and the audio fallback. Physical iPhone/iPad tests remain
**DEFERRED** to consolidated pre-release. No new physical PASS is claimed.

## Licensing, reliability and limits

No new dependencies, models, accounts, paid APIs, external processing or runtime
services. New code, example art derived from repository MIT art, and all synthesized
example audio are original/MIT. Existing upstream copyright, package/font notices and
matching Mediabunny MPL-2.0 source obligations remain. Prior branch/preview/archive
checksums and the full 4B bundle are preserved. Distribution readback/license results
will accompany publication.

Mobile bounds: 24 scenes, 32 reusable entries, 64 audio clips, five-minute episode;
32 MiB embedded artwork per rendered episode; 32 MiB compressed audio and 8 million
decoded samples. Preview is bounded to 704px with one native renderer at a time;
video output uses first exported scene dimensions capped at 4096px per side. Audio
mix is 24kHz mono with clipping protection; original media bytes stay intact. Codec
support varies by browser. Larger/longer projects can still exhaust Safari memory:
encoded output is buffered in memory, budgets are not a native heap guarantee and
already-started decodes may finish after cancellation. This needs the consolidated
physical/device/heat/storage tests. Browser storage/recovery is not a substitute for
saved project downloads. New preview origins cannot read old origins' local artwork.

Phase 4C stops at delivery. 4D reliability/device consolidation and Phases 5/6 are
not started by this task. No main merge or release approval is implied.

## Completion checkpoint

The compiled build successfully exported an 18-second combined WebM/Opus, six-second
individual WebM/Opus and an explicitly silent six-second H.264 MP4. All decoded with
expected 432/144/144 frames; native source/track/cue data survived ZIP reopen. The
original downloadable example uses four original soundtrack clips; imported regression
tones/reusable test entries were removed before compiled final exports. No physical
pass or browser AAC pass is claimed. Use Episode studio for soundtrack and mouth cues;
the normal Export dialog retains native active-scene behavior.

No Phase 4D/5/6 development was started. Publication, source commit/PR, distribution
hash/readback and anonymous access receipts are added as delivery records.

## Delivered review build

- Branch `phase-4c-scene-episode-production`; application commit
  `05744630ef152f514a3c1db9b41180488ca65113`. Later delivery commits only add records.
  [Draft PR #10](https://github.com/lope-86/brainimate/pull/10) targets completed 4B.
- [Login-free HTTPS studio](https://brainimate-phase-4c-episode.gwolajuh863.chatgpt.site/editor).
  Open **Images → Episode studio → Preview 18-second episode demo**. The sample is
  isolated until explicitly used as a project; existing work remains protected.
- [MP4 example download](https://brainimate-phase-4c-episode.gwolajuh863.chatgpt.site/examples/episode/moonlit-exchange-episode.mp4)
  and matching native `.brainimate`, WebM and WAV files under `examples/episode/`.
  **Hosting limitation:** Range requests returned full HTTP 200, not partial 206;
  Safari progressive playback/seeking is not verified. Use the in-app canvas/audio
  monitor or download the full movie into Files. This is not a physical Safari PASS.
- Site version 1: **156 anonymous routes/assets PASS**, exact compiled bytes,
  HTTP 200 without login/cookies/redirects. Compiled UI/exports were exercised locally.
  Approved Pro and 4B hosted editor bytes remain unchanged. Receipt:
  `PHASE_4C_PREVIEW_VERIFICATION.json`.
- Portable build: `artifacts/brainimate-phase-4c-iphone-test.zip`, SHA256 sidecar,
  exact build-file checksums, original media/notices/source/fonts and validation docs.
  Final readback/hash results are in `docs/test-results/phase-4c/`.
- Stop: **Phase 4C complete for review; no 4D/5/6 work or main merge.** Physical
  validation remains deferred. Published preview is public to anyone with its URL;
  user artwork/rendering remain local and saved native data stays editable.
