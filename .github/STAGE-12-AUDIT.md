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
