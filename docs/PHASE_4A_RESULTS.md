# Phase 4A — native character animation studies

Branch `phase-4-anime-production` starts at completed Phase 3C
`9b745d6afbc46cf7d81d81631040ac550d4d1157`. Sequential plan: PHASE_4_TASK.md.
Existing bone/skin/tween/render/export engines and project v1 remain in use.
The user explicitly requested a separate Phase 4 preview and deferred physical
phone/tablet testing to consolidated pre-release validation.

## Baseline and design

Before application edits: **539 tests /77 files PASS**, type check **0 errors /
0 warnings**, production static build PASS. Node 24.22.3, pnpm 10.34.4. Existing
frozen-lockfile installation was retained; no dependency inputs changed.

Character profiles are ordinary library symbols containing native editable rig,
cutout layers and pose keys, with optional versioned role/limit/canvas metadata.
Instantiated editable copies renew layer/item/bone IDs and remap skins/poses/roles
atomically. Uniform fit changes copies' native coordinates/transforms, retaining
original image bytes and saved profile geometry. Existing symbol duplication and
character-folder/rig duplication preserve profile references and independent bones.

The original MIT vector character study uses rigid head/hair/face, clothing and limb
pieces. Independent joint controls create explicit current-tick pose keys without
changing the existing Rig tools' Auto-key preference. Constrained two-bone IK reuses
the existing solver, reports remaining target distance, and preserves bone lengths.
Custom rigs can be configured and anatomical roles assigned explicitly.

Procedural walk/run target stance and swing ankle paths with opposing arm motion,
body bob and optional travel. Jump includes anticipation, continuous takeoff/flight
and landing. Guard/jab/recover and guard/kick/recover are experimental single-actor
drills. Existing-pose bridges keep exact endpoints and use native tween/ease math.
Every generated scene tick is audited, not just pose samples. New takes preserve
source rig/artwork layers and add editable copies with atomic Undo/Redo. A staged
preview is transient and requires explicit review before Apply.

## Safeguards and current evidence

Source skeletons, connected role hierarchy, finite native artwork, assets and joint
limits are validated. Scale stays 1, child translation is disabled in Studio poses,
angular ranges include rest and span at most 180°, and IK never stretches limbs.
Experimental drills reject limb segments crossing an approximate head keep-out zone.
This is a conservative geometric safeguard, not anatomy or opponent understanding.

Budgets: 64 bones, 500 artwork items /20000 anchors, 600 stored pose keys, 480 audited
ticks per generated interval, scene rates 1–60 FPS, 0.5–8s per study, bounded cadence,
60s deadline and regular cancellation yields. Preview uses one reusable canvas up to
512px rather than decoded per-frame image sequences. Selected character assets are
isolated before decode: PNG/JPEG 24 MP/source /32 MP total, 32 MiB embedded assets,
4 MiB/font. Profile import is limited to 16 MiB compressed, 128 ZIP entries /32 MiB
unpacked /2 MiB document JSON. Export/import use existing local Files/download
mechanisms; no account, artwork upload or remote processing is added.

Focused unit tests **39 PASS** across profile, motion, editor and I/O:
independent joints/IK, exact profile/PNG project round trips, copied ID/binding
isolation, native duplication, custom roles, finite/connected/limited poses,
reference face orientation, all five studies, protected-head rejection, bridges,
contacts, cancellation/stale work, undo/redo, archive/decode budgets, font/asset
conflicts, picker races and overlapping profile/project saves. Type check **0 errors /0 warnings**. The Character studio is loaded on demand to avoid adding its full UI/motion code to
initial editor loading. Browser checks pass: all five motion studies,
profile download/import/fit with exact PNG/JPEG bytes, explicit joint keys and IK,
pose bridges, cancellation/stale work, history, six viewports with 44px controls,
whole-project ZIP reopening, actual two-second 640×360 MP4/WebM motion playback,
and abrupt renderer-crash recovery of committed profile/pose/asset data. Unapplied
previews are absent after recovery. These are cloud Chromium tests, not device passes.

Visual review exposed an overly deep crouch; the gait baseline was reduced and jump
takeoff/landing transitions were made continuous. Montage `phase-4a-motion-studies.png`
records the original native cutout studies. Rigid/paper-doll appearance, limited
articulation, layer-order overlaps and lack of physical balance remain perceptual
limits; the montage is not production acceptance. Final compiled regression evidence and publication provenance follow below.

## Limits and later acceptance

This is prepared 2D cutout animation, not automatic rig extraction from flat anime
images, semantic pose reconstruction or generated hidden surfaces. Automatic takes
require rigid cutouts with connected two-bone limbs; smooth skins/animated artwork
retain existing editor tools but are outside procedural take input. Native custom
rigs need explicit role/limit calibration. Studio metadata becomes invalid if bones
or artwork are deleted independently; fix roles/bindings before generating again.

Rigid source geometry/colors and image bytes are preserved; that does not certify
character consistency under 3D turns, believable fabric, natural gait or good anatomy.
Treadmill feet move in place; travel is not a seamless position loop. Sampled native
in-betweens can drift from contact targets. Approximate joint/head checks do not
solve self-collision, overlapping limbs, floor/prop/opponent interaction, balance,
foreshortening or physical forces. Fight drills are not arbitrary fight generation.

