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

    // Default state: flow Off, pause disabled, zero particles
    assert.equal(await page.locator('#flowOff').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#flowPause').isDisabled(), true);
    assert.equal(await page.locator('[data-flow-particle]').count(), 0);

    // Series example + Conventional current
    await page.locator('#example').click();
    assert.match(await page.locator('#result').innerText(), /0\.599 A/);
    await page.locator('#flowConventional').click();
    assert.equal(await page.locator('#flowConventional').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#flowPause').isDisabled(), false);
    const convCount = await page.locator('[data-flow-particle]').count();
    assert.ok(convCount > 8, `Expected flow particles on series circuit, got ${convCount}`);

    // Pause stops flow cleanly
    await page.locator('#flowPause').click();
    assert.match(await page.locator('#flowStatus').innerText(), /Paused/);
    await page.locator('#flowPause').click();

    // Parallel example + Electron flow
    await page.locator('#parallel').click();
    assert.match(await page.locator('#result').innerText(), /1\.198 A/);
    await page.locator('#flowElectron').click();
    assert.equal(await page.locator('#flowElectron').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('#flowStatus').innerText(), /electrons/i);
    const parCount = await page.locator('[data-flow-particle]').count();
    assert.ok(parCount > 10, `Expected flow particles on parallel circuit, got ${parCount}`);

    // Verify KCL residual and polarity reversal
    const kclBefore = await page.evaluate(() => {
      const s = solve();
      return { res: s.kclMaxResidual, w0: s.wireCurrents[0] };
    });
    assert.ok(kclBefore.res < 1e-8, `KCL residual too high: ${kclBefore.res}`);

    await page.locator('#batteryControls button').first().click();
    const w0After = await page.evaluate(() => solve().wireCurrents[0]);
    assert.ok(Math.abs(w0After + kclBefore.w0) < 1e-8, 'Reversing polarity must reverse wire current sign');
    // Flip back to normal polarity for screenshot
    await page.locator('#batteryControls button').first().click();

    if (vp.width === 1440) {
      await page.locator('details.science-explanation summary').click();
    }
    await audit(page, 'parallel-electron-flow', vp.width);

    // Ideal wire loop ambiguity indicator check
    await page.evaluate(() => {
      wires.push([key(7, 4), key(7, 0)]);
      draw();
    });
    assert.match(await page.locator('#flowStatus').innerText(), /Ideal wire loop/);
    if (vp.width === 1440) {
      await audit(page, 'wire-loop-ambiguity', vp.width);
    }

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
    assert.ok(rmBefore.coords.length > 8, 'reduced motion must still render static direction markers');
    await page.waitForTimeout(150);
    const rmAfter = await page.evaluate(() => ({
      raf: flowRaf,
      coords: [...document.querySelectorAll('[data-flow-particle]')].map(e => [e.getAttribute('cx'), e.getAttribute('cy')]),
    }));
    assert.equal(rmAfter.raf, null, 'reduced motion must keep rAF null');
    assert.deepEqual(rmAfter.coords, rmBefore.coords, 'reduced motion markers must remain static');
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // Clear resets to zero particles even while flow mode is active
    await page.locator('#reset').click();
    assert.equal(await page.locator('[data-flow-particle]').count(), 0);
    await page.locator('#flowOff').click();

    assert.equal(errors.length, 0, `${engine} ${vp.width} console/page errors: ${errors.join(' | ')}`);
    await page.close();
  }
} finally {
  await browser.close();
}

await writeFile(dir + `/manifest-${engine}.json`, JSON.stringify({ engine, count: inventory.length, inventory }, null, 2));
console.log(`stage7f1-browser passed (${engine}, ${inventory.length} screenshots)`);
