# Phase 6 RC 1 — ready for consolidated physical validation

Continue from approved Phase 5 `82017ae 047bda 14db 907c 552ab 1dbbe 9df 9ed 4ff` on
`phase-6-release-candidate`. The owner personally watched and approved the Phase 5
demonstration quality. That acceptance is recorded separately from device testing.
All Phase 6 physical iPhone/iPad cases remain **NOT TESTED**. This is a release
candidate; final release and merging main require the owner's explicit approval.

## Completed work

- PWA manifest identity/scope/start route and standalone preference; original MIT
  maskable/Apple/PNG icon assets and 34 startup PNGs for 17 screen-size profiles.
  `pnpm assets:pwa` reproduces them with existing Chromium/Playwright and bundled
  Inter OFL fonts; no asset generator is needed for building or using the app.
- Install/app status accessible from Welcome, Help and Image Sequence. Safari
  Share → Add to Home Screen instructions, actual session standalone detection,
  supported optional fullscreen, offline/build/storage status and explicit updates.
- Core editor/fonts/small welcome examples precached, optional native examples on
  demand. Core cache measured **3,517,228 bytes /106 entries**, down from the inherited
  38,612,732-byte preload (about 91%). Optional cache capped at 24 MiB/48 entries,
  with a 4 MiB per-source ceiling; video/ZIP/range responses bypass that cache.
- Updates wait for explicit activation. Unsaved edits block reload. Current work can
  be downloaded, and browser checkpoints survive activation. The worker preserves
  two earlier owned app-shell caches and does not clear project IndexedDB.
- Native stage uses coalesced invalidation rather than a permanent display-refresh
  loop; automated idle observation recorded **zero requested frames in 500 ms**.
  Hidden playback pauses in native, character, Pro, Director, Episode and Automation
  views. Scene/audio buffering coordinate resume; a closed/interrupted audio clock
  reports a retryable error instead of leaving the preview apparently running.
- Microphone constructor/start/cancel/late permission/error paths release tracks.
  Backgrounding stops capture and retains captured bytes; empty/oversized takes
  report an error. Existing local acoustic lip timing and manual edits are retained.
- Export operations have a 60-second per-step stall watchdog, bounded cleanup and
  optional foreground screen wake lock. Encoding progress reaches 100% only after
  finalization. Original codec selection, sound inclusion, chunked output, source
  image quality and editable scene/keyframe/media data remain intact.
- Browser Recovery can download exact checkpoint bytes without restoring over or
  marking newer work saved; the shared save lock prevents overlapping delivery.
- A local 12-item consolidated checklist records exact device/OS/build and
  PASS/FAIL/NOT TESTED, saves locally and downloads a text report without uploading
  it. Downloaded native files remain necessary backups and transfers across origins.

## Validation

Evidence: `docs/test-results/phase-6/`.

| Check | Actual result |
| --- | --- |
| Pre-edit focused baseline |58 tests /8 files PASS; type 0/0 and production build PASS |
| Final full automated regression |**719 tests /110 files PASS**, preserving all 702 approved Phase 5 tests |
| Final Svelte/TypeScript |**0 errors /0 warnings** |
| Production build |PASS; existing large editor-chunk warning remains |
| Inherited browser regression |**24/24 suites PASS**, drawing/gestures, images/timing, recovery, interpolation, Pro/Director, scenes, recording/audio exports and automation |
| Added PWA/update browser suite |PASS; manifest/PNG dimensions/startup metadata, four mobile/tablet layouts, offline reload/source, local checklist report, actual waiting-worker update, dirty guard, exact checkpoint download and recovery |
| Longer native stress export |**126 seconds /21 scenes /1,512 frames**,320×180 H.264+PCM MP 4,9,145,262 bytes; cancel/retry PASS; complete audio/video decode PASS |
| Audio memory/output budgets |Peak 1,340,037 decoded cached samples (<8 million), disposed cache empty; output <64 MiB |
| Licenses |17 shipped packages,19 exact font binaries/OFL notices and complete matching Mediabunny 1.61.3 source/license PASS; no dependencies added |
| Prior versions |12 prior archives verified unchanged; approved native/video/audio examples and Pro/rig/Director/drawing algorithms preserved |
| Physical iPhone/iPad |**NOT TESTED**; owner checklist is the next gate |

