# Local interpolation investigation — separate from Phase 2A

Historical Phase 2A record follows. Phase 3 now adds a bounded, non-neural local
prototype; see [the Phase 3 investigation](PHASE_3_INTERPOLATION_RESEARCH.md)
and [results and limitations](PHASE_3_RESULTS.md). No external flow library or
model dependency was added.

Status, 2026-12-01: **design research only**. No interpolation or model runtime is
enabled in the editor. No package, model weight, remote endpoint or paid API was
added. Imported drawings currently hold; they are not automatically morphed.

The existing keyframe/tween/rig/symbol renderer remains authoritative. Image sequence
assets are original PNG/JPEG data URLs; normal keyframes reference them. The small,
pure `interpolationPlan(layer)` adapter describes gaps between adjacent single-image
keys (asset IDs, start/end scene ticks and interior ticks). It skips blank or composite
artwork; it does not infer motion or allocate a frame buffer. Its planning behavior
is unit-tested. A future worker may consume this plan and return ordinary image
assets, staged for user review and one atomic undoable insertion. Holds, source
keys, source assets and all other layers must survive cancellation or failure.

| Candidate | What is established | Limitations / next evidence needed |
| --- | --- | --- |
| Existing transform/tween interpolation | Already local, free and regression-tested for matching vector/image-item transforms. No added dependency. | Moves/scales/rotates an image item; cannot synthesize a changed pose drawn in a different source image. Keep existing behavior. |
| Canvas cross-dissolve | Two RGBA images can be composited locally at opacity 1−t and t. No external library required. | A dissolve, not motion estimation. Double contours/ghosts; needs premultiplied-alpha and color-space checks and explicit user labeling before any implementation. |
| Block matching or sparse Lucas–Kanade plus warping | A conventional non-neural CPU approach; a separately bounded worker prototype is feasible. OpenCV documents Lucas–Kanade in its JS interface. | Sparse tracks alone do not generate a full in-between. Need correspondence rejection, dense warping, hole/occlusion handling and alpha/background policy. Poor matches across pose changes or line art are likely; no quality or iPhone benchmark is established. |
| Dense Farnebäck optical flow | OpenCV's documented JS interface exposes dense flow. No trained neural model is required for the algorithm. | Would add a substantial optional WASM distribution. Validate the exact build's exported API, size, memory, license/source/notice contents and Safari speed before considering it. No OpenCV download or dependency was added. |

Primary references checked on 2026-12-01:

- [OpenCV 4.10 JS optical-flow tutorial](https://docs.opencv.org/4.10.0/db/d7f/tutorial_js_lucas_kanade.html): describes dense Farnebäck flow.
- [OpenCV 4.6 JS Lucas–Kanade tutorial](https://docs.opencv.org/4.6.0/db/d7f/tutorial_js_lucas_kanade.html): documents `calcOpticalFlowPyrLK` and the tracking status/error output.
- [OpenCV license policy](https://opencv.org/license/): 4.5.0+ is Apache-2.0; earlier versions differ. This policy does not audit any optional build's third-party components.

Recommended next investigation is a separate, offline prototype on downscaled
256–512px copies of user-approved PNG pairs, comparing cross-dissolve to conventional
flow. Measure peak memory, frame time, cancellation and alpha correctness on a
physical target iPhone; visually score occlusion, fast motion, camera changes,
transparent line art and dissimilar poses. Retain original-resolution files, never
silently overwrite originals, and label synthesized output. Derive limits from those
measurements before choosing a library. No speed, image quality or device compatibility
claim is made yet. Neural interpolation remains outside scope until independently
verified weights, redistribution licensing, hardware needs and actual offline Safari
results are available; it is not necessary for Phase 2A.
