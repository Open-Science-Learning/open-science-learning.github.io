# Stage 12 Architecture Refactoring Audit Ledger

## 1. Stage 12 Baseline and Governance
- **Opened:** 2026-12-25 NZDT (following formal closure of Stage 15 at `02d4cdf9bb045702bdb0529bc04f073aa41337d6` and maintenance PRs `#98` at `43896623` and `#99` at `d5b26655`).
- **Verified `main` baseline:** `d5b26655c11db057da721471a1921f197ebddf75`.
- **Governance:** `.github/REVIEW-FRAMEWORK.md`, `.github/QA.md`, and independent review + explicit user authorisation per batch. No physics, UI, layout, copy, SEO, or visual-token changes are permitted inside architectural refactoring batches.
- **Authorised Stage 12 sequence:** `12A -> 12B-1 -> 12B-2 -> 12C-1 -> 12C-2 -> 12D`.

## 2. Batch 12A: Foundational Constants Module and `stage7f1-models.js` Retirement (Formally Closed)
- **Status:** **Formally Closed** (2026-12-25 NZDT).
- **Working branch:** `stage-12/batch-12a` from `main` `d5b26655c11db057da721471a1921f197ebddf75` (squash-merged via PR [#100](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/100) into `main` at `4fa6e8bf895c5393adc80785cb13dfc7e17c6132`; reviewed HEAD `3eb4c4b32571aefe1cf023043e98f84120e8a5d4`).
- **Scope (exact 7-file boundary):**
  - Added: `lab-constants.js`, `tests/stage12a-constants.mjs`, `.github/STAGE-12-AUDIT.md`.
  - Modified: `tests/stage7f1-models.mjs`, `.github/workflows/lab-checks.yml`, `.github/ROADMAP.md`.
  - Retired: `stage7f1-models.js`.
- **Note on `electric-field-3d.js`:** Live inspection confirmed `electric-field-3d.js` lines 26-27 only read `window.scientificDisplay` rather than defining a duplicate global; no edit was needed or made.

### 2.1 Constants Provenance Inventory (`lab-constants.js`, `window.OSCConstants`)
| Key | Value | Unit | Source | Version | Existing Consumers Preserved Verbatim |
| --- | --- | --- | --- | --- | --- |
| `C_LIGHT` | `299792458` | `m/s` | BIPM SI Brochure 9th ed. | 2019 (exact) | `pet-scanning.js`, `stage8b-models.js` |
| `H_PLANCK` | `6.62607015e-34` | `J*s` | BIPM SI / CODATA | 2018 & 2022 (exact) | `stage8b-models.js` |
| `E_CHARGE` | `1.602176634e-19` | `C` | BIPM SI / CODATA | 2018 & 2022 (exact) | `stage8b-models.js` |
| `SIGMA_SB` | `5.670374419e-8` | `W/(m^2*K^4)` | CODATA | 2018 & 2022 | `stage7c-models.js`, `stellar-radius.html` |
| `HC_EV_NM` | `1239.8419843320026` | `eV*nm` | BIPM SI / CODATA (derived `hc/e * 1e9`) | 2018 & 2022 | `stage8b-models.js` |
| `K_COULOMB_2018` | `8.9875517923e9` | `N*m^2/C^2` | CODATA | 2018 | `electric-field.html`, `electric-field-3d.js`, `lab-models.js` |
| `R_SUN` | `6.957e8` | `m` | IAU Resolution B3 | 2015 | `stellar-radius.html` |
| `L_SUN` | `3.828e26` | `W` | IAU Resolution B3 | 2015 | `stellar-radius.html` |
| `E_HYDROGEN_REDUCED_EV` | `13.598287` | `eV` | NIST ASD / CODATA | 2018 | `line-spectra.html` |
| `G_LAB` | `9.81` | `m/s^2` | Teaching convention | Classroom standard | `density-upthrust.js`, `energy.html`, `lab-models.js`, `moments.html`, `motion-graphs.html`, `pendulum.html`, `projectile-motion.html`, `stage7b-models.js`, `uncertainties.js` |
| `R_GAS_LAB` | `8.314` | `J/(mol*K)` | Teaching convention | Classroom 4 s.f. standard | `first-law.html`, `gas-laws.html`, `lab-models.js`, `rms-speed.html` |

### 2.2 `stage7f1-models.js` Retirement and Test-Contract Migration Note
- **Consumer audit:** `stage7f1-models.js` had `0` HTML consumers (`circuit-builder.html` already runs on `stage7f2-models.js`) and `0` other script/test references outside `tests/stage7f1-models.mjs`.
- **Export mapping (`5` exports):**
  - `key(x, y)`: test-only coordinate string helper, moved inline into `tests/stage7f1-models.mjs`.
  - `ends(p)`: unused outside `stage7f1-models.js` (`0` callers).
  - `solveNetwork`: directly replaced by `stage7f2-models.js` `solveNetwork` (strict superset return object; exact numerical parity across all 7 network test blocks).
  - `particleSpeed`: replaced by `stage7f2-models.js` `particleSpeed` (live production formula `18 + 142 * (1 - exp(-|I| / 0.85))`, asymptotic cap `160` instead of `115`, returning `0` on non-finite or `< 1e-6 A` inputs instead of throwing `RangeError`).
  - `samplePolyline`: replaced by `stage7f2-models.js` `samplePolyline` (exact corner-continuity parity on the 4-point test case; explicit `< 6 px` short-segment empty-array guard added to test).
- **Assertion count parity:** `tests/stage7f1-models.mjs` retained all 9 test blocks and increased from `48` assertions (before migration) to `51` assertions (after migration; zero assertions removed).

### 2.3 Independent Review Corrections (`F12A-1` and `F12A-2`)
- **`F12A-1` (Resolved; deployed to production):** Updated the browser-global VM harness in `tests/stage12a-constants.mjs` so `sandbox.window = sandbox` and `sandbox.globalThis = sandbox`, explicitly verifying `sandbox.window.OSCConstants` (`get()`, `meta()`, `VALUES`) and identity with `sandbox.globalThis.OSCConstants`.
- **`F12A-2` (Resolved; deployed to production):** Replaced substring checks in `tests/stage12a-constants.mjs` with parsed numeric literal and unit-conversion parity assertions across every consumer listed in Section 2.1: `pet-scanning.js` (`C_MM_PER_PS * 1e9 === C_LIGHT`), `stage8b-models.js` (`HC_KEV_PM === HC_EV_NM` since `1 keV*pm = 1 eV*nm`, plus `h`, `c`, `e` provenance checks), `stage7c-models.js` & `stellar-radius.html` (`SIGMA_SB`, `R_SUN`, `L_SUN`), `electric-field.html`, `electric-field-3d.js`, & `lab-models.js` (`K_COULOMB_2018`), `line-spectra.html` (`E_HYDROGEN_REDUCED_EV`), all 9 `G_LAB` consumers, and all 4 `R_GAS_LAB` consumers (`175` assertions total; constants unchanged).

### 2.4 Verification Status (`E1-SOURCE` through `E6-PROD`)
- `E1-SOURCE`: Verified exact 7-file boundary and zero em dashes in added lines.
- `E2-AUTO`: Verified locally across 20 suites (all exit code `0`): `tests/stage12a-constants.mjs` (`175` assertions after `F12A-1`/`F12A-2` updates), migrated `tests/stage7f1-models.mjs` (`51` assertions vs. `48` baseline), `tests/stage7f2-models.mjs` (`55`), `tests/stage7b-models.mjs` (`117` numerical + contract checks), `tests/stage7c-models.mjs` (`46`), `tests/stage7d-models.mjs` (`23`), `tests/stage7e-models.mjs` (`4,949`), `tests/stage7g-models.mjs` (`56`), `tests/stage8a-models.mjs`, `tests/stage8b-models.mjs`, `tests/stage10a-models.mjs`, `tests/stage10b-models.mjs` (`146`), `tests/stage10c-models.mjs` (`8,003`), `tests/stage11-models.mjs` (`53,265`), `tests/stage14a-models.mjs` (`53`), `tests/stage14b-models.mjs` (`89`), `tests/science-models.mjs` (`1,059` + `57,584` standing-wave + `31` grating envelope), `tests/seo-social.mjs`, `tests/seo-navigation.mjs`, and `python3 tests/seo-checks.py` (`16` negative fixtures, `50` canonical pages, `199` edges, `0` broken links).
- `E3-BROWSER`:
  - Initial PR [#100](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/100) HEAD `f7de700f6a2d8d9003020b6f3318698bfc57f8d6`: [Run #51696029441](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51696029441) passed **3/3 on attempt 1** (`browser (chromium)` `159805790942` `success`, `browser (firefox)` `159805791378` `success`, `browser (webkit)` `159805791309` `success`; `0` failed, `0` cancelled, `0` skipped).
  - Revised PR #100 HEAD `3eb4c4b32571aefe1cf023043e98f84120e8a5d4`: [Run #51698862076](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51698862076) passed **3/3 on attempt 1** (`browser (chromium)` `159815119726` `success`, `browser (firefox)` `159815119728` `success`, `browser (webkit)` `159815119337` `success`; `0` failed, `0` cancelled, `0` skipped).
  - Post-merge `main` `4fa6e8bf895c5393adc80785cb13dfc7e17c6132`:
    - GitHub Pages deployment: [Run #51705996834](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51705996834) passed on attempt 1 (`build` `159838418353`, `deploy` `159838700599`, `report-build-status` `159838700667`).
    - Production verification: [Run #51705998991](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51705998991) passed on attempt 1 (`verify` `159838418769`).
    - Laboratory regression checks: [Run #51705998915](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51705998915) passed **3/3 on attempt 1** (`browser (chromium)` `159838418785`, `browser (firefox)` `159838419156`, `browser (webkit)` `159838419186`; `0` failed, `0` cancelled, `0` skipped).
    - Historical Stage 3 comparison failures (`#51705999037`, `#51705998948`) retained as separate non-blocking qualifications.
- `E5-DEVICE`: **Not performed; no physical-device evidence was collected.**
- `E6-PROD`: **Verified against live `https://open-science-learning.github.io/`:**
  - `/lab-constants.js`: HTTP `200`, `3,703` bytes, exact SHA-256 match with `main` `4fa6e8bf` (`4fc70d2dee1cc553e1e14af70cd8799ddcd4892530c05d20c874f6eb24cb8f3c`).
  - `/stage7f1-models.js`: HTTP `404` (confirmed retired).

## 3. Batch 12B-1: Domain Model Migration (`models/` Subdirectory)
- **Status:** **Deployed and Production-Verified; Formal Closure Pending Closure PR Merge** (2026-12-25 NZDT).
- **Merge record:** PR [#102](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/102) (`stage-12/batch-12b-1`, remote branch deleted) squash-merged into `main` at `5836071e171e8df0e605d9bc8e9daa9a97379d6a` (parent `5b9033f0af4d404958394bbef998ece86cbbf22e`; reviewed HEAD `2c61db079e90105a0928f84d6737b18347f1605a`).
- **Approved API-hardening decision (Option 2, explicitly authorised 2026-12-25):** All 8 `models/*.js` API namespaces intentionally retain `Object.freeze(api)` (previously only `stage7d-models.js` was frozen while the other 6 legacy files exported mutable objects). No existing consumer or test mutates these namespaces; freezing establishes a uniform read-only contract across `models/` matching `lab-constants.js` without reproducing historical inconsistency, and the `Object.isFrozen` assertions in `tests/stage12b1-models.mjs` are intentionally retained.
- **Protected boundaries preserved untouched:** `lab-models.js` (and all 25 HTML consumers), `stage7b-ui.js`, `stage7b.css`, `lab-constants.js`, and all simulation physics, UI, CSS, copy, accessibility, and numerical constants.
- **Helper duplication rationale:** The 5-line `requireFiniteRange` guard originally shared inside `stage7c-models.js` is duplicated verbatim in `models/thermal.js` and `models/electromagnetism.js` to avoid introducing a ninth utility module.
- **`OSCStage7B` / `OSC7UI.model` coupling audit:** `stage7b-ui.js` remains untouched; its load-time `const model = window.OSCStage7B;` safely evaluates to `undefined` without throwing when `stage7b-models.js` is absent. All three prior consumers (`density-upthrust.js`, `motors-generators.js`, `uncertainties.js`) now bind directly to `window.OSCMechanics`, `window.OSCElectromagnetism`, and `window.OSCMeasurement`. Zero files in the repository access `OSC7UI.model` or `window.OSCStage7B` outside `stage7b-ui.js` line 5.

### 3.1 Domain Module Mapping (8 New Modules, 7 Retired Legacy Files)
| Domain Module | Browser Global | CommonJS | Migrated Exports | HTML Consumers |
| --- | --- | --- | --- | --- |
| `models/mechanics.js` | `OSCMechanics` | `module.exports` | `buoyancy` | `density-upthrust.html` |
| `models/measurement.js` | `OSCMeasurement` | `module.exports` | `quantise`, `measurements`, `statistics`, `propagation`, `gradients`, `pendulumPeriod`, `pendulumGravity`, `pendulumTrialPeriod`, `pendulumSummary`, `pendulumUncertainty`, `pendulumStopwatchReading`, `pendulumGraphFit` | `uncertainties.html` |
| `models/thermal.js` | `OSCThermal` | `module.exports` | `STEFAN_BOLTZMANN`, `celsiusToKelvin`, `kelvinToCelsius`, `conduction`, `convection`, `radiation` | `thermal-transfer.html` |
| `models/electromagnetism.js` | `OSCElectromagnetism` | `module.exports` | `machine`, `motorStep`, `generatorLoad`, `transformer`, `transformerWave` | `motors-generators.html`, `transformers.html` |
| `models/circuits.js` | `OSCCircuits` | `module.exports` | `potentiometerState`, `metreBridge`, `wheatstoneBridge`, `evalBranch`, `stepFuseDose`, `lampBrightness`, `ledBrightness`, `solveNetwork`, `particleSpeed`, `samplePolyline`, `findCycleWires` | `potentiometer.html`, `circuit-builder.html` |
| `models/medical-nuclear.js` | `OSCMedicalNuclear` | `module.exports` | `createRng`, `intersectRing`, `binToDetector`, `detectorPoint`, `pointToLineDistance`, `sampleEvent`, `createBackprojectionGrid`, `accumulateLOR`, `gridStats`, `findTopPeaks`, `requireEvenDetectors`, `requireGridSize`, `requireBatchCount` | `pet-scanning.html` |
| `models/astrophysics.js` | `OSCAstrophysics` | `module.exports` | `TRACKS`, `getTrack`, `getStage`, `sampleTrack`, `planckianRgb`, `limbDarkeningFactor`, `limbDarkeningStops` | `stellar-life-cycle.html`, `stellar-radius.html` |
| `models/modern-physics.js` | `OSCModernPhysics` | `module.exports` | `HC_KEV_PM`, `XRAY_TARGETS`, `xrayCutoffPm`, `xrayHalfValueLayer`, `xrayCharacteristicLines`, `xraySpectrumIntensity` | `xray.html` |

- **Retired legacy files (7):** `stage7b-models.js`, `stage7c-models.js`, `stage7d-models.js`, `stage7e-models.js`, `stage7f2-models.js`, `stage7g-models.js`, `stage8b-models.js`.

### 3.2 Migrated Test Suite Inventory (12 Existing Suites + 1 New Contract Suite)
| Test Suite | Before (on `main` `5b9033f0`) | After (on `stage-12/batch-12b-1`) |
| --- | --- | --- |
| `tests/stage7b-models.mjs` | `117` numerical + contract checks | `117` numerical + contract checks (unchanged) |
| `tests/stage7c-models.mjs` | `46` numerical + contract checks | `46` numerical + contract checks (unchanged) |
| `tests/stage7d-models.mjs` | `23` numerical + contract checks | `23` numerical + contract checks (unchanged) |
| `tests/stage7e-models.mjs` | `4,949` assertions | `4,949` assertions (unchanged) |
| `tests/stage7f1-models.mjs` | `51` assertions | `51` assertions (unchanged) |
| `tests/stage7f2-models.mjs` | `55` assertions | `55` assertions (unchanged) |
| `tests/stage7g-models.mjs` | `56` assertions | `56` assertions (unchanged) |
| `tests/stage8a-models.mjs` | Pass (Stage 8A integrity suite) | Pass (unchanged assertion set) |
| `tests/stage8b-models.mjs` | Pass (Stage 8B integrity suite) | Pass (checks `models/modern-physics.js` + `models/astrophysics.js`) |
| `tests/stage10c-models.mjs` | `8,003` assertions (`16` labs) | `8,003` assertions (`16` labs, unchanged) |
| `tests/stage11-models.mjs` | `53,265` assertions | `53,265` assertions (unchanged) |
| `tests/stage12a-constants.mjs` | `175` assertions | `178` assertions (`+3`: `G_LAB` verified in both `models/mechanics.js` and `models/measurement.js`) |
| `tests/stage12b1-models.mjs` (new) | N/A | `1,287` assertions (exports, dual loading, script order, `OSC7UI` safety, retirement scan, `lab-models.js` 25-consumer guard) |

### 3.3 Verification Status (`E1-SOURCE` through `E6-PROD`)
- `E1-SOURCE`: Verified exact structural migration across 8 new `models/*.js` modules, 11 HTML pages, 8 JS controllers, 12 migrated test suites, 1 new contract suite, 7 retired `stage*-models.js` files, workflow, and docs; `lab-models.js`, `stage7b-ui.js`, and `stage7b.css` untouched; zero em dashes in added lines.
- `E2-AUTO`: Verified locally across all 21 suites (all exit code `0`).
- `E3-BROWSER`:
  - Pre-merge PR [#102](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/102) HEAD `2c61db079e90105a0928f84d6737b18347f1605a`: [Run #51711019450](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51711019450) passed **3/3 on attempt 1** (`browser (chromium)` `159854963790`, `browser (firefox)` `159854963382`, `browser (webkit)` `159854963686`; `0` failed, `0` cancelled, `0` skipped).
  - Post-merge `main` `5836071e171e8df0e605d9bc8e9daa9a97379d6a`:
    - GitHub Pages deployment: [Run #51714090247](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51714090247) passed on attempt 1 (`build` `159864867872`, `deploy` `159865061832`, `report-build-status` `159865061828`).
    - Production verification: [Run #51714092079](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51714092079) passed on attempt 1 (`verify` `159864867841`).
    - Laboratory regression checks: [Run #51714092074](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51714092074) passed **3/3 on attempt 1** (`browser (chromium)` `159864868405`, `browser (firefox)` `159864868100`, `browser (webkit)` `159864868332`; `0` failed, `0` cancelled, `0` skipped).
    - Historical Stage 3 comparison failures (`#51714092199`, `#51714092066`) retained as separate non-blocking qualifications.
- `E5-DEVICE`: **Not performed; no physical-device evidence was collected.**
- `E6-PROD`: **Verified against live `https://open-science-learning.github.io/`:**
  - All 8 new `models/*.js` modules returned HTTP `200` and exact SHA-256 match with `main` `5836071e`:
    - `/models/mechanics.js` (`1,259` B, SHA-256 `4a5f9e2a52eec9e0e1ea393261a1999c98b1cbd965e33e68f1bc9b8c4b4e15dd`)
    - `/models/measurement.js` (`10,873` B, SHA-256 `18165b61ff66a824ef8bbd6434afb03bc9a3098ada2a07988c895b9212ac638f`)
    - `/models/thermal.js` (`4,253` B, SHA-256 `bb0a9cdd360829cb70f18e2391fa15c95d93bca0440099b49a87b8751468d3dd`)
    - `/models/electromagnetism.js` (`5,375` B, SHA-256 `b01a9c9c7ae3ff17edcb76943b5ec812691b1d21f78dad06e80010e11ee56618`)
    - `/models/circuits.js` (`25,828` B, SHA-256 `2de6f1db1519ae540544ddbd79f4e9adacc7bda1469e7dafff975526aebfab55`)
    - `/models/medical-nuclear.js` (`9,787` B, SHA-256 `93805182ecbe175851413c1beb9b6e883e9a96a7926174caa73126ab2bec3278`)
    - `/models/astrophysics.js` (`19,390` B, SHA-256 `197ef4e1b77aa0e8e9064962824ef432076110daf4243633fefc2d09147b01ae`)
    - `/models/modern-physics.js` (`3,790` B, SHA-256 `b1c4b86307d2b61b42c8e4118e95d775fbdf0145398d5e0addb2511f64c5e016`)
  - Protected files confirmed untouched at HTTP `200` with exact SHA-256 match: `/lab-models.js` (`7,211` B, SHA-256 `92f61c2ce5b986db4a12f985f0b6dc40ee4cf89cd7515dc5933c8665ffab1e81`) and `/stage7b-ui.js` (`3,641` B, SHA-256 `172ecd3797e6bc79c45c1e69cf24eb9f846cd159637534249d00532dcbe58b5f`).
  - All 7 retired legacy files returned HTTP `404`: `/stage7b-models.js`, `/stage7c-models.js`, `/stage7d-models.js`, `/stage7e-models.js`, `/stage7f2-models.js`, `/stage7g-models.js`, `/stage8b-models.js`.

## 4. Batch 12B-2: Shared UI & CSS Consolidation (`lab-ui.js` and `lab-components.css`)
- **Status:** **Deployed and Production-Verified; Formal Closure Pending Closure PR Merge** (2026-12-25 NZDT).
- **Merge record:** PR [#104](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/104) (`stage-12/batch-12b-2`, remote branch deleted) squash-merged into `main` at `b54c185865d49d7fde184b29401c4a46d4668568` (parent `b5a102e7a9ea9651bdb2ed8480ebe701f04e5be8`; reviewed HEAD `e43dd0bdd279cefe7928fc381a29620609ea2c96`).
- **Authorised design decisions applied:**
  - All 6 JS controllers (`density-upthrust.js`, `motors-generators.js`, `potentiometer.js`, `thermal-transfer.js`, `transformers.js`, `uncertainties.js`) remain **completely untouched**, continuing to read `OSC7UI` via the strict identity alias `window.OSC7UI === window.OSCUI`.
  - `lab-ui.js` keeps its exported API object **mutable** (no `Object.freeze(api)`), preserving legacy UI-helper mutability while removing the dead `const model = window.OSCStage7B;` reference and obsolete `model` property.
  - All 13 helper implementations (`$`, `number`, `fmt`, `text`, `results`, `tabs`, `updateRange`, `setMaximum`, `drag`, `line`, `label`, `arrow`, `marker`) are preserved verbatim.
  - `lab-components.css` is byte-for-byte identical to retired `stage7b.css` (`7,494` bytes, `93` lines), preserving every `.s7-*` selector, media query, and focus-visible token.
  - All 6 HTML consumers (`density-upthrust.html`, `motors-generators.html`, `potentiometer.html`, `thermal-transfer.html`, `transformers.html`, `uncertainties.html`) replace asset paths in place while preserving exact stylesheet/script order (including `lab-ui.js` before `models/thermal.js` on `thermal-transfer.html`), `defer` vs. synchronous loading, and existing cache-busting query strings (`?v=10`, `?v=6`).
- **Retired legacy files (2):** `stage7b-ui.js`, `stage7b.css`.
- **Protected boundaries untouched:** All 6 JS controllers, `lab-base.css`, `lab-utils.js`, `lab-common.js`, `lab-models.js`, `lab-constants.js`, and all 8 `models/*.js` modules.

### 4.1 Test Inventory (Before & After)
| Test Suite | Before (`main` `b5a102e7`) | After (`stage-12/batch-12b-2`) |
| --- | --- | --- |
| `tests/stage12b1-models.mjs` | `1,287` assertions | `1,294` assertions (`+7`: loads `lab-ui.js` and scans `tests/stage12b2-ui.mjs`) |
| `tests/stage12b2-ui.mjs` (new) | N/A | `575` assertions (all 13 helpers + functional behaviour, `OSCUI === OSC7UI` alias, mutability, no `model`/`OSCStage7B`, 6 HTML asset contracts, repository-wide live-reference scan excluding its own negative assertions) |

### 4.2 Verification Status (`E1-SOURCE` through `E6-PROD`)
- `E1-SOURCE`: Verified exact boundary (2 new assets, 2 retired assets, 6 HTML pages, 1 updated test, 1 new test, workflow, docs; 0 JS controllers modified; 0 em dashes in added lines).
- `E2-AUTO`: All 21 local Node suites passed (`rc=0`), including `tests/stage12b1-models.mjs` (`1,294` assertions) and `tests/stage12b2-ui.mjs` (`575` assertions).
- `E3-BROWSER`:
  - Pre-merge PR [#104](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/104) HEAD `e43dd0bdd279cefe7928fc381a29620609ea2c96`: [Run #51718338817](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51718338817) passed **3/3 on attempt 1** (`browser (chromium)` `159878681405`, `browser (firefox)` `159878681636`, `browser (webkit)` `159878681601`; `0` failed, `0` cancelled, `0` skipped).
  - Post-merge `main` `b54c185865d49d7fde184b29401c4a46d4668568`:
    - GitHub Pages deployment: [Run #51721038298](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51721038298) passed on attempt 1 (`build` `159887542572`, `report-build-status` `159887747823`, `deploy` `159887747836`).
    - Production verification: [Run #51721039912](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51721039912) passed on attempt 1 (`verify` `159887540183`).
    - Laboratory regression checks: [Run #51721039811](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51721039811) passed **3/3 on attempt 1** (`browser (chromium)` `159887540244`, `browser (firefox)` `159887540278`, `browser (webkit)` `159887539860`; `0` failed, `0` cancelled, `0` skipped).
    - Historical Stage 3 comparison failures (`#51721039791`, `#51721039683`) retained as separate non-blocking qualifications.
- `E5-DEVICE`: **Not performed; no physical-device evidence was collected.**
- `E6-PROD`: **Verified against live `https://open-science-learning.github.io/`:**
  - Both replacement assets returned HTTP `200` and exact SHA-256 match with `main` `b54c1858`:
    - `/lab-ui.js` (`3,816` B, SHA-256 `80d615ba9544b0b31aad75d2fd934ab65367789f38bb4f7ccc0f101c7439f94c`)
    - `/lab-components.css` (`7,494` B, SHA-256 `2bbdc21733565a7ccbe4bba5e7d9b763b407ab4c688f54c09994367a29754c81`)
  - Both retired legacy assets returned HTTP `404`: `/stage7b-ui.js`, `/stage7b.css`.

## 5. Batch 12C-1: Large Inline Script Extraction (Group 1 of 2, `> 10 KB` Tier)
- **Status:** **Deployed and Production-Verified; Formal Closure Pending Closure PR Merge** (2026-12-25 NZDT).
- **Merge record:** PR [#106](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/106) (`stage-12/batch-12c-1`, remote branch deleted) squash-merged into `main` at `ce9262b4d544bf2fd97dfbf418fd70db98d5bbec` (parent `f2fe93d9e94690cc6fd6f0e00d869d181b0ddc98`; reviewed implementation HEAD `3b912d22b13bf4744ddb20bf58182c47b7e64cdd`; docs-only E3 update HEAD `5b8bda9fba5a20bad4186cef869d3d6b1a789894`).
- **Authorised scope and design:**
  - Extracted the four largest inline `<script>` bodies verbatim into standalone scripts with zero logic, physics, UI, CSS, copy, accessibility, or scoping changes:
    - `circuit-builder.html` -> `circuit-builder.js` (`38,290` B, `38,269` chars, byte-for-byte identical to original inline script)
    - `stellar-life-cycle.html` -> `stellar-life-cycle.js` (`20,486` B, `20,486` chars, byte-for-byte identical to original inline script)
    - `electric-field.html` -> `electric-field.js` (`17,593` B, `17,577` chars, byte-for-byte identical to original inline script; companion `electric-field-3d.js` untouched)
    - `ac-rlc.html` -> `ac-rlc.js` (`13,751` B, `13,693` chars, byte-for-byte identical to original inline script)
  - Replaced each inline `<script>...</script>` block in place with synchronous `<script src="<lab>.js"></script>` (no `defer`), preserving exact dependency script ordering and DOM readiness before `<script src="lab-common.js" defer></script>`.
  - Protected boundaries untouched: `electric-field-3d.js`, all `models/*.js`, `lab-*.js`, `lab-*.css`, and all four Batch 12C-2 labs (`induction.html`, `polarization.html`, `lenses.html`, `bridge-rectifier.html`).

### 5.1 Test Inventory (Before & After)
| Test Suite | Before (`main` `f2fe93d9`) | After (`stage-12/batch-12c-1`) |
| --- | --- | --- |
| `tests/stage10c-models.mjs` | `8,003` assertions | `8,005` assertions (`+2`: parses and checks zero em dashes on `ac-rlc.js` and `electric-field.js`) |
| `tests/stage11-models.mjs` | `53,265` assertions | `53,267` assertions (`+2`: checks zero em dashes and zero `requestAnimationFrame` on `electric-field.js`) |
| `tests/stage12a-constants.mjs` | `178` assertions | `178` assertions (unchanged; reads `K` from `electric-field.js`) |
| `tests/stage12b1-models.mjs` | `1,294` assertions | `1,331` assertions (`+37`: verifies `circuit-builder.js` / `stellar-life-cycle.js` HTML ordering and global references plus repo scan of new scripts) |
| `tests/stage12b2-ui.mjs` | `575` assertions | `590` assertions (`+15`: repo scan covers new scripts and `tests/stage12c1-scripts.mjs`) |
| `tests/stage12c1-scripts.mjs` (new) | N/A | `195` assertions (syntax, size, zero em dashes, zero non-JSON-LD inline scripts, exact script order and `defer`/sync attributes, Batch 12C-2 boundary guard) |

### 5.2 Verification Status (`E1-SOURCE` through `E6-PROD`)
- `E1-SOURCE`: Verified exact boundary (4 new `.js` files, 4 modified `.html` files, 4 updated test suites, 1 new contract suite, workflow, docs; 0 Batch 12C-2 labs modified; 0 em dashes in added lines).
- `E2-AUTO`: All 23 local Node suites and `python3 tests/seo-checks.py` passed (`rc=0`), including `tests/stage12c1-scripts.mjs` (`195` assertions) with zero lost assertions across every existing suite.
- `E3-BROWSER`:
  - Pre-merge PR [#106](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/106) HEAD `3b912d22b13bf4744ddb20bf58182c47b7e64cdd`: [Run #51736160150](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51736160150) passed **3/3 on attempt 1** (`browser (chromium)` `159936175366`, `browser (firefox)` `159936175734`, `browser (webkit)` `159936175783`; `0` failed, `0` cancelled, `0` skipped).
  - Post-merge `main` `ce9262b4d544bf2fd97dfbf418fd70db98d5bbec`:
    - GitHub Pages deployment: [Run #51738480914](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51738480914) passed on attempt 1 (`build` `159943622117`, `report-build-status` `159943829177`, `deploy` `159943829201`).
    - Production verification: [Run #51738482379](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51738482379) passed on attempt 1 (`verify` `159943622355`).
    - Laboratory regression checks: [Run #51738482349](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51738482349) passed **3/3 on attempt 2** (`browser (chromium)` `159955917326`, `browser (firefox)` `159955915919`, `browser (webkit)` `159955976384`; attempt 1 `browser (chromium)` `159943621314` and `browser (webkit)` `159943621359` passed while `browser (firefox)` `159943620850` hung in `Install browser` and was cancelled and re-run).
    - Historical Stage 3 comparison failures (`#51738482409`, `#51738482393`) retained as separate non-blocking qualifications.
- `E5-DEVICE`: **Not performed; no physical-device evidence was collected.**
- `E6-PROD`: **Verified against live `https://open-science-learning.github.io/`:**
  - All 4 modified HTML files, all 4 extracted JS files, and untouched `electric-field-3d.js` returned HTTP `200` and exact SHA-256 match with `main` `ce9262b4`:
    - `/circuit-builder.html` (`14,480` B, SHA-256 `8b900075623b006677ec12f97c61da1c9b95acb5f93d335225e613a83ce29808`)
    - `/circuit-builder.js` (`38,290` B, SHA-256 `e33d75177c060a5a3741abb904661e7a2220405b23390fca41ef0f567935fe95`)
    - `/stellar-life-cycle.html` (`12,875` B, SHA-256 `4103d8efd274fc61b08368db49574572cd5f8b175379d4ed1a229b2740c0a93a`)
    - `/stellar-life-cycle.js` (`20,486` B, SHA-256 `27fb956b36f95a24014a1f1d9d4a90db12e96e249da32e3d26c87c9ca4993c0d`)
    - `/electric-field.html` (`16,611` B, SHA-256 `4e69e23747e3d6261678c951e895da71a4976b6c6d3387a29d1ed3298e823ec0`)
    - `/electric-field.js` (`17,593` B, SHA-256 `afd1ea739805fe7144a916031b2a8046a4f0ba7cd08f34592f12791da44d4dcf`)
    - `/electric-field-3d.js` (`25,040` B, SHA-256 `2040a8b81144d1ac97fe7c770bf4cf4f1006d651e626fc449c48e8c47f8986b2`)
    - `/ac-rlc.html` (`15,864` B, SHA-256 `b2aabc756f78b93ddad37537f907a9807510dfd60e21f79e535efde9df28e539`)
    - `/ac-rlc.js` (`13,751` B, SHA-256 `e7986b5ddfa9a8362a75cd5ff5c208e371f08255a69f3795c3852b993ba4e8d0`)

## 6. Batch 12C-2: Large Inline Script Extraction (Group 2 of 2, `> 10 KB` Tier)
- **Status:** Formally Closed upon merge of docs-only closure PR (implementation merged via PR [#108](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/108) into `main` at `0e27109a355ef2a7f7058f90186b08bdc136c58d`, parent `83348909f9bd1fbdf007543132a4bf3e35342ac1`; deployed and production-verified).
- **Authorised scope and design (Option A approved for `lenses.html`):**
  - Extracted the four remaining `> 10 KB` inline `<script>` bodies byte-for-byte verbatim (including boundary whitespace and original scoping) into classic synchronous external scripts:
    - `induction.html` -> `induction.js` (`13,265` B, `13,259` chars, SHA-256 `bd33e7fb06d11b391c55f900c99a254bcda6cf38d9938d7cd5cb34cd0c45e0a9`; companion `induction-3d.js` untouched)
    - `polarization.html` -> `polarization.js` (`11,473` B, `11,459` chars, SHA-256 `3393377e895ead3a511a7360a46a6c082b58c213e1aaeffc865c8b2d947baa72`; companion `polarization-3d.js` untouched)
    - `lenses.html` -> `lenses.js` (`10,255` B, `10,250` chars, SHA-256 `e89397645d2cf17efe4d26ef66d5e8b49fcafe09b804dfb603d82cea2d19838f`; Option A: retains the `346`-byte canvas DPR setup IIFE inline before `lenses.js`)
    - `bridge-rectifier.html` -> `bridge-rectifier.js` (`10,485` B, `10,446` chars, SHA-256 `f2e44b3019109460150db668cea9771cb135243453b57985d953a4f0a2082f7a`)
  - Replaced each extracted block in place with synchronous `<script src="<lab>.js"></script>` (no `defer`, `async`, or `type="module"`), preserving exact dependency script ordering and position before `<script src="lab-common.js" defer></script>`.
  - Protected boundaries untouched: `induction-3d.js`, `polarization-3d.js`, all `models/*.js`, `lab-*.js`, `lab-*.css`, all Batch 12C-1 files, and all `< 10 KB` labs (`diffraction-grating.html` and below).

### 6.1 Test Inventory (Before & After)
| Test Suite | Before (`main` `83348909`) | After (`stage-12/batch-12c-2`) |
| --- | --- | --- |
| `tests/stage10a-models.mjs` | Pass | Pass (`+2`: checks `induction.js` load tag and zero em dashes while preserving all `#emfScale` / `emfClip` / `data-out-of-range` checks) |
| `tests/stage10b-models.mjs` | `146` assertions | `148` assertions (`+2`: checks `src="lenses.js"`, `#6957a5`, zero em dashes, and syntax on `lenses.js` while retaining `devicePixelRatio` and `showThirdRay` on `lenses.html`) |
| `tests/stage10c-models.mjs` | `8,005` assertions | `8,007` assertions (`+2`: parses and em-dash-checks `polarization.js` and `bridge-rectifier.js`) |
| `tests/stage11-models.mjs` | `53,267` assertions | `53,269` assertions (`+2`: zero-em-dash checks on `polarization.js` and `induction.js`) |
| `tests/stage12b1-models.mjs` | `1,331` assertions | `1,366` assertions (`+35`: automatic repo scan of new scripts) |
| `tests/stage12b2-ui.mjs` | `590` assertions | `605` assertions (`+15`: automatic repo scan of new scripts and `tests/stage12c2-scripts.mjs`) |
| `tests/stage12c1-scripts.mjs` | `195` assertions | `187` assertions (`-8`: removed temporary pre-12C-2 "must not exist yet" Group 2 guard, now superseded by `tests/stage12c2-scripts.mjs`) |
| `tests/stage12c2-scripts.mjs` (new) | N/A | `206` assertions (syntax, size, zero em dashes, exact script ordering and `defer`/sync/no-module attributes, Option A `346` B DPR IIFE check on `lenses.html`, `< 10 KB` tier boundary guard) |

### 6.2 Verification Status (`E1-SOURCE` through `E6-PROD`)
- `E1-SOURCE`: Verified exact 17-file boundary (4 new `.js` files byte-for-byte identical to original inline bodies, 4 modified `.html` files, 5 updated test suites, 1 new contract suite, workflow, docs; 0 `< 10 KB` labs modified; 0 em dashes in added lines).
- `E2-AUTO`: All 24 local Node suites and `python3 tests/seo-checks.py` passed (`rc=0`), including `tests/stage12c2-scripts.mjs` (`206` assertions).
- `E3-BROWSER`:
  - Pre-merge PR [#108](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/108) implementation HEAD `6e4c810335cd3e49877c0ed25ae0d802eb0b98b8`: [Run #51752467715](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51752467715) passed **3/3 on attempt 1** (`browser (chromium)` `159988303381`, `browser (firefox)` `159988302856`, `browser (webkit)` `159988303177`; `0` failed, `0` cancelled, `0` skipped).
  - Pre-merge PR [#108](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/108) docs-updated HEAD `f2a457a33f2aff7ea61f986811fdfb95346cff41`: [Run #51755784949](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51755784949) passed **3/3 on attempt 1** (`browser (chromium)` `159999105038`, `browser (firefox)` `159999104661`, `browser (webkit)` `159999104891`; `0` failed, `0` cancelled, `0` skipped).
  - Post-merge `main` `0e27109a355ef2a7f7058f90186b08bdc136c58d`:
    - GitHub Pages deployment: [Run #51758370536](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51758370536) passed on attempt 1 (`build` `160007465958`, `report-build-status` `160007651612`, `deploy` `160007651638`).
    - Production verification: [Run #51758372089](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51758372089) passed on attempt 1 (`verify` `160007462934`).
    - Laboratory regression checks: [Run #51758372106](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51758372106) passed **3/3 on attempt 1** (`browser (chromium)` `160007463660`, `browser (firefox)` `160007463606`, `browser (webkit)` `160007463206`; `0` failed, `0` cancelled, `0` skipped).
    - Historical Stage 3 comparison failures (`#51758372023`, `#51758372083`) retained as separate non-blocking qualifications.
- `E4-VISUAL`: Not directly inspected with new screenshots for this extraction-only batch; only `<script>` elements in the four HTML files were changed to load the verbatim external scripts, while rendered page structure, CSS, and drawing logic were left unchanged with no visual redesign.
- `E5-DEVICE`: **Not performed; no physical-device evidence was collected.**
- `E6-PROD`: **Verified against live `https://open-science-learning.github.io/`:**
  - All 4 modified HTML files, all 4 extracted JS files, and untouched `induction-3d.js` / `polarization-3d.js` (10/10 assets) returned HTTP `200` and exact SHA-256 match with `main` `0e27109a`:
    - `/induction.html` (`16,030` B, SHA-256 `3fcefc74b68ff8189c995bbd2f50010e440d11442ff22146dead9ece0103336e`)
    - `/induction.js` (`13,265` B, SHA-256 `bd33e7fb06d11b391c55f900c99a254bcda6cf38d9938d7cd5cb34cd0c45e0a9`)
    - `/induction-3d.js` (`21,325` B, SHA-256 `5c7222497831e2c0bbc5105c765d8b65b3c1cb1c2a0eb8b0868e7c4fa3724fd6`)
    - `/polarization.html` (`13,883` B, SHA-256 `a8c6c9c2532326800be892f92a052836a783ab899d5ad181bdcbead10e5723fd`)
    - `/polarization.js` (`11,473` B, SHA-256 `3393377e895ead3a511a7360a46a6c082b58c213e1aaeffc865c8b2d947baa72`)
    - `/polarization-3d.js` (`14,964` B, SHA-256 `a257e5fd9cfbafb26e9dc869c734c7dfac1c7eafffbb0abc1b1e16b9d5e47a6c`)
    - `/lenses.html` (`11,993` B, SHA-256 `3e34a9f90e1b79a2639b6d6ea481cf6d7ad819f4e4630ec564cc25cb4044fa2e`)
    - `/lenses.js` (`10,255` B, SHA-256 `e89397645d2cf17efe4d26ef66d5e8b49fcafe09b804dfb603d82cea2d19838f`)
    - `/bridge-rectifier.html` (`9,912` B, SHA-256 `7e3ab4425618a20ed9ff727b909ce2806a83b70b03adc7951285bf469abe43a7`)
    - `/bridge-rectifier.js` (`10,485` B, SHA-256 `f2e44b3019109460150db668cea9771cb135243453b57985d953a4f0a2082f7a`)

## 7. Batch 12D: Shared Playwright Test-Harness Consolidation
- **Status:** Formally Closed upon merge of docs-only Stage 12 closure PR (implementation merged via PR [#110](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/110) into `main` at `a662556fb6cfb07cddbeb8aaf90d4cc00d3c2b9c`, parent `8a6b20eb37285f85c51a9c8d30a479c2ea9f0f39`; deployed and post-merge verified).
- **Authorised scope and design (Option A: full 30-suite CI migration):**
  - Added `tests/test-harness.mjs` as the shared zero-dependency ES module for Playwright browser resolution (`BROWSER_TYPES`, `resolveBrowserName`, `getBrowserType`), URL normalisation (`resolveBaseUrl`), browser launch with optional `CHROMIUM_PATH` support (`launchBrowser`), third-party-isolated context/page creation (`createIsolatedContext`, `createIsolatedPage`), control input helpers (`setControlValue`), and directory creation (`ensureDir`).
  - Preserved `tests/test-network.mjs` completely untouched and re-exported `createDiagnostics`, `isolateThirdParty`, and `attachFailureDiagnostics` verbatim from `tests/test-harness.mjs`.
  - Migrated all **30** CI-wired Playwright suites in `.github/workflows/lab-checks.yml` to import from `./test-harness.mjs`, removing duplicated `{ chromium, firefox, webkit }` engine-lookup boilerplate and bringing uniform third-party network isolation (`isolateThirdParty`) across all 30 CI browser suites.
  - Added `tests/stage12d-harness.mjs` and wired it into `.github/workflows/lab-checks.yml`.
  - Protected boundaries untouched: **0** production site files (`.html`, `.css`, root `.js`, `models/*.js`) modified; **0** test files deleted; **0** screenshot artifact upload contracts modified; all **7** non-CI diagnostic/performance/production scripts (`motion-webkit-*`, `performance-*`, `production-verification.mjs`) untouched.

### 7.1 Verification Status (`E1-SOURCE` through `E6-PROD`)
- `E1-SOURCE`: Verified exact test/CI/docs-only boundary (0 production `.html`/`.css`/`.js` files changed; 30/30 CI Playwright suites migrated; 7/7 non-CI Playwright scripts untouched; 0 deleted test files; 0 em dashes in added lines).
- `E2-AUTO`: All 25 local Node suites (including `tests/stage12d-harness.mjs`) and `python3 tests/seo-checks.py` passed (`rc=0`).
- `E3-BROWSER`:
  - Implementation verification (PR [#110](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/110) implementation HEAD `aa363f19fba8c32df121e710ce9aed0a962037e7`): [Run #51764183063](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51764183063) passed **3/3 on attempt 1** (`browser (chromium)` `160026112729`, `browser (firefox)` `160026112330`, `browser (webkit)` `160026112682`; `0` failed, `0` cancelled, `0` skipped).
  - Final-head verification (PR [#110](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/110) docs-updated HEAD `341225ab62f053cbafb9b8e69bbc18093c9f124a`): [Run #51766028015](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51766028015) passed **3/3 on attempt 1** (`browser (chromium)` `160032066158`, `browser (firefox)` `160032066577`, `browser (webkit)` `160032066560`; `0` failed, `0` cancelled, `0` skipped).
  - Pre-merge docs-reconciled HEAD `68a63c52abf539ce530c781aacda778a7b794490`: [Run #51768829183](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51768829183) passed **3/3 on attempt 1** (`browser (chromium)` `160041070885`, `browser (firefox)` `160041071212`, `browser (webkit)` `160041071108`; `0` failed, `0` cancelled, `0` skipped).
  - Post-merge `main` `a662556fb6cfb07cddbeb8aaf90d4cc00d3c2b9c`:
    - GitHub Pages deployment: [Run #51775614390](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51775614390) passed on attempt 1 (`build` `160062946319`, `report-build-status` `160063154630`, `deploy` `160063154769`).
    - Production verification: [Run #51775615599](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51775615599) passed on attempt 1 (`verify` `160062944663`).
    - Laboratory regression checks: [Run #51775615556](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/51775615556) passed **3/3 on attempt 1** (`browser (chromium)` `160062945040`, `browser (firefox)` `160062944687`, `browser (webkit)` `160062944961`; `0` failed, `0` cancelled, `0` skipped).
    - Historical Stage 3 comparison failures (`#51775615620`, `#51775615558`) retained as separate non-blocking qualifications.
- `E4-VISUAL`: Not directly inspected with new screenshots; zero production HTML, CSS, or runtime JS files were modified in this test-harness batch.
- `E5-DEVICE`: **Not performed; no physical-device evidence was collected.**
- `E6-PROD`: Not applicable to modified site assets (0 production HTML, CSS, or runtime JS files changed); post-merge Pages deployment (`#51775614390`) and Production verification (`#51775615599`) succeeded on attempt 1.

## 8. Stage 12 Formal Closure Summary
- **Status:** **Stage 12 (Architecture Refactoring)** is **Formally Closed** by user authorisation upon merge of this docs-only closure PR.
- **Baseline to final implementation:** Opened from `main` `d5b26655c11db057da721471a1921f197ebddf75` and completed through `main` `a662556fb6cfb07cddbeb8aaf90d4cc00d3c2b9c` across six independently reviewed, deployed, and verified batches:
  - **12A:** `lab-constants.js` + `stage7f1-models.js` retirement (PR `#100` `4fa6e8bf`, closure PR `#101` `5b9033f0`).
  - **12B-1:** 8 frozen domain modules under `models/*.js` + 7 legacy `stage*-models.js` retirements (PR `#102` `5836071e`, closure PR `#103` `b5a102e7`).
  - **12B-2:** Mutable `lab-ui.js` (`OSCUI === OSC7UI`) + `lab-components.css` + retirement of `stage7b-ui.js` / `stage7b.css` (PR `#104` `b54c1858`, closure PR `#105` `f2fe93d9`).
  - **12C-1:** Verbatim extraction of Group 1 `> 10 KB` inline scripts (`circuit-builder.js`, `stellar-life-cycle.js`, `electric-field.js`, `ac-rlc.js`) (PR `#106` `ce9262b4`, closure PR `#107` `83348909`).
  - **12C-2:** Verbatim extraction of Group 2 `> 10 KB` inline scripts (`induction.js`, `polarization.js`, `lenses.js` under Option A, `bridge-rectifier.js`) (PR `#108` `0e27109a`, closure PR `#109` `8a6b20eb`).
  - **12D:** Shared Playwright harness `tests/test-harness.mjs` + full 30-suite CI migration + `tests/stage12d-harness.mjs` (PR `#110` `a662556f`, closed with Stage 12 via this closure PR).
- **Preserved invariants:** 50 canonical URLs / 49 interactive physics laboratories intact, zero-dependency vanilla HTML/CSS/JS architecture preserved, zero deleted test files, zero lost assertions, and all five deliberate design boundaries untouched.
- **Explicit limitations retained:** `E5-DEVICE` physical-device testing was not performed across Stage 12; separate historical Stage 3 comparison workflow failures remain non-blocking qualifications; optional follow-up noted during Batch 12D review to add direct unit assertions for `setControlValue()` and `ensureDir()` in `tests/stage12d-harness.mjs`.
