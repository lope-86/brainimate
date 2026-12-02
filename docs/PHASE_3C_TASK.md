# Phase 3C — Advanced anime motion and reliable scene workflow

Continue from Phase 3B on this branch, derived from phase-3-local-interpolation. Preserve the tested build and prior features. Do not merge into main or replace the engine wholesale.

## User-reported physical iPhone tests (Dec 1, 2026 Eastern)
- Built-in red/green limb demo: visually smooth, PASS.
- Ordinary anime import, including new white-border PNGs: rejected by flat/transparent border check, FAIL.
- Prepared square-canvas anime project: Local pose flow Experimental, 3 in-betweens, Extend result; generated preview visually clean, PASS for this pair only.
- Apply result layer and main timeline playback: smooth, PASS by user report.
- Save action and MP4 export: user reports video plays and matches preview; saved project reopening and original asset integrity not independently verified.
- App exited before applying preview; reopening did not recover the session. Investigate committed edits separately from intentionally transient preview.
- Opening/reopening dialogs or projects reset settings; repeated timing and alignment warnings. Mobile settings were eventually accessible.

## Implementation sequence
1. Reproduce import border mismatch: square art on non-square scene, transform, alpha and sampling. Implement safe opt-in normalization/padding or foreground/background handling, preserve original assets, improve diagnostic messages. Test plain, transparent and detailed backgrounds; reject uncertain motion explicitly, never silently dissolve.
2. Test actual save/reopen and abrupt-exit recovery; distinguish committed edits from transient previews; expose recovery status. Add Safari regression cases.
3. Prototype motion-aware support for larger pose changes, limb overlaps, occlusion and facial consistency. Start with controlled fixtures then walking/running/action. Preserve previous rigid and flow methods. Do not claim semantic reconstruction or arbitrary fight animation without evidence.
4. Multi-keyframe workflow: 3–5 keyframes, preview and generation, timing, cancellation, export and iPhone memory checks. Initial target: a 3–5 second continuous scene, not a slideshow.
5. Improve settings UX: safe defaults or retained session preferences, explain insufficient timing gaps, retain Strict matching and explicit quality review, accessible mobile controls and adjustable playback speed.

## Acceptance
Run all existing regression tests and add independent midpoint and realistic anime fixtures. Check ghosting, double limbs, faces, discontinuities and background defects; test actual exported video playback and saved project reopening. Report desktop results separately from physical iPhone tests. Keep local processing free, no account, paid API or artwork upload by default. Verify permissive licenses for any new code, dependencies, assets and model weights; flag restrictions for approval. Deliver an updated login-free preview and physical iPhone retest checklist; preserve current working preview until verified. No physical test may be marked passed without actual user confirmation.

Status: ordered implementation and automated regressions completed. See PHASE_3C_RESULTS.md for evidence, visual limitations and pending physical iPhone acceptance; PHASE_3C_IPHONE_TEST.md contains the retest checklist.
