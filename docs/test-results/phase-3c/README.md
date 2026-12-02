# Phase 3C retained automated test evidence

Pre-edit baseline and final complete unit/type/build logs, all 13 final browser
suite outputs, initial license/archive packaging and anonymous HTTPS byte checks.
Browser tests ran sequentially against fresh local dev/static production servers
with existing developer Chromium/Playwright; these are not physical iPhone results.
All final commands exited zero. Intermediate harness failures and visual limitations
are described in ../../PHASE_3C_RESULTS.md. Temporary artifact paths identify files
in the execution workspace; source/scripts and summary are committed.

Commands: pnpm test; pnpm check; pnpm build; each scripts/*regression.mjs and
scripts/production-*-smoke.mjs with BASE_URL and existing PLAYWRIGHT_MODULE;
pnpm package:anime-motion. The initial archive was read back against all 133 build
files and per-file SHA256SUMS; later packaging refreshes documentation only.
