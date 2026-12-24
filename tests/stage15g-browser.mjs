import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const SHOT_DIR = process.env.STAGE15G_SHOT_DIR || '';
const browserType = { chromium, firefox, webkit }[BROWSER_NAME];
if (!browserType) throw new Error(`Unsupported PW_BROWSER=${BROWSER_NAME}`);
if (SHOT_DIR && BROWSER_NAME === 'chromium') mkdirSync(SHOT_DIR, { recursive: true });

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}

function relLum(hex) {
  const v = hex.replace('#', '');
  const rgb = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255).map(c =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a, b) {
  const la = relLum(a), lb = relLum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

async function setRange(page, id, val) {
  await page.locator(`#${id}`).evaluate((el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, val);
}

async function snap(page, name) {
  if (SHOT_DIR && BROWSER_NAME === 'chromium') {
    await page.screenshot({ path: join(SHOT_DIR, `${name}.png`), fullPage: false });
  }
}

const browser = await browserType.launch();
try {
  // =========================================================================
  // 1. diffraction-grating.html
  // =========================================================================
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await ctx.newPage();
  const dgErrors = [];
  page.on('pageerror', e => dgErrors.push(String(e)));

  await page.goto(BASE + 'diffraction-grating.html', { waitUntil: 'domcontentloaded' });
  check(dgErrors.length === 0, `diffraction-grating: no page errors (${dgErrors.join('; ')})`);

  // Default state: d = 1.50 um, a = 0.40 um (d/a = 3.75 non-integer), lambda = 550 nm
  const defState = await page.evaluate(() => {
    const ao = document.getElementById('ao');
    const envCurve = document.querySelector('#graph [data-envelope-curve="true"]');
    const screenEnv = document.querySelector('#viz [data-screen-envelope="true"]');
    const gOrders = [...document.querySelectorAll('#graph [data-graph-order]')].map(el => ({
      m: Number(el.dataset.graphOrder),
      relI: Number(el.dataset.relIntensity),
      missing: el.dataset.missing === 'true'
    }));
    const sOrders = [...document.querySelectorAll('#viz [data-screen-order]')].map(el => ({
      m: Number(el.dataset.screenOrder),
      relI: Number(el.dataset.relIntensity),
      missing: el.dataset.missing === 'true',
      opacity: Number(el.getAttribute('stroke-opacity') || 1)
    }));
    const modelOrders = window.OSCModels.diffractionOrders(1500, 550).map(o => ({
      m: o.m,
      relI: window.OSCModels.gratingEnvelope(400, o.theta, 550)
    }));
    return {
      aoText: ao.textContent,
      effA: ao.dataset.effectiveA,
      clamped: ao.dataset.clamped,
      hasEnvCurve: !!envCurve,
      hasScreenEnv: !!screenEnv,
      gOrders,
      sOrders,
      modelOrders,
      challenge: document.querySelector('.challenge').textContent
    };
  });

  check(defState.aoText === '0.40 µm' && defState.effA === '0.4000' && defState.clamped === 'false', 'dg: default slit width readout');
  check(defState.hasEnvCurve && defState.hasScreenEnv, 'dg: envelope curve rendered on graph and screen by default');
  check(defState.challenge.includes('Keep wavelength fixed'), 'dg: challenge contract preserved');
  check(defState.gOrders.length === defState.modelOrders.length, 'dg: graph orders match model count');
  check(defState.sOrders.length === defState.modelOrders.length, 'dg: screen orders match model count');

  for (let i = 0; i < defState.modelOrders.length; i++) {
    const mo = defState.modelOrders[i];
    const go = defState.gOrders[i];
    const so = defState.sOrders[i];
    check(go.m === mo.m && so.m === mo.m, `dg: order index matches at m=${mo.m}`);
    check(Math.abs(go.relI - mo.relI) < 1e-4, `dg: graph intensity matches model at m=${mo.m}`);
    check(Math.abs(so.relI - mo.relI) < 1e-4, `dg: screen intensity matches model at m=${mo.m}`);
    check(!go.missing && !so.missing, `dg: non-integer d/a=3.75 does not falsely suppress m=${mo.m}`);
  }
  const s0 = defState.sOrders.find(o => o.m === 0);
  const s1 = defState.sOrders.find(o => o.m === 1);
  const s2 = defState.sOrders.find(o => o.m === 2);
  check(Math.abs(s0.relI - 1) < 1e-6, 'dg: central order m=0 has I_rel = 1');
  check(s0.opacity > s1.opacity && s1.opacity > s2.opacity, 'dg: screen opacity decreases monotonically with envelope-weighted intensity');
  // F15G-6: verify proportionate rendered opacity (zero visibility floor) for strong orders m=0, 1, 2
  const strongOp = await page.evaluate(() => {
    const pick = m => {
      const s = document.querySelector(`#viz [data-screen-order="${m}"]`);
      const d = document.querySelector(`#setup [data-setup-order="${m}"]`);
      const r = document.querySelector(`#setup [data-setup-ray="${m}"]`);
      const t = document.querySelector(`#viz [data-screen-tick="${m}"]`);
      return {
        relI: Number(s.dataset.relIntensity),
        screenOp: Number(s.getAttribute('stroke-opacity')),
        dotOp: Number(d.getAttribute('fill-opacity')),
        rayOp: Number(r.getAttribute('stroke-opacity')),
        hasTick: Boolean(t)
      };
    };
    return [0, 1, 2].map(pick);
  });
  for (let idx = 0; idx < strongOp.length; idx++) {
    const o = strongOp[idx];
    check(o.hasTick, `dg (F15G-6): neutral position tick exists for m=${idx}`);
    check(Math.abs(o.screenOp - o.relI) < 1e-3 && Math.abs(o.dotOp - o.relI) < 1e-3 && Math.abs(o.rayOp - o.relI) < 1e-3, `dg (F15G-6): m=${idx} screen/setup opacities match relI proportionately (got ${o.screenOp}, ${o.dotOp}, ${o.rayOp} vs ${o.relI})`);
  }
  await snap(page, 'diffraction-grating-1440');

  // Exact missing-order test: d = 1.50 um, a = 0.50 um (d/a = 3 integer), lambda = 500 nm
  await setRange(page, 'd', 1.5);
  await setRange(page, 'a', 0.5);
  await setRange(page, 'l', 500);
  const missState = await page.evaluate(() => {
    const gOrders = [...document.querySelectorAll('#graph [data-graph-order]')].map(el => ({
      m: Number(el.dataset.graphOrder),
      relI: Number(el.dataset.relIntensity),
      missing: el.dataset.missing === 'true'
    }));
    const sOrders = [...document.querySelectorAll('#viz [data-screen-order]')].map(el => ({
      m: Number(el.dataset.screenOrder),
      relI: Number(el.dataset.relIntensity),
      missing: el.dataset.missing === 'true'
    }));
    const rows = [...document.querySelectorAll('#orders tr')].map(tr => ({
      m: Number(tr.dataset.orderM),
      missing: tr.dataset.missing === 'true',
      cells: [...tr.querySelectorAll('td')].map(td => td.textContent)
    }));
    return { gOrders, sOrders, rows, result: document.getElementById('result').textContent };
  });

  for (const m of [-3, 3]) {
    const go = missState.gOrders.find(o => o.m === m);
    const so = missState.sOrders.find(o => o.m === m);
    check(go && go.missing && go.relI < 1e-4, `dg: missing order m=${m} suppressed on graph`);
    check(so && so.missing && so.relI < 1e-4, `dg: missing order m=${m} suppressed on screen`);
  }
  for (const m of [-2, -1, 0, 1, 2]) {
    const go = missState.gOrders.find(o => o.m === m);
    const so = missState.sOrders.find(o => o.m === m);
    check(go && !go.missing && go.relI > 0.15, `dg: non-missing order m=${m} preserved on graph`);
    check(so && !so.missing && so.relI > 0.15, `dg: non-missing order m=${m} preserved on screen`);
  }
  const row3 = missState.rows.find(r => r.m === 3);
  check(row3 && row3.missing && row3.cells[2] === '0.00 (missing)', 'dg: orders table marks m=3 as 0.00 (missing)');
  check(/Maximum order: 3/.test(missState.result), 'dg: result keeps Maximum order contract');
  await snap(page, 'diffraction-grating-1440-missing');

  // F15G-5 regression: near-zero nonzero order (d = 2.95 um, a = 1.00 um, lambda = 400 nm, m = ±3)
  // sin(theta) = 1200/2950, beta = (60/59)*pi, I_rel ~= 0.0002775 -> MUST NOT be classified as missing
  await setRange(page, 'd', 2.95);
  await setRange(page, 'a', 1.0);
  await setRange(page, 'l', 400);
  const weakState = await page.evaluate(() => {
    const g3 = document.querySelector('#graph [data-graph-order="3"]');
    const gm3 = document.querySelector('#graph [data-graph-order="-3"]');
    const s3 = document.querySelector('#viz [data-screen-order="3"]');
    const r3 = document.querySelector('#orders tr[data-order-m="3"]');
    return {
      g3Missing: g3 ? g3.dataset.missing === 'true' : null,
      gm3Missing: gm3 ? gm3.dataset.missing === 'true' : null,
      s3Missing: s3 ? s3.dataset.missing === 'true' : null,
      r3Missing: r3 ? r3.dataset.missing === 'true' : null,
      g3RelI: g3 ? Number(g3.dataset.relIntensity) : null,
      s3RelI: s3 ? Number(s3.dataset.relIntensity) : null,
      r3RelI: r3 ? Number(r3.dataset.orderIntensity) : null,
      r3Cell: r3 ? r3.children[2].textContent : '',
      result: document.getElementById('result').textContent
    };
  });
  check(weakState.g3Missing === false && weakState.gm3Missing === false && weakState.s3Missing === false && weakState.r3Missing === false, 'dg (F15G-5): d=2.95, a=1.00, lambda=400 m=±3 stays non-missing in graph, screen, and table');
  check(Math.abs(weakState.g3RelI - 0.0002775) < 1e-5 && Math.abs(weakState.s3RelI - 0.0002775) < 1e-5 && Math.abs(weakState.r3RelI - 0.0002775) < 1e-5, `dg (F15G-5): m=3 relative intensity is ~0.0002775 (got ${weakState.g3RelI})`);
  check(weakState.r3Cell === '0.0003' && !/missing/i.test(weakState.r3Cell), `dg (F15G-5): table displays nonzero formatted value for weak order (got "${weakState.r3Cell}")`);
  check(!/suppressed by envelope/i.test(weakState.result), `dg (F15G-5): result does not claim weak order is suppressed (${weakState.result})`);
  // F15G-6: weak order rendered opacity must be proportionate to relI (~0.0003) with zero visibility floor, plus separate neutral tick
  const weakOp = await page.evaluate(() => {
    const s3 = document.querySelector('#viz [data-screen-order="3"]');
    const t3 = document.querySelector('#viz [data-screen-tick="3"]');
    const d3 = document.querySelector('#setup [data-setup-order="3"]');
    const r3 = document.querySelector('#setup [data-setup-ray="3"]');
    return {
      s3Op: s3 ? Number(s3.getAttribute('stroke-opacity')) : null,
      d3Op: d3 ? Number(d3.getAttribute('fill-opacity')) : null,
      r3Op: r3 ? Number(r3.getAttribute('stroke-opacity')) : null,
      hasTick: Boolean(t3)
    };
  });
  check(weakOp.hasTick, 'dg (F15G-6): separate neutral position tick exists for weak order m=3');
  check(Math.abs(weakOp.s3Op - weakState.s3RelI) < 1e-3 && weakOp.s3Op < 0.001, `dg (F15G-6): weak order screen stroke-opacity is proportionate with no floor (got ${weakOp.s3Op} vs ${weakState.s3RelI})`);
  check(Math.abs(weakOp.d3Op - weakState.s3RelI) < 1e-3 && weakOp.d3Op < 0.001 && Math.abs(weakOp.r3Op - weakState.s3RelI) < 1e-3, `dg (F15G-6): weak order setup fill/ray opacity is proportionate with no floor (got ${weakOp.d3Op}, ${weakOp.r3Op})`);
  await snap(page, 'diffraction-grating-1440-weak-order');

  // Effective slit-width clamping test: d = 0.50 um, a = 0.80 um -> clamped to 0.50 um
  await setRange(page, 'd', 0.5);
  await setRange(page, 'a', 0.8);
  await setRange(page, 'l', 500);
  const clampState = await page.evaluate(() => {
    const ao = document.getElementById('ao');
    const g1 = document.querySelector('#graph [data-graph-order="1"]');
    return {
      aoText: ao.textContent,
      effA: ao.dataset.effectiveA,
      clamped: ao.dataset.clamped,
      g1RelI: g1 ? Number(g1.dataset.relIntensity) : null,
      g1Missing: g1 ? g1.dataset.missing === 'true' : null
    };
  });
  check(clampState.clamped === 'true' && clampState.effA === '0.5000' && clampState.aoText.includes('0.50 µm (clamped to d)'), 'dg: effective slit width clamped to d in readout');
  check(clampState.g1Missing === true && clampState.g1RelI < 1e-4, 'dg: clamped a=d=500 nm at lambda=500 nm produces exact envelope zero at m=1 (90 deg)');

  // Envelope toggle and path-difference contract
  await setRange(page, 'd', 1.5);
  await setRange(page, 'a', 0.4);
  await setRange(page, 'l', 550);
  await page.locator('#showEnvelope').uncheck();
  check((await page.locator('#graph [data-envelope-curve="true"]').count()) === 0, 'dg: unchecking #showEnvelope hides envelope curve');
  await page.locator('#showEnvelope').check();
  check((await page.locator('#graph [data-envelope-curve="true"]').count()) === 1, 'dg: rechecking #showEnvelope restores envelope curve');
  await page.locator('#showPathDiff').check();
  const dSin = Number(await page.locator('#pathDiffViz [data-dsin]').getAttribute('data-dsin'));
  check(Math.abs(dSin - 550) < 0.05, `dg: path-difference d sin theta_1 contract preserved (${dSin})`);
  await page.locator('#showPathDiff').uncheck();

  // Responsive overflow checks & screenshots for diffraction-grating
  for (const [w, h, tag] of [[768, 1024, '768'], [390, 844, '390']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(80);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(overflow <= 2, `dg: no horizontal overflow at ${w}px (overflow=${overflow})`);
    await snap(page, `diffraction-grating-${tag}`);
  }
  // Mobile 390px capture of F15G-5 weak nonzero order configuration
  await setRange(page, 'd', 2.95);
  await setRange(page, 'a', 1.0);
  await setRange(page, 'l', 400);
  await page.waitForTimeout(60);
  const weakOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(weakOverflow <= 2, `dg (F15G-5): no horizontal overflow at 390px in weak-order state (overflow=${weakOverflow})`);
  await snap(page, 'diffraction-grating-390-weak-order');
  await ctx.close();

  // =========================================================================
  // 2. lenses.html
  // =========================================================================
  const lCtx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const lPage = await lCtx.newPage();
  const lErrors = [];
  lPage.on('pageerror', e => lErrors.push(String(e)));

  await lPage.goto(BASE + 'lenses.html', { waitUntil: 'domcontentloaded' });
  check(lErrors.length === 0, `lenses: no page errors (${lErrors.join('; ')})`);

  // Verify Retina DPR, WCAG palette contrast, legend non-overlap, and challenge contract
  const baseLens = await lPage.evaluate(() => {
    const canvas = document.getElementById('plot');
    const cRect = canvas.getBoundingClientRect();
    const lRect = document.getElementById('lensLegend').getBoundingClientRect();
    return {
      canvasW: canvas.width,
      palette: window.__lensDebug.palette,
      legendBelowCanvas: lRect.top >= cRect.bottom - 1,
      challenge: document.querySelector('.challenge').textContent
    };
  });
  check(baseLens.canvasW >= 2000, `lenses: Retina DPR width >= 2000 (${baseLens.canvasW})`);
  check(baseLens.palette.ray3 === '#6957a5', 'lenses: preserves #6957a5 contract');
  check(baseLens.legendBelowCanvas, 'lenses: legend does not overlap canvas plot');
  check(baseLens.challenge.includes('20 cm, 10 cm and 5 cm'), 'lenses: challenge contract preserved');

  for (const [role, hex] of Object.entries(baseLens.palette)) {
    const cr = contrast(hex, '#eef5f4');
    check(cr >= 4.5, `lenses: palette ${role} (${hex}) contrast >= 4.5:1 on #eef5f4 (got ${cr.toFixed(2)}:1)`);
  }

  function verifyRayTags(dbg, expectedCount, regime) {
    check(dbg.rayTags.length === expectedCount, `lenses (${regime}): ${expectedCount} non-colour numeric ray tags drawn (got ${dbg.rayTags.length})`);
    for (let i = 0; i < dbg.rayTags.length; i++) {
      for (let j = i + 1; j < dbg.rayTags.length; j++) {
        const dist = Math.hypot(dbg.rayTags[i].x - dbg.rayTags[j].x, dbg.rayTags[i].y - dbg.rayTags[j].y);
        check(dist >= 18, `lenses (${regime}): ray tags ${dbg.rayTags[i].num} & ${dbg.rayTags[j].num} non-overlapping (dist=${dist.toFixed(1)})`);
      }
    }
  }

  // Regime 1: Converging, u > f (f = +10, u = 20 -> v = +20, real inverted)
  const r1 = await lPage.evaluate(() => ({ dbg: window.__lensDebug, result: document.getElementById('result').textContent }));
  check(r1.dbg.realRays.length === 6 && r1.dbg.realRays.every(r => r.hasArrow && r.dx > 0), 'lenses (u>f): all 6 real ray segments have forward arrowheads');
  check(r1.dbg.virtualExtensions.length === 0, 'lenses (u>f): zero virtual extensions');
  check(r1.dbg.imageDrawn && r1.dbg.imageKind === 'real' && r1.dbg.imageLabel === 'Image (real)', 'lenses (u>f): solid real image with explicit Image (real) label');
  check(/Image distance: 20\.00 cm.*Real/.test(r1.result), 'lenses (u>f): result readout matches');
  verifyRayTags(r1.dbg, 3, 'u>f');
  await snap(lPage, 'lenses-1440-real');

  // Regime 2: Converging, u = f (f = +10, u = 10 -> v = Infinity)
  await setRange(lPage, 'd', 10);
  const r2 = await lPage.evaluate(() => ({ dbg: window.__lensDebug, result: document.getElementById('result').textContent }));
  check(r2.dbg.realRays.length === 4 && r2.dbg.realRays.every(r => r.hasArrow && r.dx > 0), 'lenses (u=f): all 4 real ray segments have forward arrowheads');
  check(r2.dbg.imageDrawn === false && r2.dbg.infinityBanner === true, 'lenses (u=f): no finite image arrow; parallel-rays infinity banner shown');
  check(/Image at infinity/.test(r2.result), 'lenses (u=f): result states image at infinity');
  verifyRayTags(r2.dbg, 2, 'u=f');
  await snap(lPage, 'lenses-1440-infinity');

  // Regime 3: Converging, u < f (f = +10, u = 5 -> v = -10, virtual upright)
  await setRange(lPage, 'd', 5);
  const r3 = await lPage.evaluate(() => ({ dbg: window.__lensDebug, result: document.getElementById('result').textContent }));
  check(r3.dbg.realRays.length === 6 && r3.dbg.realRays.every(r => r.hasArrow && r.dx > 0), 'lenses (u<f): all 6 real ray segments have forward arrowheads');
  check(r3.dbg.virtualExtensions.length === 4 && r3.dbg.virtualExtensions.every(v => v.hasArrow === false), 'lenses (u<f): all 4 virtual extensions have zero arrowheads');
  check(r3.dbg.imageDrawn && r3.dbg.imageKind === 'virtual' && r3.dbg.imageLabel === 'Image (virtual)', 'lenses (u<f): dashed virtual image with explicit Image (virtual) label');
  check(/Image distance: -10\.00 cm.*Virtual/.test(r3.result), 'lenses (u<f): result readout matches');
  verifyRayTags(r3.dbg, 3, 'u<f');
  await snap(lPage, 'lenses-1440-virtual');

  // Regime 4: Diverging, f < 0 (f = -10, u = 20 -> v = -6.67, virtual upright)
  await lPage.locator('#kind').selectOption('-1');
  await setRange(lPage, 'd', 20);
  const r4 = await lPage.evaluate(() => ({ dbg: window.__lensDebug, result: document.getElementById('result').textContent }));
  check(r4.dbg.realRays.length === 6 && r4.dbg.realRays.every(r => r.hasArrow && r.dx > 0), 'lenses (f<0): all 6 real ray segments have forward arrowheads');
  check(r4.dbg.virtualExtensions.length === 4 && r4.dbg.virtualExtensions.every(v => v.hasArrow === false), 'lenses (f<0): all 4 virtual extensions have zero arrowheads');
  check(r4.dbg.imageDrawn && r4.dbg.imageKind === 'virtual' && r4.dbg.imageLabel === 'Image (virtual)', 'lenses (f<0): dashed virtual image with explicit Image (virtual) label');
  check(/Image distance: -6\.67 cm.*Virtual/.test(r4.result), 'lenses (f<0): result readout matches');
  verifyRayTags(r4.dbg, 3, 'f<0');
  await snap(lPage, 'lenses-1440-diverging');

  // Zoom manual control check (zero autoscaling)
  await lPage.locator('#zoomOut').click();
  check((await lPage.locator('#rangeLabel').textContent()).includes('80'), 'lenses: manual zoom out works');
  await lPage.locator('#zoomIn').click();
  check((await lPage.locator('#rangeLabel').textContent()).includes('40'), 'lenses: manual zoom in works');

  // Responsive overflow checks & screenshots for lenses
  for (const [w, h, tag] of [[768, 1024, '768'], [390, 844, '390']]) {
    await lPage.setViewportSize({ width: w, height: h });
    await lPage.waitForTimeout(80);
    const overflow = await lPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(overflow <= 2, `lenses: no horizontal overflow at ${w}px (overflow=${overflow})`);
    await snap(lPage, `lenses-${tag}-diverging`);
  }
  await lCtx.close();

  console.log(`PASS stage15g-browser (${BROWSER_NAME}): ${assertions} assertions passed.`);
} finally {
  await browser.close();
}
