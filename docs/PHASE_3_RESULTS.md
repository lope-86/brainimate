# Phase 3 — experimental local in-between generation

Historical implementation record follows. On 2026-12-02 the user reported physical
iPhone results: **basic motion PASS; imported anime images PASS; complex character
poses FAIL (alignment rejected); dissolve FAIL for visual quality (ghosting)**.
These four results are user-reported, not independently observed. Exact device,
iOS/Safari version, build and artwork were not supplied. They do not establish
passes for unnamed features. [Phase 3B](PHASE_3B_RESULTS.md) addresses this feedback;
its new flow, scrolling and speed changes still require physical retesting.

Continues the completed Phase 2B commit
`24739735738e9e06328fb70f0bb850ef037e6091` on separate branch
`phase-3-local-interpolation`. Main and the Phase 1/2 development branches are not
merged or overwritten. The engine, project v1 format, original assets, prior docs,
test records and licensing safeguards remain intact.

## Delivered prototype

Images and File → Import expose **Local in-betweens…**. Choose a PNG/JPEG sequence,
adjacent pair range, 1–8 in-betweens per pair (24 outputs maximum), Fast 256px or
Clear 512px generated detail, movement range and duration policy. Generation runs
locally in a cancellable worker. Preview sources and generated frames with step,
scrub, play/pause and scene-rate or slow inspection. Review is required before Apply.

Aligned motion conservatively estimates whole-image translation, preserving rigid
geometry rather than bending facial parts. Uncertain matches are rejected. Dissolve
is an explicitly labeled comparison that can ghost. Neither mode guarantees natural
movement, anatomy or identity. See [investigation and technical limits](PHASE_3_INTERPOLATION_RESEARCH.md).

Applying creates a new normal image-sequence layer above the source and hides the
source. Original image bytes, source keyframes/holds, parent, other layers and FPS
remain. One Undo restores the prior document; Redo restores the result. Generated
PNGs use existing save/open/export paths. Changing the document, undoing an edit,
opening another project or changing generation settings invalidates an old preview.
Cancel/error/close cannot apply a partial result or late worker output.

Keep duration preserves source endpoint times and total sequence length; it needs
enough held ticks. Extend adds generated ticks after original holds and only extends
the result sequence. Original holds can cause pauses, and unrelated layers are not
retimed. Generated detail is bounded and can be visibly less sharp than the retained
sources. This initial prototype supports single-image keys only, not composite
artwork, changed poses, local warps, tweens, rig bindings or layer outlines.

## Physical feedback

The user reports **Phase 2B retest passes (unspecified group)**. Exact checks, count,
device, build and iOS/Safari versions were not supplied. The aggregate record was
added to PHASE_2B_RESULTS.md without converting individual unverified checks to PASS.
At the original Phase 3 completion no physical iPhone results were available. The
four subsequent user-reported results are recorded at the top of this file; new
Phase 3B testing remains unverified. Use [the device checklist](PHASE_3_IPHONE_TEST.md).

## Validation

Linux, Node 24.22.3, Corepack pnpm 10.34.4; existing Chromium/Playwright developer
tools. No application/test dependency was added. Baseline before application edits:
**488 tests / 69 files PASS**, type check **0 errors / 0 warnings**, production build
PASS. Final automated results follow.

| Check | Result |
| --- | --- |
| Final full unit suite | PASS: **508 tests / 72 files**, including all 488 prior tests |
| Final type check | PASS: **0 errors / 0 warnings** |
| Final production build | PASS: static adapter completed, including separately compiled module worker |
| Targeted new unit tests | PASS: 20 tests / 3 files; algorithm, face/shape rejection, timing, history, stale revision/session, budgets and cancellation |
| Real worker browser regression | PASS: 2 pairs/6 outputs, preview/review/playback, six viewports, apply/Undo/Redo, exact original data and full save/reopen round trip |
| Cancellation/staleness/errors | PASS: delayed worker cancellation ignores late completion; newer edit blocks Apply; undecodable source pixels report an error rather than generating blank images |
| Synthetic quality | PASS within fixture scope: rigid midpoint MSE 0 versus dissolve 405.775; expression change rejected; dissolve visibly duplicates mouth; stretched face/opposing motion rejected |
| 512px working preview | Generated successfully; one observed Chromium wall time 872ms. This is not an iPhone benchmark or a general speed guarantee |
| Earlier mobile/recovery regression | PASS: two-finger stage safety, timeline scrolling/edit/cancel and 20 real IndexedDB cleanup/snapshot interleavings plus cross-tab cleanup |
| Earlier sequence/export regression | PASS: PNG/JPEG import/order/holds/history/alpha/save reopen, five viewports; actual MP4/WebM 64×64 / 0.25s playback/motion and GIF generation |
| Earlier Phase 2B regression | PASS: pinned 44px Onion Skin across six viewports, .brainimate/.ZIP/.brainimate.zip picker round trips with exact source data, invalid ZIP safety and accurate save/export feedback |
| Fresh compiled production smoke | PASS: actual compiled worker generation, review/apply/Undo/Redo, saved source bytes and generated PNG/timing/layers, direct ZIP reopen, mobile controls, existing export formats and license/demo endpoints; no page errors or external requests |
| Licensing / portable archive | PASS: 17 bundled packages covered by 26 notices, 19 fonts / six OFLs and matching Mediabunny source verified; archive SHA256 and all 98 static files read back against build, Phase 3 records/image exact |
| Physical iPhone Safari | NOT TESTED; quality, thermal/memory behavior, accessibility, downloads and real-artwork motion need user testing |

![Synthetic rigid-motion and expression/ghosting comparison](phase-3-quality.png)

## Reproduction and portable build

```sh
pnpm test
pnpm check
pnpm build
pnpm package:interpolation
# Optional browser checks with an already-installed Playwright module:
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/interpolation-regression.mjs
BASE_URL=http://127.0.0.1:3005 PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/production-interpolation-smoke.mjs
```

The checksum-verified portable archive is
`artifacts/brainimate-phase-3-iphone-test.zip`, containing the static site, licensing,
matching Mediabunny source, demos and test/research records. Prior package names are
preserved. Browser logs/screenshots and full check logs are kept in ignored
`artifacts/phase-3-validation/`.

A separate login-free experimental HTTPS preview is prepared from this verified
build; stable Phase 2B and Phase 1.1 previews remain unchanged. Anyone with the
anonymous URL can access application code and bundled demos. The app keeps artwork
processing/browser storage local; project data is not uploaded. Different preview
origins have separate browser storage; transfer a downloaded project explicitly.

Phase 3 preview target: https://brainimate-phase-3.gwolajuh863.chatgpt.site/editor.
The publication receipt and anonymous HTTPS verification are recorded separately
from the application source commit; this target alone does not establish deployment.
