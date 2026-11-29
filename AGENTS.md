# Development instructions

## Product scope
Build on the existing brainIMATE vector drawing and 2D animation engine, preserving its project format and existing working functionality. Phase 1 targets iPhone Safari first and responsive iPad support second. No AI or external agent integration in this phase.

## Cost and licensing
- No paid APIs, required accounts, subscriptions, cloud storage, or paid build/runtime services.
- Keep project data and rendering local to the browser. Prefer static hosting with a free tier and no billable overages.
- Preserve the upstream LICENSE, copyright, and THIRD_PARTY_LICENSES notices. Audit direct and transitive dependencies and bundled assets before adding or distributing them.
- Prefer MIT, BSD, Apache-2.0 and appropriately licensed fonts. The existing mediabunny video exporter is listed as MPL-2.0 (file-level copyleft); review its obligations and alternatives before release. Do not introduce additional copyleft dependencies without approval. Do not remove working export functionality during the baseline audit.
- Keep the original main branch intact until changes pass review.

## Phase 1 workflow
1. Install with `pnpm install --frozen-lockfile` on Node 20+; record tool versions and any failures. Run `pnpm test`, `pnpm check`, and `pnpm build` before edits.
2. Audit existing touch/pointer handling, tablet preferences, viewport layout, canvas scaling, timeline, file download fallback and export codecs. Avoid replacing the existing animation engine.
3. Make mobile controls accessible without keyboard shortcuts; prioritize drawing, selection, undo/redo, layers, frame/keyframe creation, play/pause, onion skin, text, import, save and export. Keep panels collapsible, account for safe areas and screen rotation, preserve usable drawing space. Do not change desktop behavior unnecessarily.
4. Preserve existing text editing, tweening, rigging and reusable symbols. Audio/video import and more advanced animation features are future gaps to evaluate; do not advertise unverified functionality.
5. Test on actual iPhone Safari where possible. Record device/browser and each PASS/FAIL/NOT TESTED result. Verify freehand drawing, touch gestures, layers, onion skin toggle, playback, text, rig/keyframes, reload/autosave, project file export/import round-trip, and a playable 5-second video export. Check MP4 support rather than assuming it; document fallback formats and failures.
6. Re-run automated checks after edits. Commit small changes with clear descriptions. Do not merge or deploy until the baseline and changed features have been reviewed.

## Completion criteria
A user can create and edit a simple animated scene, reopen a saved project, and export a playable clip on iPhone Safari without paying or signing in. Actual device tests must not be described as passed unless performed. Report remaining limitations, including any unsupported codecs or storage risks.
