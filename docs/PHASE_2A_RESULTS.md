# Phase 2A — automatic image-sequence animation

Implemented on `phase-2-image-animation`, branched from the completed Phase 1.1
`phase-1-mobile` commit `6f39e3a158d8480cf43df5942e2fe3081ef61c73`. The existing
renderer, playback, tween/rig/symbol engine and v1 project format are retained.
No main merge, public preview update or public deployment was performed.

## Available workflow

Open `/editor` → **Images** in the scrollable toolbar, Welcome → Animate image
sequence, or File → Import → Image sequence animation. Choose multiple PNG/JPEG
files through the native picker; the app sorts filenames numerically (`1, 2, 10`),
with stable ties. Review thumbnails and native dimensions; move earlier/later,
remove, sort again or clear pending files. Placement is explicit and atomic.
Unsupported/corrupt files show individual errors without discarding readable files.
Closing/cancelling pending import leaves completed document changes intact. Document
session checks prevent late work attaching to another opened document.

A new normal layer receives consecutive image keyframes, or append to an unlocked
sequence layer. Images use original assets and native geometry, centered with an
optional presentation transform to fit the canvas. The default artwork rate is
**12 drawings/second**. Artwork rates **12, 24 and 30 FPS** are supported. Existing
scene FPS stays unchanged by default when it can represent that artwork rate;
choosing a higher artwork rate raises the proposed scene FPS visibly before Place.
Scene FPS is global and explicitly warned when changed. At 24 scene FPS, 12 artwork
FPS gives two-tick holds; at 30 it alternates 3/2-tick holds with no cumulative timing
drift (individual exposures are quantized to scene ticks). Undo restores a changed
scene FPS along with the import. Appending preserves existing holds.

Each placed artwork has an editable positive whole-scene-frame hold, Previous/Next,
±1 scene-frame stepping, Play/Pause, Loop, Duplicate/Delete, Earlier/Later and
Undo/Redo controls. Reordering carries its full keyframe (including added drawings,
poses and tween data) and hold. Folder/layer locks are honored. Deleting the last
artwork leaves a usable blank normal layer and is undoable. Thumbnail/source
comparison onion ghosts appear while paused, including over opaque JPEGs. Preview
scene closes the dialog to use the existing full-stage renderer/onion settings.
The source comparison does not render later vector edits or scene placement.

Original PNG/JPEG bytes, alpha, native dimensions, keyframes, holds and optional
sequence UI metadata survive the existing project ZIP save/reopen flow. Assets are
deduplicated with existing content IDs. No image is recompressed on import; the
existing save prunes assets only when no document/symbol keyframe uses them. Existing
MP4/WebM/GIF/PNG export paths render these ordinary frames without another engine.
Output resolution, canvas crop, lossy codecs and GIF palettes can change exported
quality; the project retains the source files.

## Validation on 2026-12-01

Debian Linux, Node **24.22.3**, pnpm **10.34.4**, existing Playwright **1.62.1** and
Chromium **156.0.8078.79**. No dependency or lockfile change. Corepack was invoked
with the pinned pnpm version because the system's plain pnpm is 11.

| Check | Result |
| --- | --- |
| Baseline before application edits: test / check / build | PASS: **453 tests / 64 files**, **0 errors / 0 warnings**, static production build |
| Final automated tests | PASS: **476 tests / 67 files**, including all previous tests and 23 sequence regressions |
| Final type/Svelte check | PASS: **0 errors / 0 warnings** |
| Production build | PASS: static adapter wrote `build/` |
| Original-byte PNG/JPEG decoding and UI import | PASS in Chromium, including partial unsupported-file errors, numerical order, pending reordering and no placement before explicit Place |
| Sequence editing | PASS: touch holds, reorder, duplicate/delete, undo/redo, onion source comparison, per-scene-frame stepping and play/pause |
| Save/reopen | PASS: download/picker fallback with native File System Access disabled; replace document with an empty one, reopen saved project, compare complete layers/assets/timing |
| Alpha/source quality | PASS: exact source data URLs after real browser decoding and reopening; existing transparent export renderer returns alpha 0 at a PNG corner and RGBA 50/170/230/255 at its ball |
| Existing video/GIF exporters | PASS in Chromium: API-generated 64×64 **0.25s** three-artwork MP4 (1,874 bytes) and WebM (1,464 bytes), decoded duration/size and changed ball pixels at 0.01/0.20s; GIF generated (567 bytes, GIF89a). This is a small automated fixture, not a physical device video test. |
| Responsive sequence dialog | PASS, no page/dialog horizontal overflow at **320×568, 390×844, 844×390, 768×1024, 1440×900** |
| Earlier mobile regression | PASS: pinch/pan cancels active drawing, remaining finger cannot draw, fresh single-touch stroke, Pen/Bone/Bucket navigation creates no artwork; touch timeline scrolling/44px rows/edit mode/cancelled drag preserved |
| Earlier recovery regression | PASS: 20 real IndexedDB cleanup/snapshot races and cross-tab cleanup preserve newer/other-session payloads |
| Fresh production static smoke | PASS: `/editor` and image-sequence UI, default timing/order/holds, export formats reachable, no randomUUID requirement, licensing/source/fixture endpoints 200, no browser errors or external requests |
| Notices and source packaging | PASS: **17 shipped packages covered by 26 notices**, **19 font files / six OFL notices** and all matching Mediabunny 1.61.3 covered source verified |
| Physical iPhone Phase 2A checks | **NOT TESTED**. Prior five passes are unnamed user-reported Phase 1 checks only; see the [device record](PHASE_2A_IPHONE_TEST.md). |
| Anonymous hosted Phase 2A HTTPS | **NOT PUBLISHED / NOT TESTED**. Managed preview returns **401** without authentication. Public static preview update requires the user's approval. |

