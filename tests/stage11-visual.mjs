import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const BASE = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const TYPES = { chromium, firefox, webkit };
if (!TYPES[BROWSER_NAME]) throw new Error(`Unsupported PW_BROWSER: ${BROWSER_NAME}`);

const SAVE_SHOTS = BROWSER_NAME === 'chromium';
if (SAVE_SHOTS) await mkdir('stage11-screenshots', { recursive: true });

const browser = await TYPES[BROWSER_NAME].launch({
  headless: true,
  executablePath: BROWSER_NAME === 'chromium' ? process.env.CHROMIUM_PATH || undefined : undefined
});

const VIEWPORTS = [
  { width: 1440, height: 900, tag: '1440' },
  { width: 768, height: 900, tag: '768' },
  { width: 390, height: 844, tag: '390' }
];

const verifiedViewports = new Set();
let checks = 0;

try {
  /* 1. Full 3-viewport layout, geometric, physical, fallback, and accessibility suite */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  await page.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));

  await page.goto(BASE + 'polarization.html', { waitUntil: 'domcontentloaded' });
  await page.locator('.osc-nav').waitFor({ timeout: 5000 });

  /* Pinch-to-zoom viewport preserved */
  const vpMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
  assert.equal(vpMeta, 'width=device-width,initial-scale=1', 'Pinch-to-zoom viewport must remain intact');
  checks++;

  /* Pause animation so state reads are deterministic */
  const pauseText = (await page.locator('#pause').innerText()).trim();
  if (pauseText === 'Pause') await page.locator('#pause').click();
  assert.equal((await page.locator('#pause').innerText()).trim(), 'Resume');
  checks++;

  /* Default 3D view checks */
  const initState = await page.evaluate(() => {
    const root = document.querySelector('#viz [data-pol-mode]');
    const fA = document.querySelector('#viz [data-pol-filter="a"]');
    const fB = document.querySelector('#viz [data-pol-filter="b"]');
    return {
      mode: root?.getAttribute('data-pol-mode'),
      yaw: Number(root?.getAttribute('data-cam-yaw')),
      pitch: Number(root?.getAttribute('data-cam-pitch')),
      aCx: Number(fA?.getAttribute('data-pol-cx')),
      bCx: Number(fB?.getAttribute('data-pol-cx')),
      aDepth: Number(fA?.getAttribute('data-pol-depth')),
      bDepth: Number(fB?.getAttribute('data-pol-depth')),
      pressed3d: document.getElementById('view3d').getAttribute('aria-pressed'),
      pressed2d: document.getElementById('view2d').getAttribute('aria-pressed')
    };
  });
  assert.equal(initState.mode, '3d', 'Default view must be 3D');
  assert.equal(initState.pressed3d, 'true');
  assert.equal(initState.pressed2d, 'false');
  assert.ok(Math.abs(initState.yaw - (-0.46)) < 1e-3, 'Default yaw must be -0.46');
  assert.ok(Math.abs(initState.pitch - 0.28) < 1e-3, 'Default pitch must be 0.28');
  assert.ok(initState.aCx < initState.bCx, 'Polariser 1 must appear left of Analyser in default 3D angle');
  checks += 6;

  if (SAVE_SHOTS) {
    await page.screenshot({ path: 'stage11-screenshots/polarization-3d-default-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Physical integrity: crossed (0%) vs three filters (12.5%) in 3D */
  await page.locator('#crossed').click();
  const crossedState = await page.evaluate(() => ({
    result: document.getElementById('result').textContent,
    outWaves: document.querySelectorAll('#viz [data-pol-wave="out"]').length,
    lum: Number(document.querySelector('#viz [data-pol-screen-lum]')?.getAttribute('data-pol-screen-lum'))
  }));
  assert.match(crossedState.result, /0%/, 'Crossed polarisers must show 0%');
  assert.equal(crossedState.outWaves, 0, 'Crossed polarisers must render zero output 3D wave segments');
  assert.equal(crossedState.lum, 0, 'Crossed polarisers screen luminance must be 0');
  checks += 3;

  await page.locator('#three').click();
  const threeState = await page.evaluate(() => {
    const outWave = document.querySelector('#viz [data-pol-wave="out"]');
    return {
      result: document.getElementById('result').textContent,
      hasMidFilter: Boolean(document.querySelector('#viz [data-pol-filter="m"]')),
      outWaveCount: document.querySelectorAll('#viz [data-pol-wave="out"]').length,
      outAmp: Number(outWave?.getAttribute('data-pol-amp')),
      outAngle: outWave?.getAttribute('data-pol-angle'),
      lum: Number(document.querySelector('#viz [data-pol-screen-lum]')?.getAttribute('data-pol-screen-lum'))
    };
  });
  assert.match(threeState.result, /12\.5%/, 'Three filters (0/45/90) must show 12.5%');
  assert.equal(threeState.hasMidFilter, true, 'Middle filter must appear in 3D scene');
  assert.ok(threeState.outWaveCount > 0, 'Three filters must render output 3D wave segments');
  assert.ok(Math.abs(threeState.outAmp - 0.80 * Math.sqrt(0.125)) < 1e-3, '3D output wave amplitude must equal 0.80*sqrt(0.125)');
  assert.equal(threeState.outAngle, '90', 'Output wave must be polarised along 90 deg analyser axis');
  assert.ok(threeState.lum > 0, 'Three filters screen luminance must be > 0');
  checks += 6;

  if (SAVE_SHOTS) {
    await page.screenshot({ path: 'stage11-screenshots/polarization-3d-three-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Geometric integrity: camera presets (End-on, Top view, Reset view) */
  await page.locator('#camEnd').click();
  const endState = await page.evaluate(() => {
    const root = document.querySelector('#viz [data-pol-mode]');
    const fA = document.querySelector('#viz [data-pol-filter="a"]');
    const fM = document.querySelector('#viz [data-pol-filter="m"]');
    const fB = document.querySelector('#viz [data-pol-filter="b"]');
    return {
      yaw: Number(root.getAttribute('data-cam-yaw')),
      aDepth: Number(fA.getAttribute('data-pol-depth')),
      mDepth: Number(fM.getAttribute('data-pol-depth')),
      bDepth: Number(fB.getAttribute('data-pol-depth')),
      aCx: Number(fA.getAttribute('data-pol-cx'))
    };
  });
  assert.ok(Math.abs(endState.yaw - (-1.06)) < 1e-3, 'End-on yaw must be -1.06');
  assert.ok(endState.aDepth < endState.mDepth && endState.mDepth < endState.bDepth, 'End-on depth order must place Polariser 1 closest, then Middle, then Analyser');
  assert.notEqual(endState.aCx, initState.aCx, 'Projected filter position must change under camera orbit');
  const endOverlap = await page.evaluate(() => {
    const rects = [...document.querySelectorAll('#viz .pol3d-label')].map(e => ({ text: e.textContent, r: e.getBoundingClientRect() }));
    const pairs = [];
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i].r, b = rects[j].r;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 2 && oy > 2) pairs.push([rects[i].text, rects[j].text]);
      }
    }
    return pairs;
  });
  assert.deepEqual(endOverlap, [], `3D labels must not overlap in End-on view: ${JSON.stringify(endOverlap)}`);
  checks += 4;

  if (SAVE_SHOTS) {
    await page.screenshot({ path: 'stage11-screenshots/polarization-3d-endon-1440.png', fullPage: true, animations: 'disabled' });
  }

  await page.locator('#camTop').click();
  const topPitch = await page.evaluate(() => Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-pitch')));
  assert.ok(topPitch > 1.0, 'Top view must set high camera pitch');
  checks++;

  await page.locator('#camReset').click();
  const resetCam = await page.evaluate(() => ({
    yaw: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-yaw')),
    pitch: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-pitch'))
  }));
  assert.ok(Math.abs(resetCam.yaw - (-0.46)) < 1e-3 && Math.abs(resetCam.pitch - 0.28) < 1e-3, 'Reset view must restore default camera');
  checks++;

  /* Pointer drag orbit on #viz */
  const box = await page.locator('#viz').boundingBox();
  assert.ok(box && box.width > 100 && box.height > 100, '#viz must have positive bounding box');
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5 + 80, box.y + box.height * 0.5 + 40, { steps: 5 });
  await page.mouse.up();
  const draggedCam = await page.evaluate(() => ({
    yaw: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-yaw')),
    pitch: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-pitch'))
  }));
  assert.ok(draggedCam.yaw > -0.46 + 0.1, 'Pointer drag right must increase camera yaw');
  assert.ok(draggedCam.pitch > 0.28 + 0.05, 'Pointer drag down must increase camera pitch');
  checks += 2;

  /* Keyboard orbit on #viz + falsifiable Tab focus exit */
  await page.locator('#camReset').click();
  await page.locator('#viz').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  const kbCam = await page.evaluate(() => ({
    yaw: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-yaw')),
    pitch: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-pitch'))
  }));
  assert.ok(kbCam.yaw > -0.46 + 0.1, 'ArrowRight must rotate 3D camera yaw');
  assert.ok(kbCam.pitch > 0.28 + 0.1, 'ArrowUp must rotate 3D camera pitch');
  await page.keyboard.press('Home');
  const homeCam = await page.evaluate(() => ({
    yaw: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-yaw')),
    pitch: Number(document.querySelector('#viz [data-pol-mode]').getAttribute('data-cam-pitch'))
  }));
  assert.ok(Math.abs(homeCam.yaw - (-0.46)) < 1e-3 && Math.abs(homeCam.pitch - 0.28) < 1e-3, 'Home key must reset 3D camera');
  await page.keyboard.press('Tab');
  const focusAfterVizTab = await page.evaluate(() => ({
    id: document.activeElement?.id,
    tagName: document.activeElement?.tagName
  }));
  assert.ok(focusAfterVizTab.tagName, 'Tab must focus a valid element after #viz');
  assert.notEqual(focusAfterVizTab.id, 'viz', 'Tab must move focus out of #viz');
  checks += 5;

  /* Falsifiable Tab focus exit on #view3d button */
  await page.locator('#view3d').focus();
  await page.keyboard.press('Tab');
  const focusAfterViewTab = await page.evaluate(() => ({
    id: document.activeElement?.id,
    tagName: document.activeElement?.tagName
  }));
  assert.ok(focusAfterViewTab.tagName, 'Tab must focus a valid element after #view3d');
  assert.notEqual(focusAfterViewTab.id, 'view3d', 'Tab must move focus beyond #view3d');
  checks += 2;

  /* Teaching integrity: 2D schematic fallback toggle */
  await page.locator('#view2d').click();
  const mode2d = await page.evaluate(() => ({
    mode: document.querySelector('#viz [data-pol-mode]')?.getAttribute('data-pol-mode'),
    pressed3d: document.getElementById('view3d').getAttribute('aria-pressed'),
    pressed2d: document.getElementById('view2d').getAttribute('aria-pressed'),
    camHidden: document.getElementById('camControls').hidden,
    hintHidden: document.getElementById('camHint').hidden
  }));
  assert.equal(mode2d.mode, '2d', '2D schematic button must switch scene to 2D');
  assert.equal(mode2d.pressed3d, 'false');
  assert.equal(mode2d.pressed2d, 'true');
  assert.equal(mode2d.camHidden, true, '3D camera controls must hide in 2D mode');
  assert.equal(mode2d.hintHidden, true, '3D orbit hint must hide in 2D mode');
  checks += 5;

  if (SAVE_SHOTS) {
    await page.screenshot({ path: 'stage11-screenshots/polarization-2d-fallback-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Return to 3D mode and verify all 3 viewports (1440, 768, 390) with zero overflow */
  await page.locator('#view3d').click();
  await page.locator('#showMalus').check();
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const layout = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      vizWidth: document.getElementById('viz').getBoundingClientRect().width,
      mode: document.querySelector('#viz [data-pol-mode]')?.getAttribute('data-pol-mode')
    }));
    assert.ok(layout.scrollWidth <= layout.innerWidth + 1, `Horizontal overflow at ${vp.width}px: ${layout.scrollWidth} > ${layout.innerWidth}`);
    assert.ok(layout.vizWidth > 260, `#viz too narrow at ${vp.width}px: ${layout.vizWidth}`);
    assert.equal(layout.mode, '3d', `3D mode must remain active at ${vp.width}px`);
    verifiedViewports.add(vp.width);
    checks += 3;
    if (SAVE_SHOTS) {
      await page.screenshot({ path: `stage11-screenshots/polarization-3d-full-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  assert.equal(verifiedViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified');
  assert.deepEqual(errors, [], `Runtime errors: ${errors.join('; ')}`);
  checks += 2;
  await ctx.close();

  /* 2. Reduced-motion & zero idle rAF loop verification (Criterion 4) */
  const rmCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await rmCtx.addInitScript(() => {
    window.__rafCount = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => {
      window.__rafCount++;
      return orig(cb);
    };
  });
  const rmPage = await rmCtx.newPage();
  await rmPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await rmPage.goto(BASE + 'polarization.html', { waitUntil: 'domcontentloaded' });
  await rmPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  assert.equal((await rmPage.locator('#pause').innerText()).trim(), 'Resume', 'Reduced-motion must start paused');
  await rmPage.waitForTimeout(350);
  const idleRafWhileReduced = await rmPage.evaluate(() => window.__rafCount);
  assert.equal(idleRafWhileReduced, 0, `Zero rAF calls allowed while paused under reduced-motion, got ${idleRafWhileReduced}`);
  checks += 2;

  /* Resume -> rAF must run; Pause -> rAF must stop completely */
  await rmPage.locator('#pause').click();
  await rmPage.waitForTimeout(200);
  const activeRaf = await rmPage.evaluate(() => window.__rafCount);
  assert.ok(activeRaf > 0, 'rAF must run once resumed');
  await rmPage.locator('#pause').click();
  await rmPage.waitForTimeout(80);
  await rmPage.evaluate(() => { window.__rafCount = 0; });
  await rmPage.waitForTimeout(350);
  const idleRafAfterPause = await rmPage.evaluate(() => window.__rafCount);
  assert.equal(idleRafAfterPause, 0, `Zero rAF calls allowed after clicking Pause, got ${idleRafAfterPause}`);
  checks += 2;
  await rmCtx.close();


  /* === Stage 11.2: magnetic-force.html (3D motor-effect apparatus) === */
  const mfViewports = new Set();
  const mfCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const mfPage = await mfCtx.newPage();
  const mfErrors = [];
  mfPage.on('pageerror', e => mfErrors.push(`pageerror: ${e.message}`));
  mfPage.on('console', m => { if (m.type() === 'error') mfErrors.push(`console.error: ${m.text()}`); });
  await mfPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));

  await mfPage.goto(BASE + 'magnetic-force.html', { waitUntil: 'domcontentloaded' });
  await mfPage.locator('.osc-nav').waitFor({ timeout: 5000 });

  assert.equal(await mfPage.locator('meta[name="viewport"]').getAttribute('content'), 'width=device-width,initial-scale=1', 'magnetic-force pinch-to-zoom intact');
  checks++;

  /* Default 3D state: B=0.3, I=2, L=0.1, a=90 -> F=+0.06 N (upward), Reaction=-0.06 N (downward) */
  const mfInit = await mfPage.evaluate(() => {
    const root = document.querySelector('#viz3d [data-mf-mode]');
    const fWire = document.querySelector('#viz3d [data-mf-force="wire"]');
    const fReact = document.querySelector('#viz3d [data-mf-force="reaction"]');
    const rhr = document.querySelector('#viz3d [data-mf-rhr-indicator]');
    const fields = [...document.querySelectorAll('#viz3d [data-mf-field-line]')];
    return {
      mode: root?.getAttribute('data-mf-mode'),
      yaw: Number(root?.getAttribute('data-cam-yaw')),
      pitch: Number(root?.getAttribute('data-cam-pitch')),
      wireSign: fWire?.getAttribute('data-mf-force-sign'),
      wireDir: fWire?.getAttribute('data-mf-force-dir'),
      reactSign: fReact?.getAttribute('data-mf-force-sign'),
      reactDir: fReact?.getAttribute('data-mf-force-dir'),
      rhrAngle: rhr?.getAttribute('data-mf-rhr-angle'),
      fieldCount: fields.length,
      allFieldsAlongX: fields.every(e => e.getAttribute('data-mf-dir') === '1,0,0'),
      hasSupport: document.querySelectorAll('#viz3d [data-mf-support="independent"]').length > 0,
      hasMagnetsOnBalance: document.querySelectorAll('#viz3d [data-mf-magnets="on-balance"]').length > 0,
      result: document.getElementById('result').textContent
    };
  });
  assert.equal(mfInit.mode, '3d', 'magnetic-force default view must be 3D');
  assert.equal(mfInit.wireSign, '1', 'Default 90 deg positive I must give upward wire force');
  assert.equal(mfInit.wireDir, '0,1,0', 'Wire force direction must be strictly +y');
  assert.equal(mfInit.reactSign, '-1', 'Default reaction must be downward');
  assert.equal(mfInit.reactDir, '0,-1,0', 'Reaction direction must be strictly -y');
  assert.equal(mfInit.rhrAngle, '90', 'RHR indicator must show actual angle 90');
  assert.ok(mfInit.fieldCount >= 5 && mfInit.allFieldsAlongX, 'All magnetic field lines must be parallel to +x');
  assert.equal(mfInit.hasSupport, true, 'Wire must be independently supported');
  assert.equal(mfInit.hasMagnetsOnBalance, true, 'Magnet assembly must sit on balance');
  assert.match(mfInit.result, /Wire force: 0\.06 N/);
  checks += 10;

  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-default-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Reversed current (I -> -2 A) */
  await mfPage.locator('#presetRev').click();
  const mfRev = await mfPage.evaluate(() => ({
    wireSign: document.querySelector('#viz3d [data-mf-force="wire"]')?.getAttribute('data-mf-force-sign'),
    reactSign: document.querySelector('#viz3d [data-mf-force="reaction"]')?.getAttribute('data-mf-force-sign'),
    result: document.getElementById('result').textContent
  }));
  assert.equal(mfRev.wireSign, '-1', 'Reversed current must flip wire force downward');
  assert.equal(mfRev.reactSign, '1', 'Reversed current must flip reaction upward');
  assert.match(mfRev.result, /Wire force: -0\.06 N/);
  checks += 3;

  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-reversed-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Electron motion toggle at both current signs: opposite direction, unchanged F & balance */
  const resBeforeElecNeg = mfRev.result;
  await mfPage.locator('#showElectrons').check();
  const elecNeg = await mfPage.evaluate(() => ({
    cDir: document.querySelector('#viz3d [data-mf-current]')?.getAttribute('data-mf-current-dir'),
    eDir: document.querySelector('#viz3d [data-mf-electrons-arrow]')?.getAttribute('data-mf-electron-dir'),
    result: document.getElementById('result').textContent
  }));
  assert.equal(elecNeg.result, resBeforeElecNeg, 'Electron toggle must not change force or balance (I < 0)');
  assert.ok(elecNeg.cDir && elecNeg.eDir && elecNeg.cDir !== elecNeg.eDir, 'Electron drift must be opposite to current (I < 0)');
  const cNeg = elecNeg.cDir.split(',').map(Number), eNeg = elecNeg.eDir.split(',').map(Number);
  assert.ok(Math.abs(cNeg[0] + eNeg[0]) < 1e-3 && Math.abs(cNeg[2] + eNeg[2]) < 1e-3, 'e- drift vector must equal -current vector (I < 0)');

  await mfPage.locator('#presetRev').click();
  await mfPage.locator('#a').evaluate(el => { el.value = '30'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const elecPos30 = await mfPage.evaluate(() => ({
    rhrAngle: document.querySelector('#viz3d [data-mf-rhr-indicator]')?.getAttribute('data-mf-rhr-angle'),
    wireDir: document.querySelector('#viz3d [data-mf-force="wire"]')?.getAttribute('data-mf-force-dir'),
    cDir: document.querySelector('#viz3d [data-mf-current]')?.getAttribute('data-mf-current-dir'),
    eDir: document.querySelector('#viz3d [data-mf-electrons-arrow]')?.getAttribute('data-mf-electron-dir'),
    result: document.getElementById('result').textContent
  }));
  assert.equal(elecPos30.rhrAngle, '30', 'Actual-angle RHR indicator must update to 30 deg');
  assert.equal(elecPos30.wireDir, '0,1,0', 'Force at 30 deg must remain strictly along +y');
  const cPos = elecPos30.cDir.split(',').map(Number), ePos = elecPos30.eDir.split(',').map(Number);
  assert.ok(Math.abs(cPos[0] + ePos[0]) < 1e-3 && Math.abs(cPos[2] + ePos[2]) < 1e-3, 'e- drift vector must equal -current vector (I > 0, 30 deg)');
  checks += 6;

  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-electrons-1440.png', fullPage: true, animations: 'disabled' });
  }
  await mfPage.locator('#showElectrons').uncheck();
  assert.equal(await mfPage.locator('#viz3d [data-mf-electrons-arrow]').count(), 0, 'Unchecking electron toggle must remove electron drift arrow');
  checks++;

  /* Zero-force limiting cases: DOM absence of BOTH force arrows + distinct status callout */
  await mfPage.locator('#presetPar').click();
  const mfPar = await mfPage.evaluate(() => ({
    wireCount: document.querySelectorAll('#viz3d [data-mf-force="wire"]').length,
    reactCount: document.querySelectorAll('#viz3d [data-mf-force="reaction"]').length,
    status: document.querySelector('#viz3d [data-mf-zero-status]')?.getAttribute('data-mf-zero-status')
  }));
  assert.equal(mfPar.wireCount, 0, 'Parallel (0 deg): wire force arrow must be omitted');
  assert.equal(mfPar.reactCount, 0, 'Parallel (0 deg): reaction force arrow must be omitted');
  assert.match(mfPar.status || '', /parallel/i);
  checks += 3;
  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-parallel-1440.png', fullPage: true, animations: 'disabled' });
  }

  await mfPage.locator('#presetAnti').click();
  const mfAnti = await mfPage.evaluate(() => ({
    wireCount: document.querySelectorAll('#viz3d [data-mf-force="wire"]').length,
    reactCount: document.querySelectorAll('#viz3d [data-mf-force="reaction"]').length,
    status: document.querySelector('#viz3d [data-mf-zero-status]')?.getAttribute('data-mf-zero-status')
  }));
  assert.equal(mfAnti.wireCount, 0, 'Antiparallel (180 deg): wire force arrow must be omitted');
  assert.equal(mfAnti.reactCount, 0, 'Antiparallel (180 deg): reaction force arrow must be omitted');
  assert.match(mfAnti.status || '', /antiparallel/i);
  checks += 3;
  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-antiparallel-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* RHR inset SVG-geometry verification: positive I, reversed I, zero I, zero B */
  const readRhrGeometry = () => mfPage.evaluate(() => {
    const ind = document.querySelector('#viz3d [data-mf-rhr-indicator]');
    const orig = ind?.querySelector('[data-mf-rhr-origin]');
    const cx = orig ? Number(orig.getAttribute('cx')) : NaN;
    const cy = orig ? Number(orig.getAttribute('cy')) : NaN;
    const vecTip = name => {
      const g = ind?.querySelector(`[data-mf-rhr-vec="${name}"]`);
      const line = g?.querySelector('line');
      if (!line) return null;
      const dx = Number(line.getAttribute('x2')) - cx;
      const dy = Number(line.getAttribute('y2')) - cy;
      const len = Math.hypot(dx, dy);
      return len > 0 ? { x: dx / len, y: dy / len, len } : null;
    };
    const arcEl = ind?.querySelector('[data-mf-rhr-arc]');
    let arcStart = null, arcEnd = null;
    if (arcEl) {
      const pts = (arcEl.getAttribute('points') || '').trim().split(/\s+/).map(s => {
        const [x, y] = s.split(',').map(Number);
        return { x, y };
      }).filter(pt => Number.isFinite(pt.x) && Number.isFinite(pt.y));
      if (pts.length >= 2) {
        const s0 = { dx: pts[0].x - cx, dy: pts[0].y - cy };
        const s1 = { dx: pts[pts.length - 1].x - cx, dy: pts[pts.length - 1].y - cy };
        const l0 = Math.hypot(s0.dx, s0.dy), l1 = Math.hypot(s1.dx, s1.dy);
        if (l0 > 0) arcStart = { x: s0.dx / l0, y: s0.dy / l0 };
        if (l1 > 0) arcEnd = { x: s1.dx / l1, y: s1.dy / l1 };
      }
    }
    return {
      rhrAngle: ind?.getAttribute('data-mf-rhr-angle'),
      bCount: ind ? ind.querySelectorAll('[data-mf-rhr-vec="B"]').length : 0,
      iCount: ind ? ind.querySelectorAll('[data-mf-rhr-vec="I"]').length : 0,
      fCount: ind ? ind.querySelectorAll('[data-mf-rhr-vec="F"]').length : 0,
      arcCount: ind ? ind.querySelectorAll('[data-mf-rhr-arc]').length : 0,
      zeroLabel: ind?.querySelector('[data-mf-rhr-zero-label]')?.textContent || '',
      text: ind?.textContent || '',
      bDir: vecTip('B'),
      iDir: vecTip('I'),
      fDir: vecTip('F'),
      arcStart,
      arcEnd
    };
  });
  const dot2 = (u, v) => u.x * v.x + u.y * v.y;

  /* 1. Positive current at 30 deg: arc starts on B and terminates on +I */
  await mfPage.locator('#presetMax').click();
  await mfPage.locator('#a').evaluate(el => { el.value = '30'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const rhrPos30 = await readRhrGeometry();
  assert.equal(rhrPos30.rhrAngle, '30', 'RHR angle must be 30 deg for I > 0, a = 30');
  assert.equal(rhrPos30.bCount, 1);
  assert.equal(rhrPos30.iCount, 1);
  assert.equal(rhrPos30.fCount, 1);
  assert.equal(rhrPos30.arcCount, 1);
  assert.ok(dot2(rhrPos30.arcStart, rhrPos30.bDir) > 0.99, 'RHR arc start must align with B arrow (I > 0)');
  assert.ok(dot2(rhrPos30.arcEnd, rhrPos30.iDir) > 0.99, 'RHR arc end must align with I arrow (I > 0)');

  /* 2. Reversed current at 30 deg: I and F reverse in SVG; arc terminates on REVERSED I (150 deg), NOT positive wire axis */
  await mfPage.locator('#presetRev').click();
  const rhrNeg30 = await readRhrGeometry();
  assert.equal(rhrNeg30.rhrAngle, '150', 'RHR angle between B and reversed I at a = 30 must be 150 deg');
  assert.equal(rhrNeg30.bCount, 1);
  assert.equal(rhrNeg30.iCount, 1);
  assert.equal(rhrNeg30.fCount, 1);
  assert.equal(rhrNeg30.arcCount, 1);
  assert.ok(dot2(rhrNeg30.iDir, rhrPos30.iDir) < -0.99, 'RHR I arrow must reverse in SVG coordinates');
  assert.ok(dot2(rhrNeg30.fDir, rhrPos30.fDir) < -0.99, 'RHR F arrow must reverse in SVG coordinates');
  assert.ok(dot2(rhrNeg30.arcStart, rhrNeg30.bDir) > 0.99, 'RHR arc start must align with B arrow (I < 0)');
  assert.ok(dot2(rhrNeg30.arcEnd, rhrNeg30.iDir) > 0.99, 'RHR arc end must align with reversed I arrow (I < 0)');
  assert.ok(dot2(rhrNeg30.arcEnd, rhrPos30.iDir) < -0.99, 'RHR arc end must NOT terminate on positive wire axis when I < 0');
  checks += 17;
  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-reversed-30-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 3. Zero current: omit main force arrows AND suppress RHR I arrow + angle arc with explicit zero label */
  await mfPage.locator('#presetMax').click();
  await mfPage.locator('#i').evaluate(el => { el.value = '0'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await mfPage.locator('#viz3d [data-mf-force]').count(), 0, 'Zero current must omit all force arrows');
  assert.match((await mfPage.locator('#viz3d [data-mf-zero-status]').getAttribute('data-mf-zero-status')) || '', /zero current/i);
  const rhrZeroI = await readRhrGeometry();
  assert.equal(rhrZeroI.bCount, 1, 'Zero current must retain B arrow in RHR inset');
  assert.equal(rhrZeroI.iCount, 0, 'Zero current must suppress I arrow in RHR inset');
  assert.equal(rhrZeroI.fCount, 0, 'Zero current must suppress F arrow in RHR inset');
  assert.equal(rhrZeroI.arcCount, 0, 'Zero current must suppress angle arc in RHR inset');
  assert.equal(rhrZeroI.rhrAngle, 'none');
  assert.match(rhrZeroI.zeroLabel, /I = 0 A/);
  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-zero-current-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 4. Zero field: omit main force arrows AND suppress RHR B arrow + angle arc with explicit zero label */
  await mfPage.locator('#i').evaluate(el => { el.value = '2'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await mfPage.locator('#b').evaluate(el => { el.value = '0'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await mfPage.locator('#viz3d [data-mf-force]').count(), 0, 'Zero field must omit all force arrows');
  assert.match((await mfPage.locator('#viz3d [data-mf-zero-status]').getAttribute('data-mf-zero-status')) || '', /zero magnetic field/i);
  const rhrZeroB = await readRhrGeometry();
  assert.equal(rhrZeroB.bCount, 0, 'Zero field must suppress B arrow in RHR inset');
  assert.equal(rhrZeroB.iCount, 1, 'Zero field must retain I arrow in RHR inset');
  assert.equal(rhrZeroB.fCount, 0, 'Zero field must suppress F arrow in RHR inset');
  assert.equal(rhrZeroB.arcCount, 0, 'Zero field must suppress angle arc in RHR inset');
  assert.equal(rhrZeroB.rhrAngle, 'none');
  assert.match(rhrZeroB.zeroLabel, /B = 0 T/);
  checks += 16;

  /* Reset, Tare, and state preservation across 3D <-> 2D switch */
  await mfPage.locator('#reset').click();
  await mfPage.locator('#tare').click();
  const taredResult = await mfPage.locator('#result').textContent();
  assert.match(taredResult, /Balance: 0 g/, 'Tare must zero balance readout');
  await mfPage.locator('#view2d').click();
  assert.equal(await mfPage.locator('#view2d').getAttribute('aria-pressed'), 'true');
  assert.equal(await mfPage.locator('#front').isVisible(), true, '2D fallback must show Front view');
  assert.equal(await mfPage.locator('#top').isVisible(), true, '2D fallback must show Top view');
  assert.equal(await mfPage.locator('#result').textContent(), taredResult, 'Switching to 2D must preserve tare state and values');
  checks += 5;

  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-2d-fallback-1440.png', fullPage: true, animations: 'disabled' });
  }

  await mfPage.locator('#view3d').click();
  assert.equal(await mfPage.locator('#result').textContent(), taredResult, 'Switching back to 3D must preserve tare state and values');
  await mfPage.locator('#reset').click();
  checks += 1;

  /* Camera presets + pointer drag + keyboard orbit invariance (must NOT change result or apparatus values) */
  const resBeforeCam = await mfPage.locator('#result').textContent();
  await mfPage.locator('#camFront').click();
  assert.ok(Math.abs(Number(await mfPage.locator('#viz3d [data-mf-mode]').getAttribute('data-cam-yaw'))) < 1e-3);
  await mfPage.locator('#camTop').click();
  assert.ok(Number(await mfPage.locator('#viz3d [data-mf-mode]').getAttribute('data-cam-pitch')) > 1.1);
  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-top-1440.png', fullPage: true, animations: 'disabled' });
  }
  await mfPage.locator('#camReset').click();
  assert.equal(await mfPage.locator('#result').textContent(), resBeforeCam, 'Camera presets must not mutate scientific values');

  const mfBox = await mfPage.locator('#viz3d').boundingBox();
  await mfPage.mouse.move(mfBox.x + mfBox.width * 0.5, mfBox.y + mfBox.height * 0.5);
  await mfPage.mouse.down();
  await mfPage.mouse.move(mfBox.x + mfBox.width * 0.5 + 70, mfBox.y + mfBox.height * 0.5 + 30, { steps: 5 });
  await mfPage.mouse.up();
  assert.ok(Number(await mfPage.locator('#viz3d [data-mf-mode]').getAttribute('data-cam-yaw')) > -0.52 + 0.1, 'Pointer drag must orbit 3D camera');
  assert.equal(await mfPage.locator('#result').textContent(), resBeforeCam, 'Pointer orbit must not mutate scientific values');

  await mfPage.locator('#camReset').click();
  await mfPage.locator('#viz3d').focus();
  await mfPage.keyboard.press('ArrowRight');
  await mfPage.keyboard.press('ArrowUp');
  assert.ok(Number(await mfPage.locator('#viz3d [data-mf-mode]').getAttribute('data-cam-yaw')) > -0.52 + 0.1);
  await mfPage.keyboard.press('Home');
  assert.ok(Math.abs(Number(await mfPage.locator('#viz3d [data-mf-mode]').getAttribute('data-cam-yaw')) - (-0.52)) < 1e-3);
  assert.equal(await mfPage.locator('#result').textContent(), resBeforeCam, 'Keyboard orbit must not mutate scientific values');

  /* Falsifiable Tab focus exit on #viz3d and #view3d */
  await mfPage.keyboard.press('Tab');
  const mfTab1 = await mfPage.evaluate(() => ({ id: document.activeElement?.id, tag: document.activeElement?.tagName }));
  assert.ok(mfTab1.tag && mfTab1.id !== 'viz3d', 'Tab must move focus out of #viz3d');
  await mfPage.locator('#view3d').focus();
  await mfPage.keyboard.press('Tab');
  const mfTab2 = await mfPage.evaluate(() => ({ id: document.activeElement?.id, tag: document.activeElement?.tagName }));
  assert.ok(mfTab2.tag && mfTab2.id !== 'view3d', 'Tab must move focus out of #view3d');
  checks += 11;

  /* 3/3 viewport coverage (1440, 768, 390) + non-default mobile capture */
  for (const vp of VIEWPORTS) {
    await mfPage.setViewportSize({ width: vp.width, height: vp.height });
    const lay = await mfPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      vizWidth: document.getElementById('viz3d').getBoundingClientRect().width
    }));
    assert.ok(lay.scrollWidth <= lay.innerWidth + 1, `magnetic-force overflow at ${vp.width}px: ${lay.scrollWidth} > ${lay.innerWidth}`);
    assert.ok(lay.vizWidth > 260, `magnetic-force #viz3d too narrow at ${vp.width}px`);
    mfViewports.add(vp.width);
    checks += 2;
    if (SAVE_SHOTS && vp.width !== 1440) {
      await mfPage.screenshot({ path: `stage11-screenshots/magnetic-force-3d-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  /* Non-default 390 px mobile state (reversed current + electron motion) */
  await mfPage.setViewportSize({ width: 390, height: 844 });
  await mfPage.locator('#presetRev').click();
  await mfPage.locator('#showElectrons').check();
  const mobOverflow = await mfPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  assert.equal(mobOverflow, true, 'No overflow in non-default 390px mobile state');
  if (SAVE_SHOTS) {
    await mfPage.screenshot({ path: 'stage11-screenshots/magnetic-force-3d-electrons-390.png', fullPage: true, animations: 'disabled' });
  }
  assert.equal(mfViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified for magnetic-force');
  assert.deepEqual(mfErrors, [], `magnetic-force runtime errors: ${mfErrors.join('; ')}`);
  checks += 3;
  await mfCtx.close();

  /* Strictly 0 rAF calls on magnetic-force.html under reduced-motion */
  const mfRmCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await mfRmCtx.addInitScript(() => {
    window.__rafCount = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => { window.__rafCount++; return orig(cb); };
  });
  const mfRmPage = await mfRmCtx.newPage();
  await mfRmPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await mfRmPage.goto(BASE + 'magnetic-force.html', { waitUntil: 'domcontentloaded' });
  await mfRmPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  await mfRmPage.waitForTimeout(300);
  assert.equal(await mfRmPage.evaluate(() => window.__rafCount), 0, 'magnetic-force.html must issue 0 rAF calls when idle');
  checks++;
  await mfRmCtx.close();


  /* === Stage 11.3 / Batch 15B (F15B-4): hubble-law.html (animated expanding universe, wave stretching & galaxy selection) === */
  const hlViewports = new Set();
  const hlCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const hlPage = await hlCtx.newPage();
  const hlErrors = [];
  hlPage.on('pageerror', e => hlErrors.push(`pageerror: ${e.message}`));
  hlPage.on('console', m => { if (m.type() === 'error') hlErrors.push(`console.error: ${m.text()}`); });
  await hlPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));

  await hlPage.goto(BASE + 'hubble-law.html', { waitUntil: 'domcontentloaded' });
  await hlPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  assert.equal(await hlPage.locator('meta[name="viewport"]').getAttribute('content'), 'width=device-width,initial-scale=1', 'hubble-law pinch-to-zoom intact');
  assert.equal(await hlPage.locator('#H').count(), 0, 'hubble-law variable #H slider must be removed');
  assert.equal(await hlPage.locator('#noise').count(), 0, 'hubble-law #noise slider must be removed');
  assert.equal(await hlPage.locator('#viz3d').count(), 0, 'hubble-law 3D camera SVG must be retired');
  checks += 4;

  /* 1. Default auto-play at a = 1.00, monotonic advance, all 12 galaxies visible and subdued in overview */
  const initSt = await hlPage.evaluate(() => window._hubbleTestState());
  assert.equal(initSt.playing, true, 'hubble-law must start playing automatically under normal motion');
  assert.equal(initSt.selectedId, null, 'Default state must be unselected overview');
  await hlPage.waitForTimeout(220);
  const afterSt = await hlPage.evaluate(() => window._hubbleTestState());
  assert.ok(afterSt.a > initSt.a, `Scale factor must advance monotonically during playback (${initSt.a} -> ${afterSt.a})`);
  const overviewInfo = await hlPage.evaluate(() => {
    const nodes = [...document.querySelectorAll('#spaceViz [data-hl-galaxy]')];
    const waves = [...document.querySelectorAll('#spaceViz [data-hl-wave]')];
    const spaceRect = document.getElementById('spaceViz').getBoundingClientRect();
    const graphRect = document.getElementById('graphViz').getBoundingClientRect();
    return {
      galaxyCount: nodes.length,
      waveCount: waves.length,
      opacities: nodes.map(n => Number(n.getAttribute('data-hl-opacity'))),
      spaceAboveGraph: spaceRect.bottom <= graphRect.top + 2,
      clearDisabled: document.getElementById('clearSelection').disabled
    };
  });
  assert.equal(overviewInfo.galaxyCount, 12, 'All 12 galaxies must render simultaneously');
  assert.equal(overviewInfo.waveCount, 12, 'All 12 light waves must render');
  assert.ok(overviewInfo.opacities.every(op => op > 0.3 && op < 0.8), 'Overview galaxies must be semi-transparent and subdued');
  assert.equal(overviewInfo.spaceAboveGraph, true, 'Animated space view must sit above present-day graph');
  assert.equal(overviewInfo.clearDisabled, true, 'Overview clear button must be disabled in overview');
  checks += 8;

  if (SAVE_SHOTS) {
    await hlPage.evaluate(() => window._hubbleSetTimeForTest(2.5));
    await hlPage.screenshot({ path: 'stage11-screenshots/hubble-law-2d-overview-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 2. Mouse click selection + keyboard transfer (Enter & Space) + persistence during playback & reset */
  await hlPage.locator('[data-hl-galaxy="G1"]').click();
  const selG1 = await hlPage.evaluate(() => ({
    st: window._hubbleTestState(),
    g1Op: Number(document.querySelector('[data-hl-galaxy="G1"]').getAttribute('data-hl-opacity')),
    g2Op: Number(document.querySelector('[data-hl-galaxy="G2"]').getAttribute('data-hl-opacity')),
    mD0: document.getElementById('mD0').textContent,
    mV0: document.getElementById('mV0').textContent,
    mFEmit: document.getElementById('mFEmit').textContent,
    mFObs: document.getElementById('mFObs').textContent,
    mDeltaF: document.getElementById('mDeltaF').textContent,
    mZ: document.getElementById('mZ').textContent,
    mLamEmit: document.getElementById('mLamEmit').textContent,
    mLamObs: document.getElementById('mLamObs').textContent,
    formula: document.getElementById('redshiftFormula').textContent
  }));
  assert.equal(selG1.st.selectedId, 'G1', 'Clicking G1 must select G1');
  assert.equal(selG1.st.playing, true, 'Selecting a galaxy must not pause playback');
  assert.equal(selG1.g1Op, 1.0, 'Selected galaxy must be fully opaque');
  assert.ok(selG1.g2Op > 0.2 && selG1.g2Op < 0.5, 'Unselected galaxies must remain visible but subdued');
  assert.equal(selG1.mD0, '40 Mpc');
  assert.match(selG1.mV0, /2800/);
  assert.match(selG1.mFEmit, /456\.67 THz/);
  assert.match(selG1.mDeltaF, /^-/);
  assert.equal(selG1.mLamEmit, '656.47 nm');
  assert.match(selG1.formula, /z = \(f_emit \/ f_obs\) - 1/);
  checks += 10;

  /* Keyboard selection transfer via Enter and Space */
  await hlPage.locator('[data-hl-galaxy="G6"]').focus();
  await hlPage.keyboard.press('Enter');
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).selectedId, 'G6', 'Enter key must transfer selection to G6');
  await hlPage.locator('[data-hl-galaxy="G12"]').focus();
  await hlPage.keyboard.press('Space');
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).selectedId, 'G12', 'Space key must transfer selection to G12');
  checks += 2;

  /* Measurement panel & present-day graph points remain strictly stationary while animation runs */
  const graphPtsBefore = await hlPage.evaluate(() => [...document.querySelectorAll('[data-hl-graph-point]')].map(c => [c.getAttribute('cx'), c.getAttribute('cy')]));
  const panelBefore = await hlPage.evaluate(() => ['mD0', 'mV0', 'mFEmit', 'mFObs', 'mDeltaF', 'mZ', 'mLamEmit', 'mLamObs'].map(id => document.getElementById(id).textContent));
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(8.0));
  const graphPtsAfter = await hlPage.evaluate(() => [...document.querySelectorAll('[data-hl-graph-point]')].map(c => [c.getAttribute('cx'), c.getAttribute('cy')]));
  const panelAfter = await hlPage.evaluate(() => ['mD0', 'mV0', 'mFEmit', 'mFObs', 'mDeltaF', 'mZ', 'mLamEmit', 'mLamObs'].map(id => document.getElementById(id).textContent));
  assert.deepEqual(graphPtsAfter, graphPtsBefore, 'Present-day graph points must stay stationary as scale factor a changes');
  assert.deepEqual(panelAfter, panelBefore, 'Present-day measurement panel values must stay stable while animation runs');
  checks += 2;

  /* 3. Show/hide waves checkbox + Follow light signal control */
  await hlPage.locator('#showWaves').uncheck();
  const wavesHidden = await hlPage.evaluate(() => [...document.querySelectorAll('[data-hl-wave]')].every(w => w.getAttribute('visibility') === 'hidden'));
  assert.equal(wavesHidden, true, 'Unchecking #showWaves must hide all light waves');
  await hlPage.locator('#showWaves').check();
  const wavesVisible = await hlPage.evaluate(() => [...document.querySelectorAll('[data-hl-wave]')].every(w => w.getAttribute('visibility') === 'visible'));
  assert.equal(wavesVisible, true, 'Checking #showWaves must restore all light waves');

  await hlPage.locator('#reset').click();
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).selectedId, 'G12', 'Reset must preserve selected galaxy');
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).a, 1.0, 'Reset must restore a = 1.00');
  await hlPage.locator('#followSignal').click();
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(2.0));
  const sigEarly = await hlPage.evaluate(() => {
    const pkt = document.querySelector('[data-hl-signal-packet]');
    const br = document.querySelector('[data-hl-crest-bracket="true"]');
    return pkt && br ? {
      id: pkt.getAttribute('data-hl-signal-packet'),
      progress: Number(pkt.getAttribute('data-hl-signal-progress')),
      stretch: Number(pkt.getAttribute('data-hl-signal-stretch')),
      bracketPx: Number(br.getAttribute('data-hl-bracket-px')),
      bracketRatio: Number(br.getAttribute('data-hl-bracket-ratio')),
      arrived: pkt.getAttribute('data-hl-signal-arrived') === 'true'
    } : null;
  });
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(6.5));
  const sigMid = await hlPage.evaluate(() => {
    const pkt = document.querySelector('[data-hl-signal-packet]');
    const br = document.querySelector('[data-hl-crest-bracket="true"]');
    return pkt && br ? {
      id: pkt.getAttribute('data-hl-signal-packet'),
      progress: Number(pkt.getAttribute('data-hl-signal-progress')),
      stretch: Number(pkt.getAttribute('data-hl-signal-stretch')),
      bracketPx: Number(br.getAttribute('data-hl-bracket-px')),
      bracketRatio: Number(br.getAttribute('data-hl-bracket-ratio')),
      arrived: pkt.getAttribute('data-hl-signal-arrived') === 'true'
    } : null;
  });
  assert.ok(sigEarly && sigMid && sigMid.id === 'G12' && sigMid.progress > 0.35 && sigMid.progress < 0.8 && sigMid.stretch > 1.1 && !sigMid.arrived, `Tracked signal mid-flight check failed: ${JSON.stringify(sigMid)}`);
  assert.ok(sigMid.bracketPx > sigEarly.bracketPx && sigMid.bracketRatio > sigEarly.bracketRatio, `Live crest-spacing bracket must widen as signal propagates (${JSON.stringify(sigEarly)} -> ${JSON.stringify(sigMid)})`);
  checks += 6;

  if (SAVE_SHOTS) {
    await hlPage.screenshot({ path: 'stage11-screenshots/hubble-law-2d-selected-signal-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 3b. Late-launched signal regression check (F15B-4-R3): launching G12 at t=12s restarts cleanly at a=1.00 and finishes before endpoint */
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(12.0));
  await hlPage.locator('#followSignal').click();
  const lateLaunch = await hlPage.evaluate(() => ({
    st: window._hubbleTestState(),
    readout: document.getElementById('animReadout').textContent
  }));
  assert.ok(lateLaunch.st.t < 1.0 && lateLaunch.st.a < 1.05, `Late-launched G12 signal must restart from a=1.00 (got t=${lateLaunch.st.t}, a=${lateLaunch.st.a})`);
  assert.equal(lateLaunch.st.signal?.restartedForSignal, true, 'Late-launched G12 signal must set restartedForSignal flag');
  assert.match(lateLaunch.readout, /Restarted from a = 1\.00/i, 'Late-launched signal must display explicit restart indication');
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(13.5));
  const lateArr = await hlPage.evaluate(() => document.querySelector('[data-hl-signal-packet]')?.getAttribute('data-hl-signal-arrived'));
  assert.equal(lateArr, 'true', 'Restarted late-launched G12 signal must arrive cleanly before the 16s endpoint');
  checks += 4;

  /* 4. Monotonic expansion endpoint auto-pause + zero idle rAF + Play from endpoint restarts at a = 1.00 with selection preserved */
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(16.0));
  const endSt = await hlPage.evaluate(() => window._hubbleTestState());
  assert.equal(endSt.a, 1.55, 'Endpoint must stop at a = 1.55');
  assert.equal(endSt.playing, false, 'Playback must pause automatically at expansion endpoint');
  assert.equal(endSt.endpointReached, true, 'Endpoint flag must be true at a = 1.55');
  assert.equal(endSt.rafScheduled, false, 'Zero idle rAF must be scheduled at endpoint');
  if (SAVE_SHOTS) {
    await hlPage.screenshot({ path: 'stage11-screenshots/hubble-law-2d-endpoint-1440.png', fullPage: true, animations: 'disabled' });
  }
  await hlPage.locator('#playPause').click();
  const restartSt = await hlPage.evaluate(() => window._hubbleTestState());
  assert.equal(restartSt.playing, true, 'Play from endpoint must restart playback');
  assert.ok(restartSt.a < 1.15, `Play from endpoint must restart near a = 1.00 (got ${restartSt.a})`);
  assert.equal(restartSt.selectedId, 'G12', 'Restarting from endpoint must preserve selection');
  /* Pause & verify zero idle rAF */
  await hlPage.locator('#playPause').click();
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).rafScheduled, false, 'Pausing must cancel pending rAF');
  /* Clicking active galaxy again or clicking Overview clears selection */
  await hlPage.locator('[data-hl-galaxy="G12"]').click();
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).selectedId, null, 'Clicking active galaxy again must return to overview');
  await hlPage.locator('[data-hl-galaxy="G6"]').click();
  await hlPage.locator('#clearSelection').click();
  assert.equal((await hlPage.evaluate(() => window._hubbleTestState())).selectedId, null, 'Overview button must clear selection');
  checks += 10;

  /* 5. 3/3 viewport coverage (1440, 768, 390), 44px non-overlapping mobile hit targets & compact layout */
  await hlPage.locator('[data-hl-galaxy="G6"]').click();
  await hlPage.evaluate(() => window._hubbleSetTimeForTest(0));
  for (const vp of VIEWPORTS) {
    const expectCompactPre = vp.width <= 560;
    await hlPage.setViewportSize({ width: vp.width, height: vp.height });
    await hlPage.waitForFunction(
      exp => document.querySelector('#spaceViz [data-hl-layout]')?.getAttribute('data-hl-layout') === exp,
      expectCompactPre ? 'compact' : 'desktop',
      { timeout: 2000 }
    );
    await hlPage.waitForTimeout(50);
    const lay = await hlPage.evaluate(() => {
      const spaceRoot = document.querySelector('#spaceViz [data-hl-layout]');
      const spaceHudText = document.querySelector('#spaceViz [data-hl-frame-hud] text');
      const graphTick = document.querySelector('#graphViz .graph-y-tick');
      const graphXTitle = document.querySelector('#graphViz .graph-x-title');
      const hits = [...document.querySelectorAll('#spaceViz [data-hl-hit]')].map(c => {
        const r = c.getBoundingClientRect();
        return { id: c.getAttribute('data-hl-hit'), w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
      });
      let minSep = Infinity, minPair = '';
      for (let i = 0; i < hits.length; i++) {
        for (let j = i + 1; j < hits.length; j++) {
          const d = Math.hypot(hits[i].cx - hits[j].cx, hits[i].cy - hits[j].cy);
          if (d < minSep) { minSep = d; minPair = `${hits[i].id}-${hits[j].id}`; }
        }
      }
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        spaceWidth: document.getElementById('spaceViz').getBoundingClientRect().width,
        graphWidth: document.getElementById('graphViz').getBoundingClientRect().width,
        spaceLayout: spaceRoot?.getAttribute('data-hl-layout'),
        graphLayout: document.getElementById('graphViz')?.getAttribute('data-hl-graph-layout'),
        spaceHudPx: spaceHudText ? spaceHudText.getBoundingClientRect().height : 0,
        graphTickPx: graphTick ? graphTick.getBoundingClientRect().height : 0,
        graphTitlePx: graphXTitle ? graphXTitle.getBoundingClientRect().height : 0,
        minHitW: Math.min(...hits.map(h => h.w)),
        minHitH: Math.min(...hits.map(h => h.h)),
        minSep,
        minPair
      };
    });
    assert.ok(lay.scrollWidth <= lay.innerWidth + 1, `hubble-law overflow at ${vp.width}px: ${lay.scrollWidth} > ${lay.innerWidth}`);
    assert.ok(lay.spaceWidth > 260 && lay.graphWidth > 260, `hubble-law SVGs too narrow at ${vp.width}px`);
    const expectCompact = vp.width <= 560;
    assert.equal(lay.spaceLayout, expectCompact ? 'compact' : 'desktop', `hubble-law #spaceViz layout mismatch at ${vp.width}px`);
    assert.equal(lay.graphLayout, expectCompact ? 'compact' : 'desktop', `hubble-law #graphViz layout mismatch at ${vp.width}px`);
    assert.ok(lay.minHitW >= 43.5 && lay.minHitH >= 43.5, `Galaxy hit targets must be >= 44px at ${vp.width}px (got ${lay.minHitW.toFixed(1)}x${lay.minHitH.toFixed(1)})`);
    assert.ok(lay.minSep >= 43.5, `Galaxy hit-target separation too tight at ${vp.width}px (${lay.minPair}: ${lay.minSep.toFixed(1)}px)`);
    if (expectCompact) {
      assert.ok(lay.spaceHudPx >= 9.0, `Mobile #spaceViz HUD text too small at ${vp.width}px: ${lay.spaceHudPx.toFixed(1)}px`);
      assert.ok(lay.graphTickPx >= 9.0, `Mobile #graphViz tick text too small at ${vp.width}px: ${lay.graphTickPx.toFixed(1)}px`);
      assert.ok(lay.graphTitlePx >= 9.0, `Mobile #graphViz axis title too small at ${vp.width}px: ${lay.graphTitlePx.toFixed(1)}px`);
    }
    hlViewports.add(vp.width);
    checks += expectCompact ? 9 : 6;
    if (SAVE_SHOTS && vp.width !== 1440) {
      await hlPage.screenshot({ path: `stage11-screenshots/hubble-law-2d-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  assert.equal(hlViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified for hubble-law');
  assert.deepEqual(hlErrors, [], `hubble-law runtime errors: ${hlErrors.join('; ')}`);
  checks += 2;
  await hlCtx.close();

  /* 6. Touch-tap galaxy selection on mobile touch context */
  const hlTouchCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const hlTouchPage = await hlTouchCtx.newPage();
  await hlTouchPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await hlTouchPage.goto(BASE + 'hubble-law.html', { waitUntil: 'domcontentloaded' });
  await hlTouchPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  await hlTouchPage.locator('#playPause').tap();
  const g8Box = await hlTouchPage.locator('[data-hl-hit="G8"]').boundingBox();
  await hlTouchPage.touchscreen.tap(g8Box.x + g8Box.width / 2, g8Box.y + g8Box.height / 2);
  assert.equal((await hlTouchPage.evaluate(() => window._hubbleTestState())).selectedId, 'G8', 'Touch tap on mobile must select G8');
  checks++;
  await hlTouchCtx.close();

  /* 7. Reduced-motion: starts paused at a = 1.00 with strictly 0 idle rAF calls; user can still click Play */
  const hlRmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await hlRmCtx.addInitScript(() => {
    window.__rafCount = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => { window.__rafCount++; return orig(cb); };
  });
  const hlRmPage = await hlRmCtx.newPage();
  await hlRmPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await hlRmPage.goto(BASE + 'hubble-law.html', { waitUntil: 'domcontentloaded' });
  await hlRmPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  await hlRmPage.waitForTimeout(300);
  assert.equal(await hlRmPage.evaluate(() => window.__rafCount), 0, 'hubble-law.html must issue 0 rAF calls on load under reduced-motion');
  const rmSt = await hlRmPage.evaluate(() => window._hubbleTestState());
  assert.equal(rmSt.playing, false, 'Reduced-motion must start paused');
  assert.equal(rmSt.a, 1.0, 'Reduced-motion must start at a = 1.00');
  if (SAVE_SHOTS) {
    await hlRmPage.screenshot({ path: 'stage11-screenshots/hubble-law-2d-reduced-motion-1440.png', fullPage: true, animations: 'disabled' });
  }
  await hlRmPage.locator('#playPause').click();
  assert.equal((await hlRmPage.evaluate(() => window._hubbleTestState())).playing, true, 'User must be able to explicitly activate Play under reduced-motion');
  checks += 4;
  await hlRmCtx.close();

    /* === Stage 11.4: induction.html === */
  const indCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const indPage = await indCtx.newPage();
  const indErrors = [];
  indPage.on('pageerror', err => indErrors.push(err.message));
  indPage.on('console', msg => { if (msg.type() === 'error') indErrors.push(msg.text()); });
  await indPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: '' }));
  await indPage.goto(BASE + 'induction.html', { waitUntil: 'load' });
  await indPage.locator('.osc-nav').waitFor({ timeout: 5000 });

  /* Default 3D view + stationary zero-EMF state (x = -1, v = 0) */
  assert.equal(await indPage.locator('#view3d').getAttribute('aria-pressed'), 'true', 'induction must default to 3D view');
  assert.equal(await indPage.locator('#viz3d').isVisible(), true, '#viz3d must be visible by default');
  assert.equal(await indPage.locator('#apparatus').isVisible(), false, '2D #apparatus must be hidden in 3D mode');
  assert.equal(await indPage.locator('#viz3d [data-ind-current]').count(), 0, 'Stationary magnet must omit all induced-current arrows');
  assert.equal(await indPage.locator('#viz3d [data-ind-bind]').count(), 0, 'Stationary magnet must omit Lenz B_ind arrow');
  assert.equal(await indPage.locator('#viz3d [data-ind-status]').getAttribute('data-ind-zero-cause'), 'stationary');
  assert.equal(await indPage.evaluate(() => document.getElementById('magnet').getAttribute('transform')), 'translate(240 0)', 'Legacy #magnet transform must stay synchronised in 3D view');
  checks += 7;
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-3d-stationary-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Helper to read SVG arrow vectors and End-on circulation signs */
  const readIndVectors = () => indPage.evaluate(() => {
    const scene = document.querySelector('#viz3d [data-ind-scene]');
    const cx = Number(scene.getAttribute('data-ind-coil-cx'));
    const cy = Number(scene.getAttribute('data-ind-coil-cy'));
    const arrows = Array.from(document.querySelectorAll('#viz3d [data-ind-current]')).map(el => {
      const x1 = Number(el.getAttribute('data-x1')), y1 = Number(el.getAttribute('data-y1'));
      const x2 = Number(el.getAttribute('data-x2')), y2 = Number(el.getAttribute('data-y2'));
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      const mx = (x1 + x2) / 2 - cx, my = (y1 + y2) / 2 - cy;
      return {
        side: el.getAttribute('data-ind-current-side'),
        lenzDir: Number(el.getAttribute('data-ind-lenz-dir')),
        ux: dx / L, uy: dy / L,
        cross2d: mx * dy - my * dx
      };
    });
    const bEl = document.querySelector('#viz3d [data-ind-bind]');
    let bind = null;
    if (bEl) {
      const x1 = Number(bEl.getAttribute('data-x1')), y1 = Number(bEl.getAttribute('data-y1'));
      const x2 = Number(bEl.getAttribute('data-x2')), y2 = Number(bEl.getAttribute('data-y2'));
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      bind = { x1, y1, x2, y2, ux: dx / L, uy: dy / L, lenzDir: Number(bEl.getAttribute('data-ind-lenz-dir')) };
    }
    return {
      cx, cy,
      visibleTurns: Number(scene.getAttribute('data-ind-visible-turns')),
      minX: Number(scene.getAttribute('data-ind-coil-min-x')),
      maxX: Number(scene.getAttribute('data-ind-coil-max-x')),
      minY: Number(scene.getAttribute('data-ind-coil-min-y')),
      maxY: Number(scene.getAttribute('data-ind-coil-max-y')),
      zeroCause: document.querySelector('#viz3d [data-ind-status]').getAttribute('data-ind-zero-cause'),
      arrows,
      bind
    };
  });
  const indDot = (a, b) => a.ux * b.ux + a.uy * b.uy;

  /* 1. Approaching peak (x = -0.5, v = +1): emf < 0, lenzDir = +1 (+x) */
  await indPage.evaluate(() => { frozen = true; active = false; move(-0.5, 1000, 1); sample(1000, emf, true); draw(); });
  const appVec = await readIndVectors();
  assert.equal(appVec.arrows.length, 4, 'Approaching peak must render 4 induced-current arrows');
  assert.ok(appVec.bind && appVec.bind.lenzDir === 1, 'Approaching peak (x=-0.5, v=+1) must show B_ind along +x');
  assert.equal(await indPage.evaluate(() => document.getElementById('magnet').getAttribute('transform')), 'translate(300 0)');
  checks += 3;
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-3d-approaching-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 2. Flux peak (x = 0, v = +1): exact zero EMF, 0 current/B_ind elements, depth-split coil occlusion verified */
  await indPage.evaluate(() => { frozen = true; active = false; move(0, 1500, 1); sample(1500, emf, true); draw(); });
  const peakVec = await readIndVectors();
  assert.equal(peakVec.arrows.length, 0, 'Flux peak (x=0) must omit all induced-current arrows');
  assert.equal(peakVec.bind, null, 'Flux peak (x=0) must omit Lenz B_ind arrow');
  assert.equal(peakVec.zeroCause, 'flux-peak', 'Flux peak must report flux-peak zero cause');
  const depthOrder = await indPage.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll('#viz3d [data-ind-scene] > *'));
    const backIdx = [], magIdx = [], frontIdx = [];
    nodes.forEach((n, i) => {
      if (n.getAttribute('data-ind-coil-half') === 'back') backIdx.push(i);
      if (n.getAttribute('data-ind-magnet') === 'true') magIdx.push(i);
      if (n.getAttribute('data-ind-coil-half') === 'front') frontIdx.push(i);
    });
    return {
      minBack: Math.min(...backIdx), maxBack: Math.max(...backIdx),
      minMag: Math.min(...magIdx), maxMag: Math.max(...magIdx),
      minFront: Math.min(...frontIdx), maxFront: Math.max(...frontIdx)
    };
  });
  assert.ok(depthOrder.minBack < depthOrder.minMag && depthOrder.maxFront > depthOrder.maxMag, 'Depth-split coil must draw back windings behind magnet and front windings in front at x=0');
  checks += 4;
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-3d-flux-peak-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 3. Exiting peak (x = +0.5, v = +1): emf > 0, lenzDir = -1 (-x), all arrows reverse */
  await indPage.evaluate(() => { frozen = true; active = false; move(0.5, 2000, 1); sample(2000, emf, true); draw(); });
  const exitVec = await readIndVectors();
  assert.equal(exitVec.arrows.length, 4);
  assert.ok(exitVec.bind && exitVec.bind.lenzDir === -1, 'Exiting peak (x=+0.5, v=+1) must show B_ind along -x');
  assert.ok(indDot(appVec.bind, exitVec.bind) < -0.95, 'B_ind arrow must reverse in SVG coordinates between x=-0.5 and x=+0.5');
  for (const side of ['front', 'back']) {
    const a1 = appVec.arrows.find(a => a.side === side);
    const a2 = exitVec.arrows.find(a => a.side === side);
    assert.ok(indDot(a1, a2) < -0.95, `Induced current arrow (${side}) must reverse between x=-0.5 and x=+0.5`);
  }
  checks += 5;
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-3d-exiting-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 4. End-on View (+x -> -x) coordinate-derived circulation & reversal checks */
  await indPage.locator('#camEnd').click();
  assert.equal(await indPage.locator('#camEnd').getAttribute('aria-pressed'), 'true');
  assert.match((await indPage.locator('#viz3d [data-ind-view-label]').textContent()) || '', /End-on \(\+x to -x\)/);

  /* At x = -0.5, v = +1 (lenzDir = +1, B_ind toward viewer +x) => CCW (cross2d < 0) */
  await indPage.evaluate(() => { frozen = true; active = false; move(-0.5, 2500, 1); draw(); });
  const endCCW = await readIndVectors();
  assert.equal(endCCW.arrows.length, 4);
  assert.ok(endCCW.arrows.every(a => a.cross2d < 0), 'End-on (+x -> -x) at x=-0.5, v=+1 must show CCW circulation (cross2d < 0)');
  assert.ok(endCCW.bind && endCCW.bind.x2 > endCCW.bind.x1, 'End-on B_ind (+x) must point toward +x');
  checks += 4;
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-3d-endon-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* At x = +0.5, v = +1 (lenzDir = -1, B_ind away -x) => CW (cross2d > 0) */
  await indPage.evaluate(() => { frozen = true; active = false; move(0.5, 3000, 1); draw(); });
  const endCW = await readIndVectors();
  assert.ok(endCW.arrows.every(a => a.cross2d > 0), 'End-on (+x -> -x) at x=+0.5, v=+1 must show CW circulation (cross2d > 0)');
  assert.ok(endCW.bind && endCW.bind.x2 < endCW.bind.x1, 'End-on B_ind (-x) must point toward -x');

  /* Reversing motion at x = +0.5, v = -1 (lenzDir = +1) => reverses back to CCW */
  await indPage.evaluate(() => { frozen = true; active = false; x = 0.6; move(0.5, 3500, -1); draw(); });
  const endRev = await readIndVectors();
  assert.ok(endRev.arrows.every(a => a.cross2d < 0), 'End-on (+x -> -x) at x=+0.5, v=-1 must reverse back to CCW');

  /* Zero-current state in End-on View contains 0 current and 0 B_ind SVG elements */
  await indPage.evaluate(() => { stop(4000); });
  assert.equal(await indPage.locator('#viz3d [data-ind-current]').count(), 0, 'End-on zero-current state must omit current arrows');
  assert.equal(await indPage.locator('#viz3d [data-ind-bind]').count(), 0, 'End-on zero-current state must omit B_ind arrow');
  checks += 5;

  /* 5. Physical vs. visual scaling: changing #turns changes visible winding density WITHOUT changing coil physical envelope */
  await indPage.locator('#camIso').click();
  await indPage.locator('#turns').evaluate(el => { el.value = '50'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const coil50 = await readIndVectors();
  await indPage.locator('#turns').evaluate(el => { el.value = '500'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const coil500 = await readIndVectors();
  assert.ok(coil500.visibleTurns > coil50.visibleTurns, 'Visible winding count must increase from N=50 to N=500');
  assert.ok(Math.abs(coil500.minX - coil50.minX) < 3 && Math.abs(coil500.maxX - coil50.maxX) < 3, 'Coil axial span must remain fixed when N changes');
  assert.ok(Math.abs(coil500.minY - coil50.minY) < 3 && Math.abs(coil500.maxY - coil50.maxY) < 3, 'Coil radial envelope must remain fixed when N changes');
  await indPage.locator('#turns').evaluate(el => { el.value = '200'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  checks += 3;

  /* 6. Overlay toggle, 3D <-> 2D switch, keyboard orbit & falsifiable Tab focus exit */
  await indPage.evaluate(() => { frozen = true; active = false; move(-0.5, 4500, 1); draw(); });
  const beforeSwitch = await indPage.locator('#result').textContent();
  await indPage.locator('#showLenz').uncheck();
  assert.equal(await indPage.locator('#viz3d [data-ind-current]').count(), 0, 'Unchecking #showLenz must hide current arrows');
  assert.equal(await indPage.locator('#viz3d [data-ind-bind]').count(), 0, 'Unchecking #showLenz must hide B_ind arrow');
  assert.equal(await indPage.locator('#result').textContent(), beforeSwitch, '#showLenz toggle must not alter physical state');
  await indPage.locator('#showLenz').check();

  await indPage.locator('#view2d').click();
  assert.equal(await indPage.locator('#apparatus').isVisible(), true, '2D fallback #apparatus must become visible');
  assert.equal(await indPage.locator('#viz3d').isVisible(), false, '#viz3d must hide in 2D mode');
  assert.equal(await indPage.locator('#result').textContent(), beforeSwitch, 'Switching to 2D must preserve state');
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-2d-fallback-1440.png', fullPage: true, animations: 'disabled' });
  }
  await indPage.locator('#view3d').click();
  assert.equal(await indPage.locator('#result').textContent(), beforeSwitch, 'Switching back to 3D must preserve state');

  await indPage.locator('#viz3d').focus();
  await indPage.keyboard.press('Shift+ArrowRight');
  assert.equal(await indPage.locator('#result').textContent(), beforeSwitch, 'Keyboard orbit must not alter physical state');
  await indPage.keyboard.press('Home');
  assert.equal(await indPage.locator('#camIso').getAttribute('aria-pressed'), 'true', 'Home key must reset to 3/4 view');
  await indPage.keyboard.press('Tab');
  assert.notEqual(await indPage.evaluate(() => document.activeElement?.id), 'viz3d', 'Tab must cleanly exit focus from #viz3d');
  checks += 10;

  /* Direct 3D closed-circuit continuity & magnet interaction tests (pointer drag + keyboard Left/Right) */
  assert.equal(await indPage.locator('#viz3d [data-ind-circuit-bridge="true"]').count(), 1, 'Closed-circuit galvanometer bridge must be rendered');
  assert.equal(await indPage.locator('#viz3d [data-ind-galv-terminal="left"]').count(), 1, 'Left galvanometer terminal must be rendered');
  assert.equal(await indPage.locator('#viz3d [data-ind-galv-terminal="right"]').count(), 1, 'Right galvanometer terminal must be rendered');

  await indPage.locator('#reset').click();
  await indPage.locator('#camIso').click();
  const magBox = await indPage.locator('#viz3d [data-ind-magnet="true"]').first().boundingBox();
  assert.ok(magBox && magBox.width > 5 && magBox.height > 5, '3D magnet polygon must have valid hit target');
  const dragStartX = magBox.x + magBox.width / 2;
  const dragStartY = magBox.y + magBox.height / 2;
  await indPage.mouse.move(dragStartX, dragStartY);
  await indPage.mouse.down();
  await indPage.mouse.move(dragStartX + 70, dragStartY, { steps: 6 });
  const midDrag = await indPage.evaluate(() => ({ x, velocity, emf }));
  assert.ok(midDrag.x > -0.95, `Direct 3D pointer drag must advance magnet x from -1 (got ${midDrag.x})`);
  assert.ok(midDrag.velocity > 0 && midDrag.emf < 0, `Dragging magnet right from x=-1 toward coil must induce negative EMF (got v=${midDrag.velocity}, emf=${midDrag.emf})`);
  await indPage.mouse.up();
  const afterDrop = await indPage.evaluate(() => ({
    velocity, emf,
    zeroCause: document.querySelector('#viz3d [data-ind-status]').getAttribute('data-ind-zero-cause'),
    curCount: document.querySelectorAll('#viz3d [data-ind-current]').length,
    bindCount: document.querySelectorAll('#viz3d [data-ind-bind]').length
  }));
  assert.equal(afterDrop.velocity, 0, 'Releasing 3D magnet pointer must zero velocity');
  assert.equal(afterDrop.emf, 0, 'Releasing 3D magnet pointer must return EMF to zero');
  assert.equal(afterDrop.zeroCause, 'stationary', 'Releasing 3D magnet pointer must show stationary zero cause');
  assert.equal(afterDrop.curCount, 0, 'Releasing 3D magnet pointer must clear current arrows');
  assert.equal(afterDrop.bindCount, 0, 'Releasing 3D magnet pointer must clear B_ind arrow');

  /* Direct 3D keyboard ArrowRight / ArrowLeft moves magnet WITHOUT orbiting camera */
  await indPage.locator('#reset').click();
  await indPage.locator('#viz3d').focus();
  const beforeKey = await indPage.evaluate(() => ({ x, camYaw, camPitch }));
  await indPage.keyboard.press('ArrowRight');
  const afterRight = await indPage.evaluate(() => ({ x, emf, camYaw, camPitch }));
  assert.ok(Math.abs(afterRight.x - (beforeKey.x + 0.05)) < 1e-6, 'ArrowRight on #viz3d must advance magnet by +0.05 m');
  assert.ok(afterRight.emf < 0, 'ArrowRight from x=-1 must induce negative EMF');
  assert.equal(afterRight.camYaw, beforeKey.camYaw, 'ArrowRight must not change camera yaw');
  assert.equal(afterRight.camPitch, beforeKey.camPitch, 'ArrowRight must not change camera pitch');
  await indPage.keyboard.press('ArrowLeft');
  const afterLeft = await indPage.evaluate(() => ({ x, camYaw, camPitch }));
  assert.ok(Math.abs(afterLeft.x - beforeKey.x) < 1e-6, 'ArrowLeft on #viz3d must return magnet to initial x');
  assert.equal(afterLeft.camYaw, beforeKey.camYaw, 'ArrowLeft must not change camera yaw');
  assert.equal(afterLeft.camPitch, beforeKey.camPitch, 'ArrowLeft must not change camera pitch');
  checks += 18;

  /* Zero idle 3D redraws while frozen/stationary */
  await indPage.evaluate(() => { frozen = true; active = false; stop(5000); });
  const rBefore = await indPage.evaluate(() => render3dCount);
  await indPage.waitForTimeout(300);
  const rAfter = await indPage.evaluate(() => render3dCount);
  assert.equal(rAfter, rBefore, 'Idle/frozen induction scene must execute 0 3D redraws');
  checks++;

  /* Responsive checks across 1440 / 768 / 390 px + mobile active Lenz capture */
  const indViewports = new Set();
  await indPage.locator('#reset').click();
  for (const vp of [{ width: 1440, height: 900, tag: '1440' }, { width: 768, height: 1024, tag: '768' }, { width: 390, height: 844, tag: '390' }]) {
    await indPage.setViewportSize({ width: vp.width, height: vp.height });
    const lay = await indPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      vizWidth: document.getElementById('viz3d').getBoundingClientRect().width
    }));
    assert.ok(lay.scrollWidth <= lay.innerWidth + 1, `induction overflow at ${vp.width}px: ${lay.scrollWidth} > ${lay.innerWidth}`);
    assert.ok(lay.vizWidth > 260, `induction #viz3d too narrow at ${vp.width}px`);
    indViewports.add(vp.width);
    checks += 2;
    if (SAVE_SHOTS && vp.width !== 1440) {
      await indPage.screenshot({ path: `stage11-screenshots/induction-3d-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  await indPage.setViewportSize({ width: 390, height: 844 });
  await indPage.evaluate(() => { frozen = true; active = false; move(-0.5, 5500, 1); sample(5500, emf, true); draw(); });
  assert.equal(await indPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'No overflow in 390px active Lenz state');
  if (SAVE_SHOTS) {
    await indPage.screenshot({ path: 'stage11-screenshots/induction-3d-approaching-390.png', fullPage: true, animations: 'disabled' });
  }
  assert.equal(indViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified for induction');
  assert.deepEqual(indErrors, [], `induction runtime errors: ${indErrors.join('; ')}`);
  checks += 3;
  await indCtx.close();


  /* ============================================================================
     Stage 11.5: Electric Field & Potential 3D (electric-field.html)
     ============================================================================ */
  const efCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const efPage = await efCtx.newPage();
  const efErrors = [];
  efPage.on('pageerror', e => efErrors.push(`pageerror: ${e.message}`));
  efPage.on('console', m => { if (m.type() === 'error') efErrors.push(`console.error: ${m.text()}`); });
  await efPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await efPage.addInitScript(() => {
    window.__efRafCount = 0;
    const origRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = function(cb) {
      window.__efRafCount++;
      return origRaf.call(window, cb);
    };
  });

  await efPage.goto(BASE + 'electric-field.html', { waitUntil: 'domcontentloaded' });
  await efPage.locator('.osc-nav').waitFor({ timeout: 5000 });

  /* Default 3D + 1D graphs state & preserved 1D contracts */
  const efInit = await efPage.evaluate(() => {
    const root = document.querySelector('#viz3d [data-ef3d-mode]');
    const probeE = document.querySelectorAll('#viz3d [data-ef3d-probe-e]');
    const invalidCoords = [];
    for (const el of document.querySelectorAll('#viz3d polygon, #viz3d polyline, #viz3d path, #viz3d line, #viz3d circle')) {
      for (const attr of ['points', 'd', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r']) {
        const val = el.getAttribute(attr);
        if (val && (/NaN|Infinity/i.test(val))) invalidCoords.push(`${el.tagName}.${attr}=${val}`);
      }
    }
    return {
      mode: root?.getAttribute('data-ef3d-mode'),
      preset: root?.getAttribute('data-ef3d-preset'),
      quads: Number(root?.getAttribute('data-ef3d-surface-quads')),
      arrows: Number(root?.getAttribute('data-ef3d-field-arrows')),
      probeCount1d: document.querySelectorAll('[data-probe]').length,
      probeECount3d: probeE.length,
      probeEx3d: probeE.length ? Number(probeE[0].getAttribute('data-ef3d-ex')) : NaN,
      result: document.getElementById('result').textContent,
      invalidCoords
    };
  });
  assert.equal(efInit.mode, '3d', 'electric-field default mode must be 3d');
  assert.equal(efInit.preset, 'iso', 'electric-field default preset must be iso');
  assert.ok(efInit.quads > 100, `Expected >100 potential surface quads, got ${efInit.quads}`);
  assert.ok(efInit.arrows > 20, `Expected >20 base-plane E arrows, got ${efInit.arrows}`);
  assert.equal(efInit.probeCount1d, 2, '1D graph [data-probe] contract must remain strictly 2');
  assert.equal(efInit.probeECount3d, 1, 'Dipole midpoint must render 3D probe E arrow');
  assert.ok(efInit.probeEx3d > 100, 'Dipole midpoint (+5/-5 at ±0.75m) must have positive Ex > 100 N/C');
  assert.match(efInit.result, /Potential:\s*0\s*V/, 'Dipole midpoint potential must be 0 V');
  assert.deepEqual(efInit.invalidCoords, [], `Invalid SVG coords in #viz3d: ${efInit.invalidCoords.join(', ')}`);
  checks += 9;

  if (SAVE_SHOTS) {
    await efPage.screenshot({ path: 'stage11-screenshots/electric-field-3d-default-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Equal positive charges midpoint: V > 0, E = 0 -> probe E arrow strictly omitted */
  await efPage.locator('#q2').fill('5');
  await efPage.locator('#q2').dispatchEvent('input');
  const efLikeMid = await efPage.evaluate(() => ({
    probeECount: document.querySelectorAll('#viz3d [data-ef3d-probe-e]').length,
    hudRight: document.querySelector('#viz3d [data-ef3d-hud-right]')?.textContent || '',
    result: document.getElementById('result').textContent
  }));
  assert.equal(efLikeMid.probeECount, 0, 'Equal positive charges midpoint (E=0) must omit 3D probe E arrow');
  assert.match(efLikeMid.hudRight, /E = 0 N\/C/, 'HUD must state E = 0 N/C at like-charge midpoint');
  assert.match(efLikeMid.result, /Electric field:\s*0\s*N\/C/, 'Result must show 0 N/C at like-charge midpoint');
  checks += 3;

  if (SAVE_SHOTS) {
    await efPage.screenshot({ path: 'stage11-screenshots/electric-field-3d-like-midpoint-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Singularity at nonzero charge: probe E arrow omitted, undefined reported */
  await efPage.locator('#p').fill('-0.75');
  await efPage.locator('#p').dispatchEvent('input');
  const efSing = await efPage.evaluate(() => ({
    probeECount: document.querySelectorAll('#viz3d [data-ef3d-probe-e]').length,
    hudRight: document.querySelector('#viz3d [data-ef3d-hud-right]')?.textContent || '',
    result: document.getElementById('result').textContent
  }));
  assert.equal(efSing.probeECount, 0, 'Singularity must omit 3D probe E arrow');
  assert.match(efSing.hudRight, /undefined/i);
  assert.match(efSing.result, /undefined/i);
  checks += 3;

  /* Coincident opposite charges cancel cleanly (not undefined) */
  await efPage.evaluate(() => {
    for (const [id, val] of [['q1', 5], ['q2', -5], ['a', 0], ['b', 0], ['p', 0]]) {
      const el = document.getElementById(id);
      el.value = String(val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  const efCancel = await efPage.evaluate(() => ({
    probeECount: document.querySelectorAll('#viz3d [data-ef3d-probe-e]').length,
    fieldArrows: document.querySelectorAll('#viz3d [data-ef3d-field-arrow]').length,
    noteHidden: document.getElementById('calculationNote').hidden,
    result: document.getElementById('result').textContent
  }));
  assert.equal(efCancel.probeECount, 0);
  assert.equal(efCancel.fieldArrows, 0);
  assert.equal(efCancel.noteHidden, false, 'Coincident cancellation note must be visible');
  assert.match(efCancel.result, /Potential:\s*0\s*V/);
  checks += 4;

  /* Four-quadrant direction check: away from +Q and toward -Q */
  for (const [qSign, expectedSign] of [[5, 1], [-5, -1]]) {
    await efPage.evaluate((qv) => {
      for (const [id, val] of [['q1', qv], ['q2', 0], ['a', 0], ['b', 2], ['p', 1]]) {
        const el = document.getElementById(id);
        el.value = String(val);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, qSign);
    const quadCheck = await efPage.evaluate(() => {
      const arrows = [...document.querySelectorAll('#viz3d [data-ef3d-field-arrow]')];
      const quads = { pp: 0, np: 0, nn: 0, pn: 0 };
      let wrongSign = 0;
      for (const a of arrows) {
        const gx = Number(a.getAttribute('data-ef3d-gx'));
        const gz = Number(a.getAttribute('data-ef3d-gz'));
        const ex = Number(a.getAttribute('data-ef3d-ex'));
        const ez = Number(a.getAttribute('data-ef3d-ez'));
        if (gx === 0 || gz === 0) continue;
        const radial = gx * ex + gz * ez;
        if (gx > 0 && gz > 0) quads.pp++;
        else if (gx < 0 && gz > 0) quads.np++;
        else if (gx < 0 && gz < 0) quads.nn++;
        else if (gx > 0 && gz < 0) quads.pn++;
        if (radial === 0) wrongSign++;
      }
      const dots = arrows
        .map(a => {
          const gx = Number(a.getAttribute('data-ef3d-gx'));
          const gz = Number(a.getAttribute('data-ef3d-gz'));
          const ex = Number(a.getAttribute('data-ef3d-ex'));
          const ez = Number(a.getAttribute('data-ef3d-ez'));
          return gx * ex + gz * ez;
        });
      return { quads, dots };
    });
    assert.ok(quadCheck.quads.pp > 0 && quadCheck.quads.np > 0 && quadCheck.quads.nn > 0 && quadCheck.quads.pn > 0, `All 4 quadrants must have E arrows for q=${qSign}`);
    assert.ok(quadCheck.dots.every(d => expectedSign > 0 ? d > 0 : d < 0), `All E arrows must point ${expectedSign > 0 ? 'away from +Q' : 'toward -Q'}`);
    checks += 2;
  }

  /* Restore default dipole for camera presets, orbit, drag, fallback & screenshots */
  await efPage.evaluate(() => {
    for (const [id, val] of [['q1', 5], ['q2', -5], ['a', -0.75], ['b', 0.75], ['p', 0], ['vmax', 100], ['emax', 200]]) {
      const el = document.getElementById(id);
      el.value = String(val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  const dipoleBeforeCam = await efPage.evaluate(() => ({
    a: document.getElementById('a').value,
    b: document.getElementById('b').value,
    p: document.getElementById('p').value,
    result: document.getElementById('result').textContent
  }));

  /* Camera presets: Top view (exact pi/2), Side view (pitch=0), Reset view */
  await efPage.locator('#camTop').click();
  const efTop = await efPage.evaluate(() => {
    const root = document.querySelector('#viz3d [data-ef3d-mode]');
    return {
      preset: root.getAttribute('data-ef3d-preset'),
      pitch: Number(root.getAttribute('data-cam-pitch')),
      result: document.getElementById('result').textContent
    };
  });
  assert.equal(efTop.preset, 'top');
  assert.ok(Math.abs(efTop.pitch - Math.PI / 2) < 1e-3, `Top view must use exact pi/2 pitch, got ${efTop.pitch}`);
  assert.equal(efTop.result, dipoleBeforeCam.result);
  checks += 3;
  if (SAVE_SHOTS) {
    await efPage.screenshot({ path: 'stage11-screenshots/electric-field-3d-top-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Horizontal-only orbit from Top View must change yaw while preserving exact pi/2 pitch;
     deliberate vertical drag must transition pitch away from pi/2 */
  const topBox = await efPage.locator('#viz3d').boundingBox();
  await efPage.mouse.move(topBox.x + 80, topBox.y + 80);
  await efPage.mouse.down();
  await efPage.mouse.move(topBox.x + 170, topBox.y + 80, { steps: 5 });
  await efPage.mouse.up();
  const afterTopHoriz = await efPage.evaluate(() => {
    const root = document.querySelector('#viz3d [data-ef3d-mode]');
    return {
      yaw: Number(root.getAttribute('data-cam-yaw')),
      pitch: Number(root.getAttribute('data-cam-pitch')),
      result: document.getElementById('result').textContent
    };
  });
  assert.ok(Math.abs(afterTopHoriz.yaw) > 0.1, `Horizontal drag from Top View must change yaw, got ${afterTopHoriz.yaw}`);
  assert.ok(Math.abs(afterTopHoriz.pitch - Math.PI / 2) < 1e-3, `Horizontal drag from Top View must preserve exact pi/2 pitch, got ${afterTopHoriz.pitch}`);
  assert.equal(afterTopHoriz.result, dipoleBeforeCam.result);

  /* Small-displacement vertical continuity test from Top View across 1..12 px (including 3 -> 4 px):
     every 1 px vertical movement must change pitch smoothly by ~0.008 rad with zero jump */
  await efPage.locator('#camTop').click();
  await efPage.mouse.move(topBox.x + 80, topBox.y + 140);
  await efPage.mouse.down();
  let prevPitch = Math.PI / 2;
  for (const dy of [-1, -2, -3, -4, -5, -8, -12]) {
    await efPage.mouse.move(topBox.x + 80, topBox.y + 140 + dy);
    const curPitch = await efPage.evaluate(() => Number(document.querySelector('#viz3d [data-ef3d-mode]').getAttribute('data-cam-pitch')));
    const delta = prevPitch - curPitch;
    assert.ok(delta > 0.002 && delta < 0.04, `Vertical drag from Top View at dy=${dy}px must change pitch smoothly without jump: prev=${prevPitch}, cur=${curPitch}, delta=${delta}`);
    prevPitch = curPitch;
    checks++;
  }
  await efPage.mouse.up();
  assert.ok(prevPitch > 1.40 && prevPitch < Math.PI / 2 - 0.05, `After -12px vertical drag from Top View, pitch must sit smoothly in intermediate band (1.40, pi/2), got ${prevPitch}`);
  if (SAVE_SHOTS) {
    await efPage.screenshot({ path: 'stage11-screenshots/electric-field-3d-top-tilt-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Larger vertical drag continues smoothly below 1.3 */
  await efPage.mouse.move(topBox.x + 80, topBox.y + 140);
  await efPage.mouse.down();
  await efPage.mouse.move(topBox.x + 80, topBox.y + 80, { steps: 6 });
  await efPage.mouse.up();
  const afterTopVert = await efPage.evaluate(() => Number(document.querySelector('#viz3d [data-ef3d-mode]').getAttribute('data-cam-pitch')));
  assert.ok(afterTopVert < 1.3, `Larger vertical drag from Top View must transition pitch below 1.3, got ${afterTopVert}`);
  checks += 5;

  await efPage.locator('#camSide').click();
  const efSide = await efPage.evaluate(() => {
    const root = document.querySelector('#viz3d [data-ef3d-mode]');
    return {
      preset: root.getAttribute('data-ef3d-preset'),
      pitch: Number(root.getAttribute('data-cam-pitch')),
      yaw: Number(root.getAttribute('data-cam-yaw')),
      result: document.getElementById('result').textContent
    };
  });
  assert.equal(efSide.preset, 'side');
  assert.ok(Math.abs(efSide.pitch) < 1e-3);
  assert.ok(Math.abs(efSide.yaw) < 1e-3);
  assert.equal(efSide.result, dipoleBeforeCam.result);
  checks += 4;
  if (SAVE_SHOTS) {
    await efPage.screenshot({ path: 'stage11-screenshots/electric-field-3d-side-1440.png', fullPage: true, animations: 'disabled' });
  }

  await efPage.locator('#camReset').click();

  /* Orbiting background does not alter charges, probe, or physical readings */
  const vizBox = await efPage.locator('#viz3d').boundingBox();
  const beforeOrbitYaw = await efPage.evaluate(() => Number(document.querySelector('#viz3d [data-ef3d-mode]').getAttribute('data-cam-yaw')));
  await efPage.mouse.move(vizBox.x + 60, vizBox.y + 60);
  await efPage.mouse.down();
  await efPage.mouse.move(vizBox.x + 140, vizBox.y + 85, { steps: 5 });
  await efPage.mouse.up();
  const afterOrbit = await efPage.evaluate(() => ({
    yaw: Number(document.querySelector('#viz3d [data-ef3d-mode]').getAttribute('data-cam-yaw')),
    a: document.getElementById('a').value,
    b: document.getElementById('b').value,
    p: document.getElementById('p').value,
    result: document.getElementById('result').textContent
  }));
  assert.ok(Math.abs(afterOrbit.yaw - beforeOrbitYaw) > 0.1, 'Background drag must orbit camera yaw');
  assert.equal(afterOrbit.a, dipoleBeforeCam.a);
  assert.equal(afterOrbit.b, dipoleBeforeCam.b);
  assert.equal(afterOrbit.p, dipoleBeforeCam.p);
  assert.equal(afterOrbit.result, dipoleBeforeCam.result);
  checks += 5;

  await efPage.locator('#camReset').click();

  /* Direct 3D charge drag: moves Q1, preserves Q2, updates separation,
     and does NOT announce intermediate drag positions in #ef3dStatus until release */
  await efPage.evaluate(() => { document.getElementById('ef3dStatus').textContent = 'BASELINE'; });
  const q1Box = await efPage.locator('#viz3d [data-ef3d-drag="a"]').boundingBox();
  const bBeforeDrag = await efPage.evaluate(() => document.getElementById('b').value);
  await efPage.mouse.move(q1Box.x + q1Box.width / 2, q1Box.y + q1Box.height / 2);
  await efPage.mouse.down();
  await efPage.mouse.move(q1Box.x + q1Box.width / 2 - 55, q1Box.y + q1Box.height / 2, { steps: 6 });
  const efMidDrag = await efPage.evaluate(() => ({
    a: Number(document.getElementById('a').value),
    b: document.getElementById('b').value,
    sep: document.getElementById('separation').textContent,
    status: document.getElementById('ef3dStatus').textContent
  }));
  assert.ok(efMidDrag.a < -0.8, `Dragging Q1 left must move #a more negative, got ${efMidDrag.a}`);
  assert.equal(efMidDrag.b, bBeforeDrag, 'Dragging Q1 must preserve Q2 position');
  assert.equal(efMidDrag.status, 'BASELINE', 'Live status must NOT announce every intermediate drag position');
  await efPage.mouse.up();
  const afterDragStatus = await efPage.evaluate(() => document.getElementById('ef3dStatus').textContent);
  assert.match(afterDragStatus, /Moved Q1 to x =/, 'Live status must announce final charge position on release');
  checks += 4;

  /* Overlay toggles & 3D <-> 2D fallback invariance */
  const resBeforeToggles = await efPage.evaluate(() => document.getElementById('result').textContent);
  await efPage.locator('#showSurface3d').uncheck();
  assert.equal(await efPage.evaluate(() => Number(document.querySelector('#viz3d [data-ef3d-mode]').getAttribute('data-ef3d-surface-quads'))), 0);
  assert.equal(await efPage.evaluate(() => document.getElementById('result').textContent), resBeforeToggles);
  await efPage.locator('#showSurface3d').check();

  await efPage.locator('#showField3d').uncheck();
  assert.equal(await efPage.evaluate(() => Number(document.querySelector('#viz3d [data-ef3d-mode]').getAttribute('data-ef3d-field-arrows'))), 0);
  assert.equal(await efPage.evaluate(() => document.getElementById('result').textContent), resBeforeToggles);
  await efPage.locator('#showField3d').check();

  await efPage.locator('#view2d').click();
  const ef2dState = await efPage.evaluate(() => ({
    vizHidden: document.getElementById('viz3d').hasAttribute('hidden'),
    vizDisplay: getComputedStyle(document.getElementById('viz3d')).display,
    camHidden: document.getElementById('camGroup').hidden,
    overlayHidden: document.getElementById('efOverlayBar').hidden,
    probeCount1d: document.querySelectorAll('[data-probe]').length,
    result: document.getElementById('result').textContent
  }));
  assert.equal(ef2dState.vizHidden, true);
  assert.equal(ef2dState.vizDisplay, 'none', '2D fallback must hide #viz3d in rendered layout');
  assert.equal(ef2dState.camHidden, true);
  assert.equal(ef2dState.overlayHidden, true);
  assert.equal(ef2dState.probeCount1d, 2);
  assert.equal(ef2dState.result, resBeforeToggles);
  checks += 10;
  if (SAVE_SHOTS) {
    await efPage.screenshot({ path: 'stage11-screenshots/electric-field-2d-fallback-1440.png', fullPage: true, animations: 'disabled' });
  }
  await efPage.locator('#view3d').click();

  /* Keyboard probe control on #viz3d + falsifiable Tab focus exit */
  await efPage.locator('#viz3d').focus();
  const pBeforeKey = await efPage.evaluate(() => Number(document.getElementById('p').value));
  await efPage.keyboard.press('ArrowRight');
  const pAfterRight = await efPage.evaluate(() => Number(document.getElementById('p').value));
  assert.ok(Math.abs(pAfterRight - (pBeforeKey + 0.05)) < 1e-6, 'ArrowRight on #viz3d must move probe +0.05 m');
  await efPage.keyboard.press('ArrowLeft');
  const pAfterLeft = await efPage.evaluate(() => Number(document.getElementById('p').value));
  assert.ok(Math.abs(pAfterLeft - pBeforeKey) < 1e-6, 'ArrowLeft on #viz3d must return probe');
  await efPage.keyboard.press('Tab');
  const afterTabId = await efPage.evaluate(() => document.activeElement?.id || '');
  assert.notEqual(afterTabId, 'viz3d', 'Tab from #viz3d must exit focus cleanly');
  checks += 3;

  /* Strictly event-driven: 0 requestAnimationFrame calls */
  await efPage.waitForTimeout(250);
  const efRaf = await efPage.evaluate(() => window.__efRafCount);
  assert.equal(efRaf, 0, `electric-field.html must execute 0 requestAnimationFrame calls, got ${efRaf}`);
  checks++;

  /* Responsive 3-viewport verification (1440 / 768 / 390 px) */
  await efPage.evaluate(() => {
    for (const [id, val] of [['q1', 5], ['q2', -5], ['a', -0.75], ['b', 0.75], ['p', 0]]) {
      const el = document.getElementById(id);
      el.value = String(val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  const efViewports = new Set();
  for (const vp of [{ width: 1440, height: 900, tag: '1440' }, { width: 768, height: 1024, tag: '768' }, { width: 390, height: 844, tag: '390' }]) {
    await efPage.setViewportSize({ width: vp.width, height: vp.height });
    const lay = await efPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      vizWidth: document.getElementById('viz3d').getBoundingClientRect().width
    }));
    assert.ok(lay.scrollWidth <= lay.innerWidth + 1, `electric-field overflow at ${vp.width}px: ${lay.scrollWidth} > ${lay.innerWidth}`);
    assert.ok(lay.vizWidth > 260, `electric-field #viz3d too narrow at ${vp.width}px`);
    efViewports.add(vp.width);
    checks += 2;
    if (SAVE_SHOTS && vp.width !== 1440) {
      await efPage.screenshot({ path: `stage11-screenshots/electric-field-3d-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  assert.equal(efViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified for electric-field');
  assert.deepEqual(efErrors, [], `electric-field runtime errors: ${efErrors.join('; ')}`);
  checks += 2;
  await efCtx.close();


  /* === Stage 11.6: transformers.html (3D laminated-core transformer) === */
  const trCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await trCtx.addInitScript(() => {
    window.__trRafCount = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => { window.__trRafCount++; return orig(cb); };
  });
  const trPage = await trCtx.newPage();
  const trErrors = [];
  trPage.on('pageerror', e => trErrors.push(`pageerror: ${e.message}`));
  trPage.on('console', m => { if (m.type() === 'error') trErrors.push(`console.error: ${m.text()}`); });
  await trPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));

  await trPage.goto(BASE + 'transformers.html', { waitUntil: 'domcontentloaded' });
  await trPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  assert.equal(await trPage.locator('meta[name="viewport"]').getAttribute('content'), 'width=device-width,initial-scale=1', 'transformers.html pinch-to-zoom intact');
  assert.equal(await trPage.locator('#transformer-wave').count(), 0, 'transformers.html must have no waveform graph');
  checks += 2;

  /* Default 3D AC step-up state (Np=100, Ns=200, Vp=6 V AC) */
  const trInit = await trPage.evaluate(() => {
    const svg = document.getElementById('transformer-scene');
    const root = svg.querySelector('[data-tr3d-mode]');
    const coreCoils = svg.querySelector('[data-tr3d-core-coils]');
    const children = coreCoils ? [...coreCoils.children] : [];
    const firstLeftCore = children.findIndex(c => c.getAttribute('data-tr3d-core') === 'left-limb');
    const lastLeftCore = children.map(c => c.getAttribute('data-tr3d-core')).lastIndexOf('left-limb');
    const primBackIdx = children.map((c, i) => c.getAttribute('data-tr3d-coil') === 'primary' && c.getAttribute('data-tr3d-coil-half') === 'back' ? i : -1).filter(i => i >= 0);
    const primFrontIdx = children.map((c, i) => c.getAttribute('data-tr3d-coil') === 'primary' && c.getAttribute('data-tr3d-coil-half') === 'front' ? i : -1).filter(i => i >= 0);
    const lams = new Set([...svg.querySelectorAll('[data-tr3d-lam]')].map(n => n.getAttribute('data-tr3d-lam')));
    const insulCount = svg.querySelectorAll('[data-tr3d-core="insulation"]').length;
    const hudText = svg.querySelector('[data-tr3d-hud-group]')?.textContent || '';
    return {
      mode: root?.getAttribute('data-tr3d-mode'),
      preset: root?.getAttribute('data-tr3d-preset'),
      vsRms: svg.getAttribute('data-vs-rms'),
      turnsRatio: svg.getAttribute('data-turns-ratio'),
      fluxState: root?.getAttribute('data-tr3d-flux-state'),
      fluxArrows: svg.querySelectorAll('[data-tr3d-flux-arrow]').length,
      pTurns: Number(root?.getAttribute('data-tr3d-primary-turns')),
      sTurns: Number(root?.getAttribute('data-tr3d-secondary-turns')),
      lamCount: lams.size,
      insulCount,
      firstLeftCore,
      lastLeftCore,
      maxPrimBack: Math.max(...primBackIdx),
      minPrimFront: Math.min(...primFrontIdx),
      hudText,
      status: document.getElementById('transformer-status').textContent
    };
  });
  assert.equal(trInit.mode, '3d', 'transformers.html default view must be 3D');
  assert.equal(trInit.preset, 'iso', 'Default camera preset must be 3/4 view (iso)');
  assert.equal(trInit.vsRms, '12.0000', 'Default data-vs-rms must be 12.0000');
  assert.equal(trInit.turnsRatio, '2.0000', 'Default data-turns-ratio must be 2.0000');
  assert.equal(trInit.fluxState, 'alternating', 'Default AC flux state must be alternating');
  assert.ok(trInit.fluxArrows >= 4, `AC state must render flux arrows, got ${trInit.fluxArrows}`);
  assert.ok(trInit.pTurns >= 3 && trInit.pTurns <= 12 && trInit.sTurns >= 3 && trInit.sTurns <= 12, 'Visual turns must be bounded in [3,12]');
  assert.equal(trInit.lamCount, 6, 'Core must render all 6 laminations');
  assert.ok(trInit.insulCount > 0, 'Core must render inter-sheet insulation layers');
  assert.ok(trInit.maxPrimBack < trInit.lastLeftCore, `Primary back coil half-turns (${trInit.maxPrimBack}) must render before front of left core limb (${trInit.lastLeftCore})`);
  assert.ok(trInit.minPrimFront > trInit.firstLeftCore, `Primary front coil half-turns (${trInit.minPrimFront}) must render after back of left core limb (${trInit.firstLeftCore})`);
  assert.match(trInit.hudText, /Vp,rms/i, 'HUD must label Vp,rms');
  assert.match(trInit.hudText, /Vs,rms\s*\(open-circuit\)/i, 'HUD must label Vs,rms (open-circuit)');
  assert.match(trInit.hudText, /open circuit/i, 'HUD must state open circuit');
  assert.match(trInit.hudText, /fixed at 50 Hz/i, 'Desktop AC HUD must state fixed 50 Hz');
  assert.match(await trPage.locator('#tr3dMobileHud').textContent(), /fixed at 50 Hz/i, 'Mobile AC HUD must state fixed 50 Hz');
  assert.equal(await trPage.locator('#vp-label').textContent(), 'Input voltage Vp,rms (V)', 'AC mode must label input slider as Vp,rms');
  checks += 2;
  assert.match(trInit.hudText, /Alternating core flux: its changing magnetic flux induces a secondary voltage\./, 'AC flux label must use refined wording');
  checks += 16;

  if (SAVE_SHOTS) {
    await trPage.screenshot({ path: 'stage11-screenshots/transformers-3d-default-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Single rendering owner: changing controls must update 3D scene without 2D overwrite */
  await trPage.evaluate(() => {
    for (const [id, val] of [['np', 400], ['ns', 100], ['vp', 12]]) {
      const el = document.getElementById(id);
      el.value = String(val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  const trStepDown = await trPage.evaluate(() => {
    const svg = document.getElementById('transformer-scene');
    const root = svg.querySelector('[data-tr3d-mode]');
    return {
      mode: root?.getAttribute('data-tr3d-mode'),
      has2d: !!svg.querySelector('[data-tr2d-mode]'),
      vsRms: svg.getAttribute('data-vs-rms'),
      turnsRatio: svg.getAttribute('data-turns-ratio'),
      pTurns: Number(root?.getAttribute('data-tr3d-primary-turns')),
      sTurns: Number(root?.getAttribute('data-tr3d-secondary-turns'))
    };
  });
  assert.equal(trStepDown.mode, '3d', 'Changing controls in 3D mode must keep 3D renderer active');
  assert.equal(trStepDown.has2d, false, '2D renderer must never overwrite active 3D scene');
  assert.equal(trStepDown.vsRms, '3.0000', 'Step-down data-vs-rms must be 3.0000');
  assert.equal(trStepDown.turnsRatio, '0.2500', 'Step-down data-turns-ratio must be 0.2500');
  assert.ok(trStepDown.pTurns > trStepDown.sTurns, 'Step-down (400 vs 100) must show more visual primary turns than secondary');
  checks += 5;

  /* Isolation state (200 / 200 / 10 V AC) */
  await trPage.evaluate(() => {
    for (const [id, val] of [['np', 200], ['ns', 200], ['vp', 10]]) {
      const el = document.getElementById(id);
      el.value = String(val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  assert.equal(await trPage.locator('#transformer-scene').getAttribute('data-vs-rms'), '10.0000');
  assert.equal(await trPage.locator('#transformer-scene').getAttribute('data-turns-ratio'), '1.0000');
  checks += 2;

  /* Reset to defaults before DC & zero-input checks */
  await trPage.locator('#reset-tr').click();
  assert.equal(await trPage.locator('#transformer-scene').getAttribute('data-vs-rms'), '12.0000');
  checks++;

  /* Steady-state DC check (6 V DC) */
  await trPage.locator('#supply-mode').selectOption('dc');
  const trDc = await trPage.evaluate(() => {
    const svg = document.getElementById('transformer-scene');
    const root = svg.querySelector('[data-tr3d-mode]');
    const hudText = svg.querySelector('[data-tr3d-hud-group]')?.textContent || '';
    const arrows = [...svg.querySelectorAll('[data-tr3d-flux-arrow]')];
    return {
      mode: root?.getAttribute('data-tr3d-mode'),
      vsRms: svg.getAttribute('data-vs-rms'),
      turnsRatio: svg.getAttribute('data-turns-ratio'),
      fluxState: root?.getAttribute('data-tr3d-flux-state'),
      arrowCount: arrows.length,
      allSteady: arrows.every(a => a.getAttribute('data-tr3d-flux-kind') === 'steady-dc'),
      hudText,
      status: document.getElementById('transformer-status').textContent
    };
  });
  assert.equal(trDc.mode, '3d', 'Switching to DC must remain in 3D mode');
  assert.equal(trDc.vsRms, '0.0000', 'Steady-state DC data-vs-rms must be 0.0000');
  assert.equal(trDc.turnsRatio, '2.0000', 'DC must preserve data-turns-ratio');
  assert.equal(trDc.fluxState, 'constant', 'DC nonzero input flux state must be constant');
  assert.ok(trDc.arrowCount >= 4 && trDc.allSteady, 'DC nonzero input must render steady-dc flux arrows');
  assert.match(trDc.hudText, /Steady-state DC \(after the switching transient\)/, 'DC HUD must qualify steady-state DC after switching transient');
  assert.match(trDc.hudText, /does not model the switching transient, primary DC current, winding resistance or core saturation/i, 'DC HUD must disclose unmodelled effects');
  assert.match(trDc.status, /after the switching transient/i, 'DC status must qualify switching transient');
  assert.doesNotMatch(trDc.hudText, /50\s*Hz|frequency/i, 'Desktop DC HUD must omit AC 50 Hz frequency statement');
  assert.doesNotMatch(await trPage.locator('#tr3dMobileHud').textContent(), /50\s*Hz|frequency/i, 'Mobile DC HUD must omit AC 50 Hz frequency statement');
  assert.equal(await trPage.locator('#vp-label').textContent(), 'Input voltage Vp (V)', 'DC mode must label input slider as Vp (V)');
  checks += 3;
  checks += 8;

  if (SAVE_SHOTS) {
    await trPage.screenshot({ path: 'stage11-screenshots/transformers-3d-dc-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Zero-input voltage (Vp = 0 V in DC and AC): strict DOM omission of flux arrows */
  await trPage.locator('#vp').evaluate(el => { el.value = '0'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  const trDcZero = await trPage.evaluate(() => ({
    vsRms: document.getElementById('transformer-scene').getAttribute('data-vs-rms'),
    fluxState: document.querySelector('#transformer-scene [data-tr3d-mode]').getAttribute('data-tr3d-flux-state'),
    arrows: document.querySelectorAll('#transformer-scene [data-tr3d-flux-arrow]').length
  }));
  assert.equal(trDcZero.vsRms, '0.0000');
  assert.equal(trDcZero.fluxState, 'zero');
  assert.equal(trDcZero.arrows, 0, 'DC Vp=0 must render strictly 0 flux arrows');

  await trPage.locator('#supply-mode').selectOption('ac');
  const trAcZero = await trPage.evaluate(() => ({
    vsRms: document.getElementById('transformer-scene').getAttribute('data-vs-rms'),
    fluxState: document.querySelector('#transformer-scene [data-tr3d-mode]').getAttribute('data-tr3d-flux-state'),
    arrows: document.querySelectorAll('#transformer-scene [data-tr3d-flux-arrow]').length
  }));
  assert.equal(trAcZero.vsRms, '0.0000');
  assert.equal(trAcZero.fluxState, 'zero');
  assert.equal(trAcZero.arrows, 0, 'AC Vp=0 must render strictly 0 flux arrows');
  checks += 6;

  if (SAVE_SHOTS) {
    await trPage.screenshot({ path: 'stage11-screenshots/transformers-3d-zero-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Restore default AC step-up for flux toggle, camera presets, collision, orbit & 2D fallback tests */
  await trPage.locator('#reset-tr').click();
  const baseTrStatus = await trPage.locator('#transformer-status').textContent();

  /* Flux overlay toggle preserves model outputs */
  await trPage.locator('#showFlux3d').uncheck();
  assert.equal(await trPage.locator('#transformer-scene [data-tr3d-flux-arrow]').count(), 0, 'Unchecking #showFlux3d must hide flux arrows');
  assert.equal(await trPage.locator('#transformer-scene').getAttribute('data-vs-rms'), '12.0000');
  await trPage.locator('#showFlux3d').check();
  assert.ok(await trPage.locator('#transformer-scene [data-tr3d-flux-arrow]').count() >= 4, 'Re-checking #showFlux3d must restore flux arrows');
  checks += 3;

  /* All 4 camera presets: exact angles, model invariance, and HUD-to-core/winding zero-collision check */
  const checkHudCollision = () => trPage.evaluate(() => {
    const svg = document.getElementById('transformer-scene');
    const coreBox = svg.querySelector('[data-tr3d-core-coils]').getBoundingClientRect();
    const huds = [...svg.querySelectorAll('[data-tr3d-hud]')];
    const overlaps = [];
    for (const h of huds) {
      const r = h.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const ix = Math.max(0, Math.min(r.right, coreBox.right) - Math.max(r.left, coreBox.left));
      const iy = Math.max(0, Math.min(r.bottom, coreBox.bottom) - Math.max(r.top, coreBox.top));
      if (ix > 1 && iy > 1) {
        overlaps.push({ hud: h.getAttribute('data-tr3d-hud'), ix, iy });
      }
      const boxRect = h.querySelector('rect');
      if (boxRect) {
        const br = boxRect.getBoundingClientRect();
        for (const t of h.querySelectorAll('text')) {
          const tr = t.getBoundingClientRect();
          if (tr.left < br.left - 2 || tr.right > br.right + 2) {
            overlaps.push({ hud: h.getAttribute('data-tr3d-hud'), textClip: t.textContent, trLeft: tr.left, trRight: tr.right, brLeft: br.left, brRight: br.right });
          }
        }
      }
    }
    const root = svg.querySelector('[data-tr3d-mode]');
    return {
      preset: root.getAttribute('data-tr3d-preset'),
      yaw: Number(root.getAttribute('data-cam-yaw')),
      pitch: Number(root.getAttribute('data-cam-pitch')),
      vsRms: svg.getAttribute('data-vs-rms'),
      turnsRatio: svg.getAttribute('data-turns-ratio'),
      status: document.getElementById('transformer-status').textContent,
      overlaps
    };
  });

  for (const [btnId, expectedPreset, expectedPitch] of [
    ['#camIso', 'iso', 0.34],
    ['#camFront', 'front', 0],
    ['#camTop', 'top', Math.PI / 2],
    ['#camReset', 'iso', 0.34]
  ]) {
    await trPage.locator(btnId).click();
    const res = await checkHudCollision();
    assert.equal(res.preset, expectedPreset, `${btnId} must activate preset ${expectedPreset}`);
    assert.ok(Math.abs(res.pitch - expectedPitch) < 1e-3, `${btnId} pitch expected ${expectedPitch}, got ${res.pitch}`);
    assert.deepEqual(res.overlaps, [], `HUD must not collide with core or windings at ${btnId}: ${JSON.stringify(res.overlaps)}`);
    assert.equal(res.vsRms, '12.0000', `${btnId} must not alter data-vs-rms`);
    assert.equal(res.turnsRatio, '2.0000', `${btnId} must not alter data-turns-ratio`);
    assert.equal(res.status, baseTrStatus, `${btnId} must not alter #transformer-status`);
    checks += 6;
    if (SAVE_SHOTS && (btnId === '#camTop' || btnId === '#camFront')) {
      const tag = btnId === '#camTop' ? 'top' : 'front';
      await trPage.screenshot({ path: `stage11-screenshots/transformers-3d-${tag}-1440.png`, fullPage: true, animations: 'disabled' });
    }
  }

  /* Horizontal-only Top View drag preserves exact pi/2 pitch; small-displacement vertical drag is continuous across 1.25 */
  await trPage.locator('#camTop').click();
  await trPage.evaluate(() => { document.getElementById('transformer-status').textContent = 'LIVE_GUARD'; });
  const trBox = await trPage.locator('#transformer-scene').boundingBox();
  await trPage.mouse.move(trBox.x + 280, trBox.y + 150);
  await trPage.mouse.down();
  await trPage.mouse.move(trBox.x + 370, trBox.y + 150, { steps: 5 });
  await trPage.mouse.up();
  const trTopHoriz = await trPage.evaluate(() => {
    const root = document.querySelector('#transformer-scene [data-tr3d-mode]');
    return {
      yaw: Number(root.getAttribute('data-cam-yaw')),
      pitch: Number(root.getAttribute('data-cam-pitch')),
      status: document.getElementById('transformer-status').textContent
    };
  });
  assert.ok(Math.abs(trTopHoriz.yaw) > 0.1, `Horizontal drag from Top View must change yaw, got ${trTopHoriz.yaw}`);
  assert.ok(Math.abs(trTopHoriz.pitch - Math.PI / 2) < 1e-3, `Horizontal drag from Top View must preserve exact pi/2 pitch, got ${trTopHoriz.pitch}`);
  assert.equal(trTopHoriz.status, 'LIVE_GUARD', 'Camera drag must NOT trigger #transformer-status live announcements');
  checks += 3;

  await trPage.locator('#camTop').click();
  await trPage.mouse.move(trBox.x + 280, trBox.y + 200);
  await trPage.mouse.down();
  let trPrevPitch = Math.PI / 2;
  for (const dy of [-1, -2, -3, -4, -5, -8, -12, -25, -40, -50]) {
    await trPage.mouse.move(trBox.x + 280, trBox.y + 200 + dy);
    const curPitch = await trPage.evaluate(() => Number(document.querySelector('#transformer-scene [data-tr3d-mode]').getAttribute('data-cam-pitch')));
    const delta = trPrevPitch - curPitch;
    assert.ok(delta > 0.002 && delta < 0.15, `Vertical drag from Top View at dy=${dy}px must transition smoothly (including across 1.25): prev=${trPrevPitch}, cur=${curPitch}, delta=${delta}`);
    trPrevPitch = curPitch;
    checks++;
  }
  await trPage.mouse.up();
  assert.ok(trPrevPitch < 1.22, `Dragging -50px from Top View must smoothly cross pitch=1.25 down below 1.22, got ${trPrevPitch}`);
  assert.equal(await trPage.locator('#transformer-status').textContent(), 'LIVE_GUARD', 'Continuous camera drag must not spam aria-live status');
  checks += 2;

  /* Keyboard orbit on #transformer-scene + falsifiable Tab exit */
  await trPage.locator('#camReset').click();
  await trPage.locator('#transformer-scene').focus();
  await trPage.keyboard.press('ArrowRight');
  await trPage.keyboard.press('ArrowUp');
  const afterKeyCam = await trPage.evaluate(() => {
    const root = document.querySelector('#transformer-scene [data-tr3d-mode]');
    return { yaw: Number(root.getAttribute('data-cam-yaw')), pitch: Number(root.getAttribute('data-cam-pitch')) };
  });
  assert.ok(afterKeyCam.yaw > -0.44 + 0.08, 'ArrowRight must orbit yaw');
  assert.ok(afterKeyCam.pitch > 0.34 + 0.06, 'ArrowUp must orbit pitch');
  await trPage.keyboard.press('Home');
  const afterHome = await trPage.evaluate(() => Number(document.querySelector('#transformer-scene [data-tr3d-mode]').getAttribute('data-cam-yaw')));
  assert.ok(Math.abs(afterHome - (-0.44)) < 1e-3, 'Home key must reset camera');
  await trPage.keyboard.press('Tab');
  const trAfterTab = await trPage.evaluate(() => document.activeElement?.id || '');
  assert.notEqual(trAfterTab, 'transformer-scene', 'Tab must move focus cleanly out of #transformer-scene');
  assert.equal(await trPage.locator('#transformer-scene').getAttribute('data-vs-rms'), '12.0000', 'Keyboard orbit must not alter model outputs');
  checks += 5;

  /* Restore live status text before 2D fallback screenshot */
  await trPage.locator('#reset-tr').click();

  /* 3D <-> 2D schematic fallback invariance */
  await trPage.locator('#view2d').click();
  const tr2d = await trPage.evaluate(() => {
    const svg = document.getElementById('transformer-scene');
    return {
      has2d: !!svg.querySelector('[data-tr2d-mode="2d"]'),
      has3d: !!svg.querySelector('[data-tr3d-mode]'),
      camHidden: document.getElementById('tr3dCamGroup').hidden,
      overlayHidden: document.getElementById('tr3dOverlayBar').hidden,
      touchAction: getComputedStyle(svg).touchAction,
      vsRms: svg.getAttribute('data-vs-rms'),
      turnsRatio: svg.getAttribute('data-turns-ratio')
    };
  });
  assert.equal(tr2d.has2d, true, '2D fallback must render 2D schematic');
  assert.equal(tr2d.has3d, false, '2D fallback must remove 3D scene');
  assert.equal(tr2d.camHidden, true, '2D fallback must hide camera controls');
  assert.equal(tr2d.overlayHidden, true, '2D fallback must hide 3D overlay controls');
  assert.notEqual(tr2d.touchAction, 'none', '2D fallback must restore normal touch scrolling');
  assert.equal(tr2d.vsRms, '12.0000', '2D fallback must preserve data-vs-rms');
  assert.equal(tr2d.turnsRatio, '2.0000', '2D fallback must preserve data-turns-ratio');
  checks += 7;
  if (SAVE_SHOTS) {
    await trPage.screenshot({ path: 'stage11-screenshots/transformers-2d-fallback-1440.png', fullPage: true, animations: 'disabled' });
  }
  await trPage.locator('#view3d').click();
  await trPage.locator('#reset-tr').click();

  /* Strictly 0 requestAnimationFrame calls */
  await trPage.waitForTimeout(250);
  assert.equal(await trPage.evaluate(() => window.__trRafCount), 0, 'transformers.html must issue 0 rAF calls');
  checks++;

  /* Responsive 3-viewport verification (1440 / 768 / 390 px) + mobile touch drag & pointercancel */
  const trViewports = new Set();
  for (const vp of [{ width: 1440, height: 900, tag: '1440' }, { width: 768, height: 1024, tag: '768' }, { width: 390, height: 844, tag: '390' }]) {
    await trPage.setViewportSize({ width: vp.width, height: vp.height });
    const lay = await trPage.evaluate(() => {
      const svg = document.getElementById('transformer-scene');
      const mobileHud = document.getElementById('tr3dMobileHud');
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        svgWidth: svg.getBoundingClientRect().width,
        svgTouch: getComputedStyle(svg).touchAction,
        bodyTouch: getComputedStyle(document.body).touchAction,
        mobileHudDisplay: getComputedStyle(mobileHud).display
      };
    });
    assert.ok(lay.scrollWidth <= lay.innerWidth + 1, `transformers.html overflow at ${vp.width}px: ${lay.scrollWidth} > ${lay.innerWidth}`);
    assert.ok(lay.svgWidth > 260, `transformers.html #transformer-scene too narrow at ${vp.width}px`);
    assert.equal(lay.svgTouch, 'pinch-zoom', `3D viewport must scope touch-action: pinch-zoom at ${vp.width}px`);
    assert.notEqual(lay.bodyTouch, 'none', `Page body must NOT disable scrolling/zooming at ${vp.width}px`);
    if (vp.width === 390) {
      assert.notEqual(lay.mobileHudDisplay, 'none', 'Stacked mobile HUD must be visible at 390px');
      checks++;
    }
    /* Touch pointer drag + pointercancel verification at 768 and 390 px */
    if (vp.width <= 768) {
      const touchRes = await trPage.evaluate(() => {
        const svg = document.getElementById('transformer-scene');
        const r = svg.getBoundingClientRect();
        const x0 = r.left + r.width * 0.5;
        const y0 = r.top + r.height * 0.5;
        const beforeYaw = Number(svg.querySelector('[data-tr3d-mode]').getAttribute('data-cam-yaw'));
        svg.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, pointerType: 'touch', clientX: x0, clientY: y0, bubbles: true }));
        svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 11, pointerType: 'touch', clientX: x0 + 50, clientY: y0 + 10, bubbles: true }));
        const midYaw = Number(svg.querySelector('[data-tr3d-mode]').getAttribute('data-cam-yaw'));
        svg.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 11, pointerType: 'touch', clientX: x0 + 50, clientY: y0 + 10, bubbles: true }));
        const orbitingAfterCancel = svg.classList.contains('tr-3d-orbiting');
        svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 11, pointerType: 'touch', clientX: x0 + 140, clientY: y0 + 40, bubbles: true }));
        const afterCancelYaw = Number(svg.querySelector('[data-tr3d-mode]').getAttribute('data-cam-yaw'));
        return { beforeYaw, midYaw, orbitingAfterCancel, afterCancelYaw };
      });
      assert.ok(Math.abs(touchRes.midYaw - touchRes.beforeYaw) > 0.1, `Touch drag must orbit camera at ${vp.width}px`);
      assert.equal(touchRes.orbitingAfterCancel, false, `pointercancel must clear orbiting state at ${vp.width}px`);
      assert.ok(Math.abs(touchRes.afterCancelYaw - touchRes.midYaw) < 1e-6, `Move after pointercancel must not orbit camera at ${vp.width}px`);
      await trPage.locator('#camReset').click();
      checks += 3;
    }
    trViewports.add(vp.width);
    checks += 4;
    if (SAVE_SHOTS && vp.width !== 1440) {
      await trPage.screenshot({ path: `stage11-screenshots/transformers-3d-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  /* Non-default 390px DC capture & AC/DC mobile HUD frequency assertions */
  await trPage.setViewportSize({ width: 390, height: 844 });
  assert.match(await trPage.locator('#tr3dMobileHud').textContent(), /fixed at 50 Hz/i, '390px AC mobile HUD must display fixed at 50 Hz');
  await trPage.locator('#supply-mode').selectOption('dc');
  assert.doesNotMatch(await trPage.locator('#tr3dMobileHud').textContent(), /50\s*Hz|frequency/i, '390px DC mobile HUD must omit 50 Hz and frequency');
  checks += 2;
  if (SAVE_SHOTS) {
    await trPage.screenshot({ path: 'stage11-screenshots/transformers-3d-dc-390.png', fullPage: true, animations: 'disabled' });
  }
  assert.equal(trViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified for transformers.html');
  assert.deepEqual(trErrors, [], `transformers.html runtime errors: ${trErrors.join('; ')}`);
  checks += 2;
  await trCtx.close();


  /* === Stage 11.7: motors-generators.html (360° 3D + 2D end-on cross-section) === */
  const mgCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await mgCtx.addInitScript(() => {
    window.__mgRafCount = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => { window.__mgRafCount++; return orig(cb); };
  });
  const mgPage = await mgCtx.newPage();
  const mgErrors = [];
  mgPage.on('pageerror', e => mgErrors.push(`pageerror: ${e.message}`));
  mgPage.on('console', m => { if (m.type() === 'error') mgErrors.push(`console.error: ${m.text()}`); });
  await mgPage.route('https://static.cloudflareinsights.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));

  await mgPage.goto(BASE + 'motors-generators.html', { waitUntil: 'domcontentloaded' });
  await mgPage.locator('.osc-nav').waitFor({ timeout: 5000 });
  assert.equal(await mgPage.locator('meta[name="viewport"]').getAttribute('content'), 'width=device-width,initial-scale=1', 'motors-generators.html pinch-to-zoom intact');
  assert.equal(await mgPage.evaluate(() => document.body.innerText.includes('\u2014')), false, 'motors-generators.html must have zero visible em dashes');
  checks += 2;

  /* Reusable Clarification C four-part visual geometry verifier for 3D mode */
  async function assertMgVisualGeometry(tag) {
    const geom = await mgPage.evaluate(() => {
      const svg = document.getElementById('rings');
      const root = svg.querySelector('[data-mg-mode="3d"]');
      const toObj = b => ({ x: b.x, y: b.y, w: b.width, h: b.height });
      const app = toObj(svg.querySelector('[data-mg-apparatus]').getBBox());
      const header = toObj(svg.querySelector('[data-mg-header]').getBBox());
      const footer = toObj(svg.querySelector('[data-mg-footer]').getBBox());
      const circuit = toObj(svg.querySelector('[data-mg-circuit]').getBBox());
      const labels = [...svg.querySelectorAll('[data-mg-label]')].map(el => ({
        id: el.getAttribute('data-mg-label'),
        box: toObj(el.getBBox()),
        cx: Number(el.querySelector('circle').getAttribute('cx')),
        cy: Number(el.querySelector('circle').getAttribute('cy'))
      }));
      const leads = [...svg.querySelectorAll('[data-mg-lead]')].map(el => ({
        role: el.getAttribute('data-mg-lead'),
        pts: el.getAttribute('points').trim().split(/\s+/).map(p => p.split(',').map(Number))
      }));
      const brushTop = root.getAttribute('data-mg-brush-top').split(',').map(Number);
      const brushBot = root.getAttribute('data-mg-brush-bottom').split(',').map(Number);

      const overlap = (a, b, pad = 0) =>
        a.x + pad < b.x + b.w && a.x + a.w - pad > b.x && a.y + pad < b.y + b.h && a.y + a.h - pad > b.y;
      const segDist = (x1, y1, x2, y2, px, py) => {
        const dx = x2 - x1, dy = y2 - y1;
        const l2 = dx * dx + dy * dy;
        const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
      };

      const labelPairOverlaps = [];
      for (let i = 0; i < labels.length; i++) {
        for (let j = i + 1; j < labels.length; j++) {
          if (overlap(labels[i].box, labels[j].box, 0.5)) {
            labelPairOverlaps.push(`${labels[i].id}/${labels[j].id}`);
          }
        }
      }
      const labelAppOverlaps = labels.filter(l => overlap(l.box, app, 0.5)).map(l => l.id);
      const labelLeadOverlaps = [];
      for (const l of labels) {
        for (const lead of leads) {
          for (let k = 0; k < lead.pts.length - 1; k++) {
            const [x1, y1] = lead.pts[k];
            const [x2, y2] = lead.pts[k + 1];
            if (segDist(x1, y1, x2, y2, l.cx, l.cy) < 10.2) {
              labelLeadOverlaps.push(`${l.id}/${lead.role}#${k}`);
            }
          }
        }
      }
      const topLead = leads.find(l => l.role === 'top');
      const botLead = leads.find(l => l.role === 'bottom');
      const topErr = topLead ? Math.hypot(topLead.pts[0][0] - brushTop[0], topLead.pts[0][1] - brushTop[1]) : 999;
      const botErr = botLead ? Math.hypot(botLead.pts[0][0] - brushBot[0], botLead.pts[0][1] - brushBot[1]) : 999;

      const invalidCoords = [];
      for (const el of svg.querySelectorAll('polygon, polyline, path, line, circle')) {
        for (const attr of ['points', 'd', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r']) {
          const v = el.getAttribute(attr);
          if (v && /NaN|Infinity/i.test(v)) invalidCoords.push(`${el.tagName}.${attr}=${v}`);
        }
      }
      const brushAnchorErrors = [];
      for (const kind of ['pos', 'neg']) {
        const lblEl = svg.querySelector(`[data-mg-label="brush-${kind}"]`);
        const polys = [...svg.querySelectorAll(`[data-mg-brush-block="${kind}"]`)];
        if (!lblEl || polys.length === 0) {
          brushAnchorErrors.push(`missing-${kind}`);
          continue;
        }
        const ax = Number(lblEl.getAttribute('data-mg-anchor-x'));
        const ay = Number(lblEl.getAttribute('data-mg-anchor-y'));
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of polys) {
          const b = p.getBBox();
          if (b.x < minX) minX = b.x;
          if (b.x + b.width > maxX) maxX = b.x + b.width;
          if (b.y < minY) minY = b.y;
          if (b.y + b.height > maxY) maxY = b.y + b.height;
        }
        if (!(ax >= minX - 1.0 && ax <= maxX + 1.0 && ay >= minY - 1.0 && ay <= maxY + 1.0)) {
          brushAnchorErrors.push(`brush-${kind}(${ax},${ay}) outside [${minX.toFixed(1)},${maxX.toFixed(1)}]x[${minY.toFixed(1)},${maxY.toFixed(1)}]`);
        }
      }
      return {
        app, header, footer, circuit, labels,
        labelPairOverlaps, labelAppOverlaps, labelLeadOverlaps,
        topErr, botErr, invalidCoords, brushAnchorErrors,
        appHitsCircuit: overlap(app, circuit),
        appHitsHeader: overlap(app, header),
        appHitsFooter: overlap(app, footer),
        labelHitsProtected: labels.filter(l => overlap(l.box, circuit) || overlap(l.box, header) || overlap(l.box, footer)).map(l => l.id)
      };
    });

    assert.deepEqual(geom.invalidCoords, [], `[${tag}] Invalid SVG coords: ${geom.invalidCoords.join(', ')}`);
    assert.ok(geom.app.x >= 8 && geom.app.x + geom.app.w <= 550 && geom.app.y >= 28 && geom.app.y + geom.app.h <= 298, `[${tag}] Apparatus out of viewing region: ${JSON.stringify(geom.app)}`);
    assert.ok(geom.labels.every(l => l.box.x >= 4 && l.box.x + l.box.w <= 550 && l.box.y >= 30 && l.box.y + l.box.h <= 294), `[${tag}] Callout label out of viewing region`);
    assert.deepEqual(geom.labelPairOverlaps, [], `[${tag}] Label-label overlaps: ${geom.labelPairOverlaps.join(', ')}`);
    assert.deepEqual(geom.labelAppOverlaps, [], `[${tag}] Label-apparatus overlaps: ${geom.labelAppOverlaps.join(', ')}`);
    assert.deepEqual(geom.labelLeadOverlaps, [], `[${tag}] Label-lead overlaps: ${geom.labelLeadOverlaps.join(', ')}`);
    assert.ok(geom.topErr < 0.5 && geom.botErr < 0.5, `[${tag}] Leads detached from brushes: topErr=${geom.topErr}, botErr=${geom.botErr}`);
    assert.equal(geom.appHitsCircuit, false, `[${tag}] Apparatus must not obscure fixed circuit card`);
    assert.equal(geom.appHitsHeader, false, `[${tag}] Apparatus must not obscure header text`);
    assert.equal(geom.appHitsFooter, false, `[${tag}] Apparatus must not obscure footer text`);
    assert.deepEqual(geom.labelHitsProtected, [], `[${tag}] Labels must not obscure circuit card/header/footer: ${geom.labelHitsProtected.join(', ')}`);
    assert.deepEqual(geom.brushAnchorErrors, [], `[${tag}] Brush anchors must fall on visible brush blocks: ${geom.brushAnchorErrors.join('; ')}`);
    checks += 12;
  }

  /* 1. Default 3D state, ARIA attributes, touch-action scoping, and initial visual geometry */
  const mgInit = await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    return {
      mode: svg.querySelector('[data-mg-mode]')?.getAttribute('data-mg-mode'),
      preset: svg.querySelector('[data-mg-mode]')?.getAttribute('data-mg-preset'),
      role: svg.getAttribute('role'),
      roledesc: svg.getAttribute('aria-roledescription'),
      tabindex: svg.getAttribute('tabindex'),
      describedby: svg.getAttribute('aria-describedby'),
      has3dClass: svg.classList.contains('s7-3d-active'),
      touchAction: getComputedStyle(svg).touchAction,
      torque: svg.getAttribute('data-torque')
    };
  });
  assert.equal(mgInit.mode, '3d', 'motors-generators must default to 3D view');
  assert.equal(mgInit.preset, 'iso', 'Default preset must be iso');
  assert.equal(mgInit.role, 'group', '3D #rings must have role="group"');
  assert.equal(mgInit.roledesc, 'interactive 3D view');
  assert.equal(mgInit.tabindex, '0', '3D #rings must have tabindex="0"');
  assert.equal(mgInit.describedby, 'rings-kb-hint');
  assert.equal(mgInit.has3dClass, true);
  assert.notEqual(mgInit.touchAction, 'none', '3D #rings must NEVER use touch-action: none (must preserve pinch-to-zoom)');
  if (BROWSER_NAME !== 'webkit') {
    assert.equal(mgInit.touchAction, 'pinch-zoom', '3D #rings must scope touch-action: pinch-zoom');
  }
  checks += 8;
  await assertMgVisualGeometry('3d-iso-default');
  const measure3dForceArrows = async tag => {
    const lens = await mgPage.evaluate(() => {
      const svg = document.getElementById('rings');
      return ['A', 'B'].map(side => {
        const g = svg.querySelector(`[data-mg-force="${side}"][data-mg-force-view="arrow"]`);
        const ln = g && g.querySelector('line');
        const pl = g && g.querySelector('polygon');
        if (!ln || !pl) return { side, len: 0 };
        const x1 = Number(ln.getAttribute('x1')), y1 = Number(ln.getAttribute('y1'));
        const [x2, y2] = pl.getAttribute('points').trim().split(/\s+/)[0].split(',').map(Number);
        return { side, len: Math.hypot(x2 - x1, y2 - y1) };
      });
    });
    for (const item of lens) {
      assert.ok(item.len >= 18 && item.len <= 26, `[${tag}] Default 3D force arrow side ${item.side} length must be 18-26 px, got ${item.len.toFixed(2)} px`);
      checks++;
    }
  };
  await measure3dForceArrows('3d-iso-default');
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-3d-default-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 2. Strict renderApparatusOnly() isolation during orbit, presets & keyboard rotation */
  const beforeIso = await mgPage.evaluate(() => {
    const statusEl = document.getElementById('machine-status');
    window.__mgStatusMutations = 0;
    window.__mgStatusObserver = new MutationObserver(() => { window.__mgStatusMutations++; });
    window.__mgStatusObserver.observe(statusEl, { childList: true, characterData: true, subtree: true, attributes: true });
    const svg = document.getElementById('rings');
    return {
      waveHtml: document.getElementById('waveforms').innerHTML,
      torque: svg.getAttribute('data-torque'),
      emf: svg.getAttribute('data-terminal-emf'),
      current: svg.getAttribute('data-coil-current'),
      raf: window.__mgRafCount
    };
  });

  await mgPage.locator('#camEnd').click();
  assert.equal(await mgPage.locator('#camEnd').getAttribute('aria-pressed'), 'true');
  await assertMgVisualGeometry('3d-endon');
  await measure3dForceArrows('3d-endon');
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-3d-endon-1440.png', fullPage: true, animations: 'disabled' });
  }

  await mgPage.locator('#camTop').click();
  assert.equal(await mgPage.locator('#camTop').getAttribute('aria-pressed'), 'true');
  const mgTopPitch = await mgPage.evaluate(() => Number(document.querySelector('#rings [data-mg-mode]').getAttribute('data-cam-pitch')));
  assert.ok(Math.abs(mgTopPitch - Math.PI / 2) < 1e-4, `Top view must use exact pi/2 pitch, got ${mgTopPitch}`);
  await assertMgVisualGeometry('3d-top');
  const topForceMarkers = await mgPage.evaluate(() => ({
    aSym: document.querySelector('#rings [data-mg-force="A"]')?.getAttribute('data-mg-force-symbol'),
    bSym: document.querySelector('#rings [data-mg-force="B"]')?.getAttribute('data-mg-force-symbol'),
    aView: document.querySelector('#rings [data-mg-force="A"]')?.getAttribute('data-mg-force-view'),
    legend: document.querySelector('#rings [data-mg-legend]')?.textContent || ''
  }));
  assert.equal(topForceMarkers.aView, 'top-marker', 'Top view must render explicit top-marker force cues');
  assert.equal(topForceMarkers.aSym, 'in', 'Top view forward DC motor side A force must point into plane (⊗)');
  assert.equal(topForceMarkers.bSym, 'out', 'Top view forward DC motor side B force must point out of plane (⊙)');
  assert.match(topForceMarkers.legend, /⊙ out\/up/, 'Top-view legend must explain dot/cross force symbols without relying on colour alone');
  checks += 4;
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-3d-top-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Batch 15E Contacts view preset (accessible name, pressed state, target=[0,0,0.72], geometry & screenshot) */
  assert.equal((await mgPage.locator('#camContacts').textContent()).trim(), 'Contacts view', 'Contacts preset must have accessible name Contacts view');
  await mgPage.locator('#camContacts').click();
  assert.equal(await mgPage.locator('#camContacts').getAttribute('aria-pressed'), 'true', 'Contacts view must set aria-pressed=true');
  assert.equal(await mgPage.locator('#camTop').getAttribute('aria-pressed'), 'false', 'Contacts view must clear previous preset aria-pressed');
  const mgContactsTarget = await mgPage.evaluate(() => document.querySelector('#rings [data-mg-mode]')?.getAttribute('data-cam-target'));
  assert.equal(mgContactsTarget, '0.00,0.00,0.72', `Contacts view must target [0,0,0.72], got ${mgContactsTarget}`);
  await assertMgVisualGeometry('3d-contacts');
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-3d-contacts-1440.png', fullPage: true, animations: 'disabled' });
  }
  await mgPage.locator('#camTop').click();
  checks += 4;

  /* Horizontal-only drag from Top View preserves exact pi/2 pitch; small vertical drag transitions smoothly */
  const mgBox = await mgPage.locator('#rings').boundingBox();
  await mgPage.mouse.move(mgBox.x + 200, mgBox.y + 150);
  await mgPage.mouse.down();
  await mgPage.mouse.move(mgBox.x + 290, mgBox.y + 150, { steps: 5 });
  await mgPage.mouse.up();
  const topHoriz = await mgPage.evaluate(() => {
    const r = document.querySelector('#rings [data-mg-mode]');
    return { yaw: Number(r.getAttribute('data-cam-yaw')), pitch: Number(r.getAttribute('data-cam-pitch')) };
  });
  assert.ok(Math.abs(topHoriz.yaw) > 0.2, `Horizontal drag from Top View must change yaw, got ${topHoriz.yaw}`);
  assert.ok(Math.abs(topHoriz.pitch - Math.PI / 2) < 1e-4, `Horizontal drag from Top View must preserve pi/2 pitch, got ${topHoriz.pitch}`);
  await assertMgVisualGeometry('3d-top-rotated');

  /* Small-displacement vertical drag from Top View (continuous, zero jump) */
  await mgPage.locator('#camTop').click();
  await mgPage.mouse.move(mgBox.x + 200, mgBox.y + 150);
  await mgPage.mouse.down();
  let prevMgPitch = Math.PI / 2;
  for (const dy of [-2, -4, -6, -10]) {
    await mgPage.mouse.move(mgBox.x + 200, mgBox.y + 150 + dy);
    const curP = await mgPage.evaluate(() => Number(document.querySelector('#rings [data-mg-mode]').getAttribute('data-cam-pitch')));
    const delta = prevMgPitch - curP;
    assert.ok(delta > 0.004 && delta < 0.05, `Top View vertical drag dy=${dy} must be continuous, got delta=${delta}`);
    prevMgPitch = curP;
    checks++;
  }
  await mgPage.mouse.up();
  await assertMgVisualGeometry('3d-top-tilt');

  /* Full 360° yaw orbit across +/-pi wraparound to opposite rear view */
  await mgPage.locator('#camIso').click();
  await mgPage.mouse.move(mgBox.x + 120, mgBox.y + 160);
  await mgPage.mouse.down();
  await mgPage.mouse.move(mgBox.x + 540, mgBox.y + 160, { steps: 12 });
  await mgPage.mouse.up();
  const rearCam = await mgPage.evaluate(() => {
    const r = document.querySelector('#rings [data-mg-mode]');
    return { yaw: Number(r.getAttribute('data-cam-yaw')), pitch: Number(r.getAttribute('data-cam-pitch')) };
  });
  assert.ok(rearCam.yaw > -Math.PI && rearCam.yaw <= Math.PI, `Wrapped yaw must stay in (-pi, pi], got ${rearCam.yaw}`);
  assert.ok(Math.abs(rearCam.yaw) > 2.0, `Large horizontal drag must orbit to rear side (|yaw|>2.0), got ${rearCam.yaw}`);
  await assertMgVisualGeometry('3d-rear-opposite');
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-3d-rear-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Verify preset click cancels active drag cleanly */
  await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    const r = svg.getBoundingClientRect();
    svg.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 21, isPrimary: true, pointerType: 'mouse', button: 0, clientX: r.left + 120, clientY: r.top + 120, bubbles: true }));
    svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 21, isPrimary: true, pointerType: 'mouse', clientX: r.left + 180, clientY: r.top + 130, bubbles: true }));
  });
  await mgPage.locator('#camEnd').click();
  await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    const r = svg.getBoundingClientRect();
    svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 21, isPrimary: true, pointerType: 'mouse', clientX: r.left + 260, clientY: r.top + 170, bubbles: true }));
  });
  const afterCancelPreset = await mgPage.evaluate(() => ({
    preset: document.querySelector('#rings [data-mg-mode]').getAttribute('data-mg-preset'),
    yaw: Number(document.querySelector('#rings [data-mg-mode]').getAttribute('data-cam-yaw'))
  }));
  assert.equal(afterCancelPreset.preset, 'end', 'Preset click must cancel active drag and lock to end preset');
  assert.ok(Math.abs(afterCancelPreset.yaw) < 1e-4, 'Follow-up pointermove after preset cancel must not change yaw');

  /* Dragging outside #rings (on #waveforms) must NOT orbit camera */
  const waveBox = await mgPage.locator('#waveforms').boundingBox();
  await mgPage.mouse.move(waveBox.x + 80, waveBox.y + 80);
  await mgPage.mouse.down();
  await mgPage.mouse.move(waveBox.x + 180, waveBox.y + 120, { steps: 4 });
  await mgPage.mouse.up();
  const afterOutside = await mgPage.evaluate(() => Number(document.querySelector('#rings [data-mg-mode]').getAttribute('data-cam-yaw')));
  assert.ok(Math.abs(afterOutside) < 1e-4, 'Dragging outside #rings must not orbit 3D camera');

  /* Keyboard orbit on focused #rings (immediate without prior pointer) + Home + Tab exit */
  await mgPage.locator('#reset-view').click();
  const yawBeforeKey = await mgPage.evaluate(() => Number(document.querySelector('#rings [data-mg-mode]').getAttribute('data-cam-yaw')));
  await mgPage.locator('#rings').focus();
  await mgPage.keyboard.press('ArrowRight');
  await mgPage.keyboard.press('ArrowUp');
  const afterKey = await mgPage.evaluate(() => {
    const r = document.querySelector('#rings [data-mg-mode]');
    return { yaw: Number(r.getAttribute('data-cam-yaw')), pitch: Number(r.getAttribute('data-cam-pitch')) };
  });
  assert.ok(afterKey.yaw !== yawBeforeKey, 'ArrowRight on focused #rings must orbit yaw immediately');
  await assertMgVisualGeometry('3d-keyboard-intermediate');
  await mgPage.keyboard.press('Home');
  assert.equal(await mgPage.locator('#camIso').getAttribute('aria-pressed'), 'true', 'Home must reset to 3/4 view');
  await mgPage.keyboard.press('Tab');
  assert.notEqual(await mgPage.evaluate(() => document.activeElement?.id), 'rings', 'Tab must exit #rings cleanly');

  /* Confirm strict renderApparatusOnly() immutability across ALL camera operations above */
  const afterIso = await mgPage.evaluate(() => {
    window.__mgStatusObserver.disconnect();
    const svg = document.getElementById('rings');
    return {
      waveHtml: document.getElementById('waveforms').innerHTML,
      torque: svg.getAttribute('data-torque'),
      emf: svg.getAttribute('data-terminal-emf'),
      current: svg.getAttribute('data-coil-current'),
      statusMutations: window.__mgStatusMutations,
      raf: window.__mgRafCount
    };
  });
  assert.equal(afterIso.waveHtml, beforeIso.waveHtml, 'Camera orbit/presets must never touch #waveforms');
  assert.equal(afterIso.torque, beforeIso.torque, 'Camera orbit/presets must preserve data-torque');
  assert.equal(afterIso.emf, beforeIso.emf, 'Camera orbit/presets must preserve data-terminal-emf');
  assert.equal(afterIso.current, beforeIso.current, 'Camera orbit/presets must preserve data-coil-current');
  assert.equal(afterIso.statusMutations, 0, `Camera orbit/presets must produce 0 mutations on #machine-status, got ${afterIso.statusMutations}`);
  assert.equal(afterIso.raf, beforeIso.raf, 'Paused 3D orbit/presets must schedule 0 requestAnimationFrame calls');
  checks += 17;

  /* 3. Clarification B & Independent 2D End-on Cross-Section Milestone across all 3 modes + dead points */
  await mgPage.locator('#view2d').click();
  const aria2d = await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    return {
      mode: svg.querySelector('[data-mg-mode]')?.getAttribute('data-mg-mode'),
      role: svg.getAttribute('role'),
      tabindex: svg.getAttribute('tabindex'),
      roledesc: svg.getAttribute('aria-roledescription'),
      describedby: svg.getAttribute('aria-describedby'),
      has3dClass: svg.classList.contains('s7-3d-active'),
      touchAction: getComputedStyle(svg).touchAction,
      camGroupHidden: document.getElementById('mg3dCamGroup').hidden,
      camGroupDisplay: getComputedStyle(document.getElementById('mg3dCamGroup')).display
    };
  });
  assert.equal(aria2d.mode, '2d');
  assert.equal(aria2d.camGroupDisplay, 'none', '2D mode must visually hide #mg3dCamGroup (display: none)');
  assert.equal(aria2d.role, 'img', '2D #rings must have role="img"');
  assert.equal(aria2d.tabindex, null, '2D #rings must remove tabindex');
  assert.equal(aria2d.roledesc, null, '2D #rings must remove aria-roledescription');
  assert.equal(aria2d.describedby, null, '2D #rings must remove aria-describedby');
  assert.equal(aria2d.has3dClass, false, '2D #rings must remove s7-3d-active');
  assert.equal(aria2d.touchAction, 'auto', '2D #rings must restore ordinary page scrolling (touch-action: auto)');
  assert.equal(aria2d.camGroupHidden, true, '2D mode must hide 3D camera presets');
  checks += 9;

  /* 2D DC motor at 90° and 180° dead point */
  await mgPage.locator('#angle').fill('90');
  await mgPage.locator('#angle').dispatchEvent('input');
  const motor2d90 = await mgPage.evaluate(() => ({
    meaning: document.querySelector('#rings [data-mg2d-coil="A"]').getAttribute('data-mg2d-meaning'),
    symA: document.querySelector('#rings [data-mg2d-coil="A"]').getAttribute('data-mg2d-symbol'),
    symB: document.querySelector('#rings [data-mg2d-coil="B"]').getAttribute('data-mg2d-symbol'),
    forceCount: document.querySelectorAll('#rings [data-mg2d-vector="force"]').length,
    velCount: document.querySelectorAll('#rings [data-mg2d-vector="velocity"]').length
  }));
  assert.equal(motor2d90.meaning, 'current', '2D motor symbols must represent conventional current');
  assert.equal(motor2d90.symA, 'in', '2D motor forward 90° side A current into page');
  assert.equal(motor2d90.symB, 'out', '2D motor forward 90° side B current out of page');
  assert.equal(motor2d90.forceCount, 2, '2D motor 90° must render 2 magnetic force arrows');
  assert.equal(motor2d90.velCount, 0, '2D motor must not render generator velocity arrows');
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-motor-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Batch 15E: 2D motor at 145° (former worst-case F-to-B collision angle) must have zero F-to-A/B label overlap */
  await mgPage.locator('#angle').fill('145');
  await mgPage.locator('#angle').dispatchEvent('input');
  const motor2d145 = await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    const overlap = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const fBoxes = [...svg.querySelectorAll('[data-mg2d-force-label]')].map(el => el.getBBox());
    const sideBoxes = [...svg.querySelectorAll('[data-mg2d-coil] > text:not([data-mg2d-force-label])')].map(el => el.getBBox());
    let hits = 0;
    for (const fb of fBoxes) for (const sb of sideBoxes) if (overlap(fb, sb)) hits++;
    return { fCount: fBoxes.length, sideCount: sideBoxes.length, hits };
  });
  assert.equal(motor2d145.fCount, 2, '2D motor 145° must render 2 F labels');
  assert.equal(motor2d145.hits, 0, `2D motor 145° F labels must not overlap A/B labels (got ${motor2d145.hits})`);
  checks += 2;
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-motor-145-1440.png', fullPage: true, animations: 'disabled' });
  }

  await mgPage.locator('#angle').fill('180');
  await mgPage.locator('#angle').dispatchEvent('input');
  const motor2d180 = await mgPage.evaluate(() => ({
    symA: document.querySelector('#rings [data-mg2d-coil="A"]').getAttribute('data-mg2d-symbol'),
    symB: document.querySelector('#rings [data-mg2d-coil="B"]').getAttribute('data-mg2d-symbol'),
    forceCount: document.querySelectorAll('#rings [data-mg2d-vector="force"]').length,
    txt: document.getElementById('rings').textContent
  }));
  assert.equal(motor2d180.symA, 'zero', '2D motor 180° dead point must clear side A symbol');
  assert.equal(motor2d180.symB, 'zero', '2D motor 180° dead point must clear side B symbol');
  assert.equal(motor2d180.forceCount, 0, '2D motor 180° dead point must omit force arrows');
  assert.match(motor2d180.txt, /Both brushes open/);
  const deadCommLabels = await mgPage.evaluate(() => [...document.querySelectorAll('#rings [data-mg2d-comm-label]')].map(el => el.getAttribute('data-mg2d-comm-label')).sort());
  assert.deepEqual(deadCommLabels, ['A', 'B'], '2D dead point must preserve rotating commutator A/B markings');
  checks++;
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-deadpoint-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 2D AC generator at 90°: open-circuit induced EMF + velocity arrows + exactly 2 circle[fill=none] slip rings */
  await mgPage.locator('#tab-ac').click();
  await mgPage.locator('#angle').fill('90');
  await mgPage.locator('#angle').dispatchEvent('input');
  const ac2d90 = await mgPage.evaluate(() => ({
    meaning: document.querySelector('#rings [data-mg2d-coil="A"]').getAttribute('data-mg2d-meaning'),
    symA: document.querySelector('#rings [data-mg2d-coil="A"]').getAttribute('data-mg2d-symbol'),
    velCount: document.querySelectorAll('#rings [data-mg2d-vector="velocity"]').length,
    forceCount: document.querySelectorAll('#rings [data-mg2d-vector="force"]').length,
    slipRingCount: document.querySelectorAll('#rings circle[fill=none]').length,
    txt: document.getElementById('rings').textContent
  }));
  assert.equal(ac2d90.meaning, 'induced-emf', '2D AC generator symbols must represent induced EMF');
  assert.equal(ac2d90.symA, 'out', '2D AC generator 90° side A induced EMF out of page');
  assert.equal(ac2d90.velCount, 2, '2D AC generator must render 2 velocity arrows');
  assert.equal(ac2d90.forceCount, 0, '2D AC generator must not render motor force arrows');
  assert.equal(ac2d90.slipRingCount, 2, '2D AC generator must have exactly 2 circle[fill=none] slip rings');
  assert.match(ac2d90.txt, /No load current/i, '2D AC generator must indicate open-circuit (no load current)');
  const acBrushSep = await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    const ov = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const rA = svg.querySelector('[data-mg2d-ring="A"]').getBBox();
    const rB = svg.querySelector('[data-mg2d-ring="B"]').getBBox();
    const bPos = svg.querySelector('[data-mg2d-brush="pos"]').getBBox();
    const bNeg = svg.querySelector('[data-mg2d-brush="neg"]').getBBox();
    return { negHitsA: ov(bNeg, rA), posHitsB: ov(bPos, rB) };
  });
  assert.equal(acBrushSep.negHitsA, false, '2D AC negative brush must not cross over slip ring A');
  assert.equal(acBrushSep.posHitsB, false, '2D AC positive brush must not cross over slip ring B');
  checks += 2;
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-ac-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* 2D DC generator at 270° and 180° */
  await mgPage.locator('#tab-dc').click();
  await mgPage.locator('#angle').fill('270');
  await mgPage.locator('#angle').dispatchEvent('input');
  const dc2d270 = await mgPage.evaluate(() => ({
    meaning: document.querySelector('#rings [data-mg2d-coil="A"]').getAttribute('data-mg2d-meaning'),
    velCount: document.querySelectorAll('#rings [data-mg2d-vector="velocity"]').length,
    commCount: document.querySelectorAll('#rings [data-mg2d-commutator]').length,
    txt: document.getElementById('rings').textContent
  }));
  assert.equal(dc2d270.meaning, 'induced-emf');
  assert.equal(dc2d270.velCount, 2);
  assert.equal(dc2d270.commCount, 2, '2D DC generator must render 2 split-ring commutator arcs');
  assert.match(dc2d270.txt, /Brush \(\+\) touches coil end B/);
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-dc-1440.png', fullPage: true, animations: 'disabled' });
  }

  /* Batch 15E Option 1: DC generator omega < 0 reverses terminal EMF to -1.0000 while keeping stationary left (+, red) / right (-, black) brushes fixed */
  await mgPage.locator('#omega').fill('-10');
  await mgPage.locator('#omega').dispatchEvent('input');
  const dc2dNeg = await mgPage.evaluate(() => ({
    emf: document.getElementById('rings').getAttribute('data-terminal-emf'),
    txt: document.getElementById('rings').textContent,
    caption: document.getElementById('rings-caption').textContent
  }));
  assert.equal(dc2dNeg.emf, '-1.0000', 'DC generator omega=-10 at 270° must report -1.0000 V');
  assert.match(dc2dNeg.txt, /Brush \(\+\) touches coil end B/, 'DC generator omega=-10 must keep stationary left + brush fixed');
  assert.match(dc2dNeg.caption, /fixed reference terminals/i, 'DC generator caption must explain fixed reference terminals');
  checks += 3;
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-dc-neg-omega-1440.png', fullPage: true, animations: 'disabled' });
  }
  await mgPage.locator('#omega').fill('10');
  await mgPage.locator('#omega').dispatchEvent('input');
  checks += 19;

  /* 4. Return to 3D DC motor, verify #play playback + pause stops rAF, and pointercancel/lostpointercapture */
  await mgPage.locator('#tab-motor').click();
  await mgPage.locator('#view3d').click();
  await mgPage.locator('#angle').fill('45');
  await mgPage.locator('#angle').dispatchEvent('input');
  const angleBeforePlay = await mgPage.evaluate(() => Number(document.getElementById('angle').value));
  await mgPage.locator('#play').click();
  await mgPage.waitForTimeout(180);
  await mgPage.locator('#play').click();
  const angleAfterPlay = await mgPage.evaluate(() => Number(document.getElementById('angle').value));
  assert.notEqual(angleAfterPlay, angleBeforePlay, '#play must advance rotor angle');
  const rafAfterPause1 = await mgPage.evaluate(() => window.__mgRafCount);
  await mgPage.waitForTimeout(150);
  const rafAfterPause2 = await mgPage.evaluate(() => window.__mgRafCount);
  assert.equal(rafAfterPause2, rafAfterPause1, 'Pausing #play must leave 0 idle rAF calls');
  checks += 2;

  /* Responsive 1440 / 768 / 390 px + touch pointercancel & lostpointercapture */
  await mgPage.locator('#angle').fill('45');
  await mgPage.locator('#angle').dispatchEvent('input');
  await mgPage.locator('#reset-view').click();
  const mgViewports = new Set();
  for (const vp of [{ width: 1440, height: 900, tag: '1440' }, { width: 768, height: 1024, tag: '768' }, { width: 390, height: 844, tag: '390' }]) {
    await mgPage.setViewportSize({ width: vp.width, height: vp.height });
    const lay = await mgPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      svgWidth: document.getElementById('rings').getBoundingClientRect().width
    }));
    assert.ok(lay.scrollWidth <= lay.innerWidth + 1, `motors-generators overflow at ${vp.width}px: ${lay.scrollWidth} > ${lay.innerWidth}`);
    assert.ok(lay.svgWidth > 260, `motors-generators #rings too narrow at ${vp.width}px`);
    if (vp.width <= 768) {
      const cancelEvent = vp.width === 768 ? 'pointercancel' : 'lostpointercapture';
      const touchRes = await mgPage.evaluate(evName => {
        const svg = document.getElementById('rings');
        const r = svg.getBoundingClientRect();
        const x0 = r.left + r.width * 0.5, y0 = r.top + r.height * 0.5;
        const beforeYaw = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
        svg.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 33, isPrimary: true, pointerType: 'touch', clientX: x0, clientY: y0, bubbles: true }));
        svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 33, isPrimary: true, pointerType: 'touch', clientX: x0 + 55, clientY: y0 + 10, bubbles: true }));
        const midYaw = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
        svg.dispatchEvent(new PointerEvent(evName, { pointerId: 33, isPrimary: true, pointerType: 'touch', clientX: x0 + 55, clientY: y0 + 10, bubbles: true }));
        const stillOrbiting = svg.classList.contains('s7-orbiting');
        svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 33, isPrimary: true, pointerType: 'touch', clientX: x0 + 140, clientY: y0 + 30, bubbles: true }));
        const afterYaw = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
        return { beforeYaw, midYaw, stillOrbiting, afterYaw };
      }, cancelEvent);
      assert.ok(Math.abs(touchRes.midYaw - touchRes.beforeYaw) > 0.1, `Touch drag must orbit at ${vp.width}px`);
      assert.equal(touchRes.stillOrbiting, false, `${cancelEvent} must clear s7-orbiting at ${vp.width}px`);
      assert.ok(Math.abs(touchRes.afterYaw - touchRes.midYaw) < 1e-6, `Move after ${cancelEvent} must not orbit at ${vp.width}px`);
      await mgPage.locator('#reset-view').click();
      checks += 3;
    }
    mgViewports.add(vp.width);
    checks += 2;
    if (SAVE_SHOTS && vp.width !== 1440) {
      await mgPage.screenshot({ path: `stage11-screenshots/motors-generators-3d-${vp.tag}.png`, fullPage: true, animations: 'disabled' });
    }
  }
  /* Multi-touch pinch-to-zoom cancellation at 390px: second touch finger cancels active orbit cleanly */
  await mgPage.setViewportSize({ width: 390, height: 844 });
  const pinchRes = await mgPage.evaluate(() => {
    const svg = document.getElementById('rings');
    const r = svg.getBoundingClientRect();
    const x0 = r.left + r.width * 0.5, y0 = r.top + r.height * 0.5;
    const beforeYaw = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
    svg.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 41, isPrimary: true, pointerType: 'touch', clientX: x0, clientY: y0, bubbles: true }));
    svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 41, isPrimary: true, pointerType: 'touch', clientX: x0 + 45, clientY: y0 + 8, bubbles: true }));
    const afterSingleYaw = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
    /* Second finger arrives for pinch-to-zoom */
    svg.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 42, isPrimary: false, pointerType: 'touch', clientX: x0 - 30, clientY: y0 - 20, bubbles: true }));
    const orbitingDuringPinch = svg.classList.contains('s7-orbiting');
    svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 41, isPrimary: true, pointerType: 'touch', clientX: x0 + 120, clientY: y0 + 35, bubbles: true }));
    svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 42, isPrimary: false, pointerType: 'touch', clientX: x0 - 90, clientY: y0 - 40, bubbles: true }));
    const yawAfterPinchMove = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
    svg.dispatchEvent(new PointerEvent('pointerup', { pointerId: 41, isPrimary: true, pointerType: 'touch', clientX: x0 + 120, clientY: y0 + 35, bubbles: true }));
    svg.dispatchEvent(new PointerEvent('pointerup', { pointerId: 42, isPrimary: false, pointerType: 'touch', clientX: x0 - 90, clientY: y0 - 40, bubbles: true }));
    /* Verify single-finger orbit works again after pinch finishes */
    svg.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 43, isPrimary: true, pointerType: 'touch', clientX: x0, clientY: y0, bubbles: true }));
    svg.dispatchEvent(new PointerEvent('pointermove', { pointerId: 43, isPrimary: true, pointerType: 'touch', clientX: x0 - 50, clientY: y0, bubbles: true }));
    const yawAfterResume = Number(svg.querySelector('[data-mg-mode]').getAttribute('data-cam-yaw'));
    svg.dispatchEvent(new PointerEvent('pointerup', { pointerId: 43, isPrimary: true, pointerType: 'touch', clientX: x0 - 50, clientY: y0, bubbles: true }));
    return { beforeYaw, afterSingleYaw, orbitingDuringPinch, yawAfterPinchMove, yawAfterResume };
  });
  assert.ok(Math.abs(pinchRes.afterSingleYaw - pinchRes.beforeYaw) > 0.1, 'Single-finger touch drag must orbit camera before pinch');
  assert.equal(pinchRes.orbitingDuringPinch, false, 'Second touch pointer must cancel active orbit for pinch-to-zoom');
  assert.ok(Math.abs(pinchRes.yawAfterPinchMove - pinchRes.afterSingleYaw) < 1e-6, 'Pinch pointermove must not orbit camera');
  assert.ok(Math.abs(pinchRes.yawAfterResume - pinchRes.yawAfterPinchMove) > 0.1, 'Single-finger orbit must resume cleanly after pinch ends');
  checks += 4;

  /* 2D end-on mobile layout & visual evidence at 390px */
  await mgPage.locator('#view2d').click();
  await mgPage.locator('#angle').fill('90');
  await mgPage.locator('#angle').dispatchEvent('input');
  const lay2d390 = await mgPage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    svgWidth: document.getElementById('rings').getBoundingClientRect().width,
    touchAction: getComputedStyle(document.getElementById('rings')).touchAction
  }));
  assert.ok(lay2d390.scrollWidth <= lay2d390.innerWidth + 1, `2D mobile overflow at 390px: ${lay2d390.scrollWidth} > ${lay2d390.innerWidth}`);
  assert.ok(lay2d390.svgWidth > 260, `2D #rings too narrow at 390px: ${lay2d390.svgWidth}`);
  assert.equal(lay2d390.touchAction, 'auto', '2D #rings at 390px must have touch-action: auto');
  checks += 3;
  if (SAVE_SHOTS) {
    await mgPage.screenshot({ path: 'stage11-screenshots/motors-generators-2d-390.png', fullPage: true, animations: 'disabled' });
  }

  assert.equal(mgViewports.size, 3, 'All 3 viewports (1440, 768, 390) must be verified for motors-generators.html');
  assert.deepEqual(mgErrors, [], `motors-generators.html runtime errors: ${mgErrors.join('; ')}`);
  checks += 2;
  await mgCtx.close();

console.log(`PASS stage11-visual (${BROWSER_NAME}): ${checks} assertions passed across ${verifiedViewports.size}/3 viewports.`);
} finally {
  await browser.close();
}
