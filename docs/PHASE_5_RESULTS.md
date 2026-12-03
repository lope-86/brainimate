# Phase 5 — local automation prototype

Owner accepted 4D and authorized this milestone on 2026-12-03. Sole developer Codex.
Base: `c78e0b33bc21ffb2c6975eb4f6d418ecd7224378`; separate branch
`phase-5-local-automation`. Full approved backup:
`/workspace/backups/brainimate-approved-4d-c78e0b3.bundle`. No engine rebuild, main
merge, additional agent, paid service, model download or expensive operation.

Design was documented before implementation in PHASE_5_DESIGN.md. The actual local
contract and supported syntax are in AUTOMATION_PROTOCOL.md. This is a deterministic
rules/template prototype, **not an LLM or general-purpose anime AI**.

## Working capabilities

- Structured script → editable scene recipes → visual storyboard cards → native
  episode. Labels control source, duration, motion, actor, camera and transition;
  named dialogue lines are retained. Unknown syntax/names report errors. Replanning
  unchanged script lines preserves their IDs and audio bindings.
- Supported plain-language create/delete/reorder/duration/camera/movement commands
  edit a copy of the plan atomically. Unsupported language leaves it unchanged.
  Scene cards, source choices, character aliases, dialogue and timing are editable.
- Explicit cast-to-native-rig mappings preserve source faces, hair, clothing, shapes
  and proportions. Source choreography/cameras remain unchanged when selected.
  Walk/run/jump call the existing Pro solver on the selected character; other actors
  hold. Optional motion duration controls motion followed by a hold without retiming
  the original keys. No new rig/deformation/drawing engine was introduced.
- Native cinematic camera presets, tracking and smooth/dip/cut transitions within
  scenes. Episode boundaries cut. No automatic dissolve double-image effects.
- Imported/recorded dialogue files bind explicitly to script lines. The compiler
  measures actual decoded duration, schedules sequential lines or respects explicit
  non-overlapping starts, fits scene duration when enabled and generates editable
  source-linked acoustic mouth cues with Phase 4D. Source SFX and available music are
  assembled with native timing. Missing recordings are reported; no speech is invented.
- Isolated full-episode audio/canvas preview and visual thumbnails; cancellation,
  changed-plan/newer-work guards, explicit reviewed Apply as one native Undo/Redo
  step, editable native download and MP4/WebM with sound. Manual Episode/Pro/Director
  and ordinary native tools remain available. Rendering/export reuses Phase 4D.
- Native projects retain script/plan/cast/audio bindings and source snapshots in the
  episode library, including original source-only media. Save/ZIP reopen restores
  the planning workspace and supports regeneration without source drift/library growth.
  Recompilation stages new work; manual current-scene corrections are not overwritten
  until explicit Apply. Deleted/missing source templates produce a clear error.
- Versioned data-only `brainimate.automation.v1` catalog/capabilities and plan JSON
  import/export plus TypeScript validate/compile adapters prepare future external
  assistants. No remote listener, eval, arbitrary URL/code execution, assistant
  connection, model inference or automatic application of external instructions.
- Automation media metadata is retained in full saves but excluded from isolated
  Character/Pro/native render views, preserving prior preview compatibility/budgets.

## Original-script demonstration and quality

**Lantern Watch: 42 seconds /1008 frames /24 FPS /640×360 /seven scenes**. Original
structured script, editable plan and native project are distributed with the videos.
The same parser/compiler/UI used for user plans creates the example; it is not a
separate pre-rendered assembly shortcut. Seven actual spoken lines were synthesized
locally with the already-installed CMU Flite/FFmpeg tools, then explicitly bound to
their original script lines. Original local music and the retained two impacts are
synchronized. No runtime TTS engine/voice/model is bundled or represented as available.

The sample includes the **unchanged six-second approved action** (full native scene
content exactly matches prior 4D, including **38 bones /288 pose keys**), a four-second
walk and two-second jump using the existing Pro generator. Remaining time uses
spoken-dialogue/pose holds and camera movement; it is not 42s of new full-body acting.
New sources/backgrounds/hidden scenery or semantic story events are not generated.

