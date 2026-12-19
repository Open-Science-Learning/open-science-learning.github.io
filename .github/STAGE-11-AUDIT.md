# Stage 11 Audit Ledger: Targeted 3D Upgrades

## 1. Pre-Stage 11 Certified Baseline
- **Repository:** `Open-Science-Learning/open-science-learning.github.io`
- **Pre-Stage 11 baseline `main` HEAD:** `5bf419e13d1ea9b3ebcba31843fa8c2527ed2efe` (Stage 10C formally closed via PR #56)
- **Stage 11.1 integrated `main` HEAD:** `1a37b02e30de09fb87f7759ef580d4d5a9f27ad0` (PR #57 merged, deployed via Run `#50458144916`, live production verified via Run `#50458146500`)
- **Prior Stage 10C merge:** `8e649b6e1c100d0ac3a68d065147720e6d0fa2f2` (PR #55, live production verified)
- **Canonical URLs:** 50 (homepage + 49 interactive physics labs)

## 2. Adopted Stage 11 Roadmap (1 PR per Lab)
Per `OSL_Stages_8_to_12_Definitive_Roadmap.md`, Stage 11 delivers **6 mandatory 3D upgrades** and **1 optional upgrade** (`stellar-life-cycle.html` retained in 2D), submitted as **1 PR per lab**:

| Sub-stage | Lab | Tier | Status | PR |
| --- | --- | --- | --- | --- |
| 11.1 | `polarization.html` | Tier 1 (Mandatory) | Merged & deployed (`1a37b02e`) | [#57](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/57) |
| 11.2 | `magnetic-force.html` | Tier 1 (Mandatory) | Ready for review | [#58](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/58) |
| 11.3 | `hubble-law.html` | Tier 1 (Mandatory) | Not started | Pending |
| 11.4 | `induction.html` | Tier 2 (Mandatory) | Not started | Pending |
| 11.5 | `electric-field.html` | Tier 2 (Mandatory) | Not started | Pending |
| 11.6 | `transformers.html` | Tier 2 (Mandatory, no load/frequency/waveform UI) | Not started | Pending |
| 11.7 | `motors-generators.html` | Optional (360° orbit / WebGL enhancement) | Not started | Pending |

## 3. Four Mandatory 3D Acceptance Criteria
Every Stage 11 PR must satisfy all four adopted criteria:
1. **Geometric integrity:** Objects maintain exact spatial relationships during rotation and interaction.
2. **Physical integrity:** Displayed directions, fields, forces, and motion remain consistent with the underlying physics model.
3. **Teaching integrity:** The 3D view makes a specific concept easier to understand than 2D, and retains a usable 2D or simplified fallback view (particularly on mobile).
4. **Performance & mobile safeguards:** Responsive interaction at 390 px; no compulsory WebGL dependency where a simpler rendering approach is sufficient; no significant degradation of initial page loading; usable fallback if WebGL is unavailable; **no continuous rendering loop when the scene is idle**.

## 4. Stage 11.1 Audit: `polarization.html` (Polarisation & Malus's Law)

### Implementation Summary
- **`lab-3d.js` (`window.OSC3D`):** Reusable zero-dependency right-handed 3D vector, orbit-camera projection, painter's algorithm depth sort, and Maxwell transverse EM wave helper ($\hat{k}=(1,0,0)$, $\hat{e}(\theta)=(0,\cos\theta,\sin\theta)$, $\hat{b}(\theta)=(0,-\sin\theta,\cos\theta)$, guaranteeing $\hat{e}\times\hat{b}=+\hat{k}$ and $\vec{E}\perp\vec{B}\perp\hat{k}$ identically).
- **`polarization-3d.js` (`window.OSCPolarization3D`):** Depth-sorted 3D SVG optical bench with light source, rotating 3D polariser frames and transmission-axis slats at exact filter angles ($\theta_1, \theta_m, \theta_2$), true 3D transverse oscillating $\vec{E}$ (amber) and $\vec{B}$ (blue) waves with amplitudes strictly proportional to $\sqrt{I/I_0}$, multi-plane unpolarised incident oscillations, and illuminated 3D detector screen.
- **`polarization.html`:** Default 3D view with one-click `3D view` / `2D schematic` toggle (`#view3d`, `#view2d`, `aria-pressed`), camera presets (`#camIso`, `#camEnd`, `#camTop`, `#camReset`), pointer drag orbit, keyboard arrow-key + `Home` orbit on `#viz`, preserved `#showMalus` / `#malusGraph` cue, preserved pinch-to-zoom viewport, zero visible em dashes, and **zero idle `requestAnimationFrame` loop when paused**.

### Three-Dimension Audit Ledger
- **Scientific correctness:**
  - Verified by `tests/stage11-models.mjs` (17,797 assertions): right-handed camera basis orthonormality across all yaw/pitch combinations, depth-order monotonicity under orbit reversal, exact Maxwell transverse wave orthogonality ($\vec{E}\cdot\vec{B}=\vec{E}\cdot\hat{k}=\vec{B}\cdot\hat{k}=0$, $\hat{e}\times\hat{b}=+\hat{k}$, non-negative Poynting flux $S_x = A^2\sin^2\phi$) across all 360 integer degrees, and Malus amplitude scaling $A \propto \sqrt{I/I_0}$ across all 181 analyser angles for 2-filter and 3-filter setups.
  - Verified in browser by `tests/stage11-visual.mjs`: crossed polarisers (`0°`/`90°`) render 0 output wave segments and screen luminance `0` (`0%`); three filters (`0°`/`45°`/`90°`) render the middle filter, `90°` output wave at exact amplitude $0.80\sqrt{0.125}\approx 0.2828$, and screen luminance `> 0` (`12.5%`).
- **Pedagogical effectiveness:**
  - Orbiting to **End-on** or dragging the 3D optical bench directly shows *why* unpolarised transverse oscillations collapse onto Polariser 1's vertical transmission axis, why a 45° middle filter projects that vertical field onto a 45° plane, and why a 90° analyser can then transmit 12.5% of source intensity.
  - Retains the full original **2D schematic** fallback one click away (`#view2d`) alongside the Stage 10C **Malus's law curve** (`#showMalus`).
- **Technical reliability:**
  - Zero WebGL dependency (pure SVG + lightweight JS); zero console/page errors; zero horizontal overflow across `1440 px`, `768 px`, and `390 px` (all 3 viewports programmatically enforced in `tests/stage11-visual.mjs`).
  - Falsifiable keyboard focus-exit checks on `#viz` and `#view3d` (verifying `document.activeElement.id` changes after `Tab`), plus keyboard orbit (`ArrowRight`, `ArrowUp`, `Home`) and pointer drag orbit.
  - Strictly **0 `requestAnimationFrame` callbacks** while paused under `prefers-reduced-motion: reduce` and after clicking Pause (Criterion 4 verified programmatically in `tests/stage11-visual.mjs`), while preserving 100% compatibility with `tests/browser-checks.mjs` (`advanceOpticsFrame`).
  - CI & visual inspection: Consolidated 3-engine `Laboratory regression checks` passed across Chromium, Firefox, and WebKit on `Run #50441757578` (attempt 2, implementation head SHA `a776b1b8508d9bce4c451796460ec62c377e88cf`); visual inspection of `stage11-screenshots-chromium` (artifact `17291061689`) at `1440 px`, `768 px`, and `390 px` confirmed unobstructed End-on viewing, zero label overlap, and clean rail/HUD clipping.

## 5. Stage 11.2 Audit: `magnetic-force.html` (Force on a Current-Carrying Wire)

### Implementation Summary
- **In-place enhancement preserving single source of truth:** `magnetic-force.html` retains `window.OSCModels.magneticValues(B, I, L, a)` as its sole physics/balance calculation and preserves the paired 2D `#front` + draggable `#top` schematic views, all existing sliders/controls (`#b`, `#i`, `#l`, `#a`, `#tare`, `#reset`), and the exact `#result` format.
- **`magnetic-force-3d.js` (`window.OSCMagneticForce3D`):** Event-driven, zero-WebGL, depth-sorted 3D SVG motor-effect apparatus built on `lab-3d.js` showing:
  - Balance-supported N/S magnet yoke (`data-mf-magnets="on-balance"`) vs. independently supported wire (`data-mf-support="independent"`).
  - Uniform magnetic field lines strictly along $+\hat{x}$, active wire in the horizontal $xz$-plane at angle $\theta$, conventional current arrow along $\operatorname{sgn}(I)\hat{\ell}(\theta)$, and optional electron-drift overlay (`#showElectrons`) along $-\operatorname{sgn}(I)\hat{\ell}(\theta)$ using dashed/open-chevron styling.
  - Wire force $\vec{F}_{\text{wire}}$ strictly along $\pm\hat{y}$ with a 90° plane marker and equal/opposite reaction force $\vec{F}_{\text{reaction}}$ on the magnets; **both force arrows omitted from the DOM when $F = 0$**, replaced by a specific zero-force status callout distinguishing parallel ($0°$), antiparallel ($180°$), zero current, and zero field.
  - Camera-responsive **actual-angle** right-hand-rule orientation indicator showing $\vec{B}$ along $+\hat{x}$, conventional current $\vec{I}$ along $\operatorname{sgn}(I)\hat{\ell}(\theta)$, the angle arc $\angle(\vec{I},\vec{B})$ sweeping strictly from $\vec{B}$ to $\vec{I}$ ($\theta$ for $I>0$, $180°-\theta$ for $I<0$), and $\vec{F}$ normal to the $xz$-plane; zero vectors ($B=0$ or $I=0$) suppress their arrow and angle arc and display an explicit zero-magnitude label.

### Three-Dimension Audit Ledger
- **Scientific correctness:**
  - Verified by `tests/stage11-models.mjs` (independent `lorentzForce3D` cross-product helper with $10^{-12}$ zero-clamp across all 181 integer angles and 5 signed currents: exact parity with `OSCModels.magneticValues`, $\vec{F}\cdot\vec{B}=0$, $\vec{F}\cdot(I\vec{L})=0$, current-reversal sign flip, Newton's-third-law reaction balance, and electron-drift force equivalence) alongside existing `tests/stage8a-models.mjs` preserved unchanged.
- **Pedagogical effectiveness:**
  - Visually separates the independently supported wire from the balance-supported magnets so students see why the digital balance measures the reaction force.
  - Actual-angle orientation indicator and optional electron-drift toggle address common right-hand-rule and conventional-current misconceptions without altering the core model.
  - Full original 2D paired Front + draggable Top schematic remains one click away (`#view2d`) with full state/tare preservation.
- **Technical reliability:**
  - Strictly event-driven (0 `requestAnimationFrame` calls), zero WebGL dependency, zero horizontal overflow across `1440 px`, `768 px`, and `390 px`, falsifiable `Tab` focus-exit checks, keyboard/pointer orbit invariance, and non-default mobile capture.
  - CI & visual inspection: Consolidated 3-engine `Laboratory regression checks` passed across Chromium, Firefox, and WebKit on `Run #50476664215` (attempt 3, implementation head SHA `65606c4a98d27a7fd35f0a1c4a41be36dc4dc0fc`); `tests/stage11-visual.mjs` (139 assertions) verifies actual SVG-coordinate alignment of the RHR inset angle arc and vector arrows for positive current (`30°`), reversed current (`150°`), zero current (suppressed `I` arrow + arc), and zero field (suppressed `B` arrow + arc). Visual inspection of the Stage 11.2 Chromium screenshots (`stage11-screenshots-chromium`, artifact `17304708792`, 12 PNGs across `1440 px`, `768 px`, and `390 px`, including reversed current at `30°` and zero current) confirmed consistent RHR inset geometry, unobstructed padding, crisp reaction arrow placement, zero label overlap, and zero overflow.
