# Phase 6 release candidate — implementation boundary

Approved base: Phase 5 82017ae. Sole developer Codex. The owner personally watched
and approved Phase 5 demonstration quality. This records visual acceptance, not a
physical iPhone/iPad installation, microphone, export or long-session PASS.

Prepare RC1 on phase-6-release-candidate, preserving earlier refs/previews/archives.
No main merge/final release, paid service, new package/model or engine replacement.
Stop ready for the owner's consolidated physical device test and await results.

- Retain native animation/automation. Add original maskable/Apple PNG icons, matching
  startup screens, manifest identity/scope/standalone metadata and install guidance.
  iOS installation uses Safari Share → Add to Home Screen, never a required account.
  Fullscreen/status bar/splash behavior stays subject to iOS and physical testing.
- Cache the app shell/fonts/small welcome examples, not every movie/project fixture.
  Load larger examples on demand with bounded runtime cache. Cache misses/quota
  failures must not break normal online operation or delete project/recovery data.
- Keep update activation explicit, preserve an older shell for open work, and block
  user-requested update reload while current work is unsaved. Show offline/install/
  update/storage status without inferring physical installation from emulation.
- Use transient dirty invalidation notifications to request/coalesce stage frames;
  remove display-refresh polling at idle. Pause playback on backgrounding, retain
  source timing and handle audio/scene buffering without premature resume.
- Reuse native exports with stall detection, bounded cleanup/progress and optional
  foreground screen wake lock where supported. Never silently omit audio. Test a
  longer repeated native episode and actual codecs without claiming Safari results.
- Verify recording cleanup/background stop, checkpoint/crash recovery, immutable
  source/media/project round trips and downloadable recovery backups. Browser
  storage is best-effort; an explicit completed native download remains important.
- Run targeted checks during work and full regression/check/build/license/browser
  validation at RC completion. Preserve the approved demo bytes and native art/keys.
  Provide one simple local checklist/report page and Markdown checklist, with all
  physical results initially NOT TESTED. Publish a separate login-free HTTPS RC.
