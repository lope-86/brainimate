# Phase 1: mobile foundation

Historical first-slice record. Phase 1.1 follow-up: [results](PHASE_1_1_RESULTS.md) and
[physical Safari checklist](IPHONE_SAFARI_TEST.md). Limits below are dated to this slice;
Phase 1.1 supersedes the autosave race, gesture, timeline and license-packaging gaps.

This is the first development slice, not a declaration that iPhone Safari acceptance is complete.
Work is on `phase-1-mobile`, based on `73937e0`. `main` is unchanged. No merge, deployment,
required account, paid service, AI integration, or application dependency was added.

## Baseline, before application edits

Recorded on 2026-11-29 in the Linux cloud workspace:

| Check | Result |
| --- | --- |
| Node | v24.22.3 (project requires Node 20+) |
| Package manager used | pnpm 10.34.4, matching CI's major version |
| Frozen-lockfile install | PASS; package.json and pnpm-lock.yaml unchanged |
| `pnpm test` | PASS: 439 tests, 62 files |
| `pnpm check` | PASS: 0 errors, 0 warnings |
| `pnpm build` | PASS: static site written to `build/` |

The environment defaulted to pnpm 11.25.0. Its first install failed with
`ENOENT: no such file or directory, mkdir '/home/agent/.local/share/pnpm'`.
Using workspace-owned pnpm storage downloaded dependencies, but pnpm 11 then stopped with
`ERR_PNPM_IGNORED_BUILDS` for `esbuild@0.25.12`. Its generated workspace policy file was removed.
The successful install used pnpm 10.34.4 via Corepack, workspace-owned caches/store, and
`pnpm install --frozen-lockfile --store-dir /workspace/.pnpm-store-10 --force` to replace
the pnpm 11 node_modules layout. pnpm 10 warned about the skipped esbuild postinstall;
the installed platform binary worked and every baseline check passed. No build scripts
were broadly approved. Corepack also initially failed with `ECONNREFUSED` when it did
not use the environment proxy; `NODE_USE_ENV_PROXY=1` resolved that download.

The first test run warned that `.svelte-kit/tsconfig.json` had not yet been generated;
`pnpm check` generated it. This did not cause a test failure. No application code was
changed to resolve these environment issues.

For subsequent commands in this workspace, use:

```sh
COREPACK_HOME=/workspace/.corepack corepack pnpm@10.34.4 test
COREPACK_HOME=/workspace/.corepack corepack pnpm@10.34.4 check
COREPACK_HOME=/workspace/.corepack corepack pnpm@10.34.4 build
```

## Changes and preserved behavior

- The editor uses dynamic viewport height and safe-area insets. On screens up to 900px,
  Timeline and Panels switches collapse panels without overwriting desktop preferences.
  The timeline starts closed on short landscape screens and can be reopened over the stage.
- Drawing tools, colors, tool options, view settings, and file actions remain reachable
  through scrolling controls. Primary mobile toolbar, menu, dialog-close, timeline and
  layer-creation actions have 44px targets. Frame, keyframe and blank-keyframe buttons
  call the existing commands. Touch opens submenus without a synthetic hover closing them.
- Safari-facing form fields use 16px text to avoid focus zoom. Inline artwork text retains
  its real drawing size; layer rename/frame-label fields retain fixed timeline-row geometry.
- Only the active pointer drives a stage gesture. Additional fingers are ignored, and
  pointer cancellation/lost capture cancels the active tool gesture through its existing
  cleanup rather than finishing a stroke. Numeric drags clean up on cancellation as well.
- UI fonts now use existing bundled font files, removing Google Fonts network requests.
- Saving an older snapshot while editing no longer clears newer work's autosave. A save
  finishing after a document switch cannot rename or attach its handle to the new document.
- Export checks MP4/WebM support at the selected scale, ignores stale checks, explains
  unavailable encoders, and prevents exporting an unchecked/unsupported selected video
  format. GIF, PNG sequence, SVG, PNG and sprite exports remain present.

The vector renderer, DPR scaling, Safari coalesced-event fallback, project ZIP format,
timeline engine, text layout, tweening, easing, rigging/IK, symbols, and export renderers
were retained. Existing tablet preferences and download/file-input fallbacks remain.

## Verification of this slice

Automated checks after edits: **441 tests across 62 files PASS**, type check **0 errors,
0 warnings**, production static build **PASS**. Two new regression tests cover saving
while editing and saving while switching documents.

A production static-editor smoke check also passed mobile layout and local-font loading
with no browser page errors.

Browser checks used Playwright 1.62.1 and local Chromium 156.0.8078.79 on Debian Linux.
An iPhone 13 device profile supplies a mobile viewport/user agent/touch support; it does
**not** run Safari or reproduce iOS storage, browser chrome, keyboard, or download behavior.
Temporary browser scripts and screenshots were kept in `/tmp`, not added as dependencies.