Reproduce with `pnpm test`, `pnpm check`, `pnpm build`, and
`pnpm package:image-animation`. The last command verifies release licensing and
creates `artifacts/brainimate-phase-2a-iphone-test.zip` plus SHA-256 checksum. It
contains static `site/`, full notices/source, original generated test PNGs/ZIP,
per-file checksums and the device/research/results documents. It never uploads.
The Phase 1.1 package command/name remain available; its existing artifact is retained.

Repeat browser checks with an already installed Playwright module, without adding
an app/test dependency:

```sh
# dev server on 3001 (or override BASE_URL)
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/image-sequence-regression.mjs
BASE_URL=http://127.0.0.1:3001 PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/mobile-regression.mjs
# freshly started static preview; default 3000, tested here on 3002
BASE_URL=http://127.0.0.1:3002 PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/production-sequence-smoke.mjs
```

During verification the long-running preview on port 3000 returned new HTML with
404s for new hashed assets and the smoke test timed out waiting for the dialog.
Inspecting its protected process directory returned PermissionError; it was not
stopped. A fresh separate static preview on 3002 passed. No missing application
dependency was installed and no application change was needed for that runtime issue.
A video test was tightened to seek a decoded first frame before sampling motion;
its final pixel checks pass. Raw run logs and screenshots are retained locally in
`/tmp/brainimate-2a-*` and copied to ignored `artifacts/phase-2a-validation/`.

## Remaining limits

- **Device acceptance:** native iPhone Files/Photos batch selection, HEIC conversion
  behavior of the OS picker, iOS keyboard/safe areas/rotation/backgrounding, video
  downloads/Photos playback and large camera images remain unverified. The user's
  “second latest version” answer does not identify an iOS/app version or test names.
  All new physical feature rows remain NOT TESTED.
- **Memory:** at most 120 files / 64 MiB per batch; 24 MP per image and 32 MP summed
  decoded input budget per batch. Limit checks occur before decode; files over the
  decoded budget are skipped with errors. These bounds are not a guarantee against
  iOS tab termination. Repeated batches, existing assets, browser image caches,
  thumbnails, history and exports can increase total document memory. A sequence is
  limited to 1,000 artwork keys / 100,000 scene ticks; the hold control allows up to
  9,999 ticks per edit. Use smaller sources/batches and save downloaded projects.
- **Formats/order:** PNG and JPEG only for sequences. No HEIC, GIF/WebP sequence,
  raw-image conversion, EXIF capture-date ordering, folder recursion or filename
  renaming. Photos can supply duplicate/generic names; ties keep picker order and
  require review. Manual order uses explicit touch buttons rather than drag gestures.
- **Timing:** scene FPS cannot be lower than artwork FPS; changing it retimes every
  layer. Holds are integer scene frames, not arbitrary milliseconds. Quantization
  at 30/12 varies individual exposures. The artwork-FPS choice sets new-batch timing;
  it does not automatically retime existing manually edited holds. Existing layers
  may extend total scene playback/export past a shorter sequence.
- **Onion:** source comparison shows adjacent source images; transformed, composite,
  blank or vector-edited artwork should be inspected on the full stage. Existing
  stage onion ghosts can be covered by opaque artwork. No image segmentation or
  foreground extraction was added.
- **Persistence/export:** all Phase 1.1 storage-eviction, quota, abrupt-termination,
  five-snapshot recovery and per-tab external-file save-lock limits remain. Original
  sources may make projects large; a project download is the portable backup.
  MP4/WebM depend on device codecs and memory; GIF is palette-limited. Tiny Chromium
  exports do not validate full-resolution, long scenes or actual Safari playback.
  Existing PNG sequence/spritesheet unit tests pass; their complete native iPhone
  downloads were not revalidated. No audio/video import was added.
- **Interpolation:** only a pure planning adapter and [separate investigation](LOCAL_INTERPOLATION_RESEARCH.md)
  are included. No generated in-betweens, neural model, optical-flow runtime, quality
  guarantee, paid API or new AI dependency is present.
- **Preview:** the previous public Phase 1.1 preview remains unchanged and does not
  contain these features. Managed Cloud previews authenticate. An updated anonymous
  HTTPS site is public to anyone with its URL and awaits explicit approval. The
  portable test package and free LAN/trusted-TLS alternatives are described in the
  [physical checklist](PHASE_2A_IPHONE_TEST.md).

Upstream LICENSE, copyright, THIRD_PARTY_LICENSES, local fonts and matching exporter
source obligations are preserved. All application processing remains local, with no
login, required account, subscription, paid API, cloud artwork upload or new dependency.