`phase-5-visual-review.png` covers 20 dialogue, camera, walk, contact/counter,
jump/landing and hold frames. Inspection retains fixed source faces/hair/clothing,
connected anatomy and the approved single-camera action without new dissolve ghosts.
Walk/jump remain procedural, with fixed facial views, limited acting/weight, some
joint/limb overlap and camera cropping. Cuts may reset pose/position; narrative prop
interaction is not inferred from dialogue. Synthetic speech and coarse mouth activity
are not professional acting or phoneme alignment. No production-quality acceptance
is inferred from a montage, generation success or test count.

Actual app MP4 uses H.264 + PCM in the tested browser; native AAC is preferred when
available. WebM/Opus and matching WAV are also distributed. The compatibility
`lantern-watch.mp4` copies that exact browser H.264 and locally converts audio to AAC
with preinstalled FFmpeg; `browser-native.mp4` remains separate. Both decode every
frame and audible sound. PCM/AAC-copy speech/impact lag is 0ms; WebM lag is 3.25ms,
within one 24-FPS frame at seven speech starts and two impacts. See media-audit.json.
The full-file Blob player avoids the known host Range limitation. Safari hardware
playback/latency remains deferred to Phase 6.

## Validation and preservation

Frozen installation retained: Node 24.22.3 /pnpm 10.34.4. Approved 4D full baseline
690 tests /103 files and 22 browser suites preserved. Pre-edit focused baseline
**57 tests /11 files PASS**, check 0 errors/0 warnings, production build PASS.
Focused tests during development passed (8/2, 22/4, 16/4); native/source/cast/audio
retention, protocol budgets, supported/unsupported scripts, atomic commands, actual
Pro motion, cancellation, dialogue fitting and stale Apply/native Undo are covered.
Full milestone **702 tests /106 files PASS**, type check **0 errors /0 warnings**,
production build PASS. Initial UI typing check (canvas union and initial-state
warnings) was corrected; original logs are retained. No assertion/test was removed.

Development browser workflow passed the actual 42s script generation, seven visual
cards, exact speech bytes/linked cues, exact approved action, audio-clock playback,
four mobile/tablet widths, unsupported commands, changed-plan guard, cancellation,
review/Undo/Redo/stale protection, contract download, native Save/ZIP reopen and
regeneration. Actual 42s MP4+sound and WebM/WAV exports and cancelled audiovisual
encoding are checked. **All 24 browser suites passed in the first final sweep**, including the compiled
42s automation workflow and AAC/PCM full-file video player. No test-only rerun or
application rebuild was required for a browser failure. Final receipts are retained.
No physical iPhone/iPad PASS is claimed; testing is deferred until Phase 6.

All prior approved branches/previews and eleven archive hashes are preserved. Source
code for Pro motion, rigs, drawing and Director algorithms is unchanged. Dependency
sets and lockfile are unchanged; only a packaging command was added. No new models,
packages, weights, images from external services, paid API, account or subscription.
New code/script/original score and repository-derived artwork are MIT. The existing
permissive CMU Flite engine/voice notice accompanies locally rendered sample speech.
Existing 17 runtime package notices, 19 fonts/OFL and complete matching Mediabunny
1.61.3 MPL source remain covered by the distribution audit.

## Actual limits and additional AI requirements

- Planning understands documented labels and a small English command grammar, not
  arbitrary prose, emotional intent, scene semantics or visual reasoning. Explicit
  sources, rigs and recordings are required. Character assignment reuses existing
  artwork; it does not generate identities or transfer arbitrary poses between rigs.
- New multi-character combat, collisions, realistic acting, turns/hidden limbs,
  generative backgrounds, narrative prop contact and continuous episode-scale motion
  are not inferred. Reuse authored clips or correct manually. Existing Pro anatomical
  and camera/overlap limitations remain, not improved by a planning wrapper.
- No runtime speech synthesis/transcription or word/phoneme alignment. Noise/music
  can confuse acoustic mouth activity. Bound text is not automatically verified
  against speech. Original audio stays intact; output remains 24kHz mono.
