# Stage 15 Audit Ledger: Individual Laboratory Improvements

## 1. Pre-Stage 15 Certified Baseline & Governance
- **Repository:** `Open-Science-Learning/open-science-learning.github.io`
- **Pre-Stage 15 `main` HEAD:** `39dfa8298dcdb97a2396e969704199a169e84cfa` (Stage 14C and Stage 14 formally closed via PR [#73](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/73); Stage 14C runtime baseline `dd1bbf36d40e0fd7b579fc0fa927c541da04d43d` via PR [#72](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/72)).
- **Governing framework:** [`.github/REVIEW-FRAMEWORK.md`](REVIEW-FRAMEWORK.md), [`.github/checklists/LAB-REVIEW-CHECKLIST.md`](checklists/LAB-REVIEW-CHECKLIST.md), [`.github/checklists/CONTROL-JUSTIFICATION-AUDIT.md`](checklists/CONTROL-JUSTIFICATION-AUDIT.md), [`.github/protocols/VISUAL-INSPECTION-PROTOCOL.md`](protocols/VISUAL-INSPECTION-PROTOCOL.md), and [`.github/protocols/LEARNER-TASK-PROTOCOL.md`](protocols/LEARNER-TASK-PROTOCOL.md).
- **Stage 15 Batch 15A implementation PR & merge commit:** PR [#74](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/74) (`stage-15/batch-15a`, remote branch deleted), squash-merged into `main` at **`b93c9a9267236e9d0bb71597cf8dab8d2a5737eb`** (squashed from independently reviewed HEAD `308cfc5c41bf4598350444a912d527cfad7ec04e`).
- **Batch 15A scope (9 files changed):**
  - Production files (4): `lab-models.js`, `bridge-rectifier.html`, `potential-divider.html`, `resistivity.html`.
  - Migrated regression suites (5): `tests/stage10c-models.mjs`, `tests/science-browser.mjs`, `tests/stage4e-audit.mjs`, `tests/stage4d-audit.mjs`, `tests/stage10c-visual.mjs`.
  - Preserved deliberate design boundaries: `transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, and zero autoscaling remain untouched.

## 2. Batch 15A Approved Design Decisions
1. **`bridge-rectifier.html` and `lab-models.js`:**
   - Remove the load-resistance slider (`#r`), frequency slider (`#f`), and `Current: ... mA` readout; do not introduce a silent fixed load resistance.
   - Retain AC peak voltage (`#v`), phase (`#p`), playback-speed controls (with explicit explanation that playback speed is not physical AC frequency), and `#showPath`.
   - Add `#diodeModel` switching between `Real silicon (0.7 V/diode, 1.4 V drop)` (default) and `Ideal diodes (0 V drop)`, backed by `OSCModels.bridge(amplitude, phase, forwardDrop = 1.4)` with exact zero-crossing guard (no finite-width dead zone or threshold guides in ideal mode).
   - Draw continuous closed conventional-current loops with directional arrows across the source, conducting diode pair, load resistor, and return rail for both half-cycles.
   - Stabilise `#speed` and `#result` card heights with `min-height: 2.8em` so phase-text length changes do not cause vertical layout jump.
2. **`potential-divider.html`:**
   - Merge `Fixed resistor` and `Variable resistor` into a single `Resistor` (`value="fixed"`) option and standardise proper-case SVG labels (`Resistor`, `LDR`, `NTC thermistor`).
   - Arrange `.pd-controls` in a responsive 2-column grid above `720 px` and stacked at `<= 720 px`.
   - Always show `V1`, `V2` (`Vout`), and `Vs = V1 + V2` on the SVG and in `#result`, while keeping optional `#showShare` (`[data-share="v1"]`, `[data-share="v2"]`, `data-volts`, `570 px` proportional scale) intact.
3. **`resistivity.html`:**
   - Standardise calculated outputs (`R`, `D`, `R / R0`, `L / L0`, `A0 / A`, `#calc`) on 3 significant figures via `scientificDisplay3` while preserving `#Lo`/`#Ao` slider labels at 1 decimal place (`toFixed(1)`), full internal floating-point precision, and `data-ratio-readout`, `data-cross-section`, and `data-ref-circle` hooks.
   - Explicitly label material resistivity values as approximate at `20 °C`.
   - Leave comparison-inset SVG text sizes unchanged.

## 3. Batch 15A Findings Register (9-Field Schema)

| Field | `F15A-1` | `F15A-2` | `F15A-3` |
| --- | --- | --- | --- |
| **1. Lab & component** | `bridge-rectifier.html` (`#r`, `#f`, `#result`) | `bridge-rectifier.html` & `lab-models.js` (`#diodeModel`, `OSCModels.bridge`) | `bridge-rectifier.html` (`#showPath`, `#speed`, `#result`) |
| **2. Problem** | Load-resistance and frequency sliders added secondary clutter and conflated physical AC frequency with animation speed; removing `#r` left `Current: ... mA` without a user-controlled load. | Bridge model only supported a fixed `1.4 V` silicon drop, preventing direct comparison between ideal (`0 V`) and real silicon (`0.7 V/diode`, `1.4 V` pair) rectification. | Current-path overlay showed fragmented segments rather than a full closed loop with directional arrows; bottom cards jumped vertically as conduction-state text wrapped. |
| **3. Classification** | Pedagogical | Scientific & Pedagogical | Pedagogical & Technical |
| **4. Reproduction** | Inspect control panel and `#result` readout on `bridge-rectifier.html`. | Inspect `OSCModels.bridge()` in `lab-models.js` and `#diodeModel` options in `bridge-rectifier.html`. | Toggle `#showPath` across positive/negative half-cycles and watch `#speed`/`#result` across `1440 / 768 / 390 px`. |
| **5. Supporting evidence** | Source audit (`E1-SOURCE`) and control-justification review. | Source audit (`E1-SOURCE`) and model unit verification (`E2-AUTO`). | Source audit (`E1-SOURCE`) and visual inspection (`E4-VISUAL`). |
| **6. Proposed correction** | Remove `#r`, `#f`, and `Current: ... mA` readout; retain `#v`, `#p`, playback speed, and `#showPath`; document playback speed vs. physical AC frequency. | Extend `OSCModels.bridge(amplitude, phase, forwardDrop = 1.4)` with exact zero-crossing guard and add `#diodeModel` toggle (`real` / `ideal`). | Draw full closed conventional-current loops with arrows on diode legs, load, and return rail in both half-cycles; add `min-height: 2.8em` on `#speed` and `#result`. |
| **7. Acceptance criteria** | `#r`, `#f`, and `Current:` absent; `#v`, `#p`, playback speed, and `#showPath` functional. | Real mode shows `1.4 V` drop and threshold guides; ideal mode shows `0 V` drop with zero finite dead zone and no threshold guides. | Closed loop with directional arrows visible in both half-cycles; zero vertical card jump across phase transitions. |
| **8. Verification method** | `E1-SOURCE`, `tests/stage10c-models.mjs` (`E2-AUTO`), `tests/stage4e-audit.mjs` & `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-models.mjs` (`E2-AUTO`), `tests/stage4e-audit.mjs` & `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#74`, merge `b93c9a92`, Run `#50770026774` 3/3) | `Resolved; deployed to production` (PR `#74`, merge `b93c9a92`, Run `#50770026774` 3/3) | `Resolved; deployed to production` (PR `#74`, merge `b93c9a92`, Run `#50770026774` 3/3) |

| Field | `F15A-4` | `F15A-5` | `F15A-6` |
| --- | --- | --- | --- |
| **1. Lab & component** | `potential-divider.html` (`#topType`, `#botType`, SVG labels) | `potential-divider.html` (`.pd-controls`, SVG voltage display, `#result`) | `resistivity.html` (`#calc`, `#result`, ratio readouts, material notes) |
| **2. Problem** | `Fixed resistor` and `Variable resistor` duplicated identical resistance behaviour, and SVG labels used inconsistent casing (`ldr` / `ntc`). | Controls did not adapt cleanly into a 2-column desktop / stacked mobile layout; `V1` and `Vs = V1 + V2` were not always visible alongside `V2 (Vout)`; initial mobile capture clipped the right edge of the output label at `390 px`. | Calculated outputs mixed formatting precision across `R`, `D`, ratio readouts, and `#calc`, and resistivity values omitted the `20 °C` reference temperature qualification. |
| **3. Classification** | Pedagogical | Pedagogical & Technical (Visual) | Scientific & Pedagogical |
| **4. Reproduction** | Inspect component dropdowns and SVG labels on `potential-divider.html`. | Inspect `potential-divider.html` at `1440 / 768 / 390 px` (including initial Artifact `17420663404` `potential-divider-390.png`). | Inspect calculated readouts and material descriptions on `resistivity.html`. |
| **5. Supporting evidence** | Source audit (`E1-SOURCE`) and control-justification review. | Source audit (`E1-SOURCE`) and direct screenshot inspection (`E4-VISUAL`, Artifact `17420663404`). | Source audit (`E1-SOURCE`) and browser verification (`E3-BROWSER`). |
| **6. Proposed correction** | Merge `Fixed resistor` and `Variable resistor` into `Resistor` (`value="fixed"`) and use proper-case SVG labels (`Resistor`, `LDR`, `NTC thermistor`). | Add responsive `.pd-controls` grid (`> 720 px` 2-col, `<= 720 px` stacked); always show `V1`, `V2 (Vout)`, and `Vs = V1 + V2` (preserving `#showShare`); center `Output V2 = ... (Vs = V1 + V2)` at `x=360` to prevent `390 px` clipping. | Standardise calculated outputs on 3 significant figures (`scientificDisplay3`), keep `#Lo`/`#Ao` at 1 d.p. (`toFixed(1)`), preserve full internal float precision and hooks, and label resistivity as approx. at `20 °C`. |
| **7. Acceptance criteria** | Single `Resistor` option (`fixed`) plus `LDR` and `NTC thermistor`; proper-case SVG labels. | 2-col desktop / stacked mobile controls; `V1`, `V2 (Vout)`, and `Vs = V1 + V2` visible with zero clipping at `1440 / 768 / 390 px`; `#showShare` preserved. | All calculated readouts formatted to 3 s.f. with full internal precision retained; `20 °C` qualification shown; comparison inset sizes unchanged. |
| **8. Verification method** | `E1-SOURCE`, `tests/stage4d-audit.mjs` & `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage4d-audit.mjs` & `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL` (Artifact `17423590619`), `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#74`, merge `b93c9a92`, Run `#50770026774` 3/3) | `Resolved; deployed to production` (PR `#74`, merge `b93c9a92`, Run `#50770026774` 3/3) | `Resolved; deployed to production` (PR `#74`, merge `b93c9a92`, Run `#50770026774` 3/3) |

## 4. Test-Contract Migration Notes (Batch 15A)

No scientific or visual assertion was weakened. Every test update corresponds directly to an approved Batch 15A contract change or deterministic fixture isolation:

| Changed Policy / Contract | Affected Test File & Assertion | Action | Replacement Check & Rationale |
| --- | --- | --- | --- |
| `OSCModels.bridge` extended with optional `forwardDrop = 1.4` and exact ideal-mode (`0 V`) zero-crossing guard | `tests/stage10c-models.mjs` | `Extended` | Retained all existing real-silicon assertions and added direct assertions for ideal (`forwardDrop = 0`) rectification, exact zero-crossing behaviour, and custom forward-drop values (`7,655/7,655` assertions). |
| Removing `#r` and `#f` from `bridge-rectifier.html` shifted the shared seeded PRNG sequence in `tests/science-browser.mjs`, causing `pet-scanning.html` `#x` to retain a large random value that clamped `#y` | `tests/science-browser.mjs` (seeded random control loop) | `Isolated` | Restored each control's default value after its seeded random check so independent labs cannot leak state across controls, preserving `pet-scanning.html` and `pet-scanning.js` untouched. |
| `bridge-rectifier.html` removed `#r`, `#f`, and `Current: ... mA`, and added `#diodeModel` (`real` / `ideal`) | `tests/stage4e-audit.mjs` | `Migrated` | Replaced legacy `#r`/`#f`/`Current:` checks with assertions verifying `#r`/`#f` removal, `#diodeModel` switching between `1.4 V` silicon drop and `0 V` ideal mode, and readout accuracy. |
| `potential-divider.html` merged `Fixed`/`Variable resistor` into `Resistor` (`fixed`) and always displays `V1`, `V2 (Vout)`, and `Vs = V1 + V2` in `#result` | `tests/stage4d-audit.mjs` | `Migrated` | Updated component-option and `#result` assertions to verify `Resistor` (`fixed`), `LDR`, `NTC thermistor`, and `V1`, `V2 (Vout)`, `Vs = V1 + V2`, and `Current` in `#result`. |
| Batch 15A visual, layout, current-loop, voltage-sum, and 3 s.f. formatting contracts | `tests/stage10c-visual.mjs` | `Migrated & Extended` | Updated assertions for closed bridge-rectifier current loops + arrows, ideal/real threshold guides, stable `#speed`/`#result` heights, responsive `.pd-controls`, always-visible `V1`/`V2`/`Vs` + `#showShare`, and `resistivity.html` 3 s.f. formatting + `20 °C` label. |

## 5. Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`)

| Lifecycle Stage | Status | Record |
| --- | --- | --- |
| **1. Generated** | Complete | Initial pass: 9 Batch 15A PNGs (`bridge-rectifier`, `potential-divider`, `resistivity` at `1440 / 768 / 390 px`) generated in Chromium Run `#50762412839` (`701cd79`). Final pass: regenerated in Chromium Job `156656806545` (Run `#50766016250`, `308cfc5c41bf4598350444a912d527cfad7ec04e`). |
| **2. Available** | Complete | Initial Artifact `17420663404` (`stage10c-screenshots-chromium`) and Final Artifact `17423590619` (`stage10c-screenshots-chromium`, `9,309,570` bytes) downloaded and extracted locally. |
| **3. Inspected** | Complete (initial 9/9; final targeted 1/9) | All 9 initial PNGs from Artifact `17420663404` (`bridge-rectifier`, `potential-divider`, `resistivity` at `1440 / 768 / 390 px`) were directly opened and visually inspected. For the final pass (Artifact `17423590619`), all 9 PNGs were generated and available, and `potential-divider-390.png` was directly re-inspected to verify the mobile clipping correction; the other 8 final PNGs were not re-opened. |
| **4. Findings Recorded** | Complete | Initial 9/9 inspection (Artifact `17420663404`) verified clean rendering of `bridge-rectifier`, `resistivity`, and desktop/tablet `potential-divider`, and caught right-edge SVG text clipping on `potential-divider-390.png` (`Output V2 = ... (Vs = V1 + V2)`). Fixed in `308cfc5c41bf4598350444a912d527cfad7ec04e` by centering the output readout at `x=360`. Targeted re-inspection of final `potential-divider-390.png` (Artifact `17423590619`) confirmed that the mobile right-edge text clipping was resolved. |

## 6. Verification Evidence, Post-Merge Record & Limitations
- **`E1-SOURCE`:** Verified across `lab-models.js`, `bridge-rectifier.html`, `potential-divider.html`, `resistivity.html`, and all 5 migrated test files. All five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.
- **`E2-AUTO`:** Local and CI direct model suites passed: `tests/science-models.mjs` (**1,059/1,059**) and `tests/stage10c-models.mjs` (**7,655/7,655**).
- **`E3-BROWSER` (Pre-Merge PR `#74` & Post-Merge `main` Three-Engine CI):**
  - **Pre-merge final PR `#74` HEAD (`308cfc5c41bf4598350444a912d527cfad7ec04e`):** `Laboratory regression checks` ([Run #50766016250](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50766016250)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `156656806545` (`success`; Artifacts `stage10c-screenshots-chromium` `17423590619` and `stage14c-screenshots-chromium` `17423266295`).
    - `browser (firefox)`: Job `156656806897` (`success`).
    - `browser (webkit)`: Job `156656806741` (`success`).
  - **Post-merge `main` (`b93c9a9267236e9d0bb71597cf8dab8d2a5737eb`):** `Laboratory regression checks` ([Run #50770026774](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50770026774)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `156670158601` (`success`).
    - `browser (firefox)`: Job `156670158707` (`success`).
    - `browser (webkit)`: Job `156670158221` (`success`).
  - **Separate non-blocking historical CI qualifications:** Historical Stage 3 paired comparison workflows `Stage 3 paired performance comparison` ([Run #50770026839](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50770026839), Job `156670157478`) and `Stage 3D paired stability comparison` ([Run #50770026963](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50770026963)) failed on `b93c9a92`, matching the documented non-blocking historical qualifications retained from Stages 11, 13, and 14.
- **`E4-VISUAL`:** Complete within documented scope (all 9 initial screenshots from Artifact `17420663404` directly inspected; all 9 final screenshots generated and available in Artifact `17423590619`; final `potential-divider-390.png` directly re-inspected to confirm the mobile right-edge clipping fix; the remaining 8 final PNGs were not re-opened).
- **`E5-DEVICE`:** **Not performed (physical touch/mobile hardware unavailable in this environment).** Responsive and touch checks in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD` (Deployment & Live Production Verification on `b93c9a9267236e9d0bb71597cf8dab8d2a5737eb`):**
  - **GitHub Pages build and deployment:** [Run #50770024707](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50770024707) succeeded (`build` `156670160219`, `report-build-status` `156670490574`, `deploy` `156670490781`).
  - **Production verification workflow:** [Run #50770026854](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50770026854) succeeded (`verify` `156670158119`).
  - **Live HTTP & SHA-256 verification (`https://open-science-learning.github.io/` vs. `main` `b93c9a9267236e9d0bb71597cf8dab8d2a5737eb`):** All 4 deployed modified files returned HTTP `200` and matched `main` byte for byte:
    - `/lab-models.js`: `6,494 B`, SHA-256 prefix `741db3f2b76d` (exact match).
    - `/bridge-rectifier.html`: `16,645 B`, SHA-256 prefix `436c65fd6987` (exact match).
    - `/potential-divider.html`: `12,033 B`, SHA-256 prefix `33a5af1dee5e` (exact match).
    - `/resistivity.html`: `13,057 B`, SHA-256 prefix `3a0b880cf567` (exact match).

## 7. Stage 15 Batch 15A Closure Status
- **Batch 15A status:** **Formally closed** on `main` via implementation PR [#74](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/74) (`b93c9a9267236e9d0bb71597cf8dab8d2a5737eb`) and docs-only closure PR [#75](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/75) (`4f17dc34d099c04208d675214172c66fab927efb`).

---

## 8. Stage 15 Batch 15B (`hubble-law.html`): Baseline, Approved Design & Scope
- **Pre-Batch 15B `main` HEAD:** `4f17dc34d099c04208d675214172c66fab927efb` (Stage 15 Batch 15A formally closed via PR [#75](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/75)).
- **Stage 15 Batch 15B implementation PR & merge commit:** PR [#76](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/76) (`stage-15/batch-15b`, remote branch deleted), squash-merged into `main` at **`a2d5c0ff5c98c7012639473f8dc5744796d943aa`** (squashed from independently reviewed HEAD `f6c93af13f2c805c2748266d7e6387697bd20dcd`).
- **Batch 15B scope (12 files changed):**
  - Production files (3): `hubble-law.html` (redesigned), `hubble-law-2d.js` (new `window.OSCHubble2D` renderer), `hubble-law-3d.js` (retired via `git rm`).
  - Migrated regression suites (9): `tests/science-browser.mjs`, `tests/stage4h-audit.mjs`, `tests/browser-checks.mjs`, `tests/stage10c-visual.mjs`, `tests/stage11-models.mjs`, `tests/stage11-visual.mjs`, `tests/stage14a-browser.mjs`, `tests/stage14b-browser.mjs`, `tests/stage14c-browser.mjs`.
  - Preserved boundaries: `lab-3d.js` and the other 6 3D laboratories remain untouched; all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.
- **Approved Batch 15B design-gate decisions:**
  1. **Option A 2D dark-space architecture:** Replace Hubble's 3D projection with a full-width dark 2D expanding-space view (`#spaceViz`, `hubble-law-2d.js`) placed above controls and above the full-width present-day Hubble graph (`#graphViz`).
  2. **Event-driven scale factor (`#scaleA`):** Add `#scaleA` (`0.70` to `1.40`, step `0.05`, default `1.00` = present day) with zero idle `requestAnimationFrame`. Keep comoving coordinates fixed while proper distance scales as `d(a) = a * d0`.
  3. **Strict separation of `a` from the present-day Hubble plot:** Keep `#graphViz` strictly on present-day measurements (`v0 = H0 * d0`) on the fixed non-autoscaling `0 to 300 Mpc` / `0 to 30,000 km/s` domain; changing `a` does not move plotted points or alter the fitted OLS slope; explicitly disclose `v(t) = H(t) * d(t)` at arbitrary cosmic time rather than claiming `v = H0 * d(a)`.
  4. **Observer-frame invariance (`Observer A` and `Observer B`):** Keep all galaxies (including the selected target at fixed comoving coordinate `(χ_A, 0)`) at fixed comoving positions; recalculate relative distance `d0 = |r_i - r_O|`, present-day recession velocity `v0 = H0 * (r_i - r_O)` at exact uniform vector scale without foreshortening or silent clipping, low-`z` redshift `z ≈ v0 / c`, and H-alpha shift `656.47 * (1 + z) nm` relative to the active observer; keep recorded graph measurements strictly separate per observer frame (`framePoints = { A: [], B: [] }`) so both frames independently recover the same `H0`.
  5. **Two distinct redshift demonstrations:** Separate the selected nearby galaxy's low-`z` H-alpha shift from the illustrative expanding-space photon wavelength stretch (`a_emit = 0.70 -> a`, `λ / λ_emit = a / a_emit`), noting invariant local light speed `c`.
  6. **Controls and cues:** Remove `#noise` and random scatter (retaining optional `peculiarVelocity = 0` default in `OSCModels.hubbleValues`); retain `#showRedshiftCue` (default unchecked) toggling the H-alpha spectrum strip and through-origin OLS slope.

## 9. Batch 15B Findings Register (9-Field Schema)

| Field | `F15B-1` | `F15B-2` | `F15B-3` |
| --- | --- | --- | --- |
| **1. Lab & component** | `hubble-law.html` & `hubble-law-2d.js` (selected target, `#result`, `#graphViz`, H-alpha strip) | `hubble-law-2d.js` (selected-target velocity arrow) | `hubble-law.html` & `hubble-law-2d.js` (`#spaceViz` and `#graphViz` at `390 px`) |
| **2. Problem** | Initial PR `#76` kept the selected target anchored to Observer A `(0, 0)` when switching to Observer B, leaving target velocity, redshift, H-alpha, and `#result` unchanged across frames and risking cross-frame mixing of graph points. | Initial PR `#76` clamped the target arrow endpoint with `Math.min(1018, targX + targVelPx)`, silently shortening the `H0 = 90, d = 300, a = 1.40` arrow (`108.0 px` expected) by ~29% at the right boundary. | At `390 px`, fixed desktop viewBoxes (`1040 x 500` and `920 x 400`) shrank internal HUD text, labels, axis ticks, and annotations to uncomfortable mobile reading sizes. |
| **3. Classification** | Scientific & Pedagogical | Scientific & Technical | Pedagogical & Technical (Visual) |
| **4. Reproduction** | Switch `Observer A` -> `Observer B` on `hubble-law.html` at `53a4a113` and inspect target ray, arrow, HUD, H-alpha strip, and `#result`. | Set `H0 = 90`, `d = 300`, `a = 1.40` at `53a4a113` and measure rendered target arrow length in `#spaceViz`. | Inspect `hubble-law-2d-390.png` from Artifact `17462207164` (`28948227`). |
| **5. Supporting evidence** | Independent source & visual review (`E1-SOURCE`, `E4-VISUAL`). | Independent source review (`E1-SOURCE`). | Independent direct screenshot inspection (`E4-VISUAL`, Artifact `17462207164`). |
| **6. Proposed correction** | Add `OSCHubble2D.targetRelative(H, targetX, observerId, a)` with fixed target comoving coordinate `(χ_A, 0)`, relocate Observer B to `(80, 64)` so all relative target values fit `0 to 300 Mpc`, update ray/arrow/HUD/readout/H-alpha strip to active observer, and store recorded graph measurements separately per observer frame. | Remove `Math.min(1018, ...)` clamp and adjust 2D framing (`ORIGIN_X = 400`, `ORIGIN_Y = 230`, `MPC_TO_PX = 1.15`, `VEL_PX_PER_KMS = 0.0040`) so worst-case `108.0 px` arrow ends cleanly at `x = 991.0 <= 1018`. | Add compact mobile viewBox layouts (`<= 560 px`) for `#spaceViz` (`420 x 488`, uniform `COMPACT_VEL_PX_PER_KMS = 0.0018`) and `#graphViz` (`420 x 286/374`) with readable stacked HUD cards, concise axis labels, and two-line H-alpha header while keeping desktop/tablet unchanged. |
| **7. Acceptance criteria** | Target comoving coordinate stays fixed while `d0`, `v0`, `z`, `Hα`, `#result`, and H-alpha strip update to active observer; Frame A and Frame B measurements stay separate and each independently recovers `H0`. | Rendered target arrow at `H0 = 90, d = 300, a = 1.40` equals `108.0 px` (within `0.35 px`) and stays inside `#spaceViz` bounds (`x2 <= 1020`). | At `390 px`, `#spaceViz` and `#graphViz` switch to `compact`, rendered SVG HUD/tick/axis-title text heights are `>= 9.0 CSS px`, zero overlap/clipping/overflow, and `768 / 1440 px` remain `desktop`. |
| **8. Verification method** | `E1-SOURCE`, `tests/stage11-models.mjs` (`E2-AUTO`), `tests/stage11-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage11-models.mjs` (`E2-AUTO`), `tests/stage11-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage11-models.mjs` (`E2-AUTO`), `tests/stage11-visual.mjs` & `tests/stage14b-browser.mjs` (`E3-BROWSER`), `E4-VISUAL` (Artifact `17464741160`), `E6-PROD`. |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#76`, merge `a2d5c0ff`, Run `#50866600723` 3/3) | `Resolved; deployed to production` (PR `#76`, merge `a2d5c0ff`, Run `#50866600723` 3/3) | `Resolved; deployed to production` (PR `#76`, merge `a2d5c0ff`, Run `#50866600723` 3/3) |

| Field | `F15B-4` |
| --- | --- |
| **1. Lab & component** | `hubble-law.html` & `hubble-law-2d.js` (overall pedagogical architecture, animation, light propagation, galaxy selection, measurement panel) |
| **2. Problem** | Although PR `#76` (`a2d5c0ff`) passed all technical, regression, and deployment checks, its static scale-factor Option A design does not deliver the user's intended animated, interactive pedagogical experience: galaxies do not continuously recede from the observer, emitted light waves do not visibly travel and stretch in wavelength during propagation through expanding space, and learners cannot directly click or tap individual galaxies to inspect their measurements. |
| **3. Classification** | Pedagogical (Substantive Design Mismatch) |
| **4. Reproduction** | Inspect deployed `hubble-law.html` at `a2d5c0ff` and compare against the user's clarified pedagogical intent during PR `#77` closure review. |
| **5. Supporting evidence** | Independent closure review of PR `#77` (`df9ccef89257680b7e6b6ea707ff1f7c5b3f78b5`) and explicit user pedagogical clarification. |
| **6. Proposed correction** | Execute the Batch 15B Corrective Redesign Workstream (Section 13): animated expanding-universe model with continuous galaxy recession, visible in-flight light-wave propagation and wavelength stretching, fixed present-day Hubble constant `H0` (no `H0` slider), click/tap individual galaxy selection with subdued unselected galaxies, full selected-galaxy measurement panel (`d0`, `v0`, `f_emit`, `f_obs`, `Delta f`, `z`, `lambda_emit`, `lambda_obs`) anchored to a known reference spectral line, and animation/signal-following controls. |
| **7. Acceptance criteria** | Corrective redesign reviewed at design gate, implemented, verified across `E1-SOURCE`, `E2-AUTO`, `E3-BROWSER` (Chromium, Firefox, WebKit), `E4-VISUAL` (desktop, tablet, mobile screenshots inspected), and `E6-PROD`, with `E5-DEVICE` recorded separately, and formally approved for Batch 15B closure. |
| **8. Verification method** | Design-gate review, `E1-SOURCE`, `E2-AUTO`, `E3-BROWSER`, `E4-VISUAL`, `E6-PROD` (with `E5-DEVICE` tracked separately). |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#78`, merge `62771547`, Run `#50947895124` 3/3) |

| Field | `F15B-4-R1` | `F15B-4-R2` | `F15B-4-R3` | `F15B-4-R4` |
| --- | --- | --- | --- | --- |
| **1. Lab & component** | `hubble-law-2d.js` (`buildWavePaths`, `wavePhase`, `tests/stage11-models.mjs`) | `hubble-law-2d.js`, `hubble-law.html`, and migrated Hubble tests (12-galaxy distribution) | `hubble-law-2d.js` & `hubble-law.html` (`Follow light signal` late-cycle / endpoint launch) | `hubble-law-2d.js` & `tests/stage11-visual.mjs` (in-flight crest-spacing measurement cue) |
| **2. Problem** | Initial PR `#78` wave animation used a global-wavelength phase shift (`VISUAL_STRETCH_GAIN`), causing local phase speed `omega_local / k_local` to vary across space instead of staying invariant. | Initial PR `#78` compressed the galaxy distribution to `85 to 300 Mpc` instead of matching the approved 12-galaxy distribution starting at `40 Mpc`. | Launching `Follow light signal` late in the `16.0 s` animation cycle or at the endpoint could leave the photon unable to reach the observer before the animation stopped. | In-flight wavelength stretching lacked an explicit on-canvas crest-spacing measurement cue showing wavelength expansion during propagation. |
| **3. Classification** | Scientific | Pedagogical & Technical | Pedagogical & Technical | Pedagogical & Visual |
| **4. Reproduction** | Measure local phase speed `omega_local / k_local` along the animated light wave in initial PR `#78` `hubble-law-2d.js`. | Inspect the 12 galaxy comoving distances in initial PR `#78` `hubble-law-2d.js`. | Click `Follow light signal` near or at `t = 16.0 s` for a distant galaxy such as `G12` (`300 Mpc`). | Inspect the animated light wave during `Follow light signal` in initial PR `#78`. |
| **5. Supporting evidence** | Independent PR `#78` scientific review (`E1-SOURCE`). | Independent PR `#78` source & design-gate review (`E1-SOURCE`). | Independent PR `#78` interaction review (`E1-SOURCE`). | Independent PR `#78` visual & pedagogical review (`E1-SOURCE`, `E4-VISUAL`). |
| **6. Proposed correction** | Derive `wavePhase(d0, chi, t, isCompact)` from FLRW null-geodesic emission time with constant `C_VIS_MPC_PER_S = 28.0 Mpc/s` (up to `~1.45x` animated crest stretch at `300 Mpc`) so `v_phase = omega_local / k_local === C_VIS_MPC_PER_S` identically everywhere; remove `VISUAL_STRETCH_GAIN`; add central-difference assertions in `tests/stage11-models.mjs`. | Restore the exact approved 12-galaxy distribution (`40, 65, 90, 115, 140, 165, 190, 215, 240, 265, 285, 300 Mpc`; `G1 = 40`, `G6 = 165`, `G12 = 300 Mpc`) with `>= 17 deg` ray separation and `>= 44 CSS px` non-overlapping hit targets across `1440 / 768 / 390 px`; update affected tests. | Add `canCompleteBeforeEndpoint(d0, launchT)` so late-launched or endpoint `Follow light signal` runs automatically restart from `a = 1.00`, preserve galaxy selection, set `restartedForSignal: true`, display an explicit restart notice in HUD and `#animReadout`, and complete arrival before `16.0 s`; add `G12` late-launch regression tests. | Add a live crest-spacing dimension bracket (`data-hl-crest-bracket="true"`, `data-hl-bracket-px`, `data-hl-bracket-ratio`) and `lambda = ...x lambda_0` pill (plus arrival badge), and verify increasing bracket dimensions in `tests/stage11-visual.mjs`. |
| **7. Acceptance criteria** | Central-difference checks confirm invariant `v_phase = C_VIS_MPC_PER_S`, local wavelength, local frequency, and stretch ratio across 3 galaxies, 5 positions, 5 times, and both layouts; `VISUAL_STRETCH_GAIN` removed. | All 12 exact approved distances restored (`G1 = 40`, `G6 = 165`, `G12 = 300 Mpc`), `>= 17 deg` ray separation, and `>= 44 CSS px` non-overlapping hit targets across `1440 / 768 / 390 px`. | Late-cycle or endpoint `Follow light signal` restarts cleanly from `a = 1.00`, keeps selection, sets `restartedForSignal: true`, displays restart notice, and reaches observer before `16.0 s`. | Crest-spacing bracket and `lambda = ...x lambda_0` pill render cleanly without overlap and show monotonically increasing crest spacing as the photon travels. |
| **8. Verification method** | `E1-SOURCE`, `tests/stage11-models.mjs` (`E2-AUTO`), `E3-BROWSER`, `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage11-models.mjs` (`E2-AUTO`), `tests/stage11-visual.mjs` & `tests/stage14b-browser.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage11-models.mjs` (`E2-AUTO`), `tests/stage11-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage11-visual.mjs` (`E3-BROWSER`), `E4-VISUAL` (Artifact `17496135300`), `E6-PROD`. |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#78`, merge `62771547`, Run `#50947895124` 3/3) | `Resolved; deployed to production` (PR `#78`, merge `62771547`, Run `#50947895124` 3/3) | `Resolved; deployed to production` (PR `#78`, merge `62771547`, Run `#50947895124` 3/3) | `Resolved; deployed to production` (PR `#78`, merge `62771547`, Run `#50947895124` 3/3) |

## 10. Test-Contract Migration Notes (Batch 15B)

No scientific or visual assertion was weakened. Every test update corresponds directly to retiring Hubble's 3D camera view and adopting the approved Option A 2D expanding-space architecture:

| Changed Policy / Contract | Affected Test File & Assertion | Action | Replacement Check & Rationale |
| --- | --- | --- | --- |
| `#noise` slider removed and replaced by `#scaleA` | `tests/science-browser.mjs`, `tests/stage4h-audit.mjs` | `Migrated` | Updated Hubble control checks from `#noise` to `#scaleA` and retained exact `H0 * d` velocity, redshift, and measurement verification. |
| Hubble retired from 3D camera/orbit canvas suite (`#viz3d` -> `#spaceViz`) | `tests/browser-checks.mjs`, `tests/stage10c-visual.mjs`, `tests/stage14a-browser.mjs`, `tests/stage14b-browser.mjs`, `tests/stage14c-browser.mjs` | `Migrated` | Removed Hubble from the 7-lab 3D camera/touch suite (leaving the other 6 3D labs covered under unchanged assertions) and added 2D `#spaceViz` overlap, clipping, and responsive layout checks across `1440 / 768 / 390 px`. |
| `OSCHubble3D` replaced by `OSCHubble2D` (`targetRelative`, `observerFrame`, `properDistance`, `illustrativePhotonStretch`) | `tests/stage11-models.mjs` | `Migrated & Extended` | Verified deterministic 2D galaxy population, Observer A/B invariance, comoving invariance, `d(a) = a * d0`, photon stretch `a / 0.70`, observer-relative target (`F15B-1`), and unclipped desktop & compact arrow-tip bounds across the full parameter space (`50,928` total assertions). |
| Hubble 3D visual suite replaced by 2D expanding-space & responsive suite | `tests/stage11-visual.mjs` | `Migrated & Extended` | Added 5 2D Hubble screenshot cases (`default-1440`, `obsB-1440`, `expanded-cue-1440`, `768`, `390`) with assertions for Observer B target updates, per-observer measurement separation, `H = 90, d = 300, a = 1.40` unclipped `108.0 px` arrow (`F15B-2`), scale-factor independence of present-day graph points, and `>= 9.0 CSS px` mobile SVG text legibility (`F15B-3`). |

## 11. Batch 15B Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`)

| Lifecycle Stage | Status | Record |
| --- | --- | --- |
| **1. Generated** | Complete | 5 Hubble 2D PNGs (`default-1440`, `obsB-1440`, `expanded-cue-1440`, `768`, `390`) generated across iterative Chromium runs (`#50834948678`, `#50845338410`, `#50858032293`) and regenerated on the final reviewed HEAD `f6c93af13f2c805c2748266d7e6387697bd20dcd` in Run `#50862034103` (Job `156986143855`). |
| **2. Available** | Complete | Final Chromium Artifact `17464741160` (`stage11-screenshots-chromium`, `16,303,145` bytes) downloaded and extracted locally. |
| **3. Inspected** | Complete (5/5 final Hubble PNGs) | All **5/5** final Hubble PNGs from Artifact `17464741160` (`hubble-law-2d-390.png`, `hubble-law-2d-768.png`, `hubble-law-2d-default-1440.png`, `hubble-law-2d-obsB-1440.png`, `hubble-law-2d-expanded-cue-1440.png`) were directly opened and visually inspected (and independently re-opened during final PR review). Other non-Hubble screenshots in Artifact `17464741160` were verified by CI assertions and not individually opened. |
| **4. Findings Recorded** | Complete | Earlier passes caught and resolved initial `Target`/`Obs B` pill overlap and photon-label spacing (`53a4a113`), `F15B-1` observer-relative target & `F15B-2` upper-boundary arrow scaling (`28948227`), and `F15B-3` mobile legibility (`f6c93af1`). Final 5/5 inspection confirmed readable stacked HUDs, graph axes/ticks, and H-alpha header at `390 px`, clean Observer B ray/arrow re-anchoring, and unchanged clean `768 / 1440 px` layouts with zero overlap, clipping, or horizontal overflow. |

## 12. Batch 15B Verification Evidence, Post-Merge Record & Limitations
- **`E1-SOURCE`:** Verified across `hubble-law.html`, `hubble-law-2d.js`, removal of `hubble-law-3d.js`, and all 9 migrated test files. `lab-3d.js`, the other 6 3D labs, and all five deliberate design boundaries remain untouched.
- **`E2-AUTO`:** Local and CI direct model suites passed: `tests/science-models.mjs` (**1,059/1,059**), `tests/stage8b-models.mjs` (passed), `tests/stage10c-models.mjs` (**7,655/7,655**), and `tests/stage11-models.mjs` (**50,928/50,928**).
- **`E3-BROWSER` (Pre-Merge PR `#76` & Post-Merge `main` Three-Engine CI):**
  - **Pre-merge final PR `#76` HEAD (`f6c93af13f2c805c2748266d7e6387697bd20dcd`):** `Laboratory regression checks` ([Run #50862034103](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50862034103)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `156986143855` (`success`; Artifact `stage11-screenshots-chromium` `17464741160`).
    - `browser (firefox)`: Job `156986143099` (`success`).
    - `browser (webkit)`: Job `156986143589` (`success`).
  - **Post-merge `main` (`a2d5c0ff5c98c7012639473f8dc5744796d943aa`):** `Laboratory regression checks` ([Run #50866600723](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50866600723)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `157002211718` (`success`).
    - `browser (firefox)`: Job `157002211377` (`success`).
    - `browser (webkit)`: Job `157002211661` (`success`).
  - **Separate non-blocking historical CI qualifications:** Historical Stage 3 paired comparison workflows `Stage 3 paired performance comparison` ([Run #50866600610](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50866600610)) and `Stage 3D paired stability comparison` ([Run #50866600789](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50866600789)) failed on `a2d5c0ff`, matching the documented non-blocking historical qualifications retained from Stages 11, 13, 14, and Batch 15A.
- **`E4-VISUAL`:** Complete for all 5/5 final Hubble screenshots in Artifact `17464741160` (all 5 directly opened and inspected; other screenshots in the artifact were verified by CI assertions and not individually opened).
- **`E5-DEVICE`:** **Not performed (physical touch/mobile hardware unavailable in this environment).** Responsive checks in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD` (Deployment & Live Production Verification on `a2d5c0ff5c98c7012639473f8dc5744796d943aa`):**
  - **GitHub Pages build and deployment:** [Run #50866598372](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50866598372) succeeded on attempt 1.
  - **Production verification workflow:** [Run #50866600965](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50866600965) succeeded (`verify` Job `157002211834`) on attempt 1.
  - **Live HTTP & SHA-256 verification (`https://open-science-learning.github.io/` vs. `main` `a2d5c0ff5c98c7012639473f8dc5744796d943aa`):**
    - `/hubble-law.html`: HTTP `200`, `23,027 B`, SHA-256 `126a85cd66b5065e06ce5a0c74ee80a18d485437c5f075d3aa361ad369994c73` (exact byte-for-byte match).
    - `/hubble-law-2d.js`: HTTP `200`, `24,130 B`, SHA-256 `1d5553daf4ec0dab77aa9b82637a27a241958a81b8083441f68cf768deaf91d3` (exact byte-for-byte match).
    - `/hubble-law-3d.js`: HTTP `404` (confirmed retired from live production).

## 13. Batch 15B Corrective Redesign Workstream: Animated Expanding-Universe Model (`F15B-4`)

During independent closure review of PR `#77` (`df9ccef89257680b7e6b6ea707ff1f7c5b3f78b5`), formal closure of Batch 15B was withheld. PR `#76` (`a2d5c0ff5c98c7012639473f8dc5744796d943aa`) remains merged on `main` and its technical, regression, and production verification remain valid, but its static scale-factor design does not deliver the user's intended animated, interactive pedagogical experience. This corrective redesign is part of Batch 15B (not a separate unrelated task), and Batch 15B remains open until it is implemented, independently reviewed, deployed, and verified.

### Consolidated Corrective Design Specification
1. **A. Central animation:**
   - Show an observer and a population of galaxies distributed around them, with all galaxies visible simultaneously.
   - Galaxies visibly recede from the observer as space expands, with more distant galaxies receding faster.
   - The observer remains the reference point, and expansion is continuous and visibly animated rather than a static illustration.
2. **B. Light propagation and cosmological redshift:**
   - Each galaxy emits a visible light wave towards the observer travelling through the intervening expanding space.
   - Increase the distance between successive wave crests as the light propagates so wavelength stretching is visible during the journey, not merely via separate before-and-after diagrams.
   - Display emitted and received wavelengths and frequencies, and make clear that local light speed remains `c` (the light is not slowing down).
3. **C. Fixed present-day Hubble constant:**
   - Use a fixed present-day Hubble constant `H0` with no slider to vary `H0`.
   - Keep the present-day Hubble relationship `v0 = H0 * d0` as the quantitative reference.
   - Do not imply that the Hubble parameter `H(t)` remains constant throughout cosmic history, and distinguish present-day reference measurements from quantities changing during the animation.
4. **D. Galaxy selection:**
   - Display all galaxies simultaneously in the default state, with unselected galaxies semi-transparent and visually subdued.
   - Allow clicking or tapping any galaxy to make it fully opaque and visually prominent while highlighting its emitted light wave and propagation towards the observer, keeping all other galaxies visible but subdued.
   - Allow selection to transfer directly to another galaxy, provide a clear way to return to the unselected overview, and preserve the selected galaxy's highlight while the animation runs.
5. **E. Selected-galaxy measurement panel:**
   - Display all eight quantities for the selected galaxy using a known reference spectral line so frequency and wavelength shifts are physically meaningful:
     - Present-day distance (`d0`)
     - Present-day recession velocity (`v0`)
     - Emitted frequency (`f_emit`)
     - Observed frequency (`f_obs`)
     - Frequency shift (`Delta f`)
     - Redshift (`z`)
     - Emitted wavelength (`lambda_emit`)
     - Observed wavelength (`lambda_obs`)
   - Make the redshift relationship `z = (f_emit / f_obs) - 1` available to students.
6. **F. Animation controls:**
   - Provide Play, Pause, Reset, individual galaxy selection, show/hide light-wave propagation, follow an individual light signal, and inspection of the selected galaxy's measurements.
7. **G. Scientific and pedagogical requirements:**
   - Keep galaxies at fixed comoving positions while their proper distances increase, distinguishing changing proper distance from fixed comoving separation.
   - Make the distance-recession velocity relationship clear, show wavelength stretching as a consequence of expansion during photon propagation, avoid suggesting galaxies move through stationary space, and avoid confusing cosmological redshift with ordinary Doppler motion.
   - Design the animation for prediction, comparison, and investigation rather than passive observation.
8. **H. Technical and verification requirements:**
   - Review the existing implementation and model contracts before designing the replacement, and preserve unrelated laboratory functionality and shared architecture.
   - Keep animation event-driven / bounded and avoid unnecessary idle rendering when paused.
   - Independently verify scientific correctness, pedagogical effectiveness, and technical reliability across Chromium, Firefox, and WebKit.
   - Capture and directly inspect desktop, tablet, and mobile screenshots; add model and browser assertions for galaxy selection, recession velocities, wave propagation, and frequency shifts; record physical-device testing (`E5-DEVICE`) separately from browser emulation (`E3-BROWSER`).

### Corrective Redesign Implementation, Test-Contract Migration & Verification (`PR #78`)
- **Documentation baseline before PR `#78`:** PR [#77](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/77) merged into `main` at `03b0934869824d8efc3f3fef63b0941bc415da08` (reviewed HEAD `a3d48a5e5561e2e2ac851ebc45c85cb0bc1a4eea`).
- **Implementation PR & merge commit:** PR [#78](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/78) (`stage-15/batch-15b-f15b4-redesign`, remote and local branch deleted), independently reviewed and approved at final HEAD **`8c9e61bbcd31f3a911c29053b741a0510fb8507b`** (10 commits, 10 files changed), squash-merged into `main` at **`627715473ac9f42a7273acd1859708ae7465d4c0`** (parent `03b0934869824d8efc3f3fef63b0941bc415da08`).
- **Changed files (10 files):**
  - Production files (2): `hubble-law.html`, `hubble-law-2d.js`.
  - Migrated regression suites (8): `tests/browser-checks.mjs`, `tests/science-browser.mjs`, `tests/stage4h-audit.mjs`, `tests/stage10c-models.mjs`, `tests/stage10c-visual.mjs`, `tests/stage11-models.mjs`, `tests/stage11-visual.mjs`, `tests/stage14b-browser.mjs`.
  - Preserved boundaries: `lab-3d.js`, the other 6 3D laboratories, and all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.
- **Test-Contract Migration Notes (`F15B-4`):**
  - Removed the variable `#H`, `#d`, `#scaleA`, and observer-switcher controls from `hubble-law.html` per the approved `F15B-4` design specification and migrated `tests/browser-checks.mjs`, `tests/science-browser.mjs`, `tests/stage4h-audit.mjs`, `tests/stage10c-models.mjs`, `tests/stage10c-visual.mjs`, `tests/stage11-models.mjs`, `tests/stage11-visual.mjs`, and `tests/stage14b-browser.mjs` to test the fixed present-day `H0 = 70 km/s/Mpc`, 12 clickable galaxies (`G1 = 40` to `G12 = 300 Mpc`), FLRW null-geodesic wave phase (`wavePhase()`), Play/Pause/Reset, `#showWaves`, `#followSignal` (including late-launch restart via `canCompleteBeforeEndpoint()`), live crest-spacing bracket (`data-hl-crest-bracket`), and the 8-quantity H-alpha measurement panel (`d0`, `v0`, `f_emit`, `f_obs`, `Delta f`, `z`, `lambda_emit`, `lambda_obs`). No scientific or visual assertion was weakened.
- **Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`, `F15B-4`):**
  1. **Generated:** 6 final Hubble 2D PNGs (`hubble-law-2d-overview-1440.png`, `hubble-law-2d-selected-signal-1440.png`, `hubble-law-2d-endpoint-1440.png`, `hubble-law-2d-reduced-motion-1440.png`, `hubble-law-2d-768.png`, `hubble-law-2d-390.png`) generated on the final reviewed HEAD `8c9e61bbcd31f3a911c29053b741a0510fb8507b` in Chromium Job `157233803178` (Run `#50934175462`).
  2. **Available:** Final Chromium Artifact `17496135300` (`stage11-screenshots-chromium`, `17,431,629` bytes) downloaded and extracted locally.
  3. **Inspected:** All **6/6** final Hubble PNGs from Artifact `17496135300` were directly opened and visually inspected (and independently re-opened during PR `#78` review). Other non-Hubble screenshots in Artifact `17496135300` were verified by CI assertions and not individually opened.
  4. **Findings Recorded:** Inspection confirmed clean 12-galaxy spatial layout, visible subdued-vs-highlighted galaxy selection, live crest-spacing bracket and `lambda = ...x lambda_0` pill, clean endpoint and reduced-motion states, readable `768 px` and `390 px` responsive layouts, and zero overlap, clipping, or horizontal overflow.
- **Verification Evidence (`E1-SOURCE` through `E6-PROD`) for `PR #78` & `main` `62771547`:**
  - **`E1-SOURCE`:** Verified across `hubble-law.html`, `hubble-law-2d.js`, and all 8 migrated test files; `F15B-4` and `F15B-4-R1` through `F15B-4-R4` confirmed resolved in source.
  - **`E2-AUTO`:** Local and CI suites passed on `8c9e61bb`: `tests/seo-checks.py` (SEO-1, 2, 4, 5, 6 passed), `tests/science-models.mjs` (**1,059/1,059**), `tests/stage8b-models.mjs` (passed), `tests/stage10c-models.mjs` (**7,655/7,655**), and `tests/stage11-models.mjs` (**51,592/51,592**, including central-difference FLRW local phase-speed invariance checks).
  - **`E3-BROWSER` (Pre-Merge PR `#78` & Post-Merge `main` Three-Engine CI):**
    - **Pre-merge final PR `#78` HEAD (`8c9e61bbcd31f3a911c29053b741a0510fb8507b`):** `Laboratory regression checks` ([Run #50934175462](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50934175462)) passed **3/3 on attempt 1**:
      - `browser (chromium)`: Job `157233803178` (`success`; Artifact `stage11-screenshots-chromium` `17496135300`).
      - `browser (firefox)`: Job `157233802728` (`success`).
      - `browser (webkit)`: Job `157233802989` (`success`).
    - **Post-merge `main` (`627715473ac9f42a7273acd1859708ae7465d4c0`):** `Laboratory regression checks` ([Run #50947895124](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50947895124)) passed **3/3 on attempt 1**:
      - `browser (chromium)`: Job `157279821388` (`success`).
      - `browser (firefox)`: Job `157279821647` (`success`).
      - `browser (webkit)`: Job `157279821786` (`success`).
    - **Separate non-blocking historical CI qualifications:** Historical Stage 3 paired comparison workflows `Stage 3 paired performance comparison` ([Run #50947894877](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50947894877)) and `Stage 3D paired stability comparison` ([Run #50947895016](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50947895016)) failed on `62771547`, matching the documented non-blocking historical qualifications retained from Stages 11, 13, 14, Batch 15A, and PR `#76`.
  - **`E4-VISUAL`:** Complete for all **6/6** final Hubble screenshots in Artifact `17496135300` (all 6 directly opened and inspected; other non-Hubble screenshots in the artifact were verified by CI assertions and not individually opened).
  - **`E5-DEVICE`:** **Not performed (physical touch/mobile hardware unavailable in this environment).** Responsive and touch-target checks in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
  - **`E6-PROD` (Deployment & Live Production Verification on `627715473ac9f42a7273acd1859708ae7465d4c0`):**
    - **GitHub Pages build and deployment:** [Run #50947892919](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50947892919) succeeded on attempt 1.
    - **Production verification workflow:** [Run #50947895117](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50947895117) succeeded on attempt 1.
    - **Live HTTP & SHA-256 verification (`https://open-science-learning.github.io/` vs. `git show 627715473ac9f42a7273acd1859708ae7465d4c0:<file>`):**
      - `/hubble-law.html`: HTTP `200`, `26,822` UTF-8 bytes (`26,694` decoded Unicode characters; `89` non-ASCII symbols add `128` UTF-8 bytes), SHA-256 `2752a4d1479824923e869c6c922d583b1f6e7d8fc949c1bcbed48630fadd66fa` (exact byte-for-byte match).
      - `/hubble-law-2d.js`: HTTP `200`, `32,126` UTF-8 bytes (`32,082` decoded Unicode characters; `36` non-ASCII symbols add `44` UTF-8 bytes), SHA-256 `23668e05c8092cb9a4de7e76d60910dea007e40cb85bc9a19ce03452262119bf` (exact byte-for-byte match).
      - `/hubble-law-3d.js`: HTTP `404` (confirmed retired from live production).
      - **Measurement reconciliation note:** An earlier informal post-merge summary for PR `#78` reported the decoded Unicode string lengths (`26,694` and `32,082` characters) under a "bytes" label. Direct raw-byte verification (`curl` + `sha256sum` / `len(bytes)` vs. `git show 627715473ac9f42a7273acd1859708ae7465d4c0`) confirms the deployed files never changed; the authoritative raw UTF-8 octet sizes are `26,822 B` and `32,126 B` with the exact SHA-256 digests above.

## 14. Stage 15 Batch 15B Closure Record
- **Batch 15A status:** Formally closed (`b93c9a92` / PR `#74`, closure PR `#75` `4f17dc34`).
- **Batch 15B status:** **Formally closed** via implementation PRs `#76` (`a2d5c0ff`), `#78` (`62771547`), and docs-only closure PR `#79` (`62e9ecba3ebcccc2b69ec527a215ed08dcaa3cce`, authorised HEAD `a6efc105627cc86b88b396cc23a28a60d3669795`; post-merge Pages `#50957667048`, Production verification `#50957669067`, and 3-engine regression `#50957668766` all passed 3/3 on attempt 1).

---

## 15. Stage 15 Batch 15C-1 (`bridge-rectifier.html` & `potential-divider.html`): Baseline, Approved Design & Findings Register
- **Pre-Batch 15C-1 `main` HEAD:** `62e9ecba3ebcccc2b69ec527a215ed08dcaa3cce` (Batch 15B formally closed via PR [#79](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/79)).
- **Implementation PR & merge commit:** PR [#80](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/80) (`stage-15/batch-15c-1`, remote and local branch deleted), independently reviewed and approved at final HEAD **`32db2eab0c8c8fce644c63e65e685197dcaf0406`** (4 commits, 6 files changed), squash-merged into `main` at **`64b137f035c1725f72dbd893ce723edff0ca20eb`** (parent `62e9ecba3ebcccc2b69ec527a215ed08dcaa3cce`).
- **Sequencing:** Batch 15C is explicitly split into **Batch 15C-1** (electricity corrective workstream: `bridge-rectifier.html` and `potential-divider.html`) and **Batch 15C-2** (retained astrophysics workstream: `stellar-life-cycle.html` and `stellar-radius.html`, gated behind Batch 15C-1 formal closure and separate user authorisation).
- **Batch 15C-1 scope (6 files changed in PR `#80`):**
  - Production files (2): `bridge-rectifier.html`, `potential-divider.html`.
  - Migrated regression suites (2): `tests/stage4d-audit.mjs`, `tests/stage10c-visual.mjs`.
  - Audit & roadmap documentation (2): `.github/STAGE-15-AUDIT.md`, `.github/ROADMAP.md`.
  - Preserved boundaries: `stellar-life-cycle.html`, `stellar-radius.html`, `ac-rlc.html`, and all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.

### Batch 15C-1 Findings Register (9-Field Schema)

| Field | `F15C1-1` | `F15C1-2` | `F15C1-3` | `F15C1-4` |
| --- | --- | --- | --- | --- |
| **1. Lab & component** | `bridge-rectifier.html` (circuit loop, AC polarity, diode-pair switching, load polarity/`I_load`, playback rAF) | `potential-divider.html` (workspace layout & `#viz` `viewBox`) | `potential-divider.html` (automatic NTC/LDR characteristic graphs) | `potential-divider.html` (consistent `0.00 V` voltage formatting) |
| **2. Problem** | Closed conventional-current loop and switching state were hidden behind unchecked `#showPath`; live `AC A`/`AC B` polarity markers and load `+`/`-`/`I_load` labels were absent; `animate()` ran idle `requestAnimationFrame` callbacks while paused. | Fixed `720 x 475` `viewBox` left ~179 units of blank vertical space below the circuit when `#showShare` was unchecked, pushing controls down the page. | No automatic characteristic graph existed to show how `Vout` varies with temperature (NTC) or illumination (LDR). | `scientificDisplay3` stripped trailing zeros (`4 V`, `6 V`), creating inconsistent voltage precision across controls, diagram, and readouts. |
| **3. Classification** | Scientific, Pedagogical & Technical | Pedagogical & Technical (Visual) | Scientific & Pedagogical | Pedagogical & Technical |
| **4. Reproduction** | Load `bridge-rectifier.html` at `62e9ecba` with default unchecked `#showPath`, step through `90°`, `0°`, `270°`, and inspect rAF activity while paused. | Load `potential-divider.html` at `62e9ecba` (`1440 / 768 / 390 px`) with `#showShare` unchecked. | Select `NTC thermistor` or `LDR` on `potential-divider.html` at `62e9ecba`. | Set `Vs = 6 V`, `R1 = 10 kΩ`, `R2 = 20 kΩ` on `potential-divider.html` at `62e9ecba` (`Vout` displays `4 V` instead of `4.00 V`). |
| **5. Supporting evidence** | Source inspection (`E1-SOURCE`) and user Batch 15C planning review. | Source inspection (`E1-SOURCE`) and user Batch 15C planning review. | Source inspection (`E1-SOURCE`) and user Batch 15C planning review. | Source inspection (`E1-SOURCE`) and user Batch 15C planning review. |
| **6. Proposed correction** | Render complete closed conventional-current loop (`AC A -> D1 -> Load -> D4 -> AC B` and `AC B -> D2 -> Load -> D3 -> AC A`), live `AC A`/`AC B` polarity badges, explicit active-pair and zero-crossing/dead-zone switching banner, and load `+`/`-`/`I_load` arrow by default; scope `#showPath` to graph threshold/phase cues; use event-driven rAF only while playing. | Use a two-column desktop workspace (`> 850 px`, `max-width: 1320px`, circuit left / controls & result right) stacking on `<= 850 px`, with adaptive `#viz` `viewBox` (`680 x 315` without share bar, `680 x 435` with share bar). | Automatically display `Vout` vs Temperature (`0 to 80 °C`) for NTC, `Vout` vs Illumination (`1 to 1000 lux`) for LDR, or both curves simultaneously when both sensors are selected (holding the other sensor constant), with no graph selector, fixed `0 to 12 V` y-axis, dashed `Vs` line, live operating point, and illustrative disclosure. | Format every displayed voltage (`#vo`, SVG labels, share bar, sensor operating points, `#result`) with `toFixed(2)` (`4.00 V`, `6.00 V`) while preserving full floating-point internal calculations and `data-volts` hooks. |
| **7. Acceptance criteria** | Default view shows full closed loop, polarity markers, switching state at `0°`, and downward `I_load`; `#showPath` toggles graph cues only; `rafId === null` when paused. | Desktop places circuit left of controls; mobile stacks cleanly; `viewBox` switches `680 x 315` <-> `680 x 435`; zero overlap or horizontal overflow. | Resistor-only hides graph; NTC shows NTC graph; LDR shows LDR graph; both show both graphs; fixed `0-12 V` scale; operating point matches `OSCModels.resistance()`. | Integer voltages display `4.00 V` / `6.00 V` everywhere; `10 V` split `1:2` displays `3.33 V` / `6.67 V` while `data-volts` retains `3.333333` / `6.666667`. |
| **8. Verification method** | `E1-SOURCE`, `E2-AUTO`, `tests/stage10c-visual.mjs` & `tests/stage4e-audit.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage4d-audit.mjs` & `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#80`, merge `64b137f0`, Run `#50976202489` 3/3) | `Resolved; deployed to production` (PR `#80`, merge `64b137f0`, Run `#50976202489` 3/3) | `Resolved; deployed to production` (PR `#80`, merge `64b137f0`, Run `#50976202489` 3/3) | `Resolved; deployed to production` (PR `#80`, merge `64b137f0`, Run `#50976202489` 3/3) |

### Test-Contract Migration Notes (Batch 15C-1)

| Changed Policy / Contract | Affected Test File & Assertion | Action | Replacement Check & Rationale |
| --- | --- | --- | --- |
| Potential divider voltage formatting standardised to 2 d.p. (`0.00 V`) | `tests/stage4d-audit.mjs`, `tests/stage10c-visual.mjs` | `Migrated & Extended` | Updated integer voltage expectations from `3 V` / `9 V` / `12 V` to `3.00 V` / `9.00 V` / `12.00 V` and added explicit `4.00 V` display + unrounded internal `data-volts` precision assertions. |
| Potential divider layout & automatic sensor graphs | `tests/stage10c-visual.mjs` | `Extended` | Added assertions for `680 x 315` / `680 x 435` adaptive `viewBox`, desktop circuit-left/controls-right layout, hidden resistor-only graph, automatic NTC / LDR / dual-sensor graphs, operating points, illustrative disclosure, and `potential-divider-sensors` screenshots at `1440 / 768 / 390 px`. |
| Bridge rectifier closed loop & switching always visible by default; `#showPath` scoped to graph threshold/phase markers; zero idle rAF | `tests/stage10c-visual.mjs` | `Extended` | Added pre-`#showPath` assertions verifying `[data-active-path="pos"]`, AC polarity badges, load `+`/`-`/`I_load`, zero-crossing/dead-zone switching, and `rafId === null` while paused, while retaining `verifyCueA11y('bridge-rectifier', 'showPath')` for graph cues. |

### Batch 15C-1 Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`)

| Lifecycle Stage | Status | Record |
| --- | --- | --- |
| **1. Generated** | Complete | 9 Batch 15C-1 PNGs (`bridge-rectifier`, `potential-divider`, `potential-divider-sensors` at `1440 / 768 / 390 px`) generated across initial Chromium pass (Artifact `17506333092`), polished pass (Artifact `17507695630`), and final reviewed HEAD `32db2eab0c8c8fce644c63e65e685197dcaf0406` in Chromium Job `157352058990` (Run `#50969774423`). |
| **2. Available** | Complete | Initial Artifact `17506333092`, updated Artifact `17507695630`, and final Artifact `17510666609` (`stage10c-screenshots-chromium`, `10,808,040` bytes) downloaded and extracted locally. |
| **3. Inspected** | Complete within documented scope | All **9/9** initial PNGs from Artifact `17506333092` were directly opened and visually inspected; 4 updated PNGs were re-inspected from Artifact `17507695630`; final `bridge-rectifier-390.png` was directly re-inspected from final Artifact `17510666609` after the `#result` wording update (the remaining 8 final PNGs in `17510666609` were verified by CI assertions and not individually re-opened). |
| **4. Findings Recorded** | Complete | Initial 9/9 inspection caught wire-through-label collisions on `bridge-rectifier` (`Load`, `+`, `-`, legend) and mobile voltmeter clearance on `potential-divider-sensors-390.png`, both fixed and visually re-verified in Artifact `17507695630`; final re-inspection of `bridge-rectifier-390.png` in Artifact `17510666609` confirmed clean rendering with zero overlap, clipping, or horizontal overflow. |

### Batch 15C-1 Verification Evidence, Post-Merge Record & Limitations
- **`E1-SOURCE`:** Verified across `bridge-rectifier.html`, `potential-divider.html`, `tests/stage4d-audit.mjs`, and `tests/stage10c-visual.mjs`. `stellar-life-cycle.html`, `stellar-radius.html`, `ac-rlc.html`, shared 3D infrastructure, and all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.
- **`E2-AUTO`:** Local and CI direct suites passed on `32db2eab`: `tests/seo-checks.py` (`SEO-1, 2, 4, 5, 6`), `tests/science-models.mjs` (**1,059/1,059**), and `tests/stage10c-models.mjs` (**7,655/7,655**).
- **`E3-BROWSER` (Pre-Merge PR `#80` & Post-Merge `main` Three-Engine CI):**
  - **Pre-merge final PR `#80` HEAD (`32db2eab0c8c8fce644c63e65e685197dcaf0406`):** `Laboratory regression checks` ([Run #50969774423](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50969774423)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `157352058990` (`success`; Artifact `stage10c-screenshots-chromium` `17510666609`).
    - `browser (firefox)`: Job `157352059252` (`success`).
    - `browser (webkit)`: Job `157352059321` (`success`).
  - **Post-merge `main` (`64b137f035c1725f72dbd893ce723edff0ca20eb`):** `Laboratory regression checks` ([Run #50976202489](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50976202489)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `157373171432` (`success`).
    - `browser (firefox)`: Job `157373171798` (`success`).
    - `browser (webkit)`: Job `157373171851` (`success`).
  - **Separate non-blocking historical CI qualifications:** Historical Stage 3 paired comparison workflows `Stage 3 paired performance comparison` ([Run #50976202470](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50976202470)) and `Stage 3D paired stability comparison` ([Run #50976202543](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50976202543)) failed on `64b137f0`, matching the documented non-blocking historical qualifications retained from Stages 11, 13, 14, and Batches 15A-15B.
  - **Non-blocking test-hardening note (from independent PR `#80` review):** Current browser tests verify the primary diode and load arrows; adding individual wire-segment arrow assertions and explicit `data-conducting` assertions for all four diodes is recorded as an optional future test-coverage improvement.
- **`E4-VISUAL`:** Complete within documented scope (9/9 initial PNGs from Artifact `17506333092` inspected, 4 polished PNGs from Artifact `17507695630` re-inspected, and final `bridge-rectifier-390.png` from final Artifact `17510666609` re-inspected; remaining 8 final PNGs in `17510666609` verified by CI assertions and not individually re-opened).
- **`E5-DEVICE`:** **Not performed (physical touch/mobile hardware unavailable in this environment).** Responsive checks in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD` (Deployment & Live Production Verification on `64b137f035c1725f72dbd893ce723edff0ca20eb`):**
  - **GitHub Pages build and deployment:** [Run #50976200964](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50976200964) succeeded on attempt 1 (`build` `157373173898`, `report-build-status` `157373452235`, `deploy` `157373452255`).
  - **Production verification workflow:** [Run #50976202500](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50976202500) succeeded on attempt 1 (`verify` `157373171435`).
  - **Live HTTP & SHA-256 verification (`https://open-science-learning.github.io/` vs. `git show 64b137f035c1725f72dbd893ce723edff0ca20eb:<file>`):**
    - `/bridge-rectifier.html`: HTTP `200`, `20,371` UTF-8 bytes (`20,312` decoded Unicode characters), SHA-256 `32980af20c1dbb8e07cdf121fe6502cde9b3b065db8079fb5a6abcb1189d11b2` (exact byte-for-byte match).
    - `/potential-divider.html`: HTTP `200`, `20,519` UTF-8 bytes (`20,463` decoded Unicode characters), SHA-256 `b39d4ce4a0013f06e41a653ec7fb092311b6abcfd9aaab0c43ab7dbc9da90666` (exact byte-for-byte match).

## 16. Stage 15 Batch 15C-1 Closure Record
- **Batch 15C-1 status:** **Formally closed** via implementation PR [#80](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/80) (`64b137f035c1725f72dbd893ce723edff0ca20eb`, authorised HEAD `32db2eab0c8c8fce644c63e65e685197dcaf0406`) and docs-only closure PR [#81](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/81) (`38edbafb925a08585423263491c6052816207785`, authorised HEAD `7bd531a4143b651a6ef870177fd17de0fcbb79c1`; post-merge Pages `#50986567204`, Production verification `#50986568793`, and 3-engine regression `#50986568815` all passed 3/3 on attempt 1).

---

## 17. Stage 15 Batch 15C-2 (`stellar-life-cycle.html` & `stellar-radius.html`): Baseline, Approved Design & Findings Register
- **Pre-Batch 15C-2 `main` HEAD:** `38edbafb925a08585423263491c6052816207785` (Batch 15C-1 formally closed via PR [#81](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/81)).
- **Implementation PR & merge commit:** PR [#82](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/82) (`stage-15/batch-15c-2`, remote and local branch deleted), independently reviewed and approved at final HEAD **`caf256881ab61bd2a5d003015d548ffdd4b55224`** (reviewed implementation HEAD `8e32bf00b9c7d86cf4515c44e0a969cd9744a1a0`, 5 commits, 6 files changed), squash-merged into `main` at **`a0fc65b7b228d32f6713c0483b221fc54e81de2f`** (parent `38edbafb925a08585423263491c6052816207785`).
- **Batch 15C-2 scope (6 files changed in PR `#82`):**
  - Production files (2): `stellar-life-cycle.html`, `stellar-radius.html`.
  - Extended regression suites (2): `tests/stage7g-browser.mjs`, `tests/stage4h-audit.mjs`.
  - Audit & roadmap documentation (2): `.github/STAGE-15-AUDIT.md`, `.github/ROADMAP.md`.
  - Preserved boundaries: `stage7g-models.js`, `stage8b-models.js`, `ac-rlc.html`, shared 3D infrastructure, and all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.

### Batch 15C-2 Findings Register (9-Field Schema)

| Field | `F15C2-1` | `F15C2-2` | `F15C2-3` | `F15C2-4` |
| --- | --- | --- | --- | --- |
| **1. Lab & component** | `stellar-life-cycle.html` (`#stageDuration`, `#result`, `#stageSvg` caption, `#scrubber` `aria-valuetext`, science note) | `stellar-life-cycle.html` (`#stageSvg`, `#playPause`, reduced-motion guard) | `stellar-radius.html` (`#labScene` star/Sun labels, meter card, scale bar, `#result`) | `stellar-radius.html` (`#zoomScale`) |
| **2. Problem** | Stage duration surfaces used informal `"Roughly lasts:"` / `"roughly"` wording instead of clear `"Typical duration:"` phrasing. | Clicking/tapping or activating `#stageSvg` with keyboard did not toggle playback, requiring users to move to `#playPause`. | Relative stellar radius mixed `1 R☉` / `solar radii` notation instead of consistent dimensionless `R / R☉` (with Sun = `1`). | `#zoomScale` displayed `Scale: 16 diagram units/R☉`, exposing arbitrary internal SVG coordinate units instead of a visual-only zoom multiplier. |
| **3. Classification** | Pedagogical | Pedagogical & Technical (Accessibility) | Scientific & Pedagogical | Pedagogical & Technical |
| **4. Reproduction** | Load `stellar-life-cycle.html` at `38edbafb` and inspect `#stageDuration`, `#result`, SVG caption, and `#scrubber` `aria-valuetext`. | Load `stellar-life-cycle.html` at `38edbafb` and click `#stageSvg` or focus it and press `Enter`/`Space`. | Load `stellar-radius.html` at `38edbafb` and inspect disk labels, `RADIUS` meter, scale bar, and `#result`. | Load `stellar-radius.html` at `38edbafb` and inspect `#zoomScale` across zoom steps. |
| **5. Supporting evidence** | Source audit (`E1-SOURCE`) and Batch 15C planning review. | Source audit (`E1-SOURCE`) and Batch 15C planning review. | Source audit (`E1-SOURCE`) and Batch 15C planning review. | Source audit (`E1-SOURCE`) and Batch 15C planning review. |
| **6. Proposed correction** | Standardise all four duration surfaces on `"Typical duration:"` / `"typical duration:"` while retaining the approximate-timescale explanation in the intro and `Explain the science`. | Make `#stageSvg` an accessible `role="button"` (`tabindex="0"`, `aria-pressed`) synchronised bidirectionally with `#playPause`; support click/tap and `Enter`/`Space` with `preventDefault()` and `e.repeat` guard; under reduced motion set `aria-disabled="true"`, default cursor, and no-op pointer/keyboard handlers; keep zero idle rAF when paused. | Display dimensionless `R / R☉` consistently across star label (`R / R☉ = ...`), Sun reference (`R / R☉ = 1`), meter heading (`RADIUS (R / R☉)`), and shared scale bar (`... R / R☉`), while preserving full physical `Radius: ... m` in `#result`. | Replace `diagram units/R☉` with `Display zoom: <mult>× (visual only)` anchored to default index `3` (`16 = 1×`, range `0.125×` to `6.25×`), preserving `sr = rel * scale`, shared linear disk scaling, and zoom bounds. |
| **7. Acceptance criteria** | All four duration surfaces use `Typical duration` / `typical duration`; zero `Roughly lasts` remains; approximate-timescale explanation preserved. | `#stageSvg` and `#playPause` `aria-pressed` stay synced on button click, SVG click, `Enter`, and `Space`; repeated keydown ignored; reduced motion is a clean no-op with `aria-disabled="true"` and `cursor: default`; `rafId === null` when paused. | Sun reads `R / R☉ = 1`; star, meter heading, and scale bar use `R / R☉`; `#result` retains `Radius: ... m` plus `(R / R☉ = ...)`; all existing disk-ratio checks pass. | `#zoomScale` reads `Display zoom: 1× (visual only)` at default, `0.125×` at min zoom, `6.25×` at max zoom; zero `diagram units` text; physical scaling unchanged. |
| **8. Verification method** | `E1-SOURCE`, `tests/stage7g-browser.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage7g-browser.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/science-browser.mjs` & `tests/stage4h-audit.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage4h-audit.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. |
| **9. Final disposition** | `Resolved; deployed to production` (PR `#82`, merge `a0fc65b7`, Run `#51024526180` 3/3) | `Resolved; deployed to production` (PR `#82`, merge `a0fc65b7`, Run `#51024526180` 3/3) | `Resolved; deployed to production` (PR `#82`, merge `a0fc65b7`, Run `#51024526180` 3/3) | `Resolved; deployed to production` (PR `#82`, merge `a0fc65b7`, Run `#51024526180` 3/3) |

### Test-Contract Migration Notes (Batch 15C-2)

| Changed Policy / Contract | Affected Test File & Assertion | Action | Replacement Check & Rationale |
| --- | --- | --- | --- |
| `stellar-life-cycle.html` duration wording updated to `Typical duration:` and `#stageSvg` made interactive | `tests/stage7g-browser.mjs` | `Extended` | Retained all existing progression, stage-jump, reduced-motion, and overflow checks; added assertions for `Typical duration:` across all 4 surfaces, bidirectional `#stageSvg` / `#playPause` `aria-pressed` sync, pointer click + `Enter`/`Space` + `e.repeat` guard, `rafId === null` while paused, and reduced-motion `#stageSvg` no-op. |
| `stellar-radius.html` standardised on dimensionless `R / R☉`, visual-only display zoom, and 3-viewport coverage | `tests/stage4h-audit.mjs` | `Extended` | Retained all existing disk-ratio, clipping, and zoom-bound checks; added `768 px` tablet viewport (`evidence.length` `16 -> 24`) and assertions for `R / R☉ = 1`, `RADIUS (R / R☉)`, scale bar, physical `Radius: ... m` in `#result`, `Display zoom: 1× / 0.125× / 6.25× (visual only)`, and absence of `diagram units`. |

### Batch 15C-2 Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`)

| Lifecycle Stage | Status | Record |
| --- | --- | --- |
| **1. Generated** | Complete | 4 `stellar-life-cycle` PNGs (`1440-1msun-stable`, `1440-15msun-sn`, `768-1msun-stable`, `390-1msun-stable`) and 12 `stellar-radius` PNGs (`default`, `cool-luminous-clipped`, `zoomed-out`, `hot-faint-zoomed` across `1440 / 768 / 390 px`, alongside 12 `hubble-law` PNGs in the `stage4h` suite) generated on implementation HEAD `8e32bf00b9c7d86cf4515c44e0a969cd9744a1a0` in Chromium Job `157481107523` (Run `#51009253770`). |
| **2. Available** | Complete | Final Chromium Artifacts `17525939381` (`stage7g-screenshots-chromium`, `726,777` bytes) and `17526361672` (`stage4h-screenshots-chromium`, `8,135,125` bytes) downloaded and extracted locally (preceded by initial Artifacts `17525322633` and `17524737757`). |
| **3. Inspected** | Complete within documented scope | Desktop (`1440 px`), tablet (`768 px`), and mobile (`390 px`) PNGs for both `stellar-life-cycle` and `stellar-radius` were directly opened and visually inspected (initial 6/6 from Artifacts `17525322633` / `17524737757`, final `stellar7g-chromium-1440-1msun-stable.png` re-inspected from Artifact `17525939381`, and final desktop/tablet/mobile captures plus the `15 M☉` supernova and min/max display-zoom states independently opened from Artifacts `17525939381` and `17526361672` during PR `#82` review). Non-stellar `hubble-law` PNGs in the `stage4h` artifact were verified by CI assertions and not individually re-opened. |
| **4. Findings Recorded** | Complete | Visual inspection confirmed legible `"Typical duration:"` labels, dimensionless `R / R☉` notation (`R / R☉ = 1` for Sun), clear visual-only display-zoom states, and clean desktop, tablet, and mobile layouts with zero overlap, clipping, or horizontal overflow. |

### Batch 15C-2 Verification Evidence, Post-Merge Record & Limitations
- **`E1-SOURCE`:** Verified across `stellar-life-cycle.html`, `stellar-radius.html`, `tests/stage7g-browser.mjs`, and `tests/stage4h-audit.mjs`. `stage7g-models.js`, `stage8b-models.js`, `ac-rlc.html`, shared 3D infrastructure, and all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling) remain untouched.
- **`E2-AUTO`:** Local and CI direct suites passed: `tests/science-models.mjs` (**1,059/1,059**), `tests/stage7g-models.mjs` (**56/56**), `tests/stage8b-models.mjs` (passed), `tests/stage10c-models.mjs` (**7,655/7,655**), and `tests/seo-checks.py` (`SEO-1, 2, 4, 5, 6`).
- **`E3-BROWSER` (Pre-Merge PR `#82` & Post-Merge `main` Three-Engine CI):**
  - **Pre-merge implementation HEAD (`8e32bf00b9c7d86cf4515c44e0a969cd9744a1a0`):** `Laboratory regression checks` ([Run #51009253770](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51009253770)) passed **3/3 on attempt 1** (`browser (chromium)` Job `157481107523`, `browser (firefox)` Job `157481107516`, `browser (webkit)` Job `157481107130`).
  - **Pre-merge authorised final PR `#82` HEAD (`caf256881ab61bd2a5d003015d548ffdd4b55224`):** `Laboratory regression checks` ([Run #51021213545](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51021213545)) passed **3/3 on attempt 1** (`browser (chromium)` Job `157521417382`, `browser (firefox)` Job `157521417975`, `browser (webkit)` Job `157521417961`).
  - **Post-merge `main` (`a0fc65b7b228d32f6713c0483b221fc54e81de2f`):** `Laboratory regression checks` ([Run #51024526180](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51024526180)) passed **3/3 on attempt 1**:
    - `browser (chromium)`: Job `157532655633` (`success`).
    - `browser (firefox)`: Job `157532655662` (`success`).
    - `browser (webkit)`: Job `157532654998` (`success`).
  - **Separate non-blocking historical CI qualifications:** Historical Stage 3 paired comparison workflows `Stage 3 paired performance comparison` ([Run #51024525998](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51024525998)) and `Stage 3D paired stability comparison` ([Run #51024526175](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51024526175)) failed on `a0fc65b7`, matching the documented non-blocking historical qualifications retained from Stages 11, 13, 14, and Batches 15A-15C-1.
- **`E4-VISUAL`:** Complete within documented scope across final Chromium Artifacts `17525939381` and `17526361672` (desktop, tablet, and mobile captures plus `15 M☉` supernova and min/max display-zoom states directly inspected; non-stellar captures in `stage4h` verified by CI assertions and not individually re-opened).
- **`E5-DEVICE`:** **Not performed (physical touch/mobile hardware unavailable in this environment).** Responsive and touch checks in CI are browser emulation (`E3-BROWSER`) and are not reported as physical-device verification.
- **`E6-PROD` (Deployment & Live Production Verification on `a0fc65b7b228d32f6713c0483b221fc54e81de2f`):**
  - **GitHub Pages build and deployment:** [Run #51024523450](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51024523450) succeeded on attempt 1 (`build` `157532656913`, `deploy` `157532982874`, `report-build-status` `157532983088`).
  - **Production verification workflow:** [Run #51024525891](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51024525891) succeeded on attempt 1 (`verify` `157532653777`).
  - **Live HTTP & SHA-256 verification (`https://open-science-learning.github.io/` vs. `git show a0fc65b7b228d32f6713c0483b221fc54e81de2f:<file>`):**
    - `/stellar-life-cycle.html`: HTTP `200`, `33,327` UTF-8 bytes (`33,317` decoded Unicode characters), SHA-256 `05086022081c768db1a3a8a8cce5f7cb964278b72df5942ae91fd5a9cce7788f` (exact byte-for-byte match).
    - `/stellar-radius.html`: HTTP `200`, `14,965` UTF-8 bytes (`14,894` decoded Unicode characters), SHA-256 `8fff1fddfae45583c88e661a01609d21f4885c12a5597c8c1be2e93a5781bf0a` (exact byte-for-byte match).

## 18. Stage 15 Batch 15C-2 Closure Record
- **Batch 15C-2 status:** **Formally closed** via docs-only PR [#83](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/83) (`ebaa2759c7a4c2785ffdca6c2601d160bd6166e1`, authorised HEAD `fbcefdcc99e6cb42a0cab943e24df132e3dd1279`; post-merge Pages `#51037766746`, Production verification `#51037769428`, and 3-engine regression `#51037769402` 3/3 attempt 1), recording implementation PR [#82](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/82) (`a0fc65b7b228d32f6713c0483b221fc54e81de2f`). Together with Batch 15C-1 (PR `#80` / closure PR `#81`), this completes Batch 15C.

## 19. Stage 15 Batch 15D: AC RLC Circuit (`ac-rlc.html`)

### Scope & Preserved Boundaries
- **Authorised scope (strictly 6 files on `stage-15/batch-15d`):** `lab-models.js`, `ac-rlc.html`, `tests/stage10c-models.mjs`, `tests/stage10c-visual.mjs`, `.github/STAGE-15-AUDIT.md`, and `.github/ROADMAP.md`.
- **Preserved boundaries:** `capacitor-rc.html`, all other 48 pages, shared 3D infrastructure, existing `#result` animation-stability contract (`tests/browser-checks.mjs`), numerical backward compatibility for `R`, `RL`, `RC`, and `RLC`, and all five deliberate design boundaries (`transformers.html`, `pet-scanning.html`, `first-law.html`, `uncertainties.html`/`.js`, zero autoscaling including `#scopeV`, `#scopeI`, `#scopeT`) remain untouched.

### Batch 15D Findings Ledger (`F15D-1` to `F15D-5`)

| Field | `F15D-1` | `F15D-2` | `F15D-3` | `F15D-4` | `F15D-5` |
| --- | --- | --- | --- | --- | --- |
| **1. Page / component** | `ac-rlc.html` & `lab-models.js` (`OSCModels.acRlc`) | `ac-rlc.html` (`#showVs`, `#showVR`, `#showVL`, `#showVC`, `#labScene`) | `ac-rlc.html` & `lab-models.js` (`OSCModels.acRlcInstantaneous`, `#calc`, `#phaseNote`) | `ac-rlc.html` (`#rmsWarning`) | `ac-rlc.html` (`#idealNote`, `Explain the science`) |
| **2. Category** | Scientific model / Circuit configurations | Interactive graph controls / Accessibility | Scientific model / Instantaneous KVL & phase pedagogy | Pedagogical clarity / RMS phasor warning | Scientific honesty / Idealisation disclosure |
| **3. Severity** | Medium | Medium | Medium | Medium | Medium |
| **4. Observed issue** | `#kind` exposed only `RLC`, `RL`, `RC`, `R`, and `OSCModels.acRlc` always included `R` unconditionally, preventing pure-inductor (`L`) and pure-capacitor (`C`) exploration. | All active voltage traces rendered unconditionally with no per-trace visibility toggles. | Table showed only RMS and Peak values with no live signed instantaneous cursor values or KVL check, and `#phaseNote` did not clearly separate source-vs-current phase from individual component phase relations. | No live warning contrasted the arithmetic sum of component RMS voltages against the phasor sum `Vs = sqrt(VR^2 + (VL - VC)^2)` or explained reactive voltages exceeding `Vs` near resonance. | No dedicated disclosure explained the zero-resistance steady-state idealisation in pure-L and pure-C modes versus practical inductor/capacitor losses. |
| **5. Supporting evidence** | Baseline source audit (`E1-SOURCE`) at `ebaa2759` and Batch 15D design review. | Baseline source audit (`E1-SOURCE`) at `ebaa2759` and Batch 15D design review. | Baseline source audit (`E1-SOURCE`) at `ebaa2759` and Batch 15D design review. | Baseline source audit (`E1-SOURCE`) at `ebaa2759` and Batch 15D design review. | Baseline source audit (`E1-SOURCE`) at `ebaa2759` and Batch 15D design review. |
| **6. Proposed correction** | Use `Reff = kind.includes('R') ? R : 0` across `Z`, `phi`, `VR`, `P`, `pf`, schematic, phasor diagram, and normalised impedance; add `L` and `C` options to `#kind` while preserving numerical backward compatibility for `R`, `RL`, `RC`, `RLC` and keeping range inputs enabled. | Add 4 independent checkboxes (`#showVs`, `#showVR`, `#showVL`, `#showVC`) checked by default; disable absent-component toggles without resetting `.checked`; keep instantaneous readouts live when traces are hidden; show an all-hidden voltage-graph notice while keeping current trace, axes, grid, and cursor active; zero autoscaling. | Add `OSCModels.acRlcInstantaneous` and live signed cursor column + KVL sum in `#calc` updated on `moveCursors()` without altering `#result`; distinguish source-vs-current phase from individual component voltage phase relations in `#phaseNote`. | Show `#rmsWarning` for `RL`, `RC`, and `RLC` (hidden for `R`, `L`, `C`), contrasting arithmetic vs. phasor RMS sums and noting near-resonance reactive voltages exceeding `Vs` when `VL > Vs` or `VC > Vs`. | Show `#idealNote` for `L` and `C` (hidden for `R`, `RL`, `RC`, `RLC`), explaining `R_eff = 0`, ideal sinusoidal steady state (`±90°`, `cos phi = 0`, `P = 0 W`), and how inductor winding resistance/core losses and capacitor ESR/leakage move practical phase shifts away from `±90°`. |
| **7. Acceptance criteria** | All 6 configs match exact `Z`, `I`, `phi`, `pf`, `VR`, `VL`, `VC`, `P`; `L` gives `+90°`, `0 W`; `C` gives `-90°`, `0 W`; schematic/phasors omit `R`/`VR` when `!hasR`. | Independent hide/restore per checkbox; absent-component disabling preserves `.checked`; instantaneous cells stay populated; all-hidden notice appears on voltage graph only while current trace stays active. | `vR + vL + vC = vs` holds at multiple cursor positions (including zero crossings and peaks) for all 6 configs; cursor ticks update `#calc` while `#result` stays strictly unchanged. | `#rmsWarning` visible for `RL`, `RC`, `RLC` (with near-resonance note when reactive RMS exceeds `Vs`) and hidden for `R`, `L`, `C`. | `#idealNote` visible for `L` and `C` with accurate winding resistance/core losses and ESR/leakage wording, and hidden for `R`, `RL`, `RC`, `RLC`. |
| **8. Verification method** | `E1-SOURCE`, `tests/stage10c-models.mjs` (`E2-AUTO`), `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-models.mjs` (`E2-AUTO`), `tests/stage10c-visual.mjs` & `tests/browser-checks.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. | `E1-SOURCE`, `tests/stage10c-visual.mjs` (`E3-BROWSER`), `E4-VISUAL`, `E6-PROD`. |
| **9. Final disposition** | `Implemented; E2/E3/E4 verified; awaiting review` | `Implemented; E2/E3/E4 verified; awaiting review` | `Implemented; E2/E3/E4 verified; awaiting review` | `Implemented; E2/E3/E4 verified; awaiting review` | `Implemented; E2/E3/E4 verified; awaiting review` |

### Test-Contract Migration Notes (Batch 15D)

| Changed Policy / Contract | Affected Test File & Assertion | Action | Replacement Check & Rationale |
| --- | --- | --- | --- |
| `OSCModels.acRlc` extended with `Reff`/`pf` for `L` and `C`, plus `OSCModels.acRlcInstantaneous` | `tests/stage10c-models.mjs` | `Extended` | Retained all existing `R`, `RL`, `RC`, `RLC` checks; added `L` and `C` impedance/current/phase/power/power-factor checks and multi-point KVL assertions across all 6 configurations (`7,655 -> 8,003` assertions). |
| `ac-rlc.html` adds 6 configurations, independent trace toggles, signed cursor KVL, RMS warning, and ideal disclosure | `tests/stage10c-visual.mjs` | `Extended` | Retained all existing `#phasorViz`, a11y, and phasor-overflow assertions; added 6-mode checks, trace-toggle hide/restore/preserve/all-hidden checks, `#result` stability + live KVL checks across 6 cursor phases, and 3-viewport visual captures (`ac-rlc`, `ac-rlc-L`, `ac-rlc-C`, `ac-rlc-hidden-traces`). |

### Batch 15D Screenshot Lifecycle & Visual Inspection (`E4-VISUAL`)

| Lifecycle Stage | Status | Record |
| --- | --- | --- |
| **1. Generated** | Complete | 6 `ac-rlc` PNGs (`ac-rlc-1440.png`, `ac-rlc-768.png`, `ac-rlc-390.png`, `ac-rlc-L-1440.png`, `ac-rlc-C-768.png`, `ac-rlc-hidden-traces-390.png`) generated on `95cc673997737f3b5fd8917dcc6daf012d4551bb` (Run `#51049755346`, Chromium Job `157618583748`) and regenerated after subscript spacing polish on `ec853dcc233d670197c6ca0b09f94fbadda86423` (Run `#51052398841`, Chromium Job `157627534638`). |
| **2. Available** | Complete | Chromium Artifacts `17542632772` (`11,919,777` bytes, Run `#51049755346`) and final `17544427217` (`11,917,782` bytes, Run `#51052398841`) downloaded and extracted locally. |
| **3. Inspected** | Complete within documented scope | All 6/6 `ac-rlc` PNGs from Artifact `17542632772` (`ac-rlc-1440.png`, `ac-rlc-768.png`, `ac-rlc-390.png`, `ac-rlc-L-1440.png`, `ac-rlc-C-768.png`, `ac-rlc-hidden-traces-390.png`) were directly opened and inspected; after fixing a minor flex-gap spacing issue around `<sub>` labels in `ec853dc`, final `ac-rlc-1440.png` and `ac-rlc-390.png` from Artifact `17544427217` were directly re-opened and verified. Non-AC-RLC PNGs in `stage10c-screenshots-chromium` were verified by CI assertions and not individually re-opened. |
| **4. Findings Recorded** | Complete | Direct inspection confirmed clean single-row desktop (`1440 px`) and wrapped mobile (`390 px`) trace toggles with tight subscripts, clean pure-L (`+90°`) and pure-C (`-90°`) schematics and phasor diagrams with blue idealisation disclosure banners, amber non-arithmetic RMS warning with near-resonance explanation, legible signed cursor table and KVL line, centered all-hidden voltage-graph notice with active current trace below, and zero overlap or horizontal overflow across `1440 / 768 / 390 px`. |

### Batch 15D Verification Evidence & Downstream Gates
- **`E1-SOURCE`:** Verified across `lab-models.js`, `ac-rlc.html`, `tests/stage10c-models.mjs`, and `tests/stage10c-visual.mjs`. `capacitor-rc.html`, shared 3D infrastructure, and all five deliberate design boundaries remain untouched.
- **`E2-AUTO`:** Local and CI direct suites passed: `tests/science-models.mjs` (**1,059/1,059**), `tests/stage7g-models.mjs` (**56/56**), `tests/stage8b-models.mjs` (passed), `tests/stage10c-models.mjs` (**8,003/8,003**), and `tests/seo-checks.py` (`SEO-1, 2, 4, 5, 6`).
- **`E3-BROWSER` (Pre-Merge PR `#84` Three-Engine CI):**
  - Implementation HEAD `95cc673997737f3b5fd8917dcc6daf012d4551bb`: `Laboratory regression checks` ([Run #51049755346](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51049755346)) passed **3/3 on attempt 1** (`browser (chromium)` Job `157618583748`, `browser (firefox)` Job `157618583224`, `browser (webkit)` Job `157618583242`).
  - Final polished implementation HEAD `ec853dcc233d670197c6ca0b09f94fbadda86423`: `Laboratory regression checks` ([Run #51052398841](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51052398841)) passed **3/3 on attempt 1** (`browser (chromium)` Job `157627534638`, `browser (firefox)` Job `157627535186`, `browser (webkit)` Job `157627535281`).
- **`E4-VISUAL`:** Complete within documented scope across Artifacts `17542632772` (6/6 `ac-rlc` PNGs opened) and `17544427217` (final `ac-rlc-1440.png` and `ac-rlc-390.png` re-opened to verify subscript polish).
- **`E5-DEVICE`:** **Not performed (physical touch/mobile hardware unavailable in this environment).**
- **`E6-PROD`:** Pending merge authorisation, deployment, and live production verification.
- **Batches 15E-15I & Stage 12 gate:** Strictly gated and unauthorised; merge, deployment, Batch 15D formal closure, and Batch 15E (`motors-generators.html`) all require separate user authorisation.
