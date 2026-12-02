# Phase 3B — advanced motion prototype and mobile review

Incremental continuation of `phase-3-local-interpolation` from Phase 3 commit
`b573d04eda9c6c9fbfce67c8b89faa2f0ded5821`. No engine replacement, main merge or
restart of development. The existing project format, original assets, Phase 1/2
features, aligned motion, dissolve comparison and previous documentation are retained.

## Physical feedback recorded

On 2026-12-02 the user reported physical iPhone results:

| Named check | User-reported result |
| --- | --- |
| Basic motion interpolation | PASS |
| Imported anime images | PASS |
| Complex character pose interpolation | FAIL — alignment rejected |
| Dissolve interpolation visual quality | FAIL — noticeable ghosting |

The exact device, iOS/Safari version, build and artwork were not supplied. These
are the user's observations, not tests performed by the agent. No unnamed feature
or new Phase 3B feature is marked physically passed.

## Changes

- **Local pose flow · Experimental** adds bidirectional local patch matching with
  confidence checks. Mutually matched, shape-verified solid-color regions rotate as
  pieces to reduce limb fragmentation. Other supported areas use local displacement.
  It targets small pose changes with the same flat/transparent border; it is not a
  universal character-pose generator. Strict/Balanced matching and existing detail,
  range/count/timing controls are available. Existing aligned motion remains default.
- Warped colors blend only where they agree. Disagreement selects one source rather
  than automatically double-exposing limbs/facial features. This reduces ghosting in
  the controlled demo but can switch abruptly or leave defects. Unsupported motion is
  rejected rather than silently changed to dissolve. Review remains mandatory.
- Originals, keyframes, full-resolution source bytes, layers, holds/FPS and other
  scene features remain untouched. Applying still creates a new result layer, hides
  the source and supports one-step Undo/Redo. Existing save/export paths are used.
- Playback speed **0.25×, 0.5×, 0.75×, 1×, 1.5×, 2×** is available in local preview,
  the image-sequence dialog and timeline. It is session-only preview state. It never
  retimes a project or changes export FPS/duration. Speed changes reset accumulated
  playback time to avoid a catch-up jump.
- Long dialogs keep a bounded scrollable body, stable header/footer, safe-area/dynamic
  viewport limits and 44px Close target. Interpolation Generate/Cancel stays in the
  footer. Finger drags on numeric fields scroll instead of scrubbing values; tap to
  type and keyboard/mouse behavior remain. Numeric editing uses 16px on touch devices;
  interpolation selects are larger. Notifications sit below modal panels so they do
  not intercept the footer buttons. Save/download guidance is retained.
- No dependency or lockfile changes. Original CPU TypeScript, browser Canvas and the
  existing module worker are used; no learned model, paid API, account or artwork upload.
  [Investigation, licenses and all technical limits](PHASE_3B_MOTION_RESEARCH.md).

## Verification

Linux, Node 24.22.3 and Corepack pnpm 10.34.4; existing developer Chromium/Playwright.
Baseline before edits: **508 tests / 72 files PASS**, type check **0 errors / 0
warnings**, production static build PASS. Targeted new/affected tests: **20 PASS**.
Final results:

