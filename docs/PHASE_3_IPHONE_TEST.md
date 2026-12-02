# Phase 3 — physical iPhone Safari acceptance

## User-reported results received 2026-12-02

| Reported physical iPhone check | User result |
| --- | --- |
| Basic motion interpolation | PASS |
| Imported anime images | PASS |
| Complex character pose interpolation | FAIL — alignment rejected |
| Dissolve interpolation visual quality | FAIL — noticeable ghosting |

Device, exact iOS/Safari version, build and tested artwork were not supplied. This
records the user's four named results without extending them to other checks or to
Phase 3B. The original checklist below remains historical; unreported detailed
checks are unverified. Phase 3B physical acceptance has a separate checklist.

**NOT TESTED on a physical device by the development agent.** Chromium viewport,
worker, codec and automation results are separate evidence. Phase 2B retest passes
were user-reported as an unspecified group; see PHASE_2B_RESULTS.md. No Phase 3
feature inherits a physical PASS from that report.

Record: device ______; iOS ______; Safari ______; tested URL/build ______;
date ______; portrait/landscape ______. Save a portable backup of existing projects
before opening demos, because demo loading replaces the current document after the
existing unsaved-changes prompt.

Open the Phase 3 /editor preview, close Welcome if shown, choose **Images → Local
in-betweens… → Open motion demo**, then reopen **Images → Local in-betweens…**.
Use the separate experimental origin; the stable Phase 2B preview is preserved.
Browser storage/recent files do not transfer automatically between origins. Open a
downloaded .brainimate/.zip copy to move a project.

| Check | Expected / observations to record | Device result |
| --- | --- | --- |
| Anonymous opening | HTTPS studio, no sign-in, payment or account prompt | NOT TESTED |
| Default rigid demo | Generate Fast/1 pair/1 in-between; centered intact face, no duplicate eyes/mouth; review before Apply | NOT TESTED |
| Timing and motion | Try 3 in-betweens within 4-tick holds, scene-rate playback and slow inspection; compare constant translation, jitter, endpoint pauses and loop jump | NOT TESTED |
| Expression stress demo | Motion rejects changed mouth; Dissolve warns and visibly ghosts. Do not accept a distorted face merely because a match is accepted | NOT TESTED |
| User artwork | Test alpha PNG/JPEG, thin outlines, rotated limbs, occlusion, large moves, cropped edges and complex backgrounds. Record failures and avoid applying poor output | NOT TESTED |
| Quality/resource controls | Fast 256px then Clear 512px; count/pairs/range controls, readable errors. Record duration, responsiveness, heat and reload/termination | NOT TESTED |
| Cancellation | Cancel during generation, close/reopen, generate again; originals unchanged, no late frame insertion | NOT TESTED |
| Stale result | Change settings or undo/edit document before Apply; old preview cannot overwrite newer work | NOT TESTED |
| Apply/history | Review every pair/frame, Apply; new result layer and hidden source. Undo restores source/removes result; Redo restores result | NOT TESTED |
| Round trip | Save; confirm completed file in Files; open .brainimate and valid .zip directly. Compare original pixels, alpha, layers, generated PNGs, holds/FPS | NOT TESTED |
| Existing tools | Drawing, safe two-finger pan/pinch, timeline touch, Onion Skin, frame editing, text, rig/tween/symbol tools, autosave/recovery remain functional | NOT TESTED |
| Export | Export a clip with generated frames; confirm download completes and plays. Record MP4/WebM availability and device codec failures; do not assume either works | NOT TESTED |
| Accessibility/rotation | 44px targets, small portrait and landscape, Safari bars, VoiceOver, keyboard and scrolling; no accidental stage marks while in dialog | NOT TESTED |

The default prototype only estimates global rigid translation. It cannot guarantee
natural motion, stable identity, novel poses, face repair or arbitrary interpolation.
Generated PNG resolution is bounded; original sources remain untouched. Local artwork
is not uploaded by the app; the anonymous public test app/code/demo assets are accessible
to anyone with its URL. Safari storage can be evicted, and download initiation does
not prove completion. Keep a portable project backup.
