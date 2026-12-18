# Stage 8 Persistent Audit Ledger — Scientific Integrity

## 1. Pre-Stage 8 Regression Baseline (Archived 2026-12-18 NZDT)
- **Certified `main` commit SHA:** `67914724b7b55da9a282c7c49864cf39a4c1de5d` (`Formally close Stage 7H and Stage 7 (#46)`).
- **Canonical URL inventory:** 50 canonical URLs (homepage + 49 interactive physics laboratories); all 50/50 verified HTTP `200` on `https://open-science-learning.github.io/`.
- **Baseline model test suites (10/10 passing locally on `6791472`):**
  - `tests/science-models.mjs` (1,059 assertions + 57,584 standing-wave configurations)
  - `tests/stage7b-models.mjs` (117 assertions)
  - `tests/stage7c-models.mjs` (46 assertions)
  - `tests/stage7d-models.mjs` (23 assertions)
  - `tests/stage7e-models.mjs` (4,949 assertions)
  - `tests/stage7f1-models.mjs` (48 assertions)
  - `tests/stage7f2-models.mjs` (55 assertions)
  - `tests/stage7g-models.mjs` (56 assertions)
  - `tests/playback-models.mjs` (10 assertions)
  - `tests/graph-coordinates.mjs` (3,552 assertions)
- **Search Console pre-change baseline (Dec 7–16, 2026):** Archived from user-supplied CSV exports prior to Stage 9 SEO changes (overall desktop/mobile diagnostic baseline preserved separately for Stage 9 comparison).
- **Deliberate design boundaries preserved across Stages 8–12:**
  1. `transformers.html`: No load resistance/frequency controls or primary/secondary waveforms; Stage 8A is a geometry-only fix.
  2. `pet-scanning.html`: No two-hotspot or scatter toggles.
  3. `first-law.html`: Equation $\Delta U = Q + W$ untouched; UI readout aligned to `"Work done on gas"`.
  4. `uncertainties.html`: No resolution floor; 10× finer stopwatch steps in Stage 8B; uncertainty propagation deferred.
  5. Site-wide: Zero autoscaling anywhere on the site (explicit user-controlled scaling menus only in Stage 10A).

## 2. Cross-Stage Dependency Register
| Dependency | Origin | Downstream Impact | Status |
|---|---|---|---|
| `stage7c-models.js` Kelvin range (`250–800 K`) | Stage 8A (`thermal-transfer.html`) | Stage 12A shared constants consolidation | Implemented on `stage-8a/scientific-integrity` |
| `first-law.html` `"Work done on gas"` UI | Stage 8A | `tests/science-browser.mjs`, `tests/stage4e-audit.mjs` | Updated in lockstep on `stage-8a/scientific-integrity` |
| `xray.html` Bremsstrahlung + characteristic lines | Stage 8B | Stage 10A manual scaling menus | Pending Stage 8B |
| `uncertainties.html` 10× finer stopwatches | Stage 8B | `tests/stage7b-models.mjs` / `tests/stage7b-browser.mjs` | Pending Stage 8B |
| Stage 9 SEO metadata & `<lastmod>` rules | Stage 9 | All 50 canonical URLs | Blocked on Stage 8 closure |
| `stage7f1-models.js` retirement | Stage 12A | Requires full consumer migration & numerical parity | Deferred to Stage 12A |

## 3. Stage 8A Three-Dimension Audit Ledger (`stage-8a/scientific-integrity`)

### 3.1 `magnetic-force.html` (Force on a Current-Carrying Wire)
- **Scientific correctness:** Fixed 180° Top View right-hand-rule contradiction so Top View wire unit vector `u = (cos θ, +sin θ)` matches Front View (`B` right `+x`, `I > 0` out of page `+z`, wire force upward `+y`, magnet reaction downward `-y`) across all currents `I ∈ [-5, 5] A` and angles `θ ∈ [0°, 180°]`. Verified algebraically and via `tests/stage8a-models.mjs`.
- **Pedagogical effectiveness:** Angle arc, `θ` label, and pointer-drag rotation now align intuitively with the Front View dot/cross convention and balance reaction readout.
- **Technical reliability:** Removed visible em dash from `TOP VIEW: DRAG THE WIRE TO ROTATE` heading; preserved pinch-to-zoom viewport, canonical URL, and existing `tests/science-browser.mjs` / `tests/stage4e-audit.mjs` selectors.

