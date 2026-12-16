# Stage 7B.1 — Intuitive Laboratory Redesign

Status: authorised scope; implementation and certification not yet started.
Branch: `stage-7b1/intuitive-laboratory-redesign`
Base: `881044b4c47a08e78303f6808596d39992b0e699` (latest certified main at batch creation).
Date opened: 2026-12-14 NZDT.
Predecessor: Stage 7B, formally closed and production-verified on 2026-12-13.
Release dependency: Stage 7C must not start until 7B.1 is fully implemented, independently certified, integrated into main, and production-verified.

## Purpose and design constraint

Rework the three Stage 7B laboratories so their central interactions develop physical intuition. The current implementations are scientifically specified and certified as software, but the user has identified that their visual language and learning progression do not adequately communicate the underlying ideas. This batch prioritises cause-and-effect, meaningful visual feedback and coherent experiments over disconnected controls, tabs and numerical readouts.

Preserve existing site safeguards, anonymity, accessibility, responsive behaviour, canonical URLs and catalogue inventory. This is a revision of the three existing laboratories, not three new catalogue entries. Do not claim classroom efficacy from software checks.

## 7B.1-A — Density and Upthrust

### User-approved design observations

1. Increase the immersed object's width so its dimensions and submerged portion are immediately visible.
2. Make immersion depth explicit with a clear label and a visual indicator from the fluid surface to the bottom of the object.
3. Reduce the prominence and number of low-value numerical readouts. Prioritise an immediately interpretable visual experiment; retain only measurements that help explain the physical relationships.
4. Correct the force-vector presentation:
   - Object weight is (W=mg) and must remain unchanged when fluid density changes, provided object mass and gravitational field are unchanged.
   - Upthrust is (F_B=\rho_f g V_{displaced}); for fixed displaced volume it increases with fluid density.
   - Never shrink the weight arrow to make room for a larger upthrust arrow.
   - Provide adequate visual space for force vectors, anchored to the object and labelled unambiguously. Use a consistent force scale when vector lengths are intended to be compared; do not silently change scales between states.
   - Show the resulting net force and the physical consequence without altering the underlying weight.
5. Make fluid-density and immersion-depth changes perceptible through the object's submerged geometry, displaced-fluid representation and force response.

### Scientific and interaction acceptance

- Changing fluid density alone leaves object mass, weight and weight-arrow magnitude invariant.
- At fixed displaced volume, buoyant force is directly proportional to fluid density.
- At fixed fluid density, buoyant force follows displaced volume and is zero at zero immersion.
- Immersion-depth label and indicator agree with the actual geometry at all supported values.
- No clipping, overlap or misleading vector rescaling at extreme supported values, including buoyancy greater than weight.
- The revised scene remains understandable without relying on a bank of numerical readouts.
- Independently test boundary cases, floating/neutral/sinking states, held-immersion behaviour, reset, keyboard/touch operation and responsive layouts.

## 7B.1-B — Uncertainties and Errors

### User-approved redesign direction

Replace the current disconnected instrument-reading, repeated-measurement, propagation and graph-uncertainty tab structure with one coherent pendulum investigation. The user explicitly supports retaining uncertainty propagation, provided it is integrated into the experiment and does not overload the interface.

### Experimental sequence

1. Show an adjustable pendulum and make the measured quantities and experimental task clear.
2. Provide a prominent toggle: time **1 oscillation** or **10 oscillations**.
3. Let the learner operate a stopwatch to start/stop the measurement. Record each trial automatically in a visible results table.
4. When timing ten oscillations, calculate the period automatically as (T=t_{10}/10). When timing one, use (T=t_1). The selected mode must consistently control all downstream calculations.
5. Allow repeated trials. Calculate and explain the mean and the half-range absolute uncertainty from the learner's own readings.
6. Calculate gravitational acceleration using (g=4\pi^2L/T^2), displaying the working and units.
7. Propagate uncertainty in the measured length and period to the calculated value of (g).
8. Where the graphical treatment can be made coherent without fragmenting the experiment, plot (T^2) against (L), display error bars and a best-fit line, and demonstrate acceptable extreme gradients. Make the connection between measurement spread and graph uncertainty explicit.

### Stopwatch comparison

Include three instruments with a clear experimental rationale:
- Analog stopwatch and digital stopwatch with the same least count, to challenge the assumption that a digital display is inherently more precise or accurate.
- A second digital stopwatch with a coarser least count, to demonstrate the effect of resolution.

Explain least count/resolution, precision and accuracy at the point of use. A finer least count permits finer readings but does not guarantee accuracy; accuracy also depends on calibration and systematic effects. Do not imply that analogue and digital display mechanisms alone determine accuracy.

### Scientific conventions and safeguards

- For each trial, the selected oscillation count determines period: (T=t_n/n).
- For repeated observations, show the arithmetic mean and the selected half-range estimate ((t_{max}-t_{min})/2); explain that this is the convention used in this investigation, not a universal definition of uncertainty.
- Timing multiple oscillations can reduce the relative contribution of start/stop reaction-time error. Model measurement variation transparently; do not artificially force the ten-oscillation result closer to (9.81\,m\,s^{-2}). Explain that it will often improve the estimate but individual outcomes are not guaranteed.
- Use (g=4\pi^2L/T^2), with (L) in metres and (T) in seconds.
- For small independent standard uncertainties, show the appropriate propagation relation (u_g/g \approx \sqrt{(u_L/L)^2+(2u_T/T)^2}). If using half-range absolute bounds instead, label the convention and distinguish worst-case linear propagation (\Delta g/g \approx \Delta L/L+2\Delta T/T) from RSS standard-uncertainty propagation. Do not mix the two silently.
- If plotting (T^2) against (L), state the linear model (T^2=(4\pi^2/g)L); derive (g) from the gradient and define how acceptable gradients are determined from the displayed uncertainty intervals.
- Choose a defensible, understandable timing/reaction model and disclose its assumptions. Avoid fabricated random scatter or guaranteed convergence to the accepted value.
- Keep the interface staged: measurement first, then analysis, calculation and propagation. Do not expose unexplained specialist tabs or overload the initial view.

