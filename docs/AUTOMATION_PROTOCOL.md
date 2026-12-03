# brainIMATE automation v1

Local TypeScript API: `catalogOf(doc)`, `parseScript(text,source,cast)`,
`editInstructions(plan,text,source)`, `validatePlan(value)`, `parsePlan(json)`,
`compilePlan(doc,catalog,plan,dialogueBindings,signal,onprogress)` and guarded
`applyAutomation(doc,request)`. These adapt the existing native engine.

Download the data-only capabilities/catalog using **Automation studio → Download
automation contract**. It includes current source and rig IDs; it contains no tokens,
private filesystem paths or network endpoint. Download/import a plan JSON to exchange
instructions with a future assistant. Import only stages a plan: validation, generation,
review and explicit Apply remain separate. There is no running external assistant,
HTTP/WebSocket/postMessage control bridge, eval, URL execution or model inference.

A complete minimal plan looks like this (replace source/rig IDs from the catalog):

```json
{
  "protocol": "brainimate.automation.v1",
  "title": "Evening watch",
  "script": "SCENE: Gate\nAki: Ready?",
  "fps": 24,
  "fitDialogue": true,
  "cast": [{"name":"Aki","source":"source-id","rig":"rig-id"}],
  "scenes": [{
    "id":"recipe-1","name":"Gate","source":"source-id","seconds":6,
    "motion":"walk","motionSeconds":3,"actor":"Aki","camera":"track",
    "transition":"move",
    "lines":[{"id":"line-1","speaker":"Aki","text":"Ready?"}]
  }]
}
```

IDs are bounded letters/numbers/underscore/dot/colon/hyphen. Recipe and dialogue IDs
must be unique. Dialogue `at` is optional scene-relative seconds; otherwise speech
is placed sequentially from 0.5s with 0.3s gaps. Explicit overlapping lines are
rejected. A file binding contains `{line,text,asset,seconds}` and references local
imported audio only. The compiler measures real PCM duration, fits scene holds when
enabled, and rejects changed text until the recording is reviewed/rebound. No audio
is invented from text. Source SFX and available episode music retain original bytes.

Sources are complete editable native scene templates. `source` reuses original keys;
`hold` freezes the first pose. Walk/run/jump reuse the mapped source character and
existing Pro solver, with optional 1–10s motion then a held ending. Other actors hold.
No identity transfer, arbitrary fight construction or learned motion is implied.
Camera presets create native keys; `source` preserves authored cameras. Move/dip/cut
operate within a scene; episode boundaries cut. Every result remains editable.

Supported English edits (one per line; a trailing period is optional):

- `Add scene "After dawn" for 6 seconds`
- `Set scene 2 to 8 seconds`
- `Make scene 2 a close shot` (wide/medium/close/tracking/source)
- `Have Aki walk in scene 2` (walk/run/jump/hold/reuse)
- `Move scene 2 before scene 1`
- `Delete scene 3`

A command batch is atomic: unsupported/missing/oversized instructions leave the
original plan unchanged. Character names must map explicitly in the chosen source.
Limits: 8 source templates, 24 scenes, 48 lines, five minutes, 16k script characters,
64k plan JSON, native media/Pro/episode budgets. Cancellation returns no partial result.

Native projects preserve plan/script/cast/bindings and original source snapshots in
the episode library. Existing scene edits stay authoritative. Recompilation creates
an isolated new draft from source templates; Apply is one guarded Undo step. Source
library deletion can make planning sources unavailable while native scenes remain
editable; choose/reload a source rather than discarding the project.

Future assistants must use the same validation/budgets and explicit user review.
Transport authentication, consent, model/weight licenses, model size and device
benchmarks require a separate design; this contract does not authorize paid APIs or
large downloads. See PHASE_5_DESIGN.md for the actual non-model prototype scope.
