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

Focused unit tests currently **34 PASS** across profile, motion, editor and I/O:
independent joints/IK, exact profile/PNG project round trips, copied ID/binding
isolation, native duplication, custom roles, finite/connected/limited poses,
reference face orientation, all five studies, protected-head rejection, bridges,
contacts, cancellation/stale work, undo/redo, archive/decode budgets, font/asset
conflicts, picker races and overlapping profile/project saves. Type check currently
**0 errors /0 warnings**. Browser/visual/export/full regression validation follows.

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
