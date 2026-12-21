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

## 7. Stage 15 Batch 15A Closure Status & Batch 15B Gate
- **Batch 15A status:** Implemented, squash-merged, and production-verified via PR `#74` (`b93c9a9267236e9d0bb71597cf8dab8d2a5737eb`), awaiting formal closure review and merge authorisation via this docs-only closure PR.
- **Batch 15B–15I & Stage 12 gate:** Batches 15B (`hubble-law.html` multi-gate workstream) through 15I and deferred Stage 12 remain strictly gated and unauthorised until Batch 15A is formally closed.
