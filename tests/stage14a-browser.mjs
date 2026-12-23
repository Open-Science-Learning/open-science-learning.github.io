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

    if (lab.name === 'polarization') {
      check(init.role === 'group', 'polarization: 3D #viz must use role="group"');
    }

    /* 2. Mouse secondary button ignored, primary button orbits */
    const box = await page.locator(lab.svgSel).boundingBox();
    check(box && box.width > 100 && box.height > 100, `${lab.name}: 3D SVG has valid bounding box`);
    const cx = box.x + box.width * 0.25;
    const cy = box.y + box.height * 0.25;

    const mouseRes = await page.evaluate(({ sel, x, y }) => {
      const el = document.querySelector(sel);
      const beforeRight = el.innerHTML;
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 101, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 101, clientX: x + 70, clientY: y + 30 }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 101, clientX: x + 70, clientY: y + 30 }));
      const afterRight = el.innerHTML;
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 102, clientX: x, clientY: y }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 102, clientX: x + 80, clientY: y + 40 }));
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 102, clientX: x + 80, clientY: y + 40 }));
      const afterLeft = el.innerHTML;
      return { rightIgnored: beforeRight === afterRight, leftOrbited: afterLeft !== afterRight };
    }, { sel: lab.svgSel, x: cx, y: cy });
    check(mouseRes.rightIgnored, `${lab.name}: secondary mouse button must not orbit`);
    check(mouseRes.leftOrbited, `${lab.name}: primary mouse drag orbits 3D scene`);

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
      const shiftKey = key.startsWith('Shift+');
      const rawKey = shiftKey ? key.slice(6) : key;
      el.dispatchEvent(new KeyboardEvent('keydown', { key: rawKey, shiftKey, bubbles: true, cancelable: true }));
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

  /* 7b. Batch 15F (F15F-1): induction.html 2D #magnet and 3D #viz3d full pointer lifecycle */
  await page.click('#view2d');
  const ind2dLife = await page.evaluate(() => {
    const mag = document.getElementById('magnet');
    const posEl = document.getElementById('pos');
    const r = mag.getBoundingClientRect();
    const x0 = r.x + r.width / 2, y0 = r.y + r.height / 2;
    const readPos = () => Number(posEl.value);

    // Secondary pointer rejected
    const p0 = readPos();
    mag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: false, pointerId: 600, clientX: x0, clientY: y0 }));
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 600, clientX: x0 + 80, clientY: y0 }));
    const secRejected = Math.abs(readPos() - p0) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 600, clientX: x0 + 80, clientY: y0 }));

    // Non-left mouse button rejected
    mag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 601, clientX: x0, clientY: y0 }));
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 601, clientX: x0 + 80, clientY: y0 }));
    const rightBtnRejected = Math.abs(readPos() - p0) < 1e-6;

    // Owning pointer moves; mismatched pointerId move/up ignored; pointercancel terminates
    const pd = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 602, clientX: x0, clientY: y0 });
    mag.dispatchEvent(pd);
    const prevented = pd.defaultPrevented;
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 699, clientX: x0 + 90, clientY: y0 }));
    const mismatchMoveIgnored = Math.abs(readPos() - p0) < 1e-6;
    mag.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 699, clientX: x0 + 90, clientY: y0 }));
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 602, clientX: x0 + 60, clientY: y0 }));
    const pAfterOwn = readPos();
    const ownMoved = Math.abs(pAfterOwn - p0) > 0.05;
    mag.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 602, clientX: x0 + 60, clientY: y0 }));
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 602, clientX: x0 + 130, clientY: y0 }));
    const cancelStopped = Math.abs(readPos() - pAfterOwn) < 1e-6;

    // lostpointercapture terminates drag
    const r2 = mag.getBoundingClientRect();
    const x2 = r2.x + r2.width / 2, y2 = r2.y + r2.height / 2;
    mag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 603, clientX: x2, clientY: y2 }));
    const pBeforeLost = readPos();
    mag.dispatchEvent(new PointerEvent('lostpointercapture', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 603, clientX: x2, clientY: y2 }));
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 603, clientX: x2 + 80, clientY: y2 }));
    const lostCapStopped = Math.abs(readPos() - pBeforeLost) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 603, clientX: x2 + 80, clientY: y2 }));

    // Reset cancels active 2D drag
    mag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 604, clientX: x2, clientY: y2 }));
    document.getElementById('reset').click();
    const pAfterReset = readPos();
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 604, clientX: x2 + 90, clientY: y2 }));
    const resetStopped = Math.abs(readPos() - pAfterReset) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 604, clientX: x2 + 90, clientY: y2 }));

    // Mode switch 2D -> 3D -> 2D clears stale 2D drag
    const r3 = mag.getBoundingClientRect();
    const x3 = r3.x + r3.width / 2, y3 = r3.y + r3.height / 2;
    mag.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 605, clientX: x3, clientY: y3 }));
    document.getElementById('view3d').click();
    document.getElementById('view2d').click();
    const pAfterMode = readPos();
    mag.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 605, clientX: x3 + 90, clientY: y3 }));
    const modeSwitchStopped = Math.abs(readPos() - pAfterMode) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 605, clientX: x3 + 90, clientY: y3 }));

    return { secRejected, rightBtnRejected, prevented, mismatchMoveIgnored, ownMoved, cancelStopped, lostCapStopped, resetStopped, modeSwitchStopped };
  });
  check(
    ind2dLife.secRejected && ind2dLife.rightBtnRejected && ind2dLife.prevented &&
    ind2dLife.mismatchMoveIgnored && ind2dLife.ownMoved && ind2dLife.cancelStopped &&
    ind2dLife.lostCapStopped && ind2dLife.resetStopped && ind2dLife.modeSwitchStopped,
    `induction 2D #magnet full pointer lifecycle (${JSON.stringify(ind2dLife)})`
  );

  await page.click('#view3d');
  const ind3dLife = await page.evaluate(() => {
    const svg = document.getElementById('viz3d');
    const posEl = document.getElementById('pos');
    const readPos = () => Number(posEl.value);
    const getMagCenter = () => {
      const m = svg.querySelector('[data-ind-magnet="true"]');
      const r = m.getBoundingClientRect();
      return { el: m, x: r.x + r.width / 2, y: r.y + r.height / 2 };
    };

    // Secondary pointer & non-left mouse button rejected on 3D magnet
    let m = getMagCenter();
    const p0 = readPos();
    m.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: false, pointerId: 700, clientX: m.x, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 700, clientX: m.x + 70, clientY: m.y }));
    const secRejected = Math.abs(readPos() - p0) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 700, clientX: m.x + 70, clientY: m.y }));

    m.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 701, clientX: m.x, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 701, clientX: m.x + 70, clientY: m.y }));
    const rightBtnRejected = Math.abs(readPos() - p0) < 1e-6;

    // Owning pointer moves; mismatched ID ignored; pointercancel terminates
    m.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 702, clientX: m.x, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 799, clientX: m.x + 70, clientY: m.y }));
    const mismatchMoveIgnored = Math.abs(readPos() - p0) < 1e-6;
    svg.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 799, clientX: m.x + 70, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 702, clientX: m.x + 60, clientY: m.y }));
    const pAfterOwn = readPos();
    const ownMoved = Math.abs(pAfterOwn - p0) > 0.05;
    svg.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 702, clientX: m.x + 60, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 702, clientX: m.x + 120, clientY: m.y }));
    const cancelStopped = Math.abs(readPos() - pAfterOwn) < 1e-6;

    // lostpointercapture terminates 3D magnet drag
    m = getMagCenter();
    const pBeforeLost = readPos();
    m.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 703, clientX: m.x, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('lostpointercapture', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 703, clientX: m.x, clientY: m.y }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 703, clientX: m.x + 70, clientY: m.y }));
    const lostCapStopped = Math.abs(readPos() - pBeforeLost) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 703, clientX: m.x + 70, clientY: m.y }));

    // clearGraph / reset cancels 3D magnet drag and leaves orbit controller functional
    m = getMagCenter();
    m.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 704, clientX: m.x, clientY: m.y }));
    document.getElementById('clearGraph').click();
    const pAfterClear = readPos();
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 704, clientX: m.x + 70, clientY: m.y }));
    const clearStopped = Math.abs(readPos() - pAfterClear) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 704, clientX: m.x + 70, clientY: m.y }));

    // Mode switch 3D -> 2D -> 3D cancels 3D magnet drag
    m = getMagCenter();
    m.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 705, clientX: m.x, clientY: m.y }));
    document.getElementById('view2d').click();
    document.getElementById('view3d').click();
    const pAfterMode = readPos();
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 705, clientX: m.x + 70, clientY: m.y }));
    const modeSwitchStopped = Math.abs(readPos() - pAfterMode) < 1e-6;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 705, clientX: m.x + 70, clientY: m.y }));

    // Orbit controller still works cleanly on background after cancelled magnet drags
    const sr = svg.getBoundingClientRect();
    const bx = sr.x + sr.width * 0.88, by = sr.y + sr.height * 0.25;
    svg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 706, clientX: bx, clientY: by }));
    svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 706, clientX: bx - 60, clientY: by + 20 }));
    svg.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 706, clientX: bx - 60, clientY: by + 20 }));
    const orbitStillWorks = document.getElementById('camIso').getAttribute('aria-pressed') === 'false';

    return { secRejected, rightBtnRejected, mismatchMoveIgnored, ownMoved, cancelStopped, lostCapStopped, clearStopped, modeSwitchStopped, orbitStillWorks };
  });
  check(
    ind3dLife.secRejected && ind3dLife.rightBtnRejected && ind3dLife.mismatchMoveIgnored &&
    ind3dLife.ownMoved && ind3dLife.cancelStopped && ind3dLife.lostCapStopped &&
    ind3dLife.clearStopped && ind3dLife.modeSwitchStopped && ind3dLife.orbitStillWorks,
    `induction 3D #viz3d magnet drag lifecycle + orbit consistency (${JSON.stringify(ind3dLife)})`
  );

  /* 7c. Batch 15F (F15F-2): magnetic-force.html 2D #top pointer lifecycle and mode-switch cleanup */
  await page.goto(`${BASE}/magnetic-force.html`, { waitUntil: 'networkidle' });
  await page.click('#view2d');
  const mf2dLife = await page.evaluate(() => {
    const topEl = document.getElementById('top');
    const aEl = document.getElementById('a');
    const r = topEl.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height * (175 / 390);
    const readA = () => Number(aEl.value);

    // Secondary pointer & non-left mouse button rejected
    const a0 = readA();
    topEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: false, pointerId: 800, clientX: cx + 70, clientY: cy + 25 }));
    const secRejected = readA() === a0;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: false, pointerId: 800, clientX: cx + 70, clientY: cy + 25 }));

    topEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 801, clientX: cx + 70, clientY: cy + 25 }));
    const rightBtnRejected = readA() === a0;

    // Accepted pointerdown calls preventDefault; mismatched ID ignored; pointercancel terminates
    const pd = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 802, clientX: cx + 70, clientY: cy + 40 });
    topEl.dispatchEvent(pd);
    const prevented = pd.defaultPrevented;
    const aAfterDown = readA();
    const downRotated = aAfterDown !== a0;
    topEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 899, clientX: cx - 70, clientY: cy + 40 }));
    const mismatchMoveIgnored = readA() === aAfterDown;
    topEl.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 899, clientX: cx - 70, clientY: cy + 40 }));
    topEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 802, clientX: cx - 60, clientY: cy + 40 }));
    const aAfterOwn = readA();
    const ownRotated = aAfterOwn !== aAfterDown;
    topEl.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 802, clientX: cx - 60, clientY: cy + 40 }));
    topEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 802, clientX: cx + 80, clientY: cy + 10 }));
    const cancelStopped = readA() === aAfterOwn;

    // lostpointercapture terminates drag
    topEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 803, clientX: cx + 70, clientY: cy + 40 }));
    const aBeforeLost = readA();
    topEl.dispatchEvent(new PointerEvent('lostpointercapture', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 803, clientX: cx + 70, clientY: cy + 40 }));
    topEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 803, clientX: cx - 70, clientY: cy + 40 }));
    const lostCapStopped = readA() === aBeforeLost;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 803, clientX: cx - 70, clientY: cy + 40 }));

    // Reset cancels active 2D drag
    topEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 804, clientX: cx + 70, clientY: cy + 40 }));
    document.getElementById('reset').click();
    const aAfterReset = readA();
    topEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 804, clientX: cx - 70, clientY: cy + 40 }));
    const resetStopped = readA() === aAfterReset;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 804, clientX: cx - 70, clientY: cy + 40 }));

    // Mode switch 2D -> 3D -> 2D clears stale 2D drag
    topEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 805, clientX: cx + 70, clientY: cy + 40 }));
    document.getElementById('view3d').click();
    document.getElementById('view2d').click();
    const aAfterMode = readA();
    topEl.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 805, clientX: cx - 70, clientY: cy + 40 }));
    const modeSwitchStopped = readA() === aAfterMode;
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 805, clientX: cx - 70, clientY: cy + 40 }));

    return { secRejected, rightBtnRejected, prevented, downRotated, mismatchMoveIgnored, ownRotated, cancelStopped, lostCapStopped, resetStopped, modeSwitchStopped };
  });
  check(
    mf2dLife.secRejected && mf2dLife.rightBtnRejected && mf2dLife.prevented &&
    mf2dLife.downRotated && mf2dLife.mismatchMoveIgnored && mf2dLife.ownRotated &&
    mf2dLife.cancelStopped && mf2dLife.lostCapStopped && mf2dLife.resetStopped && mf2dLife.modeSwitchStopped,
    `magnetic-force 2D #top full pointer lifecycle (${JSON.stringify(mf2dLife)})`
  );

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
