# Phase 2B — mobile onion controls and project file handling

Continues `phase-2-image-animation` from Phase 2A commit
`1959a73bce40f96d5bf36e4e7ebd9eaebccc5131`. The animation engine, image-sequence
model, source assets, project v1 format, dependencies and lockfile are preserved.

## Physical feedback and scope

The user's Phase 2B request follows physical iPhone testing and identifies mobile
Onion Skin discoverability, Safari project-file selection, ZIP naming and save/download
feedback as issues to fix. Exact device, iOS/Safari version, tested build and reproduction
steps were not provided. These are **user-reported issues**, not independently observed
physical test failures. The earlier five unnamed user-reported passes remain an aggregate
record in [the Phase 2A checklist](PHASE_2A_IPHONE_TEST.md). No other feature is marked
passed from that report. **At implementation completion, physical Safari retesting had not been performed.**

At the Phase 3 kickoff the user reports Phase 2B retest passes as a group. The
individual checks, number of passes, tested build, device and exact iOS/Safari
version were not supplied. This is **USER-REPORTED PASS (unspecified group)**, not
an independently observed run. The historical per-check statuses below have not
been promoted to PASS without that mapping. Phase 3 physical testing remains
NOT TESTED.

## Fixes

- A labeled **Onion Skin** button stays pinned beside mobile Timeline/Panels controls,
  outside horizontal tool scrolling and independent of timeline visibility. Wider touch
  screens, including wide iPhone landscape, have the same pinned control in the top bar.
  It has a 44px minimum target, visible active treatment and `aria-pressed`, and uses the
  existing shared onion preference/renderer. Existing timeline/sequence controls remain.
- Safari/legacy Open uses a native single-file input **without an accept filter**.
  Content validation decides whether a selected file is a project. This avoids custom
  extension/UTI disabling and a library fallback that emitted a comma-only accept value
  even without supplied filters. Desktop native pickers retain .brainimate/.zip/.json
  filters and the all-files option. Selection is started synchronously in the original
  tap; cancellation, empty selection, rejected gestures and an explicit retry are handled.
- Project Open and archive import/drop routing accept ZIP candidates. A valid archive
  must contain root `document.json` and its declared image/font files; arbitrary ZIPs,
  broken JSON or missing assets do not replace the current document. A ZIP or
  `.brainimate.zip` opens directly without renaming. Untitled projects derive a clean
  name from those suffixes. A generic ZIP handle is not overwritten by Save; it offers
  a canonical `.brainimate` project copy instead. Existing legacy JSON opening remains.
- Native completed writes say **Saved <filename>**. Browser handoffs say **Download
  started: <filename>. Check Downloads or Files to confirm it finished.** Newer edits
  during a save are explicitly called out. Cancel/failure never announces success.
  Export uses the same distinction, including the existing two-file sprite option.
  Messages remain 6 seconds for native saves / 12 seconds for downloads, wrap long
  names, have screen-reader status/alert semantics, and have 44px mobile dismiss buttons.
  Mobile messages sit at the bottom so they do not cover the new onion control.
- Browser handoffs retain any existing recovery copy instead of deleting it on an
  unverified download. Existing overlap/session/newer-edit protections remain. The
  unchanged clean-edit behavior after a handoff is not a durable-storage guarantee;
  the status-dot tooltip now says “No new edits” rather than claiming a completed save.
- Import/save/reopen never recompress image sources or retime keyframes. Regression
  checks compare whole reopened documents including PNG/JPEG data URLs, native sizes,
  transforms, extra layers, holds, artwork metadata and global FPS.

## Verification, 2026-12-01

Linux, Node 24.22.3, pnpm 10.34.4 through Corepack; existing Playwright 1.62.1 and
Chromium 156. No application/test dependency was installed.

| Check | Result |
| --- | --- |
| Pre-edit baseline | PASS: 476 tests / 67 files; type check 0 errors / 0 warnings; production build |
| Final unit tests | PASS: **488 tests / 69 files**, including 12 new regressions and all 476 prior tests |
| Final type check | PASS: **0 errors / 0 warnings** |
| Final production build | PASS: static adapter completed |
| Mobile file/control regression | PASS in Chromium: Onion Skin visible/toggleable at 320×568, 390×844, 844×390, 956×440, 768×1024 and 1024×768; hidden-timeline case and shared pressed state |
| Actual picker/download fallback | PASS: no accept filter; .brainimate, .ZIP and .brainimate.zip reopen the downloaded project after replacing the document, with exact source data and timing |
| Invalid ZIP | PASS: clear error, unchanged existing edits/document |
| Save/export feedback | PASS: actual project and SVG download with filename and completion-check guidance, reachable 44px dismiss control |
| Earlier gesture/recovery regression | PASS: stage/timeline safety, 20 real IndexedDB cleanup/snapshot interleavings and cross-tab cleanup |
| Earlier sequence/video regression | PASS: complete sequence UI/history/save round trip, PNG alpha, MP4/WebM 64×64 / 0.25s playback/motion and GIF generation; five viewports, no external requests or browser errors |
| Fresh static production smoke | PASS: pinned mobile Onion Skin, actual download feedback, unfiltered input and direct ZIP round trip; sequence timing/export formats and license/source endpoints remain available, no page errors or external requests |
| Release licensing/package | PASS: 17 shipped packages covered by 26 notices; 19 fonts/six OFLs and matching Mediabunny source verified; portable Phase 2B package generated |
| Physical Safari retest | NOT TESTED |

