# The Letter — drawing-first proof ready for owner visual review

Owner approved drawing-first original artwork and a10-second proof, iPhone/iPad-only
user workflow, optional rigs, no paid service/subscription/additional account, automated
checks before consolidated owner review. Sole developer Codex. No main merge.

Published7B `8e7d86b31f8617c2e3bd703dc487bc4f858d7dff` was recovered into the new
workspace and verified as the clean baseline. A complete-history21-ref rollback
bundle and SHA256 are in `/workspace/backups/brainimate-7b-before-drawing-first.bundle`.
All remote previous branches remain; the former local-only unfinished7C draft and
older local backup files were unavailable, were not reset/overwritten and cannot be
newly verified here. Work proceeds on `phase-7-drawing-first-letter` from published7B.

Fresh baseline:741 tests/115 files PASS, types0 errors/0 warnings, production build
PASS. Registry setup first needed Node's configured proxy and a writable pnpm data/
store path; frozen-lockfile installation succeeded without dependency changes.

Implemented: data-only native vector/pressure/image drawing plans; reference and
artwork provenance; explicit independent cels/exposures/stages; native camera/audio
adapters; transactional assistant data edits; approved-cel protection; isolated
staging/cancellation and guarded one-Undo Apply; optional manual corrections and
native ZIP/reference persistence; mobile drawing studio entry/preview/normal-speed
shared audio clock; project/video download and existing PWA/recovery/rig features.
See DRAWING_FIRST_PROTOCOL.md for actual capabilities and limits.

Original proof:10seconds/240 output frames at24FPS,120 independently stored character
cels on twos; separate original background, paper and contact shadows; original
assistant-authored costume/face/contours and story, camera keys, a synthetic English
reaction and original noise-envelope SFX. No rig layer, bitmap character deformation,
third-party character art, added package/model/service or desktop user dependency.

The prototype **does not perform arbitrary-story-to-artwork model inference inside
the app**. The assistant created this example's original vector cel art and plan;
local deterministic execution is not a general learned artwork generator. Character
hands/perspective, geometric in-betweens and synthetic voice remain limited. Owner
normal-speed artistic review remains required. No physical iPhone PASS is inferred.

Initial targeted tests, types and browser workflow pass. Actual browser-native movie
verified H.264+PCM,640×360,24FPS,240frames,exact10s including audio. A separate
AAC compatibility copy keeps the browser's video stream. Initial inspection corrected
sleeve placement and foot drift. Exposed planted-foot construction intervals have0px
target drift; this is not a pixel/physics or artistic-quality certification.

Initial drawing-browser harness hit `OffscreenCanvas.toDataURL` (an unsupported
harness call); using an HTML readback canvas passed. Later a retest was interrupted
by development HMR after notice/documentation saves. That invalidated run is retained;
source/artifact preparation is separated from the final frozen browser sweep.

Final full regression/build/browser/codec comparison/license/preview results and
actual before/after storage measurements will be recorded below before handoff.


## Completed local validation

- **754 tests/118 files PASS**, including all741 baseline tests and13 new drawing/
  command/stale-edit/persistence tests. TypeScript/Svelte0errors/0warnings.
- Production build PASS, preserving the existing editor-chunk warning. No new runtime
  or development dependency, model download, paid service or account requirement.
- **30/30 browser suites PASS**: all inherited/mobile/recovery/interpolation/Pro/
  Director/episode/automation/PWA/preparation/rig paths plus drawing development and
  compiled-production checks. New compiled test verifies cached/offline drawing-plan
  and sound preview, downloaded native cels and three mobile/tablet layouts.
- Actual browser output:640×360,H.264+PCM,24FPS,240frames and exact10.000s audio/video.
  AAC compatibility copy retains the video stream; exact10s container, decoded235
  audio packets and240,640samples including encoder padding. It is a compatibility
  copy, not evidence of iOS native AAC encoding.
- Seven decoded video frames versus native timeline:minimumPSNR36.846dB, mean RGB
  differences below4/255. Lossy H.264 is not pixel-identical to the vector timeline.
  Native mixed audio has240,000samples/10s; mean absolute PCM error1.19e-6.
  AAC dialogue energy onset offset0ms at10ms analysis resolution. This does not
  certify phoneme-perfect lip-sync, perceived voice acting or physical Safari.
- New cel workflow:120 independent character contours, zero rig layers/skins; native
  saving/reference retention, source-preserving candidate staging, Undo/Redo/manual
  colour corrections, late-Apply rejection and cancellation PASS.
- Intentional planted-foot construction targets have0px drift in the exposed support
  intervals. Silhouette/anatomy/acting and normal-speed artistic approval remain the
  owner's gate; no professional-quality PASS is inferred.

### Measured desktop costs and limits

Initial → compact data in the same drawing workflow: native JSON14,715,619→12,978,987
bytes (-11.8%); native ZIP1,791,235→1,515,207bytes (-15.4%). Native coordinates are
stored at0.001scene pixel precision; original path strings remain in the plan and
image originals remain unchanged. This is a storage result, not a measured iPhone
memory improvement.

Compilation measured571→673ms across these individual desktop runs; no speedup is
claimed. Native rendering sampled all240ticks: median0.4ms/P950.8ms in the final
isolated geometry loop. This excludes screen presentation, audio scheduling and
other browser/GPU costs. JavaScript heap measured about210MB after the multi-edit/
compile/export workflow (about276MB in an earlier run); GC/history/native allocation
make those snapshots unsuitable for claiming a proportional memory improvement.
Full browser/GPU working set, battery, thermals and physical device frame delivery
remain unmeasured. Keep longer productions bounded; this proof is not a film-length
or iPhone-generative-model capacity claim.

General arbitrary-script-to-original-artwork inference and native tiled raster
painting remain future work. AI assistant authored this proof's vector drawing data;
there is no hidden model/generation service in the application. Visual style,
hand articulation, depth turns and synthetic speech remain limited. The owner's
normal-speed review is still needed before declaring the proof's animation quality
approved. Do not merge or advance beyond this proof without that approval.
