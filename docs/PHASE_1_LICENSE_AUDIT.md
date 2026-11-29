# Phase 1 cost and license audit

Phase 1.1 now packages the full notices, font licenses and matching Mediabunny source.
See the Phase 1.1 update at the end; the release blockers below record the baseline.

Audit date: 2026-11-29. Source baseline: `73937e0` on `phase-1-mobile`.
This audit records the existing locked dependency graph and bundled assets. It
does not add dependencies, change licenses, package release notices, or authorize
deployment. Preserve the upstream `LICENSE`, copyright, and
`THIRD_PARTY_LICENSES` file.

## Zero-cost architecture

The inspected app draws, animates, renders exports, and reads project files in
the browser. Preferences use localStorage; autosaves and recent files use
IndexedDB. No required paid API, subscription, account, backend, cloud project
storage, or AI integration was found in the inspected source. Optional funding
links in package metadata do not make those packages paid dependencies.

The baseline app shell requested interface fonts from `fonts.googleapis.com`
and `fonts.gstatic.com`. Phase 1 removes those links from `src/app.html` and
uses local `@font-face` declarations in `src/app.css`, referencing the existing
bundled WOFF files also used for document text. The interface therefore no
longer requires Google Fonts requests. The service worker retains handling for
the old Google Fonts cache; that handling alone does not initiate requests.
Font license and redistribution obligations still apply to the local files.

The existing deployment workflow targets GitHub Pages. No hosting, paid build
service, or new account was configured during this audit. Confirm any eventual
hosting/build configuration remains within a free allowance without billable
overages before enabling it; a workflow file alone does not establish that.

## Dependency coverage

Package names, versions, and declared licenses were read from installed
`package.json` files and compared with `package.json`, `pnpm-lock.yaml`, and the
existing notices. Counts deduplicate by package name and version, including both
development and runtime packages:

| Installed graph inspected | Packages | MIT | Apache-2.0 | OFL-1.1 | MPL-2.0 | ISC | BSD-3-Clause |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Initial Linux installation | 116 | 96 | 7 | 6 | 3 | 3 | 1 |
| Expanded installation including optional platform packages | 187 | 157 | 7 | 6 | 13 | 3 | 1 |

The expanded graph was present after installation with optional platform
packages forced. No package with unknown, GPL, or AGPL license metadata was
found in either inspected set. These are metadata results, not an independent
review of every upstream source file or embedded component. Other platforms'
package metadata was inspected when installed; only the Linux environment ran
the app's automated checks. This audit does not establish iPhone Safari or
other operating-system compatibility.

### Direct runtime dependencies

All 14 direct runtime dependencies are already named in `THIRD_PARTY_LICENSES`:

| Package | Locked version | Declared license | Purpose |
| --- | --- | --- | --- |
| bezier-easing | 3.2.0 | MIT | Tween easing |
| bezier-js | 6.1.4 | MIT | Curve geometry |
| browser-fs-access | 0.38.0 | Apache-2.0 | Local file pickers and download fallback |
| fflate | 0.8.3 | MIT | Project and image archive formats |
| fit-curve | 0.2.0 | MIT | Freehand curve fitting |
| gifenc | 1.0.3 | MIT | GIF export |
| idb-keyval | 6.3.0 | Apache-2.0 | Browser storage |
| immer | 11.1.21 | MIT | Undo/redo patches |
| mediabunny | 1.61.3 | MPL-2.0 | MP4/WebM export |
| opentype.js | 2.0.0 | MIT | Font parsing and text outlines |
| paper | 0.12.18 | MIT | Path boolean operations |
| perfect-freehand | 1.2.3 | MIT | Brush/eraser outlines |
| svg-pathdata | 9.0.0 | MIT | SVG path parsing |
| tinykeys | 4.0.1 | MIT | Keyboard shortcuts |

Mediabunny's locked transitives are `@types/dom-mediacapture-transform@0.1.12`
and `@types/dom-webcodecs@0.1.13`, both MIT declarations used for types. The
other direct runtime dependencies have no dependency entries in the locked
snapshots. Framework/runtime code can also enter the browser bundle from
packages listed under `devDependencies`, such as Svelte and SvelteKit; release
notices must follow the final shipped bundle, not just the manifest category.

### Existing build dependencies with MPL declarations

`lightningcss@1.32.0` and its optional platform binaries declare MPL-2.0. The
initial Linux graph included its Linux x64 GNU binary; the expanded graph
included eleven platform binaries. These are existing transitive build tools
under Tailwind/Vite, not newly introduced copyleft dependencies. They are not
expected to be browser runtime code. Review their notices and source
availability requirements if distributing tooling, native binaries, or a
developer environment. Building CSS with them is distinct from distributing
those tools; inspect the actual release contents before deciding scope.

The other inspected declared licenses were MIT, Apache-2.0, ISC,
BSD-3-Clause, and the font licenses below. A package license label alone is not
a substitute for retaining the applicable full texts and upstream notices.

## Bundled fonts and other assets

The 19 WOFF files in `static/fonts` were compared by SHA-256 with the installed
Fontsource 5.3.0 Latin-subset files. All 19 matched exactly; none was modified
in this audit.