Run `pnpm test`, `pnpm check`, `pnpm build`, then `pnpm package:mobile-fixes`.
The package is `artifacts/brainimate-phase-2b-iphone-test.zip`; earlier Phase 1.1/2A
package names/artifacts remain available. Optional browser checks use an already
installed Playwright module and add no dependency:

```sh
# Dev server on 3001; override BASE_URL if needed
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/mobile-files-regression.mjs
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/image-sequence-regression.mjs
BASE_URL=http://127.0.0.1:3001 PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/mobile-regression.mjs
# Fresh production preview, tested separately on port 3004
BASE_URL=http://127.0.0.1:3004 PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/production-sequence-smoke.mjs
```

During development the browser regression caught the library's comma-only accept
attribute and a half-pixel clipped button on wide touch screens; both were corrected
before final verification. Logs/screenshots are retained under `/tmp/brainimate-2b-*`
and copied into ignored `artifacts/phase-2b-validation/`.

The update targets the existing approved public preview at
https://brainimate-phase-2a.gwolajuh863.chatgpt.site/editor; the Phase 1.1 preview
and original application remain separate.

## Physical retest checklist and remaining limitations

All rows below require an actual iPhone retest; Chromium checks are not Safari passes.

| Physical check | Expected result | Result |
| --- | --- | --- |
| Reload approved preview | Studio opens without login/payment. If an old tab remains open, save its project, then reload for the updated build. | NOT TESTED |
| Onion Skin | Clearly visible in portrait and wide landscape with timeline open/hidden; one tap changes pressed appearance, frame ghosts appear while paused. Existing stage ghosts can still be covered by opaque artwork; sequence source comparison remains available. | NOT TESTED |
| Safari Files Open | Choose original .brainimate and ZIP project copies, including downloads that iOS labels/appends as ZIP, without renaming. Check Cancel → Open again. | NOT TESTED |
| Image/timing round trip | Open mixed PNG/JPEG sequence, change a hold/add a layer, Save → confirm file in Downloads/Files → reopen; compare originals, alpha, all layers and timing. | NOT TESTED |
| Confirmation messages | Filename and download guidance are readable with Safari chrome/keyboard; Close target works. Cancel/failure does not announce success. | NOT TESTED |
| Invalid/damaged ZIP | Clear error and existing artwork remains; no document replacement when a required asset is missing. | NOT TESTED |
| Native downloads | Confirm project/video downloads actually finish and can be opened/played in Files/Photos as supported. | NOT TESTED |

- The app can confirm a native file-system write, but Safari downloads do not expose
  durable completion or a later OS cancellation. Verify the file in Downloads/Files.
  Retained recovery is still a bounded, browser-local copy subject to quota, eviction,
  private browsing and process termination; download a portable backup. Existing
  per-tab external-file lock limits remain.
- Native iOS Files/Photos selection, delayed iCloud files, Downloads behavior, VoiceOver,
  keyboard/browser bars and actual rotation need device acceptance. Older browsers that
  omit a cancel event may leave Open pending until the next explicit Open; retry cancels
  that previous picker safely. No timeout guesses whether an iCloud file is ready.
- ZIP support is the existing project archive format: root document.json plus embedded
  sources. Arbitrary ZIPs, image-sequence ZIPs and ZIPs wrapped in an extra folder are
  not project imports. Unzip image-sequence fixtures in Files before batch image import.
  Corrupt archives with missing declared assets are now rejected rather than silently
  losing source images/fonts. Large project ZIPs can still exceed mobile memory.
- Phase 2A limits remain: PNG/JPEG sequences only; 120 files / 64 MiB / 32 MP per batch
  (24 MP/image); 1,000 artwork keys / 100,000 scene ticks; global FPS and quantized
  integer holds; source comparison versus full-stage onion differences; device codec,
  storage and export-resolution limits. No interpolation or audio/video import was added.
- Public preview visitors can access the application code/assets; artwork stays local to
  each browser. Existing projects in the same origin keep their browser storage; no
  storage clearing, login requirement, main merge or original Phase 1.1 site replacement
  is part of this update. Full historical limits remain in the Phase 1.1/2A records.
