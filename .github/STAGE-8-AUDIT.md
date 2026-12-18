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
| `xray.html` Bremsstrahlung + characteristic lines | Stage 8B | Stage 10A manual scaling menus | Implemented on `stage-8a/scientific-integrity` |
| `uncertainties.html` 10× finer stopwatches | Stage 8B | `tests/stage7b-models.mjs` / `tests/stage7b-browser.mjs` | Implemented on `stage-8a/scientific-integrity` |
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
- **Pre-merge local verification:** PASSED — all 12 Node model suites (`tests/stage8a-models.mjs`, `tests/stage8b-models.mjs`, + 10 baseline suites), `tests/seo-checks.py` (50 canonical URLs + pinch-to-zoom viewport checks), JS syntax checks, and zero visible em-dash checks passed locally.
- **Pre-merge 3-engine CI (Chromium, Firefox, WebKit) & screenshot inspection:** PASSED as part of the combined Stage 8 (8A + 8B) verification recorded in Section 6 (all three browser engines green on [Run #50224100710](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50224100710) and [Run #50227868899](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50227868899); desktop 1440 px and mobile 390 px screenshots inspected).
- **Post-deployment production verification:** PASSED on `main` (`8e1328286eed4140b3d2b83e7a7ff31abd442407`) — see Section 6.

## 5. Stage 8B Three-Dimension Audit Ledger (`stage-8a/scientific-integrity`, Draft PR #47)

### 5.1 `xray.html` & `stage8b-models.js` (X-Ray Attenuation & Emission Spectrum)
- **Scientific correctness:** Added CODATA 2022 Duane–Hunt cutoff $\lambda_{\min} = hc/(eV)$ (`1239.841984 keV·pm / kV`), Kramers Bremsstrahlung continuum (identically zero at and below $\lambda_{\min}$), atomic characteristic $K_\alpha$ and $K_\beta$ lines for Tungsten (W, $E_K = 69.525\ \mathrm{keV}$), Molybdenum (Mo, $E_K = 20.000\ \mathrm{keV}$), and Copper (Cu, $E_K = 8.979\ \mathrm{keV}$) appearing strictly when $eV > E_K$, material presets (soft tissue, aluminium, bone, lead), and Half-Value Layer $\text{HVL} = \ln(2)/\mu$.
- **Pedagogical effectiveness:** Students can now connect accelerating voltage, target anode identity, characteristic atomic transitions, and material-dependent attenuation/HVL on a single page with manual wavelength scaling (`100 pm` / `200 pm`, zero autoscaling). **Modelling limitations explicitly documented in-lab:** the displayed emission spectrum is a relative pedagogical model rather than a calibrated prediction of absolute X-ray tube output; characteristic peak amplitudes use a simplified overvoltage relationship and Gaussian display broadening so students do not interpret plotted peak heights as measured emission intensities.
- **Technical reliability:** Preserved `#mu`, `#d`, `#labScene`, and `#result` transmission prefix so all existing `tests/science-browser.mjs`, `tests/stage4g-audit.mjs`, and `tests/browser-checks.mjs` checks remain intact; added `tests/stage8b-models.mjs`.

### 5.2 `photoelectric.html` (Photoelectric Effect)
- **Scientific correctness:** Replaced the continuous wave-squiggle photon path with discrete, localised photon quantum markers (`E = hf`) and differentiated above-threshold emission flashes from below-threshold absorption rings.
- **Pedagogical effectiveness:** Reinforces the 1-to-1 all-or-nothing energy transfer of individual photons without implying continuous wave-packet energy accumulation; added explicit photon legend entry.
- **Technical reliability:** Preserved all physics functions (`energy`, `current`), deterministic `photons[0].t` timing, playback defaults (`0.5×`), and reduced-motion handling.

### 5.3 `stellar-radius.html` & `stage8b-models.js` (Stellar Radius & Blackbody Radiation)
- **Scientific correctness:** Replaced the linear HSL colour mapping (which falsely turned intermediate stars green) with a validated Planckian blackbody RGB approximation (orange-red at 3000 K → warm solar white at 5778 K → blue-white at 10000 K → blue at 15000 K) and physically plausible radial limb darkening ($I(\mu)/I(1) = 1 - 0.6(1 - \mu)$).
- **Pedagogical effectiveness:** Stellar comparison disks now accurately reflect blackbody chromaticity and spherical limb darkening against a dark sky window while preserving the shared linear radius scale and zoom controls.
- **Technical reliability:** Preserved `circle[clip-path="url(#starWindow)"]`, Sun reference circle `(415, 145)`, and all `tests/stage4h-audit.mjs` / `tests/science-browser.mjs` selectors.

### 5.4 `uncertainties.html` & `uncertainties.js` (`v=8`) (Uncertainties and Errors)
- **Scientific correctness:** Reduced each stopwatch's least count by 10× (`0.02 s` analogue, `0.001 s` fine digital, `0.05 s` coarse digital) without applying a resolution floor, minimising artificial `0%` rounding-tie spread while keeping uncertainty propagation deferred as authorised. Aligned `#spread-line` shaded band directly to `[min, max]`.
- **Pedagogical effectiveness:** Explicitly distinguished (1) instrument resolution, (2) measurement uncertainty, (3) repeatability and experimental spread, and (4) uncertainty in calculated $g$, emphasising that a 10× finer display step does not automatically make manual timing 10× more accurate. Replaced stale ruler/vernier `<meta description>` with accurate pendulum-timing metadata.
- **Technical reliability:** Matched analogue dial display precision to 2 decimal places (`0.02 s`), bumped cache-buster to `uncertainties.js?v=8`, updated `tests/seo-inventory.json` in lockstep, and preserved all `tests/stage7b-models.mjs` and `tests/stage7b-browser.mjs` assertions.

### 5.5 `pet-scanning.js` (`v=3`) & `pet-scanning.html` (PET Scanning Physics)
- **Scientific correctness:** Clamped draggable and slider tracer hotspot coordinates inside the patient body ellipse (`rx = 115 px`, `ry = 99 px` with `10 px` margin) and aligned `RING_R = DET_R = 165` so all 48 detectors sit concentrically on the ring without exposing two-hotspot or scatter toggles.
- **Pedagogical effectiveness:** Prevents unphysical tracer placement outside the patient cross-section while keeping single-hotspot coincidence timing clear and focused.
- **Technical reliability:** Preserved `DET_R = 165` geometry contract (`Math.hypot === 165`) for `tests/stage4g-audit.mjs` and bumped `pet-scanning.js?v=3`.

### 5.6 `line-spectra.html` & `hubble-law.html` (H-alpha Wavelength Harmonisation)
- **Scientific correctness:** Harmonised both labs on the reduced-mass hydrogen Rydberg constant ($E_H = 13.598287\ \mathrm{eV}$), yielding the consistent vacuum H-alpha wavelength `656.47 nm` across both the Balmer spectrum and cosmological redshift calculation.
- **Pedagogical effectiveness:** Students comparing the H-alpha line in `line-spectra.html` and `hubble-law.html` now see matching vacuum rest wavelengths rather than conflicting infinite-mass (`656.11 nm`) and air (`656.28 nm`) values.
- **Technical reliability:** Updated `tests/science-browser.mjs` and `tests/stage4g-audit.mjs` Balmer assertions in lockstep; preserved all existing Hubble redshift and measurement checks.

### 5.7 Additional Stage 8B Refinements (`photoelectric.html`, `stellar-radius.html`, `xray.html`)
- **`photoelectric.html`:** Preserved recorded `iv` and `flux` datasets when clicking **Single photon**, aligned dashed diagonal incidence rays to the curved cathode target range (`y ∈ [100, 170]`), and added live cathode/collector polarity indicators.
- **`stellar-radius.html`:** Added translucent `380–750 nm` visible-band shading behind the Planck spectral curve and extended `tests/stage8b-models.mjs` with `7800 K` and `30000 K` Planckian RGB checks.
- **`xray.html`:** Replaced flat slab fill with continuous exponential depth shading (`#slabDepth`) and beam attenuation gradient (`#beamDepth`) through the absorber thickness.

## 6. Combined Stage 8 Verification Status
- **Local verification (8A + 8B):** All 12 Node model test suites (`stage8a-models.mjs`, `stage8b-models.mjs`, + 10 baseline suites), `tests/seo-checks.py`, JS syntax checks, and zero visible em-dash checks passed locally.
- **Combined 3-engine CI (Chromium, Firefox, WebKit) & screenshot inspection:** PASSED on PR #47 across all three engines:
  - Full Stage 8A + 8B code & visual fix commit `778adde8bc0919c7e0f3e75e77a037d7c2a8aa1a`: [Run #50224100710 (attempt 2)](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50224100710) — `browser (chromium)` success, `browser (firefox)` success, `browser (webkit)` success.
  - Visual screenshot inspection verified desktop (1440 px) and mobile (390 px) renders for `uncertainties`, `transformers`, `xray`, `photoelectric`, `pet-scanning`, and `stellar-radius`, including re-verification of the `stellar-radius.html` visible-band label fix (`778adde`).
  - X-ray spectrum pedagogical modelling limitations commit `637f195f38d634d83c1d1d746601a052d0b00972`: [Run #50227868899](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50227868899) — `browser (chromium)` success, `browser (firefox)` success, `browser (webkit)` success.
  - Final audit-ledger reconciliation aligns Section 4 and Section 6 ahead of merge and deployment authorisation on PR #47 (Ready for review).
- **Pre-merge final reconciliation (`52caab8be922c978db8f6db083a95111a5bfb8f8`):** PASSED on both `pull_request` [Run #50232072042](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50232072042) and `push` [Run #50232066248](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50232066248) across Chromium, Firefox, and WebKit.
- **Post-deployment production verification (`main` merge commit `8e1328286eed4140b3d2b83e7a7ff31abd442407`, PR #47):** PASSED.
  - GitHub Pages deployment (`pages-build-deployment`): [Run #50233898438](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50233898438) — **success**.
  - `Production verification` workflow: [Run #50233899821](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50233899821) — **success**.
  - `Laboratory regression checks` on `main`: [Run #50233899801](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50233899801) — **success**.
  - Direct live checks against `https://open-science-learning.github.io/`: 50/50 canonical URLs HTTP `200` with pinch-to-zoom viewport intact; all 12 modified HTML pages and 6 versioned JS assets verified live with zero visible em dashes.
- **Formal closure:** Stage 8 is formally closed (2026-12-18 NZDT). Branch `stage-8a/scientific-integrity` retired.
