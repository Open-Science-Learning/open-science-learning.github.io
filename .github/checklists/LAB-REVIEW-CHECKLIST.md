# Standard Laboratory Review Checklist

Use this checklist for every laboratory review across **Stage 14**, **Stage 15**, and deferred **Stage 12**. Record supporting verification dimensions (`E1-SOURCE` through `E6-PROD`) next to each completed item; leave unperformed checks explicitly marked `Not performed` or `N/A` with a brief reason.

## Metadata
- **Laboratory:** `<filename.html>`
- **Stage / Batch:** `<e.g., Stage 15A>`
- **Baseline commit:** `<SHA>`
- **Reviewer / Date:** `<name / YYYY-MM-DD>`

## A. Scientific Correctness
- [ ] Governing equations, symbols, units, and sign conventions are correct and consistent across HTML, JS, graphs, and readouts. *(Evidence: `___`)*
- [ ] Boundary conditions and limiting cases behave physically (e.g., zero input, extremes, symmetry points, asymptotes, ideal limits). *(Evidence: `___`)*
- [ ] Internal precision is preserved; displayed significant figures/rounding avoid apparent contradictions between related quantities. *(Evidence: `___`)*
- [ ] Visual representations (vectors, field lines, ray directions, current paths, wave crests, scaling) agree with the underlying model. *(Evidence: `___`)*
- [ ] Simplifications, approximations, and idealisations are clearly disclosed in learner-facing text. *(Evidence: `___`)*
- [ ] Diagrams, graphs, animations, and numerical outputs all agree simultaneously for tested states. *(Evidence: `___`)*
- [ ] Reviewed for potential misconceptions (e.g., misleading arrows, special observer centre, arithmetic addition of RMS voltages, conflated display scaling vs. physical size). *(Evidence: `___`)*
- [ ] Automated tests include physical invariants, limiting cases, dimensional consistency, and representative numerical checks (not only smoke tests). *(Evidence: `___`)*

## B. Pedagogical Effectiveness
- [ ] The central physical concept is immediately clear on initial load. *(Evidence: `___`)*
- [ ] The intended phenomenon is observable directly in the main visualisation. *(Evidence: `___`)*
- [ ] A learner can identify which control/variable produces each observed change. *(Evidence: `___`)*
- [ ] Every control has a completed entry in [`CONTROL-JUSTIFICATION-AUDIT.md`](CONTROL-JUSTIFICATION-AUDIT.md) with zero unjustified redundant controls. *(Evidence: `___`)*
- [ ] Learner tasks are defined and verified using [`LEARNER-TASK-PROTOCOL.md`](../protocols/LEARNER-TASK-PROTOCOL.md). *(Evidence: `___`)*
- [ ] Explanations are accurate, accessible, appropriately sequenced, and free of unnecessary jargon. *(Evidence: `___`)*
- [ ] Physical reality is clearly distinguished from the simplified/idealised model. *(Evidence: `___`)*
- [ ] The interface supports interpreting results rather than merely manipulating controls. *(Evidence: `___`)*

## C. Technical and Interaction Reliability
- [ ] Cross-browser checks run and evaluated in Chromium, Firefox, and WebKit. *(Evidence: `___`)*
- [ ] Responsive layout verified at `1440 px`, `768 px`, and `390 px` without horizontal overflow or broken visual hierarchy. *(Evidence: `___`)*
- [ ] Touch and pointer interactions behave predictably (inside-viewport gesture vs. outside-viewport page scroll, pinch-to-zoom preserved, `pointercancel`/`lostpointercapture` handled cleanly). *(Evidence: `___`)*
- [ ] Physical-device touch testing status explicitly recorded (`E5-DEVICE` performed vs. emulation-only limitation). *(Evidence: `___`)*
- [ ] Keyboard navigation, visible focus, non-trapped `Tab` exit, and screen-reader semantics (`role`, labels, live regions) verified. *(Evidence: `___`)*
- [ ] `prefers-reduced-motion: reduce` respected for animated states. *(Evidence: `___`)*
- [ ] Performance acceptable; zero continuous idle `requestAnimationFrame` loops where static rendering applies. *(Evidence: `___`)*
- [ ] Labels, arrows, and annotations checked for collisions, obscuration, and contrast across representative states and (for 3D) camera orientations. *(Evidence: `___`)*
- [ ] Zero scientific or browser-runtime exceptions across tested interactions. *(Evidence: `___`)*
- [ ] Layout stability maintained during interaction (no jumping card heights or reflow jitter from changing readouts). *(Evidence: `___`)*
- [ ] Extreme but valid input values handled cleanly without `NaN`, `Infinity`, clipping defects, or broken SVG geometry. *(Evidence: `___`)*

## D. Contract & Record Hygiene
- [ ] Pinch-to-zoom viewport declaration (`width=device-width,initial-scale=1`) preserved. *(Evidence: `___`)*
- [ ] Zero visible em dashes in page HTML/JS content. *(Evidence: `___`)*
- [ ] Test-Contract Migration Note included if any control or element was removed/renamed. *(Evidence: `___`)*
- [ ] Screenshot inspection lifecycle recorded separately per [`VISUAL-INSPECTION-PROTOCOL.md`](../protocols/VISUAL-INSPECTION-PROTOCOL.md). *(Evidence: `___`)*
- [ ] All findings logged in the stage audit ledger using the 9-field schema. *(Evidence: `___`)*

## Sign-off Disposition
- **Status:** `Not started` | `In review` | `Corrections required` | `Approved for merge` | `Production verified` | `Formally closed`
- **Open findings / qualifications:** `<list or None>`
