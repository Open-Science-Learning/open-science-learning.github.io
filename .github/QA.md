# Quality Assurance Methodology

For the comprehensive review framework governing **Stages 14, 15, and deferred Stage 12**, see [`.github/REVIEW-FRAMEWORK.md`](REVIEW-FRAMEWORK.md). That document defines:
- The three mandatory review dimensions (**Scientific correctness**, **Pedagogical effectiveness**, and **Technical and interaction reliability**).
- The six non-hierarchical verification dimensions (`E1-SOURCE` through `E6-PROD`).
- The 9-field finding record schema and Test-Contract Migration Note requirement.
- Operational checklists and protocols:
  - [`.github/checklists/LAB-REVIEW-CHECKLIST.md`](checklists/LAB-REVIEW-CHECKLIST.md)
  - [`.github/checklists/CONTROL-JUSTIFICATION-AUDIT.md`](checklists/CONTROL-JUSTIFICATION-AUDIT.md)
  - [`.github/protocols/VISUAL-INSPECTION-PROTOCOL.md`](protocols/VISUAL-INSPECTION-PROTOCOL.md)
  - [`.github/protocols/LEARNER-TASK-PROTOCOL.md`](protocols/LEARNER-TASK-PROTOCOL.md)

## Automated Commit Checks

`lab-checks.yml` runs on pushes and pull requests to `main`, and weekly. It runs browser and scientific suites across Chromium, Firefox, and WebKit covering the homepage and all **49 interactive laboratory pages (50 canonical URLs)** at desktop (`1440 px`), tablet (`768 px`), and mobile (`390 px`) widths, metadata/SEO validation, Stage 7 to 11 model and visual suites, feedback and analytics integration, scientific reference and boundary checks, and accessibility checks.

`performance.yml` and the paired comparison workflows (`performance-comparison.yml`, `performance-stability.yml`) run environment-specific timing and memory checks. These measurements are comparative environment baselines, not universal device guarantees.

## Scientific Checks

Automated model suites (`tests/science-models.mjs`, `tests/stage7*-models.mjs`, `tests/stage8*-models.mjs`, `tests/stage10*-models.mjs`, and `tests/stage11-models.mjs`) assert independent numerical values, physical invariants, conservation laws, limiting cases, dimensional consistency, and explicit unit conversions. Browser checks (`tests/science-browser.mjs`) also test enabled range boundaries and reject non-finite displayed results and invalid SVG geometry.

Automated checks provide `E2-AUTO` and `E3-BROWSER` evidence only. They are never proof that scientific explanations, visualisations, or pedagogical framing are complete or misconception-free.

## Accessibility, Touch, and Visual Coverage

Automated browser checks examine control names, image alternatives, visible focus, focus exit, ARIA state transitions, text contrast estimates, clipped controls, reduced-motion behaviour, and horizontal overflow across desktop, tablet, and mobile viewports.

Multi-viewport (`1440 px`, `768 px`, `390 px`) and multi-orientation 3D screenshot workflows generate CI artifacts for review. Per [`.github/protocols/VISUAL-INSPECTION-PROTOCOL.md`](protocols/VISUAL-INSPECTION-PROTOCOL.md), screenshot **generation** and **artifact availability** are tracked separately from direct **inspection** (`E4-VISUAL`) and **findings recorded**. Automated checks and browser emulation never replace physical touch-device verification (`E5-DEVICE`), which must be recorded honestly as performed or limited.

## Privacy and Anonymity Checks

The repository Actions secret `OSC_ANONYMITY_DENYLIST` must contain newline-separated private identity strings. The scanner checks tracked source and available Git author/committer metadata without printing secret values or matched text. GitHub does not make repository secrets available to fork pull requests, so the secret scan is skipped for those runs. The public Google Form is reviewed through its responder page only; response data and its private sheet are outside this audit.

Automated scans cannot remove information from public Git history, search-engine caches, external accounts, or third-party telemetry. Repository and deployment access controls must be reviewed separately in GitHub and the hosting provider.

## Live Integrations

Browser checks verify the Cloudflare beacon configuration and continued lab operation when its host is blocked, the homepage feedback link, and each laboratory's encoded title in the prefilled form URL. Live deployment verification (`E6-PROD`) checks HTTP status and deployed assets, not scientific or pedagogical correctness.
