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

  console.log(`PASS stage11-visual (${BROWSER_NAME}): ${checks} assertions passed across ${verifiedViewports.size}/3 viewports.`);
} finally {
  await browser.close();
}
