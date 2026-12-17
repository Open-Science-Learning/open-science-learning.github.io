import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const dir = 'stage7f2-screenshots';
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
    btnTouchAction: getComputedStyle(document.querySelector('#presetLamp')).touchAction,
  }));
  assert.ok(layout.overflow <= 1, `${engine} ${name} ${width} horizontal overflow: ${layout.overflow}`);
  assert.equal(layout.bodyText.includes('—'), false, `${engine} ${name} ${width} contains visible em dash`);
  assert.equal(/\bspst\b/i.test(layout.bodyText), false, `${engine} ${name} ${width} must not mention SPST`);
  assert.equal(/user-scalable\s*=\s*no/i.test(layout.viewportMeta), false, 'viewport must not disable user zoom');
  assert.equal(/maximum-scale\s*=\s*1/i.test(layout.viewportMeta), false, 'viewport must not cap maximum scale at 1');
  assert.equal(layout.btnTouchAction, 'manipulation', 'buttons should keep touch-action: manipulation');
  const file = `${dir}/circuit7f2-${engine}-${width}-${name}.png`;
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

    // Palette contains all 9 components: Battery, Resistor, Switch, Lamp, LED, Buzzer, Fuse, Ammeter, Voltmeter
    const paletteLabels = await page.locator('#palette button').allInnerTexts();
    for (const name of ['Battery', 'Resistor', 'Switch', 'Lamp', 'LED', 'Buzzer', 'Fuse', 'Ammeter', 'Voltmeter']) {
      assert.ok(paletteLabels.includes(name), `Palette missing ${name}`);
    }

    // 1. Lamp & Switch preset: ~1.0 A, ~6.0 W when closed; 0 A when opened; Undo restores closed
    await page.locator('#presetLamp').click();
    const lampOn = await page.evaluate(() => solve());
    assert.equal(lampOn.converged, true);
    assert.ok(Math.abs(Math.abs(lampOn.read[0]) - 1 / 1.002) < 0.01, `Lamp+switch current unexpected: ${lampOn.read[0]}`);
    assert.ok(lampOn.partStates[2].active && lampOn.partStates[2].brightness > 0.5, 'Lamp should glow when switch closed');
    await page.locator('#flowConventional').click();
    await audit(page, 'lamp-switch-on', vp.width);

    // Click directly on the Switch on the board to open it, then click again to close it
    await page.locator('#board [data-type="Switch"]').click();
    const lampOff = await page.evaluate(() => solve());
    assert.ok(Math.abs(lampOff.read[0]) < 1e-6, 'Clicking switch directly must open it and stop current');
    assert.equal(lampOff.partStates[2].active, false, 'Lamp must turn off when switch opens');
    await page.locator('#board [data-type="Switch"]').click();
    assert.ok(Math.abs(await page.evaluate(() => solve().read[0])) > 0.9, 'Clicking switch again must close it');

    // Click Battery to open inline voltage editor right above Battery and type 12 V
    await page.locator('#board [data-type="Battery"]').click();
    assert.equal(await page.locator('#partEditor').isVisible(), true, 'Inline value editor must appear when clicking Battery');
    await page.locator('#inlinePartValue').fill('12');
    assert.equal(await page.evaluate(() => parts[0].emf), 12, 'Inline battery voltage input must update EMF');
    await page.locator('#undo').click();
    assert.equal(await page.evaluate(() => parts[0].emf), 6, 'Undo must restore battery EMF');

    // 2. LED & Fuse preset: forward glowing -> reverse blocks -> overload blows fuse -> replace restores
    await page.locator('#presetLedFuse').click();
    const ledFwd = await page.evaluate(() => solve());
    assert.equal(ledFwd.converged, true);
    assert.equal(ledFwd.partStates[3].active, true, 'LED should be active in preset');
    assert.ok(Math.abs(ledFwd.partStates[3].forwardCurrentA - 0.1) < 0.005, `LED preset current unexpected: ${ledFwd.partStates[3].forwardCurrentA}`);
    // Click Resistor & Fuse to verify inline value editor appears and updates values
    await page.locator('#board [data-type="Resistor"]').click();
    assert.equal(await page.locator('#partEditor').isVisible(), true, 'Inline value editor must appear for Resistor');
    await page.locator('#inlinePartValue').fill('10');
    assert.equal(await page.evaluate(() => parts[2].r), 10, 'Inline resistor input must update R');
    await page.locator('#undo').click();
    await page.locator('#board [data-type="Fuse"]').click();
    assert.equal(await page.locator('#partEditor').isVisible(), true, 'Inline value editor must appear for Fuse');
    if (vp.width === 1440) {
      await audit(page, 'led-fuse-active', vp.width);
    }

    // Reverse LED polarity -> ideal blocking
    await page.locator('#led-flip-1').click();
    const ledRev = await page.evaluate(() => solve());
    assert.equal(ledRev.partStates[3].active, false, 'Reversed LED must not conduct');
    assert.equal(ledRev.partStates[3].reverseBiased, true, 'Reversed LED must report reverseBiased');
    await page.locator('#led-flip-1').click();

    // Overload fuse deterministically: set battery EMF to 18V -> I ~ 0.40 A = 2 * 0.2 A rating -> trips in 1/3 s
    await page.evaluate(() => {
      const b = document.getElementById('battery-emf-1');
      b.value = '18';
      b.dispatchEvent(new Event('input', { bubbles: true }));
      b.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.evaluate(() => window.stepCircuitFuses(0.4));
    const blownState = await page.evaluate(() => solve());
    assert.equal(blownState.partStates[1].blown, true, 'Overloaded fuse must blow after >1/3s at 2x rating');
    assert.ok(Math.abs(blownState.read[0]) < 1e-6, 'Blown fuse must open circuit');
    assert.match(await page.locator('#result').innerText(), /Fuse blown/);
    if (vp.width === 1440) {
      await audit(page, 'fuse-blown', vp.width);
    }

    // Replace fuse (after lowering EMF back to 6V) restores circuit
    await page.evaluate(() => {
      const b = document.getElementById('battery-emf-1');
      b.value = '6';
      b.dispatchEvent(new Event('input', { bubbles: true }));
      b.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.locator('#fuse-replace-1').click();
    const restored = await page.evaluate(() => solve());
    assert.equal(restored.partStates[1].blown, false, 'Replace fuse must restore intact fuse');
    assert.equal(restored.partStates[3].active, true, 'LED must light again after replacing fuse');

    // 3. Non-polar DC Buzzer: muted by default, activates at >=3V in BOTH polarities
    await page.locator('#reset').click();
    await page.evaluate(() => {
      parts = [
        { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
        { t: 'Buzzer', x: 6, y: 1 },
      ];
      wires = [['5,4', '5,1'], ['7,4', '7,1']];
      draw();
    });
    assert.equal(await page.locator('#buzzer-flip-1').count(), 0, 'Non-polar buzzer must not have a Reverse polarity button');
    assert.equal(await page.locator('#buzzerAudioToggle').getAttribute('aria-pressed'), 'false', 'Buzzer sound must be muted by default');
    const buzOn = await page.evaluate(() => solve());
    assert.equal(buzOn.partStates[1].active, true, 'Buzzer must activate at 6V');
    assert.ok(Math.abs(Math.abs(buzOn.read[0]) - 0.06) < 0.002, `Buzzer 6V current unexpected: ${buzOn.read[0]}`);
    // Reverse battery polarity -> non-polar buzzer stays active at 0.06 A
    await page.locator('#batteryControls button').first().click();
    const buzRev = await page.evaluate(() => solve());
    assert.equal(buzRev.partStates[1].active, true, 'Non-polar buzzer must stay active when battery polarity is reversed');
    assert.ok(Math.abs(Math.abs(buzRev.read[0]) - 0.06) < 0.002, `Non-polar buzzer reverse current unexpected: ${buzRev.read[0]}`);

    assert.equal(errors.length, 0, `${engine} ${vp.width} console/page errors: ${errors.join(' | ')}`);
    await page.close();
  }
} finally {
  await browser.close();
}

await writeFile(dir + `/manifest-${engine}.json`, JSON.stringify({ engine, count: inventory.length, inventory }, null, 2));
console.log(`stage7f2-browser passed (${engine}, ${inventory.length} screenshots)`);
