# Phase 4A Pro — local flexible animation prototype

Branch `phase-4a-pro` starts at Phase 4A `63c646c1df8bb557747e56ff80a6eebd874987a9`.
The standard engine, Character studio and previous builds/previews remain intact.
Pro Mode is a separate lazy-loaded dialog accessible from Images, standard Character
studio, File and the command palette. Main is not a target for merging.

## Implemented

Continuous weighted vector sleeves, trousers and torso; protected rigid faces;
extra hair/coat bones; automatic weights for prepared vector parts using semantic
roles (including custom bone names); guided PNG/JPEG skeleton/grid/weights from 16
reviewed landmarks; bounded native image-mesh deformation with fold rejection.
Original artwork and source image bytes are retained. A guided-rig copy hides only its original image item to prevent ghosting; other artwork on that layer stays visible, and one Undo restores it. Image warping necessarily
resamples display/export pixels; it is not lossless image synthesis.

Opt-in shape-preserving cubic native pose interpolation, editable baked bridges,
quintic foot trajectories, pelvis reach correction, every-tick planted ankle IK,
authored strike/reaction/counter/evade timing, editable impact accents, and bounded
spring follow-through. All takes are ordinary native layers/poses/skins; they work
with existing timeline, selection, rig editing, project persistence, recovery and
export. New takes are staged, cancellable and protected against newer edits; Apply
is one Undo step and keeps original inputs. Preview is one <=512px canvas. Visible
backgrounds and nested symbol assets are retained in scene previews, with unrelated
hidden assets excluded before decode. Standard animation remains available.

## Six-second editable demonstration

`static/examples/pro/moonlit-exchange.brainimate` contains original MIT characters,
weighted editable vector artwork, 19 bones and 144 keys per actor (288 total),
moonlit courtyard layers and impact accents. MP4/H.264 and WebM copies use the
existing local exporter at 640×360 /24 FPS, 144 frames /6 seconds. They are silent;
audio/episode production from later Phase 4 subphases is not claimed.

The Pro dialog offers download links for the native project and both video formats.
The original .brainimate project is a ZIP and can be opened with the existing
Safari-compatible unfiltered Open workflow, including a .zip filename.

## Visual evaluation

The initial contact sheet exposed a weak counter-kick and excessive strike spacing.
Kick reach/height, advance distance, impact placement/time and follow-through were
revised. Full-strength testing exposed an unreachable planted leg: pelvis projection
now happens before either leg is solved, and kick amplitude is capped at reachable
range instead of stretching the skeleton. The original and revised validations are
recorded with test logs; a passing geometric check alone is not visual acceptance.

Revised contact sheet: [phase-4a-pro-contact-sheet.png](phase-4a-pro-contact-sheet.png).
Review observations from rendered scene frames and exported clip frames:

- Faces/eyes, color, hair silhouette and original costume details remain consistent
  in their fixed drawn view. No dissolve/double-face blending is used.
- Limb outlines are continuous across elbows/knees; this improves separation seams
  from rigid cutouts. Pinching/flattening at stronger bends remains visible.
- Planting targets remain stable through anticipation and recovery; visible poses
  include stepping, jab/reaction, counter-kick and evasion. This does not establish
  believable center of mass, planted sole pressure, balance or physical momentum.
- Secondary motion is visible with bounded delayed hair/coat response, but is a
  two-bone follow-through model. No fabric folds, collisions or new hair strands.
- Two flat characters and fixed painter order limit depth/occlusion. Some arm/hand
  overlaps and stiff torso/facial acting remain. The motion is an authored stylized
  prototype, not fluid production-quality anime or automatic fight generation.
- The original layered courtyard demonstrates detailed local background rendering.
  It is static; camera/parallax/shot tools are not introduced by this work.

## Known limitations

Rigging flat artwork is **guided**, not automatic semantic detection. Users must
place every landmark. Best inputs are separated neutral full-body poses with PNG
transparency. Opaque backgrounds, overlapping limbs, novel poses and hidden surfaces
cannot be correctly segmented/reconstructed by this implementation. Fold rejection
can reject motion on otherwise valid art; reduce movement or adjust landmarks. Small
texture seams/stretch can remain even when triangles do not fold.

Smooth skinning preserves source data, not exact proportions/volume under all bends.
The head does not turn to a new view or generate expressions. Foot audits measure
ankle targets, not a biomechanical balance/sole model. Fight response/accents are
authored and require artist review; there is no opponent/contact/force understanding.
No general automatic rigging, learned motion generation or unverified AI dependency
is advertised. Prepared custom rigs require role/limit calibration.

