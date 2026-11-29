# Animation production roadmap

User-approved follow-up features. Implement only after Phase 1 mobile baseline is stable. This planning branch must not replace active development; carry these requirements into the latest tested development branch later.

## 1. Image sequence importer and automatic timing
- Batch import PNG/JPEG from iOS Files or Photos; preserve alpha, natural filename ordering, manual reorder and undo.
- Automatically place images on a timeline with selectable artwork frame rate (suggested default 12 fps) and adjustable per-frame holds. Support separate output frame rate (suggested 24 fps), preview, save/reload and export.
- Test numbered images on iPhone, ordering, timing, transparent layers, memory use, project persistence and export.

## 2. Optional automatic in-between animation
- Generate intermediate poses for compatible rigged or vector artwork using keyframe interpolation, easing and existing transform/bone data where supported.
- Investigate optional local image interpolation for imported raster keyframes; benchmark on iPhone/iPad and review licenses before adding dependencies. Do not promise faithful new poses, occlusion handling or smooth fights from arbitrary stills. If local interpolation is not practical, use manual additional artwork or rigging as a fallback.
- Allow selecting start/end keyframes, desired timing, preview, undo, and replacement of individual generated frames. Keep originals intact; no forced interpolation.
- Test a short character movement and an action shot for flicker, warping, consistency, memory, timing and export. Document pass/fail and limitations.

## Constraints
No paid APIs, subscriptions, required AI services or new paid dependencies. Preserve current tools and licenses; verify third-party licenses. Do not interrupt Phase 1 or merge untested features.
