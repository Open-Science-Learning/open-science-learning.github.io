import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const OUT_DIR = path.resolve('stage10a-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const engines = { chromium, firefox, webkit };
const browserType = engines[BROWSER_NAME];
assert.ok(browserType, `Unknown PW_BROWSER: ${BROWSER_NAME}`);

const browser = await browserType.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.route(/cloudflareinsights|googletagmanager|google-analytics/, r => r.abort());
const errors = [];
page.on('pageerror', err => errors.push(err.message));

async function setRange(id, val) {
  await page.locator(`#${id}`).evaluate((el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, val);
}

async function setSelect(id, val) {
  await page.locator(`#${id}`).selectOption(String(val));
}

async function snap(name, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.waitForTimeout(100);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(overflow, false, `${name} (${width}px) must not overflow horizontally`);
  if (BROWSER_NAME === 'chromium') {
    await page.screenshot({ path: path.join(OUT_DIR, `${name}-${width}.png`), fullPage: false });
  }
}

try {
  // 1. radioactive-decay.html (incl. extreme small & large inputs + playback persistence)
  await page.goto(BASE + 'radioactive-decay.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#countScale').inputValue(), '250');
  assert.equal(await page.locator('#window').inputValue(), '100');
  // Extreme large N (500) on 250 scale -> must show visual + text out-of-range, no autoscaling
  await setRange('N', 500);
  await setRange('half', 1);
  assert.equal(await page.locator('#countScale').inputValue(), '250');
  assert.match(await page.locator('#result').innerText(), /exceeds 250 nuclei scale/i);
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 1);
  // Increase scale to 500 -> clears out-of-range
  await setSelect('countScale', '500');
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  // Extreme small N (20) on 50 scale + elapsed time exceeding 20 s window -> X out-of-range, no X autoscale
  await setRange('N', 20);
  await setSelect('countScale', '50');
  await setSelect('window', '20');
  await page.evaluate(() => { t = 35; remaining = life.filter(x => x > t).length; update(); });
  assert.equal(await page.locator('#window').inputValue(), '20', 'Time window must not autoscale or reset');
  assert.match(await page.locator('#result').innerText(), /exceeds 20 s window/i);
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 1);
  // Playback & reset must preserve user's selected scales
  await page.locator('#reset').click();
  assert.equal(await page.locator('#countScale').inputValue(), '50');
  assert.equal(await page.locator('#window').inputValue(), '20');
  await setSelect('countScale', '250');
  await setSelect('window', '100');
  await setRange('N', 200);
  await snap('radioactive-decay', 1440);
  await snap('radioactive-decay', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 2. rms-speed.html
  await page.goto(BASE + 'rms-speed.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#speedRange').inputValue(), '2000');
  assert.equal(await page.locator('#densityScale').inputValue(), '0.0025');
  // Cold heavy gas -> high density peak exceeds 0.0025 s/m
  await setRange('t', 100);
  await setRange('m', 44);
  assert.match(await page.locator('#result').innerText(), /Peak exceeds 0\.0025 s\/m/i);
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 1);
  await setSelect('densityScale', '0.005');
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  // Hot light gas -> RMS speed exceeds 2000 m/s
  await setRange('t', 1000);
  await setRange('m', 2);
  assert.match(await page.locator('#result').innerText(), /outside selected axis range/i);
  assert.equal(await page.locator('#densityScale').inputValue(), '0.005', 'Density scale must persist across T/M changes');
  await setSelect('speedRange', '4000');
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  await snap('rms-speed', 1440);

  // 3. energy.html
  await page.goto(BASE + 'energy.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#energyScale').inputValue(), '500');
  assert.doesNotMatch(await page.locator('#result').innerText(), /exceeds/i);
  // Large mass & height -> E = 10 * 9.81 * 30 = 2943 J > 500 J
  await setRange('mass', 10);
  await setRange('height', 30);
  assert.match(await page.locator('#result').innerText(), /exceeds 500 J bar scale/i);
  await setSelect('energyScale', '3000');
  assert.doesNotMatch(await page.locator('#result').innerText(), /exceeds/i);
  // Reset must preserve selected scale
  await page.locator('#reset').click();
  assert.equal(await page.locator('#energyScale').inputValue(), '3000');
  await snap('energy', 1440);
  await snap('energy', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 4. induction.html (incl. extreme small & large inputs + zero dynamic Y autoscaling)
  await page.goto(BASE + 'induction.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#emfScale').inputValue(), '0.5');
  // Extreme large input: 500 turns, 2x strength, 2 m/s -> peak ~2.426 V exceeds ±0.5 V
  await setRange('turns', 500);
  await setRange('strength', 2);
  await setRange('speed', 2);
  await page.evaluate(() => { frozen = true; move(0.5, 1000, 2); sample(1000, emf, true); draw(); });
  assert.equal(await page.locator('#emfScale').inputValue(), '0.5', 'EMF scale must not autoscale');
  assert.match(await page.locator('#result').innerText(), /exceeds ±0\.5 V scale/i);
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 1);
  // Increasing scale to 5 V clears indicator
  await setSelect('emfScale', '5');
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  assert.doesNotMatch(await page.locator('#result').innerText(), /exceeds/i);
  // Extreme small input: 50 turns, 0.1x strength, 0.1 m/s -> peak ~0.0061 V on ±0.05 V scale
  await page.locator('#reset').click();
  assert.equal(await page.locator('#emfScale').inputValue(), '5', 'Reset must preserve selected EMF scale');
  await setRange('turns', 50);
  await setRange('strength', 0.1);
  await setRange('speed', 0.1);
  await setSelect('emfScale', '0.05');
  await page.evaluate(() => { frozen = true; move(0.5, 2000, 0.1); sample(2000, emf, true); draw(); });
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  await snap('induction', 1440);
  await snap('induction', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 5. internal-resistance.html (tuned 10 A default + visual & text out-of-range)
  await page.goto(BASE + 'internal-resistance.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#currentRange').inputValue(), '10');
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  await setRange('e', 12);
  await setRange('r', 0.1);
  await setRange('R', 0.5);
  assert.match(await page.locator('#result').innerText(), /outside graph range/i);
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 1);
  await setSelect('currentRange', '50');
  assert.equal(await page.locator('[data-out-of-range="true"]').count(), 0);
  await snap('internal-resistance', 1440);

  // 6. uncertainties.html (incl. extreme small & large T^2 inputs + scale persistence)
  await page.goto(BASE + 'uncertainties.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#tab-advanced').click();
  assert.equal(await page.locator('#graph-y-scale').inputValue(), '10');
  await page.locator('#graph-load-demo').click();
  assert.equal(await page.locator('#pendulum-graph [data-out-of-range="true"]').count(), 0);
  // Vertical-only clipping: extreme large period 12.0 s -> T^2 = 144 s^2 > 10 s^2
  const firstPeriod = page.locator('#graph-points-body input[data-key="period"]').first();
  await firstPeriod.fill('12.000');
  await firstPeriod.dispatchEvent('change');
  assert.equal(await page.locator('#pendulum-graph [data-out-of-range="true"]').count(), 1);
  const vertStatus = await page.locator('#graph-status').innerText();
  assert.match(vertStatus, /outside 0–10 s² scale/i);
  assert.match(vertStatus, /Choose a larger T² axis scale/i);
  assert.doesNotMatch(vertStatus, /horizontal/i);
  // Switch to 150 s^2 scale -> clears out-of-range
  await setSelect('graph-y-scale', '150');
  assert.equal(await page.locator('#pendulum-graph [data-out-of-range="true"]').count(), 0);
  // Horizontal-only clipping: reload demo (L = 0.40..1.60 m, T^2 = 1.57..6.54 s^2), set Y scale 25 s^2 and zoom 2x (xSpan = 1.1 m, ySpan = 12.5 s^2)
  await page.locator('#graph-load-demo').click();
  await setSelect('graph-y-scale', '25');
  await page.locator('#graph-zoom-in').click();
  assert.equal(await page.locator('#pendulum-graph [data-out-of-range="true"]').count(), 1);
  const horizStatus = await page.locator('#graph-status').innerText();
  assert.match(horizStatus, /horizontal view/i);
  assert.match(horizStatus, /Adjust horizontal zoom\/pan or reset view/i);
  assert.doesNotMatch(horizStatus, /larger T² axis scale/i);
  // Combined horizontal + vertical clipping: switch Y scale to 2 s^2 while zoomed 2x
  await setSelect('graph-y-scale', '2');
  const bothStatus = await page.locator('#graph-status').innerText();
  assert.match(bothStatus, /Outside L .* & T²/i);
  assert.match(bothStatus, /larger T² axis scale.*horizontal zoom\/pan/i);
  // Reset zoom and verify scale persists across clear
  await page.locator('#graph-zoom-reset').click();
  assert.equal(await page.locator('#pendulum-graph [data-out-of-range="true"]').count(), 1, 'Demo points up to 6.5 s^2 must flag on 2 s^2 scale');
  await page.locator('#graph-clear').click();
  assert.equal(await page.locator('#graph-y-scale').inputValue(), '2', 'Clearing graph must preserve selected T^2 scale');
  await setSelect('graph-y-scale', '10');
  await page.locator('#graph-load-demo').click();
  await snap('uncertainties', 1440);
  await snap('uncertainties', 768);
  await snap('uncertainties', 390);

  assert.deepEqual(errors, [], `No browser runtime errors: ${errors.join(' | ')}`);
  console.log(`STAGE 10A SCALING PASS (${BROWSER_NAME}): all 6 labs + extreme-value tests verified.`);
} finally {
  await browser.close();
}
