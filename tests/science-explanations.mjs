import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const viewports = [
  { width: 1440, height: 1000 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 }
];

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://static.cloudflareinsights.com/**', route => route.abort());
    await page.goto(new URL('electric-field.html', base).href);

    const panel = page.locator('.science-explanation');
    const summary = panel.getByText('Explain the science', { exact: true });
    const body = panel.locator('.science-explanation-body');
    assert.equal(await body.isVisible(), false);
    await summary.focus();
    await page.keyboard.press('Enter');
    assert.equal(await body.isVisible(), true);

    const equations = body.locator('math[display="block"]');
    assert.equal(await equations.count(), 2);
    const layout = await body.evaluate(section => {
      const bounds = section.getBoundingClientRect();
      return {
        noOverflow: section.scrollWidth <= section.clientWidth,
        rendered: [...section.querySelectorAll('math[display="block"]')].every(math => {
          const fraction = math.querySelector('mfrac').getBoundingClientRect();
          return math.namespaceURI === 'http://www.w3.org/1998/Math/MathML' &&
            fraction.height > 25 && fraction.left >= bounds.left && fraction.right <= bounds.right;
        })
      };
    });
    assert.deepEqual(layout, { noOverflow: true, rendered: true });

    await page.keyboard.press('Space');
    assert.equal(await body.isVisible(), false);
    assert.ok(await page.locator('#fieldGraphs line').count());
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(`Science explanation pilot passed in ${engine} at three viewport sizes.`);
} finally {
  await browser.close();
}
