# QA roadmap progress

## Stage 1 — certified

Baseline `4b5de0639c068120f0ca4c5f424e81259d0bf4a2`, regression run 47620013796: Chromium, Firefox and WebKit browser, scientific, accessibility and configured anonymity steps passed. Rollback: `baseline/2026-12-06`.

## Stage 2 — certified and integrated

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

Batch 9F: replace byte-identical scientificDisplay implementations in damping, driven-resonance, doppler, first-law, hubble-law, nuclear-decay, pet-scanning, photoelectric, radioactive-decay, rms-speed, stellar-radius and xray with synchronous lab-format.js import. Replace identical range label updates in eleven of these pages (photoelectric excluded). Exact source round-trip passed for all twelve. CI passed: run 47718795600, all 12 required steps.

Batch 9G: reuse identical SVG primitives and 160-interval graph in eleven pages (damping, driven-resonance, doppler, first-law, hubble-law, nuclear-decay, pet-scanning, radioactive-decay, rms-speed, stellar-radius, xray); retain original scene target semantics. Add lab-canvas.js with identical line, text, rectangle, circle, clear, grid, curve and arrow helpers for collisions, energy, interference and lenses; retain local bind/show and lens-specific clear. Exact source round-trip passed for all fifteen pages; Canvas script syntax checked. Internal resistance graph has nonfinite boundary handling and was intentionally retained; other nonidentical SVG variants remain local. No graph sampling or scientific changes intended. CI passed: run 47721600601, all 12 required steps; visual and performance certification outstanding.

Batch 9H: extract collision1D, collision2D, dragAcceleration, dragStep (RK4), projectile and mechanicalEnergy into lab-models.js. Five pages migrated (collisions, momentum-2d, motion-graphs, projectile-motion, energy), exact source round-trip and inline script syntax checks passed. Direct model checks: 240 assertions across momentum, restitution, elastic energy, ballistic analytical references, drag sign and mechanical energy. These direct checks were executed during preparation, not yet added to permanent CI. Retain impact detection, trajectory drawing, bounce timing, forces and moments UI-local calculations; further model coverage remains open. CI pending.

Batch 9H certification: exact head 95fe4838af85466b961cf0c414fb886e021002b5, run 47723607588, all 12 required steps passed.
Batch 9I: extract eight pure wave/oscillation functions across damping, driven-resonance, pendulum, standing-waves, wave-explorer, acoustic-impedance and diffraction-grating. Preserve sampling, complex arithmetic, damping branches, UI and playback. Seven exact source round-trips and inline syntax checks passed; 380 direct reference assertions passed (not yet permanent CI). Retain local resonance labels, wave speed and unused basis helper, and other UI-local calculations. CI pending; next 9J after certification. Add direct model checks from 9H/9I to permanent regression coverage before merge.

Batch 9I certification: exact head ad3d409f8aea5d3de40abf1bfb0ca8b58f250967, run 47724958489, all 12 required steps passed.
Batch 9I.1: permanent direct model regression suite tests/science-models.mjs loads actual lab-models.js; retains 620 original assertions plus 14 boundaries (634 total), runs before unchanged browser science suite in each matrix job. Preparation assertions passed; CI pending. Future model extractions/corrections must include tests in the same batch. Revised denominator 14 sub-batches.

Batch 9I.1 certification: exact head d466af1d09ed703d68bba7d8bfe55851e55899d4, run 47726069162, all 12 required steps passed.
Batch 9J: nine pure functions extracted across capacitor-rc, electric-field, induction, magnetic-force, polarization, rms-speed, potentiometer and first-law. Eight source round-trips and syntax checks passed. Permanent direct suite extended by 425 assertions to 1059; preparation execution passed all. Retain UI-local charge grouping, graph formulas, RC current and energy, RMS distribution, first-law state updates, and other non-extracted calculations. CI pending. Next 9K after certification.

Batch 9J certification: exact head 365ecfc8257eb6e77169ac210a9f81f32d8503aa, run 47727113629, all 12 required steps passed.
Batch 9K: bounded paused-frame scheduling optimisation in pendulum, damping, driven-resonance, standing-waves and wave-explorer. Shared createPlaybackLoop cancels pending frames when paused, resets clock on resume, stops automatically at damping completion. Existing delta cap and playback rates retained. Ten deterministic scheduling assertions passed in preparation, permanent CI added. Other redraw optimisations (AC RLC, damping/driven graph caching, RC history) remain outstanding; continue in 9K.1 after green CI before 9L. No measured performance or visual equivalence claimed.

Batch 9K certification: exact head 456542cafe5c79c1a697743af3c8e103b9ad716f, run 47728247410, all 12 required steps passed.
Batch 9K.1: AC RLC updates only existing cursor coordinates during animation; damping and driven resonance cache graph SVG groups by scientific inputs; capacitor RC traces read history columns directly without intermediate arrays. Four inline syntax checks and seven deterministic cache assertions passed in preparation; permanent cache tests added to CI. Existing graph geometry, timing, scientific formulas retained (AC RLC known scaling defect deferred to 9L). Other idle loops remain; no measured performance or visual equivalence claimed. CI pending; next 9L after certification.

Batch 9K.1 certification: exact head c81d55da98eed26503635addf77bcaf4ede16aec, run 47729163678, all 12 required steps passed.
Batch 9L: corrected AC RLC horizontal graph mapping (1600 intervals formerly divided by 160). Extracted clippedPath into shared SVG helper; preserves sample density and clipping, excludes nonfinite values. 3552 direct coordinate assertions passed in preparation; permanent CI added. Scope limited to confirmed graph defect; broader visual/scientific audit and remaining idle loops deferred to subsequent stages. CI pending; next 9M after certification.

