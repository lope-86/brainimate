# Phase 4D — Reliability, performance and production optimization

Sole developer: Codex. Base: completed 4C `b7606af6aef1091cbb2cd04e81b579bbfc982c55`.
Separate branch: `phase-4d-production-reliability`. No engine replacement, main merge,
paid service, model download or added dependency. Approved Pro art/motion, native
editing/history, all earlier phases and previous previews are preserved. Full 4C
backup: `/workspace/backups/brainimate-completed-4c-b7606af.bundle`.

## Completed software

- Local recording (explicit microphone permission, stop/cancel, 60-second cap) and
  original-byte audio import. Cancelled permission requests stop a late microphone
  stream. Keep/download the original recording even if import fails. Browser capture
  format support varies; microphone requires HTTPS or localhost.
- Automatic acoustic mouth activity from dialogue, adjustable sensitivity/minimum
  hold, cancellable analysis, isolated preview, warnings, Apply/Discard and native
  Undo/Redo. Requires an editable Mouth path/symbol. Source-linked cues follow audio
  start/trim/scene timing and stop when the source is muted/deleted. Duplicate scenes
  remap audio/cue links independently. Manual timing edits detach links deliberately.
  Stale generated results cannot overwrite newer work; unapplied previews cannot be
  mistaken for saved/exported committed data.
- Preview/scrubbing uses an audible audio clock, shared decode/context, 8-second
  buffers/prefetch, explicit buffering and coalesced canvas painting. Vector-only
  scene cuts avoid redundant async loading. Existing pose, camera and draw algorithms
  remain; smoothness and heat on physical iPhone/iPad still require validation.
- Combined/scene MP4 includes sound: native AAC when available, existing Mediabunny
  PCM16/IPCM fallback otherwise. Tested Chromium exports H.264 + PCM directly in-app.
  Unsupported audio never silently disappears. WebM/Opus, separate WAV and explicit
  silent video remain. No additional copyleft AAC encoder was installed.
- Longer output uses fragmented MP4 and a 64 MiB chunked destination with header
  overwrite support, bounded audio windows, serialized shared/LRU decoding (8 million
  cached mono samples), source metadata limits/timeouts, AudioContext cleanup and
  cancellation through audio/video finalization. Episode export defaults to 1280px
  mobile output, with HD/original options; source media remains unchanged.
- Image-bearing scenes load lazily; previous scene surfaces/decoded images are
  released while current native editor assets remain available. Source-aware image
  cache keys prevent reused asset IDs showing another project's picture. Failed
  image decodes report errors instead of exporting blank images. Per-scene 32 MiB /
  32 MP PNG/JPEG decode checks protect the episode path.
- Recovery compresses committed checkpoints with the existing fflate worker path,
  coalesces queued versions, preserves revision/session guards, and bounds stored
  browser copies to 96 MiB. Current copies from retained sessions take precedence
  over older versions; a storage failure leaves previous recovery data intact.
  Page-hide flush retains the immediate path. Checkpoint status and a manual current
  checkpoint are visible. Late file/permission/example/recovery reads keep newer work.
- Project loading rejects files over 96 MiB before reading, and ZIPs above 4096
  entries /128 MiB unpacked /32 MiB document JSON. Originals are retained. Native
  saves retain scene artwork, audio bytes, timing, layers, rigs, library and cameras.

## Demonstration and quality review

`examples/reliability/`: **18 seconds /432 frames /640×360 /24 FPS**, three scenes,
four actual spoken lines synthesized locally with the preinstalled CMU Flite tool,
original music and two frame-timed impacts. All **38 action bones and 288 pose keys**
match the prior 4C action exactly after corresponding regenerated IDs are normalized; opening/closing retain held poses. Mouth timing is
editable. The earlier 4C nonverbal example also remains available.

`phase-4d-visual-review.png` includes dialogue, shot boundaries, contact and counter
poses. Visual inspection retains consistent faces/hair/clothing, the same authored
limb geometry and controlled single-camera motion, without new dissolve ghosts.
Existing flat depth, mirrored faces, hand/limb overlap, limited weight/acting and some
close-shot cropping remain. Automatic mouth activity is coarse: energy and voicing
heuristics, **not phoneme recognition, transcription or language understanding**.
It cannot invent face angles or separate a painted mouth. Synthetic speech and held
poses do not establish professional voice acting or new full-body acting quality.
No production-quality claim is made from automated checks or a contact sheet.

Browser-native PCM MP4, WebM/Opus and matching WAV are included. A separate
`synchronized-dialogue.mp4` copies the exact browser H.264 and converts its soundtrack
to AAC with preinstalled local FFmpeg for player compatibility. This compatibility
copy is explicitly distinguished from browser AAC encoding. No FFmpeg/Flite software
or voice model is shipped as an application dependency. Retained permissive speech
notice: `examples/reliability/SPEECH_NOTICE.txt`.

All 432 demo frames and audio decode. Native MP4/AAC-copy audio alignment was checked
against the matching WAV at four speech starts and two impacts; WebM lag is 3.25ms,
within one 24-FPS frame. Exact measurements, codecs, durations and hashes are in
`docs/test-results/phase-4d/media-audit.json`. The full-file Blob player avoids
relying on hosted HTTP Range support. Physical Safari playback remains unverified.

## Validation

Frozen installation retained: Node 24.22.3 /pnpm 10.34.4. Pre-edit focused baseline
**35 tests /6 files**, type check 0/0, production build PASS. Prior 4C full baseline
667/97 retained. Focused completion **81 tests /14 files PASS** before the final
size/lazy-scene regressions. Final **690 tests /103 files PASS**, type check
**0 errors /0 warnings**, production build PASS. No previous test was removed.
Development failures and affected reruns are retained in `docs/test-results/phase-4d/`.

