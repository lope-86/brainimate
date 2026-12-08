# Phase 4 — consolidated pre-release validation gate

Physical iPhone/iPad testing is **DEFERRED**, per user instruction, until Phase 6
consolidated pre-release. No Phase 4 physical pass is claimed from Chromium
emulation, numerical constraints, rendered montages or desktop video playback.
Do not request device retesting after each subphase.

## Sequential status

- 4A: native character profiles, controls and guarded motion studies implemented;
  automated/desktop results and limitations in PHASE_4A_RESULTS.md.
- 4B: camera/director/shot tools implemented on `phase-4b-cinematic-director`;
  automated and visual review records in PHASE_4B_RESULTS.md. Owner approved
  continuation to 4C; physical device validation remains DEFERRED.
- 4C: native scenes, continuous episode, reusable assets, audio tracks, manual
  mouth cues and scene/combined export implemented on the separate 4C branch.
  Review records in PHASE_4C_RESULTS.md; physical validation remains DEFERRED.
- 4D: local recording/automatic acoustic lip timing, source sync, MP4 sound,
  windowed audio/lazy scenes/bounded output and recovery/load guards implemented
  on `phase-4d-production-reliability`. See PHASE_4D_RESULTS.md for measured
  desktop/browser results; physical acceptance remains PENDING.
- An 18-second multi-shot/action/camera/spoken-audio example is available.
  Consolidated physical and perceptual acceptance remains PENDING; automated
  success does not certify production quality. The owner approved 4D and Phase 5. Phase 5 local structured-script automation
  is implemented separately; see PHASE_5_RESULTS.md. The owner personally watched/approved the Phase 5 demonstration quality and authorized Phase 6.

## Retain for the consolidated session

Record device model, exact iOS/iPadOS/Safari, preview version, artwork/profile
provenance and dimensions, scene settings, timings and each observed PASS/FAIL.
Preserve exported source projects and earlier preview origins. A separate Phase 4
origin cannot read recovery/artwork stored under Phase 3C's origin.

1. Run the full automated suite and production build, preserving the original
   539 Phase 3C tests and all later feature regressions. Verify package/font notices
   and matching exporter source; anonymous HTTPS, module/CSS loads and offline paths.
2. Verify all original drawing, touch gestures, timeline, image-sequence/onion,
   interpolation, text, rig, symbol, layers and export functionality on real devices.
   Reopen old Phase 1/2/3C files and new Phase 4 files without changing their originals.
3. Import prepared character PNG/JPEG cutouts and vector rigs; configure custom
   roles/limits, head/body/limb poses and two-bone IK. Check bone lengths, elbow/knee
   direction, face/clothing shape, painter-order overlaps, contacts, foot sliding,
   takeoff/landing, clipping and reference-pose identity. Reject distorted anatomy.
4. Save/reopen portable profiles and full projects, including alpha, original asset
   bytes, independent duplicate IDs, role/limit metadata and pose timing. Test
   cancelled picker/save/generation, overlapping saves, newer edits and stale takes.
   Wait for an explicit Current checkpoint before termination/recovery tests.
   Distinguish committed project data from intentionally transient staged previews.
5. Verify scroll/44px controls, portrait/landscape, tablet panels, keyboard/VoiceOver,
   long progress/cancellation, memory/termination, decoder cleanup, sustained frame
   rate, heat and battery on target devices. A budget check does not establish safe
   native heap usage or recovery durability after an immediate OS kill.
6. After 4B/4C: exercise shot sizes/keyed camera transitions/tracking/parallax/shake,
   storyboard order, multi-scene timeline, editable asset/sequence reuse, dialogue/
   effects/music and basic lip sync. Verify undo and project round trips for all.
7. Produce the actual 15–30s continuous multi-shot anime demonstration with character
   movement, camera motion and synchronized audio. Inspect every transition and
   generated pose; judge identity/anatomy, ghosting, double limbs, faces and temporal
   motion. Check audio sync on real playback and actual scene/combined exports.
   A silent two-second Phase 4A cutout clip is not this acceptance demonstration.
8. Check the 4D recorded/imported dialogue path, automatic activity cues and manual
   correction, stale Apply/Undo, source start/trim/mute, output-latency buffering,
   full-file example player, completed checkpoint and crash/OS-kill recovery.
   Test the native AAC or PCM MP4 path that the device actually selects; compare
   WebM/WAV alternatives. Do not infer phoneme accuracy or native AAC from PCM.
9. Phase 5: test structured-script/JSON import and supported command edits, cast
   mappings and unavailable-source errors, dialogue binding/fitting, storyboard
   scene controls, cancellation, staged/current-work guards, native plan/source/media
   reopen and manual corrections. Review the actual 42s sample and all new motion;
   do not infer semantic AI or phoneme understanding from a compiled episode.
10. Decode/play exported MP4 and available alternatives in Safari and Files/Photos;
   verify duration, visible motion, correct camera/scene order and synchronized sound.
   Mark production quality only from documented visual/audio/device review, not
   generation completion, a passing metric or automated tests alone.

Keep main unchanged until explicit merge approval. All public previews are separate
from the stable Phase 3C preview; all source/project data remains local and free.

## Separate Pro Mode checks — deferred

Pro Mode retains standard Character studio. Before a release, physically test
flexible vector bending, guided PNG landmarks/mesh rejection, native cubic keys,
action preview contact/occlusion, hair/coat response, detailed PNG/symbol backgrounds,
long-session memory/cancellation/recovery and the six-second editable demo with
playable MP4/WebM. None of these has a physical iPhone/iPad PASS recorded.
Pro visual review must cover every pose and cannot be replaced by unit tests.

## Phase 6 RC1 consolidated handoff — 2026-12-08 UTC

RC preparation is complete on `phase-6-release-candidate`; draft PR #13 targets
Phase 5, not main. The owner explicitly approved Phase 5 demonstration visual
quality. This is not a physical installation/microphone/export/device PASS.
Use PHASE_6_IPHONE_CHECKLIST.md or the separate preview's `/pwa/checklist` for the
single consolidated physical run, with exact device/OS/build and PASS/FAIL/NOT TESTED.
All physical cases remain NOT TESTED until the owner submits results. Phase 6
software/browser/license evidence and actual limitations are in PHASE_6_RESULTS.md.
Stop ready for that test. Do not finalize the release or merge main without approval.
