# Stage 14 Audit Ledger: Site-Wide Interaction, Usability and Visual Improvements

## 1. Pre-Stage 14 Certified Baseline
- **Repository:** `Open-Science-Learning/open-science-learning.github.io`
- **Pre-Stage 14 `main` HEAD:** `635b70539699e8823b1c6d0a2684da83bf06c319` (Stage 13 formally closed via PR [#66](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/66); Stage 11 runtime baseline `06715f3f1251bf2ead5951382653b70bcf07fe0d`).
- **Governing framework:** [`.github/REVIEW-FRAMEWORK.md`](REVIEW-FRAMEWORK.md).
- **Stage 14A implementation PR & merge commit:** PR [#67](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/67) (`stage-14a/3d-interaction-controller`, remote branch deleted), squash-merged into `main` at **`ae566411bbd7643fd0794a95f21cd4b548296ef4`** (squashed from reviewed HEAD `652a28a42c6e93b233f656b611a0801a77c9803a`).
- **3D laboratory inventory (7 labs sharing `lab-3d.js`):** `polarization.html`, `magnetic-force.html`, `hubble-law.html`, `induction.html`, `electric-field.html`, `transformers.html`, `motors-generators.html`.

## 2. Stage 14A Baseline Interaction-Contract Matrix (`E1-SOURCE`)

| Laboratory | Baseline 3D `touch-action` | Interactive 2D Surface? | Baseline Pointer Capture / Filtering | Baseline Multi-Touch / Pinch | Baseline Cancellation | Preserved Pitch Clamp | Preserved Keyboard Contract |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `polarization.html` | `none` (also in 2D) | Yes (`[data-filter]` handles) | `setPointerCapture` only; no `pointerId` / `isPrimary` / release | Blocked (`none`); no `activeTouchIds` | Missing `lostpointercapture` | `lab-3d.js` `[-1.25, 1.25]` | Arrows orbit, `Home`/`0` reset; remove `tabindex` in 2D |
| `magnetic-force.html` | `none` (`#viz3d`, `#top`) | Yes (`#top` wire drag) | `setPointerCapture` only; no `pointerId` / `isPrimary` / release | Blocked (`none`); no `activeTouchIds` | Missing `lostpointercapture` | `lab-3d.js` `[-1.25, 1.25]` | Arrows orbit, `Home`/`0` reset |
| `hubble-law.html` | `none` | No | `setPointerCapture` only; no `pointerId` / `isPrimary` / release | Blocked (`none`); no `activeTouchIds` | Missing `lostpointercapture` | Local `[-1.35, 1.35]` | Arrows orbit, `Home` reset; replace `role="application"` with `role="group"` |
| `induction.html` | `pan-y` *(scroll conflict)* | Yes (`#magnet` in 2D; `[data-ind-magnet]` in 3D) | `setPointerCapture`; no `pointerId` / `isPrimary` / release | Vertical pan hijacks pitch drag; no `activeTouchIds` | `up` / `cancel` / `lostcapture`; missing mode-switch cancel | Local `[-1.15, 1.15]` | Arrows move magnet; `Shift+Arrows`/`WASD` orbit; `Home` reset |
| `electric-field.html` | `pan-y` *(scroll conflict)* | Yes (`#fieldGraphs` in 2D; `[data-ef3d-drag]` in 3D) | `pointerId` + `button === 0`; no `isPrimary` / release | Vertical pan hijacks pitch drag; no `activeTouchIds` | `up` / `cancel` / `lostcapture` | Local `[-1.25, pi/2]` | Arrows move probe; `Shift+Arrows` orbit |
| `transformers.html` (`transformers.js`) | `none` on `.tr-3d-active` | No | `pointerId`, `button === 0`, release; no `isPrimary` | Blocked (`none`); no `activeTouchIds` | `up` / `cancel` / `lostcapture` | Local `[-1.25, pi/2]` | Arrows orbit; remove `tabindex` in 2D |
| `motors-generators.html` (`motors-generators.js`) | `pinch-zoom` (3D) / `auto` (2D) | No | `pointerId`, `isPrimary`, `button === 0`, release | Local `activeTouchIds` on `#rings` only | `up` / `cancel` / `lostcapture` | Local `[-1.25, pi/2]` | Arrows + `Home`; removes `tabindex`/ARIA in 2D |

## 3. Stage 14A Findings (9-Field Schema)

| Field | `F14A-1` | `F14A-2` | `F14A-3` |
| --- | --- | --- | --- |
| **1. Lab & component** | `induction.html`, `electric-field.html` (`#viz3d`) | `polarization`, `magnetic-force`, `hubble-law`, `transformers` | 6 of 7 3D labs (all except `motors-generators.html`) + global 2nd-finger tracking |
| **2. Problem** | Vertical touch drag inside `#viz3d` scrolls the page instead of orbiting pitch on mobile/tablet | Native two-finger pinch-to-zoom is blocked over the interactive 3D viewport (and 2D `polarization` / `magnetic-force` `#top`) | Second finger landing inside or outside the SVG during touch orbit does not cancel orbit cleanly |
| **3. Classification** | Technical | Technical (Accessibility) | Technical |
| **4. Reproduction** | Touch vertical drag on `#viz3d` at `390 px` / `768 px` | Two-finger pinch over `#viz` / `#viz3d` / `#transformer-scene` | Single-finger touch drag followed by second touch inside or outside SVG |
| **5. Supporting evidence** | CSS `touch-action: pan-y` on `#viz3d` (`E1-SOURCE`) | CSS `touch-action: none` (`E1-SOURCE`) | Missing global `activeTouchIds` tracking and `isPrimary` guard (`E1-SOURCE`) |
| **6. Proposed correction** | Scope `touch-action: pinch-zoom` to active 3D `#viz3d` | Surface-based `touch-action`: `pinch-zoom` on active 3D & interactive 2D handles; `auto` on non-interactive 2D | Opt-in `OSC3D.attachOrbitController` in `lab-3d.js` with window-level `activeTouchIds` and `multiTouchBlocked` until all touches lift |
| **7. Acceptance criteria** | Computed `touchAction === 'pinch-zoom'` on active 3D; surrounding page scroll preserved | Computed `touchAction === 'pinch-zoom'` on active 3D; `auto` on non-interactive 2D; interactive 2D handles operable | 2nd finger inside or outside SVG cancels orbit immediately without corrupting independent drags; cannot restart while 2nd finger down |
| **8. Verification method** | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`), screenshots (`E4-VISUAL`), live production (`E6-PROD`) | `tests/stage14a-browser.mjs` (`E3-BROWSER`), `tests/stage11-visual.mjs` (`E3-BROWSER`), live production (`E6-PROD`) | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`), live production (`E6-PROD`) |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#67`, merge `ae566411`, Run `#50679539174` 3/3) | `Resolved; deployed to production` (PR `#67`, merge `ae566411`, Run `#50679539174` 3/3) | `Resolved; deployed to production` (PR `#67`, merge `ae566411`, Run `#50679539174` 3/3) |

| Field | `F14A-4` | `F14A-5` | `F14A-6` |
| --- | --- | --- | --- |
| **1. Lab & component** | `polarization`, `magnetic-force`, `hubble-law`, `induction` | `polarization`, `magnetic-force`, `hubble-law`, `induction` | `polarization.html`, `hubble-law.html`, `transformers.js` |
| **2. Problem** | Missing `lostpointercapture`, `releasePointerCapture`, or mode-switch `cancel()` (`induction.html`) can leave drag state stuck after interrupted capture or mode switch | Missing `pointerId` filtering mixes events from unrelated pointers into active drag | `polarization` and `transformers` keep `tabindex="0"` in non-interactive 2D; `hubble-law` uses `role="application"` |
| **3. Classification** | Technical | Technical | Technical (Accessibility) |
| **4. Reproduction** | Trigger `lostpointercapture` or switch 3D -> 2D during an active drag | Dispatch secondary pointer move while primary drag is active | Switch to 2D on `polarization`/`transformers`; inspect `#viz3d` role on `hubble-law` |
| **5. Supporting evidence** | Source inspection (`E1-SOURCE`) and CI catch on `induction.html` mode switch (`E3-BROWSER`) | Source inspection of `pointermove` handlers (`E1-SOURCE`) | Source inspection of SVG markup and `syncViewUI` (`E1-SOURCE`) |
| **6. Proposed correction** | Handle `pointerup`, `pointercancel`, `lostpointercapture`, and explicit `cancel()` on mode switch/presets in `OSC3D.attachOrbitController` and all 7 labs | Filter all move/end events strictly by `activePointerId` and guard `shouldIntercept(e)` before pointer capture | Remove `tabindex` in non-interactive 2D on `polarization` and `transformers`; replace `role="application"` with `role="group"` + `aria-roledescription="interactive 3D view"` on `hubble-law` |
| **7. Acceptance criteria** | `pointercancel`, `lostpointercapture`, and mode-switch during drag all leave clean non-orbiting state | Unrelated pointer IDs ignored; dual-drag targets (`induction` magnet, `electric-field` charge) retain exclusive ownership | `role="group"` on `hubble-law`; `tabindex === null` in 2D on `polarization` and `transformers`; `Tab` never trapped |
| **8. Verification method** | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`), live production (`E6-PROD`) | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`), live production (`E6-PROD`) | `tests/stage14a-browser.mjs` (`E3-BROWSER`), live production (`E6-PROD`) |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#67`, merge `ae566411`, Run `#50679539174` 3/3) | `Resolved; deployed to production` (PR `#67`, merge `ae566411`, Run `#50679539174` 3/3) | `Resolved; deployed to production` (PR `#67`, merge `ae566411`, Run `#50679539174` 3/3) |

## 4. Test-Contract Migration Note (Stage 14A)

| Changed Policy / Contract | Affected Test File & Assertion | Action | Replacement Check & Rationale |
| --- | --- | --- | --- |
| `transformers.html` active 3D `#transformer-scene.tr-3d-active` upgraded from `touch-action: none` to `touch-action: pinch-zoom` | `tests/stage11-visual.mjs` line 1918: `assert.equal(lay.svgTouch, 'none', ...)` | `Migrated` | Updated to `assert.equal(lay.svgTouch, 'pinch-zoom', ...)` so native two-finger pinch-to-zoom is preserved while single-finger orbit blocks browser pan, matching Stage 11.7 and the Stage 14A policy. |

## 5. Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`)

| Lifecycle Stage | Status | Record |
| --- | --- | --- |
| **1. Generated** | Complete | 21 PNG screenshots generated by `tests/stage14a-browser.mjs` in Chromium Job `156356147132` (Run `#50671428233`), covering all 7 3D labs at `1440 px`, `768 px`, and `390 px`. |
| **2. Available** | Complete | Uploaded as GitHub Actions artifact `stage14a-screenshots-chromium` (Artifact ID `17384765802`, `2,423,672` bytes), downloaded and extracted locally. |
| **3. Inspected** | Complete | All 21 PNGs (`7 labs x 3 breakpoints: 1440 / 768 / 390 px`) directly opened and visually inspected. |
| **4. Findings Recorded** | Complete | Zero visual or layout regressions introduced by Stage 14A. All 7 3D viewports render cleanly after orbit, multi-touch cancellation, mode switching (`3D -> 2D -> 3D`), and keyboard orbit + `Tab` focus exit (visible focus outlines advance to the next control). Zero horizontal overflow at `390 px`. Minor pre-existing Stage 11 observation noted for transparency: on `polarization.html`, when orbited far right, the dark `Screen` text label partially overlaps the dark-teal screen block (unrelated to pointer/touch handling). |

## 6. Verification Evidence, Post-Merge Record & Limitations
- **`E1-SOURCE`:** Verified across `lab-3d.js`, all 7 3D HTML/JS files, and `tests/stage14a-models.mjs` / `tests/stage14a-browser.mjs`. Existing `OSC3D` public API and `[-1.25, 1.25]` pitch clamp in `createCamera()` preserved untouched. Hubble physics, visuals, observer controls, and graphs remain untouched (reserved for Stage 15B).
- **`E2-AUTO`:** `tests/stage14a-models.mjs` (**53 assertions**), `tests/stage11-models.mjs` (**50,300 assertions**), and `tests/seo-checks.py` (50 canonical URLs, 199 crawlable edges, zero broken links/orphans) passed locally and in CI.
- **`E3-BROWSER` (Pre-Merge & Post-Merge Three-Engine Regression):**
  - **Pre-merge final PR #67 HEAD (`652a28a42c6e93b233f656b611a0801a77c9803a`):** [Run #50673377429](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50673377429) passed **3/3** on attempt 2 after a targeted WebKit retry: Chromium (`156374258989`), Firefox (`156374259438`), and WebKit (`156374257779`) all succeeded (`stage14a-models`: 53 assertions; `stage14a-browser`: 138 assertions per engine; `stage11-visual` and all scientific/boundary suites passed).
  - **Post-merge `main` (`ae566411bbd7643fd0794a95f21cd4b548296ef4`):** [Run #50679539174](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50679539174) passed **3/3 on attempt 1**: Chromium (`156381732542`), Firefox (`156381732889`), and WebKit (`156381732834`) all succeeded.
  - **Intervening WebKit reliability & network isolation certification (PR #69):** Before rebasing and re-verifying this closure PR, PR `#69` (`6bee8792898514c0e7d43af0345aa31fcff9454a`, see `.github/WEBKIT-RELIABILITY-AUDIT.md`) resolved the recurring `first-law.html` third-party `NetworkError` and `induction.html` WebKit pointer pause click drop, passing post-merge Pages deployment (`#50690675729`), Production verification (`#50690676941`), and three-engine regression (`#50690676963`, 3/3 on attempt 1).
  - **Separate non-blocking historical CI qualifications:** Historical Stage 3 baseline-comparison workflows `Stage 3 paired performance comparison` ([Run #50679539249](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50679539249)) and `Stage 3D paired stability comparison` ([Run #50679539226](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50679539226)) failed on `ae566411`, matching the documented qualifications retained from Stages 11 and 13.
- **`E4-VISUAL`:** Complete (all 21 screenshots from Artifact `17384765802` inspected; zero Stage 14A visual regressions).
- **`E5-DEVICE`:** **Not performed (physical touch devices unavailable in this environment).** All touch assertions in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD` (Deployment & Live Production Verification on `ae566411bbd7643fd0794a95f21cd4b548296ef4`):**
  - **GitHub Pages build & deployment:** [Run #50679537934](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50679537934) succeeded (`build` `156381733607`, `deploy` `156381879991`, `report-build-status` `156381880021`).
  - **Production verification workflow:** [Run #50679539217](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50679539217) succeeded (`verify` `156381732954`).
  - **Live HTTP verification (`https://open-science-learning.github.io/`):** All 7 affected laboratories (`/polarization.html`, `/magnetic-force.html`, `/hubble-law.html`, `/induction.html`, `/electric-field.html`, `/transformers.html`, `/motors-generators.html`) and all modified JavaScript assets (`/lab-3d.js`, `/lab-3d.js?v=2`, `/transformers.js?v=5`, `/motors-generators.js?v=8`) returned HTTP `200` with verified Stage 14A implementation markers live.

## 7. Stage 14A Closure Status & Stage 14B Gate
- **Stage 14A status:** Implementation, post-merge three-engine regression, Pages deployment, and live production verification are complete and reconciled in this ledger. Stage 14A formal closure takes effect upon review and merge of this documentation-only closure PR.
- **Stage 14B status:** Remains unauthorised and gated until Stage 14A is formally closed and a Stage 14B audit/design proposal is separately approved.

---

## 8. Stage 14B: Site-Wide 3D Label & Annotation Collision Audit & Reusable Primitives

### 8.1 Baseline & Scope
- **Baseline:** `main` at `11532dc0a698b9278df05b244db66af33850c771` (Stage 14A formally closed; WebKit reliability PR `#69` merged).
- **Authorised scope:** Opt-in pure geometry and canonical SVG annotation primitives in `lab-3d.js`, integrated across all 7 3D laboratories without forcing a single rigid layout algorithm or hiding scientific information. Hubble's larger scientific/visual redesign remains reserved for Batch 15B; Motors & Generators' commutator inspection and force-arrow/A/B redesign remain reserved for Batch 15E.

### 8.2 Shared `OSC3D` Primitives (`lab-3d.js`)
- `estimateLabelBox(text, options)`: Pure, deterministic glyph-class width estimator (covering narrow/medium/wide glyphs, Greek letters, subscripts, superscripts, and operators), safety margin, optional `measuredWidth`, and clamped `responsiveScale`.
- `resolveLabelCollisions(labels, options)`: Deterministic 2D collision resolver with explicit two-class obstacles (`hardObstacles` for HUD cards/banners/insets; `softObstacles` for apparatus features with configurable penalty), strict viewport bounds clamping (zero silent clipping), zero dropped labels, and explicit per-label status (`clear` | `constrained` | `overlap`).
- `layoutMarginColumns(anchors, options)`: Generalized left/right external column layout exposing `capacity`, `leftOverflow`, `rightOverflow`, and `overflow` explicitly.
- `computeLeaderEndpoints(badge, anchorPt, options)`, `routeLeader(badge, anchorPt, options)`, and `countLeaderCrossings(leaders)`: Exact circle/pill perimeter exit geometry, straight/elbow/auto obstacle-aware leader routing, and leader-crossing verification.
- `buildAnnotationDescriptors(placed, options)` -> `renderAnnotationLayer()` (DOM with `textContent`) and `annotationMarkup()` (XML-escaped string SVG): Single canonical descriptor pipeline rendering white contrast halos beneath leaders and high-contrast `rgba(255,255,255,0.94)` pills/badges (`>= 4.5:1` WCAG AA contrast verified by `OSC3D.contrastRatio()`).

### 8.3 Findings Register (`F14B-1` to `F14B-9`)

| ID | Laboratory | Finding & Reproduction Conditions | Permanent Resolution |
|---|---|---|---|
| `F14B-1` | `magnetic-force.html` | Bare `<text>` vector/current labels (`I`, `e- drift`, `F_wire`, `Reaction`) crossed dark wire (`#303a40`), magnets, and coloured arrows with poor contrast at rotated angles. | Replaced local `drawLabels()` with `OSC3D.resolveLabelCollisions` + `renderAnnotationLayer` (white backed pills + haloed leaders, WCAG `>= 4.5:1` foreground colours). |
| `F14B-2` | `magnetic-force.html` | Upward-only nudge (`y -= 18`) lacked `x` clamping (`Reaction` clipped `x > 900`), ignored the RHR inset (`16..196, 12..142`) and zero-force banner (`240..670, 16..46`), and piled stacked labels at `y = 20`. | Registered RHR inset and zero-force banner as `hardObstacles`, active wire as `softObstacle`, and clamped strictly inside `[12..888, 14..358]`. |
| `F14B-3` | `magnetic-force.html` | `θ = ...°` was drawn raw in the painter loop without backing or collision avoidance, colliding with wire/current arrows at small angles or low pitch. | Routed `θ = ...°` through the shared collision-aware backed annotation layer. |
| `F14B-4` | `motors-generators.html` | External column callouts (`N`, `S`, `A`, `B`, `+`, `−`) used unhaloed dashed leaders (`opacity: 0.65`) that lost contrast over coils/arrows and had implicit column capacity. | Adopted `OSC3D.layoutMarginColumns` + `OSC3D.annotationMarkup` with white contrast halos beneath dashed leaders, explicit `data-mg-col-overflow` and `data-mg-leader-crossings` telemetry, preserving `data-mg-label` and `data-mg-leaders`. |
| `F14B-5` | `polarization.html` | Confirmed in Stage 14A `E4-VISUAL`: dark `Screen` text overlapped the dark-teal screen block when orbited far right; upward-only nudging lacked `x` clamping and piled 4–5 labels at `y = 20` near end-on yaw. | Replaced duplicated `drawLabels()` with `OSC3D.resolveLabelCollisions` + `renderAnnotationLayer`; backed `pol3d-pct` and registered it as a hard obstacle and the dark screen block as a soft obstacle. |
| `F14B-6` | `induction.html` | `B_ind (+x/-x)` had no backing pill and no HUD obstacle avoidance, colliding with top HUD cards (`y <= 62`) or coil windings at positive pitch / custom orbits. | Routed `B_ind (+x/-x)` through `OSC3D.resolveLabelCollisions` + `renderAnnotationLayer` with top-left flux HUD, top-right EMF HUD, and bottom status bar as hard obstacles (preserving `data-ind-bind-label`). |
| `F14B-7` | `hubble-law.html` | `Obs A (observer)`, `Obs B`, and `Target: d Mpc` were bare painter-loop `<text>` with no pairwise or HUD collision avoidance. | Routed all three labels through `OSC3D.resolveLabelCollisions` + `renderAnnotationLayer` with all three HUD regions as hard obstacles; Hubble physics, galaxies, and controls left untouched for Batch 15B. |
| `F14B-8` | `electric-field.html` | Top-left (`(clipped near charge)`) and top-right (`(fields cancel)` / `V and E undefined`) HUD chips narrowed to a `6 px` gap when both displayed maximum-length readouts simultaneously. | Coordinated chip widths via `OSC3D.estimateLabelBox()`, stacking the right chip cleanly at `y = 38` when combined widths exceed `696 - 12 px` without truncating any scientific readout. |
| `F14B-9` | `transformers.html` | In Top view (`#camTop`, `cam.pitch > 1.25`), the flux label (`Alternating flux in laminated core` / `Steady-state DC flux in core`) rendered as bare unbacked `<text>` above the top yoke, losing contrast against the core/yoke lines when zoomed or orbited. | Added a clean white backed pill (`data-tr3d-top-flux-pill`) sized via `OSC3D.estimateLabelBox()` and clamped below the title bar (`y >= 66`), preserving all Stage 11 front/3/4 visual contracts. |

### 8.4 Verification Evidence (Stage 14B)
- **`E1-SOURCE`:** Verified across `lab-3d.js`, all 7 `*-3d.js` renderers, `motors-generators.html`, `transformers.html`, `tests/stage14b-models.mjs`, and `tests/stage14b-browser.mjs`.
- **`E2-AUTO`:** `tests/stage14b-models.mjs` (**68 assertions**), `tests/stage14a-models.mjs` (**53 assertions**), and `tests/stage11-models.mjs` (**50,300 assertions**) passed locally and in CI.
- **`E3-BROWSER` (PR `#70` 3-engine CI on implementation HEAD `b27238a57436fec99b2cc38bb639cd6e88d13ea1`):**
  - `Laboratory regression checks` ([Run #50706478049](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50706478049)) passed **3/3 on attempt 1**:
    - `browser (chromium)` (Job `156467017905`): `stage14b-models` **68/68**, `stage14b-browser` **93/93**, `stage14a-models` **53/53**, `stage14a-browser` **138/138**, `webkit-reliability` **102/102**.
    - `browser (firefox)` (Job `156467017570`): `stage14b-models` **68/68**, `stage14b-browser` **93/93**, `stage14a-models` **53/53**, `stage14a-browser` **138/138**, `webkit-reliability` **102/102**.
    - `browser (webkit)` (Job `156467017918`): `stage14b-models` **68/68**, `stage14b-browser` **93/93**, `stage14a-models` **53/53**, `stage14a-browser` **138/138**, `webkit-reliability` **318/318** (36 consecutive pause/resume runs).
  - *Cross-engine catch during CI:* Run `#50704270518` caught a `1.8 x 5.8 px` Firefox-only overlap on `polarization.html` at `390 px` (`Middle · 45°` vs. `Analyser · 45°`) caused by wider Linux sans-serif glyph metrics; increasing `LABEL_FONT_DEFAULTS.safetyMargin` (`1.08 -> 1.18`), `weightBoost` (`1.06 -> 1.08`), and `padX` (`7 -> 8`) in `b27238a5` resolved the overlap across all three engines without weakening any assertion.
- **`E4-VISUAL`:** Direct inspection of all 11 Chromium screenshots from Artifact `17398681633` (`magnetic-force-1440-default.png`, `magnetic-force-1440-stressed.png`, `magnetic-force-390-stressed.png`, `polarization-1440-stressed.png`, `polarization-390-stressed.png`, `motors-generators-1440-stressed.png`, `motors-generators-390-stressed.png`, `induction-1440-stressed.png`, `hubble-law-1440-stressed.png`, `transformers-1440-top.png`, `electric-field-1440-hud.png`) confirmed crisp pill backing, clean text padding, white-haloed leaders, zero badge/HUD overlaps, and zero viewport clipping across ordinary and stressed orientations.
- **`E5-DEVICE`:** **Not performed (physical touch devices unavailable in this environment).** All 1440/768/390 px checks in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD`:** Pending merge and GitHub Pages deployment (Stage 14B remains open for independent review and merge authorisation; Stage 14C remains unauthorised and gated).