Batch 9L certification: exact head 62285eb37be391aeee3122dced424ba582ce2fac, run 47730147530, all 12 required steps passed.
Batch 9M pre-merge review: baseline/main 4b5de0639c068120f0ca4c5f424e81259d0bf4a2; refactor 22 commits ahead, zero behind; 51 changed files, no removed files, all 43 laboratory URLs retained. LICENSE, index.html, lab-common.js, site-analytics.js and three original browser test files byte-identical to baseline. Workflow retains original checks and adds four direct suites (4628 assertions). Prior exact-head CI passed. This documentation-only final review commit must pass exact-head CI before fast-forwarding main; preserve baseline branch. Require post-integration main CI before Stage 2 completion. Performance and comprehensive visual/scientific certification remain Stages 3 and 4; live deployment not independently verified.


Stage 2 final certification (2026-12-07): main and refactor/shared-lab-assets both at cd73dfaba23408726346a0938a7397f9abd9d2e0 before Stage 3 work. Pre-merge run 47730961987 and post-integration main push run 47731385445 completed successfully; all 12 required validation steps passed across Chromium, Firefox and WebKit. Baseline 4b5de0639c068120f0ca4c5f424e81259d0bf4a2 retained. No live deployment claim.

## Stage 3 — performance benchmarking in progress

Work on qa/stage-3-performance; retain certified main unchanged during measurement. Compare immutable baseline and integrated Stage 2 revisions on the same runner. Preserve original targeted performance-browser.mjs and all existing regression suites.

3A: add tests/performance-comparison.mjs and .github/workflows/performance-comparison.yml. Three alternating paired cold-load repeats for every laboratory at desktop and mobile viewport sizes (516 measured navigations plus warmups), headless Chromium, fresh contexts, cache disabled, telemetry blocked. Record navigation, first contentful paint, two-frame readiness proxy, transfer bytes, script/task time, JS heap and layout counts. Save raw samples and per-lab medians/deltas as an artifact. Workflow committed at 5b4c16558f84412c7a72ec7a8b632ead9f6a7cd6; run result pending. Syntax checked; no performance improvement claimed before measurements. Mobile viewport is not physical mobile hardware; task time is a CPU proxy, heap snapshot is not peak memory.

3B: verify report completeness and quantify load regressions.
- 3B.1: attribute cold-load transfer bytes to individual resources, encoded/decoded bodies and response overhead.
- 3B.2: measure warm-cache navigation across all 43 laboratories.
- 3B.3: repeat noisy or extreme load and heap cases and record uncertainty.
3C: paired active/paused animation benchmark (frame intervals, long tasks, renderer task time, heap, scene updates) across applicable laboratories, including the optimised playback loops and graph caches.
3D: repeated interactions, reset and long-run memory/DOM stability; cross-browser and desktop/mobile checks, investigate regressions before any optimisation.
3E: publish measured comparison, limitations, regression evidence and stage closure; only then advance to Stage 4 comprehensive visual/scientific audit. No numerical threshold invented as a user requirement; report measured regressions and investigate repeatable material ones.

### Stage 3 certification policy (approved 2026-12-07)

- 3B.1–3B.3, 3C and 3D: require successful relevant benchmark CI and review actual artifacts for completeness, validity and measured regressions. Full regression CI is additionally required whenever laboratory code or shared production assets change.
- Documentation-only changes: verify recorded evidence against actual results; no fresh CI required.
- 3E and integration into main: require benchmark certification and full scientific, cross-browser, accessibility and configured anonymity regression CI.
- Stage 4 onward: retain full regression certification whenever laboratory code changes.
- Hourly automation advances immediately after applicable checks are verified. Benchmark workflow success alone does not establish satisfactory performance. Preserve all existing regression suites and certified main until integration gates are met.

3B.1 implementation: commit 8fb76a5fc5c7e4652c8d7149d8262c19150ebb1c adds per-navigation and per-resource URL, initiator, transfer, encoded/decoded body and estimated overhead fields to the existing paired benchmark, with reconciliation assertions. Benchmark CI and artifact analysis pending; overhead is a Resource Timing estimate, not packet-level measurement. No production changes. Next: verify exact implementation run and analyze resource deltas before 3B.2.

3B.2 implementation: c6fc37c3327a3ef85728500f544eeb0f7a9eaaae retains cold benchmark and adds 12 cache-enabled sessions (516 navigations), three matched orders, persistent page/context, CDP telemetry blocking instead of Playwright routing (which disables cache), per-session transfer totals and observed cache reuse assertions. Local Python HTTP server cache semantics are not production CDN semantics. CI pending. 3B.1 run 47737490640 passed; retain artifact 16024321813 for independent resource attribution review before formal closure. No production changes.

3B.2 certification: run 47740196574 exact implementation head c6fc37c3327a3ef85728500f544eeb0f7a9eaaae passed; artifact 16025112701 inspected, immutable revisions match, 516 unique warm measurements, 516 cold measurements, 12 sessions, all resource transfer totals reconcile. Each 43-lab session transferred 455856 B baseline versus 382091 B refactored (-73765 B, -16.18%), identical across all six paired sessions. Cache reuse 183/189 versus 271/281 local subresource entries per session. Cold means 22427 versus 26396 B. Local HTTP cache behavior is not production CDN behavior. 3B.1 resource-level reconciliation also confirmed in repeated cold dataset; detailed per-resource attribution remains to be recorded. Next 3B.3 repeat noisy load and heap cases; no production optimization justified solely by cold bytes.
