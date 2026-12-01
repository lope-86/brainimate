# Physical iPhone Safari acceptance test

**Original implementation status: NOT TESTED on physical iPhone or iPad.**

Update, 2026-12-01: the user reports five core iPhone tests passed as a group.
The tests were not named. The device model and exact iOS/app version are unknown;
the user describes the version as “second latest.” None of the individual rows
below is promoted to PASS without that mapping. Phase 2A remains untested on a
physical device; see [the Phase 2A checklist](PHASE_2A_IPHONE_TEST.md).
The prepared build and Chromium emulation do not establish Safari/device acceptance.
Keep PR #1 draft.

## Prepare the exact build

Use Node 20+ (validated with 24.22.3), pnpm 10, and the existing lockfile:

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm check
pnpm build
pnpm package:iphone
```

`artifacts/brainimate-phase-1.1-iphone-test.zip` contains the static `site/`, this
checklist, the result record, and `SHA256SUMS.txt` for every site file. A separate
`.sha256` file verifies the ZIP. Packaging verifies full notices for all bundled
packages, all 19 original fonts, all six OFL notices, and the complete matching
Mediabunny source archive. No account, upload, paid service, or deployment is part
of these commands. Extracted files must be served as a website; opening index.html
as a `file:` URL does not reproduce the app's storage, routing or codec behavior.

For a cloud preview, serve the built app with `pnpm preview --host 0.0.0.0` on an
available configured HTTP-preview port and open its authenticated HTTPS preview on
the phone. Otherwise serve `site/` through an existing trusted HTTPS setup. Use a
real HTTPS origin for secure-context APIs; plain HTTP at a LAN IP can disable
WebCodecs, storage features or file APIs. No hosting is provisioned or deployed by
this work. A network is needed to load the static files; artwork is processed and
stored locally. Keep a downloaded `.brainimate` copy before destructive tests.

Record the exact commit, archive SHA-256, device model, iOS version, Safari version,
orientation, browser-tab/standalone mode, normal/private browsing, secure-context
status, and chosen export dimensions/format. For each row record PASS / FAIL /
NOT TESTED and the observed message or behavior. Do not infer results for a second
device or browser from the first.

## Test sequence

| # | Action and expected result | Device result |
| --- | --- | --- |
| 1 | Open `/editor` in portrait with Safari controls visible. Close welcome, collapse/reopen Timeline and Panels. Stage and actions remain reachable without page overflow or notch/home-indicator overlap. | NOT TESTED |
| 2 | Use Pencil/Brush with one finger; select, move, undo and redo artwork. Confirm normal single-finger drawing after every gesture below. | NOT TESTED |
| 3 | Put a second finger down during a stroke, pan both fingers, pinch apart/together, and lift either one first. The incomplete stroke is cancelled, zoom/pan follow fingers, and the remaining finger cannot resume drawing. Try a third finger and lift/re-add it. | NOT TESTED |
| 4 | Repeat navigation with Pen, Bone, Bind, Bucket and Text active. No accidental anchors, bones, paint or text should be created. Already committed artwork remains. Verify pen handles/bone taps still work after lifting all fingers. | NOT TESTED |
| 5 | Interrupt a stroke with rotation, tab switch, or browser UI; return and draw again. No stray committed stroke or stuck pointer. Test pinch near both zoom limits. | NOT TESTED |
| 6 | Add layers and scroll horizontally/vertically with Timeline in Pan mode. Taps select/scrub; drags scroll without moving keys. Switch to Edit to intentionally select/move keys and reorder layers. Cancel/interupt an edit and verify keys did not move. | NOT TESTED |
| 7 | Create Frame, Keyframe and Blank keyframe using buttons. Use exact Current frame and FPS fields, previous/next, Play/Pause and Onion. Confirm layer rows, grid cells, ruler and labels stay aligned after rotation. | NOT TESTED |
| 8 | Create inline text and edit it with the on-screen keyboard. Open numeric fields and panels; confirm fields, dialogs and Close controls remain reachable without unwanted page zoom. | NOT TESTED |
| 9 | Open the upstream Wave example and pose/key a rig. Open/edit a reusable symbol, exit to scene, and verify existing tweens/easing/playback still work. | NOT TESTED |
| 10 | Import an SVG, image and font through File → Import; verify submenu taps, Files picker and stage result. Project audio/video import is not provided; GIF import uses its first frame. | NOT TESTED |
| 11 | Make an edit, wait for autosave, reload and Restore. Make another edit and immediately background/return/reload. Verify the newest edit survives when Safari gives storage work time to finish. Record any warning. | NOT TESTED |
| 12 | Save, then rapidly tap Save/Save As again while a picker/write is pending. Only one operation runs. Edit during a pending save; newer changes remain dirty and recoverable. Cancel the picker, retry, and ensure a later save works. | NOT TESTED |
| 13 | Save to Files, reopen the `.brainimate` through Open, and compare layers, text, rigs, symbols and animation. Rename/switch documents during a pending save; the newer document must retain its name/dirty state. | NOT TESTED |
| 14 | Open `/examples/safari-five-seconds.brainimate` with the app's Open picker (download it from that URL first). It is a 640×360, 12fps, 60-frame upstream-derived bounce fixture. Export All frames. | NOT TESTED |
| 15 | Read the MP4/WebM capability note. If MP4 is available, export and play the downloaded file in Safari/Files and, where supported, Photos. Verify H.264/640×360/5.00s and visible motion. Change scale and confirm support is rechecked. | NOT TESTED |
| 16 | If unavailable, record the exact codec note, device and size. Test available WebM, GIF or PNG-sequence fallbacks. An available GIF or sequence does not establish playable MP4 support. Try smaller dimensions before recording final failure. | NOT TESTED |
| 17 | Open About → licenses. Read/download full notices, six font OFLs and matching Mediabunny source without leaving the app's origin or signing in. | NOT TESTED |
| 18 | After a successful load, test offline reload, then repeat normal/private storage behavior. Keep a project download before clearing site data. Record eviction/quota/private-mode failures rather than assuming persistence. | NOT TESTED |
| 19 | Repeat portrait/landscape, keyboard-open and Safari chrome-expanded/collapsed cases on iPhone, then iPad. | NOT TESTED |

## Known limits to report with device results

- iOS may terminate a background tab before an asynchronous IndexedDB write completes.
  No web app can guarantee recovery after eviction, clearing site data or abrupt process
  termination. Recovery is a bounded five-snapshot store, not an external backup.
- Save overlap protection is per running tab. Separate tabs/apps can still overwrite the
  same external file; coordinate explicit saves between them. Recovery transactions are
  atomic across tabs, and one session's cleanup does not remove another's revisions.
- Touch tools that can commit on pointer-down (Pen/Curvature, Bone, Bind, Bucket and
  Eyedropper) defer their touch action until release. This prevents navigation from adding
  artwork; their drag preview is limited on touch. Mouse/pen tablet behavior is unchanged.
  Starting navigation may end a pen/bone chain through existing tool cleanup; committed
  anchors/bones remain. Test this workflow carefully on device.
- Timeline starts in Pan mode for safe touch scrolling. Switch to Edit for keyframe moves
  or layer reordering; existing desktop mouse editing remains direct. Not every secondary
  panel toggle has a 44px target. Very small frame widths still require zoom or exact-frame
  fields for precision. Layer rename/long-press actions need device testing.
- Safari codec support, memory limits, native Files/download behavior, virtual keyboard,
  safe areas and offline caching remain device-dependent. Large clips/canvases can exhaust
  memory even after a successful codec probe. MP4/WebM are never assumed supported.
- The sprite ZIP path remains the safer default; two consecutive separate downloads need
  Safari verification. No paid fallback encoder, server storage or AI integration is used.
