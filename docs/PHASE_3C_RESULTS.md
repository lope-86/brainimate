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

## 2. Save/reopen and abrupt-exit recovery

Recovery now checkpoints the first committed edit, then at bounded intervals during
continuous editing; a trailing timer cannot be postponed forever. Save/download and
generation explicitly checkpoint committed project data. Applying a result starts
another checkpoint immediately. A browser download retains its recovery copy even
when Save clears the dirty indicator. Delayed requests cannot overwrite newer
revisions; copies from different documents are ordered by request time rather than
asynchronous write completion. Existing native-save cleanup and cross-tab guards remain.

The interpolation dialog and File → Browser recovery expose pending/current/failed
checkpoint status, time, up to five copies, manual checkpoint and download actions.
Unapplied previews remain intentionally transient; the UI says so before generation.
A current browser copy is not permanent backup: eviction, private browsing, quota,
OS termination before IDB completion and pending writes can still lose edits.

Validation: **28 save/recovery unit tests PASS**, type check **0 errors / 0 warnings**.
The new real-browser regression uses the download fallback (native pickers removed),
real IndexedDB and abrupt Chromium renderer crashes. PASS: exact committed PNG/JPEG
source assets, hidden layers, timing/FPS restored; unapplied preview absent; applied
result restored; downloaded archive reopens directly as ZIP after document replacement;
original/generated bytes and holds compare equal; newer edits during Save remain dirty
and their newer checkpoint wins; manual recovery controls work. One failing harness
check imported a duplicate store without `.ts`; another treated asynchronous readiness
incorrectly. The harness now polls resolved state and verifies actual stored payloads.
These are desktop Chromium crash simulations, not proof of Safari OS-kill durability.

## 3. Motion-aware pose prototypes

Preserved Phase 3B defaults and added opt-in Wide arcs (75° limit, stricter 92%
reciprocal shape overlap, estimated rigid rotation center), Sharp ownership for
crossing colors and a fixed unchanged upper-detail lock. No hidden anatomy or face
repair is generated. See PHASE_3C_MOTION_RESEARCH.md for the algorithm and limitations.

**14 focused motion tests PASS**: independent 70° arm midpoint beats dissolve;
opaque crossing-color ownership; exact endpoints/fixed upper detail; changed protected
face rejection; missing-part rejection; all previous local-flow tests. Original shaded
anime-style walking fixtures include connected outlines, hair/iris detail and shading;
four independently rendered midpoints are measured and exact unchanged face/background
checks pass. Running/action stress poses explicitly reject under Strict matching.
Those rejections are safeguards, not successful reconstruction. No production anime
artwork or the user's actual pair was available; the original procedural studies are
limited evidence. On one shaded pair, flow MSE 287.50 versus dissolve 208.41 exposed
worse spatial accuracy despite less double exposure. Visual review remains required.
No third-party artwork, model weights or dependency was added; repository MIT applies.

## 4. Multi-keyframe scenes

Added continuous selected-sequence preview with shared junctions shown once, plus
single-pair review. Timing mirrors Apply's Keep/Extend holds. Explicit Phone scene
budget supports 3–5 sources, up to 32 outputs at Fast 256px; ordinary 24-output and
512px limits remain. Selected sources still share 32 MP / 64 MiB compressed decode
budgets (24 MP/source); output data URLs share 32 MiB. Decoded source cache keeps
only the next endpoint after each pair. Workers remain serial with 20s/pair and
60s/run deadlines. Native decoder allocation and GC remain browser controlled;
physical iPhone memory/termination and thermal tests are pending.

Actual Chromium worker/UI PASS: five sources, 32 generated frames, 37 continuous
artwork steps, two scene ticks each at 24 FPS, total **74 ticks / 3.083 seconds**.
Cancellation during pair two leaves the entire document/assets unchanged. Full
preview, speed control, review guard, Apply/Undo/Redo, exact original assets and
ZIP save/reopen all pass. Decoded exported MP4 duration 3.083333s, WebM 3.084s,
128×128 with measurable motion. Generation took **4950ms on cloud Chromium**;
this is not an iPhone benchmark. All 37 fixed facial crops and perimeter pixels
compare exactly. Maximum adjacent-frame MSE was 189.45; it is a measurement, not
a perceptual smoothness certificate. The first independent midpoint's flow MSE
209.06 vs dissolve 262.73 varies by pair; the separate unit fixture also exposes
worse flow accuracy on another pair (above). Montage `phase-3c-quality.png` shows
visible noisy limb contours and shading errors. Automated correspondence success
does not establish acceptable anime quality. User review remains mandatory.

## 5. Retained settings and mobile workflow

Session-only preferences retain controls across dialog close, same-project ZIP
reopening and same-tab reload. Records contain settings and a source geometry/asset
fingerprint, never artwork or generated previews; they are bounded to 12 source
contexts. Changed artwork/geometry starts with Strict matching, standard motion and
padding/detail lock off. Blocked session storage uses an in-memory fallback.
New sources use Keep when the first gap has room, otherwise Extend; retained choices
are explicit. Timing/budget problems are shown before generation. Use Extend result
clears the timing error and changes only settings; only Apply commits result timing.

