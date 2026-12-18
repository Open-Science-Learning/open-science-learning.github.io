# Stage 10 Persistent Audit Ledger — Visual Intuition and Manual Scaling

## 1. Pre-Stage 10 Baseline (Archived 2026-12-18 NZDT, prior to any Stage 10 edits)
- **Baseline `main` commit SHA:** `d748e578a9ef01e28e874f58094a3d951faa888e` (`Formally close Stage 9 (SEO implementation and measurement) (#50)`).
- **Working branch (Batch 10A):** `stage-10a/manual-scaling` branched from `d748e578a9ef01e28e874f58094a3d951faa888e`.
- **Site-wide governing constraints preserved:**
  1. Zero autoscaling site-wide (all graph axes and energy bars controlled by explicit user dropdowns).
  2. Zero visible em dashes (`—`) in visible page HTML/JS (`og:image:alt` and `twitter:image:alt` preserved verbatim per `tests/seo-social.mjs`).
  3. Pinch-to-zoom viewport (`width=device-width,initial-scale=1`) preserved on all 50 canonical pages.
  4. Deliberate simplicity boundaries preserved (`transformers.html`, `pet-scanning.html`, `stellar-life-cycle.html`, `first-law.html` sign convention, `uncertainties.html` stopwatch steps & deferred propagation).
- **Pre-Stage 10A baseline scaling audit across the 6 target labs:**
  1. `radioactive-decay.html`: `#window` (`20`, `100`, `200`) auto-expanded X via `Math.max(n('window'), Math.ceil(t/n('window'))*n('window'))`; Y-axis hardcoded `0–500` with no scale selector and no out-of-range indicator.
  2. `rms-speed.html`: `#speedRange` (`2000`, `4000`, `9000`) controlled X-axis; Y-axis (`Probability density (s/m)`) hardcoded to `0–0.005` with no scale selector, no plot clipping, and no vertical out-of-range indicator.
  3. `energy.html`: Energy bar chart (`PE`, `KE`, `Total`) autoscaled bar height to `vals[j] / E` (Total bar always 100% full regardless of `mass` or `height`), with no fixed joule scale or out-of-range indicator.
  4. `uncertainties.html` / `uncertainties.js`: `T²` vs `L` plot hardcoded `GRAPH_Y_MAX = 9.0 s²` with no user-controlled `T²` scale dropdown and silent `<clipPath>` clipping for extreme large periods (`T > 3 s`).
  5. `induction.html`: EMF Y-axis dynamically autoscaled via `Y = nice(Math.max(0.1, peak * 1.08, ...))` on every frame/parameter change; no manual EMF scale dropdown, no plot clipping, and no out-of-range indicator.
  6. `internal-resistance.html`: Had `#currentRange` (`5`, `20` selected, `50`, `120` A), but default `20 A` left the initial `6 A` short-circuit line compressed into 30% of the axis width and lacked an on-graph visual out-of-range badge.

## 2. Stage 10A — Manual Dropdown Scaling (Zero Autoscaling)
Every scaled graph satisfies all **seven requirements**:
1. Sensible default range for the initial experiment.
2. Clearly labelled scale options with physical units.
3. No silent clipping of important data.
4. Explicit visual and text indicator whenever values fall outside the visible range.
5. Consistent behaviour when switching experimental configurations.
6. No unnecessary resetting of the user's selected scale during playback.
7. Explicit extreme-value tests (very small and very large inputs) for `uncertainties`, `induction`, and `radioactive-decay`.

### Three-Dimension Per-Lab Audit Ledger (Stage 10A)

