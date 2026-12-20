# Open Science Learning Review Framework

## 1. Purpose and Governing Principle

This framework governs all review, audit, implementation, and closure work for Open Science Learning beginning with **Stage 14**, continuing through **Stage 15**, and applying to deferred **Stage 12** refactoring.

The governing principle is that every laboratory must be **scientifically correct**, **pedagogically effective**, and **technically dependable**. A laboratory is not complete merely because its code runs or its automated checks pass.

This framework complements and supersedes outdated single-focus methodology in [`.github/QA.md`](QA.md). It preserves the repository's lightweight, zero-dependency vanilla HTML/CSS/JavaScript architecture unless a separately justified proposal is explicitly approved.

## 2. Three Mandatory Review Dimensions

Every laboratory and shared-component review must explicitly evaluate all three dimensions. Passing an automated suite never establishes correctness across all three.

### A. Scientific correctness
Evaluate:
- Equations, units, sign conventions, and boundary conditions.
- Mathematical and numerical models, including internal precision vs. displayed rounding.
- Correspondence between displayed quantities and the underlying physical model.
- Scientific defensibility of visual representations (vectors, field lines, ray paths, circuit currents, wave crests, scaling).
- Explicit disclosure of simplifications, approximations, and idealisations.
- Agreement across graphs, diagrams, animations, and numerical readouts.
- Risk of inadvertently teaching a misconception.

Automated tests supporting this dimension must include meaningful physical invariants, limiting cases, dimensional consistency, and representative numerical cases.

### B. Pedagogical effectiveness
Evaluate the laboratory from the perspective of a learner encountering the concept:
- Immediate clarity of the central physical concept.
- Observability of the intended phenomenon in the visualisation.
- Clear attribution of which variable causes each observed change.
- Justification and necessity of every control (see [`.github/checklists/CONTROL-JUSTIFICATION-AUDIT.md`](checklists/CONTROL-JUSTIFICATION-AUDIT.md)).
- Presence of a clear investigation or learner task (see [`.github/protocols/LEARNER-TASK-PROTOCOL.md`](protocols/LEARNER-TASK-PROTOCOL.md)).
- Accuracy, accessibility, and sequencing of explanations.
- Explicit separation between physical reality and mathematical idealisation.
- Support for interpreting results rather than merely manipulating controls.

### C. Technical and interaction reliability
Evaluate:
- Cross-browser compatibility (Chromium, Firefox, WebKit).
- Responsive behaviour at desktop (`1440 px`), tablet (`768 px`), and mobile (`390 px`).
- Touch and pointer interactions, including scroll boundaries, pinch-to-zoom, multi-touch behaviour, and interrupted-gesture cancellation.
- Keyboard accessibility, focus visibility, focus exit, and screen-reader semantics.
- Reduced-motion behaviour (`prefers-reduced-motion: reduce`).
- Rendering and animation performance (including zero idle `requestAnimationFrame` loops where applicable).
- Label, arrow, and annotation collisions across representative states and camera orientations.
- Camera controls and gesture conflicts.
- Absence of scientific and browser-runtime exceptions.
- Layout stability during interaction (preventing card resizing or reflow jitter).
- Behaviour at extreme but valid input values.

Reviews must include real interaction checks rather than relying exclusively on static source inspection.

## 3. Verification Dimensions (Evidence Taxonomy)

The six labels below are **verification dimensions**, **not** a sequential confidence ladder.

| Code | Verification Dimension | What It Establishes | What It Does NOT Establish |
| --- | --- | --- | --- |
| `E1-SOURCE` | Source inspection | Code structure, equation implementation, DOM wiring, contract preservation, disclosures present in markup/JS | Runtime behaviour, visual appearance, real touch handling, live deployment |
| `E2-AUTO` | Automated model / unit tests | Numerical accuracy, physical invariants, limiting cases, dimensional checks, formatting logic | Layout, browser rendering, learner comprehension, real gesture ergonomics |
| `E3-BROWSER` | Automated browser interaction | DOM state updates, ARIA transitions, keyboard navigation, pointer/touch dispatch, runtime error checks, viewport overflow across Chromium/Firefox/WebKit | Pixel-level visual clarity, physical-device touch feel, pedagogical clarity |
| `E4-VISUAL` | Direct screenshot inspection | Readability, contrast, collisions, visual hierarchy, graph-to-apparatus alignment, layout quality at inspected states and viewports | Behaviour in uninspected states, physical-device gesture ergonomics, live deployment state |
| `E5-DEVICE` | Physical touch-device testing | Real-device scrolling, pinch-to-zoom, touch drag feel, mobile browser quirks (iOS Safari / Android Chrome) | Automated cross-engine regression coverage, scientific model correctness |
| `E6-PROD` | Live production verification | Deployed assets, HTTP 200 status, live metadata/URL integrity, post-deployment smoke checks | Scientific accuracy, pedagogical effectiveness, uninspected visual states |

