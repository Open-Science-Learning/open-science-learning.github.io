# Open Science Learning

Open Science Learning is a free collection of 43 interactive science laboratories for learners and educators. The project is hosted by the Open-Science-Learning organisation.

Website: <https://open-science-learning.github.io/>

## Development and tests

The site is a static website with no build step. Serve this directory over HTTP, install Playwright, then run `node tests/browser-checks.mjs`, `node tests/science-browser.mjs`, and `node tests/accessibility-browser.mjs`. Set `PW_BROWSER` to `chromium`, `firefox`, or `webkit` to select a browser. GitHub Actions runs the suites on all three engines for pushes and pull requests. A weekly performance baseline is recorded separately. See [.github/QA.md](.github/QA.md) for coverage and limitations.

The repository Actions secret `OSC_ANONYMITY_DENYLIST` is required for the private-string scan. Set it to newline-separated identity terms; values and matched text are never printed in logs. Fork pull requests cannot access repository secrets, so that scan is skipped for those runs.

## Licensing

Software source and simulation engines are licensed under AGPL-3.0-only. Original educational content, including explanations and investigation prompts, is licensed under CC BY-NC-SA 4.0. The project name, logo and branding are excluded from these licence grants. See [LICENSING.md](LICENSING.md) for details and third-party notices.
