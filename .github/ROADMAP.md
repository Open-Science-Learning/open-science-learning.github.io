# QA roadmap progress

## Stage 1 — certified

Baseline `4b5de0639c068120f0ca4c5f424e81259d0bf4a2`, regression run 47620013796: Chromium, Firefox and WebKit browser, scientific, accessibility and configured anonymity steps passed. Rollback: `baseline/2026-12-06`.

## Stage 2 — in progress

Batch 1: replace byte-identical inline base CSS prefix with existing shared stylesheet in `pendulum.html`, `damping.html`, `driven-resonance.html`, `standing-waves.html`, `wave-explorer.html`. Page-specific CSS remains in original order; scripts and markup otherwise unchanged. Exact source round-trip verified for each edited page. Shared stylesheet also contains feedback-section rules; check browser regressions before expanding. CI pending. No merge authorized until full green CI and completion of refactoring. Next: inventory remaining pages and extract only verified identical CSS/formatting/control helpers in bounded batches. Performance and visual equivalence not yet measured.