### 3.2 `thermal-transfer.html`, `thermal-transfer.js`, `stage7c-models.js` (Thermal Transfer)
- **Scientific correctness:** Wired `thermal-transfer.html` to `stage7c-models.js?v=2` (raising conduction/convection temperature bounds to `250–800 K`). Replaced normalised `0..1` visual mappings with genuine Kelvin temperatures: Fourier conduction across bar slices, Stefan-Boltzmann $T^4$ radiative energy balance (zero net transfer at 300 K equilibrium, sign reversal below ambient), and buoyancy convection driven by `p.tempK - meanFluidK` and `model.convection()` circulation regime (`circulating` vs `stratified` vs `none`). Reset returns all modes to 300 K ambient with zero pre-seeded radiation waves.
- **Pedagogical effectiveness:** Fixed convection particle radius at `6.5 px` (removing the expanding-particle misconception) and explicitly labelled the convection view as a simplified buoyancy particle model rather than a full fluid-flow solver. Preserved zero `<math>` equations per Stage 7C design contract.
- **Technical reliability:** Cache-busted `stage7c-models.js?v=2` and `thermal-transfer.js?v=3`; preserved `#playback` default `0.5×`, `#heat-temp-label` Kelvin format, reduced-motion handling, and zero visible em dashes.

### 3.3 `transformers.js`, `transformers.html` (Transformers)
- **Scientific correctness:** Preserved ideal AC turns-ratio model ($V_s / V_p = N_s / N_p$) and steady-state DC `0.00 V` output untouched; kept load/frequency/waveform controls excluded per user instruction.
- **Pedagogical effectiveness:** Mirrored `drawCoils()` by `leadSide` (`left` primary, `right` secondary) and added a clean bottom return half-turn so all four electrical leads (`(204, 96)`, `(204, 214)`, `(496, 96)`, `(496, 214)`) visibly connect into the coil windings.
- **Technical reliability:** Geometry-only change in `transformers.js?v=3`; preserved `#transformer-scene` data attributes and zero `#transformer-wave` assertion.

### 3.4 `first-law.html` (First Law of Thermodynamics)
- **Scientific correctness:** Preserved $\Delta U = Q + W$ untouched and aligned the UI readout to `"Work done on gas"` (`-W` internally, avoiding `-0`) so displayed $Q + W = \Delta U$ holds directly (e.g., adiabatic compression 5 L → 2.5 L: `Q: 0 J · Work done on gas: 440 J · ΔU: 440 J`). Replaced point-filtering in `drawPressureVolume()` with segment-by-segment boundary clipping and exact intersection interpolation at `pressureMaximum`, eliminating false diagonal chords across out-of-range excursions.
- **Pedagogical effectiveness:** Updated Challenge and *Explain the science* prose to agree explicitly with the `"Work done on gas"` readout and $\Delta U = Q + W$ sign convention.
- **Technical reliability:** Retained internal `W` variable semantics for backwards compatibility with existing `tests/browser-checks.mjs` and `tests/stage4f-audit.mjs`; updated UI text assertions in `tests/science-browser.mjs` and `tests/stage4e-audit.mjs`.

### 3.5 `pendulum.html` (Simple Pendulum)
- **Scientific correctness:** Updated default gravitational acceleration from `9.8` to `9.81 m/s²` (`step="0.01"`) for consistency with `motion-graphs.html` and `uncertainties.html`.
- **Pedagogical effectiveness:** Students measuring period at default Earth gravity now obtain $T = 2\pi\sqrt{1/9.81} \approx 2.006\ \mathrm{s}$ matching standard senior-physics tables.
- **Technical reliability:** `9.8` remains a valid step value (`step="0.01"`), preserving all existing `tests/science-browser.mjs` and `tests/stage4b-audit.mjs` checks.

## 4. Stage 8A Verification Status
- **Pre-merge local verification:** PASSED — all 11 Node model suites (`tests/stage8a-models.mjs` + 10 baseline suites), `tests/seo-checks.py` (50 canonical URLs + pinch-to-zoom viewport checks), JS syntax checks, and zero visible em-dash checks passed locally.
- **Pre-merge 3-engine CI (Chromium, Firefox, WebKit) & screenshot inspection:** Pending Draft PR CI run.
- **Post-deployment production verification:** Blocked until explicit user merge authorisation.
