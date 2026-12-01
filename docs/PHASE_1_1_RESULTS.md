# Phase 1.1 results

Implementation and automated verification are complete on the existing
`phase-1-mobile` branch, continuing draft PR #1 from `c3dcbae`. Physical iPhone
Safari/iPad acceptance remains **NOT TESTED**. No merge or deployment was performed.
The prior implementation, upstream project format, animation engine, documentation,
license/copyright notices and test records are retained.

Update, 2026-12-01: five unnamed core iPhone checks are now user-reported as passed.
This dated report preserves the original verification results; the scope and missing
device/version details are recorded in [the Phase 2A test record](PHASE_2A_IPHONE_TEST.md).
No individual untested feature is promoted to PASS.

## Implemented

**Save/recovery safety.** Recovery now uses atomic IndexedDB read/modify/write
transactions on a versioned record. Each tab/document has its own session identity
and monotonic editor revisions. A save retires only the saved revisions; it does
not use a later wall-clock timestamp or delete newer snapshots. Delayed requests
cannot resurrect a saved snapshot or replace a newer revision. Legacy recovery is
read newest-first and migrated without removing newer v2 work. Restored revisions
are retired when saved. Overlapping Save/Save As calls are rejected while one is
pending, rather than queuing stale snapshots or additional native pickers. New edits
remain dirty; document switches do not inherit an old save's name/handle. Cancellation
and failure unlock future saves. Storage write failures show a recovery warning.
Session IDs use the existing getRandomValues-based ID helper, avoiding a new
randomUUID requirement on older Safari.

**Stage navigation.** Two fingers cancel the active uncommitted stroke and switch
to midpoint-anchored pan/pinch, with clamped zoom. A remaining finger stays in
navigation mode until all fingers lift. Added/removed fingers rebase the gesture;
rotation, lost capture and blur cancel active edits. Touch tools that can commit
on down defer their actions to release. Pen-tablet/mouse input retains its existing
path. The vector/tween/rig/symbol/text/rendering engine was not replaced.

**Timeline touch.** Coarse-pointer layer/grid rows and ruler are 44px with shared
geometry, including iPad-size screens. Pan is the safe touch default: taps select
or scrub, drags scroll without moving keyframes. The Pan/Edit switch makes frame
moves and layer reordering explicit. It activates from touch pointer input so
synthesized-click suppression after scrolling does not lose the switch. Cancelled
frame drags no longer commit keyframe movement. Desktop mouse editing remains direct.

**Release notices.** The static site now includes full MIT/Apache/MPL and font
license notices, six complete OFL/copyright/Reserved Font Name files, a same-origin
license index linked from About, and a complete matching Mediabunny 1.61.3 source
archive. The build checks actual shipped client module package versions against the
notice manifest. Packaging verifies all 19 fonts against Fontsource bytes, all six
full notices, and every Mediabunny source file against the installed locked package.
See [the updated audit](PHASE_1_LICENSE_AUDIT.md) for scope and provenance.

**Physical-test preparation.** `pnpm build && pnpm package:iphone` creates a portable
static test ZIP with per-file SHA-256 checksums, full license/source artifacts, a
640×360 / 12fps / 60-frame bounce fixture derived from the upstream example, and the
[physical Safari checklist](IPHONE_SAFARI_TEST.md). These commands do not deploy.
The generated ZIP is kept in ignored `artifacts/`; source, fixture, notices, packaging
scripts and results are committed so the exact package can be regenerated.

## Automated verification (2026-11-29)

Environment: Debian Linux, Node **24.22.3**, pnpm **10.34.4**. Dependencies and lockfile
are unchanged. No new application or test dependency was installed. Build/packaging
scripts use Node and the existing fflate dependency. Optional browser checks use the
already installed Playwright **1.62.1** and Chromium **156.0.8078.79**.

