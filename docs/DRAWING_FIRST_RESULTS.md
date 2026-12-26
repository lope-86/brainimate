# The Letter — drawing-first proof (validation in progress)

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