- JSON interface is a preparation layer for future assistants, not a connected
  external AI service. Review/Apply cannot be bypassed through it. General free-form
  planning needs a separately evaluated model/rule extension; novel motion needs
  consistency/occlusion/anatomy evaluation; ASR/alignment/TTS need verified local
  software/voice/weight/data licenses and device latency/RAM tests. No model choice,
  download, paid service or expensive run was made. Any substantial operation needs
  additional approval and a concrete cost/license/size/performance proposal.
- Up to eight source templates, 24 scenes, 48 dialogue lines and five minutes;
  script 16k characters /plan JSON 64k. Existing Pro 1–10s/600-key, native ZIP,
  32 MiB audio /8 million cached samples and 64 MiB video limits remain. Large native
  JSON/source copies can pause or exhaust device memory; these bounds do not prove
  iPhone stability. The 4D 108s bounded export evidence is retained, not a new Phase 5
  five-minute HD benchmark. Normal save/recovery/storage/codec limitations remain. The inherited service
  worker precaches bundled examples (38,612,732 bytes in this snapshot), so initial
  cache/network cost is material. Cache-on-demand and real-device/network/storage
  behavior remain Phase 6 validation/optimization work; no low-bandwidth claim is made.
- Regeneration uses preserved source snapshots, not automatic back-propagation of
  manual generated-scene changes. The current project stays editable and protected
  until Apply; keep downloaded copies before replacing it. Source library deletion
  can disable regeneration while native scene editing still works.
- Physical Safari/iPad codecs, microphone/Files/Photos, latency, sustained performance,
  heat, background/OS-kill recovery and perceptual quality remain **DEFERRED until
  Phase 6**. PCM MP4 may fail in older players; use native AAC where available or
  WebM/WAV/compatibility demo alternatives. New preview origins cannot read earlier
  origins' local work; transfer saved native files.

Stop at **Phase 5 prototype completion for review**. Request owner approval before
Phase 6 — Final Release. No main merge or release approval is implied.

## Delivered review build

- Application/validation commit `869fc03b81c116799f52c1442a104abec8b17761`,
  branch `phase-5-local-automation`; subsequent commits add delivery records only.
  [Draft PR #12](https://github.com/lope-86/brainimate/pull/12) targets approved 4D.
- [Separate login-free HTTPS studio](https://brainimate-phase-5-automation.gwolajuh863.chatgpt.site/editor).
  Images → Automation studio → Load Lantern Watch script → Generate editable episode.
- [42-second example player, editable project, original script and JSON plan](https://brainimate-phase-5-automation.gwolajuh863.chatgpt.site/examples/automation/).
  Press Load, then Play. Native PCM MP4, AAC compatibility MP4, WebM and WAV supplied.
- Sites version 1, hosting commit `d9049307ca7f104e3622315a8367926719739e4c`,
  successful deployment `appgdep_6b10ea72ed288191b1edb35eacb118c1`.
  **187 anonymous routes/assets** returned exact tested bytes, HTTP 200 without
  cookies/credentials/redirects/authentication. Hosted studio actually generated
  the original seven-scene episode and played it; full-file AAC/PCM player has
  audible sound/changing frames. TLS verification stayed enabled.
  Previous approved 4D/4C/4B/Pro editor bytes remain unchanged.
- Range requests still return full 200, not partial 206; the full-file Blob player
  avoids that dependency. Physical Safari streaming/latency remains unverified.
  Preview is public to anyone with its URL; user projects/processes stay local.
- Portable distribution: `artifacts/brainimate-phase-5-iphone-test.zip`, SHA256
  sidecar, per-file hashes, all original script/native/media/license/font/source
  assets, design/protocol/results and preview receipt. Final CRC/readback/hash
  verification is in `docs/test-results/phase-5/package-verification.json`.
  Eleven older archives and the approved 4D backup remain intact; final full review
  Git bundle is retained under `/workspace/backups/`.
- **STOP at Phase 5 prototype review.** Phase 6 physical/consolidated validation,
  optimization and release preparation require owner approval. No main merge or
  expensive model/service operation is implied.
