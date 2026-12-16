import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const directory = 'stage7c-screenshots';
await mkdir(directory, { recursive: true });
const viewports = [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }];
const inventory = [];

async function open(page, slug) {
  await page.goto(new URL(slug + '.html', base).href, { waitUntil: 'domcontentloaded' });
  await page.locator('.osc-nav').waitFor();
}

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

    // 1. Thermal Transfer (zero equations, conduction compare, convection, radiation)
    await open(page, 'thermal-transfer');
    assert.equal(await page.locator('math').count(), 0, 'thermal-transfer must have zero equations');
    assert.equal(await page.locator('#playback').inputValue(), '0.5', 'thermal-transfer defaults to 0.5x speed');
    assert.match(await page.locator('#heat-temp-label').innerText(), /\d+\s*K/, 'thermal-transfer shows absolute temperature in K');
    await page.locator('#step').click();
    await audit(page, 'thermal-conduction', viewport.width);

    await page.locator('#tab-convection').click();
    await page.locator('#step').click();
    await audit(page, 'thermal-convection-bottom', viewport.width);

    await page.locator('#heater-pos').selectOption('top');
    await page.locator('#step').click();
    await audit(page, 'thermal-convection-top', viewport.width);

    await page.locator('#tab-radiation').click();
    await page.locator('#step').click();
    await audit(page, 'thermal-radiation', viewport.width);

    // 2. Transformers (AC step-up, AC step-down, DC steady-state 0 V)
    await open(page, 'transformers');
    assert.equal(await page.locator('#transformer-wave').count(), 0, 'transformers has no waveform graph');
    assert.equal(await page.locator('#transformer-scene').getAttribute('data-vs-rms'), '12.0000');
    await audit(page, 'transformers-step-up', viewport.width);

    await numeric(page, 'np', 400);
    await numeric(page, 'ns', 100);
    await numeric(page, 'vp', 12);
    assert.equal(await page.locator('#transformer-scene').getAttribute('data-vs-rms'), '3.0000');
    await audit(page, 'transformers-step-down', viewport.width);

    await page.locator('#supply-mode').selectOption('dc');
    assert.equal(await page.locator('#transformer-scene').getAttribute('data-vs-rms'), '0.0000');
    await audit(page, 'transformers-dc', viewport.width);

    assert.deepEqual(errors, []);
    await context.close();
  }
  await writeFile(`${directory}/inventory-${engine}.json`, JSON.stringify(inventory, null, 2));
  console.log(`Stage 7C: ${inventory.length} screenshots and interactions passed in ${engine}.`);
} finally {
  await browser.close();
}