### Acceptance tests

- Toggle state correctly changes the target oscillation count and all subsequent calculations.
- Ten-oscillation readings are divided by ten exactly once; one-oscillation readings are not divided.
- Repeated measurements are recorded once each and remain traceable in the table.
- Mean, half-range, period, calculated (g), propagated uncertainty and units reconcile independently.
- Stopwatch least counts are explicit and applied consistently; analogue and digital instruments with equal least count do not receive arbitrary accuracy advantages.
- The coarser digital instrument demonstrates quantisation/resolution limits without asserting that it must be less accurate in every trial.
- Timing model, repeatability, reset and seeded reproducibility (if randomness is used) are tested.
- Graph best fit, error bars and feasible extreme gradients agree with independent reference calculations; infeasible cases are reported honestly.
- Accessibility, keyboard/touch controls, responsive layout, pause/reset and reduced-motion behaviour are verified.

## 7B.1-C — Electric Motors and Generators

### User-approved design observations

1. The motor and generator interactions must visibly distinguish their energy conversions:
   - DC motor: the user supplies current; magnetic forces produce torque and the coil rotates as a consequence.
   - Generator: the user supplies mechanical rotation; changing flux linkage induces EMF and current in the external circuit when a load is connected.
2. Show the rotating coil together with its rings and stationary brushes, not as detached or unexplained symbols.
3. Make clear how rings and brushes maintain electrical contact with a rotating coil without wires winding around the shaft.
4. For a motor, visibly demonstrate the split-ring commutator reversing the coil current every half-turn so the torque continues in the same rotational direction.
5. For an AC generator, show continuous slip rings and the alternating polarity of induced EMF.
6. For a DC generator, show how a split-ring commutator rectifies the coil's alternating induced EMF into a unidirectional, pulsating terminal output.
7. Reconsider the flux-linkage diagram in the motor view. The motor's primary explanation should be magnetic force on current-carrying conductors and resulting torque. Flux linkage and Faraday's law should be central to generator explanations, not an unexplained or distracting motor diagram.

### Scientific and interaction acceptance

- Motor input is electrical; mechanical rotation is the response. Generator input is mechanical; electrical output is the response. Animations and labels must make the causal direction unmistakable.
- Brushes remain stationary and maintain contact with the rotating rings; no twisting external wires.
- Split-ring motor contacts switch the coil-current direction every half-turn; torque direction remains consistent under the chosen sign convention, except at physically meaningful zero-torque positions.
- AC generator slip rings preserve coil-terminal connections and produce alternating terminal polarity.
- DC generator split-ring commutation produces unidirectional, pulsating output under the declared terminal convention.
- Coil angle, magnetic field, current/force arrows, ring contacts and plotted outputs remain synchronised.
- Avoid implying that an ideal motor always self-starts from a dead-point orientation; accurately represent zero-torque positions and the existing model's assumptions.
- Provide clear visual explanations of the components in context; ensure labels do not overlap the coil or winding.
- Verify zero field/current/speed, reversal, half-turn transitions, pause/manual inspection, reset and cross-browser responsive layouts.

## Shared batch gates

1. Work from the latest certified main and preserve the existing three canonical URLs. This batch must not add new laboratory pages.
2. Inspect current source, scientific models, tests and actual workflow inventory before implementation; do not assume previous design specifications fully describe current code.
3. Turn each user observation into an explicit requirement and permanent regression assertion where practicable.
4. Implement in bounded sub-batches if needed, with persistent checkpoints and the existing homepage/sitemap/inventory unchanged except for necessary metadata or explanatory updates. Any catalogue or metadata change must be reconciled across all inventories.
5. Run the repository's actual regression workflow across Chromium, Firefox and WebKit, including existing scientific, accessibility, SEO, anonymity and browser suites. Add independent numerical/reference assertions for changed models.
6. Generate and inspect actual screenshots at relevant desktop, tablet and mobile sizes. Reconcile manifests and archives; do not infer visual success from CI alone.
7. Run relevant paired performance and stability benchmarks. Report actual artifacts and limitations; do not claim improvement without measurements.
8. Reconcile all checks against the exact candidate commit. No stale-run evidence.
9. Integrate only after the candidate is certified and integration is authorised under the established project process. Then run post-integration checks and production verification, including live HTTP and browser checks for the three pages and site inventories.
10. Update this ledger and `.github/ROADMAP.md` with evidence, commit/PR identifiers and any qualifications. Stage 7B.1 is closed only after all gates pass and production verification succeeds.
11. Stage 7C remains blocked until 7B.1 closure. No 7C implementation may begin in parallel.

## Initial status

- Scope recorded from the user's initial observations and subsequent clarifications.
- Implementation: not started.
- Scientific certification: not started.
- Cross-browser regression: not started.
- Screenshot inspection: not started.
- Performance/stability reconciliation: not started.
- Integration and production verification: not started.
- Stage 7C: paused pending formal 7B.1 closure.


## 2026-12-14 — Source inspection and 7B.1-A initial implementation checkpoint

Inspected the three current HTML pages, their JavaScript/model helpers, shared Stage 7B CSS, existing Stage 7B numerical and browser tests, and the actual `.github/workflows/lab-checks.yml` workflow.

