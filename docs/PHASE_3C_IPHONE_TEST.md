# Phase 3C — physical iPhone Safari retest

All Phase 3C physical checks below are **NOT TESTED** until the user reports them.
Prior user-reported tests are recorded by scope in PHASE_3C_TASK.md and
PHASE_3C_RESULTS.md; they do not certify this build. Record iPhone model, exact iOS /
Safari version, preview version/date, source artwork dimensions and each PASS/FAIL.
Keep downloaded source projects: each HTTPS preview has separate browser storage.
A new preview cannot read recovery/artwork stored under the old preview's origin.

1. Open the supplied Phase 3C HTTPS `/editor` link directly in Safari with no login.
   Verify drawing, safe two-finger pan/zoom, layers, Onion Skin, text, rig/tween tools,
   undo/redo and prior image import/reorder/timing controls. Rotate portrait/landscape;
   scroll the interpolation settings from controls and reach close/footer buttons.
2. Save a project with imported PNG transparency and JPEG, multiple layers and
   individual holds. Confirm Downloads/Files completion; reopen the exact
   `.brainimate` file, then the same valid archive named `.zip` without renaming.
   Check images, hidden layers, FPS and holds. Compare originals if available.
3. Repeat the previously rejected square white-border anime import on a wide scene.
   Select Local pose flow and explicitly choose Extend verified source border.
   Review extended background/alpha and other layers. Test a transparent source and
   a detailed border separately; uncertain/detailed/clipped borders should reject
   clearly. Default handling must remain available. No automatic dissolve fallback.
4. In File → Browser recovery or the interpolation dialog, distinguish Pending from
   Current committed edits. Wait for Current, background Safari, return, then force
   quit and reopen. Verify the latest committed source. Generate a preview without
   Apply: it is intentionally transient and must not appear as committed artwork.
   Apply/review, wait for Current, download, then repeat termination/reopening.
   Test edits made immediately after Save; they must still need saving. OS killing a
   pending IDB write, eviction, private mode and quota can prevent recovery; a current
   browser copy is not a permanent backup.
5. Repeat the user's approved anime pair: 3 in-betweens / Local pose flow / Extend.
   Start with Strict; only explicitly choose Balanced after reviewing the rejection.
   Inspect eyes, mouth, limbs, contour continuity, alpha and backgrounds on every
   frame and through the midpoint. Record actual outcomes and source settings.
6. Try Wide arcs, Sharp ownership and Unchanged detail lock separately. These are
   opt-in image-space experiments. The fixed upper lock rejects changing top details;
   it cannot follow a moving face. Sharp ownership can choose the wrong front limb.
   Hidden anatomy, moving facial turns and arbitrary action/fights are unsupported.
7. Open shaded walk study. Select Local pose flow, Balanced, Top 40% detail lock,
   Phone scene budget, Fast 256px, 4 adjacent pairs, 8 in-betweens, Keep duration.
   Generate, review all selected pairs continuously: 37 artwork frames / 3.083 sec.
   Inspect every frame: desktop results show noisy contours/shading despite fixed
   face/background checks. Do not mark visual quality PASS solely from generation.
   Test 0.5× / 1× / 2×, scrub and pair review. Record time, responsiveness, heat,
   memory/termination behavior and whether the loop/junctions feel continuous.
8. Cancel during pair two and close during generation. No assets/result layer should
   be applied. Apply only after review; one Undo restores original visibility and
   removes result assets; Redo restores them. Save/reopen and inspect all 37 frames.
   Export MP4 then WebM if offered; verify playable motion and ~3.083 sec in Files /
   Photos, not just a successful download notice. Codec support varies by device.
9. Open running/action stress studies. Strict may reject; record the rejection.
   These are stress tests, not promised complex-pose reconstruction. Do not mark
   visual quality PASS from acceptance metrics or choose dissolve as a hidden fix.
10. Close/reopen the dialog and same project in the same Safari tab: settings should
    remain. New artwork/geometry uses Strict and padding off. On one-tick artwork
    gaps, Keep explains insufficient space; Use Extend result changes settings only.
    Staged previews and session preferences are not permanent project backups.

Desktop automated tests, production compilation and cloud Chromium measurements
are listed separately in PHASE_3C_RESULTS.md. The project is processed locally;
HTTPS hosting serves public application files and original MIT test fixtures.
User artwork stays in the browser unless the user separately uploads/shares it.
