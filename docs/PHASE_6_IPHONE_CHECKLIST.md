# Phase 6 RC1 — consolidated physical iPhone/iPad checklist

Status: **AWAITING OWNER TESTING**. All cases below start **NOT TESTED**. Automated Chromium tests do not establish iOS installation, microphone, codecs, memory, heat or recovery behavior. The owner has approved Phase 5 demonstration visual quality; that acceptance is preserved separately.

Device/model: ___ · exact iOS/iPadOS/Safari: ___ · date: ___ · RC build/link: ___

Save existing projects to Files before moving between preview origins or installing. Browser storage is local to each origin and may be evicted. Use disposable copies for interruption tests. No artwork is uploaded.

1. **Open and install — NOT TESTED**. Open the RC link in Safari without signing in. Use Share → Add to Home Screen (Open as Web App if offered). Launch the new icon. Check icon, launch screen, available full-screen area and no required account/payment.

2. **Touch and navigation — NOT TESTED**. In portrait and landscape, draw, use two-finger pan/pinch, open mobile menus, dismiss dialogs and use the keyboard. Check safe areas, scrolling and reachable buttons. Gestures must not leave accidental strokes.

3. **Animation editing — NOT TESTED**. Import several PNG/JPEG images, including transparent PNG. Check numerical/manual order, onion skin, layers, frame holds, 12/24/30 FPS, duplicate/delete and Undo/Redo. Save original files for comparison.

4. **Approved production demo — NOT TESTED**. Open the Lantern Watch automation example. Play all 42 seconds with sound; inspect scene transitions, character motion, camera and mouth timing. Edit a scene/keyframe and Undo. Confirm the approved appearance is retained.

5. **Microphone recording — NOT TESTED**. Using a disposable copy, record and stop a line; listen back and check editable lip timing. Try permission denial/cancel. Start another recording and background the app: capture should stop, retain the take and release microphone use. Report device permission/format errors.

6. **Save and reopen — NOT TESTED**. Save a native .brainimate copy to Files. Wait for the actual download to finish. Reopen it, then open the same valid ZIP without renaming. Check original artwork, imported pixels/transparency, timing, layers, scenes, audio and editable automation.

7. **Recovery and backup — NOT TESTED**. Use a disposable project: make edits, keep a browser copy and download that checkpoint from Browser recovery. Add newer edits; backup download must not replace them. Reopen the downloaded checkpoint and check its contents. Separately test Safari reload and an OS interruption after a checkpoint; record what was recovered.

8. **Synchronized export — NOT TESTED**. Export a scene and the complete 42-second MP4 while keeping the app visible. Open the completed file in Files/Photos; watch/listen through the end and check dialogue/SFX/mouth sync and seeking. Report if AAC/PCM or an offered fallback fails on your device; do not treat download dispatch as success.

9. **Longer episode and cancellation — NOT TESTED**. If comfortable, open the supplied 126-second test project, scrub/play several shots and try its Mobile export. The automated stress benchmark used 320px; record your actual device export resolution. Cancel an export and verify editing/retry still works without a partial success message. Note memory reloads, heat, battery and elapsed time. This does not certify HD or maximum-length export.

10. **Offline and updates — NOT TESTED**. In Install / app status wait for Core editor ready for offline use. Close/reopen the installed app with networking disabled; draw and open a downloaded native project. Large example movies may require network or a separate download. If an update is offered, verify unsaved work blocks reload, save a file, then apply the update.

11. **Background and resume — NOT TESTED**. Play native/episode/automation previews, then switch apps or lock the screen. Playback should pause. Return, scrub and resume; sound and image should stay synchronized. Keep export foreground; iOS may interrupt it despite the optional wake lock.

12. **iPad and longer session — NOT TESTED**. If an iPad is available, repeat navigation/recording/export in both orientations and standalone. On your main device, work for 10–15 minutes with a saved copy and note responsiveness, touch issues, heat, battery, crashes or lost edits. Leave unavailable cases NOT TESTED.

Record PASS / FAIL / NOT TESTED, exact step, observed error, expected result and (if useful) a screenshot or exported sample. Report actual device versions, not “latest.” The in-app checklist keeps entries locally and downloads a text report; it sends nothing. A preview is a test candidate, not final release approval.