| Check | Result |
| --- | --- |
| Before edits: `pnpm test` | PASS, 441 tests / 62 files |
| Before edits: `pnpm check` | PASS, 0 errors / 0 warnings |
| Before edits: `pnpm build` | PASS |
| Final: `pnpm test` | PASS, **453 tests / 64 files** |
| Final: `pnpm check` | PASS, **0 errors / 0 warnings** |
| Final: `pnpm build` | PASS, static adapter completed |
| Build license coverage | PASS, **17 shipped client packages** covered by 26 packaged notices |
| `pnpm package:iphone` | PASS, full source, 19 fonts and six OFL notices verified |
| Browser stage navigation | PASS, two-finger pan/pinch, cancelled pencil, no artwork from Pen/Bone/Bucket navigation, fresh drawing after all fingers lift |
| Browser timeline | PASS, 44px rows, scrolling without document mutation, Pan/Edit activation, cancelled keyframe drag |
| Real IndexedDB interleavings | PASS, 20 cleanup/snapshot races preserve latest payload; cross-tab cleanup preserves another session |
| Browser existing editor flows | PASS, drawing/cancel, undo/redo, selection controls, text, layers, frame/keyframe controls, onion and playback |
| Browser file/recovery flows | PASS, reload/restore and project download/open round-trip with native File System Access disabled |
| Browser codec checks | PASS, scale re-probe at 1280×720 then 640×360; unavailable VideoEncoder disables MP4 and retains GIF |
| Five-second fixture MP4 | PASS, UI download and HTML video playback; ffprobe confirms H.264, 640×360, **5.000000s**, 40,548 bytes |
| Viewports | PASS, no page overflow at 320×568, 390×844, 844×390, 768×1024, 1440×900 |
| Production static editor | PASS without randomUUID; license/source/fixture endpoints return 200; no page errors |
| External requests in editor regression | PASS, none |
| Physical iPhone Safari / iPad | **NOT TESTED** |

The 12 added unit regressions cover cleanup overlapping newer same-millisecond edits,
delayed snapshot/save order, document sessions, restored and legacy recovery, write
failure warnings, overlapping saves, picker cancellation/failure, and anchored/clamped
gesture geometry. All prior 441 tests still pass, including existing engine tests.

A repeatable browser regression is included:

```sh
# with the development server running and an existing developer Playwright install:
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/mobile-regression.mjs
# BASE_URL defaults to http://127.0.0.1:3000; CHROMIUM_EXECUTABLE is optional.
```

This script uses development module imports to inspect document/storage state. It is
not an app runtime dependency and is not a physical Safari test. Additional temporary
browser scripts exercised file/export/viewport/production flows. Interim failures
included a test clock set before ZIP's supported date range, a virtual Rollup module
path in the license check, tests running during dev-server reload, and the Pan/Edit
synthesized-click issue. They were corrected before the final passing runs. No missing
application dependency was added to work around them.

## Remaining limitations

- Physical Safari, native Files/Photos playback, iOS keyboard/safe areas, rotation with
  actual browser chrome, private browsing and offline/eviction behavior still require
  the device checklist. Chromium emulation does not establish those results.
- Recovery remains bounded to five snapshots per origin, not an external backup. iOS
  process termination, quota, eviction and clearing site data can prevent recovery.
  Old app releases do not read v2 records; keep downloaded projects before downgrading.
  No asynchronous background/unload write can be guaranteed after abrupt termination.
- Save overlap protection is per tab. Independent tabs/apps can still race writes to
  the same external file. Recovery cleanup is session-scoped across tabs; it does not
  provide an external-file collaboration lock.
- Deferred touch tools have limited live drag preview. Navigation can end an active
  pen/bone chain through existing cleanup while retaining committed anchors/bones.
  Actual device usability for those workflows, long-press actions, layer rename and
  reorder, and multi-finger edge cases still needs acceptance testing.
- Small frame columns need timeline zoom or exact-frame fields. Not every secondary
  panel control has a 44px target. Edit mode intentionally permits moving frames.
- MP4/WebM availability and mobile memory limits vary by browser/device/dimensions.
  A probe is not a promise of successful encoding under memory pressure. WebM/GIF/
  sequence full browser playback/download and two-file sprite downloads were not
  revalidated as complete Safari flows. ZIP remains the sprite default.
- New license/source files accompany the static artifact but are not all precached
  for offline viewing before first access. Existing upstream asset authorship was
  not independently re-established; no outside artwork or new fonts were introduced.
- Audio/video import and additional advanced animation features remain future work.
  No AI integration, paid API, required account, cloud storage, paid encoder fallback,
  or billable runtime/build service was introduced.

Keep PR #1 draft for review and physical-device acceptance. Do not merge or deploy as
part of this task. The earlier Phase 1 records remain as historical evidence, with
Phase 1.1 superseding their autosave, pinch, timeline-row and notice-packaging gaps.
