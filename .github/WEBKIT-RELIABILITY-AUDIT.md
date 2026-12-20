# WebKit Reliability & Network Isolation Audit (R1 to R5)

## 1. Purpose & Baseline
- **Trigger:** Two distinct WebKit failures observed during Stage 14A closure verification (Run `#50682692090` on PR #68, plus earlier intermittent WebKit/Firefox `NetworkError` occurrences):
  1. `first-law.html` intermittent runtime `NetworkError: A network error occurred.` across `tests/browser-checks.mjs` and `tests/science-browser.mjs`.
  2. `induction.html` intermittent `Pointer pause acknowledgement at 390` (`'Pause playback'` vs `'Resume playback'`) in `tests/browser-checks.mjs`.
- **Branch:** `ci/webkit-reliability` (PR #69) branched from verified `main` (`ae566411bbd7643fd0794a95f21cd4b548296ef4`). PR #68 remains open and Stage 14B remains gated until this workstream is certified and merged.

## 2. Verified Root Causes (`E1-SOURCE`)

### Root Cause 1: Uncontrolled third-party YouTube embed network requests in `first-law.html`
- `first-law.html` embeds a walkthrough video via `<iframe src="https://www.youtube-nocookie.com/embed/aHeB1KC0OcA?start=1" loading="lazy" ...>`.
- Prior Playwright suites (`tests/browser-checks.mjs` and `tests/science-browser.mjs`) only intercepted `https://static.cloudflareinsights.com/**`, leaving `youtube-nocookie.com` and downstream YouTube resources exposed to live external network fetches during automated browser tests.
- When lazy loading triggered during responsive checks or page teardown interrupted in-flight third-party embed fetches, WebKit and Firefox intermittently emitted an uncaught `pageerror: NetworkError: A network error occurred.`.

### Root Cause 2: Per-frame `<button>` child `Text` node replacement in `induction.html`
- During active playback (`#restart` -> `active = true`), `requestAnimationFrame(frame)` invokes `move()` -> `draw()` on every frame (~60 fps).
- `draw()` unconditionally assigned `$('freeze').textContent = frozen ? 'Resume playback' : 'Pause playback'` (and `$('run').textContent = ...`) on every frame even when the label text had not changed.
- Unconditional `.textContent` assignment destroys the `<button>`'s existing child `Text` node and inserts a new `Text` node every 16 ms. When a pointer activation (`pointerdown`/`mousedown`) targets the button's `Text` node and a `requestAnimationFrame` tick detaches that `Text` node before `pointerup`/`mouseup`, WebKit can drop the synthetic `click` event.

## 3. Permanent Corrections Implemented (R1 to R4)
- **R1 (Failure instrumentation) & R2 (Network isolation):** Added shared helper `tests/test-network.mjs` (`isolateThirdParty`, `attachFailureDiagnostics`) and applied it across `tests/browser-checks.mjs`, `tests/science-browser.mjs`, and `tests/webkit-reliability.mjs`. All same-origin requests run normally; third-party `document` iframes receive a clean `200 text/html` stub (preserving iframe markup, attributes, dimensions, and accessibility without `NetworkError`), third-party `script` requests receive `200` empty JS, and all blocked third-party URLs, same-origin `requestfailed` events, and page runtime errors, with the associated page URL, are captured separately.
- **R3 (Pointer reliability fix in `induction.html` + instrumented assertions):** Added `setText(id, val)` in `induction.html` so `draw()` only writes `.textContent` when the string value actually changes, preserving `<button>` child `Text` node identity across animation frames. Instrumented `tests/browser-checks.mjs` to record `pointerdown`, `pointerup`, `click`, button label, and `frozen` simulation state on failure without weakening any assertion.
- **R4 (Regression hardening):** Added `tests/webkit-reliability.mjs` wired into `.github/workflows/lab-checks.yml` across Chromium, Firefox, and WebKit:
  - Verifies `first-law.html` across `1280`, `768`, and `390 px` (third-party YouTube request isolated, zero `pageerror`s, zero failed same-origin requests, iframe markup/dimensions/accessibility and external YouTube link preserved).
  - Runs **36 consecutive WebKit pause/resume cycles** (3 at `1280 px`, 3 at `768 px`, and **30 consecutive runs at `390 px`**) plus 9 cycles each on Chromium and Firefox, asserting `Text` node stability across animation frames, full `pointerdown`/`pointerup`/`click` firing, label + `frozen` state transitions, and zero runtime errors.

## 4. Certification Evidence (R5)
- **`E1-SOURCE`:** Verified across `induction.html`, `tests/test-network.mjs`, `tests/browser-checks.mjs`, `tests/science-browser.mjs`, `tests/webkit-reliability.mjs`, and `.github/workflows/lab-checks.yml`. Zero scientific assertions removed or weakened; zero retries added.
- **`E2-AUTO`:** Local verification passed (`node --check` across all four `.mjs` files; `stage14a-models`: 53 assertions; `stage11-models`: 50,300 assertions).
- **`E3-BROWSER` (Implementation commit `99629e5423b49af1d6a937e0ff24685aacbc087d`, CI Run `#50687091488`, attempt 1):**
  - **Chromium** (Job `156405563727`): Passed (`webkit-reliability`: 9 induction runs, 102 assertions; `stage14a-browser`: 138 assertions; full `browser-checks.mjs` and 49/49 `science-browser.mjs` passed).
  - **Firefox** (Job `156405563621`): Passed (`webkit-reliability`: 9 induction runs, 102 assertions; `stage14a-browser`: 138 assertions; full `browser-checks.mjs` and 49/49 `science-browser.mjs` passed).
  - **WebKit** (Job `156405563747`): Passed (`webkit-reliability`: **36/36 consecutive induction pause/resume runs**, 318 assertions, zero failures; `stage14a-browser`: 138 assertions; full `browser-checks.mjs` including `first-law.html` and `induction.html` at `1280 / 768 / 390 px` and 49/49 `science-browser.mjs` passed on attempt 1).
- **`E4-VISUAL` (Artifact `17390542546`, `webkit-reliability-screenshots-webkit`, 6/6 PNGs inspected directly):**
  - `first-law-webkit-1280.png`, `first-law-webkit-768.png`, `first-law-webkit-390.png`: Video walkthrough container preserves its 16:9 geometry and rounded framing across all three viewports under third-party network isolation, with clean caption/link wrapping (`Watch the walkthrough on YouTube`), `Restore default settings`, and footer controls.
  - `induction-webkit-1280.png`, `induction-webkit-768.png`, `induction-webkit-390.png`: Sliders, numeric inputs, playback controls (`Pause magnet`, `Pause playback`, `Restart experiment`, `Reset position & graph`, `Clear graph`), and live EMF readout render cleanly without clipping or overlap across all three viewports.
- **`E5-DEVICE`:** Physical touch devices unavailable in this environment; browser emulation only.

## 5. Merge, Deployment & Post-Merge Certification
- **PR #69 squash-merge commit on `main`:** `6bee8792898514c0e7d43af0345aa31fcff9454a` (parent `ae566411bbd7643fd0794a95f21cd4b548296ef4`, squashed from reviewed HEAD `557fa3c1d525f38e88e2401caceaa277825e3a54`; branch `ci/webkit-reliability` deleted).
- **Pre-merge final HEAD CI (Run `#50688876203`, attempt 1):** Passed 3/3 (Chromium `156411210914`, Firefox `156411210562`, WebKit `156411210916`).
- **GitHub Pages build & deployment (Run `#50690675729`, attempt 1):** Succeeded (`build` `156417005313`, `deploy` `156417162194`, `report-build-status` `156417162189`).
- **Production verification workflow (Run `#50690676941`, attempt 1):** Succeeded (`verify` `156417004216`).
- **Post-merge three-engine regression (Run `#50690676963`, attempt 1):** Passed 3/3 (Chromium `156417004763`, Firefox `156417004871`, WebKit `156417004591`), completing 108/108 consecutive WebKit pause/resume cycles across the three attempt-1 CI runs (`#50687091488`, `#50688876203`, `#50690676963`).
- **`E6-PROD` live verification:** `https://open-science-learning.github.io/induction.html` (`HTTP 200`, `function setText(id,val)` marker live) and `https://open-science-learning.github.io/first-law.html` (`HTTP 200`, embed markup intact).
