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

  console.log(`PASS stage11-visual (${BROWSER_NAME}): ${checks} assertions passed across ${verifiedViewports.size}/3 viewports.`);
} finally {
  await browser.close();
}