Browser evidence includes actual recording with a fake capture device (not a
physical microphone), automatic cue staging/stale rejection/Undo, source timing,
current-checkpoint browser crash recovery with exact native data, mobile layouts,
combined MP4 + audio and WAV. A fresh-server stress run exported **108 seconds /
1296 frames /18 scenes /42 clips at 320×180**, all decoded. Output 7,779,936 bytes;
peak measured decoded audio cache 571,329 samples, zero cached samples after dispose.
Cancellation produced no partial movie. This proves that bounded case, not five-minute
HD stability or physical Safari memory safety. All **22 browser suites have passing results**. Initial sweep: 21/22; the older
interpolation sampler read before compositor presentation. Independent FFmpeg decoding
confirmed moving frames. Its targeted rerun uses actual presented-frame timestamps,
retains every motion assertion and passes both formats. No app/build change was
needed. See browser and generation receipts.

The first artifact harness ran before hydration completed; another run used stale
Vite module instances, so its prototype cache instrumentation did not attach. A
fresh test server passed the unchanged budget assertions. The actual stale-apply UI
reactivity issue found by the first recording/cue test was fixed; commit-time stale
protection already retained newer work. Original failed logs remain available.

## Licensing and remaining acceptance limits

No new runtime/development packages or models; lockfile and dependency sets unchanged.
New code/example script and repository-derived artwork are MIT. Existing notices,
19 font/OFL files and complete matching Mediabunny 1.61.3 MPL source are preserved;
the distribution license/readback audit is recorded with the delivery package.
Flite's retained engine/voice notice is permissive; no additional restrictive library
was added. All processing/project data remains local, free and account-free.

- **Physical iPhone/iPad tests are DEFERRED**, including microphone permission,
  codec availability, audio latency/route changes, scrubbing/frame rate, Files/Photos,
  heat, memory pressure, background suspension and immediate OS-kill durability.
- PCM in MP4 is a newer ISO format; older Safari/players may reject it. Native AAC
  encoding is preferred when the browser supplies it. Keep WebM/WAV/silent options;
  successful PCM export does not prove universal MP4 playback or native AAC support.
- Audio output is 24kHz mono; original stereo/high-quality source bytes remain in
  the project. Noise/music/clipping can confuse automatic mouth activity. Review it.
- Maximums remain 24 scenes, 32 reusable entries, 64 clips and five minutes. Compressed
  audio cap 32 MiB; cache and output limits are safeguards, not measured native heap.
  The root editable scene, in-flight decode, compressed project/ZIP and final Blob
  still consume memory. JSON preparation/parsing and normal native saves can pause
  with large data; already-started browser decodes may finish after cancellation.
- Recovery depends on available browser storage and a completed checkpoint. Storage
  eviction, quota failures or an immediate OS kill can lose uncheckpointed edits.
  Keep downloaded native copies. New preview origins cannot read older origins'
  local artwork/recovery; transfer saved `.brainimate` projects.
- Scene boundaries cut; use Director transitions within scenes. Existing normal
  Export handles the active native scene; Episode studio handles soundtrack/cues.
  Character consistency and 2D acting limits remain the approved baseline's limits.

Stop at **Phase 4D software completion for review**. Consolidated physical acceptance
and final release remain pending. **Phase 5 requires the owner's approval**; no AI
model, automation implementation, main merge or release is authorized by this delivery.

## Delivered review build

- Application and tests: `3b91008d1c2fc70d5bc09919ea9757a434cff79c` on
  `phase-4d-production-reliability`; later commits add delivery records only.
  [Draft PR #11](https://github.com/lope-86/brainimate/pull/11) targets completed 4C.
- [Separate login-free HTTPS studio](https://brainimate-phase-4d-reliability.gwolajuh863.chatgpt.site/editor).
  Images → Episode studio → Preview synchronized dialogue demo.
- [Full-file demonstration player and editable project](https://brainimate-phase-4d-reliability.gwolajuh863.chatgpt.site/examples/reliability/).
  Press Load, then Play. Actual hosted AAC and browser-native PCM sound/changing
  frames passed in Chromium. No account, login or payment is required.
- Site version 1 /hosting commit `a4b336e130498fe9a187e0c0b11fd90210a93cf2`,
  successful deployment `appgdep_6b10dc913c388191b87fbe648f888bec`.
  **167 anonymous routes/assets** returned exact tested bytes, HTTP 200 without
  credentials, cookies, redirects or authentication. Hosted studio generated and
  played the dialogue example and displayed recording/automatic lip controls.
  Previous 4C/4B/Pro preview editor bytes remain unchanged. Initial hosted Chromium
  checks hit sandboxed access to the existing NSS certificate database; reruns
  with normal database access passed, without disabling TLS or adding a CA.
- Hosting still ignores byte-Range requests (200, not 206). The full-file Blob player
  avoids this dependency, with load progress/cancel. Direct movie progressive
  streaming/seeking on physical Safari remains unverified. Preview is public to
  anyone with its URL; user artwork stays local to that origin.
- Portable package: `artifacts/brainimate-phase-4d-iphone-test.zip` with SHA256
  sidecar, every built file's checksums, original native/video/audio example,
  speech/package/font/source notices and review documents. Exact readback is in
  `docs/test-results/phase-4d/package-verification.json`. Ten older archives are
  unchanged. Full review Git backups are retained in `/workspace/backups/`.
- **STOP at Phase 4D software completion.** Physical acceptance is deferred. Ask the
  owner before Phase 5; no new AI implementation, main merge or release is implied.
