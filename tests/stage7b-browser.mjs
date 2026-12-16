import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium, firefox, webkit } from 'playwright';

const engine = process.env.PW_BROWSER || 'chromium';
const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined
});
const directory = 'stage7b-screenshots';
const inventory = [];
const viewports = [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 390, height: 844 }];

async function audit(page, name, width) {
  // Capture the rendered state before assertions so failed visual audits still
  // leave inspectable evidence in the workflow artifact.
  const file = `${engine}-${width}-${name}.png`;
  const bytes = await page.locator('.tool').screenshot({ path: `${directory}/${file}`, animations: 'disabled' });
  inventory.push({ file, sha256: createHash('sha256').update(bytes).digest('hex') });

  const clipping = await page.locator('.s7-visual svg:visible').evaluateAll(svgs =>
    svgs.flatMap(svg => {
      const frame = svg.viewBox.baseVal;
      const toRoot = svg.getScreenCTM().inverse();
      const bounds = element => {
        const b = element.getBBox();
        const matrix = toRoot.multiply(element.getScreenCTM());
        const corners = [[b.x, b.y], [b.x + b.width, b.y],
          [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
          const point = svg.createSVGPoint();
          point.x = x; point.y = y;
          return point.matrixTransform(matrix);
        });
        const xs = corners.map(point => point.x), ys = corners.map(point => point.y);
        return { x: Math.min(...xs), y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
      };
      return [...svg.querySelectorAll('text')].filter(t => {
        const b = bounds(t);
        return b.x < frame.x - 1 || b.y < frame.y - 1 ||
          b.x + b.width > frame.x + frame.width + 1 || b.y + b.height > frame.y + frame.height + 1;
      }).map(t => t.textContent);
    })
  );
  assert.deepEqual(clipping, [], name + ' SVG labels within the viewport');
  const overlapping = await page.locator('#pendulum-view:visible, #tank:visible').evaluateAll(svgs =>
    svgs.flatMap(svg => {
      const toRoot = svg.getScreenCTM().inverse();
      const bounds = element => {
        const b = element.getBBox();
        const matrix = toRoot.multiply(element.getScreenCTM());
        const corners = [[b.x, b.y], [b.x + b.width, b.y],
          [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
          const point = svg.createSVGPoint();
          point.x = x; point.y = y;
          return point.matrixTransform(matrix);
        });
        const xs = corners.map(point => point.x), ys = corners.map(point => point.y);
        return { x: Math.min(...xs), y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
      };
      const labels = [...svg.querySelectorAll('text')];
      return labels.flatMap((left, index) => labels.slice(index + 1).flatMap(right => {
        const a = bounds(left), b = bounds(right);
        const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        return width > 1 && height > 1 ? [left.textContent + ' / ' + right.textContent] : [];
      }));
    })
  );
  assert.deepEqual(overlapping, [], name + ' apparatus labels remain distinct');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ' page fits');
}

async function numeric(page, id, value) {
  const exact = page.locator(`#${id} + .osc-exact-row input`);
  await exact.fill(String(value));
  await exact.press('Tab');
  assert.equal(Number(await page.locator('#' + id).inputValue()), value);
}

async function open(page, path) {
  const response = await page.goto(new URL(path + '.html', base).href);
  assert.equal(response.status(), 200);
  await page.locator('.osc-nav').waitFor();
}

try {
  await mkdir(directory, { recursive: true });
  for (const viewport of viewports) {
    const touch = viewport.width === 390;
    const context = await browser.newContext({ viewport, hasTouch: touch, reducedMotion: 'reduce' });
    await context.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await open(page, 'uncertainties');
    await audit(page, 'pendulum-initial', viewport.width);

    // Stopwatch instrument comparison: analogue vs fine digital vs coarse digital
    await page.selectOption('#stopwatch-model', 'analogue');
    assert.equal(await page.locator('#analogue-wrap').isVisible(), true);
    await audit(page, 'pendulum-analogue', viewport.width);
    await page.selectOption('#stopwatch-model', 'digital-coarse');
    assert.equal(await page.locator('#analogue-wrap').isVisible(), false);
    assert.match(await page.locator('#instrument-spec').innerText(), /0\.5 s/);
    await page.selectOption('#stopwatch-model', 'digital-fine');

    // Basics tab: length/graph hidden, single Start/Stop button logs straight onto the spread number line
    assert.equal(await page.locator('#tab-basics').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#advanced-length-controls').isVisible(), false);
    assert.equal(await page.locator('#advanced-graph').isVisible(), false);
    assert.equal(await page.locator('#sw-toggle').innerText(), 'Start');
    assert.equal(await page.locator('#sw-undo').isDisabled(), true);
    await page.locator('#sw-toggle').click();
    assert.equal(await page.locator('#stopwatch-state').innerText(), 'Running');
    assert.equal(await page.locator('#sw-toggle').innerText(), 'Stop');
    await page.waitForTimeout(260);
    await page.locator('#sw-toggle').click();
    assert.equal(await page.locator('#stopwatch-state').innerText(), 'Recorded');
    assert.equal(await page.locator('#sw-toggle').innerText(), 'Start');
    assert.equal(await page.locator('#trials-body tr').count(), 1);
    assert.equal(await page.locator('#sw-undo').isDisabled(), false);
    assert.match(await page.locator('#trial-summary').innerText(), /Need ≥ 2 trials/);

    // Switch to 10-oscillation mode, load demo trials, and verify live number line spread
    await page.locator('#mode-10').click();
    assert.equal(await page.locator('#mode-10').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#mode-1').getAttribute('aria-pressed'), 'false');
    await page.locator('#load-demo-trials').click();
    assert.equal(await page.locator('#trials-body tr').count(), 5);
    assert.match(await page.locator('#trials-body').innerText(), /10 osc/);
    assert.match(await page.locator('#trials-body').innerText(), /Demo/);
    assert.match(await page.locator('#spread-line').innerHTML(), /spread ±/);

    // Verify simplified Explain the science is active in Basics
    assert.equal(await page.locator('#science-basics').count(), 1);
    assert.equal(await page.locator('#science-advanced').count(), 0);

    // Switch to Advanced tab: verify length controls, Start->Stop stopwatch on Advanced, science text, g propagation
    await page.locator('#tab-advanced').click();
    assert.equal(await page.locator('#advanced-length-controls').isVisible(), true);
    assert.equal(await page.locator('#advanced-graph').isVisible(), true);
    assert.equal(await page.locator('#science-basics').count(), 0);
    assert.equal(await page.locator('#science-advanced').count(), 1);
    await page.locator('#sw-toggle').click();
    assert.equal(await page.locator('#stopwatch-state').innerText(), 'Running');
    assert.equal(await page.locator('#sw-toggle').innerText(), 'Stop');
    await page.waitForTimeout(220);
    await page.locator('#sw-toggle').click();
    assert.equal(await page.locator('#stopwatch-state').innerText(), 'Recorded');
    assert.equal(await page.locator('#sw-toggle').innerText(), 'Start');
    await page.locator('#sw-undo').click();
    assert.match(await page.locator('#gravity-substitution').innerText(), /g = 4π²/);
    assert.match(await page.locator('#worst-case-results').innerText(), /Maximum uncertainty in g/);
    assert.match(await page.locator('#rss-results').innerText(), /Typical uncertainty in g/);
    await audit(page, 'pendulum-trials-propagation', viewport.width);

    // Delete individual trial and verify recalculation
    await page.locator('#trials-body button[data-delete-trial]').first().click();
    assert.equal(await page.locator('#trials-body tr').count(), 4);

    // Fixed-scale T^2 vs L graph with zoom & pan controls, equation, gradient units and incompatible error-bar state
    await page.locator('#graph-load-demo').click();
    const graphTableCheck = await page.evaluate(() => {
      const inputs = [...document.querySelectorAll('#graph-points-body input[type="number"]')];
      const minWidth = inputs.reduce((m, el) => Math.min(m, el.getBoundingClientRect().width), Infinity);
      const scroller = document.querySelector('#advanced-graph .s7-scroll');
      const overflowX = scroller ? getComputedStyle(scroller).overflowX : '';
      return {
        inputCount: inputs.length,
        minWidth,
        overflowX,
        scrollerFits: scroller ? scroller.scrollWidth >= scroller.clientWidth && scroller.clientWidth > 0 : false,
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1
      };
    });
    assert.ok(graphTableCheck.inputCount >= 4, 'Graph table numeric inputs rendered');
    assert.ok(graphTableCheck.minWidth >= 68, `Graph table input width (${graphTableCheck.minWidth}px) should be >= 68px`);
    assert.ok(['auto', 'scroll'].includes(graphTableCheck.overflowX) && graphTableCheck.scrollerFits, 'Graph table scroll container accommodates its contents');
    assert.equal(graphTableCheck.pageOverflow, false, 'Document has no horizontal overflow at ' + viewport.width + 'px');
    assert.match(await page.locator('#graph-results').innerText(), /Best-fit gradient m/);
    assert.match(await page.locator('#graph-results').innerText(), /s²\/m/);
    assert.match(await page.locator('#graph-results').innerText(), /Fitted line equation/);
    assert.match(await page.locator('#graph-results').innerText(), /Theoretical gradient/);
    assert.match(await page.locator('#graph-results').innerText(), /Steepest \/ shallowest gradients/);
    await page.locator('#graph-zoom-in').click();
    assert.equal(await page.locator('#graph-zoom-level').innerText(), '2×');
    const beforePan = await page.locator('#pendulum-graph').innerHTML();
    await page.locator('#graph-pan-right').click();
    const afterPan = await page.locator('#pendulum-graph').innerHTML();
    assert.notEqual(afterPan, beforePan, 'Panning zoomed graph should shift axis window');
    await page.locator('#graph-zoom-reset').click();
    assert.equal(await page.locator('#graph-zoom-level').innerText(), '1×');
    await audit(page, 'pendulum-feasible-graph', viewport.width);

    const pointInput = page.locator('#graph-points-body input[data-key="period"]').nth(1);
    await pointInput.fill('3.500');
    await pointInput.press('Tab');
    assert.match(await page.locator('#graph-results').innerText(), /No single straight line/);
    await audit(page, 'pendulum-infeasible-graph', viewport.width);

    await page.locator('#clear-trials').click();
    assert.match(await page.locator('#trials-body').innerText(), /No trials yet/);

    await open(page, 'density-upthrust');
    await audit(page, 'floating', viewport.width);
    await numeric(page, 'object-density', 1200);
    assert.match(await page.locator('#buoyancy-results').innerText(), /1.962 N/);
    const bottomGeometry = await page.locator('#tank').evaluate(svg => {
      const block = svg.querySelector('#tank-block').getBBox();
      const submerged = svg.querySelector('#tank-submerged').getBBox();
      return { blockBottom: block.y + block.height, submergedBottom: submerged.y + submerged.height,
        fullyShaded: submerged.y === block.y && submerged.height === block.height };
    });
    // The block rests above the tank floor with its full height below the surface.
    const expectedBottom = 112 + 0.1 * 198 + 35;
    assert.ok(Math.abs(bottomGeometry.blockBottom - expectedBottom) < 0.0001);
    assert.equal(bottomGeometry.submergedBottom, bottomGeometry.blockBottom);
    assert.equal(bottomGeometry.fullyShaded, true);
    await audit(page, 'bottom-support', viewport.width);
    const tank = page.locator('#tank');
    await tank.scrollIntoViewIfNeeded();
    const target = await tank.evaluate(svg => {
      const point = svg.createSVGPoint();
      point.x = 154;
      point.y = 121.9;
      const transform = svg.getScreenCTM();
      const { x, y } = point.matrixTransform(transform);
      // Pointer events can round to a CSS pixel. Convert that error to model metres.
      return { x, y, depthTolerance: 1 / (transform.d * 198) + 0.0001 };
    });
    if (touch) await page.touchscreen.tap(target.x, target.y);
    else {
      await page.mouse.move(target.x, target.y - 5);
      await page.mouse.down();
      await page.mouse.move(target.x, target.y, { steps: 3 });
      await page.mouse.up();
    }
    assert.equal(await page.locator('#buoyancy-mode').inputValue(), 'held');
    const pointerDepth = Number(await page.locator('#depth').inputValue());
    assert.ok(Math.abs(pointerDepth - 0.05) <= target.depthTolerance,
      `Pointer depth ${pointerDepth} m at ${viewport.width}px differs from 0.05 m by more than one CSS pixel`);
    assert.equal(await page.locator('#depth + .osc-exact-row input').getAttribute('max'), '0.1');
    await numeric(page, 'depth', 0.05);
    assert.match(await page.locator('#buoyancy-results').innerText(), /4.905 N up/);
    await audit(page, 'held', viewport.width);
    const immersionLabel = await page.locator('#tank').textContent();
    assert.match(immersionLabel, /Immersion depth d = 0.050 m/);
    const beforeDensityChange = await page.locator('#buoyancy-results').innerText();
    assert.match(beforeDensityChange, /4.905 N up/);
    const beforeWeight = beforeDensityChange.match(/Weight \(constant for this block\)\s+([0-9.]+ N down)/)?.[1];
    const forceArrowLength = async force => page.locator(`#tank [data-force="${force}"] line`).first()
      .evaluate(element => Math.abs(Number(element.getAttribute('y2')) - Number(element.getAttribute('y1'))));
    const weightArrowBefore = await forceArrowLength('weight');
    const upthrustArrowBefore = await forceArrowLength('upthrust');
    await numeric(page, 'fluid-density', 1200);
    const afterDensityChange = await page.locator('#buoyancy-results').innerText();
    assert.match(afterDensityChange, /5.886 N up/);
    assert.equal(afterDensityChange.match(/Weight \(constant for this block\)\s+([0-9.]+ N down)/)?.[1], beforeWeight);
    assert.equal(await forceArrowLength('weight'), weightArrowBefore, 'weight arrow remains unchanged when fluid density changes');
    const upthrustArrowAfter = await forceArrowLength('upthrust');
    assert.ok(Math.abs(upthrustArrowAfter / upthrustArrowBefore - 1.2) < 1e-6,
      'upthrust arrow scales with the 20% increase in fluid density');
    await audit(page, 'higher-fluid-density', viewport.width);

    await open(page, 'motors-generators');
    assert.equal(await page.evaluate(() => document.body.innerText.includes('\u2014')), false, 'motors-generators has zero visible em dashes');
    await numeric(page, 'angle', 90);
    assert.match(await page.locator('#machine-results').innerText(), /0.2000 N·m/);
    assert.match(await page.locator('#waveforms').textContent(), /Coil current in side A/);
    assert.match(await page.locator('#waveforms').textContent(), /Magnetic torque/);
    assert.equal(await page.locator('#omega').isDisabled(), true, 'motor mode disables imposed angular speed slider');
    await audit(page, 'motor', viewport.width);
    await page.locator('#polarity').selectOption('-1');
    assert.match(await page.locator('#machine-results').innerText(), /-0.2000 N·m/);
    await page.locator('#polarity').selectOption('1');
    await numeric(page, 'angle', 0);
    await page.locator('#play').click();
    assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false', 'motor does not self-start from 0 deg dead point');
    await page.locator('#nudge').click();
    assert.equal(await page.locator('#angle').inputValue(), '15');
    await page.locator('#tab-ac').click();
    assert.equal(await page.locator('#nudge').isVisible(), false, 'Nudge button is hidden in AC generator mode');
    await numeric(page, 'angle', 270);
    assert.match(await page.locator('#machine-results').innerText(), /-1.0000 V/);
    assert.match(await page.locator('#waveforms').textContent(), /Flux linkage/);
    assert.equal(await page.locator('#rings circle[fill=none]').count(), 2);
    await page.locator('#load-resistance').selectOption('10');
    assert.match(await page.locator('#machine-results').innerText(), /-0.100 A/);
    await page.locator('#load-resistance').selectOption('0');
    await audit(page, 'ac-generator', viewport.width);
    await page.locator('#tab-dc').click();
    assert.match(await page.locator('#rings').textContent(), /P touches coil end B/);
    await audit(page, 'dc-generator', viewport.width);
    await numeric(page, 'angle', 180);
    assert.match(await page.locator('#rings').textContent(), /Both brushes open/);
    await audit(page, 'commutation-gap', viewport.width);
    await page.locator('#play').click();
    await page.waitForFunction(() => document.querySelector('#angle').value !== '180');
    await page.locator('#play').click();
    const paused = await page.locator('#angle').inputValue();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.locator('#angle').inputValue(), paused);
    await page.getByRole('button', { name: 'Restore default settings' }).click();
    await page.waitForURL(/_reset=/);
    assert.equal(await page.locator('#angle').inputValue(), '45');
    assert.deepEqual(errors, []);
    await context.close();
  }
  await writeFile(`${directory}/inventory-${engine}.json`, JSON.stringify(inventory, null, 2));
  console.log(`Stage 7B: ${inventory.length} screenshots and interactions passed in ${engine}.`);
} finally {
  await browser.close();
}
