# Phase 2A physical iPhone test record

## Prior user report

On 2026-12-01 the user reports **five core physical iPhone tests passed** for the
prior work. This is an aggregate **USER-REPORTED PASS (5 unnamed checks)**, not an
independently observed run. The names of those five tests, device model, build SHA,
and exact iOS/Safari/app version were not supplied. The follow-up answer was:
“I’m not running the latest version, but the second latest version on my iPhone.”
It does not identify which version number or whether this means iOS or the app.
No individual checklist row is marked passed on that basis; no Phase 2A feature
has been reported tested on a physical iPhone. Earlier dated records are retained.

Follow-up, 2026-12-01: the Phase 2B request reports mobile onion-control, Safari
project-file selection, ZIP naming and download-feedback issues. See the
[Phase 2B fixes and physical retest checklist](PHASE_2B_RESULTS.md). This does not
promote any of the historical unnamed checks to an individual PASS.

## Prepare and open

Use Node 20+ and pnpm 10 with the committed lockfile. Run `pnpm test`, `pnpm check`,
`pnpm build`, then `pnpm package:image-animation`. The last command creates
`artifacts/brainimate-phase-2a-iphone-test.zip` with static `site/`, checksums,
notices, matching exporter source, and these test instructions. It does not upload.
Serve the static `site/` directory and open `/editor`, then tap **Images** in the
scrollable top toolbar (also File → Import → Image sequence animation).

For free local testing without publishing, run the built repository on a computer
on the same Wi-Fi with `pnpm preview --host 0.0.0.0 --port 3000 --strictPort`, and
open `http://<computer-LAN-IP>:3000/editor` in iPhone Safari. Keep the computer
running and allow port 3000 through its local firewall. The portable ZIP can also
use a static server with clean-URL support (`/editor` maps to `editor.html`).
This is HTTP: drawing,
Files selection and project downloads can be checked, but it does not establish
HTTPS-only API behavior, service-worker support or secure-context video encoding.
For full HTTPS testing, use an approved public static preview, or a locally trusted
TLS certificate (for example an existing mkcert setup). Installing a local CA on
iPhone requires Settings → General → About → Certificate Trust Settings; only trust
a CA that you control. No tunneling service, account or certificate utility is
required by the application. Do not publish the build without the user's approval.

With an approved hosted build, download `/examples/image-sequence.zip` and unzip it
in Files. The three PNGs are original generated test artwork. Pick them together in
any order: numerical order should be `art1.png`, `art2.png`, `art10.png`. Transparent
corners and a moving blue ball make sequencing and alpha easy to inspect. The
README inside the ZIP gives expected timing. Add your own JPEG and mixed-size
PNG samples; save a copy of valuable artwork and download projects regularly.

## Physical checks (all NOT TESTED for Phase 2A)

| Check | Expected result | Result |
| --- | --- | --- |
| Anonymous HTTPS opening | `/editor` opens without login, account, payment or authentication screen. Record URL/build SHA/device/iOS/Safari version. | NOT TESTED |
| Files batch picker | Choose three PNGs and a JPEG in one selection; selection/cancel/reselect works. | NOT TESTED |
| Photos batch picker | Pick several supported JPEG/PNG photos. If Safari supplies HEIC, record rejection and use exported JPEG copies in Files. No HEIC conversion is implemented. | NOT TESTED |
| Ordering and pending edits | Numerical filename order; Earlier/Later, Remove and Sort work; editor document is unchanged until Place. | NOT TESTED |
| Default timing | At 24 scene FPS, three drawings at 12 artwork FPS have holds 2/2/2, length 6 scene frames (0.25s). | NOT TESTED |
| 12/24/30 rates | Create new batches at each supported artwork rate. Read any global scene-FPS change warning; undo restores the previous rate. At 30 scene FPS, 12 artwork FPS alternates holds 3/2. | NOT TESTED |
| Holds and editing | Change individual holds, move, duplicate and delete; holds travel with artwork. Undo/redo all edits. Deleting the final frame leaves a blank drawing layer; Undo restores it. | NOT TESTED |
| Playback | Play/pause, loop, previous/next artwork and ±1 scene-frame work. Preview scene uses the existing engine. | NOT TESTED |
| Onion and transparency | Sequence comparison shows adjacent artwork ghosts including opaque JPEGs while paused. Main-stage onion uses existing settings; transparent corners show background. Full opaque images may cover stage ghosts. | NOT TESTED |
| Quality and placement | Mixed native dimensions remain intact; Fit scales their presentation only. Uncheck Fit to center at native size; large images can crop. Output resolution may scale or crop exports. | NOT TESTED |
| Save/reopen/recovery | Download project, reopen from Files, compare originals, all layers and holds. Edit while saving, retry/cancel saves and test reload recovery. | NOT TESTED |
| Existing export formats | Test available MP4/WebM/GIF/PNG sequence with imported artwork; play actual downloaded video in Safari/Files/Photos where supported. Record capability notes and dimensions. | NOT TESTED |
| Limits/cancel | Over-limit/corrupt/unsupported sources show errors; valid images remain reviewable. Cancel/Close discards pending work, not completed edits. Use small batches before full camera-resolution photos. | NOT TESTED |
| Memory/rotation | Portrait/landscape, keyboard, browser bars, background/return, larger batches and storage warnings. Record any tab termination rather than treating the budgets as a guarantee. | NOT TESTED |
| Existing engine | Retest drawing, gestures, text, rigs, symbols, tweens, layers, timeline editing and file imports; retain earlier acceptance records. | NOT TESTED |

Report each result with a build SHA, device/iOS version, sample count/dimensions,
steps and exact error text. Do not infer success from desktop or emulated tests.
