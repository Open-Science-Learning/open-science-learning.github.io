import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000/';
const BROWSER_NAME = process.env.PW_BROWSER || 'chromium';
const SHOT_DIR = process.env.STAGE15H_SHOT_DIR || '';
const browserType = { chromium, firefox, webkit }[BROWSER_NAME];
if (!browserType) throw new Error(`Unsupported PW_BROWSER=${BROWSER_NAME}`);
if (SHOT_DIR && BROWSER_NAME === 'chromium') mkdirSync(SHOT_DIR, { recursive: true });

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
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

function parseHslLightness(fillStr) {
  const m = /hsl\(\s*[\d.]+\s+[\d.]+%\s+([\d.]+)%\s*\)/i.exec(fillStr || '');
  return m ? Number(m[1]) : null;
}

const browser = await browserType.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(BASE + 'double-slit.html', { waitUntil: 'domcontentloaded' });
  check(errors.length === 0, `ds: no page errors (${errors.join('; ')})`);

  // 1. F15H-1: #perceptualGamma removed, no gamma 0.45 label, linear bright(v) = Math.max(0, v) * 65
  const init = await page.evaluate(() => {
    const gammaEl = document.getElementById('perceptualGamma');
    const bodyText = document.body.textContent;
    const sciText = document.querySelector('.science-explanation-body').textContent;
    const sciHtml = document.querySelector('.science-explanation-body').innerHTML;
    const lLabel = document.querySelector('label[for="L"]').textContent;
    const challenge = document.querySelector('.challenge').textContent;
    const result = document.getElementById('result').textContent;
    const envChecked = document.getElementById('showEnvelope').checked;
    const envPathCount = document.querySelectorAll('[data-diffraction-envelope="true"]').length;
    const vizStrips = [...document.querySelectorAll('#labScene rect')].slice(1, 621).map(r => r.getAttribute('fill'));
    const setupRects = [...document.querySelectorAll('#setup rect')];
    const setupScreenBgIdx = setupRects.findIndex(r => r.getAttribute('fill') === '#152932');
    const setupStrips = setupRects.slice(setupScreenBgIdx + 1, setupScreenBgIdx + 281).map(r => r.getAttribute('fill'));
    const expectedCenter = window.OSCModels.slitIntensity(0, 0.3e-3, 0.04e-3, 550e-9, 1.5);
    const sampleIndices = [100, 200, 250, 309, 310, 370, 420, 520];
    const vizSamples = sampleIndices.map(j => ({
      j,
      y: (j / 619 - 0.5) * 40,
      fill: vizStrips[j],
      expectedI: window.OSCModels.slitIntensity((j / 619 - 0.5) * 40, 0.3e-3, 0.04e-3, 550e-9, 1.5)
    }));
    const setupSamples = [50, 100, 139, 140, 180, 230].map(i => ({
      i,
      y: (i / 279 - 0.5) * 40,
      fill: setupStrips[i],
      expectedI: window.OSCModels.slitIntensity((i / 279 - 0.5) * 40, 0.3e-3, 0.04e-3, 550e-9, 1.5)
    }));
    return {
      hasGamma: Boolean(gammaEl),
      mentionsGamma045: /0\.45/.test(bodyText) || /perceptual brightness/i.test(bodyText),
      sciText,
      sciHtml,
      lLabel,
      challenge,
      result,
      envChecked,
      envPathCount,
      vizCount: vizStrips.length,
      setupCount: setupStrips.length,
      expectedCenter,
      vizSamples,
      setupSamples,
      hasSlitFn: typeof window.OSCModels.slitIntensity === 'function',
      sliders: ['d', 'a', 'l', 'L'].every(id => Boolean(document.getElementById(id)))
    };
  });

  check(!init.hasGamma, 'ds (F15H-1): #perceptualGamma control is absent');
  check(!init.mentionsGamma045, 'ds (F15H-1): perceptual brightness / gamma 0.45 copy is absent');
  check(init.hasSlitFn && init.sliders, 'ds: OSCModels.slitIntensity and all four sliders preserved');
  check(init.envChecked && init.envPathCount >= 1, 'ds: #showEnvelope is checked by default and renders dashed envelope');
  check(init.challenge.includes('vary slit width alone'), 'ds: challenge wording contract preserved');
  check(/Central fringe spacing ≈ 2\.75 mm/.test(init.result), `ds: default result readout preserved (${init.result})`);
  check(init.lLabel.includes('D') && init.lLabel.includes('L'), `ds: screen distance label keeps L and notes textbook D (${init.lLabel})`);

  // Linear screen lightness checks on #viz and #setup
  check(init.vizCount === 620, `ds (F15H-1): 620 screen strips rendered on #viz (got ${init.vizCount})`);
  check(init.setupCount === 280, `ds (F15H-1): 280 screen strips rendered on #setup (got ${init.setupCount})`);
  for (const s of init.vizSamples) {
    const Lval = parseHslLightness(s.fill);
    const expectedL = Math.max(0, s.expectedI) * 65;
    check(Lval !== null && Math.abs(Lval - expectedL) < 0.05, `ds (F15H-1): #viz strip j=${s.j} lightness is linear (got ${Lval}%, expected ${expectedL.toFixed(3)}%)`);
  }
  for (const s of init.setupSamples) {
    const Lval = parseHslLightness(s.fill);
    const expectedL = Math.max(0, s.expectedI) * 65;
    check(Lval !== null && Math.abs(Lval - expectedL) < 0.05, `ds (F15H-1): #setup strip i=${s.i} lightness is linear (got ${Lval}%, expected ${expectedL.toFixed(3)}%)`);
  }
  // Distinguish linear (v*65) from gamma (v^0.45*62) at a dim nonzero sample
  const dimSample = init.vizSamples.find(s => s.expectedI > 0.02 && s.expectedI < 0.45);
  check(Boolean(dimSample), 'ds (F15H-1): found intermediate dim sample to verify non-gamma mapping');
  if (dimSample) {
    const actualL = parseHslLightness(dimSample.fill);
    const gammaL = Math.pow(dimSample.expectedI, 0.45) * 62;
    check(Math.abs(actualL - gammaL) > 5, `ds (F15H-1): rendered lightness (${actualL}%) differs cleanly from gamma 0.45 (${gammaL.toFixed(1)}%)`);
  }

  // 2. F15H-2 / Feedback 13.2: Explain the science keeps fringe-width equation and omits intensity equation & phase parameters
  check(init.sciHtml.includes('display="block"') && init.sciHtml.includes('<mi>β</mi>'), 'ds (F15H-2): MathML display equation shows fringe width beta = lambda L / d');
  check(!init.sciHtml.includes('<mi>α</mi>') && !init.sciHtml.includes('<mi>δ</mi>') && !/phase parameter/i.test(init.sciText), 'ds (F15H-2): omits phase parameters from Explain the science');
  check(!init.sciHtml.includes('<msub><mi>I</mi><mn>0</mn></msub>') && !init.sciHtml.includes('<mo>cos</mo>'), 'ds (F15H-2): omits intensity equation from Explain the science');
  check(/path difference/i.test(init.sciText) && /constructive interference/i.test(init.sciText) && /destructive interference/i.test(init.sciText) && /alternating bright and dark fringes/i.test(init.sciText), 'ds (F15H-2): explains path difference and alternating bright and dark fringes');
  check(/slit separation/i.test(init.sciText) && /slit width/i.test(init.sciText) && /more diffraction/i.test(init.sciText) && /wider/i.test(init.sciText) && /textbooks/i.test(init.sciText), 'ds (F15H-2): distinguishes slit separation d vs slit width a, explains narrower slits causing more diffraction and a wider pattern, and notes textbook D');

  await snap(page, 'double-slit-1440');

  // 3. Envelope toggle check
  await page.locator('#showEnvelope').uncheck();
  check((await page.locator('[data-diffraction-envelope="true"]').count()) === 0, 'ds: unchecking #showEnvelope hides envelope curve');
  await page.locator('#showEnvelope').check();
  check((await page.locator('[data-diffraction-envelope="true"]').count()) >= 1, 'ds: rechecking #showEnvelope restores envelope curve');

  // 4. Independent effects of slit separation d and slit width a
  const spacing1 = await page.evaluate(() => document.getElementById('result').textContent);
  await setRange(page, 'd', 0.6);
  const spacing2 = await page.evaluate(() => document.getElementById('result').textContent);
  check(/1\.38 mm/.test(spacing2) && spacing1 !== spacing2, `ds: doubling d from 0.3 to 0.6 mm halves fringe spacing (${spacing2})`);

  await setRange(page, 'd', 0.3);
  const envBefore = await page.locator('[data-diffraction-envelope="true"]').first().getAttribute('d');
  const resBeforeA = await page.evaluate(() => document.getElementById('result').textContent);
  await setRange(page, 'a', 0.08);
  const envAfter = await page.locator('[data-diffraction-envelope="true"]').first().getAttribute('d');
  const resAfterA = await page.evaluate(() => document.getElementById('result').textContent);
  check(resBeforeA === resAfterA, `ds: changing slit width a leaves fringe spacing unchanged (${resAfterA})`);
  check(envBefore !== envAfter, 'ds: changing slit width a narrows the single-slit diffraction envelope');
  await snap(page, 'double-slit-1440-narrow-env');

  // Reset to default for tablet & mobile responsive overflow checks
  await setRange(page, 'a', 0.04);
  for (const [w, h, tag] of [[768, 1024, '768'], [390, 844, '390']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(80);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(overflow <= 2, `ds: no horizontal overflow at ${w}px (overflow=${overflow})`);
    await snap(page, `double-slit-${tag}`);
  }

  await ctx.close();
  console.log(`PASS stage15h-browser (${BROWSER_NAME}): ${assertions} assertions passed.`);
} finally {
  await browser.close();
}
