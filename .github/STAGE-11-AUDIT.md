# Stage 11 Audit Ledger: Targeted 3D Upgrades

## 1. Pre-Stage 11 Certified Baseline
- **Repository:** `Open-Science-Learning/open-science-learning.github.io`
- **Pre-Stage 11 baseline `main` HEAD:** `5bf419e13d1ea9b3ebcba31843fa8c2527ed2efe` (Stage 10C formally closed via PR #56)
- **Stage 11.1 integrated `main` HEAD:** `1a37b02e30de09fb87f7759ef580d4d5a9f27ad0` (PR #57 merged, deployed via Run `#50458144916`, live production verified via Run `#50458146500`)
- **Stage 11.2 integrated `main` HEAD:** `56779debf3916d4d6b5ce02dcdc1285d55980508` (PR #58 merged, deployed via Run `#50483534373`, live production verified via Run `#50483535388`)
- **CI-hygiene integrated `main` commit:** `b379773fc346c4bcdc7d6a2e242c66c932cd6d93` (PR #60 merged, isolated to `tests/science-browser.mjs`; post-merge WebKit intermittent `NetworkError` on Run `#50536387428` retained as open CI-hygiene note)
- **Stage 11.3 integrated `main` HEAD:** `641fe755600fd3b1e5d5c489f88f6a2d5456d29b` (PR #59 merged, deployed via Run `#50536386328`, live production verified via Run `#50536387611`)
- **Stage 11.4 integrated `main` HEAD:** `73cc70dd8c4f5acbb8213190516a912eadc7102c` (PR #61 merged, deployed via Run `#50572749185`, live production verified via Run `#50572750069`)
- **Stage 11.5 integrated `main` HEAD:** `cf830348d54e02233c90cbd12a6c7e2b10c3d1c3` (PR #62 merged, deployed via Run `#50592941764`, live production verified via Run `#50592942868`)
- **Prior Stage 10C merge:** `8e649b6e1c100d0ac3a68d065147720e6d0fa2f2` (PR #55, live production verified)
- **Canonical URLs:** 50 (homepage + 49 interactive physics labs)

## 2. Adopted Stage 11 Roadmap (1 PR per Lab)
Per `OSL_Stages_8_to_12_Definitive_Roadmap.md`, Stage 11 delivers **6 mandatory 3D upgrades** and **1 optional upgrade** (`stellar-life-cycle.html` retained in 2D), submitted as **1 PR per lab**:

| Sub-stage | Lab | Tier | Status | PR |
| --- | --- | --- | --- | --- |
| 11.1 | `polarization.html` | Tier 1 (Mandatory) | Merged & deployed (`1a37b02e`) | [#57](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/57) |
| 11.2 | `magnetic-force.html` | Tier 1 (Mandatory) | Merged & deployed (`56779deb`) | [#58](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/58) |
| 11.3 | `hubble-law.html` | Tier 1 (Mandatory) | Merged & deployed (`641fe755`) | [#59](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/59) |
| 11.4 | `induction.html` | Tier 2 (Mandatory) | Merged & deployed (`73cc70dd`) | [#61](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/61) |
| 11.5 | `electric-field.html` | Tier 2 (Mandatory) | Merged & deployed (`cf830348`) | [#62](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/62) |
| 11.6 | `transformers.html` | Tier 2 (Mandatory, no load/frequency/waveform UI) | Ready for review | [#63](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/63) |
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

## 6. Stage 11.3 Audit: `hubble-law.html` (Hubble's Law & Expanding Galaxy Distribution)

### Implementation Summary
- **Shared mathematical single source of truth (`lab-models.js`):** Added `window.OSCModels.hubbleValues(H, d, peculiarVelocity)` ($v = H_0 d$, $z = v/c$ with $c = 299\,792.458\text{ km/s}$, $\lambda_{\text{H}\alpha} = 656.47(1+z)\text{ nm}$, $v_{\text{meas}} = v + \delta v$) and `window.OSCModels.hubbleOlsSlope(points)` ($\hat{H}_0 = \sum d_i v_i / \sum d_i^2$), consumed by both 3D and 2D views.
- **`hubble-law-3d.js` (`window.OSCHubble3D`):** Event-driven, zero-WebGL, depth-sorted 3D SVG expanding-universe visualiser built on `lab-3d.js`:
  - **Fixed deterministic 3D galaxy population:** 24 galaxies in `[-150, +150]^3` Mpc with Observer A at `(0, 0, 0)` and Observer B at an identifiable interior 3D position `(95, 55, 65)` inside the same cubic comoving volume. Galaxy coordinates never move when switching observers; dot radii stay uniform (`r = 4.2`) so depth shading does not imply an unsupported cosmological angular-size reduction.
  - **Observer-frame invariance (`#obsA` / `#obsB`):** Transforms only observer-relative velocity vectors according to $\vec{v}_{iB} = \vec{v}_{iA} - \vec{v}_{BA} = H_0(\vec{r}_i - \vec{r}_B)$, with zero velocity arrow at the active observer (`dist = 0`), non-color double-ring crosshair + dashed reference ring + haloed velocity arrows, and identical recovered $H_0$ through the origin from both frames.
  - **Separated measurement target:** Controllable target galaxy governed strictly by `#d` (`10-300 Mpc`) and `#measure`, decoupled from Observer A/B switching so recorded `points[]`, OLS fit, and `#result` remain strictly invariant.
- **In-place enhancement of `hubble-law.html`:** Preserves `.lab-graphs` live Hubble plot, all existing controls (`#H`, `#d`, `#noise`, `#measure`, `#reset`, `#showRedshiftCue`), top-level `points` array, exact `#result` format, and visually equivalent 2D schematic fallback (`#view2d`), with zero duplication of `[data-ha-obs]` or `[data-hubble-fit]`, zero visible em dashes, preserved pinch-to-zoom viewport, and zero `requestAnimationFrame` loops.

### Three-Dimension Audit Ledger
- **Scientific correctness:**
  - Verified by `tests/stage11-models.mjs` (27,685 assertions total): deterministic galaxy distribution across fresh reloads, observer equivalence (identical recovered $H_0$ from A and B across $H_0 \in \{50, 60, 70, 80, 90\}$), exact transformation $\vec{v}_{iB} = \vec{v}_{iA} - \vec{v}_{BA} = H_0(\vec{r}_i - \vec{r}_B)$ within `1e-10`, radial alignment $\hat{v} \cdot \widehat{\Delta r} > 1 - 10^{-10}$, zero-distance limit ($\vec{v}_{OO} = \vec{0}$), zero and negative peculiar-velocity measurements, and observer round trip `A -> B -> A`.
  - All existing suites (`tests/browser-checks.mjs`, `tests/science-browser.mjs`, `tests/stage8b-models.mjs`, `tests/stage10c-models.mjs`, `tests/stage10c-visual.mjs`) preserved unchanged and passing.
- **Pedagogical effectiveness:**
  - Switching between Observer A and Observer B in the same fixed 3D galaxy cube directly demonstrates that the apparent centre of recession moves to the chosen observer while the Hubble constant $H_0$ remains unchanged, without animating an explosion-like trajectory.
  - Retains the full original 2D schematic fallback (`#view2d`), live Hubble graph, Hα spectrum shift, and OLS fitted slope.
- **Technical reliability:**
  - Strictly event-driven (`0` `requestAnimationFrame` calls under `prefers-reduced-motion: reduce`), zero WebGL dependency, zero horizontal overflow across `1440 px`, `768 px`, and `390 px`, falsifiable `Tab` focus-exit checks, camera/observer/mode invariance, and SVG-coordinate verification of fixed galaxy positions, radial arrow re-centering on Observer B, `A -> B -> A` round-trip geometry restoration, and $H_0$ arrow-length scaling (`90/50 = 1.8x`).
  - CI & visual inspection: Consolidated 3-engine `Laboratory regression checks` passed across Chromium, Firefox, and WebKit on `Run #50513722878` (attempt 1, implementation head SHA `024f54dd0098ff4d04250ed70a4f200447f4ce2d`); visual inspection of all 9 Stage 11.3 Chromium screenshots (`stage11-screenshots-chromium`, artifact `17320400888`) across `1440 px` (default Observer A, Observer B, `H=90 d=300`, `#showRedshiftCue`, Top view, 2D fallback), `768 px`, and `390 px` (default and Observer B + cue) confirmed clean HUD padding, non-overlapping legend, crisp radial arrow re-centering, and zero overflow.

## 7. Stage 11.4 Audit: `induction.html` (Electromagnetic Induction, Faraday's & Lenz's Law)

### Explicit Mathematical Model (`lab-models.js`)
- Preserved `window.OSCModels.inducedVoltage(turns, strength, p, v)` unchanged and added `window.OSCModels.inductionValues(turns, strength, p, v)` as the single source of truth:
  - Single-turn flux: $\Phi(x, s) = s\Phi_0 e^{-x^2/(2\sigma^2)}$ with $\Phi_0 = 1\times 10^{-3}\text{ Wb}$ and $\sigma = 0.5\text{ m}$ (`flux`).
  - Total flux linkage: $N\Phi(x, s)$ (`totalFlux`, explicitly distinguished from single-turn `flux` in both code and HUD).
  - Rate of change of flux: $\frac{d\Phi}{dt} = -\frac{xv}{\sigma^2}\Phi(x, s)$ (`dFluxDt`).
  - Induced EMF (Faraday's & Lenz's law): $\mathcal{E} = -N\frac{d\Phi}{dt} = \frac{Nxv}{\sigma^2}\Phi(x, s)$ (`emf`), with maximum magnitude at $x = \pm\sigma = \pm 0.5\text{ m}$.
- **Exact physical zero-condition policy:** Exact zeros are triggered solely by physical conditions `v === 0` (`zeroCause: 'stationary'`) and `p === 0` (`zeroCause: 'flux-peak'`). No arbitrary clamping is applied to legitimate small non-zero EMF values near range edges (e.g. $x=2, v=0.1, N=50, s=0.1$), and `lenzDir === 0` strictly when `emf === 0`.

### Implementation Summary
- **`induction-3d.js` (`window.OSCInduction3D`):** Event-driven, zero-WebGL, painter-sorted 3D SVG renderer built on `lab-3d.js` with no second animation loop:
  - **Depth-split 3D solenoid & draggable bar magnet:** Bar magnet retains existing polarity (`N` left $-x$, `S` right $+x$, axial $\vec{B}_{\text{ext}}$ along $-\hat{x}$) and passes visibly through depth-sorted back/front coil windings.
  - **Physical vs. visual scaling:** Solenoid windings span a fixed physical coil envelope (`halfLen = 0.42`, `radius = 0.72`) while visible winding count scales legibly (`5..14`) with `#turns`; magnetic field-line shells (`1..3`) and opacity respond visually to `#strength` without acting as physics sources of truth.
  - **Closed-circuit Lenz overlay (`#showLenz`):** Explicitly depicts the continuous closed galvanometer loop with left/right copper terminals and circular conventional galvanometer symbol (`Closed circuit (G)`), four-quadrant conventional induced-current arrows derived from $\vec{r}\times\hat{t} = +R\hat{x}$, and dashed axial $\vec{B}_{\text{ind}}$ arrow; strictly omits all current and $\vec{B}_{\text{ind}}$ SVG elements (`count === 0`) when `emf === 0`.
  - **Coordinate-derived End-on View (`#camEnd`, $+x \to -x$):** Camera positioned on the $+x$ side looking toward $-x$ (`yaw = pi/2 - 0.15`): $\vec{B}_{\text{ind}}$ along $+\hat{x}$ (toward viewer, `lenzDir = +1`, $\mathcal{E} < 0$) projects **CCW** on screen; $\vec{B}_{\text{ind}}$ along $-\hat{x}$ (away from viewer, `lenzDir = -1`, $\mathcal{E} > 0$) projects **CW** on screen.
- **In-place enhancement of `induction.html`:** Preserves all existing controls (`#turns`, `#strength`, `#speed`, `#pos`, `#emfScale`, `#slower`, `#faster`, `#run`, `#freeze`, `#restart`, `#reset`, `#clearGraph`), `#graph` manual scaling (`#emfClip`, `data-out-of-range`, zero Y-autoscaling), top-level globals, single playback loop, synchronised `#magnet` transform, and 2D fallback (`#view2d`), with 3D-only controls cleanly hidden in 2D mode and apparatus stacked above controls on `<= 800 px`.

### Three-Dimension Audit Ledger
- **Scientific correctness:**
  - Verified by `tests/stage11-models.mjs` (37,025 assertions total): independent analytical and central-difference derivative checks across all $(N, s, p, v)$ grid points, exact parity with `inducedVoltage`, exact non-clamping of small edge EMFs, four-quadrant `lenzDir`, peak at $x = \pm 0.5\text{ m}$, and coordinate-derived $\vec{r}\times\hat{t} = +R\hat{x}$ and End-on CCW/CW circulation proofs across 36 angles.
  - All existing suites (`tests/science-models.mjs`, `tests/science-browser.mjs`, `tests/browser-checks.mjs`, `tests/stage4e-audit.mjs`, `tests/stage10a-models.mjs`, `tests/stage10a-scaling.mjs`, `tests/performance-browser.mjs`, `tests/science-explanations.mjs`) preserved unchanged.
- **Pedagogical effectiveness:**
  - Depth-split 3D coil, closed-circuit galvanometer loop, End-on View, and explicit $\Phi$ (1 turn) vs. $N\Phi$ HUD directly connect changing flux to induced EMF, current circulation, and Lenz's law while retaining the full 2D fallback (`#view2d`).
- **Technical reliability:**
  - Verified by `tests/stage11-visual.mjs` (261 assertions across `1440 / 768 / 390 px`, including direct 3D magnet pointer drag/release, direct `#viz3d` `ArrowRight`/`ArrowLeft` magnet movement without camera orbit, and closed-circuit galvanometer terminal/bridge checks): zero-EMF DOM absence (`count === 0`) at both stationary and flux-peak states, back/front coil depth ordering at $x = 0$, SVG-coordinate reversal under $x \to -x$ and $v \to -v$, End-on CCW/CW screen cross-product checks, fixed physical coil envelope across `N = 50..500`, `3D <-> 2D` and `#showLenz` state invariance, falsifiable `Tab` focus exit, zero idle 3D redraws while paused/stationary, and zero horizontal overflow across all 3 viewports.
  - Visual inspection: All 9 Stage 11.4 Chromium screenshots (`stage11-screenshots-chromium`, artifact `17341303603`, implementation head `b89a7b1bd6742fb4d9092a72e5c8669bb4a54fb9`) inspected across `1440 px` (stationary, approaching peak, flux peak, exiting peak, End-on View, 2D fallback), `768 px`, and `390 px` (default and active Lenz), confirming unobstructed HUD clearance, clean 2D fallback control hiding, and mobile stage ordering.
  - Implementation baseline CI: `Run #50548799862` (attempt 1, head `04d70a37b92180066a3620e8039fbebd0bc21f00`) passed 3/3 engines (`chromium`, `firefox`, `webkit`); polished layout head `2b92383b57d2a4505149fe69690fc56f2c87cd1b` (`Run #50564592457`) passed `tests/stage11-models.mjs` and `tests/stage11-visual.mjs` across all 3 engines (with one recurrence of the tracked intermittent WebKit `NetworkError` in `tests/science-browser.mjs`). Final-head 3-engine verification recorded on PR #61.
## 8. Stage 11.5 Audit: `electric-field.html` (Electric Field & Potential)

### Explicit Mathematical Model (`lab-models.js`)
- Preserved `window.OSCModels.electricValue(x, c, field, K)` untouched and added `window.OSCModels.electricField3D(pos, charges, K = 8.9875517923e9)` as the single 3D physical source of truth:
  - Scalar potential: $V(\vec{r}) = \sum_i \frac{k q_i}{|\vec{r} - \vec{r}_i|}$
  - Electric field: $\vec{E}(\vec{r}) = \sum_i k q_i \frac{\vec{r} - \vec{r}_i}{|\vec{r} - \vec{r}_i|^3} = -\nabla V(\vec{r})$
- **Exact coincident-charge aggregation & singularity policy:**
  - Charges at exactly coincident coordinates (exact IEEE-754 coordinate equality, with no position rounding inside the physical model) are summed and zero-net-charge entries are removed before singularity testing.
  - Empty effective source lists (including cancelled opposite charges at the probe position) return `{ V: 0, E: [0, 0, 0], Emag: 0, singular: false, zeroSource: true }`, not `NaN`.
  - Nonzero effective charges within $|\vec{r} - \vec{r}_i| < 10^{-10}\text{ m}$ return `{ V: NaN, E: [NaN, NaN, NaN], Emag: NaN, singular: true, zeroSource: false }`.
  - Model values are never clipped, normalised, or artificially clamped.

### Implementation Summary
- **`electric-field-3d.js` (`window.OSCElectricField3D`):** Event-driven (`0` `requestAnimationFrame` calls), zero-WebGL, painter-sorted 3D SVG renderer consuming `OSCModels.electricField3D` directly:
  - **Unambiguous dual-layer spatial representation:** Physical electric-field vectors $\vec{E}(x, 0, z)$ lie strictly on the horizontal $xz$ base plane (`y = -1.75`), pointing away from positive charges and toward negative charges. Directly above that base plane, the 3D potential surface displays $V(x, z)$ as height relative to the $V = 0$ plane (`y = 0`) using the exact same physical range $\pm V_{\text{lim}}$ as the 1D potential graph.
  - **Finite visual exclusion & no flat plateaus:** Vertices within visual exclusion radius `R_EXCL_SURF = 0.28 m` of a nonzero charge or outside $\pm V_{\text{lim}}$ are omitted from the mesh (never flattened into a plateau), marked with true combined-potential dashed clipping contours (`|V(x, z)| = V_lim`, solved via radial bisection on `OSCModels.electricField3D`) and an explicit HUD indicator. The highlighted $z = 0$ axial slice uses exact boundary bisection matching the 1D potential graph.
  - **Dedicated exact Top View camera basis:** `buildCamera` preserves `lab-3d.js`'s `[-1.25, 1.25]` pitch clamp untouched and constructs a continuous local right-handed orthonormal spherical camera basis across the intermediate band `(1.25, pi/2]`, enabling exact `pitch = pi/2` horizontal-only orbit from Top View and continuous zero-jump vertical transitions from `pi/2` down through `1.25`.
  - **Strict DOM namespace isolation:** Uses `data-ef3d-*` exclusively (never `data-probe` or `data-drag`), preserving the exact `[data-probe]` count (`=== 2`) on `#fieldGraphs`.
- **In-place enhancement of `electric-field.html`:** Preserves all existing controls (`#q1`, `#q2`, `#a`, `#b`, `#separation`, `#scale`, `#manualRange`, `#vmax`, `#emax`, `#reference`, `#showComponents`, `#p`, `#result`, `#calculation*`, `#fieldGraphs`) and adds `3D + 1D graphs` / `2D graphs only` fallback (`#view3d`, `#view2d`, hiding `#viz3d` via both `hidden` attribute and `display: none`), camera presets (`#camIso`, `#camTop`, `#camSide`, `#camReset`), overlay toggles (`#showSurface3d`, `#showField3d`), direct 3D charge dragging along the axis, scoped keyboard probe/orbit controls on `#viz3d`, and restrained `aria-live="polite"` announcements (`#ef3dStatus`, announcing discrete changes and drag completion rather than intermediate `pointermove` steps).

### Three-Dimension Audit Ledger
- **Scientific correctness:**
  - Verified by `tests/stage11-models.mjs` (38,401 assertions total): axial parity between `electricField3D` and `electricValue` within floating-point tolerance (`1e-12 * max(1, |val|)`), 3D central-difference $-\nabla V = \vec{E}$ with $O(h^2)$ step-size sensitivity across $h \in \{10^{-4}, 10^{-5}, 10^{-6}\}\text{ m}$, 2-charge and 3+-charge coincident aggregation (zero and nonzero net), zero-valued charge at probe, unrounded coordinate distinction, input permutation invariance, independent `Emag` agreement, $1/r$ and $1/r^2$ scaling, equal-and-opposite midpoint ($V = 0, E_x > 0$) vs. equal-positive midpoint ($V > 0, E_x = 0$), and exact Top View camera orthonormality while keeping `lab-3d.js` pitch clamp at `1.25`.
  - All existing suites (`tests/science-models.mjs`, `tests/science-browser.mjs`, `tests/stage4e-audit.mjs`, `tests/stage10c-models.mjs`, `tests/stage10c-visual.mjs`, `tests/science-explanations.mjs`, `tests/browser-checks.mjs`) preserved unchanged.
- **Pedagogical effectiveness:**
  - Separates the horizontal base-plane physical $\vec{E}$ field from the elevated scalar $V(x, z)$ landscape above it while locking the 3D axial slice to the exact same $\pm V_{\text{lim}}$ range as the 1D graph below, clarifying why $V = 0$ can coexist with $E_x \neq 0$ (dipole midpoint) and why $E_x = 0$ can coexist with $V > 0$ (like-charge midpoint).
  - Retains the full original `2D graphs only` fallback one click away (`#view2d`).
- **Technical reliability:**
  - Verified by `tests/stage11-visual.mjs` (334 assertions across `1440 / 768 / 390 px`): finite SVG coordinates with zero `NaN`/`Infinity`, four-quadrant $\vec{E}$ arrow direction checks (away from `+Q`, toward `-Q`), strict DOM omission (`count === 0`) of probe $\vec{E}$ arrow at zero-field midpoint and singularity, coincident cancellation, exact `pi/2` Top View and `0` Side View presets, orbit invariance, direct 3D charge dragging preserving the other charge and restraining `#ef3dStatus` until release, `3D <-> 2D` fallback computed `display: none` and `[data-probe]` count `=== 2`, keyboard probe stepping and falsifiable `Tab` focus exit, strictly `0` `requestAnimationFrame` calls, and zero horizontal overflow across all 3 viewports.
  - Visual inspection of all 7 Stage 11.5 Chromium screenshots (`stage11-screenshots-chromium`, artifacts `17346142946` and `17347761455` at `1440 px` default, like-charge midpoint, Top view, Side view, 2D fallback, `768 px`, and `390 px`, implementation head `e075f27bfa89406d3c91e5e9852d651ec91ff605`) confirmed clean base-plane separation, legible clipping rings, unobstructed Top/Side views, hidden `#viz3d` in 2D fallback, and clean mobile stacking.

## 9. Stage 11.6 Audit: `transformers.html` (Ideal Laminated-Core Transformer)

### Implementation Summary
- **Single rendering owner (`transformers.js`) & strict boundary preservation:** `transformers.js` remains the sole owner of all input controls (`#np`, `#ns`, `#supply-mode`, `#vp`, `#reset-tr`), model evaluation (`window.OSCStage7CModels.transformer(mode, np, ns, vp, 50, null)`), and `#transformer-scene` orchestration (`data-vs-rms` and `data-turns-ratio`). `transformers-3d.js` (`window.OSCTransformers3D`) exposes the 3D SVG renderer; the preserved `renderScene()` 2D fallback retains the verbatim `drawCoils(...)` calls required by `tests/stage8a-models.mjs`. Zero load resistance UI, zero frequency control UI, and zero `#transformer-wave` / waveform UI were added.
- **3D laminated soft-iron core & depth-split windings (`transformers-3d.js`):** Zero-WebGL, strictly event-driven (`0` idle rAF) painter-sorted SVG assembly built on `lab-3d.js` featuring 6 stacked insulated soft-iron laminations forming a continuous closed magnetic path (with thin electrical insulation seams between adjacent sheets), electrically isolated primary (teal `#147d78`) and secondary (amber `#c97118`) schematic windings split into depth-sorted back and front half-turns around their respective core limbs, and bounded `visualTurns(turns)` (`3..12`) labelled as schematic alongside exact numerical ratios.
- **Physical clarity & flux states (`#showFlux3d`):**
  - AC (`vp > 0`): bidirectional alternating core flux arrows labelled *"Alternating core flux: its changing magnetic flux induces a secondary voltage."*
  - Steady-state DC (`vp > 0`): steady single-direction dashed flux loop labelled *"Steady-state DC (after the switching transient): constant core flux induces 0.00 V."* with explicit disclosure that the ideal steady-state model does not model the switching transient, primary DC current, winding resistance or core saturation.
  - Zero input (`vp === 0` in AC or DC): strict DOM omission of flux arrows (`count === 0`).
  - Explicit open-circuit RMS HUD (`Input: Vp,rms`, `Output: Vs,rms (open-circuit)`, `Secondary: open circuit; no load current (Is = 0 A)`, `AC model frequency: fixed at 50 Hz`).
- **Camera, touch & mobile safeguards:** Presets (`#camIso` 3/4 view, `#camFront` Front view, `#camTop` exact $\pi/2$ Top view, `#camReset`) using a continuous local right-handed orthonormal spherical basis across `(1.25, pi/2]` (leaving `lab-3d.js` untouched), scoped `touch-action: none` on active 3D `#transformer-scene` with pointer capture and `pointercancel` cleanup, keyboard orbit (`Arrow` keys + `Home`) without trapping `Tab`, and stacked responsive HTML HUD cards (`.tr3d-mobile-hud`) below the SVG on narrow mobile screens (`<= 640 px`).

### Three-Dimension Audit Ledger
- **Scientific correctness:**
  - Verified by `tests/stage11-models.mjs` (**40,585 assertions**) loading actual `stage7c-models.js` `transformer()` across AC step-up, step-down, isolation, `Vp = 0`, DC nonzero input, DC zero input, full turns/voltage parametric sweep, `visualTurns()` monotonicity and bounds across `10..1000`, and continuous orthonormal right-handed camera basis verification across `[-1.25, pi/2]` including `pitch = 1.25` boundary continuity.
  - Preserves `tests/stage7c-models.mjs`, `tests/stage7c-browser.mjs`, and `tests/stage8a-models.mjs` contracts unmodified.
- **Pedagogical effectiveness:**
  - Shows why thin insulated laminations reduce eddy currents without breaking the closed magnetic path, why primary and secondary windings are electrically isolated, and why alternating flux induces an open-circuit RMS voltage while steady-state DC (after the switching transient) induces `0.00 V`.
  - Retains the original 2D schematic fallback one click away (`#view2d`).
- **Technical reliability:**
  - Verified by `tests/stage11-visual.mjs` (**457 assertions** across `1440 px`, `768 px`, and `390 px`, including AC/DC desktop & mobile HUD frequency assertions and dynamic `#vp-label` checks): single-owner rendering (no 2D overwrite in 3D mode), `data-vs-rms` and `data-turns-ratio` parity in 3D/2D, zero HUD-to-core/winding collision and HUD text containment across all 4 camera presets, horizontal-only `pi/2` Top View orbit, smooth small-displacement vertical drag across `pitch = 1.25`, winding back/front depth ordering, strict `0` flux arrows at `Vp = 0`, `Tab` focus exit, zero live-status spam during camera drag, touch drag + `pointercancel` at `768 px` and `390 px`, readable stacked mobile HUD, and strictly `0` `requestAnimationFrame` calls.
  - Visual inspection of Chromium screenshots (`stage11-screenshots-chromium`, artifact `17356145794` from Run `#50600758332` on commit `a98d2bf`) across default 3D, Front, Top, steady-state DC, zero-input, 2D fallback (`1440 px`), `768 px`, and `390 px` (AC + DC) confirmed crisp SVG typography, zero text clipping, clean 6-lamination rendering, and unobstructed mobile layout.
