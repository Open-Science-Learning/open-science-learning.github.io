import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const dir = 'stage7e-screenshots';
await mkdir(dir, { recursive: true });
const viewports = [
  { width: 1440, height: 1000 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const inventory = [];

async function setVal(page, id, value) {
  await page.evaluate(({ id, value }) => {
    const el = document.getElementById(id);
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, { id, value });
  assert.equal(await page.locator('#' + id).inputValue(), String(value));
}

async function audit(page, name, width) {
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    bodyText: document.body.innerText,
    viewportMeta: document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '',
    btnTouchAction: getComputedStyle(document.querySelector('#event')).touchAction,
  }));
  assert.ok(layout.overflow <= 1, `${engine} ${name} ${width} horizontal overflow: ${layout.overflow}`);
  assert.equal(layout.bodyText.includes('—'), false, `${engine} ${name} ${width} contains visible em dash`);
  assert.equal(/user-scalable\s*=\s*no/i.test(layout.viewportMeta), false, 'viewport must not disable user zoom');
  assert.equal(/maximum-scale\s*=\s*1/i.test(layout.viewportMeta), false, 'viewport must not cap maximum scale at 1');
  assert.equal(layout.btnTouchAction, 'manipulation', 'buttons should keep touch-action: manipulation');
  const file = `${dir}/pet-${engine}-${width}-${name}.png`;
  await page.screenshot({ path: file, fullPage: true });
  inventory.push({ engine, width, name, file });
}

try {
  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: vp });
    await page.route('**/*', r => new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(base + 'pet-scanning.html', { waitUntil: 'networkidle' });

    // Default state: ground truth overlay unchecked, zero detections
    assert.equal(await page.locator('#showTruth').isChecked(), false);
    assert.match(await page.locator('#result').innerText(), /Total coincidences: 0/);
    assert.equal(await page.locator('#bpMax').innerText(), '0 LORs');
    assert.equal(await page.locator('#hotspot2Controls').isHidden(), true);

    // Collect single event and verify ring radius contract
    await page.locator('#event').click();
    assert.match(await page.locator('#result').innerText(), /Total coincidences: 1 · Displayed lines: 1/);
    const radiiOk = await page.evaluate(() =>
      window.events.every(q => Math.abs(Math.hypot(q[0], q[1]) - 165) < 1e-8 && Math.abs(Math.hypot(q[2], q[3]) - 165) < 1e-8)
    );
    assert.equal(radiiOk, true);

    // Batch collect 500 events with single hotspot
    await setVal(page, 'batchCount', 500);
    await page.locator('#collectBatch').click();
    assert.match(await page.locator('#result').innerText(), /Total coincidences: 501 · Displayed lines: 160/);
    assert.notEqual(await page.locator('#bpMax').innerText(), '0 LORs');

    if (vp.width === 1440 || vp.width === 390) {
      await audit(page, 'single-hidden-truth', vp.width);
    }

    // Reproducibility check: same seed -> identical random/scatter split
    await setVal(page, 'hotspotMode', 'two');
    assert.equal(await page.locator('#hotspot2Controls').isVisible(), true);
    await setVal(page, 'scatter', 0.25);
    await setVal(page, 'detectors', 64);
    await setVal(page, 'gridSize', 96);
    await setVal(page, 'batchCount', 800);
    await setVal(page, 'seed', 777);
    await page.locator('#collectBatch').click();
    const res1 = await page.locator('#result').innerText();
    const m1 = res1.match(/True: (\d+) · Random\/scatter: (\d+)/);
    assert.ok(m1, `Expected True / Random counts in: ${res1}`);
    assert.equal(Number(m1[1]) + Number(m1[2]), 800);
    assert.ok(Number(m1[2]) > 50, `Expected non-trivial random/scatter count, got ${m1[2]}`);

    await page.locator('#reset').click();
    await page.locator('#collectBatch').click();
    const res2 = await page.locator('#result').innerText();
    assert.equal(res2, res1, 'Same seed must reproduce identical counts');

    // Toggle truth overlay on and open explanation
    await page.locator('#showTruth').check();
    if (vp.width === 1440) {
      await page.locator('details.science-explanation summary').click();
    }
    await audit(page, 'two-hotspots-overlay', vp.width);

    assert.equal(errors.length, 0, `${engine} ${vp.width} console/page errors: ${errors.join(' | ')}`);
    await page.close();
  }
} finally {
  await browser.close();
}

await writeFile(dir + `/manifest-${engine}.json`, JSON.stringify({ engine, count: inventory.length, inventory }, null, 2));
console.log(`stage7e-browser passed (${engine}, ${inventory.length} screenshots)`);
