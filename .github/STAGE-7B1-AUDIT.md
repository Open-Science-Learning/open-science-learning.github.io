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
