# Phase 3B — motion-aware interpolation investigation

2026-12-02. Incremental work on `phase-3-local-interpolation` from `b573d04`.
No replacement animation engine, AI runtime, remote artwork service or new dependency.

## Investigation and license decisions

Primary sources checked on 2026-12-02:

- [OpenCV optical-flow documentation](https://docs.opencv.org/4.13.0/d4/dee/tutorial_optical_flow.html)
  explains sparse Lucas–Kanade and dense Farnebäck flow, including brightness and
  neighboring-motion assumptions. Large pose redraws can violate both assumptions.
- [OpenCV license policy](https://opencv.org/license/) identifies Apache-2.0 for
  4.5.0+, and BSD-3-Clause for older versions. That policy does not audit a specific
  optional JS/WASM distribution or its third-party components. No OpenCV binary,
  package or source was added.
- [jsfeat's MIT license](https://github.com/inspirit/jsfeat/blob/master/LICENSE)
  is permissive. Sparse point tracking alone would still need warping, confidence,
  occlusion and device-quality work. No jsfeat code/package was copied or added.

Chosen prototype: original TypeScript bidirectional patch-flow plus independently
matched rigid color regions. The implementation uses general image-matching math;
it is not copied from these projects and has no model weights. Repository MIT terms
apply to the new code and original synthetic demos. Existing MPL-2.0 Mediabunny
obligations, package/font notices and matching source distribution remain intact.
No package/lockfile, third-party image or font dependency was added.

## Pipeline

1. Preserve the existing request snapshot, single-image source adapter, budgets,
   worker timeout/cancellation and stale-document protection. Original sources remain
   full-resolution project assets. Working output is still bounded to 256/512px.
2. Derive premultiplied linear-light RGBA analysis copies at **128px maximum long
   side**. Sample local edges and search image pyramids, with a bounded fine patch
   search. Track both directions; reject large patch errors and inconsistent round
   trips. Strict/Balanced change tolerances and coverage acceptance, not output FPS.
3. Independently segment near-uniform foreground color components. Match by color,
   area and distance in both directions, require reciprocal matches and at least
   88% transformed mask overlap in both directions. Infer rotation from shape moments
   only for elongated components. Limit rotation to 45 degrees and displacement to
   the selected search range. No scaling or generated texture is applied to regions.
4. Matched regions rotate/translate as pieces with intermediate angles. This avoids
   noisy pixel flow breaking up distinct flat-color limbs. Other supported areas
   use a spatial/color-weighted patch field; exact unchanged neighborhoods stay still.
   This is not a skeleton, semantic body-part detector or face detector.
5. Forward-splat both endpoints into the intermediate canvas. Blend only agreeing
   premultiplied colors; select one source where warped colors disagree. Fill uncovered
   background with the verified flat/transparent perimeter color. This reduces double
   exposure, but can cause hard transitions, aliasing or holes rather than inventing
   missing anatomy. No diffusion, face repair or outpainting is performed.
6. Check total foreground support, worst populated 8×8 cell coverage, track acceptance
   and errors. Reject insufficient support; do not fall back silently to dissolve.
   The dialog shows tracks/regions/coverage and requires visual review before Apply.

The region refinement was added after visual review exposed a failure of pure patch
flow: its lower error score still hid broken arm edges. The final synthetic fixture
uses constant-length rotating arms and independent midpoint ground truth. It is a
controlled feasibility check, not a demonstration of arbitrary anime pose recovery.

## Technical limits and next evidence

- Flow mode requires the **same flat or transparent perimeter color** in both sources.
  Complex backgrounds, camera changes, cropped bodies and differing backgrounds are
  outside its reliable scope. Aligned motion and labeled dissolve remain available.
- Brightness/color changes, textureless regions, repeated features, crossed limbs,
  symmetry, occlusion, foreshortening, pose redraws and changed faces can produce bad
  correspondences, rejection, doubled contours, tearing, missing pixels or sudden
  switches. Coverage is a pixel heuristic, not proof of identity or anatomy.
- Region matching is strongest for separated, distinct solid colors. Shared colors,
  outlines connecting body parts, texture/shading and compression noise can prevent
  useful segmentation. Shape moments cannot identify which end is a hand. A 180-degree
  ambiguity or wrong repeated-region association remains possible; large turns are
  rejected. Region thresholds may also reject useful images.
- No learned pose model or semantic face lock exists. Unchanged synthetic face pixels
  are regression-tested; faces changing shape/angle/expression are not guaranteed.
  Original character artwork is kept exactly, regardless of generated-frame quality.
- Analysis is capped at 128px even for 512px output. Thin lines and fine details can
  disappear or jitter. Integer patch motion, resampling, 8-bit sRGB Canvas, partial
  coverage and endpoint selection can reduce quality or temporal smoothness. Output
  upscaling on a large document cannot restore source detail. HDR/gamut/metadata
  preservation is not promised for generated copies.
- Timing remains quantized scene ticks; original holds can introduce pauses. Flow
  does not infer camera/depth or physically correct arcs outside verified regions.
  Pair-loop preview can visibly jump from B back to A. Use scene playback to review
  the complete result and other layers after applying; Undo retains the source.
- Source budgets remain 32 MP / 64 MiB per selected batch, 24 MP/source; 24 outputs
  maximum, generated data URLs up to 32 MiB, 20s/pair and 60s/run timeouts. Native image
  decoding and temporary buffers can still exhaust iPhone memory or trigger termination.
  Cancel terminates worker work but cannot revoke an already-started OS image decode.
- Cloud Chromium measurements do not establish physical iPhone speed, heat, memory,
  battery use, smoothness, touch behavior or Safari compatibility. Device testing on
  actual approved artwork is required. No Phase 3B physical PASS is claimed.

Before expanding the algorithm, collect local user-approved source/midpoint triples
for moderate pose changes, crossing/occlusion, moving faces, alpha and shaded anime
art. Compare both spatial and temporal defects, not only image error, and record
named device/iOS versions, cancellation latency, memory behavior and thermal limits.