### Mandatory rules for using verification dimensions
1. **Cite the actual evidence:** Every claim or finding must list the specific verification dimension(s) that actually support it.
2. **Multiple dimensions allowed:** A single finding may be supported by multiple dimensions simultaneously (for example, `E1-SOURCE`, `E2-AUTO`, and `E4-VISUAL`).
3. **No automatic superseding:** A higher-numbered dimension does not supersede a lower-numbered one. For example, `E6-PROD` confirms live deployment behaviour; it never proves scientific or pedagogical correctness.
4. **Honest `E5-DEVICE` reporting:** Always distinguish actual physical-device testing from Playwright browser emulation. If physical devices are unavailable, record the check as `E3-BROWSER` (emulation) and document the `E5-DEVICE` limitation transparently.
5. **No overclaiming:** Never record a verification dimension that has not actually been performed.

### Separation from Screenshot Lifecycle States
Screenshot handling states (`generated`, `available`, `inspected`, `findings recorded`) describe **artifact workflow status**, not verification strength. They are tracked separately in [`.github/protocols/VISUAL-INSPECTION-PROTOCOL.md`](protocols/VISUAL-INSPECTION-PROTOCOL.md).

## 4. Standard Finding Record Schema

Every substantive finding logged in a stage audit ledger must include all nine fields:

| Field | Requirement |
| --- | --- |
| **1. Laboratory & component** | Exact page filename, module/function, or shared component |
| **2. Problem description** | Concrete, neutral statement of what is wrong or risky |
| **3. Classification** | `Scientific`, `Pedagogical`, or `Technical` (primary; secondary allowed) |
| **4. Reproduction conditions** | Exact inputs, mode, camera orientation, viewport, browser, or user steps |
| **5. Supporting evidence** | Exact evidence text, commit/run/artifact ID, and applicable `E1`-`E6` dimension(s) |
| **6. Proposed correction** | Targeted fix aligned with scientific and architectural constraints |
| **7. Acceptance criteria** | Measurable condition(s) that prove the problem is resolved |
| **8. Verification method** | Specific model test, browser check, screenshot state, or device check required |
| **9. Final disposition** | `Open`, `In progress`, `Fixed & verified`, `Deferred`, or `Accepted risk / qualification` |

## 5. Non-Conflation Rules

Auditors and implementers must never conflate:
- A successful build with a successful scientific review.
- A passing automated test suite with a successful pedagogical review.
- Screenshot generation or artifact upload with screenshot inspection.
- Browser emulation with physical touch-device testing.
- A merged pull request with live production verification.
- Documentation-only CI qualifications with a green three-engine regression run.

## 6. Test-Contract Migration Notes

Whenever a change removes, replaces, or renames an existing control or UI element, the PR and stage audit ledger must include a **Test-Contract Migration Note** documenting:
- The exact control/element removed or changed.
- Every existing test file and assertion affected.
- Whether each assertion was retired or migrated to a replacement check, and why.
- Confirmation that no unrelated scientific, accessibility, or regression coverage was weakened.

## 7. Governance of Subsequent Stages

### How this framework governs Stages 14, 15, and 12
1. **Baseline & design gate (before coding):** Complete the relevant [Lab Review Checklist](checklists/LAB-REVIEW-CHECKLIST.md), [Control-Justification Audit](checklists/CONTROL-JUSTIFICATION-AUDIT.md), and [Learner-Task definitions](protocols/LEARNER-TASK-PROTOCOL.md). Log baseline findings using the 9-field schema.
2. **Dedicated design gates:** Workstreams with high conceptual or cross-cutting architectural risk (**Stage 14A** site-wide 3D camera/touch audit and **Stage 15B** `hubble-law.html` pedagogical redesign) require written design review and approval *before* implementation begins.
3. **Opt-in, contract-preserving shared utilities:** Any shared Stage 14 utilities added to `lab-3d.js` must be opt-in and explicitly configurable, preserving the existing `lab-3d.js` public API, the `[-1.25, 1.25]` shared pitch clamp, native pinch-to-zoom, natural page scrolling outside interactive viewports, proper pointer cancellation/capture release, and keyboard alternatives.
4. **Implementation & verification (`E1`-`E4`, plus `E5` where available):** Execute changes in approved batches, adding physical-invariant/limiting-case tests, 3-engine browser checks, and multi-state screenshot inspection.
5. **Independent review, authorised merge, live verification (`E6`), and closure:** Do not treat implementation completion as stage closure. Each stage and batch requires explicit evidence review, audit-ledger update, roadmap update, and user authorisation before merging, deploying, closing, or starting the next stage.