Source limits: 64 bones, 500 artwork items /20000 anchors, 600 keys/ticks, 60s deadline,
1–60 FPS, 1–10 seconds (action 5–10), at most 425 image grid vertices, bounded decode
assets and <=512px display canvas. Multiple large backgrounds can still stress phone
memory. Physical iPhone/iPad codec, scrolling, memory, performance and perceptual
checks remain **DEFERRED** to consolidated pre-release validation, per user instruction.

No new dependency, paid API, remote processing, required account or restrictive
license. Original code/art use MIT; existing package, font/OFL and matching Mediabunny
MPL source safeguards remain. Research/algorithm choices: PHASE_4A_PRO_RESEARCH.md.

## Final automated validation — 2026-12-02

- **617 tests /87 files PASS**: all 578 baseline tests retained, 39 new regressions.
- Type checks **0 errors /0 warnings**; production static build **PASS**.
- **17 /17 browser suites PASS**: the previous 15 mobile/files/autosave/sequence/
  interpolation/motion/border/recovery/scene/settings/character and production
  suites, plus Pro regression and compiled Pro smoke. The two Pro cases were
  rerun after the guided-source visibility fix.
- Pro browser checks cover real cancellation, stale work and guarded Apply,
  six viewports, play/speed, atomic history, original PNG bytes, hidden guided
  source/no double image, 221 grid weights, rendered face, native ZIP reopening,
  standard mode, and actual production MP4 decoding. No page errors or external
  app requests occurred.
- Independent FFmpeg decoding: both frozen MP4 and WebM have 144 opaque frames,
  640×360 /24 FPS /6.000s, with 37959 /38120 changed channels between 0 and 1.5s.
  The editable native project has 10 layers and two independent 19-bone /144-key
  rigs. Complete file hashes, codec/size data and decoded-video contact sheet are
  in `test-results/phase-4a-pro/video-verification.json` and `video-review.png`.
- Latest cloud Chromium action generation: about 232ms; maximum stance and IK
  target error below 0.001 scene pixels; maximum adjacent joint step 18.10px;
  hair/coat peak ~6.25°. These are this synthetic study's geometric/runtime
  measurements, not physical-device performance or a natural-motion certificate.
- Seven prior build archives retain their recorded SHA-256 values. Phase 4A and
  Phase 3C hosted editor bytes are checked separately before publication.

Baseline, final, browser, decoder and development failure logs are retained under
`docs/test-results/phase-4a-pro/`. Development logs include corrected fixture,
reach/sampling and round-trip issues; only the final records describe release
validation. All physical iPhone/iPad checks remain deferred and unverified.

Traveling walk/run clips change root position and are not seamless position loops;
turn Loop off or join/edit their endpoints. Artist timing and custom-rig calibration
remain necessary. Browser storage is separate for each preview origin: download/open
a project to transfer it between the preserved standard build and the Pro build.

## Published separate preview

[Open Pro studio](https://brainimate-phase-4a-pro.gwolajuh863.chatgpt.site/editor),
then **Images → Pro Mode…**. Native project, six-second MP4 and WebM download links
are inside Pro Mode. Anyone with the preview link can access its public code and
original demo assets. User artwork/rendering stays local to their own browser.
No login, account or payment is required.

Published application commit: `b18111f10e094684c0b87df1999abe1c849beb0d`.
Sites version 1; hosting commit `ad0c48f6b26c582f7fad6879ad177add695a5573`.
All **141 anonymous routes/assets** return HTTP 200, no redirect, no credentials
or cookies sent, and match the frozen build byte-for-byte, including the native
demonstration, both videos, application chunks, fonts and licensing/source notices.
Cloud Chrome verifies direct editor access, lazy Pro Mode, visible demo downloads,
six-second /144-tick generation and live preview play/pause. Receipt:
[PHASE_4A_PRO_PREVIEW_VERIFICATION.json](PHASE_4A_PRO_PREVIEW_VERIFICATION.json).

Standard Phase 4A and Phase 3C hosted editor bytes still match their preserved
checkouts; completed branch heads and main are unchanged. The portable Pro package
is `artifacts/brainimate-phase-4a-pro-iphone-test.zip`; its `.sha256` sidecar is the
authoritative archive checksum. Internal file hashes/readback verify all 142 static
build files, including original/demo data and complete licensing material. The
last delivery commit adds publication records only; hosted application code is the
verified application commit above. No merge was performed.

Review: [draft PR #6](https://github.com/lope-86/brainimate/pull/6), from
`phase-4a-pro` into the preserved `phase-4-anime-production` branch.
