import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const directory = 'stage7d-screenshots';
await mkdir(directory, { recursive: true });
const viewports = [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }];
const inventory = [];

async function numeric(page, id, value) {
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
    overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    hasEmDash: document.body.innerText.includes('\u2014'),
    nanText: /\bNaN\b|undefined/.test(document.querySelector('main')?.innerText || '')
  }));
  assert.equal(layout.overflow, false, `${name} at ${width}px has no horizontal overflow`);
  assert.equal(layout.hasEmDash, false, `${name} at ${width}px has zero visible em dashes`);
  assert.equal(layout.nanText, false, `${name} at ${width}px has no NaN or undefined text`);

  const file = `${engine}-${width}-${name}.png`;
  const bytes = await page.locator('main .tool').screenshot({ path: `${directory}/${file}` });
  inventory.push({
    file,
    engine,
    width,
    name,
    sha256: createHash('sha256').update(bytes).digest('hex')
  });
}

try {
  for (const viewport of viewports) {
    const touch = viewport.width <= 768;
    const context = await browser.newContext({ viewport, hasTouch: touch, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const origin = new URL(base).origin;
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(new URL('potentiometer.html', base).href, { waitUntil: 'domcontentloaded' });
    await page.locator('.osc-nav').waitFor();

    // Tab 1: Potentiometer (preserves existing EMF null balance)
    await numeric(page, 'v', 6);
    await numeric(page, 'e', 1.5);
    await numeric(page, 'x', 25);
    assert.match(await page.locator('#result').innerText(), /Near null/);
    await audit(page, 'potentiometer-null', viewport.width);

    // Tab 2: Metre Bridge (X=20 hidden by default, R=30 -> null at 40.0 cm)
    await page.locator('#tab-metre').click();
    assert.ok(!(await page.locator('#viz').textContent()).includes('X = 20'), 'unknown X stays hidden until reveal');
    await numeric(page, 'mb-x', 20);
    assert.ok(Number(await page.locator('#viz').getAttribute('data-current-ua')) < 0, 'metre bridge negative current below null');
    await numeric(page, 'mb-x', 70);
    assert.ok(Number(await page.locator('#viz').getAttribute('data-current-ua')) > 0, 'metre bridge positive current above null');
    await numeric(page, 'mb-x', 40);
    assert.match(await page.locator('#result').innerText(), /Near null/);
    await page.locator('#mb-reveal').click();
    assert.ok((await page.locator('#viz').textContent()).includes('X = 20'), 'unknown X visible after reveal');
    await audit(page, 'metre-bridge-null', viewport.width);

    // Tab 3: Wheatstone Bridge (R1=10, R2=20, X=60 hidden -> null at R3=30)
    await page.locator('#tab-wheatstone').click();
    assert.ok(!(await page.locator('#viz').textContent()).includes('X = 60'), 'wheatstone X hidden until reveal');
    await numeric(page, 'wb-r3', 30);
    assert.match(await page.locator('#result').innerText(), /Near null/);
    await page.locator('#wb-reveal').click();
    assert.ok((await page.locator('#viz').textContent()).includes('X = 60'), 'wheatstone X visible after reveal');
    await audit(page, 'wheatstone-bridge-null', viewport.width);

    // Verify per-tab state isolation and Reset active tab
    await page.locator('#reset-tab').click();
    assert.equal(await page.locator('#wb-r3').inputValue(), '50');
    await page.locator('#tab-potentiometer').click();
    assert.equal(await page.locator('#x').inputValue(), '25', 'potentiometer tab state preserved');

    assert.deepEqual(errors, []);
    await context.close();
  }
  await writeFile(`${directory}/inventory-${engine}.json`, JSON.stringify(inventory, null, 2));
  console.log(`Stage 7D: ${inventory.length} screenshots and interactions passed in ${engine}.`);
} finally {
  await browser.close();
}