No production-quality claim follows from automated tests. Physical iPhone/iPad
performance, memory, touch, codec and perceptual acceptance are **DEFERRED** to the
consolidated Phase 4 pre-release validation, per user instruction.

Phase 4B camera/director, 4C scenes/audio/lip-sync and 4D consolidated reliability
remain later sequential work. The final continuous **15–30s multi-shot, camera-motion,
synchronized-audio** acceptance demo is NOT complete in Phase 4A. A silent native
character study must not be described as that acceptance result.

## Licensing

No new dependency, package/lockfile change, model weights or third-party artwork.
New original code and the Aki vector study use the repository MIT license. Existing
upstream copyright, package/font notices, OFL texts and matching Mediabunny MPL-2.0
source distribution are preserved. No additional restrictive license was introduced.

## Final automated validation — 2026-12-02

- **578 tests /82 files PASS**, retaining all 539 Phase 3C tests and adding 39.
- Svelte/TypeScript: **0 errors /0 warnings**. Production static build: **PASS**.
- **15 /15 browser suites PASS**: mobile files, mobile gestures/timeline/autosave,
  image sequence, interpolation, advanced motion, border, recovery, continuous
  scene, settings, Character studio, and five compiled-production suites.
- New compiled studio smoke verifies lazy loading, profile download, native keyed
  take/review, playback speed, Undo/Redo, independent IDs, ZIP reopening and playable
  two-second MP4. Full studio browser regression additionally checks all five studies,
  import/export/fit, unchanged PNG/JPEG bytes, explicit joint/IK keys, bridges,
  real touch scroll, six layouts, cancellation/stale state, MP4/WebM motion and
  recovery after an abrupt renderer crash. No external app requests or page errors.

The first browser pass had two failures in pre-existing video sampling checks:
image-sequence first-frame alpha was 0 rather than 255, and the scene check sampled
no changed pixels. Independent FFmpeg decoding of that scene MP4 found opaque frames
and 2827 changed channels between 0.01s and 0.75s. The test captured immediately on
`seeked`, before presentation. Those two harnesses now wait for an actual presented
`requestVideoFrameCallback` while retaining all color/opacity/motion/duration
assertions; both targeted reruns pass. Final scene MP4/WebM decode to 3.083333s/3.084s
with 2743/2757 changed channels. The application exporter was unchanged. Initial
failure logs, final logs and suite receipts are retained in
[test-results/phase-4a](test-results/phase-4a/).

Cloud Chromium with an emulated mobile viewport is **not iPhone Safari testing**.
No physical Phase 4 pass has been recorded. The consolidated physical protocol is
[PHASE_4_PRE_RELEASE_VALIDATION.md](PHASE_4_PRE_RELEASE_VALIDATION.md).

## Separate published test preview

[Open Phase 4A studio](https://brainimate-phase-4.gwolajuh863.chatgpt.site/editor).
From **Images → Character studio…**, add the original character study, save a profile
and generate a native take. No login/payment/account is required. This is the
user-approved public test copy: anyone with the link can load its code/assets;
user projects/rendering remain in their own browser.

Published app code: `8bc6554917f306d250f1f5c73e347deea319f3cc`, new Sites version 1,
hosting source `77d08679fc115be07d3f718750570e48715a16a4`. All **134 anonymous
canonical routes/assets** return HTTP 200, without redirect, cookies or credentials,
and match the frozen local build byte-for-byte. Live Cloud Chrome opens directly
into the editor, loads Character studio on demand, saves a profile, generates
25 native walk keys /48 ticks /2s, and plays/pauses the preview. This verifies
publication and browser behavior, not physical Safari performance or visual quality.
Full receipt: [PHASE_4A_PREVIEW_VERIFICATION.json](PHASE_4A_PREVIEW_VERIFICATION.json).

Phase 3C preview remains available at its existing URL; anonymous `/editor` bytes
still match its preserved static checkout. Original Phase 3C and 3B test archives
retain SHA-256 `eecebaab089a2d454e24c94091b1223f692dce6d01d7469e0887fb8ce5ddca75`
and `406df22bd82788218409dcd1c1d142afdc31df613d161104740dfdb4477abe18`.
No main or completed-phase branch was changed.

Portable static package: `artifacts/brainimate-phase-4a-iphone-test.zip`; authoritative
checksum is its `.sha256` sidecar and internal `SHA256SUMS.txt`. Packaging readback
verifies all **135 static build files**, 17 bundled package notices, all 19 font
files/OFL notices and the complete matching Mediabunny MPL source archive.
Physical testing remains deferred; the package is prepared for consolidated use.

Development is committed and pushed on `phase-4-anime-production`. Draft review:
[PR #5](https://github.com/lope-86/brainimate/pull/5), based on completed Phase 3C.
The last delivery commit adds only publication/test documentation; hosted application
code remains the verified commit above. No merge was performed.
