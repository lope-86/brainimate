# brainIMATE — sole-developer production milestones

The owner designated Codex sole developer after Dot's published handoff. Reuse the
existing engine, prior phases and verified improvements. No duplicate implementation,
new paid service, required account or main merge. Preserve approved branches/previews
and take native-data/visual comparisons at each milestone. The shared claim/result
record is `agent-coordination:docs/AGENT_HANDOFF.md`.

## Milestone 4B — Cinematic Director (completed; owner approved continuation)

Reuse Dot Pro `73cb5a9` and Director `0e957f9` on separate branch
`phase-4b-cinematic-director`, based on approved Pro `54b8866`.
Complete camera pan/zoom/roll/follow, wide/medium/close framing, camera keys/easing,
shot ranges/order/history, smooth transitions, scenery parallax, shake/impacts,
preview/cancellation, native persistence/exports and clear Apply/download guards.
Protect native actor/artwork and preserve the original no-camera output exactly.
Finish with full automated regression, production build, licenses, visual comparison,
review PR and separate preview. Request milestone acceptance before starting 4C.

## Milestone 4C — Scene and episode production (completed; owner approved 4D)

Build on existing layers, symbols/profiles, rigs, Director tracks and native project
I/O. Add scene/shot organization and a continuous multi-scene timeline, reusable
character/background/sequence assets, local dialogue/SFX/music tracks, basic editable
lip-sync timing, and individual/combined exports. Reuse browser audio and existing
export tools where supported; verify codec/format limits before promising them.
Target a continuous 15–30s multi-shot demo with synchronized audio and editable data.
Use targeted tests while developing; run full regression and native-data/visual/audio
checks at the milestone. Do not call it production quality from test counts.

## Milestone 4D — Reliability and optimization (completed; owner approved Phase 5)

Consolidate memory/processing budgets, cancellation/progress, autosave/recovery,
large-project/native round trips, older-feature regression and export checks across
4A–4C. Reuse current recovery engine; fix demonstrated failures rather than replace it.
Complete local recording/acoustic lip timing, source-linked synchronization, reliable
AAC-or-PCM MP4, windowed audio/lazy scenes/bounded output and recovery/load guards.
Record desktop/browser evidence and actual compatibility limits in PHASE_4D_RESULTS.md.
Defer the following physical checks until consolidated pre-release: perform one physical iPhone/iPad validation with exact device/iOS version,
PASS/FAIL/NOT TESTED per case, heat/memory, Files/Downloads, codec/audio and OS-kill
recovery evidence. Physical passes cannot be inferred from Chromium emulation.

## Milestone 5 — Local automation prototype (approved; stop before Phase 6)

The owner accepted 4D and approved the documented local/free design and prototype
on 2026-12-03. Follow PHASE_5_DESIGN.md and AUTOMATION_PROTOCOL.md: structured
script/command planning, editable storyboard, explicit cast, native source/Pro motion,
Director cameras, bound dialogue/acoustic cues and editable episode assembly.
The prototype uses deterministic rules/templates and no model inference. Preserve
manual correction and stage all output behind review, stale guards and native Undo.
Produce a 30–60s original-script demonstration and separate public review preview.
Stop at Phase 5 completion and request approval before Phase 6. Define
specific artist-controlled tasks, fallbacks, quality/evaluation samples, memory and
latency budgets, model/software/weight licenses and download sizes first. No paid API,
required account, large model download, GPU rental, hosted inference, or major compute
run without explicit approval. Preserve deterministic/manual workflows and originals.
Approval precedes implementation of this major phase and any expensive operation.

## Milestone 6 — Final release (explicit approval required)

Resolve acceptance failures, verify the complete license/source/font distribution,
repeat required release checks, consolidate device/perceptual/audio evidence, and
prepare versioned native examples, backups, release notes and reproducible build.
Request approval for release publication and any main merge; neither is automatic.

## Efficiency and spending

No sub-agents or parallel duplicate development. Read existing handoffs/code first.
Use focused tests during edits; one full regression round for each completed code
milestone, with affected reruns when new failures/changes justify them. Reuse successful
checks when inputs are unchanged. Avoid speculative research and repeated builds.
Normal local development uses existing dependencies and free compute. Stop before
paid operations, substantial model downloads/training or other unusually costly work.

Phase 4C owner approval was received on 2026-12-02. Sole developer Codex continues
from completed 4B `cea31a2` on `phase-4c-scene-episode-production`. 4C is complete (see PHASE_4C_RESULTS.md). The owner approved 4D on 2026-12-03,
continuing from `b7606af` on `phase-4d-production-reliability`. 4D is accepted. Phase 5 now continues from `c78e0b3` on
`phase-5-local-automation`. Stop at Phase 5 software completion for review and request
Phase 6 approval. Physical iPhone/iPad tests are deferred until Phase 6; no main
merge, final release, paid service or expensive model operation is implied.
