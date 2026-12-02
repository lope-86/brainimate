# brainIMATE Phase 4B — Cinematic Director Mode

Continue from the isolated Phase 4B work, not from a new app scaffold. Do not
merge into `main`, update the Phase 4A preview, or start physical iPhone/iPad
validation before the consolidated pre-release pass.

## Source and preservation

- Codex's latest Phase 4A Pro baseline is `lope-86/brainimate:phase-4a-pro`
  at `54b8866bdd52246c2ffb9ad09dde851acbd90291` (draft PR #6). It remains unchanged.
- Integration commit `ea4f00b68ef317d0710e6e95a5e6a7167c9d0e11` adds only
  the previously reviewed Pro weight transfer/torso/recoil update and its test.
  All 144 decoded frames of the rebuilt movement study matched the reviewed
  MP4 byte-for-byte at the decoded YUV420p frame level. The older downloadable
  project and videos under `static/examples/pro` remain byte-for-byte unchanged.
- The backup Git bundle retains both the unmodified Pro baseline and the
  integrated, approved motion. Director metadata is optional and output-only;
  camera operations must never rewrite rig bones, facial artwork, or pose keys.

## Owner workflow

1. Open the isolated Phase 4B preview and go to **Images → Director Mode…**.
2. Choose **Preview Moonlit demo** to test the same authored six-second motion
   through a wide establishing shot, tracked action framing and a softer
   transition on the recovery. The sample cannot overwrite an open project.
3. Use the edit controls on your own active project to set shot ranges,
   camera keys, camera follow, layer depth and impact accents. Apply only when
   ready, then use normal project save or movie export. Standard drawing and
   rig editing stay in scene coordinates.

This is an editable 2D camera, not a new perspective model. It does not invent
off-angle anatomy, occlusion, unseen artwork, background overscan, or facial
expressions. A large pan or roll can expose the background color outside
authored scenery. Visual quality of a new shot still requires artist review.
Director framing must not be used to claim an app-wide production-quality
anime result or physical mobile acceptance.

## Next handoff

Before more edits in Codex, import the Phase 4B handoff bundle/branch and use
its exact tested commit, not the older Phase 4A code. Read the implementation
and regression evidence before modifying camera math or saving behavior.
Leave the existing draft PR and public Pro preview intact. Keep package
manifests and all bundled notices intact unless a future dependency is
reviewed first.
