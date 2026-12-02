# Phase 3B — physical iPhone retest

**New Phase 3B features: NOT TESTED on a physical iPhone.** The user's four Phase 3
results are preserved in PHASE_3_IPHONE_TEST.md. Basic motion and imported anime
images were reported PASS; complex pose alignment and dissolve quality were FAIL.
Those reports do not establish success for the new flow/region algorithm.

Record device ______, exact iOS/Safari ______, tested URL/build ______, date ______.
Preview: https://brainimate-phase-3.gwolajuh863.chatgpt.site/editor.
Save/download existing projects before reloading an old tab or opening a demo.

Choose Images → Local in-betweens… → Open limb motion demo. Reopen Local
in-betweens, choose **Local pose flow · Experimental**, keep Strict matching and
generate. Try 1 then 3 in-betweens within the demo's four-tick gap. The flat-color
demo is a limited test; repeat with the actual artwork that failed previously.

| Check | Expected / observations | Result |
| --- | --- | --- |
| Anonymous HTTPS | Studio opens directly without login, payment or account prompt | NOT TESTED |
| Prior basic motion/anime workflow | Previously passed import and aligned motion still work on the same files | NOT TESTED in Phase 3B |
| Rotating-arm demo | No translucent duplicate arms; inspect shape/length, joints, outlines, holes and face frame by frame | NOT TESTED |
| Previously rejected character poses | Try Strict then Balanced; record whether rejected, accepted with defects or visually acceptable. Acceptance alone is not a PASS | NOT TESTED |
| Faces/identity | Eyes, mouth, proportions, costume and facial outline remain acceptable through the whole clip; changing face angles/expressions may fail | NOT TESTED |
| Overlap/occlusion | Crossing limbs, newly exposed areas, identical colors, large turns and shaded/complex art: identify artifacts or appropriate rejection | NOT TESTED |
| Quality controls | Fast 256px, Clear 512px, movement range, Strict/Balanced and frame count. Record duration, lag, heat and reloads | NOT TESTED |
| Cancel/stale work | Cancel/close during generation; no late edits. Changing settings/undoing edits blocks the old Apply result | NOT TESTED |
| Scrolling/buttons | Scroll the long panel including drags beginning on a number field; values do not change. Generate/Cancel and View studio remain reachable in portrait/landscape; Close is 44px | NOT TESTED |
| Playback speed | Try 0.25× through 2× in local preview, sequence dialog and timeline; saved FPS/holds/export duration remain unchanged | NOT TESTED |
| Apply/history/storage | New result layer, retained hidden originals, one Undo/Redo; Save → verify completed file in Files → open .brainimate/.zip with originals, alpha, layers, timing intact | NOT TESTED |
| Export | Generated-frame clip plays after MP4/WebM export where supported; no changed duration from preview speed | NOT TESTED |
| Prior feature regression | Drawing, safe pan/pinch, timeline touch, Onion Skin, layers, text/rig/tween/symbol tools, recovery and other exports remain functional | NOT TESTED in Phase 3B |

The preview is public to anyone with its URL; processing/artwork stays in the browser.
Local storage can be evicted and Safari download initiation does not prove completion.
Keep portable backups. Report failures without discarding original projects; the
generated layer can be undone or deleted while retaining the source.
