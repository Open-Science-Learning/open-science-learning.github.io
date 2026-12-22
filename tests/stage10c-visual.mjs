import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const OUT_DIR = path.resolve('stage10c-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const engines = { chromium, firefox, webkit };
const browserType = engines[BROWSER_NAME];
assert.ok(browserType, `Unknown PW_BROWSER: ${BROWSER_NAME}`);

const browser = await browserType.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.route(/cloudflareinsights|googletagmanager|google-analytics/, r => r.abort());
const errors = [];
page.on('pageerror', err => errors.push(err.message));

const viewportLabs = { 1440: new Set(), 768: new Set(), 390: new Set() };
const a11yLabs = new Set();
const reducedMotionLabs = new Set();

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

async function snap(name, width = 1440, labKey = name) {
  await page.setViewportSize({ width, height: 900 });
  await page.waitForTimeout(80);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  assert.equal(overflow, false, `${name} (${width}px) must not overflow horizontally`);
  if (viewportLabs[width]) viewportLabs[width].add(labKey);
  if (BROWSER_NAME === 'chromium') {
    await page.screenshot({ path: path.join(OUT_DIR, `${name}-${width}.png`), fullPage: true });
  }
}

async function snapAllViewports(name, labKey = name) {
  await snap(name, 1440, labKey);
  await snap(name, 768, labKey);
  await snap(name, 390, labKey);
  await page.setViewportSize({ width: 1440, height: 900 });
}

// Explicit keyboard navigation, focus retention, and screen-reader semantics check
// Leaves the cue checkbox checked at the end so downstream assertions inspect the active state.
async function verifyCueA11y(labKey, cueId, { svgId = null, defaultChecked = false } = {}) {
  const loc = page.locator(`#${cueId}`);
  assert.equal(await loc.isChecked(), defaultChecked, `${labKey}: #${cueId} must start ${defaultChecked ? 'checked' : 'unchecked'} by default`);

  // Verify accessible label and keyboard reachability
  const meta = await loc.evaluate(el => {
    const labelText = (el.labels && el.labels.length > 0)
      ? Array.from(el.labels).map(l => l.textContent.trim()).join(' ')
      : (el.getAttribute('aria-label') || '').trim();
    const rect = el.getBoundingClientRect();
    return {
      disabled: el.disabled,
      tabIndex: el.tabIndex,
      labelText,
      visible: rect.width > 0 && rect.height > 0
    };
  });
  assert.equal(meta.disabled, false, `${labKey}: #${cueId} must be enabled`);
  assert.ok(meta.tabIndex >= 0, `${labKey}: #${cueId} must be keyboard focusable`);
  assert.ok(meta.labelText.length > 0, `${labKey}: #${cueId} must have a non-empty accessible label`);
  assert.equal(meta.visible, true, `${labKey}: #${cueId} must have non-zero rendered bounds`);

  // Focus and toggle ON -> OFF -> ON using keyboard Space
  await loc.focus();
  assert.equal(
    await page.evaluate(() => document.activeElement && document.activeElement.id),
    cueId,
    `${labKey}: #${cueId} must accept keyboard focus`
  );
  if (defaultChecked) {
    await page.keyboard.press('Space');
    assert.equal(await loc.isChecked(), false, `${labKey}: Space must toggle #${cueId} OFF`);
    await page.keyboard.press('Space');
    assert.equal(await loc.isChecked(), true, `${labKey}: Space must toggle #${cueId} back ON`);
  } else {
    await page.keyboard.press('Space');
    assert.equal(await loc.isChecked(), true, `${labKey}: Space must toggle #${cueId} ON`);
    await page.keyboard.press('Space');
    assert.equal(await loc.isChecked(), false, `${labKey}: Space must toggle #${cueId} OFF`);
    await page.keyboard.press('Space');
    assert.equal(await loc.isChecked(), true, `${labKey}: Space must toggle #${cueId} back ON`);
  }
  assert.equal(
    await page.evaluate(() => document.activeElement && document.activeElement.id),
    cueId,
    `${labKey}: focus must remain on #${cueId} after keyboard toggling`
  );

  // Verify Tab navigation actually moves focus beyond the checkbox (not trapped)
  await page.keyboard.press('Tab');
  const focusAfterTab = await page.evaluate(id => ({
    id: document.activeElement?.id || '',
    tagName: document.activeElement?.tagName || '',
    stillOnCue: document.activeElement === document.getElementById(id)
  }), cueId);
  assert.ok(Boolean(focusAfterTab.tagName), `${labKey}: Tab must leave the cue checkbox`);
  assert.equal(focusAfterTab.stillOnCue, false, `${labKey}: Tab must move focus off #${cueId}`);
  assert.notEqual(focusAfterTab.id, cueId, `${labKey}: Tab must move focus beyond #${cueId}`);

  // Verify screen-reader semantics for newly revealed SVG graphic panels
  if (svgId) {
    const svgLoc = page.locator(`#${svgId}`);
    assert.equal(await svgLoc.isVisible(), true, `${labKey}: #${svgId} must be visible when #${cueId} is checked`);
    const svgMeta = await svgLoc.evaluate(el => ({
      role: el.getAttribute('role'),
      ariaLabel: (el.getAttribute('aria-label') || '').trim()
    }));
    assert.equal(svgMeta.role, 'img', `${labKey}: #${svgId} must expose role="img"`);
    assert.ok(svgMeta.ariaLabel.length > 0, `${labKey}: #${svgId} must expose a non-empty aria-label`);
  }

  a11yLabs.add(labKey);
}

try {
  // === CHECKPOINT 10C.1: ELECTRICITY & CIRCUITS (7 labs) ===

  // 1. ohms-law.html
  await page.goto(BASE + 'ohms-law.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('ohms-law', 'showFlow');
  assert.equal(await page.locator('[data-flow-arrow="true"]').count(), 5);
  assert.ok(Math.abs(Number(await page.locator('[data-power-readout]').getAttribute('data-power-readout')) - 3.6) < 1e-3);
  await snapAllViewports('ohms-law');
  await setRange('v', 0);
  assert.equal(await page.locator('[data-flow-arrow="true"]').count(), 0, 'ohms-law: zero arrows at V=0');
  assert.equal(await page.locator('#direction').evaluate(e => getComputedStyle(e).visibility), 'hidden');

  // 2. resistivity.html
  await page.goto(BASE + 'resistivity.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('resistivity', 'showCompare');
  await setRange('L', 10);
  await setRange('A', 0.5);
  assert.ok(Math.abs(Number(await page.locator('[data-ratio-readout]').getAttribute('data-ratio-readout')) - 4.0) < 1e-4);
  assert.equal(await page.locator('[data-cross-section]').count(), 1);
  assert.equal(await page.locator('[data-ref-circle]').count(), 1);
  assert.equal(await page.locator('#Lo').textContent(), '10.0 m', 'resistivity: #Lo uses 1 d.p.');
  assert.equal(await page.locator('#Ao').textContent(), '0.5 mm²', 'resistivity: #Ao uses 1 d.p.');
  assert.match(await page.locator('#result').textContent(), /Resistance: 0\.336 Ω/, 'resistivity: R formatted to 3 s.f.');
  await snapAllViewports('resistivity');

  // 3. potential-divider.html
  await page.goto(BASE + 'potential-divider.html', { waitUntil: 'domcontentloaded' });
  // Compact adaptive viewBox without share bar, and hidden sensor graph for resistor-only
  assert.equal(await page.locator('#viz').getAttribute('viewBox'), '0 0 680 315', 'potential-divider: compact viewBox when share bar off');
  assert.equal(await page.locator('#sensorGraphsWrap').isHidden(), true, 'potential-divider: sensor graph hidden for resistor-only');
  assert.equal(await page.locator('[data-sensor-graph]').count(), 0, 'potential-divider: zero sensor SVGs for resistor-only');
  // Desktop side-by-side layout: circuit left, controls right
  const pdDesktopBoxes = await page.evaluate(() => ({
    circuit: document.querySelector('.pd-circuit-panel').getBoundingClientRect(),
    controls: document.querySelector('.pd-controls-panel').getBoundingClientRect()
  }));
  assert.ok(pdDesktopBoxes.circuit.right <= pdDesktopBoxes.controls.left + 1, 'potential-divider: desktop circuit-left / controls-right');
  await verifyCueA11y('potential-divider', 'showShare');
  assert.equal(await page.locator('#viz').getAttribute('viewBox'), '0 0 680 435', 'potential-divider: expanded viewBox when share bar on');
  // Consistent 0.00 V formatting (4.00 V case) + preserved internal precision
  await setRange('v', 6);
  await setRange('r1', 10);
  await setRange('r2', 20);
  assert.equal((await page.locator('#vo').textContent()).trim(), '6.00 V', 'potential-divider: supply output formatted to 2 d.p.');
  const pd4Text = await page.locator('#result').textContent();
  assert.ok(/V₁: 2\.00 V/.test(pd4Text) && /V₂ \(Vout\): 4\.00 V/.test(pd4Text) && /Vs = V₁ \+ V₂: 6\.00 V/.test(pd4Text), 'potential-divider: 4.00 V formatted consistently in result');
  const pd4Svg = await page.locator('#viz').textContent();
  assert.ok(pd4Svg.includes('Vs = 6.00 V') && pd4Svg.includes('V₁ = 2.00 V') && pd4Svg.includes('V₂ = 4.00 V') && pd4Svg.includes('Output V₂ = 4.00 V'), 'potential-divider: 4.00 V formatted consistently in SVG');
  // Unrounded internal precision check (10 V split 1:2 -> 3.333333 / 6.666667)
  await setRange('v', 10);
  await setRange('r1', 1);
  await setRange('r2', 2);
  const pdPrec = await page.evaluate(() => ({
    v1: Number(document.querySelector('[data-share="v1"]').dataset.volts),
    v2: Number(document.querySelector('[data-share="v2"]').dataset.volts),
    res: document.getElementById('result').textContent
  }));
  assert.ok(Math.abs(pdPrec.v1 - 10 / 3) < 1e-5 && Math.abs(pdPrec.v2 - 20 / 3) < 1e-5, 'potential-divider: internal calculation precision preserved');
  assert.ok(/V₁: 3\.33 V/.test(pdPrec.res) && /V₂ \(Vout\): 6\.67 V/.test(pdPrec.res), 'potential-divider: display rounded to 2 d.p.');
  // Full 12.00 V Kirchhoff bar check
  await setRange('v', 12);
  await setRange('r1', 3);
  await setRange('r2', 9);
  const pdCheck = await page.evaluate(() => {
    const b1 = document.querySelector('[data-share="v1"]');
    const b2 = document.querySelector('[data-share="v2"]');
    return {
      v1: Number(b1.dataset.volts),
      v2: Number(b2.dataset.volts),
      w1: Number(b1.getAttribute('width')),
      w2: Number(b2.getAttribute('width'))
    };
  });
  assert.ok(Math.abs(pdCheck.v1 - 3) < 1e-4 && Math.abs(pdCheck.v2 - 9) < 1e-4);
  assert.ok(Math.abs(pdCheck.w1 + pdCheck.w2 - 570) < 0.05, 'potential-divider: Kirchhoff bar widths sum to full 12 V width');
  assert.equal(await page.locator('#a option').count(), 3, 'potential-divider: merged Resistor + LDR + NTC');
  assert.equal(await page.locator('#a option[value="variable"]').count(), 0, 'potential-divider: redundant variable option removed');
  const pdText = await page.locator('#result').textContent();
  assert.ok(/V₁: 3\.00 V/.test(pdText) && /V₂ \(Vout\): 9\.00 V/.test(pdText) && /Vs = V₁ \+ V₂: 12\.00 V/.test(pdText), 'potential-divider: always shows V1, V2, and sum to 2 d.p.');
  // Automatic sensor graphs: NTC only -> LDR only -> Both NTC & LDR
  await setRange('v', 6);
  await setRange('r1', 10);
  await setRange('r2', 10);
  await page.selectOption('#a', 'fixed');
  await page.selectOption('#b', 'ntc');
  assert.equal(await page.locator('#sensorGraphsWrap').isVisible(), true, 'potential-divider: NTC graph shown automatically');
  assert.equal(await page.locator('[data-sensor-graph="ntc"]').count(), 1, 'potential-divider: 1 NTC graph');
  assert.equal(await page.locator('[data-sensor-graph="ldr"]').count(), 0, 'potential-divider: 0 LDR graphs when only NTC selected');
  assert.equal(await page.locator('[data-op-label="ntc"]').textContent(), '(25 °C, 3.00 V)', 'potential-divider: NTC operating point formatted to 2 d.p.');
  assert.ok((await page.locator('#sensorDisclosure').textContent()).includes('Illustrative divider model'), 'potential-divider: illustrative disclosure present');
  await page.selectOption('#a', 'ldr');
  await page.selectOption('#b', 'fixed');
  assert.equal(await page.locator('[data-sensor-graph="ldr"]').count(), 1, 'potential-divider: 1 LDR graph');
  assert.equal(await page.locator('[data-sensor-graph="ntc"]').count(), 0, 'potential-divider: 0 NTC graphs when only LDR selected');
  assert.equal(await page.locator('[data-op-label="ldr"]').textContent(), '(100 lux, 3.00 V)', 'potential-divider: LDR operating point formatted to 2 d.p.');
  await page.selectOption('#a', 'ldr');
  await page.selectOption('#b', 'ntc');
  assert.equal(await page.locator('[data-sensor-graph="ntc"]').count(), 1, 'potential-divider: dual-sensor shows NTC graph');
  assert.equal(await page.locator('[data-sensor-graph="ldr"]').count(), 1, 'potential-divider: dual-sensor shows LDR graph');
  const pdSvgText = await page.locator('#viz').textContent();
  assert.ok(pdSvgText.includes('LDR') && pdSvgText.includes('NTC thermistor') && !/\bldr\b/.test(pdSvgText), 'potential-divider: proper-case SVG labels');
  await snap('potential-divider-sensors', 1440, 'potential-divider');
  await snap('potential-divider-sensors', 768, 'potential-divider');
  await snap('potential-divider-sensors', 390, 'potential-divider');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.selectOption('#a', 'fixed');
  await page.selectOption('#b', 'fixed');
  assert.equal(await page.locator('#sensorGraphsWrap').isHidden(), true, 'potential-divider: sensor graph hides again when sensors removed');
  await snapAllViewports('potential-divider');

  // 4. potentiometer.html (all 3 tabs + hidden unknown never leaked)
  await page.goto(BASE + 'potentiometer.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('potentiometer', 'showNullCue');
  assert.equal(await page.locator('[data-null-cue="potentiometer"]').count(), 1);
  await snap('potentiometer', 1440, 'potentiometer');
  await snap('potentiometer', 768, 'potentiometer');
  await page.click('#tab-metre');
  assert.equal(await page.locator('[data-null-cue="metre"]').count(), 1);
  const mbCueText = await page.locator('#viz').textContent();
  assert.ok(!mbCueText.includes('X = 20'), 'potentiometer: metre bridge cue must not leak hidden unknown X');
  await page.click('#tab-wheatstone');
  assert.equal(await page.locator('[data-null-cue="wheatstone-vl"]').count(), 1);
  assert.equal(await page.locator('[data-null-cue="wheatstone-vr"]').count(), 1);
  const wbCueText = await page.locator('#viz').textContent();
  assert.ok(!wbCueText.includes('X = 60'), 'potentiometer: wheatstone cue must not leak hidden unknown X');
  await snap('potentiometer-wheatstone', 390, 'potentiometer');
  await page.setViewportSize({ width: 1440, height: 900 });

  // 5. capacitor-rc.html
  await page.goto(BASE + 'capacitor-rc.html', { waitUntil: 'domcontentloaded' });
  await setRange('v', 10);
  await setRange('r', 10);
  await setRange('c', 200);
  await page.click('#charge');
  await page.waitForTimeout(150);
  await page.click('#pause');
  const tBefore = await page.locator('#result').textContent();
  await verifyCueA11y('capacitor-rc', 'showTauGuides');
  assert.equal(await page.locator('#result').textContent(), tBefore, 'capacitor-rc: toggling tau guides must not reset timer');
  const vTauAttr = Number(await page.locator('[data-tau-v]').getAttribute('data-tau-v'));
  assert.ok(Math.abs(vTauAttr - 10 * (1 - Math.exp(-1))) < 1e-3, 'capacitor-rc: 1-tau charge target equals 63.21% of Vs');
  assert.ok(await page.locator('[data-tau-t]').count() >= 1);
  await snapAllViewports('capacitor-rc');

  // 6. ac-rlc.html (Stage 15 Batch 15D: 6 configs, trace toggles, KVL, RMS warning, ideal disclosure)
  await page.goto(BASE + 'ac-rlc.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#phasorViz').isHidden(), true);
  await verifyCueA11y('ac-rlc', 'showPhasors', { svgId: 'phasorViz' });
  assert.equal(await page.locator('[data-phasor="Vs"]').count(), 1);
  assert.equal(await page.locator('[data-impedance-angle]').count(), 1);
  // Default RLC: all 4 voltage traces checked and rendered, RMS warning visible, ideal disclosure hidden
  for (const id of ['showVs', 'showVR', 'showVL', 'showVC']) {
    assert.equal(await page.locator('#' + id).isChecked(), true, `ac-rlc: #${id} starts checked`);
    assert.equal(await page.locator('#' + id).isDisabled(), false, `ac-rlc: #${id} enabled in RLC`);
  }
  for (const tr of ['Vs', 'VR', 'VL', 'VC', 'I']) {
    assert.equal(await page.locator(`[data-trace="${tr}"]`).count(), 1, `ac-rlc: default trace ${tr} rendered`);
  }
  assert.equal(await page.locator('#rmsWarning').isVisible(), true, 'ac-rlc: RMS warning visible in RLC');
  assert.equal(await page.locator('#idealNote').isHidden(), true, 'ac-rlc: ideal disclosure hidden in RLC');
  await snap('ac-rlc', 1440, 'ac-rlc');
  await snap('ac-rlc', 768, 'ac-rlc');
  // Readout stability + signed instantaneous KVL across multiple cursor positions (including zero crossings and peaks)
  await page.locator('#pause').click();
  const resultBefore = await page.locator('#result').textContent();
  const seenVs = new Set();
  for (const ph of [0, Math.PI / 4, Math.PI / 2, Math.PI, 1.5 * Math.PI, 2.7 * Math.PI]) {
    await page.evaluate(pVal => { phase = pVal; moveCursors(); }, ph);
    assert.equal(await page.locator('#result').textContent(), resultBefore, 'ac-rlc: #result must remain unchanged when cursor advances');
    const vsVal = Number(await page.locator('#instantKvl').getAttribute('data-instant-vs'));
    const kvlVal = Number(await page.locator('#instantKvl').getAttribute('data-instant-kvl'));
    assert.ok(Number.isFinite(vsVal) && Number.isFinite(kvlVal), 'ac-rlc: finite instantaneous cursor values');
    assert.ok(Math.abs(kvlVal - vsVal) < 1e-4, `ac-rlc: KVL mismatch at phase=${ph}: ${kvlVal} vs ${vsVal}`);
    seenVs.add(vsVal.toFixed(3));
  }
  assert.ok(seenVs.size >= 4, 'ac-rlc: instantaneous readout must update as cursor moves');
  // Independent trace toggles: hide/restore each trace while instantaneous readout stays populated
  for (const [id, tr] of [['showVs', 'Vs'], ['showVR', 'VR'], ['showVL', 'VL'], ['showVC', 'VC']]) {
    await page.locator('#' + id).uncheck();
    assert.equal(await page.locator(`[data-trace="${tr}"]`).count(), 0, `ac-rlc: unchecking #${id} hides ${tr} trace`);
    assert.ok((await page.locator(`[data-instant="${tr}"]`).textContent()).trim().length > 0, `ac-rlc: instantaneous readout for ${tr} remains populated when trace hidden`);
    await page.locator('#' + id).check();
    assert.equal(await page.locator(`[data-trace="${tr}"]`).count(), 1, `ac-rlc: re-checking #${id} restores ${tr} trace`);
  }
  // All-hidden state: notice on voltage graph only; current trace, axes, and cursor remain functional
  for (const id of ['showVs', 'showVR', 'showVL', 'showVC']) await page.locator('#' + id).uncheck();
  assert.equal(await page.locator('[data-voltage-traces-hidden="true"]').count(), 1, 'ac-rlc: all-hidden notice must appear');
  assert.equal(await page.locator('[data-trace="I"]').count(), 1, 'ac-rlc: current trace remains active when voltage traces hidden');
  await snap('ac-rlc-hidden-traces', 390, 'ac-rlc-hidden-traces');
  // Preserve unchecked state across mode switches
  await page.locator('#showVs').check();
  await page.locator('#showVL').check();
  await page.locator('#showVC').check();
  // #showVR remains unchecked; switch to L (where #showVR is disabled) and back to RLC
  await setSelect('kind', 'L');
  assert.equal(await page.locator('#showVR').isDisabled(), true, 'ac-rlc: #showVR disabled in pure L');
  assert.equal(await page.locator('#showVC').isDisabled(), true, 'ac-rlc: #showVC disabled in pure L');
  assert.equal(await page.locator('#showVL').isDisabled(), false, 'ac-rlc: #showVL enabled in pure L');
  assert.equal(await page.locator('#showVR').isChecked(), false, 'ac-rlc: #showVR retains unchecked state in pure L');
  assert.equal(await page.locator('#idealNote').isVisible(), true, 'ac-rlc: ideal disclosure visible in pure L');
  assert.equal(await page.locator('#rmsWarning').isHidden(), true, 'ac-rlc: RMS warning hidden in pure L');
  assert.equal(await page.locator('[data-phasor="VR"]').count(), 0, 'ac-rlc: VR phasor omitted in pure L');
  assert.ok((await page.locator('#idealNote').textContent()).toLowerCase().includes('winding resistance'), 'ac-rlc: ideal disclosure mentions winding resistance');
  assert.ok((await page.locator('#calc').textContent()).includes('Power factor = 0'), 'ac-rlc: pure L power factor = 0');
  assert.ok((await page.locator('#calc').textContent()).includes('Mean power = 0 W'), 'ac-rlc: pure L mean power = 0 W');
  await snap('ac-rlc-L', 1440, 'ac-rlc-L');
  // Pure C mode
  await setSelect('kind', 'C');
  assert.equal(await page.locator('#showVR').isDisabled(), true, 'ac-rlc: #showVR disabled in pure C');
  assert.equal(await page.locator('#showVL').isDisabled(), true, 'ac-rlc: #showVL disabled in pure C');
  assert.equal(await page.locator('#showVC').isDisabled(), false, 'ac-rlc: #showVC enabled in pure C');
  assert.equal(await page.locator('#idealNote').isVisible(), true, 'ac-rlc: ideal disclosure visible in pure C');
  assert.equal(await page.locator('#rmsWarning').isHidden(), true, 'ac-rlc: RMS warning hidden in pure C');
  assert.ok((await page.locator('#idealNote').textContent()).includes('−90°'), 'ac-rlc: pure C ideal disclosure shows -90 deg');
  await snap('ac-rlc-C', 768, 'ac-rlc-C');
  // Verify RMS warning & ideal disclosure visibility for R, RL, RC, and near-resonance RLC
  await setSelect('kind', 'R');
  assert.equal(await page.locator('#rmsWarning').isHidden(), true, 'ac-rlc: RMS warning hidden in R');
  assert.equal(await page.locator('#idealNote').isHidden(), true, 'ac-rlc: ideal disclosure hidden in R');
  for (const mk of ['RL', 'RC']) {
    await setSelect('kind', mk);
    assert.equal(await page.locator('#rmsWarning').isVisible(), true, `ac-rlc: RMS warning visible in ${mk}`);
    assert.equal(await page.locator('#idealNote').isHidden(), true, `ac-rlc: ideal disclosure hidden in ${mk}`);
  }
  await setSelect('kind', 'RLC');
  assert.equal(await page.locator('#showVR').isChecked(), false, 'ac-rlc: #showVR preserved unchecked after returning to RLC');
  await page.locator('#showVR').check();
  await setRange('f', 50.3);
  await setRange('r', 10);
  assert.ok((await page.locator('#rmsWarning').textContent()).includes('Near resonance'), 'ac-rlc: near-resonance reactive voltage note appears');
  // Trigger explicit phasor overflow against manual #scopeV (10 V limit, 20 V RMS source)
  await setRange('r', 50);
  await setRange('f', 50);
  await setSelect('scopeV', '10');
  await setRange('v', 20);
  assert.equal(await page.locator('[data-phasor-overflow="true"]').count(), 1, 'ac-rlc: phasor overflow banner must appear when peak exceeds scopeV');
  await snap('ac-rlc', 390, 'ac-rlc');
  await page.setViewportSize({ width: 1440, height: 900 });

  // 7. bridge-rectifier.html
  await page.goto(BASE + 'bridge-rectifier.html', { waitUntil: 'domcontentloaded' });
  // Closed conventional-current loop, AC polarity, load polarity/I_load, and pair status visible BEFORE #showPath
  assert.equal(await page.locator('#showPath').isChecked(), false, 'bridge-rectifier: #showPath starts unchecked');
  assert.equal(await page.locator('[data-active-path="pos"]').count(), 1, 'bridge-rectifier: active closed loop visible by default');
  assert.equal(await page.locator('[data-switching-state="pos"]').count(), 1, 'bridge-rectifier: active diode pair visible by default');
  assert.equal(await page.locator('[data-ac-polarity="A"]').getAttribute('data-sign'), '+', 'bridge-rectifier: AC A positive on positive half-cycle');
  assert.equal(await page.locator('[data-ac-polarity="B"]').getAttribute('data-sign'), '−', 'bridge-rectifier: AC B negative on positive half-cycle');
  assert.equal(await page.locator('[data-load-polarity="pos"]').count(), 1, 'bridge-rectifier: load + polarity visible');
  assert.equal(await page.locator('[data-load-polarity="neg"]').count(), 1, 'bridge-rectifier: load - polarity visible');
  assert.equal(await page.locator('[data-load-current="down"]').count(), 1, 'bridge-rectifier: downward I_load label visible');
  assert.equal(await page.locator('[data-threshold]').count(), 0, 'bridge-rectifier: graph thresholds hidden until #showPath checked');
  // Zero idle rAF when paused
  assert.equal(await page.evaluate(() => rafId === null && run === false), true, 'bridge-rectifier: zero idle rAF when paused');
  // Zero-crossing / dead-zone switching visible without #showPath
  await setRange('p', 0);
  assert.equal(await page.locator('[data-switching-state="dead"]').count(), 1, 'bridge-rectifier: dead-zone switching visible without #showPath');
  assert.equal(await page.locator('[data-load-current="zero"]').count(), 1, 'bridge-rectifier: I_load = 0 shown in dead zone');
  await setRange('p', 90);
  await verifyCueA11y('bridge-rectifier', 'showPath');
  assert.equal(await page.locator('[data-active-path="pos"]').count(), 1);
  assert.equal(await page.locator('[data-threshold="pos"]').count(), 1);
  assert.equal(await page.locator('[data-threshold="neg"]').count(), 1);
  // Verify marker coordinate accuracy at p=90, v=8 -> out=6.6
  const brCoords = await page.evaluate(() => {
    const mIn = document.querySelector('[data-phase-marker="in"]');
    const mOut = document.querySelector('[data-phase-marker="out"]');
    return { yIn: Number(mIn.getAttribute('cy')), yOut: Number(mOut.getAttribute('cy')) };
  });
  const yBr = val => 390 + (155 * (20 - val)) / 40;
  assert.ok(Math.abs(brCoords.yIn - yBr(8)) < 0.05, 'bridge-rectifier: input marker on curve');
  assert.ok(Math.abs(brCoords.yOut - yBr(6.6)) < 0.05, 'bridge-rectifier: output marker on curve');
  await snap('bridge-rectifier', 1440, 'bridge-rectifier');
  await snap('bridge-rectifier', 768, 'bridge-rectifier');
  // Verify full-loop directional arrows on positive half-cycle (AC A -> D1 -> Load -> D4 -> AC B)
  const posArrows = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-arrow-seg]')].map(g => [g.getAttribute('data-arrow-seg'), g.getAttribute('data-dir')])));
  assert.equal(posArrows['pos-d1'], '60,-36', 'bridge pos D1 arrow points up-right to +');
  assert.equal(posArrows['pos-load'], '0,80', 'bridge pos Load arrow points down');
  assert.equal(posArrows['pos-d4'], '60,-36', 'bridge pos D4 arrow points up-right to AC B');
  assert.equal(posArrows['pos-return'], '-60,0', 'bridge pos return arrow points left to AC');
  await setRange('p', 270);
  assert.equal(await page.locator('[data-active-path="neg"]').count(), 1);
  const negArrows = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-arrow-seg]')].map(g => [g.getAttribute('data-arrow-seg'), g.getAttribute('data-dir')])));
  assert.equal(negArrows['neg-d2'], '-60,-36', 'bridge neg D2 arrow points up-left to +');
  assert.equal(negArrows['neg-load'], '0,80', 'bridge neg Load arrow points down');
  assert.equal(negArrows['neg-d3'], '-60,-36', 'bridge neg D3 arrow points up-left to AC A');
  assert.equal(negArrows['neg-return'], '60,0', 'bridge neg return arrow points right to AC');
  await setRange('p', 0);
  assert.equal(await page.locator('[data-active-path="dead"]').count(), 1);
  // Ideal mode: exact zero crossing only, no finite threshold guides
  await page.selectOption('#diodeModel', 'ideal');
  assert.equal(await page.locator('[data-threshold]').count(), 0, 'bridge ideal mode has no threshold guides');
  assert.equal(await page.locator('[data-active-path="zero"]').count(), 1, 'bridge ideal mode shows exact zero crossing at 0 deg');
  await setRange('p', 5);
  assert.equal(await page.locator('[data-active-path="pos"]').count(), 1, 'bridge ideal mode conducts immediately at 5 deg');
  await page.selectOption('#diodeModel', 'silicon');
  await setRange('p', 0);
  await snap('bridge-rectifier', 390, 'bridge-rectifier');
  await page.setViewportSize({ width: 1440, height: 900 });

  // === CHECKPOINT 10C.2: FIELDS, WAVES & OPTICS (5 labs) ===

  // 8. electric-field.html
  await page.goto(BASE + 'electric-field.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('electric-field', 'showComponents');
  assert.ok(await page.locator('[data-component="V-Q1"]').count() >= 1);
  assert.ok(await page.locator('[data-component="V-Q2"]').count() >= 1);
  assert.ok(await page.locator('[data-component="E-Q1"]').count() >= 1);
  assert.ok(await page.locator('[data-component="E-Q2"]').count() >= 1);
  assert.equal(await page.locator('[data-probe]').count(), 2, 'electric-field: probe marker count stays 2');
  await snapAllViewports('electric-field');

  // 9. diffraction-grating.html
  await page.goto(BASE + 'diffraction-grating.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('diffraction-grating', 'showPathDiff', { svgId: 'pathDiffViz' });
  const dSin = Number(await page.locator('[data-dsin]').getAttribute('data-dsin'));
  assert.ok(Math.abs(dSin - 550) < 0.05, 'diffraction-grating: d sin theta_1 equals lambda');
  await snap('diffraction-grating', 1440, 'diffraction-grating');
  await snap('diffraction-grating', 768, 'diffraction-grating');
  // Edge case: d < lambda (no m >= 1)
  await setRange('d', 0.5);
  await setRange('l', 700);
  assert.match(await page.locator('#pathDiffViz').textContent(), /No m >= 1 principal maximum/);
  await snap('diffraction-grating', 390, 'diffraction-grating');
  await page.setViewportSize({ width: 1440, height: 900 });

  // 10. polarization.html (all 181 SVG points + marker alignment on 2-filter and 3-filter)
  await page.goto(BASE + 'polarization.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('polarization', 'showMalus', { svgId: 'malusGraph' });
  await page.click('#three');
  const polCheck = await page.evaluate(() => {
    const pathEl = document.querySelector('[data-malus-curve="active"]');
    const marker = document.querySelector('[data-malus-marker]');
    const twoFilter = document.querySelector('[data-malus-twofilter="true"]');
    const pts = pathEl.getAttribute('d').split(/[ML]/).filter(Boolean).map(s => s.trim().split(/\s+/).map(Number));
    return {
      count: pts.length,
      pts,
      mx: Number(marker.getAttribute('cx')),
      my: Number(marker.getAttribute('cy')),
      hasTwoFilter: Boolean(twoFilter)
    };
  });
  assert.equal(polCheck.count, 181, 'polarization: Malus curve renders all 181 integer degrees');
  assert.equal(polCheck.hasTwoFilter, true, 'polarization: 2-filter comparison dashed curve shown when 3rd filter enabled');
  // Verify all 181 points against independent Malus formula for a=0, m=45, third=true, unpolarised
  const Ypol = v => 28 + 136 * (1 - v);
  for (let deg = 0; deg <= 180; deg++) {
    const exp = 0.5 * Math.cos((45 * Math.PI) / 180) ** 2 * Math.cos(((deg - 45) * Math.PI) / 180) ** 2;
    assert.ok(Math.abs(polCheck.pts[deg][1] - Ypol(exp)) < 0.05, `polarization: SVG y mismatch at ${deg} deg`);
  }
  assert.ok(Math.abs(polCheck.my - Ypol(0.125)) < 0.05, 'polarization: marker strictly on 3-filter curve at 90 deg (12.5%)');
  await snapAllViewports('polarization');

  // 11. doppler.html
  await page.goto(BASE + 'doppler.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('doppler', 'showWavelengths');
  const lamL = Number(await page.locator('[data-lam-left]').getAttribute('data-lam-left'));
  const lamR = Number(await page.locator('[data-lam-right]').getAttribute('data-lam-right'));
  assert.ok(Math.abs(lamL - (343 + 60) / 400) < 1e-4);
  assert.ok(Math.abs(lamR - (343 - 60) / 400) < 1e-4);
  await snapAllViewports('doppler');

  // 12. pendulum.html
  await page.goto(BASE + 'pendulum.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(150);
  await page.click('#pause');
  await verifyCueA11y('pendulum', 'showVectors');
  await snapAllViewports('pendulum');

  // === CHECKPOINT 10C.3: THERMAL, QUANTUM, NUCLEAR & ASTROPHYSICS (4 labs) ===

  // 13. gas-laws.html
  await page.goto(BASE + 'gas-laws.html', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('#pvGraph').count(), 0);
  await verifyCueA11y('gas-laws', 'showPvCurve', { svgId: 'pvGraph' });
  assert.equal(await page.locator('#pvGraph').count(), 1);
  assert.equal(await page.locator('#pvGraph').isVisible(), true);
  await setRange('temp', 250);
  await setRange('volume', 5);
  await page.click('#pinGasState');
  await setRange('temp', 500);
  const pvCheck = await page.evaluate(() => {
    const marker = document.querySelector('[data-pv-marker]');
    const refCurve = document.querySelector('[data-pv-ref="true"]');
    return {
      pVal: Number(marker.dataset.pvMarker),
      cy: Number(marker.getAttribute('cy')),
      hasRef: Boolean(refCurve)
    };
  });
  const expP = (0.2 * 8.314 * 500) / 5;
  assert.equal(pvCheck.hasRef, true);
  assert.ok(Math.abs(pvCheck.pVal - expP) < 1e-3);
  assert.ok(Math.abs(pvCheck.cy - (28 + 142 * (1 - expP / 450))) < 0.05, 'gas-laws: P-V marker strictly on isotherm');
  await snapAllViewports('gas-laws');

  // 14. line-spectra.html
  await page.goto(BASE + 'line-spectra.html', { waitUntil: 'domcontentloaded' });
  await page.click('#balmer');
  assert.equal(await page.locator('#measurements tr').count(), 8);
  assert.equal(await page.locator('#energyBar').count(), 0);
  await verifyCueA11y('line-spectra', 'showEnergyCompare', { svgId: 'energyBar' });
  assert.equal(await page.locator('#energyBar').count(), 1);
  assert.equal(await page.locator('#energyBar').isVisible(), true);
  assert.equal(await page.locator('[data-energy-ev]').count(), 8, 'line-spectra: 8 Balmer lines on photon energy axis');
  await snapAllViewports('line-spectra');

  // 15. nuclear-decay.html
  await page.goto(BASE + 'nuclear-decay.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('nuclear-decay', 'showConservation');
  assert.equal(await page.locator('[data-conservation-pending="alpha"]').count(), 1);
  for (const mode of ['alpha', 'minus', 'plus', 'gamma']) {
    await setSelect('mode', mode);
    await page.click('#run');
    assert.equal(await page.locator(`[data-conservation-mode="${mode}"]`).count(), 1, `nuclear-decay: ledger rendered for ${mode}`);
  }
  // Verify semantic table structure for screen readers
  assert.equal(await page.locator('#conservationPanel table thead th').count(), 3, 'nuclear-decay: conservation table has 3 column headers');
  assert.equal(await page.locator('#conservationPanel table tbody tr').count(), 3, 'nuclear-decay: conservation table has 3 conservation rows');
  await setSelect('mode', 'minus');
  await page.click('#run');
  await snapAllViewports('nuclear-decay');

  // 16. hubble-law.html
  await page.goto(BASE + 'hubble-law.html', { waitUntil: 'domcontentloaded' });
  await verifyCueA11y('hubble-law', 'showWaves', { defaultChecked: true });
  await page.locator('[data-hl-galaxy="G12"]').click();
  assert.equal(await page.locator('[data-hl-graph-selected="G12"]').count(), 1);
  assert.match(await page.locator('#mZ').innerText(), /0\.0700/);
  await snapAllViewports('hubble-law');

  // === EXPLICIT REDUCED-MOTION VERIFICATION (8 animated / time-dependent Stage 10C labs) ===
  const rmContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce'
  });
  const rmPage = await rmContext.newPage();
  await rmPage.route(/cloudflareinsights|googletagmanager|google-analytics/, r => r.abort());
  rmPage.on('pageerror', err => errors.push(`reduced-motion: ${err.message}`));

  const rmSpecs = [
    { file: 'doppler.html', cue: 'showWavelengths', pauseBtn: '#playPause', pausedText: 'Resume' },
    { file: 'gas-laws.html', cue: 'showPvCurve', pauseBtn: '#pauseGas', pausedText: 'Play particles' },
    { file: 'polarization.html', cue: 'showMalus', pauseBtn: '#pause', pausedText: 'Resume' },
    { file: 'pendulum.html', cue: 'showVectors' },
    { file: 'capacitor-rc.html', cue: 'showTauGuides' },
    { file: 'ac-rlc.html', cue: 'showPhasors' },
    { file: 'bridge-rectifier.html', cue: 'showPath' },
    { file: 'nuclear-decay.html', cue: 'showConservation' }
  ];

  for (const spec of rmSpecs) {
    await rmPage.goto(BASE + spec.file, { waitUntil: 'domcontentloaded' });
    const matchesRM = await rmPage.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    assert.equal(matchesRM, true, `${spec.file}: reduced-motion media query must match`);
    if (spec.pauseBtn) {
      assert.equal(
        (await rmPage.locator(spec.pauseBtn).textContent()).trim(),
        spec.pausedText,
        `${spec.file}: must start paused under prefers-reduced-motion: reduce`
      );
    }
    await rmPage.locator(`#${spec.cue}`).check();
    await rmPage.waitForTimeout(80);
    if (spec.pauseBtn) {
      assert.equal(
        (await rmPage.locator(spec.pauseBtn).textContent()).trim(),
        spec.pausedText,
        `${spec.file}: toggling #${spec.cue} must preserve paused reduced-motion state`
      );
    }
    const overflow = await rmPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    assert.equal(overflow, false, `${spec.file}: reduced-motion must not overflow horizontally`);
    reducedMotionLabs.add(spec.file);
  }
  await rmContext.close();

  // Enforce complete viewport & accessibility coverage
  assert.equal(viewportLabs[1440].size, 16, '1440px viewport coverage must be 16/16 labs');
  assert.equal(viewportLabs[768].size, 16, '768px viewport coverage must be 16/16 labs');
  assert.equal(viewportLabs[390].size, 16, '390px viewport coverage must be 16/16 labs');
  assert.equal(a11yLabs.size, 16, 'keyboard/focus/screen-reader accessibility coverage must be 16/16 labs');
  assert.equal(reducedMotionLabs.size, 8, 'reduced-motion verification must cover all 8 animated Stage 10C labs');

  assert.deepEqual(errors, [], `Unexpected page errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({
    suite: 'stage10c-visual',
    browser: BROWSER_NAME,
    labsVerified: 16,
    viewports: { 1440: viewportLabs[1440].size, 768: viewportLabs[768].size, 390: viewportLabs[390].size },
    a11yLabs: a11yLabs.size,
    reducedMotionLabs: reducedMotionLabs.size,
    errors: 0
  }));
} finally {
  await browser.close();
}
