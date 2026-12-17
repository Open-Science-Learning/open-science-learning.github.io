import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const dir = 'stage7f1-screenshots';
await mkdir(dir, { recursive: true });
const viewports = [
  { width: 1440, height: 1000 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const inventory = [];

async function audit(page, name, width) {
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    bodyText: document.body.innerText,
    viewportMeta: document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '',
    btnTouchAction: getComputedStyle(document.querySelector('#flowConventional')).touchAction,
  }));
  assert.ok(layout.overflow <= 1, `${engine} ${name} ${width} horizontal overflow: ${layout.overflow}`);
  assert.equal(layout.bodyText.includes('—'), false, `${engine} ${name} ${width} contains visible em dash`);
  assert.equal(/user-scalable\s*=\s*no/i.test(layout.viewportMeta), false, 'viewport must not disable user zoom');
  assert.equal(/maximum-scale\s*=\s*1/i.test(layout.viewportMeta), false, 'viewport must not cap maximum scale at 1');
  assert.equal(layout.btnTouchAction, 'manipulation', 'buttons should keep touch-action: manipulation');
  const file = `${dir}/circuit-${engine}-${width}-${name}.png`;
  await page.screenshot({ path: file, fullPage: true });
  inventory.push({ engine, width, name, file });
}

try {
  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: vp });
    await page.route('**/*', r =>
      new URL(r.request().url()).origin === new URL(base).origin
        ? r.continue()
        : r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
    );
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(base + 'circuit-builder.html', { waitUntil: 'networkidle' });

    // No obsolete #move, #wire, or #wireSelect controls
    assert.equal(await page.locator('#move').count(), 0);
    assert.equal(await page.locator('#wire').count(), 0);
    assert.equal(await page.locator('#wireSelect').count(), 0);

    // Desktop sidebar sits to the right of the main board without shrinking it
    if (vp.width === 1440) {
      const boxes = await page.evaluate(() => {
        const b = document.getElementById('board').getBoundingClientRect();
        const s = document.querySelector('.cb-sidebar').getBoundingClientRect();
        return { boardWidth: b.width, boardRight: b.right, sidebarLeft: s.left };
      });
      assert.ok(boxes.boardWidth >= 700, `Board should stay wide on desktop, got ${boxes.boardWidth}`);
      assert.ok(boxes.sidebarLeft >= boxes.boardRight - 2, 'Sidebar should sit to the right of the board on desktop');
    }

    // Default state: flow Off, pause disabled, undo disabled, zero particles
    assert.equal(await page.locator('#undo').isDisabled(), true);
    assert.equal(await page.locator('#flowOff').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#flowPause').isDisabled(), true);
    assert.equal(await page.locator('[data-flow-particle]').count(), 0);

    // Series example + Conventional current -> orange + circles
    await page.locator('#example').click();
    assert.match(await page.locator('#result').innerText(), /0\.599 A/);
    await page.locator('#flowConventional').click();
    assert.equal(await page.locator('#flowConventional').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#flowPause').isDisabled(), false);
    const convInfo = await page.evaluate(() => {
      const circles = [...document.querySelectorAll('[data-flow-particle]')];
      const texts = [...document.querySelectorAll('#flowLayer text')].map(t => t.textContent);
      return { count: circles.length, r: circles[0]?.getAttribute('r'), fill: circles[0]?.getAttribute('fill'), texts };
    });
    assert.ok(convInfo.count > 6, `Expected flow particles on series circuit, got ${convInfo.count}`);
    assert.equal(convInfo.r, '6.5');
    assert.equal(convInfo.fill, '#d95f0e');
    assert.ok(convInfo.texts.length === convInfo.count && convInfo.texts.every(t => t === '+'));

    // Pause stops flow cleanly
    await page.locator('#flowPause').click();
    assert.match(await page.locator('#flowStatus').innerText(), /Paused/);
    await page.locator('#flowPause').click();

    // Parallel example + Electron flow -> blue − circles + individual resistor controls
    await page.locator('#parallel').click();
    assert.match(await page.locator('#result').innerText(), /1\.198 A/);
    assert.equal(await page.locator('#resistor-r-1').count(), 1);
    assert.equal(await page.locator('#resistor-r-2').count(), 1);

    // Independently set R1 = 6 ohm and R2 = 12 ohm -> ~1.0 A and ~0.5 A, total ~1.496 A
    await page.evaluate(() => {
      const r1 = document.getElementById('resistor-r-1');
      const r2 = document.getElementById('resistor-r-2');
      r1.value = '6';
      r1.dispatchEvent(new Event('input', { bubbles: true }));
      r2.value = '12';
      r2.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const indRead = await page.evaluate(() => solve().read);
    assert.ok(Math.abs(Math.abs(indRead[1]) - 6 / (6 + 0.01 * (1 + 6 / 12))) < 0.01, `R1=6 ohm branch current unexpected: ${indRead[1]}`);
    assert.ok(Math.abs(Math.abs(indRead[2]) - 6 / (12 + 0.01 * (1 + 12 / 6))) < 0.01, `R2=12 ohm branch current unexpected: ${indRead[2]}`);

    await page.locator('#flowElectron').click();
    assert.equal(await page.locator('#flowElectron').getAttribute('aria-pressed'), 'true');
    const elecInfo = await page.evaluate(() => {
      const circles = [...document.querySelectorAll('[data-flow-particle]')];
      const texts = [...document.querySelectorAll('#flowLayer text')].map(t => t.textContent);
      return { count: circles.length, fill: circles[0]?.getAttribute('fill'), texts };
    });
    assert.ok(elecInfo.count > 8);
    assert.equal(elecInfo.fill, '#1d5fd6');
    assert.ok(elecInfo.texts.length === elecInfo.count && elecInfo.texts.every(t => t === '−'));

    // Verify KCL residual and polarity reversal
    const kclBefore = await page.evaluate(() => {
      const s = solve();
      return { res: s.kclMaxResidual, w0: s.wireCurrents[0] };
    });
    assert.ok(kclBefore.res < 1e-8, `KCL residual too high: ${kclBefore.res}`);
    await page.locator('#batteryControls button').first().click();
    const w0After = await page.evaluate(() => solve().wireCurrents[0]);
    assert.ok(Math.abs(w0After + kclBefore.w0) < 1e-8, 'Reversing polarity must reverse wire current sign');
    await page.locator('#batteryControls button').first().click();

    if (vp.width === 1440) {
      await page.locator('details.science-explanation summary').click();
    }
    await audit(page, 'parallel-electron-flow', vp.width);

    // Direct terminal-to-terminal wiring without clicking any "Connect wires" button
    const wiresBefore = await page.evaluate(() => wires.length);
    await page.locator('[data-terminal="7,4"]').click();
    await page.locator('[data-terminal="7,0"]').click();
    const wiresAfter = await page.evaluate(() => wires.length);
    assert.equal(wiresAfter, wiresBefore + 1, 'Clicking two terminals directly must connect a wire');
    assert.match(await page.locator('#flowStatus').innerText(), /Ideal wire loop/);

    // Reduced-motion emulation: static direction markers rendered, no active rAF loop, positions unchanged
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#example').click();
    await page.locator('#flowConventional').click();
    assert.match(await page.locator('#flowStatus').innerText(), /Reduced motion: static direction markers/);
    const rmBefore = await page.evaluate(() => ({
      raf: flowRaf,
      coords: [...document.querySelectorAll('[data-flow-particle]')].map(e => [e.getAttribute('cx'), e.getAttribute('cy')]),
    }));
    assert.equal(rmBefore.raf, null, 'reduced motion must not start requestAnimationFrame loop');
    assert.ok(rmBefore.coords.length > 6, 'reduced motion must still render static direction markers');
    await page.waitForTimeout(150);
    const rmAfter = await page.evaluate(() => ({
      raf: flowRaf,
      coords: [...document.querySelectorAll('[data-flow-particle]')].map(e => [e.getAttribute('cx'), e.getAttribute('cy')]),
    }));
    assert.equal(rmAfter.raf, null, 'reduced motion must keep rAF null');
    assert.deepEqual(rmAfter.coords, rmBefore.coords, 'reduced motion markers must remain static');
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // Select component + Backspace removes it; Ctrl+Z restores it; Delete removes it; Undo button restores it
    await page.locator('#parallel').click();
    assert.equal(await page.locator('#undo').isDisabled(), false);
    const partsBeforeDel = await page.evaluate(() => parts.length);
    await page.locator('[data-part="1"]').click();
    assert.equal(await page.locator('[data-part="1"]').getAttribute('data-selected'), 'true');
    await page.keyboard.press('Backspace');
    assert.equal(await page.evaluate(() => parts.length), partsBeforeDel - 1, 'Backspace must remove selected component');
    await page.keyboard.press('Control+z');
    assert.equal(await page.evaluate(() => parts.length), partsBeforeDel, 'Ctrl+Z must undo component removal');
    await page.locator('[data-part="2"]').click();
    assert.equal(await page.locator('[data-part="2"]').getAttribute('data-selected'), 'true');
    await page.keyboard.press('Delete');
    assert.equal(await page.evaluate(() => parts.length), partsBeforeDel - 1, 'Delete must remove selected component');
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(() => parts.length), partsBeforeDel, 'Undo button must restore removed component');
    // Clicking a wire directly still highlights it in orange
    await page.locator('#board').scrollIntoViewIfNeeded();
    const wirePt = await page.evaluate(() => {
      const l = document.querySelector('[data-wire="0"]');
      const svg = document.getElementById('board');
      const pt = svg.createSVGPoint();
      pt.x = (Number(l.getAttribute('x1')) + Number(l.getAttribute('x2'))) / 2;
      pt.y = (Number(l.getAttribute('y1')) + Number(l.getAttribute('y2'))) / 2;
      const sc = pt.matrixTransform(svg.getScreenCTM());
      return { x: sc.x, y: sc.y };
    });
    await page.mouse.click(wirePt.x, wirePt.y);
    const wireHighlight = await page.evaluate(() => document.querySelectorAll('#board line[stroke="#c05b13"]').length);
    assert.ok(wireHighlight > 0, 'Clicking a wire must still highlight it');

    // Clear resets to zero particles even while flow mode is active, and Undo restores it
    await page.locator('#reset').click();
    assert.equal(await page.locator('[data-flow-particle]').count(), 0);
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(() => parts.length), partsBeforeDel, 'Undo button must restore cleared circuit');
    await page.locator('#reset').click();
    await page.locator('#flowOff').click();

    assert.equal(errors.length, 0, `${engine} ${vp.width} console/page errors: ${errors.join(' | ')}`);
    await page.close();
  }
} finally {
  await browser.close();
}

await writeFile(dir + `/manifest-${engine}.json`, JSON.stringify({ engine, count: inventory.length, inventory }, null, 2));
console.log(`stage7f1-browser passed (${engine}, ${inventory.length} screenshots)`);
