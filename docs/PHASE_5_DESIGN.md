# Phase 5 — local automation design (v1 prototype)

Approved base: Phase 4D c78e0b3. Sole developer Codex. Zero additional packages,
models, downloads, accounts, paid APIs or hosted inference. Preserve the existing
native animation, Pro motion, Director, episode, audio, history and recovery engines.
The owner approved Phase 5 and a separate public preview; stop before Phase 6.

## Pipeline

1. Import/use an editable native source project. A bounded source catalog lists
   scenes, rigs and source audio. Explicit character aliases bind names to a rig in
   each source scene; no image identity inference or automatic recoloring.
2. Parse a structured script into a versioned plan. Supported lines: TITLE, SCENE,
   SOURCE, MOTION, ACTOR, CAMERA, TRANSITION and SPEAKER: dialogue. Unknown syntax
   reports a line error. Script text, source IDs, cast and timing remain editable.
3. Plain-language commands edit a copy of the plan: add/delete/reorder a scene, set
   duration/camera, or have a named actor walk/run/jump/hold. Unsupported language
   reports an error; the plan is unchanged. This is constrained English parsing,
   not an LLM, general script comprehension or semantic choreography synthesis.
4. Validate limits and explicit source/cast/audio references, then compile an
   isolated draft. Reuse authored source keys or hold them; walk/run/jump use the
   existing Pro generator on the selected source rig. Other actors hold. Source
   choreography is reused, never replaced by unverified generated anatomy.
5. Camera presets produce native editable Director keys/tracking and cut/move/dip
   transitions within a scene. Episode scene boundaries cut; no new dissolve ghosts.
6. Match explicitly bound recorded/imported dialogue to script lines, schedule clips
   sequentially, optionally extend scene duration, and reuse Phase 4D local acoustic
   mouth cues. No automatic transcription, phonemes or runtime voice generation.
   Missing recordings remain explicit warnings; text is not silently treated as speech.
7. Preview/inspect storyboard and native animation/audio. Explicit reviewed Apply is
   one native Undo step, guarded against newer edits and symbol sessions. Cancellation
   returns no partial project. Manual Episode/Pro/Director/native editing remains.
8. Native projects retain plan/script/cast, source templates in the existing episode
   library and original audio bytes. Reopening can restore the planning workspace.
   Recompilation stages a fresh draft; it never silently overwrites manual corrections.

## Public automation contract

`brainimate.automation.v1` is a data-only, bounded JSON plan/catalog/capabilities
interface. The UI imports/exports plans; TypeScript exposes validate/compile helpers.
Future assistants may generate that JSON for review. No eval, arbitrary file/URL
fetch, postMessage listener, exposed remote-control endpoint, credentials or automatic
application of external instructions. External transport/consent and general AI
planning are future work, not represented as integrated assistants.

## Budgets and acceptance

At most 8 source templates, 24 scenes, 48 dialogue lines, 300 seconds, 16k script
characters and 64k plan JSON; existing 32 MiB audio, 8 million decoded-sample and
64 MiB output limits remain. Procedural new motion is limited to the existing
1–10s/600-key Pro budget. One preview renderer, windowed playback and cancellable
progress reuse Phase 4D. Limits do not prove Safari heap or five-minute HD safety.

Original-script target: 42 seconds /7 scenes, one approved cast/background, source
fight keys plus existing walk/jump motions, native cinematic cameras and locally
prepared spoken lines/music/effects. Use the same parser/compiler as user scripts.
Inspect visual/audio output and native editability; do not certify production quality
from tests. Run targeted tests during edits and full regression/check/build/license
checks at completion. Physical iPhone/iPad tests are deferred until Phase 6.

## Additional AI requirements (not installed)

General free-form script interpretation needs a separately evaluated planner/model;
novel choreography needs motion/occlusion/consistency evaluation beyond authored takes;
phoneme timing needs verified local alignment/ASR; natural voices need a licensed local
TTS engine/voice. Any model proposal must first specify software/weight/data licenses,
actual download size, device RAM/latency, quality cases and a manual fallback. No paid
API, large download, GPU rental or costly run is authorized without further approval.
