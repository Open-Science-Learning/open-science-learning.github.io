# WebKit Reliability & Network Isolation Audit (R1 to R5)

## 1. Purpose & Baseline
- **Trigger:** Two distinct WebKit failures observed during Stage 14A closure verification (Run `#50682692090` on PR #68, plus earlier intermittent WebKit/Firefox `NetworkError` occurrences):
  1. `first-law.html` intermittent runtime `NetworkError: A network error occurred.` across `tests/browser-checks.mjs` and `tests/science-browser.mjs`.
  2. `induction.html` intermittent `Pointer pause acknowledgement at 390` (`'Pause playback'` vs `'Resume playback'`) in `tests/browser-checks.mjs`.
- **Branch:** `ci/webkit-reliability` branched from verified `main` (`ae566411bbd7643fd0794a95f21cd4b548296ef4`). PR #68 remains open and Stage 14B remains gated until this workstream is certified and merged.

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
- **R1 (Failure instrumentation) & R2 (Network isolation):** Added shared helper `tests/test-network.mjs` (`isolateThirdParty`, `attachFailureDiagnostics`) and applied it across `tests/browser-checks.mjs`, `tests/science-browser.mjs`, and `tests/webkit-reliability.mjs`. All same-origin requests run normally; third-party `document` iframes receive a clean `200 text/html` stub (preserving iframe markup, attributes, dimensions, and accessibility without `NetworkError`), third-party `script` requests receive `200` empty JS, and all blocked third-party URLs, same-origin `requestfailed` events, and frame-scoped `pageerror`s are captured separately.
- **R3 (Pointer reliability fix in `induction.html` + instrumented assertions):** Added `setText(id, val)` in `induction.html` so `draw()` only writes `.textContent` when the string value actually changes, preserving `<button>` child `Text` node identity across animation frames. Instrumented `tests/browser-checks.mjs` to record `pointerdown`, `pointerup`, `click`, button label, and `frozen` simulation state on failure without weakening any assertion.
- **R4 (Regression hardening):** Added `tests/webkit-reliability.mjs` wired into `.github/workflows/lab-checks.yml` across Chromium, Firefox, and WebKit:
  - Verifies `first-law.html` across `1280`, `768`, and `390 px` (third-party YouTube request isolated, zero `pageerror`s, zero failed same-origin requests, iframe markup/dimensions/accessibility and external YouTube link preserved).
  - Runs **36 consecutive WebKit pause/resume cycles** (3 at `1280 px`, 3 at `768 px`, and **30 consecutive runs at `390 px`**) plus 9 cycles each on Chromium and Firefox, asserting `Text` node stability across animation frames, full `pointerdown`/`pointerup`/`click` firing, label + `frozen` state transitions, and zero runtime errors.

## 4. Certification Evidence (R5)
- **`E1-SOURCE`:** Verified across `induction.html`, `tests/test-network.mjs`, `tests/browser-checks.mjs`, `tests/science-browser.mjs`, `tests/webkit-reliability.mjs`, and `.github/workflows/lab-checks.yml`. Zero scientific assertions removed or weakened.
- **`E2-AUTO`:** Syntax checks (`node --check`) and existing model suites (`stage11-models.mjs`, `stage14a-models.mjs`) verified locally.
- **`E3-BROWSER` & `E4-VISUAL`:** Pending 3-engine CI run and visual inspection of `webkit-reliability-screenshots-webkit` (`first-law.html` and `induction.html` at `1280 / 768 / 390 px`).
- **`E5-DEVICE`:** Physical touch devices unavailable in this environment; browser emulation only.
