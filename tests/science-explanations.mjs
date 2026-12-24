import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const context = await browser.newContext({ serviceWorkers: 'block' });
const origin = new URL(base).origin;
await context.route('**/*', route => {
  return new URL(route.request().url()).origin === origin ? route.continue() : route.abort();
});
const viewports = [
  { width: 1440, height: 1000 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 }
];

const screenshots = process.env.OSC_EXPLANATION_SCREENSHOTS;
const inventory = [];
const failures = [];

async function checkExplanation(lab, viewport) {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL(lab + '.html', base).href);

  const panel = page.locator('.science-explanation');
  const summary = panel.getByText('Explain the science', { exact: true });
  const body = panel.locator('.science-explanation-body');
  assert.equal(await body.isVisible(), false);
  await summary.focus();
  await page.keyboard.press('Enter');
  assert.equal(await body.isVisible(), true);

  const equations = body.locator('math[display="block"]');
  if (lab === 'thermal-transfer') {
    assert.equal(await body.locator('math').count(), 0, 'thermal-transfer must have zero equations');
  } else {
    assert.ok(await equations.count(), lab + ' must have a display equation');
  }
  const layout = await body.evaluate(section => {
    const bounds = section.getBoundingClientRect();
    return {
      noOverflow: section.scrollWidth <= section.clientWidth,
      rendered: [...section.querySelectorAll('math[display="block"]')].every(math => {
        const equation = math.getBoundingClientRect();
        return math.namespaceURI === 'http://www.w3.org/1998/Math/MathML' &&
          equation.height > 0 && parseFloat(getComputedStyle(math).fontSize) >= 18 &&
          equation.left >= bounds.left - 1 && equation.right <= bounds.right + 1;
      })
    };
  });
  if (!layout.noOverflow || !layout.rendered) {
    failures.push({ lab, viewport, ...layout });
  }
  if (screenshots) {
    const filename = `${engine}-${viewport.width}-${lab}.png`;
    const bytes = await panel.screenshot({ path: `${screenshots}/${filename}` });
    inventory.push({
      lab, viewport, filename,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      visualInspection: 'pending'
    });
  }

  await page.keyboard.press('Space');
  assert.equal(await body.isVisible(), false);
  if (lab === 'electric-field') assert.ok(await page.locator('#fieldGraphs line').count());
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  const catalogue = await context.newPage();
  await catalogue.goto(base, { waitUntil: 'domcontentloaded' });
  const laboratories = [...new Set(await catalogue.locator('a.tile').evaluateAll(tiles =>
    tiles.map(tile => new URL(tile.href).pathname.split('/').pop().replace(/\.html$/, ''))
  ))];
  await catalogue.close();
  assert.equal(laboratories.length, 49);
  assert.equal(new Set(laboratories).size, 49);
  for (const lab of laboratories) {
    for (const viewport of viewports) await checkExplanation(lab, viewport);
  }
  if (screenshots) {
    await writeFile(`${screenshots}/inventory-${engine}.json`, JSON.stringify({
      revision: process.env.OSC_EXPLANATION_REVISION ?? null, engine, screenshots: inventory
    }, null, 2));
  }
  assert.deepEqual(failures, [], 'Explanation layout failures');
  console.log(`${laboratories.length} science explanations passed in ${engine} at three viewport sizes.`);
} finally {
  await browser.close();
}