| Font family | Fontsource package version | Declared license | Copyright in existing notices |
| --- | --- | --- | --- |
| Inter | 5.3.0 | OFL-1.1 | 2016 The Inter Project Authors |
| Instrument Serif | 5.3.0 | OFL-1.1 | 2022 The Instrument Serif Project Authors |
| JetBrains Mono | 5.3.0 | OFL-1.1 | 2020 The JetBrains Mono Project Authors |
| Lora | 5.3.0 | OFL-1.1 | 2011 The Lora Project Authors; Reserved Font Name "Lora" |
| Poppins | 5.3.0 | OFL-1.1 | 2020 The Poppins Project Authors |
| Bebas Neue | 5.3.0 | OFL-1.1 | 2019 The Bebas Neue Project Authors |

The installed Fontsource packages contain full OFL notices. OFL condition 2
requires the copyright notice and license to accompany redistributed fonts;
condition 3 addresses Reserved Font Names for modified versions. Preserve the
exact package notices rather than treating this table as the full notice.

Other upstream assets include example projects and previews, the screenshot,
OG image, logos, and inline SVG icons. No separate per-asset provenance notices
were found in the inspected files. They remain unmodified under the existing
repository context; independent asset authorship was not verified. Recheck
provenance before incorporating outside artwork or asserting new rights.

## Mediabunny review before release

Keep the existing working exporter during Phase 1. Mediabunny's installed
package contains its TypeScript `src/` directory, copyright/MPL banners, and
the complete MPL-2.0 license. The baseline generated JavaScript retained an MPL
banner. That banner alone does not establish that all release obligations have
been satisfied.

The relevant installed license sections are:

- **3.1:** distribute covered source under MPL and tell recipients how to
  obtain the license.
- **3.2:** when distributing executable form, also make the covered source
  available and inform recipients how they can obtain it by reasonable means
  in a timely manner, at no more than distribution cost.
- **3.3:** a larger work may use other terms while satisfying MPL obligations
  for the covered software.
- **3.4:** retain the substance of applicable license and copyright notices.

A concrete release approach is to preserve all Mediabunny notices, ship
MPL-2.0, and provide an accessible source-availability notice tied to the exact
distributed version and any modifications. The installed 1.61.3 source is
already available for preparing that artifact. Review the exact license and
final packaging rather than interpreting MPL as requiring every separate app
file to change license. This audit is an engineering record, not legal advice.

If an alternative is later required, native `MediaRecorder` is a dependency-free
option to evaluate, but it needs MIME support checks and does not automatically
preserve deterministic per-frame export. A permissively licensed WebCodecs
muxer would require a fresh dependency/license audit and export parity tests.
Neither alternative has been implemented or verified. Retaining Mediabunny
with the appropriate notices and source availability is the smallest path
that preserves current MP4/WebM functionality.

## Release blockers and follow-up

No full license/source packaging was added by this audit. Before publishing or
distributing a new release:

1. Include accessible copies of the upstream MIT license, applicable dependency
   license texts/notices, and the six full Fontsource OFL notices in the actual
   distributed artifact. `THIRD_PARTY_LICENSES` currently points to
   `node_modules`, which is absent from the static build. `static/` currently
   has no complete license-text collection.
2. Add a clear, version-specific Mediabunny source-availability notice and make
   the matching covered source available. Preserve its MPL/copyright notices
   and review changes to any covered files.
3. Check the final generated bundle and asset list for runtime/transitive
   components and embedded notices. Inspect Apache NOTICE files where present;
   do not assume the direct-dependency list is sufficient.
4. Reconcile any package updates, newly installed platforms, or new artwork
   against this dated audit. Review build-tool obligations separately if the
   developer tooling itself will be distributed.
5. Keep deployment disabled until baseline and changed features have been
   reviewed, and verify that eventual hosting/build settings remain zero-cost.

No merge, deployment, paid service activation, or new dependency is authorized
by completion of this document.

## Phase 1.1 packaging update (2026-11-29)

The blockers above describe the original Phase 1 baseline. Phase 1.1 now includes
`static/licenses/index.html`, the application's full MIT text, a full combined
third-party notice, all six complete font OFL/copyright/Reserved Font Name notices,
and a version-specific source-availability notice. The complete matching, unmodified
Mediabunny 1.61.3 TypeScript source, LICENSE, package metadata and README accompany
the static build in `mediabunny-1.61.3-source.zip`. Its SHA-256 is recorded in SOURCE.txt.
About links to these resources on the same origin. Existing copyright notices remain.

`pnpm build` generates this package offline from installed locked packages using
`scripts/notices.js`. A Vite build check examines actual shipped client chunk modules
and fails if a package name/version lacks a packaged notice. The baseline client
bundle contains 17 third-party packages; the notice set covers 26 packages including
framework helpers, Tailwind attribution and six Fontsource families. Build-only tools
and native platform binaries are not distributed as application code. The temporary
SSR build is not part of adapter-static's distributed client site.

bezier-js 6.1.4's npm package and version tag declare MIT but omit a full license file.
The retained full upstream MIT text (Copyright 2023 Pomax) was obtained from its
LICENSE.md at commit `4e767299184ab4079dc8d7c970020103db14f431`, with the source URL
recorded in the generated notices; it is vendored under `scripts/licenses/` so builds
make no network request. No license terms or copyright text were rewritten.

`pnpm package:iphone` verifies bundled package coverage, all 19 WOFF files against
installed Fontsource bytes, all six full font licenses, and every covered Mediabunny
source file against the matching installed package, before preparing the static test
archive. Dependency changes require regenerated notices and a passing coverage check.
These packaging steps resolve the previously missing static notice/source artifacts;
they do not establish physical Safari acceptance or authorize deployment. The existing
upstream asset provenance limitations and any future modified/outside assets still
need review. No new dependencies or copyleft code were introduced by Phase 1.1.