| Lab | Scientific correctness | Pedagogical effectiveness | Technical reliability |
| :--- | :--- | :--- | :--- |
| `radioactive-decay.html` | Exponential decay curve $N(t) = N_0 2^{-t/t_{1/2}}$ and stochastic sample counts unchanged; removed dynamic X-axis auto-expansion (`xmax = n('window')`). | Default `0 to 250 nuclei` and `0 to 100 s` frame initial `N = 200` cleanly; explicit amber banner + status text warn when `N` or `t` exceeds the selected scale. | Clipped via `OSCSvg.clippedPath` + point bounds; scales persist across playback and `#reset`; extreme-value tests (`N = 20`, `N = 500`, `t = 35 s` on `20 s` window) in `tests/stage10a-scaling.mjs`. |
| `rms-speed.html` | Maxwell–Boltzmann distribution $f(v)$ and RMS speed unchanged; added manual `#densityScale` (`0.001–0.01 s/m`, default `0.0025 s/m`) alongside unit-labelled `#speedRange` (`1000–9000 m/s`, default `2000 m/s`). | Initial `300 K / 28 g/mol` peak (~`0.00197 s/m`) fills ~79% of plot height; cold heavy gas (`100 K / 44 g/mol`) and hot light gas (`1000 K / 2 g/mol`) trigger explicit visual + text range warnings. | Curve clipped cleanly via `OSCSvg.clippedPath`; selected density/speed scales persist when switching `T` and `M` or pausing particles. |
| `energy.html` | Mechanical energy $E = mgh + \frac{1}{2}mv^2$ unchanged; replaced `vals[j] / E` bar autoscaling with explicit `#energyScale` (`200–3000 J`, default `500 J`) and joule gridlines. | Doubling `mass` or `height` visibly grows the `Total`, `PE`, and `KE` bars against a fixed joule scale instead of keeping `Total` pinned at 100%; overflow bars show an amber cap + warning banner. | Canvas bar heights clamped safely to plot height; `#energyScale` persists across bouncing playback and `#reset`. |
| `uncertainties.html` / `uncertainties.js` (`v=9`) | Pendulum $T^2 = (4\pi^2/g)L$ fit and Stage 8 stopwatch resolution steps (`0.02 s` / `0.001 s` / `0.05 s`, no resolution floor, deferred propagation) untouched. | Added `#graph-y-scale` (`2–400 s²`, default `10 s²`) so students can inspect both very small $T^2$ and extreme large periods without silent clipping; out-of-range points or error bars display an amber SVG banner + status text. | Scale persists across `#graph-clear`, zoom/pan, and point edits; extreme-value tests (`T = 12 s` → `144 s²`, `2 s²` scale) in `tests/stage10a-scaling.mjs`. |
| `induction.html` | Faraday/Lenz model $\mathcal{E} = -N\,d\Phi/dt$ unchanged; eliminated dynamic `Y = nice(Math.max(...))` autoscaling in favour of manual `#emfScale` (`±0.05 V` to `±10 V`, default `±0.5 V`). | Default `±0.5 V` fits both initial (`0.121 V`) and doubled-turns challenge (`0.243 V`) on a steady axis; peak overflow displays an amber SVG badge + `#result` notice. | Trace clipped via `<clipPath id="emfClip">`; `#emfScale` persists across `#reset`, `#restart`, `#clearGraph`, and playback; extreme small (`50 turns, 0.1×, 0.1 m/s`) and large (`500 turns, 2×, 2 m/s`) tested in `tests/stage10a-scaling.mjs`. |
| `internal-resistance.html` | $I = \mathcal{E}/(R+r)$ and $V = IR$ unchanged; tuned default `#currentRange` from `20 A` to `10 A` (`5–120 A` with physical units). | Default `6 A` short-circuit line spans 60% of the horizontal axis instead of 30%; out-of-range operating points trigger both the `#result` message and an amber SVG indicator badge. | Preserves existing option values (`5`, `20`, `50`, `120`) for backward compatibility with `tests/stage4d-audit.mjs` and `tests/science-browser.mjs`. |

## 3. Stage 10A Verification Status
- **Tested implementation commit:** `6a3526657c56c8387b5bd543c251722e1501dd09` on Draft PR [#51](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/51).
- **Focused local checks:** `tests/stage10a-models.mjs`, `tests/seo-checks.py` (50 canonical URLs, 199 crawlable edges, pinch-to-zoom intact), `tests/science-models.mjs` (1,059 assertions), `tests/stage8a-models.mjs`, `tests/stage8b-models.mjs`, `tests/stage7b-models.mjs` (117 assertions), inline script syntax checks, and zero visible em dashes across all 6 labs **passed**.
- **Consolidated 3-engine CI ([Run #50262498908](https://github.com/Open-Science-Learning/open-science-learning.github.io/actions/runs/50262498908)):**
  - `browser (chromium)`: **success** (all 54 steps passed, including `tests/stage10a-models.mjs`, `tests/stage10a-scaling.mjs`, `tests/science-browser.mjs`, and Stage 4D/4E/4F/4G/7B suites).
  - `browser (webkit)`: **success** (all 54 steps passed, including `tests/stage10a-models.mjs`, `tests/stage10a-scaling.mjs`, and `tests/science-browser.mjs`).
  - `browser (firefox)`: `tests/stage10a-models.mjs`, `tests/stage10a-scaling.mjs` (all 6 Stage 10A labs + extreme-value tests), `tests/seo-checks.py`, `tests/seo-browser.mjs`, and all Stage 7B–7G / Stage 8 suites **passed**; step 35 (`tests/science-browser.mjs`) hit the pre-existing transient Firefox local-server `A network error occurred.` flake on attempts 1 and 2.
- **Actual visual screenshot inspection (artifact `17211350923`, `stage10a-screenshots-chromium`):** Inspected desktop (`1440 px`) renders for all 6 labs (`energy-1440.png`, `induction-1440.png`, `radioactive-decay-1440.png`, `rms-speed-1440.png`, `internal-resistance-1440.png`, `uncertainties-1440.png`) and mobile (`390 px`) renders (`energy-390.png`, `induction-390.png`, `radioactive-decay-390.png`, `uncertainties-390.png`). All manual scale dropdowns, physical-unit labels, fixed axes, and graphs render cleanly with zero horizontal overflow or control overlap.
- **Merge gate:** Draft PR [#51](https://github.com/Open-Science-Learning/open-science-learning.github.io/pull/51) remains gated pending user review and explicit approval.