| Check | Result |
| --- | --- |
| Full automated suite | PASS: **516 tests / 73 files**, including all 508 prior tests |
| Type check | PASS: **0 errors / 0 warnings** |
| Production build | PASS: static adapter and compiled module worker |
| New advanced worker/UI regression | PASS: rigid alignment rejects the pose demo; local flow generates 3 reviewed frames; quality/settings guard, atomic Apply/Undo/Redo, exact original/generated image and full project ZIP round trip |
| Synthetic midpoint quality | Local flow RGBA MSE **68.131**, dissolve **713.293**, about 90% lower within this fixture; **0 changed channels** in the tested unchanged-face crop. Visual review confirms continuous arms; aliasing/edge error remains |
| Working-resolution control | PASS: 512px output with analysis capped at 128px; observed cloud Chromium wall time **1374ms**, not an iPhone benchmark |
| Mobile scrolling/access | PASS: six viewport sizes, footer/Close targets visible at 44px, real touch drag from a numeric field scrolls without changing its value |
| Playback speed | PASS: local/sequence/timeline controls, no document/FPS/timing changes; actual exported duration stays at project rate |
| Cancellation/stale work | PASS: delayed advanced worker cancelled with no late edits; changing match settings blocks old Apply; existing edit/session/decode-error protections pass |
| Prior interpolation regression | PASS: rigid motion quality, expression rejection, explicit dissolve ghosting, six viewports, history, 512px generation, cancellation, stale edits and decode errors |
| Prior mobile/recovery regression | PASS: two-finger stage safety, timeline touch scroll/edit/cancel, 20 real IndexedDB races and cross-tab recovery protection |
| Prior Phase 2B files/controls | PASS: Onion Skin across six viewports, .brainimate/.ZIP/.brainimate.zip picker round trips, invalid ZIP safety and save/export feedback |
| Prior sequence/video regression | PASS on identical rerun: PNG/JPEG ordering/alpha/holds/history/round trip, five viewports; MP4/WebM 64×64 / 0.25s and GIF |
| Fresh compiled advanced production smoke | PASS: local flow worker, preview speed/review/history, retained originals/layers/FPS/timing, ZIP reopen; generated-frame **MP4 0.333333s / WebM 0.334s, both 96×96**, decoded frames show motion; no page errors/external requests |
| Earlier compiled production smokes | PASS: basic interpolation and sequence/Phase 2B controls, actual save/ZIP round trips, existing export options and license/source/demo endpoints |
| Physical Phase 3B iPhone acceptance | **NOT TESTED** |

One concurrent run of the older video regression sampled an all-clear decoded video
frame and failed its alpha assertion. The identical rerun passed with expected opaque
first/last frame pixels; the separate compiled-production generated-frame MP4/WebM
decode tests also passed. The transient capture failure was not reproduced and its
cause is unconfirmed. It is retained in the validation logs rather than omitted.

The original synthetic pose fixture contains constant-length rotating arms and an
unchanged face; its midpoint truth is drawn independently. The comparison checks
image error and exact unchanged face pixels, plus visual inspection. This does not
validate real anime anatomy, occlusion, changed faces or temporal naturalness.

Licensing/package audit: 17 shipped packages covered by 26 notices, all 19 bundled
fonts and six OFLs checked against installed files, matching Mediabunny source and
LICENSE verified. No dependency/lockfile changes. The archive is checked by its
SHA256 and each static file is read back against the tested production build.

![Synthetic joined-arm comparison](phase-3b-quality.png)

## Reproduction and acceptance

```sh
pnpm test
pnpm check
pnpm build
pnpm package:advanced-motion
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/advanced-motion-regression.mjs
BASE_URL=http://127.0.0.1:3005 PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/production-advanced-smoke.mjs
```

Portable package: `artifacts/brainimate-phase-3b-iphone-test.zip`. Earlier package
names/artifacts remain. Logs/screenshots go to ignored `artifacts/phase-3b-validation/`.
The existing approved anonymous Phase 3 preview target is
https://brainimate-phase-3.gwolajuh863.chatgpt.site/editor; deployment/anonymous-access
verification is recorded separately. Stable Phase 2B/Phase 1.1 sites remain separate.

**Phase 3B physical iPhone acceptance is NOT TESTED.** Use
[the retest checklist](PHASE_3B_IPHONE_TEST.md). Principal remaining limits: small
movements and flat/transparent borders only; patch/region ambiguity; no semantic
face or skeleton lock; possible tears, overlaps, aliasing, missing pixels and midpoint
switches; 128px analysis and 256/512px generated detail; no reconstruction of occluded
parts; browser memory/codec/storage/download limits and unmeasured iPhone performance.
The research record explains these limits in detail.
