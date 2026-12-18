import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const OUT_DIR = path.resolve('stage10c-screenshots');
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
  await page.waitForTimeout(80);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(overflow, false, `${name} (${width}px) must not overflow horizontally`);
  if (BROWSER_NAME === 'chromium') {
    await page.screenshot({ path: path.join(OUT_DIR, `${name}-${width}.png`), fullPage: true });
  }
}

try {
  // === CHECKPOINT 10C.1: ELECTRICITY & CIRCUITS (7 labs) ===

  // 1. ohms-law.html
  await page.goto(BASE + 'ohms-law.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showFlow').isChecked(), false);
  await page.locator('#showFlow').check();
  assert.equal(await page.locator('[data-flow-arrow="true"]').count(), 5);
  assert.ok(Math.abs(Number(await page.locator('[data-power-readout]').getAttribute('data-power-readout')) - 3.6) < 1e-3);
  await snap('ohms-law', 1440);
  await snap('ohms-law', 390);
  await page.setViewportSize({ width: 1440, height: 900 });
  await setRange('v', 0);
  assert.equal(await page.locator('[data-flow-arrow="true"]').count(), 0, 'ohms-law: zero arrows at V=0');
  assert.equal(await page.locator('#direction').evaluate(e => getComputedStyle(e).visibility), 'hidden');

  // 2. resistivity.html
  await page.goto(BASE + 'resistivity.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showCompare').isChecked(), false);
  await page.locator('#showCompare').check();
  await setRange('L', 10);
  await setRange('A', 0.5);
  assert.ok(Math.abs(Number(await page.locator('[data-ratio-readout]').getAttribute('data-ratio-readout')) - 4.0) < 1e-4);
  assert.equal(await page.locator('[data-cross-section]').count(), 1);
  assert.equal(await page.locator('[data-ref-circle]').count(), 1);
  await snap('resistivity', 1440);
  await snap('resistivity', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3. potential-divider.html
  await page.goto(BASE + 'potential-divider.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showShare').isChecked(), false);
  await page.locator('#showShare').check();
  await setRange('v', 12);
  await setRange('r1', 3);
  await setRange('r2', 9);
  const pdCheck = await page.evaluate(() => {
    const b1 = document.querySelector('[data-share="v1"]');
    const b2 = document.querySelector('[data-share="v2"]');
    return {
      v1: Number(b1.dataset.volts),
      v2: Number(b2.dataset.volts),
      w1: Number(b1.getAttribute('width')),
      w2: Number(b2.getAttribute('width'))
    };
  });
  assert.ok(Math.abs(pdCheck.v1 - 3) < 1e-4 && Math.abs(pdCheck.v2 - 9) < 1e-4);
  assert.ok(Math.abs(pdCheck.w1 + pdCheck.w2 - 570) < 0.05, 'potential-divider: Kirchhoff bar widths sum to full 12 V width');
  await snap('potential-divider', 1440);
  await snap('potential-divider', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 4. potentiometer.html (all 3 tabs + hidden unknown never leaked)
  await page.goto(BASE + 'potentiometer.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showNullCue').isChecked(), false);
  await page.locator('#showNullCue').check();
  assert.equal(await page.locator('[data-null-cue="potentiometer"]').count(), 1);
  await snap('potentiometer', 1440);
  await page.click('#tab-metre');
  assert.equal(await page.locator('[data-null-cue="metre"]').count(), 1);
  const mbCueText = await page.locator('#viz').textContent();
  assert.ok(!mbCueText.includes('X = 20'), 'potentiometer: metre bridge cue must not leak hidden unknown X');
  await page.click('#tab-wheatstone');
  assert.equal(await page.locator('[data-null-cue="wheatstone-vl"]').count(), 1);
  assert.equal(await page.locator('[data-null-cue="wheatstone-vr"]').count(), 1);
  const wbCueText = await page.locator('#viz').textContent();
  assert.ok(!wbCueText.includes('X = 60'), 'potentiometer: wheatstone cue must not leak hidden unknown X');
  await snap('potentiometer-wheatstone', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 5. capacitor-rc.html
  await page.goto(BASE + 'capacitor-rc.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showTauGuides').isChecked(), false);
  await setRange('v', 10);
  await setRange('r', 10);
  await setRange('c', 200);
  await page.click('#charge');
  await page.waitForTimeout(150);
  await page.click('#pause');
  const tBefore = await page.locator('#result').textContent();
  await page.locator('#showTauGuides').check();
  assert.equal(await page.locator('#result').textContent(), tBefore, 'capacitor-rc: toggling tau guides must not reset timer');
  const vTauAttr = Number(await page.locator('[data-tau-v]').getAttribute('data-tau-v'));
  assert.ok(Math.abs(vTauAttr - 10 * (1 - Math.exp(-1))) < 1e-3, 'capacitor-rc: 1-tau charge target equals 63.21% of Vs');
  assert.ok(await page.locator('[data-tau-t]').count() >= 1);
  await snap('capacitor-rc', 1440);
  await snap('capacitor-rc', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 6. ac-rlc.html
  await page.goto(BASE + 'ac-rlc.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showPhasors').isChecked(), false);
  assert.equal(await page.locator('#phasorViz').isHidden(), true);
  await page.locator('#showPhasors').check();
  assert.equal(await page.locator('#phasorViz').isHidden(), false);
  assert.equal(await page.locator('[data-phasor="Vs"]').count(), 1);
  assert.equal(await page.locator('[data-impedance-angle]').count(), 1);
  await snap('ac-rlc', 1440);
  // Trigger explicit phasor overflow against manual #scopeV (10 V limit, 20 V RMS source)
  await setSelect('scopeV', '10');
  await setRange('v', 20);
  assert.equal(await page.locator('[data-phasor-overflow="true"]').count(), 1, 'ac-rlc: phasor overflow banner must appear when peak exceeds scopeV');
  await snap('ac-rlc', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 7. bridge-rectifier.html
  await page.goto(BASE + 'bridge-rectifier.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showPath').isChecked(), false);
  await page.locator('#showPath').check();
  assert.equal(await page.locator('[data-active-path="pos"]').count(), 1);
  assert.equal(await page.locator('[data-threshold="pos"]').count(), 1);
  assert.equal(await page.locator('[data-threshold="neg"]').count(), 1);
  // Verify marker coordinate accuracy at p=90, v=8 -> out=6.6
  const brCoords = await page.evaluate(() => {
    const mIn = document.querySelector('[data-phase-marker="in"]');
    const mOut = document.querySelector('[data-phase-marker="out"]');
    return { yIn: Number(mIn.getAttribute('cy')), yOut: Number(mOut.getAttribute('cy')) };
  });
  const yBr = val => 390 + (155 * (20 - val)) / 40;
  assert.ok(Math.abs(brCoords.yIn - yBr(8)) < 0.05, 'bridge-rectifier: input marker on curve');
  assert.ok(Math.abs(brCoords.yOut - yBr(6.6)) < 0.05, 'bridge-rectifier: output marker on curve');
  await snap('bridge-rectifier', 1440);
  await setRange('p', 270);
  assert.equal(await page.locator('[data-active-path="neg"]').count(), 1);
  await setRange('p', 0);
  assert.equal(await page.locator('[data-active-path="dead"]').count(), 1);
  await snap('bridge-rectifier', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // === CHECKPOINT 10C.2: FIELDS, WAVES & OPTICS (5 labs) ===

  // 8. electric-field.html
  await page.goto(BASE + 'electric-field.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showComponents').isChecked(), false);
  await page.locator('#showComponents').check();
  assert.ok(await page.locator('[data-component="V-Q1"]').count() >= 1);
  assert.ok(await page.locator('[data-component="V-Q2"]').count() >= 1);
  assert.ok(await page.locator('[data-component="E-Q1"]').count() >= 1);
  assert.ok(await page.locator('[data-component="E-Q2"]').count() >= 1);
  assert.equal(await page.locator('[data-probe]').count(), 2, 'electric-field: probe marker count stays 2');
  await snap('electric-field', 1440);
  await snap('electric-field', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 9. diffraction-grating.html
  await page.goto(BASE + 'diffraction-grating.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showPathDiff').isChecked(), false);
  await page.locator('#showPathDiff').check();
  assert.equal(await page.locator('#pathDiffViz').isHidden(), false);
  const dSin = Number(await page.locator('[data-dsin]').getAttribute('data-dsin'));
  assert.ok(Math.abs(dSin - 550) < 0.05, 'diffraction-grating: d sin theta_1 equals lambda');
  await snap('diffraction-grating', 1440);
  // Edge case: d < lambda (no m >= 1)
  await setRange('d', 0.5);
  await setRange('l', 700);
  assert.match(await page.locator('#pathDiffViz').textContent(), /No m >= 1 principal maximum/);
  await snap('diffraction-grating', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 10. polarization.html (all 181 SVG points + marker alignment on 2-filter and 3-filter)
  await page.goto(BASE + 'polarization.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showMalus').isChecked(), false);
  await page.locator('#showMalus').check();
  assert.equal(await page.locator('#malusGraph').isHidden(), false);
  await page.click('#three');
  const polCheck = await page.evaluate(() => {
    const pathEl = document.querySelector('[data-malus-curve="active"]');
    const marker = document.querySelector('[data-malus-marker]');
    const twoFilter = document.querySelector('[data-malus-twofilter="true"]');
    const pts = pathEl.getAttribute('d').split(/[ML]/).filter(Boolean).map(s => s.trim().split(/\s+/).map(Number));
    return {
      count: pts.length,
      pts,
      mx: Number(marker.getAttribute('cx')),
      my: Number(marker.getAttribute('cy')),
      hasTwoFilter: Boolean(twoFilter)
    };
  });
  assert.equal(polCheck.count, 181, 'polarization: Malus curve renders all 181 integer degrees');
  assert.equal(polCheck.hasTwoFilter, true, 'polarization: 2-filter comparison dashed curve shown when 3rd filter enabled');
  // Verify all 181 points against independent Malus formula for a=0, m=45, third=true, unpolarised
  const Ypol = v => 28 + 136 * (1 - v);
  for (let deg = 0; deg <= 180; deg++) {
    const exp = 0.5 * Math.cos((45 * Math.PI) / 180) ** 2 * Math.cos(((deg - 45) * Math.PI) / 180) ** 2;
    assert.ok(Math.abs(polCheck.pts[deg][1] - Ypol(exp)) < 0.05, `polarization: SVG y mismatch at ${deg} deg`);
  }
  assert.ok(Math.abs(polCheck.my - Ypol(0.125)) < 0.05, 'polarization: marker strictly on 3-filter curve at 90 deg (12.5%)');
  await snap('polarization', 1440);
  await snap('polarization', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 11. doppler.html
  await page.goto(BASE + 'doppler.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showWavelengths').isChecked(), false);
  await page.locator('#showWavelengths').check();
  const lamL = Number(await page.locator('[data-lam-left]').getAttribute('data-lam-left'));
  const lamR = Number(await page.locator('[data-lam-right]').getAttribute('data-lam-right'));
  assert.ok(Math.abs(lamL - (343 + 60) / 400) < 1e-4);
  assert.ok(Math.abs(lamR - (343 - 60) / 400) < 1e-4);
  await snap('doppler', 1440);
  await snap('doppler', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 12. pendulum.html
  await page.goto(BASE + 'pendulum.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showVectors').isChecked(), false);
  await page.waitForTimeout(150);
  await page.click('#pause');
  await page.locator('#showVectors').check();
  assert.equal(await page.locator('#showVectors').isChecked(), true);
  await snap('pendulum', 1440);
  await snap('pendulum', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // === CHECKPOINT 10C.3: THERMAL, QUANTUM, NUCLEAR & ASTROPHYSICS (4 labs) ===

  // 13. gas-laws.html
  await page.goto(BASE + 'gas-laws.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showPvCurve').isChecked(), false);
  assert.equal(await page.locator('#pvGraph').count(), 0);
  await page.locator('#showPvCurve').check();
  assert.equal(await page.locator('#pvGraph').count(), 1);
  assert.equal(await page.locator('#pvGraph').isVisible(), true);
  await setRange('temp', 250);
  await setRange('volume', 5);
  await page.click('#pinGasState');
  await setRange('temp', 500);
  const pvCheck = await page.evaluate(() => {
    const marker = document.querySelector('[data-pv-marker]');
    const refCurve = document.querySelector('[data-pv-ref="true"]');
    return {
      pVal: Number(marker.dataset.pvMarker),
      cy: Number(marker.getAttribute('cy')),
      hasRef: Boolean(refCurve)
    };
  });
  const expP = (0.2 * 8.314 * 500) / 5;
  assert.equal(pvCheck.hasRef, true);
  assert.ok(Math.abs(pvCheck.pVal - expP) < 1e-3);
  assert.ok(Math.abs(pvCheck.cy - (28 + 142 * (1 - expP / 450))) < 0.05, 'gas-laws: P-V marker strictly on isotherm');
  await snap('gas-laws', 1440);
  await snap('gas-laws', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 14. line-spectra.html
  await page.goto(BASE + 'line-spectra.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showEnergyCompare').isChecked(), false);
  await page.click('#balmer');
  assert.equal(await page.locator('#measurements tr').count(), 8);
  assert.equal(await page.locator('#energyBar').count(), 0);
  await page.locator('#showEnergyCompare').check();
  assert.equal(await page.locator('#energyBar').count(), 1);
  assert.equal(await page.locator('#energyBar').isVisible(), true);
  assert.equal(await page.locator('[data-energy-ev]').count(), 8, 'line-spectra: 8 Balmer lines on photon energy axis');
  await snap('line-spectra', 1440);
  await snap('line-spectra', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 15. nuclear-decay.html
  await page.goto(BASE + 'nuclear-decay.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showConservation').isChecked(), false);
  await page.locator('#showConservation').check();
  assert.equal(await page.locator('[data-conservation-pending="alpha"]').count(), 1);
  for (const mode of ['alpha', 'minus', 'plus', 'gamma']) {
    await setSelect('mode', mode);
    await page.click('#run');
    assert.equal(await page.locator(`[data-conservation-mode="${mode}"]`).count(), 1, `nuclear-decay: ledger rendered for ${mode}`);
  }
  await setSelect('mode', 'minus');
  await page.click('#run');
  await snap('nuclear-decay', 1440);
  await snap('nuclear-decay', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 16. hubble-law.html
  await page.goto(BASE + 'hubble-law.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showRedshiftCue').isChecked(), false);
  await page.locator('#showRedshiftCue').check();
  await setRange('H', 70);
  await setRange('noise', 0);
  for (const d of [50, 100, 200]) {
    await setRange('d', d);
    await page.click('#measure');
  }
  const hFit = Number(await page.locator('[data-hubble-fit]').getAttribute('data-hubble-fit'));
  assert.ok(Math.abs(hFit - 70) < 1e-6, `hubble-law: zero-noise OLS fit must recover 70, got ${hFit}`);
  assert.equal(await page.locator('[data-ha-obs]').count(), 1);
  await snap('hubble-law', 1440);
  await snap('hubble-law', 768);
  await snap('hubble-law', 390);

  assert.deepEqual(errors, [], `Unexpected page errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({ suite: 'stage10c-visual', browser: BROWSER_NAME, labsVerified: 16, errors: 0 }));
} finally {
  await browser.close();
}
