# Phase 3C — advanced anime motion and scene workflow

Branch `phase-3c-advanced-anime` starts at task-brief commit
`43c4f56a43445c218541be98ae521c2c23283d1b`, derived from completed Phase 3B
`3aad1f43c2a48c1fac267edd8262769ad7bd2cdb`. Requirements are in PHASE_3C_TASK.md.
The animation engine and main branch are preserved. Work follows the brief's order.

## User-reported physical iPhone feedback

The task brief records tests from Dec 1, 2026 Eastern. Exact device/iOS/Safari,
source artwork and build were not supplied. These are user reports, not tests by
the development agent, and do not establish Phase 3C passes:

| Report | Scope |
| --- | --- |
| Red/green limb demo | USER-REPORTED PASS: visually smooth |
| Ordinary anime imports, including new white-border PNGs | USER-REPORTED FAIL: flat/transparent border rejection |
| Prepared square-canvas anime pair, Local pose flow / 3 in-betweens / Extend | USER-REPORTED PASS for that pair's preview only |
| Apply and main timeline playback | USER-REPORTED PASS: smooth |
| Save and MP4 export | User says the video plays and matches preview. Project reopening and exact original asset integrity were NOT VERIFIED |
| Exit before Apply | User says reopening did not recover the session. Whether a committed source checkpoint existed was not established; staged previews were intentionally transient |
| Reopened dialogs/projects | User reports reset settings and repeated timing/alignment warnings; mobile settings eventually reachable |

## 1. Border/layout handling

Baseline before application edits: **516 tests / 73 files PASS**, type check
**0 errors / 0 warnings**, production static build PASS. Node 24.22.3, Corepack
pnpm 10.34.4; no dependency installation or lockfile change was needed.

Reproduced an opaque square image fitted to a non-square scene: the sampled scene
perimeter mixes opaque image edges with transparent bars, so an apparently white
source border does not satisfy the prior flow guard. Smaller images that do not
reach the scene perimeter can behave differently. This reproduces a layout cause,
not the user's unavailable artwork.

Added explicit **Extend verified source border · Opt-in** handling. It reads every
native pixel in four one-pixel source-edge strips (up to 8192px per side), accepts
only a uniform premultiplied color/alpha edge with up to 3 byte levels of variation,
then extends that color only outside the affine image rectangle. A coverage mask
avoids rotated-edge alpha gaps and keeps holes inside the source transparent.
The sampled scene perimeter must still match within four levels before its noise
is canonicalized. Detailed borders and clipped foreground remain explicit errors.
No background is guessed or silently replaced by a dissolve.

Only generated working copies change. Original asset bytes, source transforms,
opacity, keyframes, layers and project data are not modified. Padding can extend an
opaque background over other layers; review the full scene before accepting it.
Opt-in analysis uses the bounded union of non-background content, avoiding wasted
128px analysis resolution on empty bars. The default Phase 3B path is unchanged.

Chromium regression PASS: default rejection and opt-in success on the isolated
square/wide layout; transparent art, an interior transparent hole, affine transform,
detailed single-pixel edge rejection and clipped-art rejection. Entire documents and
source assets compare equal before/after generation. The border-layout fixture uses
identical artwork to isolate geometry from correspondence quality; moving-art quality
is tested separately. New normalization has NOT been physically tested on iPhone.

## Remaining implementation

Steps 2–5 and final validation are in progress. No new physical iPhone PASS is claimed.
