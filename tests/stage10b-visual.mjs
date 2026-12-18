import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const OUT_DIR = path.resolve('stage10b-screenshots');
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
    await page.screenshot({ path: path.join(OUT_DIR, `${name}-${width}.png`), fullPage: false });
  }
}

try {
  // === CHECKPOINT 10B.1: MECHANICS (7 labs) ===

  // 1. forces.html — resultant force & acceleration arrows
  await page.goto(BASE + 'forces.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#showResultant');
  assert.equal(await page.locator('#showResultant').isChecked(), true);
  await snap('forces', 1440);
  await snap('forces', 390);
  await page.setViewportSize({ width: 1440, height: 900 });
  // Balanced case (net force = 0) and toggle off
  await setRange('push', 20);
  await setRange('opp', 20);
  assert.match(await page.locator('#acc').textContent(), /Net force: 0 N/);
  await page.locator('#showResultant').uncheck();
  assert.equal(await page.locator('#showResultant').isChecked(), false);

  // 2. moments.html — responsive beam tilt & lever-arm brackets
  await page.goto(BASE + 'moments.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#showBrackets');
  assert.ok(await page.locator('[data-lever-bracket]').count() >= 2, 'moments: lever-arm brackets visible');
  await setRange('w1', 80);
  const rotTransform = await page.locator('#viz g[transform^="rotate("]').first().getAttribute('transform');
  const deg = Math.abs(parseFloat(rotTransform.match(/rotate\(([-\d.]+)/)[1]));
  assert.ok(deg > 10, `moments: expected responsive tilt > 10 deg for 50 N·m imbalance, got ${deg}`);
  await snap('moments', 1440);
  await page.locator('#showBrackets').uncheck();
  assert.equal(await page.locator('[data-lever-bracket]').count(), 0, 'moments: brackets hide when unchecked');

  // 3. projectile-motion.html — ghost comparison trace
  await page.goto(BASE + 'projectile-motion.html', { waitUntil: 'domcontentloaded' });
  await setRange('angle', 30);
  await page.click('#saveGhost');
  assert.equal(await page.locator('#clearGhost').isDisabled(), false);
  assert.match(await page.locator('#ghostNote').textContent(), /30°/);
  await setRange('angle', 60);
  await snap('projectile-motion', 1440);
  await page.click('#clearGhost');
  assert.equal(await page.locator('#clearGhost').isDisabled(), true);

  // 4. motion-graphs.html — ghost comparison trace
  await page.goto(BASE + 'motion-graphs.html', { waitUntil: 'domcontentloaded' });
  await page.click('#throw');
  await page.waitForTimeout(250);
  await page.click('#pause');
  await page.click('#saveGhost');
  assert.equal(await page.locator('[data-ghost-trace]').count(), 3, 'motion-graphs: 3 ghost traces across h, v, a');
  await snap('motion-graphs', 1440);
  await page.click('#clearGhost');
  assert.equal(await page.locator('[data-ghost-trace]').count(), 0);

  // 5. momentum-2d.html — momentum vectors & Total row
  await page.goto(BASE + 'momentum-2d.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#showVectors');
  assert.ok(await page.locator('[data-momentum-vector]').count() >= 2, 'momentum-2d: momentum vectors visible');
  const tableText = await page.locator('#components tfoot').textContent();
  assert.match(tableText, /Total/, 'momentum-2d: Total row present');
  await snap('momentum-2d', 1440);
  await page.locator('#showVectors').uncheck();
  assert.equal(await page.locator('[data-momentum-vector]').count(), 0);

  // 6. density-upthrust.html — submerged bracket fix & weight line
  await page.goto(BASE + 'density-upthrust.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#show-weight-line');
  assert.equal(await page.locator('[data-submerged-bracket="true"]').count(), 1);
  assert.equal(await page.locator('[data-weight-line="true"]').count(), 1);
  await snap('density-upthrust', 1440);
  // Zero immersion depth in held mode: submerged bracket must be guarded (hidden)
  await setSelect('buoyancy-mode', 'held');
  await setRange('depth', 0);
  assert.equal(await page.locator('[data-submerged-bracket="true"]').count(), 0, 'density-upthrust: bracket guarded at d=0');
  // Sinking block (object density > fluid density): weight overflow badge instead of autoscaling
  await setSelect('buoyancy-mode', 'free');
  await setRange('object-density', 1800);
  assert.equal(await page.locator('[data-weight-line="overflow"]').count(), 1);

  // 7. collisions.html — zero-length arrow guard
  await page.goto(BASE + 'collisions.html', { waitUntil: 'domcontentloaded' });
  await setRange('u2', 0);
  await snap('collisions', 1440);

  // === CHECKPOINT 10B.2: WAVES (6 labs) ===

  // 8. damping.html — ghost comparison trace
  await page.goto(BASE + 'damping.html', { waitUntil: 'domcontentloaded' });
  await page.click('#saveGhost');
  await page.click('#critical');
  assert.equal(await page.locator('[data-ghost-trace="true"]').count(), 1);
  await snap('damping', 1440);
  await page.click('#clearGhost');
  assert.equal(await page.locator('[data-ghost-trace="true"]').count(), 0);

  // 9. driven-resonance.html — ghost comparison trace
  await page.goto(BASE + 'driven-resonance.html', { waitUntil: 'domcontentloaded' });
  await page.click('#saveGhost');
  await setRange('z', 0.45);
  assert.equal(await page.locator('[data-ghost-trace="true"]').count(), 1);
  await snap('driven-resonance', 1440);
  await page.click('#clearGhost');
  assert.equal(await page.locator('[data-ghost-trace="true"]').count(), 0);

  // 10. wave-explorer.html — oscillating medium particle & wavelength caliper
  await page.goto(BASE + 'wave-explorer.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showParticle').isChecked(), true);
  assert.equal(await page.locator('#showCaliper').isChecked(), true);
  await snap('wave-explorer', 1440);
  await snap('wave-explorer', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 11. interference.html — pointwise sum probe
  await page.goto(BASE + 'interference.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showProbe').isChecked(), true);
  await setRange('probeX', 3.5);
  assert.match(await page.locator('#probeXo').textContent(), /3\.5 m/);
  await snap('interference', 1440);

  // 12. standing-waves.html — counter-propagating toggle
  await page.goto(BASE + 'standing-waves.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#showComponents').isChecked(), false);
  await page.locator('#showComponents').check();
  const swPaths = await page.evaluate(() => {
    const parseY = sel => document.querySelector(sel).getAttribute('d').split(/[ML]/).filter(Boolean).map(pt => Number(pt.trim().split(/\s+/)[1]));
    return { str: parseY('#string'), fwd: parseY('#waveForward'), bwd: parseY('#waveBackward') };
  });
  assert.equal(swPaths.fwd.length, 321, 'standing-waves: forward wave path has 321 samples');
  assert.equal(swPaths.bwd.length, 321, 'standing-waves: backward wave path has 321 samples');
  assert.equal(swPaths.str.length, 321, 'standing-waves: string path has 321 samples');
  for (let idx = 0; idx < 321; idx++) {
    const yStr = 155 - swPaths.str[idx];
    const ySum = (155 - swPaths.fwd[idx]) + (155 - swPaths.bwd[idx]);
    assert.ok(Math.abs(ySum - yStr) < 0.05, `standing-waves: fwd + bwd must match string at sample ${idx} (diff=${Math.abs(ySum - yStr).toFixed(4)} px)`);
  }
  await snap('standing-waves', 1440);

  // 13. acoustic-impedance.html — animated pulse-echo + 3-layer gel option
  await page.goto(BASE + 'acoustic-impedance.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#gelLayer').check();
  const acViz = await page.locator('#viz').textContent();
  assert.match(acViz, /Coupling gel/);
  assert.match(acViz, /primary pass only/);
  const acRes = await page.locator('#result').textContent();
  assert.match(acRes, /27\.07%/, 'acoustic-impedance: 3-layer incoherent R should be 27.07% for default tissue-bone');
  assert.match(acRes, /72\.93%/, 'acoustic-impedance: 3-layer incoherent T should be 72.93% for default tissue-bone');
  // Verify two-medium markers stay strictly on base curves and separate gel markers sit on gel curves
  const markerCoords = await page.evaluate(() => {
    const readCy = sel => Number(document.querySelector(sel)?.getAttribute('cy'));
    return {
      baseR: readCy('[data-graph-marker="base-R"]'),
      baseT: readCy('[data-graph-marker="base-T"]'),
      gelR: readCy('[data-graph-marker="gel-R"]'),
      gelT: readCy('[data-graph-marker="gel-T"]'),
      gelCurves: document.querySelectorAll('[data-graph-curve^="gel-"]').length
    };
  });
  const z1d = 1.5e6, z2d = 8e6, rBase = ((z2d - z1d) / (z2d + z1d)) ** 2, tBase = 1 - rBase;
  const zg = Math.sqrt(z1d * z2d), r1g = ((zg - z1d) / (zg + z1d)) ** 2, r2g = ((z2d - zg) / (z2d + zg)) ** 2;
  const tGel = ((1 - r1g) * (1 - r2g)) / (1 - r1g * r2g), rGel = 1 - tGel;
  const yOf = val => 225 - 190 * val;
  assert.equal(markerCoords.gelCurves, 2, 'acoustic-impedance: separate dashed gel curves must be rendered when gel is enabled');
  assert.ok(Math.abs(markerCoords.baseR - yOf(rBase)) < 0.5, 'base-R marker must remain on two-medium R curve');
  assert.ok(Math.abs(markerCoords.baseT - yOf(tBase)) < 0.5, 'base-T marker must remain on two-medium T curve');
  assert.ok(Math.abs(markerCoords.gelR - yOf(rGel)) < 0.5, 'gel-R marker must sit on gel R curve');
  assert.ok(Math.abs(markerCoords.gelT - yOf(tGel)) < 0.5, 'gel-T marker must sit on gel T curve');
  await page.click('#sendPulse');
  await page.waitForTimeout(120);
  assert.ok(await page.locator('[data-pulse-packet="true"]').count() >= 1, 'acoustic-impedance: pulse packet animates');
  await snap('acoustic-impedance', 1440);
  await snap('acoustic-impedance', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // === CHECKPOINT 10B.3: OPTICS (3 labs) ===

  // 14. double-slit.html — dashed diffraction envelope & perceptual gamma
  await page.goto(BASE + 'double-slit.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('[data-diffraction-envelope="true"]').count(), 1);
  await snap('double-slit', 1440);
  await page.locator('#showEnvelope').uncheck();
  assert.equal(await page.locator('[data-diffraction-envelope="true"]').count(), 0);
  await page.locator('#perceptualGamma').uncheck();
  assert.equal(await page.locator('#perceptualGamma').isChecked(), false);

  // 15. refraction.html — Retina DPR scaling + Fresnel-scaled reflected ray
  await page.goto(BASE + 'refraction.html', { waitUntil: 'domcontentloaded' });
  const refCanvasW = await page.locator('#plot').evaluate(el => el.width);
  assert.ok(refCanvasW >= 1440, `refraction: expected Retina DPR width >= 1440, got ${refCanvasW}`);
  assert.equal(await page.locator('#fresnelScale').isChecked(), true);
  await snap('refraction', 1440);
  await snap('refraction', 390);
  await page.setViewportSize({ width: 1440, height: 900 });

  // 16. lenses.html — Retina DPR scaling + 3rd principal ray & virtual focal back-extension
  await page.goto(BASE + 'lenses.html', { waitUntil: 'domcontentloaded' });
  const lensCanvasW = await page.locator('#plot').evaluate(el => el.width);
  assert.ok(lensCanvasW >= 2000, `lenses: expected Retina DPR width >= 2000, got ${lensCanvasW}`);
  assert.equal(await page.locator('#showThirdRay').isChecked(), true);
  await snap('lenses', 1440);
  // Diverging lens virtual focal back-extension
  await setSelect('kind', '-1');
  await snap('lenses-diverging', 1440);
  await snap('lenses-diverging', 768);
  await snap('lenses-diverging', 390);

  assert.deepEqual(errors, [], `Unexpected page errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({ suite: 'stage10b-visual', browser: BROWSER_NAME, labsVerified: 16, errors: 0 }));
} finally {
  await browser.close();
}