Findings:
- Density and Upthrust rendered the block at a narrow width; immersion depth was only implicit in the slider/plot. Force-vector scale was recalculated from the maximum of weight, upthrust and other forces, so increasing upthrust could shorten the weight arrow. This directly contradicted the intended visual invariant.
- Uncertainties and Errors is hard-coded as four disconnected tabs. The current repeat-measurement model is a seeded length experiment; propagation is a generic arithmetic calculator; graph uncertainty is a separate manually edited point exercise.
- Motors and Generators shares one imposed angular-speed control across all three modes. In motor mode, angular speed is prescribed rather than emerging from electrical input and torque. The current shared plot also displays flux linkage in the motor view.

Initial 7B.1-A code changes committed to this branch:
- Widened the block rendering and added a dimension indicator with an explicit immersion-depth label.
- Replaced the large numerical results grid with a compact force-focused readout.
- Anchored force-arrow length to the object's weight. Upthrust and holding/support arrows now grow independently; the SVG viewport expands to preserve the same scale instead of shrinking the weight vector.
- Adjusted tank-floor geometry so the visual immersion depth matches the model when a dense block rests on the bottom.
- Added numerical regression assertions that changing fluid density at fixed object geometry and immersion leaves weight invariant and changes upthrust proportionally.
- Updated browser geometry and pointer-coordinate checks and added visible immersion-label and invariant-weight checks.
- Added `stage-7b1/intuitive-laboratory-redesign` to the push trigger for the existing Chromium/Firefox/WebKit laboratory regression workflow.

Relevant commits:
- Workflow trigger: `e7117629f7a44d485cbd46c8003b3ae8e4975532`
- Initial buoyancy rendering: `46f14c2b753a8e50f874e03344dfd56e17b66b86`
- Sink geometry correction: `6e08071623d57fbf44dcafa8c580db0ee6302c0e`
- Buoyancy model assertions: recorded in the branch history after the initial rendering commit.
- Browser regression updates: `e1b8651e66817ee661a943e861e9896300dd4de2`

This was an initial implementation checkpoint. Its pending test status was superseded by the final certification record below; it is retained here only as development history.


## 2026-12-15 NZDT — 7B.1-A final certification, integration and production verification

