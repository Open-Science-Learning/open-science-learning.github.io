# Stage 3 — performance review

Status: evidence review complete; final CI and integration pending.

## Comparison
Baseline 4b5de0639c068120f0ca4c5f424e81259d0bf4a2; refactored cd73dfaba23408726346a0938a7397f9abd9d2e0. All 43 laboratories; matched desktop/mobile emulation, pinned Playwright 1.65.2, hosted Linux runners. See ROADMAP.md for detailed run and artifact identifiers.

## Findings
- Cold transfer mean 22,427 to 26,396 bytes per lab (+3,969 bytes); encoded body +3,327, estimated overhead +642. Shared model/CSS/SVG resources explain most increase, offset by smaller HTML. Resource timing overhead is estimated.
- Warm traversal of all 43 labs: 455,856 to 382,091 bytes (-16.18%), consistent across six paired sessions. This is a traversal scenario, not a claim about every user visit.
- Repeated cold outliers: load +2.6–9.9 ms; mobile RMS and wave explorer readiness +15.7 ms. Cold heap snapshots are not retained-memory measurements.
- Animation: 21 sustained-animation labs, 564 windows including pendulum repeats. AC RLC active task time -75.7% desktop/-80.4% mobile; damping -12.0%/-13.7%; driven resonance -9.2%/-10.3%. Five playback loops remove unnecessary paused application RAF callbacks. Pendulum mobile repeated median +1.754 ms (+2.34%). No recorded long tasks in sampled windows.
- Stability: corrected run 47789898954, nine jobs/90 steps passed. Independently rechecked all nine raw artifacts in final review: 516 original sessions, 96 targeted sessions, 48 retention sessions, 172800 parameter operations, 1110 targeted actions, 1548 summary entries reconciled. Settled post-GC heap differences desktop/mobile (bytes): AC RLC -58558/-57542; standing waves +8656/+8656; wave explorer +12478/+12018; RMS +15014/+14468; polarization +7418/+7156; stellar +3600/+3552. Standing waves mobile 30–120s growth 2422 baseline/81166 refactored in corrected run; previous run differed. Monitor standing waves and RMS, no demonstrated leak or plateau.
- WebKit motion graphs failure resolved by input/state synchronization while preserving strict paused SVG equality.

## Decision
Retain refactored production assets; no speculative optimization based on small cold-transfer or timing differences. This is bounded evidence, not a blanket speedup or indefinite stability guarantee. Emulation is not physical hardware; touch taps are not exhaustive drag testing; heap instrumentation Chromium only; runner timing and short retention repeats limit inference. Continue monitoring readiness, retained heap and phase-dependent DOM variation.

## Final certification gate
Run unchanged full laboratory regression suite and both paired benchmark workflows on the same final branch head. Verify all jobs, required scientific/accessibility/anonymity steps (including configured secret scan), raw artifact counts and revision identities. Verify candidate production tree equals measured refactored revision (only benchmark/tests/workflow/docs changes permitted); verify main has not diverged. Record exact run IDs and evidence before integration. After integration verify main full regression and benchmark runs and deployment, then close Stage 3 and start Stage 4. Do not claim completion on skipped or failed checks.
