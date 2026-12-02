# Phase 3C motion investigation and license record

Incremental original TypeScript additions to Phase 3B. No library, model weights,
network inference, copied implementation, dependency installation or lockfile change.
General rigid-transform, shape-moment, reciprocal matching and patch-flow mathematics
are implemented locally. Prior optical-flow research and primary license references
remain in PHASE_3B_MOTION_RESEARCH.md. New code and procedural artwork use repository
MIT terms. No third-party anime/character image is redistributed. The user's actual
anime pair is unavailable; it remains untested by these automated fixtures.
Existing upstream copyright, font OFL notices and matching MPL-2.0 Mediabunny source
remain required and are checked by the portable build packaging script.

## Controlled extension

Standard matching/coverage remains the Phase 3B default. Opt-in Wide arcs permits up
to 75 degrees only for reciprocal color components whose area/color/displacement
checks pass and transformed masks overlap at least 92% in both directions (standard:
45 degrees and 88%). An estimated finite rotation center gives a curved centroid
path instead of linearly moving its center. Tiny rotations use translation; distant
or unstable centers are discarded. This is image-space rigid geometry, not a skeleton,
limb detector, pose model or recovered anatomical joint.

Opt-in Sharp ownership chooses a deterministic color owner when different source
surfaces splat into the same output pixel instead of averaging their colors. It can
avoid muddy overlapping colors in a controlled crossing, but cannot infer which limb
belongs in front. Anti-aliasing coverage, shared colors, endpoint disagreement and
midpoint switching remain limitations. It does not reconstruct hidden texture.

Opt-in Unchanged detail lock checks the entire chosen top 25%/40% in premultiplied
working pixels for equality before generation. Only unchanged foreground in that
area is copied exactly to intermediates. A moving/changing face is rejected, not
repaired. The control is not a face detector; a limb crossing this fixed detail can
be occluded incorrectly. It requires explicit visual review.

## Evidence and scope

The controlled 70-degree arm fixture has an independently rendered midpoint. Tests
compare against dissolve and verify unchanged endpoint bytes. A crossing fixture
checks exact opaque red ownership, not inferred depth. A changed protected face and
disappearing part are explicit errors/rejections.

Original shaded anime-style chibi fixtures add connected outlines, jacket shading,
hair, iris highlights and simultaneous limb motion. Their independently rendered
walk midpoints are used for measured spatial error and exact fixed-face/background
checks. A passing correspondence score does not prove natural movement. Running
and action stress poses are expected to reject under Strict matching; that is a
safeguard result, not successful complex-pose interpolation. Arbitrary fights,
foreshortening, facial turns, occlusion/disocclusion, detailed changing backgrounds,
large camera movement and newly drawn anatomy remain unsupported.

Generated images remain ordinary 8-bit Canvas PNGs bounded to 256/512px; originals
are retained unchanged. Fine lines, shading, color profiles, HDR, metadata, temporary
decoder memory and iPhone thermal limits are not guaranteed. Browser/device testing
is reported separately in PHASE_3C_RESULTS.md and PHASE_3C_IPHONE_TEST.md.
