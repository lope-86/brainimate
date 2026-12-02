# Local Pro animation choices and licensing

The existing engine already supplies native Bone/Skin/Pose, weighted cubic vector
outlines, two-bone IK, layers, tweening, ZIP projects, exports and browser recovery.
Pro extends these paths; it does not replace them or require accounts/services.

## Implemented original algorithms

- Continuous vector sleeves/trousers span connected upper/lower limb bones, with
  explicit weights around the joint. Torso, coat tail and hair ribbon use existing
  smooth skinning. Source contours remain editable. Heads/facial details stay rigid
  in their original view. Linear blend skinning can pinch at extreme bends; this
  is not 3D volume preservation or surface reconstruction.
- Shape-preserving piecewise cubic Hermite curves use weighted harmonic tangents
  (the published Fritsch–Carlson/PCHIP mathematical family). This is an original
  implementation, with no copied code. It avoids keyed channel overshoot, handles
  uneven times/short rotation arcs, and rests at take endpoints/extrema. An optional
  native `monotone` tween marker enables this only on selected copied rig keys;
  existing linear/eased tweens keep their behavior. Smooth bridges bake editable
  native scene keys. Cubic curves do not infer foot constraints.
- Authored action intent curves, quintic foot swing paths, pelvis reach correction
  and analytic two-bone IK produce connected skeletons without stretching. Stance
  targets are fixed in world space during each contact. Every scene tick is audited.
  This is kinematic staging, not center-of-mass physics, force integration or a
  guarantee of believable weight. Opponent reaction and impact accents are authored.
- Fixed time substeps (at most 1/120s) integrate damped angular springs for two extra
  bones: hair follow-through and a coat tail. Output is ordinary editable pose keys.
  Preview seeking is deterministic because it does not run a new simulation. This
  is not full hair strands, fabric drape or collision-aware cloth.
- A regular UV image grid (default 12×16 cells, 221 vertices; maximum 425 vertices)
  uses native per-vertex bone weights and Canvas triangle mapping. Image asset bytes
  are never re-encoded. Display/video export resamples the source; original pixel
  quality does not mean a warped frame is pixel-identical. Folded/collapsed triangles
  are rejected before a Pro take is returned; extreme motion may therefore fail
  safely. Texture seams and stretch can still occur without a fold.

## Rigging feasibility

Prepared native vector parts with assigned semantic joint roles can receive weights
locally, including custom bone names. This generates a copy and preserves the source.
PNG/JPEG rigging is **guided**, not semantic automatic detection: users must position
16 anatomical landmarks, then review. The skeleton, mesh and weights are generated
from those coordinates. A clear separated full-body pose with transparent background
is the practical input. The workflow cannot invent hidden limbs, segment overlapping
clothing/hair, separate an opaque background, or reconstruct a new facial view.

A general automatic anime pose/segmentation system would need a separately verified
model, model-weight redistribution rights, browser operator coverage, download size,
memory measurements and representative physical-device/visual evaluation. None was
added. Optical-flow warping from Phase 3 remains available; it is not semantic rigging.

## Licenses and budgets

No new packages, model weights, remote fonts, downloaded artwork or APIs. New code,
original character refinements, moonlit courtyard and action study are covered by
the repository MIT license. Existing MIT/upstream copyright, OFL font notices and
Mediabunny MPL-2.0/source safeguards remain. Mathematical formulas themselves are
not a new software dependency. Re-run the existing distribution audit before release.

Pro generation: 1–10s (action 5–10), 1–60 FPS, maximum 600 scene ticks and 600 keys
per rig, 64 bones/500 artwork items/20000 anchors per prepared character. A 60s
deadline and yields every four ticks support cancellation. Preview uses one canvas
at most 512px, dropping display frames to retain elapsed-time playback speed.
Original source asset/decode limits remain 32MiB embedded data, 24MP/image, 32MP total
and 4MiB/font. Full-size background images can exhaust mobile memory near those
limits: physical iPhone/iPad memory/performance is not yet measured.
