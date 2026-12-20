import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000';
const ENGINE = (process.env.PW_BROWSER || process.env.BROWSER_ENGINE || 'chromium').toLowerCase();
const SHOT_DIR = process.env.STAGE14A_SHOT_DIR || '';
const browserType = ENGINE === 'firefox' ? firefox : ENGINE === 'webkit' ? webkit : chromium;

const LABS = [
  {
    name: 'polarization',
    url: '/polarization.html',
    svgSel: '#viz',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: 'auto',
    expected2dTabindex: null,
    expectedRole3d: 'group',
    orbitKey: 'ArrowRight'
  },
  {
    name: 'magnetic-force',
    url: '/magnetic-force.html',
    svgSel: '#viz3d',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: null,
    expected2dTabindex: undefined,
    expectedRole3d: 'img',
    orbitKey: 'ArrowRight'
  },
  {
    name: 'hubble-law',
    url: '/hubble-law.html',
    svgSel: '#viz3d',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: null,
    expected2dTabindex: undefined,
    expectedRole3d: 'group',
    orbitKey: 'ArrowRight'
  },
  {
    name: 'induction',
    url: '/induction.html',
    svgSel: '#viz3d',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: null,
    expected2dTabindex: undefined,
    expectedRole3d: 'application',
    orbitKey: 'Shift+ArrowRight'
  },
  {
    name: 'electric-field',
    url: '/electric-field.html',
    svgSel: '#viz3d',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: null,
    expected2dTabindex: undefined,
    expectedRole3d: 'application',
    orbitKey: 'Shift+ArrowRight'
  },
  {
    name: 'transformers',
    url: '/transformers.html',
    svgSel: '#transformer-scene',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: 'auto',
    expected2dTabindex: null,
    expectedRole3d: 'img',
    orbitKey: 'ArrowRight'
  },
  {
    name: 'motors-generators',
    url: '/motors-generators.html',
    svgSel: '#rings',
    view2dSel: '#view2d',
    view3dSel: '#view3d',
    expected2dTouch: 'auto',
    expected2dTabindex: null,
    expectedRole3d: 'group',
    orbitKey: 'ArrowRight'
  }
];

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}

