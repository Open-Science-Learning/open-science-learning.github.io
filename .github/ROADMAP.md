# QA roadmap progress

## Stage 1 — certified

Baseline `4b5de0639c068120f0ca4c5f424e81259d0bf4a2`, regression run 47620013796: Chromium, Firefox and WebKit browser, scientific, accessibility and configured anonymity steps passed. Rollback: `baseline/2026-12-06`.

## Stage 2 — in progress

Batch 1: replace byte-identical inline base CSS prefix with existing shared stylesheet in `pendulum.html`, `damping.html`, `driven-resonance.html`, `standing-waves.html`, `wave-explorer.html`. Page-specific CSS remains in original order; scripts and markup otherwise unchanged. Exact source round-trip verified for each edited page. Shared stylesheet also contains feedback-section rules; check browser regressions before expanding. CI passed: run 47635904170, all 12 required validation steps across three browser jobs. No merge authorized until full green CI and completion of refactoring. Next: inventory remaining pages and extract only verified identical CSS/formatting/control helpers in bounded batches. Performance and visual equivalence not yet measured.

Batch 2: same exact-prefix CSS migration in `acoustic-impedance.html`, `collisions.html`, `diffraction-grating.html`, `doppler.html`. Source round-trip verified; CI passed: run 47644266063, all 12 required validation steps across three browser jobs. Total migrated: 9/43. No visual or performance certification yet.

Batch 3: exact-prefix CSS migration in `energy.html`, `first-law.html`, `gas-laws.html`, `hubble-law.html`, `interference.html`. Source round-trip verified for all five; CI passed: run 47655730061, all 12 required steps. Total migrated: 14/43 (14 CI verified). No visual or performance certification yet.

Batch 4: exact-prefix CSS migration in `lenses.html`, `line-spectra.html`, `nuclear-decay.html`. Source round-trip verified for each. CI passed: run 47663832239, all 12 required steps across three browser jobs. Total migrated: 17/43 (17 CI verified). No visual or performance certification yet.

Batch 5: exact-prefix CSS migration in `pet-scanning.html`, `photoelectric.html`, `polarization.html`, `projectile-motion.html`, `radioactive-decay.html`. Source round-trip verified for each. CI passed: run 47677500836, all 12 required steps. Total migrated: 22/43 (22 CI verified). No visual or performance certification yet.

Batch 6: Exact-prefix CSS migration in `refraction.html`, `rms-speed.html`, `stellar-radius.html`, `xray.html`. Source round-trip verified; CI passed: run 47681326330, all 12 required steps. Total newly migrated: 26/43 (26 CI verified). No visual or performance certification yet.

Batch 7: Ohm’s law and resistivity already used shared CSS; reuse existing OSCUtils DOM lookup in both and clamp in resistivity, with exact source round-trip verified. Potential divider and potentiometer already use these utilities and were left unchanged. CI passed: run 47706583937, all 12 required steps. CSS migration counts refer to newly migrated pages, not total shared stylesheet coverage. No visual or performance certification yet.

Batch 8: extract byte-identical playback-rate controls from pendulum, damping, driven resonance, standing waves and wave explorer into lab-playback.js. Preserve classic script execution order, rate values, button states and all local pause/reset/frame logic. Exact source round-trip verified for five pages. CI passed: run 47709690048, all 12 required steps; visual and performance certification not yet performed.

Batch 9A: inventoried all 43 laboratory HTML files at batch 8 head. 42 already linked lab-base.css; double-slit was the sole exception. Extracted its exact common CSS prefix using the existing shared stylesheet, retaining all local overrides; source round-trip passed. Shared base coverage now 43/43 (42 previously verified, final page CI passed: run 47714432247, all 12 required steps). Remaining local styles are not assumed redundant; further exact duplicate groups may be considered after CI. No visual or performance certification yet.

Batch 9B: consolidate identical range label refresh and three-significant-figure formatting wrappers in double-slit, potential-divider, potentiometer, capacitor-rc, ac-rlc and bridge-rectifier. Double-slit also imports the byte-identical shared scientificDisplay implementation instead of its inline copy. Exact page source round-trip passed for six pages. CI passed: run 47715495718, all 12 required steps; broader control/format inventory remains open. No visual or performance certification yet.

Batch 9C: shared SVG primitives across six laboratories and identical 160-interval graph renderer across capacitor-rc and bridge-rectifier. Retained dynamic scene lookup and local graph variants for double-slit and ac-rlc (different sampling/clipping); no numerical or visual changes intended. Exact source round-trip passed for six pages. CI passed: run 47716379881, all 12 required steps; visual equivalence and performance not independently measured. AC RLC graph coordinate denominator discrepancy retained for scientific/visual audit rather than silently corrected.

Batch 9D: consolidate capped frame-time calculation into playbackDelta in lab-playback.js for pendulum, damping, driven-resonance, standing-waves and wave-explorer. Preserve cap, playback multiplier, pause/reset behavior, scheduling and all scientific calculations. Exact source round-trip passed for five pages. No frame-skipping or performance optimization claimed; redundant redraw inventory remains open. CI passed: run 47717173648, all 12 required steps.

Batch 9E: extract pure resistance, AC RLC, double-slit intensity and bridge rectifier instantaneous models into lab-models.js, preserving formulas and existing units. Four page source round-trips passed and shared script syntax checked. Bridge graph retains original local expressions; remaining model separation across other labs and redundant redraw inventory are open, not claimed complete. CI passed: run 47717879855, all 12 required steps; visual and performance certification outstanding.

Revised Stage 2 sequence (approved continuation after source inventory of all 43 labs): 9F formatting and controls; 9G SVG, Canvas and graph utilities; 9H mechanics models; 9I waves and oscillations models; 9J electrical and remaining scientific models; 9K animation scheduling and redundant redraws; 9L graph correctness and unresolved technical defects; 9M final coverage review, regression and merge. Subdivide as necessary, require exact-head CI before each next batch. Do not merge prematurely. Performance benchmarking and visual audit remain subsequent stage gates.

Batch 9F: replace byte-identical scientificDisplay implementations in damping, driven-resonance, doppler, first-law, hubble-law, nuclear-decay, pet-scanning, photoelectric, radioactive-decay, rms-speed, stellar-radius and xray with synchronous lab-format.js import. Replace identical range label updates in eleven of these pages (photoelectric excluded). Exact source round-trip passed for all twelve. CI pending.
