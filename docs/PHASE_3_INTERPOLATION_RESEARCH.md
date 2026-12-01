# Phase 3 — local interpolation investigation

2026-12-01. This is an experimental image-sequence adapter. The existing vector,
tween, rig, symbol, image rendering, project v1 and export engines remain in place.
The Phase 2A investigation is retained in LOCAL_INTERPOLATION_RESEARCH.md.

## Chosen prototype

An original TypeScript implementation estimates one translation for an entire pair
of rasterized source images. A symmetric multiscale search compares edge samples;
whole-pair and local-cell disagreement guards reject uncertain matches. It does
not estimate independent limb, head, face or camera motion. Accepted pairs are
aligned at intermediate times and blended in linear light with premultiplied alpha.
This avoids the dark fringes and gamma errors of a naive straight-alpha dissolve.
The comparison mode deliberately blends without motion alignment and warns about
double contours, mouths and eyes.

Generation runs in a bounded module worker, one pair at a time. Source decoding
and PNG encoding use browser Canvas APIs. Each request has its own source-image
decode cache; it does not reuse the editor renderer's global cache or ignore decode
failures. No remote inference, model download, network artwork transfer, new npm
package, WASM runtime or paid service is involved.

| Alternative | Decision / evidence still needed |
| --- | --- |
| Existing transform/tween engine | Preserved. Prefer it for known translations, rotation and scaling of one artwork asset. |
| Whole-image translation plus aligned blend | Implemented conservatively. Predictable for rigid motion; unsuitable for new poses or occlusion. |
| Plain dissolve | Implemented as a labeled comparison. Synthetic expression test demonstrates duplicate-mouth ghosting. |
| Block/sparse optical flow plus mesh warping | Deferred. Local deformation can bend eyes/mouths or separate outlines; requires correspondence, occlusion, hole and quality evidence on actual artwork and phones. |
| OpenCV.js dense flow | Not added. Earlier official-reference investigation identifies Apache-2.0 for OpenCV 4.5+; any exact build still needs transitive/component/license/size/memory/Safari review. |
| Neural frame interpolation | Not implemented. No unverified model weights, dependency or API. Local Safari performance, identity preservation and weight redistribution rights are unestablished. |

## Quality investigation

The reproducible fixture script creates original synthetic PNG artwork; it contains
no third-party photos, characters or models. Unit tests cover positive/negative and
vertical translation, alpha, gamma, source immutability, search-range failure,
opposing local motion, stretched faces and changed expressions.

The browser regression uses actual workers and independently drawn midpoint truth.
For the 128px rigid face fixture (24px translation), aligned midpoint RGBA MSE is
**0**, versus **405.775** for the unaligned dissolve. This exact synthetic match
does not predict arbitrary artwork quality. The expression-change pair is rejected
in motion mode: mean sampled error 0.12790, mismatch 0.10185 and worst local-cell
mismatch 0.75. Dissolve visibly duplicates the mouth, as shown in
[the captured quality comparison](phase-3-quality.png).

No semantic face detector or identity check exists. Pixel thresholds can accept an
incorrect repeated-pattern match or reject usable art. Integer working-pixel motion,
thin details, crops, complex backgrounds and changed poses can jitter, ghost or fail.
Nonzero motion needs a consistent flat or transparent perimeter; uncertain borders
are rejected rather than invented. There is no outpainting, optical-flow guarantee,
pose reconstruction, anatomy correction or character-consistency guarantee.

## Resource and timing controls

- Fast detail is at most 256px long side; Clear is at most 512px. No upscaling during
  generation. Output PNGs are scaled back to the document canvas when placed; sources
  retain exact original bytes and native geometry.
- 1–8 adjacent pairs, 1–8 generated frames per pair, at most 24 outputs per run.
  The source sequence must contain only visible, single PNG/JPEG image keys with
  normal blending, no rig bindings, extra drawings, outlines or tweens.
- Selected compressed sources: 64 MiB total; decoded source dimensions: 32 MP total,
  24 MP/image. Generated PNG data URLs: 32 MiB total. A JPEG header beyond 256 KiB
  is rejected with re-export guidance. Native image decoding can still consume
  substantial memory, and browser/iOS termination cannot be prevented.
- Search range is 12%, 25% or 40% of the working image's short side. Pair worker
  timeout is 20 seconds; complete preview timeout is 60 seconds. Cancel/close aborts
  pending decode/encode waits and terminates the worker; late work is ignored.
- Keep duration inserts within existing held ticks, using quantized intermediate
  times; each selected gap needs at least count+1 ticks. Extend retains each original
  hold and adds count ticks per selected pair in the result only. It can visibly
  pause on source holds. Other layers and global FPS are not retimed.
- Preview can use scene FPS/result holds or slow inspection at 8 steps/sec. A selected
  pair loops; it is not a full-scene/composite performance preview. Full scene playback
  is available after applying and is undoable.

Canvas output uses 8-bit sRGB working pixels. Generated copies can lose fine details,
wide-gamut/HDR information and metadata; alpha is retained within those Canvas limits.
These controls bound work but do not establish smoothness, memory safety or speed on
physical iPhone Safari. Device tests and visually diverse real artwork remain required.

## Licensing and next decision

No dependency or lockfile changed. The algorithm and synthetic demos are original
project code/assets covered by the repository license. Existing LICENSE and notices
are retained. The release packaging audit checks actual bundled packages, all fonts
against installed sources, six OFLs, and matching Mediabunny MPL-2.0 source. No new
copyleft package, external font, pretrained weight or third-party artwork was added.

Before expanding beyond rigid motion, collect user-approved local test pairs with
held-out midpoint drawings. Score temporal jitter, occlusion, double contours, face
landmarks and character proportions, alongside wall time, cancellation and memory on
named iPhones/iOS versions. A neural or dense-flow implementation is a separate
decision requiring verified licenses and measurements, not a hidden dependency.