**4 preference unit tests PASS**, type check **0 errors / 0 warnings**. Actual
Chromium UI PASS: controls retained across close/reopen, same ZIP and same-tab reload;
new source context resets safety defaults; timing warning and Extend action do not
mutate the document; advanced controls remain reachable at 44px height with fixed
footer actions at 320×568, 390×844, 844×390, 768×1024 and 1440×900. Existing preview
speed controls remain available and leave saved/export timing unchanged.

## Final validation

Final complete automated run: **539 tests / 77 files PASS** (baseline 516 / 73),
**0 type errors / 0 warnings**, production static build PASS on Node 24.22.3 /
pnpm 10.34.4. No dependency or lockfile changes. `git diff --check` passes.

All 13 browser suites PASS sequentially against a fresh dev server / compiled static
production server, with no application/check/build writes during browser tests:

- mobile-files-regression: mobile Onion Skin, Files fallback, exact PNG/JPEG/ZIP round
  trips, invalid ZIP retention and accurate download messages;
- mobile-regression: safe stage gestures and resumed drawing, timeline scrolling/edit
  cancellation, 20 real IDB cleanup races and cross-tab preservation;
- image-sequence-regression: import/order/timing, history, alpha and existing exports;
- interpolation-regression: original rigid/dissolve diagnostics, staged review,
  cancellation, stale document protection, 512px and corrupt-source errors;
- advanced-motion-regression: original Phase 3B flow/quality guards, touch scrolling,
  speed, six viewports, exact source/history/ZIP preservation and 512px output;
- border-regression, recovery-regression, scene-regression and settings-regression:
  new border, crash/save, continuous scene and preference cases described above;
- production-sequence-smoke, production-interpolation-smoke,
  production-advanced-smoke and production-scene-smoke: compiled app/worker paths,
  mobile controls, original assets, saved timing and actual video decode/playback.
  The new compiled five-source scene produces all 32 intermediates / 37 artwork
  steps / 74 ticks, with retained controls, fixed detail and exact original ZIP assets.

The final repeated scene generation took 4900ms on cloud Chromium. MP4/WebM duration,
128px dimensions, decoded motion and fixed face/border checks matched the earlier run.
All scripts are development-only; Playwright/Chromium came from the existing machine,
not a new runtime dependency. Logs remain in `/tmp/brainimate-3c-final-*.log`.

The portable build script adds `pnpm package:anime-motion`, preserves prior archive
names, includes Phase 3C records and verifies shipped package notices, 19 fonts and
matching Mediabunny source. Packaging/publication verification is recorded below.
No Phase 3C physical iPhone test is marked PASS. The user's actual anime sources,
Safari Files/Downloads, OS-kill durability, memory/heat/performance and visual
acceptance still need the checklist in PHASE_3C_IPHONE_TEST.md.


## Publication and retained evidence

Login-free HTTPS **Phase 3C version 1**:
https://brainimate-phase-3c.gwolajuh863.chatgpt.site/editor

Published with the approved public audience using Sites. Anyone with this URL can
access the application; user artwork stays browser-local unless separately shared.
The live editor generated 32 intermediates, showed 37 continuous steps / 3.083 sec,
current committed-project checkpoint status, and working 0.5× play/pause controls.
Its displayed 26.96s generation time is another cloud Chrome observation, not an
actual iPhone benchmark. The staged preview was left unapplied for review.

**132 anonymous HTTPS requests PASS**: canonical application/legal routes, all
runtime JS/CSS/module worker, fonts, package/font/source notices and old/new demos
return 200, without cookies/credentials or redirects, with exact verified build
bytes. The custom 404 artifact is excluded from successful-route checks; all 133
static files were independently verified in the portable archive. Initial verification
used literal .html paths (which the host canonicalizes) and a different default
request User-Agent for the old-preview comparison; those harness requests failed.
Canonical paths and the same explicit non-authenticated test header completed the
checks. Hosting may apply ordinary traffic filtering independently of app login.

Publication is pinned to app/retest commit `b8d072c469016a4e322443f773821840d46c356c`,
Site source `b09dfe2553500574246b63eea9286647e9b6f766`, saved version
`appgprj_6b0fadb69f6481918a8a3ead1a76ee21~appgver_8e7c847e051081918f83a957ec94388c`,
deployment `appgdep_6b0faec57f20819186b87758132b0693`. Full byte-check receipt:
PHASE_3C_PREVIEW_VERIFICATION.json. Baseline/final command output and 13 browser
suite logs are retained in test-results/phase-3c/. Later commits contain delivery
records only; app/build files are unchanged.

The previous Phase 3B URL remains
https://brainimate-phase-3.gwolajuh863.chatgpt.site/editor ; its editor HTML still
matches the prior verified Site checkout. Prior Phase 1/2/3B branches and GitHub
main keep their original heads. Draft review: https://github.com/lope-86/brainimate/pull/4
(base Phase 3B). No merge was performed.

Different preview origins have separate local storage. **Download a project from
the old preview and open it in the new one**; the new origin cannot recover old
origin artwork or recovery copies. Keep the old link and exported files.

License packaging PASS: 17 shipped packages covered, all 19 fonts and complete
matching Mediabunny source verified. Initial portable archive SHA256:
`f2f508bf1f6e45706c0c988ff5614e1c99fd5af7ba02e9b0025d1013e6fc77dd` (before delivery-record
refresh). A refreshed archive/sidecar includes the completed records; its sidecar
is authoritative. Prior Phase 3B archive SHA256 remains
`406df22bd82788218409dcd1c1d142afdc31df613d161104740dfdb4477abe18`.