async function run() {
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const browser = await browserType.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.route('https://static.cloudflareinsights.com/**', r =>
    r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
  );

  for (const lab of LABS) {
    const errors = [];
    const onErr = e => errors.push(String(e));
    page.on('pageerror', onErr);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}${lab.url}`, { waitUntil: 'networkidle' });

    /* 1. Active 3D touch-action policy and surrounding page scroll preservation */
    const init = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      return {
        exists: !!el,
        touchAction: el ? getComputedStyle(el).touchAction : null,
        bodyTouch: getComputedStyle(document.body).touchAction,
        role: el ? el.getAttribute('role') : null,
        tabindex: el ? el.getAttribute('tabindex') : null,
        htmlLen: el ? el.innerHTML.length : 0
      };
    }, lab.svgSel);

    check(init.exists, `${lab.name}: 3D SVG exists`);
    check(init.touchAction === 'pinch-zoom', `${lab.name}: active 3D viewport must have touch-action: pinch-zoom (got ${init.touchAction})`);
    check(init.bodyTouch !== 'none', `${lab.name}: surrounding page must not suppress normal touch scrolling (got ${init.bodyTouch})`);
    if (lab.name === 'hubble-law') {
      check(init.role === 'group', 'hubble-law: #viz3d must use role="group" instead of role="application"');
    }
    if (lab.name === 'polarization') {
      check(init.role === 'group', 'polarization: 3D #viz must use role="group"');
    }

    /* 2. Mouse secondary button ignored, primary button orbits */
    const box = await page.locator(lab.svgSel).boundingBox();
    check(box && box.width > 100 && box.height > 100, `${lab.name}: 3D SVG has valid bounding box`);
    const cx = box.x + box.width * 0.25;
    const cy = box.y + box.height * 0.25;

    const beforeRight = await page.locator(lab.svgSel).evaluate(el => el.innerHTML);
    await page.evaluate(({ sel, x, y }) => {
      const el = document.querySelector(sel);
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 101, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 101, clientX: x + 70, clientY: y + 30 }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 101, clientX: x + 70, clientY: y + 30 }));
    }, { sel: lab.svgSel, x: cx, y: cy });
    const afterRight = await page.locator(lab.svgSel).evaluate(el => el.innerHTML);
    check(beforeRight === afterRight, `${lab.name}: secondary mouse button must not orbit`);

    await page.evaluate(({ sel, x, y }) => {
      const el = document.querySelector(sel);
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 102, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 102, clientX: x + 80, clientY: y + 40 }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 102, clientX: x + 80, clientY: y + 40 }));
    }, { sel: lab.svgSel, x: cx, y: cy });
    const afterLeft = await page.locator(lab.svgSel).evaluate(el => el.innerHTML);
    check(afterLeft !== beforeRight, `${lab.name}: primary mouse drag orbits 3D scene`);

    /* 3. Touch single-finger orbit + 2nd finger INSIDE and OUTSIDE svg cancels orbit */
    const touchRes = await page.evaluate(({ sel, x, y }) => {
      const el = document.querySelector(sel);
      const snap = () => el.innerHTML;

      // Single finger orbit
      const s0 = snap();
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 201, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 201, clientX: x + 55, clientY: y + 25 }));
      const s1 = snap();

      // 2nd finger lands INSIDE svg -> cancels orbit
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 202, clientX: x + 100, clientY: y + 60 }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 201, clientX: x + 140, clientY: y + 90 }));
      const s2 = snap();

      // Lift all fingers
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 201, clientX: x + 140, clientY: y + 90 }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 202, clientX: x + 100, clientY: y + 60 }));

      // Fresh single-finger orbit resumes
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 203, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 203, clientX: x - 50, clientY: y - 20 }));
      const s3 = snap();

      // 2nd finger lands OUTSIDE svg (on document.body) -> cancels orbit
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 204, clientX: 5, clientY: 5 }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 203, clientX: x - 140, clientY: y - 70 }));
      const s4 = snap();

      // Lift both fingers
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 203, clientX: x - 140, clientY: y - 70 }));
      document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 204, clientX: 5, clientY: 5 }));

      // pointercancel during active drag leaves clean state
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 205, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 205 }));
      const s5 = snap();
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 205, clientX: x + 90, clientY: y + 50 }));
      const s6 = snap();

      return {
        singleMoved: s1 !== s0,
        insideSecondCanceled: s2 === s1,
        resumedAfterLift: s3 !== s2,
        outsideSecondCanceled: s4 === s3,
        cancelStoppedMove: s6 === s5
      };
    }, { sel: lab.svgSel, x: cx, y: cy });

    check(touchRes.singleMoved, `${lab.name}: single-finger touch drag orbits`);
    check(touchRes.insideSecondCanceled, `${lab.name}: 2nd finger inside SVG cancels orbit`);
    check(touchRes.resumedAfterLift, `${lab.name}: fresh single-finger orbit resumes after lifting both fingers`);
    check(touchRes.outsideSecondCanceled, `${lab.name}: 2nd finger outside SVG cancels orbit`);
    check(touchRes.cancelStoppedMove, `${lab.name}: pointercancel leaves clean state`);

    /* 4. Mode switch while pointer is captured leaves clean state */
    await page.evaluate(({ sel, x, y }) => {
      const el = document.querySelector(sel);
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 301, clientX: x, clientY: y }));
    }, { sel: lab.svgSel, x: cx, y: cy });
    await page.click(lab.view2dSel);

    const state2d = await page.evaluate(({ sel }) => {
      const el = document.querySelector(sel);
      return {
        touchAction: el ? getComputedStyle(el).touchAction : null,
        tabindex: el ? el.getAttribute('tabindex') : null
      };
    }, { sel: lab.svgSel });

    if (lab.expected2dTouch !== null) {
      check(state2d.touchAction === lab.expected2dTouch, `${lab.name}: 2D touch-action is ${lab.expected2dTouch} (got ${state2d.touchAction})`);
    }
    if (lab.expected2dTabindex !== undefined) {
      check(state2d.tabindex === lab.expected2dTabindex, `${lab.name}: 2D tabindex is ${lab.expected2dTabindex} (got ${state2d.tabindex})`);
    }

    /* Lab-specific 2D interactive checks */
    if (lab.name === 'magnetic-force') {
      const topTouch = await page.evaluate(() => getComputedStyle(document.getElementById('top')).touchAction);
      check(topTouch === 'pinch-zoom', `magnetic-force: interactive 2D #top uses pinch-zoom (got ${topTouch})`);
    }
    if (lab.name === 'induction') {
      const magTouch = await page.evaluate(() => getComputedStyle(document.getElementById('magnet')).touchAction);
      check(magTouch === 'pinch-zoom', `induction: interactive 2D #magnet uses pinch-zoom (got ${magTouch})`);
    }

    // Switch back to 3D and verify stale pointer 301 cannot move camera (evaluated synchronously to avoid rAF wave ticks)
    await page.click(lab.view3dSel);
    const staleUnchanged = await page.evaluate(({ sel, x, y }) => {
      const el = document.querySelector(sel);
      const before = el.innerHTML;
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', pointerId: 301, clientX: x + 120, clientY: y + 60 }));
      return el.innerHTML === before;
    }, { sel: lab.svgSel, x: cx, y: cy });
    check(staleUnchanged, `${lab.name}: mode switch during drag clears stale captured pointer`);

    /* 5. Keyboard orbit works and Tab is never intercepted */
    await page.locator(lab.svgSel).focus();
    const keyOrbited = await page.evaluate(({ sel, key }) => {
      const el = document.querySelector(sel);
      const before = el.innerHTML;
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      return el.innerHTML !== before;
    }, { sel: lab.svgSel, key: lab.orbitKey });
    check(keyOrbited, `${lab.name}: keyboard ${lab.orbitKey} orbits 3D view`);
    await page.keyboard.press('Tab');
    const stillFocused = await page.evaluate((sel) => document.activeElement === document.querySelector(sel), lab.svgSel);
    check(!stillFocused, `${lab.name}: Tab exits 3D viewport focus`);

    /* 6. Responsive checks at 1440, 768, 390 px + optional Chromium screenshots */
    for (const vp of [{ w: 1440, h: 900 }, { w: 768, h: 1024 }, { w: 390, h: 844 }]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(overflow <= 1, `${lab.name} @ ${vp.w}px: zero horizontal overflow (got ${overflow})`);
      if (SHOT_DIR && ENGINE === 'chromium') {
        await page.screenshot({ path: path.join(SHOT_DIR, `${lab.name}-${vp.w}.png`), fullPage: false });
      }
    }

    check(errors.length === 0, `${lab.name}: zero runtime errors (got ${errors.join('; ')})`);
    page.off('pageerror', onErr);
  }

  /* 7. Dual-drag ownership check on induction.html (magnet drag must NOT orbit camera) */
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/induction.html`, { waitUntil: 'networkidle' });
  const indOwn = await page.evaluate(() => {
    const svg = document.getElementById('viz3d');
    const mag = svg.querySelector('[data-ind-magnet="true"]');
    if (!mag) return { ok: false, reason: 'no magnet element' };
    const r = mag.getBoundingClientRect();
    const x0 = r.x + r.width / 2, y0 = r.y + r.height / 2;
    const posBefore = Number(document.getElementById('pos').value);
    const presetBefore = document.getElementById('camIso').getAttribute('aria-pressed');
    mag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 401, clientX: x0, clientY: y0 }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 401, clientX: x0 + 60, clientY: y0 + 20 }));
    svg.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 401, clientX: x0 + 60, clientY: y0 + 20 }));
    const posAfter = Number(document.getElementById('pos').value);
    const presetAfter = document.getElementById('camIso').getAttribute('aria-pressed');
    return { ok: true, posChanged: Math.abs(posAfter - posBefore) > 0.01, presetPreserved: presetBefore === presetAfter };
  });
  check(indOwn.ok && indOwn.posChanged && indOwn.presetPreserved, `induction: dragging magnet moves magnet without orbiting camera (${JSON.stringify(indOwn)})`);

  /* 8. Dual-drag ownership check on electric-field.html (charge drag must NOT orbit camera) */
  await page.goto(`${BASE}/electric-field.html`, { waitUntil: 'networkidle' });
  const efOwn = await page.evaluate(() => {
    const svg = document.getElementById('viz3d');
    const handle = svg.querySelector('[data-ef3d-drag]');
    if (!handle) return { ok: false, reason: 'no charge handle' };
    const ctrlId = handle.getAttribute('data-ef3d-drag');
    const r = handle.getBoundingClientRect();
    const x0 = r.x + r.width / 2, y0 = r.y + r.height / 2;
    const valBefore = Number(document.getElementById(ctrlId).value);
    const presetBefore = document.getElementById('camIso').getAttribute('aria-pressed');
    handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 501, clientX: x0, clientY: y0 }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 501, clientX: x0 + 50, clientY: y0 + 15 }));
    svg.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 501, clientX: x0 + 50, clientY: y0 + 15 }));
    const valAfter = Number(document.getElementById(ctrlId).value);
    const presetAfter = document.getElementById('camIso').getAttribute('aria-pressed');
    return { ok: true, valChanged: Math.abs(valAfter - valBefore) > 0.01, presetPreserved: presetBefore === presetAfter };
  });
  check(efOwn.ok && efOwn.valChanged && efOwn.presetPreserved, `electric-field: dragging charge moves charge without orbiting camera (${JSON.stringify(efOwn)})`);

  await browser.close();
  console.log(JSON.stringify({ suite: 'stage14a-browser', engine: ENGINE, assertions }));
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