**Certified candidate:** `71a5ca5f6879e3a351f8c116da1403a4b522984c` on `stage-7b1/intuitive-laboratory-redesign`.  
**Immutable baseline:** `881044b4c47a08e78303f6808596d39992b0e699`.  
**Integration:** [PR #20](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/20), merged using a two-parent merge commit.  
**Production merge commit:** `099c30f00db7d2bdabd4726677b3520e657419c6`.

### Implementation and visual certification

- Enlarged the immersed block and tank, made immersion depth explicit, and replaced the dense numerical panel with a concise force/condition readout.
- Anchored the common force-vector scale to the object's weight. Fluid-density changes leave object weight and its arrow length invariant; at fixed displaced volume, upthrust and its arrow increase in direct proportion to fluid density.
- Corrected floor-supported geometry and the immersion-depth indicator.
- Stacked the force diagram below the tank on narrow screens, enlarged small-screen labels, and corrected label positioning and transformed SVG text-bound checks.
- Dragging vertically in the tank sets a held immersion depth; the slider remains its keyboard-accessible equivalent.
- Actual screenshots were generated for floating, bottom-supported, held-immersion and increased-fluid-density states at 390 px, 768 px and 1440 px. The mobile, tablet and desktop screenshots were manually inspected; identified overlaps, undersized labels, floor gap and depth-label issues were corrected.

### Regression certification

- [Push regression run](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49446295006): success.
- [Pull-request regression run](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49446577548): success.
- Chromium, Firefox and WebKit each completed all 43 workflow steps successfully. Scientific references, boundary cases, deterministic checks, responsive/accessibility checks, catalogue and Stage 4 audit checks all passed.
- The scientific-browser test was updated to assert the redesigned condition/force readout rather than the removed submerged-fraction text.

### Paired performance comparison

[Performance run](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49446294944): success. Artifact: `performance-comparison`.

- Compared baseline and candidate across all 46 laboratories at desktop and mobile viewports.
- Retained 552 cold-load samples, 552 warm-cache samples, 300 repeated outlier samples, 216 animation samples, 288 extended-animation samples and 60 pendulum-repeat samples.
- Median per-laboratory changes across the catalogue were small: approximately 0–1.2% for the principal load, readiness, script, task and heap metrics.
- Density and Upthrust: first-contentful-paint was unchanged. Mobile load/readiness and interaction timings were effectively unchanged or slightly improved. Desktop's two-frame-ready measurement increased by about 12 ms (81.7 ms versus 69.6 ms); desktop JS heap decreased by 2.36%. Transfer increased by about 1.9 kB. Measured layout shift remained low in absolute terms (0.019 desktop, 0.027 mobile; both below 0.1). No benchmark assertions or runtime-error checks failed.

### Paired stability comparison

[Stability run](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49446294939): success; all 9 of 9 matrix jobs passed across Chromium, Firefox and WebKit, including the targeted long-running laboratory cases.

- The full 46-laboratory set was exercised at desktop and mobile sizes, with five rounds of 20 control-change cycles per session and the retained follow-up interaction cases.
- Across all three engines, the candidate introduced no additional DOM/SVG node growth relative to baseline.
- Density and Upthrust retained constant node counts through all five rounds at both viewports: 190 DOM nodes and 34 SVG nodes in the candidate. The added SVG elements represent the clearer force/immersion diagram, not accumulating nodes.

### Production verification

- GitHub Pages build and deployment: [run #49449201856](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49449201856), success.
- [Production verification run #49449203722](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49449203722): success on the first attempt against merge commit `099c30f00db7d2bdabd4726677b3520e657419c6`.
- 68 of 68 HTTP resources returned 200 and matched the merged revision's expected hashes.
- 47 of 47 browser pages passed production checks; zero errors.

**7B.1-A status: complete, integrated and production-verified.** This closes only the Density and Upthrust sub-batch. The Uncertainties and Errors redesign (7B.1-B) and Motors and Generators redesign (7B.1-C) remain outstanding. Stage 7C remains blocked until the entire Stage 7B.1 programme is completed, certified, integrated and production-verified.


## 2026-12-15 NZDT — 7B.1-B opened and source inspection checkpoint

**Working branch:** `stage-7b1/uncertainties-pendulum-investigation`  
**Starting point:** current `main`, after the 7B.1-A documentation and production-verification commit.  
**Scope:** the existing `uncertainties.html` and `uncertainties.js` page only; preserve its canonical URL and the existing 46-laboratory catalogue.

The current implementation has four independent tabs: instrument reading, seeded repeated measurements, a generic arithmetic uncertainty calculator, and a manually edited graph exercise. The repeated-measurement model uses a fixed reference length and synthetic scatter; it is not a pendulum timing experiment. Existing shared model functions provide quantisation, seeded measurements, summary statistics, generic propagation and feasible graph gradients. The current tests exercise these existing behaviours and must be deliberately replaced or extended without weakening unrelated Stage 7B assertions.

The approved redesign requirements remain those recorded above: one staged pendulum investigation; a prominent 1-or-10-oscillation timing choice; stopwatch start/stop and traceable trial records; period derived exactly once from the selected count; mean and half-range uncertainty; calculation of (g=4\pi^2L/T^2); clearly distinguished RSS standard-uncertainty and worst-case bound propagation; and a coherent (T^2)-against-(L) graph only if its error bars and acceptable gradients can be explained and independently verified. Stopwatch comparison must distinguish least count from display type and avoid claims that finer resolution guarantees accuracy. Ten-cycle timing may reduce relative reaction-time influence but must not be engineered to force a result toward (9.81\,m\,s^{-2}).

**Checkpoint status:** branch created; initial source and existing test/workflow inspection underway. No laboratory code has been changed yet. No regression, screenshot, benchmark, integration or production-verification claim is made for 7B.1-B. 7B.1-C and Stage 7C remain blocked.


### 7B.1-B implementation checkpoint — scientific model foundation

Implemented and committed the first bounded sub-batch on `stage-7b1/uncertainties-pendulum-investigation`:

- Added validated simple-pendulum period and inverse gravity calculations using SI units.
- Added repeated-trial summarisation that converts total elapsed times to per-oscillation periods exactly once for either 1 or 10 oscillations, then calculates the mean and half-range.
- Added separate RSS standard-uncertainty and linear worst-case propagation outputs for (g=4\pi^2L/T^2).
- Added permanent numerical reference assertions for both timing modes, the period/gravity relationship, half-range, uncertainty components and invalid inputs.
- Added this working branch to the existing Chromium/Firefox/WebKit laboratory regression workflow.

Commits: model `d6b1a03462263f97c19cfb7ee66c57f410db33e0`; model tests `9f7c70b3eef58b16b1b7ad64f848d02cc0924488`; workflow trigger `40df2dc482d415ecf2cc91ae5c0d935aed9fc3ad`.

This is the model foundation only. The new pendulum interface, live stopwatch interaction, instrument comparison, graph integration, browser assertions, visual inspection and certification remain outstanding. The existing page has not yet been replaced. No CI pass is claimed at this checkpoint.

### 7B.1-B checkpoint verification & pendulum investigation implementation (2026-12-15 NZDT)

- **Verified starting HEAD:** `af492e0c4abacd6def91ddb6d8212f773bf7522f` on `stage-7b1/uncertainties-pendulum-investigation` (7 commits ahead of certified `main` `440d0938fb963c835b1cfe12fd93e636026025fe`, 0 behind).
- **Workflow run `49499209464` diagnosis:** Failed across Chromium, Firefox and WebKit at `node tests/stage7b-models.mjs` line 122 (`assert.throws(..., RangeError)` failed due to Node `vm.runInNewContext` cross-realm `RangeError` prototype mismatch).
- **Model & test fixes (`stage7b-models.js`, `tests/stage7b-models.mjs`):** Fixed cross-realm `RangeError` matching (`{ name: 'RangeError' }`); preserved all existing reference functions and added `pendulumTrialPeriod`, `pendulumStopwatchReading` (explicit quantisation + calibration offset), relative uncertainty terms on `pendulumUncertainty`, and `pendulumGraphFit` (OLS $T^2$ vs $L$ with geometric extreme-line bounds and honest insufficient/incompatible handling). Local `node tests/stage7b-models.mjs` passed (111 numerical comparisons + edge/invalid-input assertions).
- **Integrated pendulum investigation (`uncertainties.html`, `uncertainties.js`, `stage7b.css`):** Replaced the four disconnected tabs with one coherent investigation:
  - Interactive simple-pendulum apparatus showing fixed pivot, string, bob centre-of-mass crosshair, pivot-to-COM length $L$, equilibrium marker, small release angle ($4^\circ$–$15^\circ$, explicit small-angle note), and one-oscillation cycle indicator, with reduced-motion-aware toggleable animation.
  - Live `performance.now()` stopwatch state machine (`Idle` / `Running` / `Stopped — ready to record`) with Start, Stop, Reset, Record trial, prominent `1 oscillation` vs `10 oscillations` selector (converting $t_{10}/10$ once per trial), and three stopwatch models (analogue 0.1 s, digital fine 0.1 s, digital coarse 0.5 s) plus adjustable calibration offset.
  - Repeated-readings table with per-row delete, clear all, clearly tagged simulated demonstration option, mean period, min/max, half-range (requiring $\ge 2$ trials), and distinct sample SD / standard error.
  - Explicit $g = 4\pi^2 L / ar{T}^2$ substitution alongside $9.81\,\mathrm{m\,s^{-2}}$ comparison and separate, clearly labelled **Worst-case bounds** vs **Independent standard uncertainties (RSS)** propagation cards.
  - Coherent $T^2$ against $L$ graph with vertical $\pm 2T\Delta T$ error bars, OLS gradient and derived $g$, and geometric extreme lines only when a common line fits every interval.
- **Browser & scientific test updates (`tests/stage7b-browser.mjs`, `tests/science-browser.mjs`):** Updated only the `uncertainties` test blocks; all `density-upthrust` and `motors-generators` assertions remain intact.

**Status:** Implemented and locally model-tested. Cross-browser CI run, screenshot inspection, performance/stability evidence, and final certification remain pending. 7B.1-C and Stage 7C remain blocked.

### 7B.1-B cross-browser regression & visual inspection checkpoint (2026-12-15 NZDT)

- **Polish & layout fixes commit:** `5cd73ff2f19d454a2c082ff33e34e61b6f2884e6` (resolved Firefox `L = 1.00 m / to bob centre` SVG label overlap, split paired `<math display="block">` equations for 390 px mobile fit, added vertical clearance above the top Y-axis tick on `#pendulum-graph`, and moved the graph points table to full width).
- **Cross-browser regression run [`49516438372`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49516438372):** **success** across all three engines (**Chromium**, **Firefox**, **WebKit**), including Stage 7B model/browser tests, `science-browser.mjs`, Stage 4A–4H audits, accessibility/responsive checks, and science explanation presentation checks.
- **Visual screenshot inspection:** Manually inspected rendered Chromium screenshots at 1440 px, 768 px, and 390 px (`pendulum-initial`, `pendulum-analogue`, `pendulum-trials-propagation`, `pendulum-feasible-graph`, `pendulum-infeasible-graph`); confirmed clean pivot-to-COM dimension spacing, legible analogue/digital stopwatches, clear worst-case vs RSS separation, unclipped graph axes/tables, and zero horizontal overflow.
- **Performance & stability workflows:** Added `stage-7b1/uncertainties-pendulum-investigation` to `.github/workflows/performance-comparison.yml` and `.github/workflows/performance-stability.yml` against immutable certified `main` baseline `440d0938fb963c835b1cfe12fd93e636026025fe`.

**Status:** Cross-browser regression passed and visually inspected. Paired performance and stability runs triggered; review and PR preparation remain pending. 7B.1-C and Stage 7C remain blocked.
### Checkpoint 5 — Paired Performance & Stability Verification (`6da5de5aa1b1`)
- **Status:** Tested & Visually Inspected; Paired Performance & Stability Workflows Passed (Awaiting User Review / Merge Authorisation; **NOT** yet Certified, Integrated, or Production-verified).
- **Baseline:** `440d0938fb963c835b1cfe12fd93e636026025fe` (certified `main`)
- **Candidate:** `6da5de5aa1b1468822e90734be153ef99ef48ad5` (`stage-7b1/uncertainties-pendulum-investigation`)
- **CI Runs (all green):**
  - Laboratory regression checks (Chromium, Firefox, WebKit — 3/3 jobs): [Run 49518574249](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49518574249)
  - Stage 3 paired performance comparison (1/1 job): [Run 49518574313](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49518574313)
  - Stage 3D paired stability comparison (9/9 matrix jobs: Chromium, Firefox, WebKit + 6 retention labs): [Run 49518574262](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49518574262)
- **Measured `uncertainties.html` Performance (`performance-comparison.json`):**
  - **Desktop:** FCP 40 → 60 ms (+50.0%), load 34.6 → 44 ms (+27.2%), readyTwoFrames 79.3 → 96.7 ms (+21.9%), DCL 29.4 → 24.3 ms (-17.3%), script 4.96 → 5.40 ms (+9.0%), task 39.0 → 55.5 ms (+42.2%), transfer 50444 → 79909 B (+58.4%), JS heap 2736804 → 2764480 B (+1.0%), CLS 0.009 → 0 (-100.0%), layouts 2 → 6 (+200.0%)
  - **Mobile:** FCP 40 → 44 ms (+10.0%), load 34.1 → 44.6 ms (+30.8%), readyTwoFrames 79.3 → 83.4 ms (+5.2%), DCL 23.9 → 37.4 ms (+56.5%), script 4.31 → 5.44 ms (+26.4%), task 36.8 → 53.0 ms (+44.1%), transfer 50444 → 79909 B (+58.4%), JS heap 2766328 → 2789276 B (+0.8%), CLS 0 → 0, layouts 1 → 6 (+500.0%)
  - Warm-cache catalogue session transfer: 671695 → 701160 B (+29465 B, +4.4%; 292/308 cached).
- **Measured `uncertainties.html` Stability (`stability-{chromium,firefox,webkit}.json`):**
  - **Chromium:** desktop: nodes 0 → 67 (+67), svgNodes 0 → 67 (+67), listeners 0 → 0 (+0), heap 308216 → 181464 (-126752); initial 425 nodes (30 SVG) → round-0..round-4 steady at 492→492 nodes (97→97 SVG, 0 post-init growth), listeners steady at 62→62, heap 2.27→2.46 MB | mobile: nodes 0 → 67 (+67), svgNodes 0 → 67 (+67), listeners 0 → 0 (+0), heap 310384 → 172028 (-138356); initial 425 nodes (30 SVG) → round-0..round-4 steady at 492→492 nodes (97→97 SVG, 0 post-init growth), listeners steady at 62→62, heap 2.30→2.47 MB
  - **Firefox:** desktop: nodes 0 → 67 (+67), svgNodes 0 → 67 (+67), listeners {"baseline": null, "refactored": null, "difference": null}, heap {"baseline": null, "refactored": null, "difference": null}; initial 425 nodes (30 SVG) → round-0..round-4 steady at 492→492 nodes (97→97 SVG, 0 post-init growth) | mobile: nodes 0 → 67 (+67), svgNodes 0 → 67 (+67), listeners {"baseline": null, "refactored": null, "difference": null}, heap {"baseline": null, "refactored": null, "difference": null}; initial 425 nodes (30 SVG) → round-0..round-4 steady at 492→492 nodes (97→97 SVG, 0 post-init growth)
  - **Webkit:** desktop: nodes 0 → 67 (+67), svgNodes 0 → 67 (+67), listeners {"baseline": null, "refactored": null, "difference": null}, heap {"baseline": null, "refactored": null, "difference": null}; initial 425 nodes (30 SVG) → round-0..round-4 steady at 492→492 nodes (97→97 SVG, 0 post-init growth) | mobile: nodes 0 → 67 (+67), svgNodes 0 → 67 (+67), listeners {"baseline": null, "refactored": null, "difference": null}, heap {"baseline": null, "refactored": null, "difference": null}; initial 425 nodes (30 SVG) → round-0..round-4 steady at 492→492 nodes (97→97 SVG, 0 post-init growth)
  - *Note on `+67` node delta:* Across all three engines and both viewports, the entire `+67` node increase occurs once in `round-0` strictly inside SVG (`svgNodes: 30 → 97`) when the interactive stopwatch/graph SVG renders, and then remains completely flat at `492` total / `97` SVG nodes across `round-1` through `round-4` (zero growth/leak across 500 control operations).
- **Next Gate:** Reviewable Draft PR opened against `main`; Stage 7B.1-C and Stage 7C remain blocked until Stage 7B.1-B is reviewed, authorised, merged, and production-verified.

### Checkpoint 6 — Stage 7B.1-B Scientific & Pedagogical Refinement (2026-12-16 NZDT)

- **Branch & Draft PR:** `stage-7b1/uncertainties-large-graph-nice-ticks` ([Draft PR #25](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/25))
- **Changes implemented (excluding uncertainty-propagation math/copy, preserved untouched per instructions):**
  1. **Ten-oscillation comparison (`uncertainties.html`, `uncertainties.js`):** Verified single $T = t_1$ vs $T = t_{10}/10$ conversion via `model.pendulumTrialPeriod` (no double division); applied identical realistic human start/stop reaction offsets (`[-0.14, 0.11, -0.09, 0.16] s`) to total duration in clearly labelled `Demo` trials across both modes; added live side-by-side 1-vs-10 mode comparison (`#mode-comparison`) when both modes have $\ge 2$ trials at the active length; refined wording so it explains that 10 oscillations typically reduces the relative contribution of human reaction time without claiming it always reduces observed spread or improves closeness to $9.81\ \mathrm{m/s^2}$, and distinguishes reaction-time reduction from other uncertainty sources.
  2. **Graph investigation (`uncertainties.html`, `uncertainties.js`, `stage7b.css`):** Expanded `#pendulum-graph` to full page width (`760 × 400` SVG stacked above the *Add current* controls card), restricted axis ticks strictly to `1-2-5 × 10^n` intervals across all zoom/pan levels, added a concise physics callout explaining why $T^2$ is plotted against $L$ ($T^2 = rac{4\pi^2}{g}L$, $m = rac{4\pi^2}{g}$, $g = rac{4\pi^2}{m}$), and updated `#graph-results` to display gradient in `s²/m`, fitted line equation ($T^2 = mL \pm c$), explicit $g = 4\pi^2 / m$ calculation, and theoretical gradient ($4.024\ \mathrm{s^2/m}$ at $g = 9.81\ \mathrm{m/s^2}$) with percentage difference.
  3. **Pendulum length reference points (`uncertainties.html`, `uncertainties.js`):** Added target ring on `1. Fixed pivot`, amber crosshair + horizontal dashed guide + `2. Bob centre (not top of bob)` callout on the bob, and explicit pivot-to-bob-centre wording in both Basics and Advanced controls tied to the same `activeLength()`.
  4. **Stopwatch comparison & concepts (`uncertainties.html`, `uncertainties.js`, `stage7b.css`):** Distinguished three real quantisation modes — analogue (`0.2 s` divisions, live dial), fine digital (`0.01 s` resolution, 2 decimals), and coarse digital (`0.5 s` resolution, 1 decimal) — and added a collapsible progressive-disclosure box defining **resolution, precision, accuracy, and reaction time** and clarifying that extra decimal places do not automatically improve manual timing accuracy.
- **Scientific rationale:** Eliminates overstated claims about 10-oscillation spread/accuracy, makes the $T^2$-vs-$L$ linearisation and gradient-to-$g$ derivation explicit with `s²/m` units, removes ambiguity over pendulum length endpoints (pivot to centre of mass, not top of bob), and prevents the common misconception that 0.01 s digital display resolution equals higher accuracy under human reaction time.
- **Tests performed & actual results:**
  - `node --check` on `uncertainties.js`, `tests/stage7b-browser.mjs`, `tests/science-browser.mjs`: **passed**.
  - `node tests/stage7b-models.mjs`: **passed** (111 numerical comparisons + reproducibility, feasibility, and contact assertions).
  - Cross-browser CI run [`49707663291`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49707663291) on commit `8c59ef652479`: **success** across all 3 engines (**Chromium**, **Firefox**, **WebKit**), including `tests/stage7b-browser.mjs`, `tests/science-browser.mjs`, SEO checks, accessibility checks, and `tests/science-explanations.mjs`.
- **Visual inspection findings (evidence: CI run `49707663291` artifact `stage7b-screenshots-chromium`):** Manually inspected rendered PNGs at `1440 px`, `768 px`, and `390 px` (`pendulum-initial`, `pendulum-analogue`, `pendulum-feasible-graph`). Confirmed zero SVG label overlap, clean full-width `760 × 400` graph with `0.2 m` / `1 s²` nice ticks, legible pivot-to-COM callouts, responsive mobile/tablet stacking, and zero horizontal overflow. Spotted and fixed a minor sentence-initial lowercase `steepest/shallowest` string in `#graph-status`.
- **Outstanding issues:** Uncertainty-propagation explanations and calculations were intentionally left untouched for a separate dedicated pass; PR #25 remains Draft awaiting user review and explicit merge authorisation. Stage 7B.1-C and Stage 7C remain blocked.

#### Follow-up verification & mobile table polish (2026-12-16 NZDT)
- **Verified CI run [`49709137105`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49709137105) on `bd81b5b49167`:** **success** across all three engines (**Chromium**, **Firefox**, **WebKit**) with zero failed steps.
- **Visual inspection (`49709137105` `stage7b-screenshots-chromium`):** Confirmed analogue stopwatch (`1440 px`, `768 px`, `390 px`), feasible (`T² = 4.098 L − 0.055 s²`) and infeasible (`T² = 1.856 L + 4.428 s²`) graph intercepts, and capitalised `Steepest/shallowest` status text. Identified minor right-edge clipping of 5-character `<input type="number">` values (`0.030`) inside the graph-points table at `390 px`.
- **Fix implemented:** Added `.s7-scroll .s7-table input{min-width:68px}` in `stage7b.css` (and bumped `stage7b.css?v=6` in `uncertainties.html`) so numeric inputs never compress on `390 px` screens while `.s7-scroll` scrolls horizontally without introducing page-level overflow or altering desktop/tablet layouts. Uncertainty-propagation code and copy remain untouched.

### Stage 7B.1-B Formal Closure (2026-12-16 NZDT)
- **Status: Complete, certified, integrated, and production-verified.**
- **Integrated PRs on `main`:** [PR #21](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/21) (`4a46b0fc0cf6`), [PR #22](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/22) (`3d2e2cebbd6a`), [PR #23](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/23) (`337be5f211da`), [PR #24](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/24) (`bece5b249ffc`), [PR #25](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/25) (`c4c24369d722`), and [PR #26](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/26) (`78b695863df9`).
- **Final 3-engine CI certification:** Run [`49723254118`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49723254118) passed across Chromium, Firefox, and WebKit (plus prior paired performance/stability runs `49518574313` and `49518574262` and multi-viewport visual inspections at `390 px`, `768 px`, and `1440 px`).
- **Live production verification (`https://open-science-learning.github.io/uncertainties.html`):** HTTP `200`, serving `stage7b.css?v=6` and `uncertainties.js?v=6` from `main` `78b695863df9`, with `0` em dashes in visible page copy.
- **Deferred note:** Any future dedicated uncertainty-propagation refinement can be opened separately if requested; Stage 7B.1-B is formally closed by user authorisation.

## 7B.1-C — Electric Motors and Generators: Opening & Source Inspection Checkpoint (2026-12-16 NZDT)
- **Working branch:** `stage-7b1/motors-generators-redesign` created from certified `main` (`78b695863df908ff51547c1ba20fe7198a7117e4`).
- **Source inspection (`motors-generators.html`, `motors-generators.js`, `stage7b-models.js`):**
  1. Motor mode currently shares the imposed angular-speed slider (`#omega`) with AC/DC generator modes, prescribing rotation rather than letting electrical input (supply current & polarity) drive torque and resulting motion.
  2. The coil cross-section (`#coil`) and ring/brush end view (`#rings`) are separate diagrams without showing the shaft/ring-to-coil mechanical connection or why stationary brushes prevent wires from tangling.
  3. The shared `#waveforms` plot displays `Flux linkage (Wb-turn)` in DC motor mode, distracting from the primary motor explanation (magnetic force on current-carrying conductors, split-ring current reversal every half-turn, and resulting unidirectional torque).
  4. Dead-point zero-torque positions (`0°`, `180°`) and generator load/open-circuit conventions need clearer causal framing and mode-specific controls/explanations.
- **Status:** Branch opened and source inspected; implementation not yet started. Stage 7C remains blocked until 7B.1-C is certified, integrated, and production-verified.

### Stage 7B.1-C Implementation & Visual Verification Checkpoint (2026-12-16 NZDT)
- **Branch & Draft PR:** `stage-7b1/motors-generators-redesign` ([Draft PR #27](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/27))
- **Changes implemented (`stage7b-models.js`, `stage7b.css`, `motors-generators.html`, `motors-generators.js`, `tests/stage7b-models.mjs`, `tests/stage7b-browser.mjs`):**
  1. **DC motor causation & dead points:** Disabled imposed `#omega` speed control in motor mode; added DC supply polarity selector (`#polarity`: forward vs reversed), `motorStep()` torque-driven rotor dynamics with rotational inertia and damping, honest zero-torque dead-point stall at `0°` and `180°` from rest, status banner, and `Nudge +15°` helper button (`#nudge`, hidden in generator modes).
  2. **AC and DC generators:** Retained mechanical shaft speed (`#omega`), changing flux linkage, induced EMF, and added optional external circuit selector (`#load-resistance`: open circuit vs `10 Ω` resistive load) via `generatorLoad()`, reporting load current and instantaneous power while honouring open brush contacts at the `0°`/`180°` commutator gaps.
  3. **Integrated apparatus (`#rings`):** Connected coil, rotating shaft, rotating rings (2 continuous slip rings for AC; split-ring commutator for motor and DC generator), stationary brushes P & Q, and fixed external supply/load box to show why external wires never twist.
  4. **Mode-specific waveforms (`#waveforms`):** DC motor plots **Coil current in side A (A)** (showing half-turn commutation reversal) and **Magnetic torque (N·m)** against rotor angle (removing flux linkage from motor view); AC and DC generators plot **Flux linkage (Wb-turn)** and **Terminal EMF (V)**.
  5. **Tab-specific *Explain the science* content:** Added dedicated MathML explanations for DC motor, AC generator, and DC generator mounted dynamically via `<template>` elements (`#explain-motor`, `#explain-ac`, `#explain-dc`). Verified **0 visible em dashes** anywhere in visible page HTML or JS while preserving audited `<head>` metadata and the 46-lab catalogue.
- **Tests & CI verification:**
  - Local `node --check` and `node tests/stage7b-models.mjs`: **passed** (117 numerical comparisons + dead-point stall, polarity reversal, inertia crossing, and generator load assertions).
  - Cross-browser CI run [`49729694270`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49729694270) on commit `a51de7a957c5`: **success** across **Chromium**, **Firefox**, and **WebKit** with zero failed steps.
- **Visual inspection findings (`49729694270` `stage7b-screenshots-chromium` at `1440 px`, `768 px`, `390 px`):**
  - Inspected `motor`, `ac-generator`, `dc-generator`, and `commutation-gap` PNGs across desktop, tablet, and mobile viewports. Confirmed zero horizontal overflow, clean responsive stacking, crisp mode-specific waveforms, and readable controls/results.
  - Caught three minor visual polish items during screenshot review and fixed them in this follow-up commit: (a) added `.s7-actions button[hidden]{display:none}` so `Nudge +15°` is hidden in generator modes (plus browser regression assertion), (b) widened the `#rings` right-hand box (`External load`) for generous text padding, and (c) added white halos behind slip-ring labels `A` and `B` so the dashed shaft axis does not strike through them.
- **Status:** Draft PR #27 prepared for user review after fresh 3-engine CI verification on the final polish commit. Not merged or deployed; Stage 7C remains blocked.


### Stage 7B.1-C Formal Closure (2026-12-16 NZDT)
- **Status: Complete, certified, integrated, and deployment-verified on `main`.** PR #27 was marked ready and merged. Merge commit: `ba17d87ddcfc1ae4e53f88bc01652070ac4e0f35`.
- **Post-merge regression:** Run [`49739035333`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49739035333) completed successfully on the merged main commit. Chromium, Firefox, and WebKit jobs all succeeded, including Stage 7B model/interactions/responsive checks, accessibility, science-explanation checks, metadata/navigation, and screenshot artifact generation. The fork-PR limitation step was skipped as expected; no job failed.
- **Deployment:** GitHub Pages run [`49739033493`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49739033493) completed successfully (build, deploy, and build-status reporting).
- **Production verification:** Run [`49739035570`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49739035570) completed successfully, including its deployed-content verification step. The project-reported live check is HTTP 200 and serves `stage7b.css?v=7`, `stage7b-models.js?v=4`, and `motors-generators.js?v=2`, with zero visible em dashes. Direct page retrieval from this review environment was unavailable, so the live-page claim is attributed to the production verification workflow and project-reported check rather than an independent browser fetch.
- **Additional post-merge checks:** Paired stability run [`49739035386`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49739035386) passed all nine Chromium/Firefox/WebKit and laboratory jobs; paired performance run [`49739035368`](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/49739035368) passed.
- **Scope closure:** Stage 7B.1-A (Density and Upthrust), 7B.1-B (Uncertainties and Errors), and 7B.1-C (Electric Motors and Generators) are complete. Stage 7B.1 is formally closed. No Stage 7C work has been started; Stage 7C remains paused pending explicit user authorisation.
- **Model-boundary note:** The motor remains an idealised constant-current model without back-EMF feedback; generator shaft speed is externally prescribed and load-induced reaction torque/mechanical input power are not calculated. These are model limitations, not claims of a complete electromechanical energy-balance simulation.


### Stage 7B.1-C Post-Closure Enhancements & Final Closure (2026-12-16 NZDT)
- **Follow-up PRs integrated on `main`:** PR #28 (`c5a9af71edaa`, unified 3D SVG apparatus with orbit drag), PR #29 (`eb13569b2f5f`, full-width hero visual, `+`/`−` labels, compact DC supply, removed low-value numeric cards), PR #30 (`eba857dcc997`, hero playback toolbar below 3D diagram, tablet touch scroll lock, fixed red `+` / black `−` polarity and non-crossing leads), and PR #31 (`68266a61b015`, page-scoped zoom lock, `Nudge +15°` in generator modes, live induced EMF direction arrows, and Fleming's right-hand rule explanations with zero em dashes).
- **Final `main` verification (`68266a61b015`):** `Laboratory regression checks` (`49771701620`), `pages build and deployment` (`49771699765`), and `Production verification` (`49771701604`) all passed; live `https://open-science-learning.github.io/motors-generators.html` returns HTTP `200` serving `stage7b.css?v=10`, `motors-generators.js?v=6`, and `0` visible em dashes.
- **Stage 7B.1 status:** Formally closed by user authorisation. Stage 7C is now unlocked and commenced.