| Check | Chromium mobile-emulation result | Physical iPhone Safari |
| --- | --- | --- |
| Freehand pencil with an additional touch | PASS: one stroke, secondary pointer ignored | NOT TESTED |
| Interrupted stroke | PASS: touchCancel does not commit the stroke | NOT TESTED |
| Selection tool, undo/redo | PASS: controls reachable; undo/redo changes artwork | NOT TESTED |
| Hand/zoom and two-finger pinch | NOT TESTED; pinch is not implemented | NOT TESTED |
| Layer creation | PASS | NOT TESTED |
| Layer rename | PASS: 16px input stays in 24px row | NOT TESTED |
| Frame/keyframe buttons | PASS | NOT TESTED |
| Onion toggle and play/pause | PASS | NOT TESTED |
| Inline text creation/editing | PASS | NOT TESTED |
| Rig posing/keyframes, symbol editing, tweening | Existing automated engine tests PASS; device interaction NOT TESTED | NOT TESTED |
| Timeline/panel collapse and reopen | PASS | NOT TESTED |
| Native touch File → Import submenu | PASS: stays open | NOT TESTED |
| SVG/image/font file import | Existing unit tests PASS; native Files flow NOT TESTED | NOT TESTED |
| Reload/autosave restore | PASS in Chromium IndexedDB | NOT TESTED |
| Project download and reopen | PASS with File System Access disabled and fallback picker | NOT TESTED |
| Codec check after scale change | PASS: reprobed at 1280×720, then 640×360 | NOT TESTED |
| No VideoEncoder | PASS: MP4 unavailable/disabled; GIF remains enabled | NOT TESTED |
| Five-second MP4 export | PASS: UI downloaded H.264, 640×360, duration 5.000000s; HTML video plays | NOT TESTED |
| WebM/GIF/sequence playback/export | Existing unit tests PASS; full browser download/playback NOT TESTED | NOT TESTED |
| External requests in tested editor flow | PASS: none | NOT TESTED |
| Offline/restart and storage eviction | NOT TESTED | NOT TESTED |

Viewport sweeps at 320×568, 390×844, 844×390, 768×1024 and 1440×900 passed: no page
horizontal overflow, editor height matches viewport, canvas remains usable. These cover
layout sizes and rotation by resizing, not a physical device's safe-area/keyboard behavior.
Stage heights were approximately 186, 409, 190, 589 and 549 CSS pixels respectively.

The browser harness initially used an ambiguous Close selector and then disabled only
one of Chromium's two native file-picker APIs. The latter produced
`Export failed: window.showSaveFilePicker is not a function`. Correcting the harness to
disable both picker APIs exercised the existing Safari-style download fallback; MP4
download and playback then passed. These harness failures did not require application
export changes. A declaration-order error in the initial layout patch was fixed before
the clean final type check.

## Remaining acceptance work

On an actual iPhone, record model, iOS/Safari version and orientation for **each** result.
Create a five-second scene using touch only: draw/select, undo/redo, add layers and text,
key artwork and a rig, toggle onion skin, play/pause, and edit a reusable symbol. Import
an SVG/image/font, save to Files, reopen the project, reload and restore unsaved edits.
Export MP4 if the dialog reports support; check the downloaded file's duration and
playback in Safari/Files/Photos. If unsupported, record the exact note and test available
WebM/GIF/PNG-sequence fallbacks without representing them as guaranteed MP4 support.
Repeat in landscape, with browser controls visible, with the keyboard open, and on iPad.

Remaining limitations:

- Two-finger pan/pinch is not provided; the Hand and Zoom tools remain the alternatives.
  Second fingers are intentionally ignored instead of being routed into drawing tools.
- Timeline layer/frame rows remain 24px and frame cells remain compact. Precise frame
  selection, long-press actions, layer scrolling/reordering, and rig editing still need
  device usability work. Not every secondary panel control has been enlarged.
- The default stage is fitted to its available area, so a large document may appear small
  on a phone; zoom and collapse panels to work closer. Keyboard and notch handling need
  real-device confirmation. Browsers without `dvh` use the `vh` fallback.
- WebCodecs and hardware codecs vary by Safari version/device and dimensions. No MP4
  support is assumed. A successful probe cannot guarantee an export under memory pressure.
  Large canvases/clips can exhaust mobile memory; no new encoder or paid fallback was added.
- Autosave/recent files depend on browser storage. Private browsing, eviction, quota
  exhaustion and clearing site data can remove recovery; keep explicit project downloads.
  Storage failures are still best effort and not all surface a warning. iOS may terminate
  background tabs without a final save/unload prompt. A pre-existing race between recovery
  cleanup and a new background snapshot during an IndexedDB transaction still needs
  version-scoped cleanup; the new tests cover edits while the file save is pending, not
  that later storage transaction window.
- Sprite ZIP is the safer default; the two-file sprite download path needs Safari testing.
  Animated GIF import uses the first frame. Audio/video import remains a future gap.
- Read [the license audit](PHASE_1_LICENSE_AUDIT.md) before distribution. Full third-party
  notice/font-license packaging and version-specific Mediabunny source availability are
  still release blockers. Upstream notices are preserved; no new copyleft package was added.

Do not call Phase 1 complete, merge, or deploy until the baseline and changed behavior
are reviewed and physical-device results meet the acceptance criteria in `AGENTS.md`.