The first full run had 716 passes and two 5-second timeouts in existing image-quality
fixtures while other checks ran. Their assertions passed with a 30-second limit;
a complete isolated rerun passed all 719. An initial new progress assertion was
corrected for floating-point rounding. A test double's readonly typing was corrected.
Browser testing caught a real native receiver-binding error in the new scheduler;
it was fixed and covered by a native-receiver regression before the full pass.
Initial PWA harness attempts also exposed hydration/hidden-toolbar/locator/recovery
ordering assumptions; the corrected suite uses real visible UI and passed. These
initial failures remain recorded rather than being represented as first-run success.

The approved 42-second Lantern Watch script, native source, original recordings,
cameras, action keyframes and demo movies are byte-identical to Phase 5. No new
animation-quality claim is inferred from test counts. The longer test project repeats
those original editable scenes three times; it is a stress fixture, not new choreography.

## Limits and physical gate

iOS controls actual Add to Home Screen, startup artwork, status bar, keyboard,
fullscreen, microphone permissions, Files downloads and codec support. Automated
Chromium emulation is not physical Safari. Battery/heat/long sessions, iOS memory
pressure, suspended/background exports and OS-kill recovery remain owner testing.
Keep exports foreground; a wake lock may be unsupported or revoked. No phone
heap/battery measurement, maximum-five-minute or HD export certification is claimed.
The 126-second automated benchmark used 320px; the ordinary mobile export selector
can produce a larger output. Record actual dimensions/time/heat on the device.

AAC encoding is preferred; PCM-in-MP 4 fallback is verified in the test browser, not
all iOS/Photos/player versions. WebM and separate WAV are available where supported.
JavaScript cannot forcibly terminate a stalled native encoder; late results are
ignored and cleanup waits are bounded. Device suspension can still abort an export.

Browser storage/cache can be unavailable or evicted, including private browsing.
An immediate OS kill can precede a checkpoint. A download-start message is not a
completed Files write. Large demo movies are not cached as part of the offline core;
previously used native sources are available only within the optional cache budget.
A new preview origin cannot read an older origin's saved projects. Export native files
before moving between previews or Safari and an installed app. Keep source backups.

Existing Phase 5 deterministic/template automation and Pro/2D motion/anatomy limits
remain; no model/paid API/required account, new dependency, agent, engine replacement,
main merge, prior-preview overwrite or final release is part of this RC.

See PHASE_6_IPHONE_CHECKLIST.md, `/pwa/checklist` and
PHASE_6_PREVIEW_VERIFICATION.json for handoff and anonymous publication evidence.
Stop here for the owner's physical test; fix actual reports before requesting final
release/main approval.

## Published review candidate — 2026-12-08 UTC

- Studio: https://brainimate-phase-6-rc1.gwolajuh863.chatgpt.site/editor
- Physical checklist: https://brainimate-phase-6-rc1.gwolajuh863.chatgpt.site/pwa/checklist
- Approved demonstration: https://brainimate-phase-6-rc1.gwolajuh863.chatgpt.site/examples/automation/
- Draft review PR: https://github.com/lope-86/brainimate/pull/13 (base Phase 5;
  no main merge). Validated implementation commit `30bd3fa728001fc315a93827dfa33cbfd0c13dc7`.
- Anonymous verification: **233/233** files/routes HTTP 200 with exact build bytes,
  no redirect, credentials or cookies. A fresh TLS-validated Chromium mobile
  context opened the compiled editor/install/offline status, generated/played
  the 42-second/seven-scene automation and opened the 12-item checklist; no page
  errors. This does not establish physical Safari or device installation success.
- Sites version 2 `appgprj_6b181942526481918b15114697683577~appgver_29134016dd04819184ef71f3510c7f37`,
  static source `2d01c7ddc75c7117991f07260c091ade93d5e0a1`, succeeded deployment
  `appgdep_6b181d7a5a248191850564fe5374f3a4`. Earlier unpublished version 1 remains
  saved. The five prior Pro/4B/4C/4D/5 previews' editor bytes were verified unchanged.
- Hosting limitation: movie Range requests return full HTTP 200, not 206 partial
  responses. Initial movie load/seeking can require the complete download. Native
  app export/download remains local. The old host had the same limitation.
- A short-lived Sites source credential expired during upload; it was renewed and
  synchronization succeeded without changing accounts, losing progress or altering
  GitHub permissions. There is no remaining publication/permission blocker.

RC software preparation is complete. **STOPPED: awaiting the owner's consolidated
physical iPhone/iPad results. Final release and main merge remain unapproved.**
