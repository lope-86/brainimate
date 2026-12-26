# Drawing-first production v1

Owner approved “The Letter” and the drawing-first direction. Continue the existing
native editor; no required rig, desktop, paid service, subscription or extra account.

## Actual capability

The studio accepts `brainimate.drawing.v1` JSON with an original story, character/
environment references, licensing/provenance, native vector paths, pressure strokes
or original PNG/JPEG assets, independent cels/exposures, camera keys and audio cues.
It compiles these into existing normal layers/keyframes and native editable artwork.
Existing brushes, frame/timing tools, scenes, cameras, audio, exports, recovery and
PWA remain available. No replacement renderer, rig engine, hidden endpoint or model.

**The current application does not infer new artwork from arbitrary story text.**
An AI assistant can author a plan and draw artwork through these operations; the
included original film is assistant-authored vector cel art. Rendering its supplied
artwork is deterministic and works locally on iPhone/iPad without a desktop or
another account. Do not represent the included film as a general learned generator,
semantic image understanding, or production-quality certification.

## Assistant interface

Exports: `validateDrawingPlan`, `parseDrawingPlan`, `compileDrawingPlan` and
`DRAWING_CAPABILITIES` in `src/lib/drawing/plan.ts`; atomic data operations in
`src/lib/drawing/commands.ts`; revision/session guarded staging/Apply in
`src/lib/editor/drawing.ts`. Transport is explicit local JSON import/export.
There is no unauthenticated HTTP/WebSocket/eval bridge.

```json
{
  "protocol":"brainimate.drawing.v1",
  "title":"Original scene",
  "story":"A courier notices a letter.",
  "canvas":{"width":640,"height":360,"fps":24,"frames":240,"bg":"#fff8e8"},
  "credits":{"author":"AI assistant","method":"assistant-authored-vector","license":"MIT","notice":"Original artwork."},
  "references":[{"id":"courier","name":"Courier","notes":"Approved costume, proportions and palette.","palette":["#216b71"],"assets":[]}],
  "layers":[{"id":"actor","name":"Courier drawings","role":"character","cels":[
    {"id":"pose.1","at":0,"hold":240,"stage":"key","reference":"courier","label":"Intentional demonstration hold","art":[
      {"kind":"path","id":"coat","name":"Coat","d":"M 10 10 L 30 10 L 28 40 L 12 40 Z","fill":"#216b71","stroke":"#27303e","width":1}
    ]}
  ]}],
  "assets":[],"audio":[]
}
```

This small example is a static shape, not an anime-quality example. The actual
10-second multi-pose film plan is `static/examples/letter/letter.drawing.json`.

- Cels use integer native frames. `hold` is an explicit exposure; gaps compile to
  blank keys. Overlap/out-of-order exposures reject without partial edits.
- Stages: `key`, `breakdown`, `inbetween`, `cleanup`, `hold`. Native timing remains
  authoritative after manual edits; optional metadata does not override it.
- Path drawings contain SVG path data and solid hex fill/stroke/opacity; no scripts,
  URLs, filters or opaque executable markup. They become editable native curves.
- Pressure strokes contain `{x,y,pressure}` samples, size and colour; they reuse
  the same existing pressure brush outline/path fitting as human drawing.
- Images reference embedded original PNG/JPEG assets. Header/pixel/size checks run
  before decode. Their source bytes are retained, including unshown reference art.
- Camera instructions use existing Director shots/keys; data layer IDs are mapped
  to native layers. Unsupported tracking/missing targets/invalid keys reject.
- Audio references embedded local assets with kind/start/offset/duration/gain.
  Existing episode audio/sample clock/export handles synchronization. Speech is
  supplied as audio; text is not secretly sent to a voice-generation service.

`drawingCommands(base,commands,allowApprovedReplacement=false)` supports creating
layers/cels, drawing paths/strokes/images, copying/replacing cels, setting exposure
and adding references. A failed batch leaves its source unchanged. Approved cels
need explicit replacement permission; a separate candidate copy is the default.

## Safety, persistence and mobile use

Stage an isolated project and render it before applying. Apply checks document
identity, revision and file session, and is one native Undo group; newer edits win.
Cancellation returns no partial production. JSON/art/reference fields and source
assets survive native ZIP/recovery. Unknown/malformed cel metadata rejects rather
than quietly throwing away stored information. Old projects without these optional
fields continue through the unchanged native path.

The UI is available from Welcome, File menu, command palette and Image Sequence.
The Letter needs no drawing or rigging input to play/edit/download. Manual drawing
corrections remain optional. Browser project/video downloads and iOS Files behavior
use the existing fallback. A download-start message is not proof of a finished Files
write. New origins cannot access old-origin IndexedDB; transfer native files.

Current validation budgets:12MiB plan JSON,64 layers,2,000 cels,32,000 drawings,
500,000 drawing control samples,32MiB embedded media/32MP source pixels,100,000 native
ticks. These bounded prototype budgets are not unlimited film capacity. Browser
memory includes native objects, history, caches and GPU resources. No model weights
are downloaded. Native vector arc conversion is stored to millipixel precision;
original path data stays in the plan and PNG/JPEG originals are unchanged.

## The Letter provenance and limits

`scripts/letter-drawings.mjs` is an offline, original assistant-authored artwork
construction source. It emits ordinary portable plan data. It is not imported into
application source or required to play/edit/export. New productions can supply new
plan data without changing/rebuilding the app. This demonstration has120 independent
character cels on twos over240 output frames, separate environment/prop/shadow layers,
editable camera keys, mouth drawings, a short synthesized English line and original
noise-envelope effects. No rig layer, bitmap cutout deformation or protected artwork.

Source construction guides are exposed for contact/timing inspection, not an app rig
or a machine-learned pose detector. The illustration style is limited2D vector cel
art, with simplified hands/perspective and geometric contour interpolation. It does
not establish general anime generation or a professional acting/natural-motion PASS.
Normal-speed owner review remains the acceptance gate. Existing supplied-reference,
freeform drawing and optional rigs are preserved. Neural artwork generation entirely
on phone remains unimplemented/unbenchmarked; no mandatory desktop is introduced.

Original drawing/story/effects sources and the example are supplied under the project
MIT notice. `SPEECH_NOTICE.txt` records pre-rendered CMU Flite speech; no voice software
is distributed. Dependencies/fonts/Mediabunny remain under existing shipped notices.
