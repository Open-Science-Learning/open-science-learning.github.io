# Stage 14 Audit Ledger: Site-Wide Interaction, Usability and Visual Improvements

## 1. Pre-Stage 14 Certified Baseline
- **Repository:** `Open-Science-Learning/open-science-learning.github.io`
- **Baseline `main` HEAD:** `635b70539699e8823b1c6d0a2684da83bf06c319` (Stage 13 formally closed via PR [#66](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/66); runtime baseline `06715f3f1251bf2ead5951382653b70bcf07fe0d`).
- **Governing framework:** [`.github/REVIEW-FRAMEWORK.md`](REVIEW-FRAMEWORK.md).
- **Stage 14A branch & PR:** `stage-14a/3d-interaction-controller` / PR [#67](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/67)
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
| **8. Verification method** | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`), screenshots (`E4-VISUAL`) | `tests/stage14a-browser.mjs` (`E3-BROWSER`), `tests/stage11-visual.mjs` (`E3-BROWSER`) | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`) |
| **9. Final disposition** | `Resolved in PR #67` (verified in Run `#50671428233`; awaiting formal merge approval) | `Resolved in PR #67` (verified in Run `#50671428233`; awaiting formal merge approval) | `Resolved in PR #67` (verified in Run `#50671428233`; awaiting formal merge approval) |

| Field | `F14A-4` | `F14A-5` | `F14A-6` |
| --- | --- | --- | --- |
| **1. Lab & component** | `polarization`, `magnetic-force`, `hubble-law`, `induction` | `polarization`, `magnetic-force`, `hubble-law`, `induction` | `polarization.html`, `hubble-law.html`, `transformers.js` |
| **2. Problem** | Missing `lostpointercapture`, `releasePointerCapture`, or mode-switch `cancel()` (`induction.html`) can leave drag state stuck after interrupted capture or mode switch | Missing `pointerId` filtering mixes events from unrelated pointers into active drag | `polarization` and `transformers` keep `tabindex="0"` in non-interactive 2D; `hubble-law` uses `role="application"` |
| **3. Classification** | Technical | Technical | Technical (Accessibility) |
| **4. Reproduction** | Trigger `lostpointercapture` or switch 3D -> 2D during an active drag | Dispatch secondary pointer move while primary drag is active | Switch to 2D on `polarization`/`transformers`; inspect `#viz3d` role on `hubble-law` |
| **5. Supporting evidence** | Source inspection (`E1-SOURCE`) and CI catch on `induction.html` mode switch (`E3-BROWSER`) | Source inspection of `pointermove` handlers (`E1-SOURCE`) | Source inspection of SVG markup and `syncViewUI` (`E1-SOURCE`) |
| **6. Proposed correction** | Handle `pointerup`, `pointercancel`, `lostpointercapture`, and explicit `cancel()` on mode switch/presets in `OSC3D.attachOrbitController` and all 7 labs | Filter all move/end events strictly by `activePointerId` and guard `shouldIntercept(e)` before pointer capture | Remove `tabindex` in non-interactive 2D on `polarization` and `transformers`; replace `role="application"` with `role="group"` + `aria-roledescription="interactive 3D view"` on `hubble-law` |
| **7. Acceptance criteria** | `pointercancel`, `lostpointercapture`, and mode-switch during drag all leave clean non-orbiting state | Unrelated pointer IDs ignored; dual-drag targets (`induction` magnet, `electric-field` charge) retain exclusive ownership | `role="group"` on `hubble-law`; `tabindex === null` in 2D on `polarization` and `transformers`; `Tab` never trapped |
| **8. Verification method** | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`) | `tests/stage14a-models.mjs` (`E2-AUTO`), `tests/stage14a-browser.mjs` (`E3-BROWSER`) | `tests/stage14a-browser.mjs` (`E3-BROWSER`) |
| **9. Final disposition** | `Resolved in PR #67` (verified in Run `#50671428233`; awaiting formal merge approval) | `Resolved in PR #67` (verified in Run `#50671428233`; awaiting formal merge approval) | `Resolved in PR #67` (verified in Run `#50671428233`; awaiting formal merge approval) |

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

## 6. Verification Evidence & Limitations
- **`E1-SOURCE`:** Verified across `lab-3d.js`, all 7 3D HTML/JS files, and `tests/stage14a-models.mjs` / `tests/stage14a-browser.mjs`. Existing `OSC3D` public API and `[-1.25, 1.25]` pitch clamp in `createCamera()` preserved untouched. Hubble physics, visuals, observer controls, and graphs remain untouched (reserved for Stage 15B).
- **`E2-AUTO`:** `tests/stage14a-models.mjs` (**53 assertions**), `tests/stage11-models.mjs` (**50,300 assertions**), and `tests/seo-checks.py` (50 canonical URLs, 199 crawlable edges, zero broken links/orphans) passed locally and in CI.
- **`E3-BROWSER` (Run `#50671428233` on commit `7551fb9fa25fd2b5f19e0d8c1e4a89e753e0c2d9`):**
  - **Chromium (`156356147132`):** Full workflow **PASS** (`stage14a-models`: 53 assertions; `stage14a-browser`: 138 assertions; `stage11-visual` and all scientific/boundary suites passed).
  - **Firefox (`156356147150`):** Full workflow **PASS** (`stage14a-models`: 53 assertions; `stage14a-browser`: 138 assertions; `stage11-visual` and all scientific/boundary suites passed).
  - **WebKit (`156356146936`):** `stage14a-models` (53 assertions), `stage14a-browser` (**138 assertions**), and `stage11-visual` all **PASSED**. Step 43 (`Run scientific references, boundaries and deterministic random checks`) failed with the previously documented intermittent CI `NetworkError: A network error occurred.` (retained transparently as a CI qualification, not reported as a full 3-engine pass).
- **`E4-VISUAL`:** Complete (all 21 screenshots from Artifact `17384765802` inspected; zero Stage 14A visual regressions).
- **`E5-DEVICE`:** **Not performed (physical touch devices unavailable in this environment).** All touch assertions in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD`:** Not yet applicable (pre-merge; merge, deployment, and Stage 14A formal closure remain separate user-authorised gates).
