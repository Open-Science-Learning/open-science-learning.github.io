import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const engine = process.env.PW_BROWSER || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch();
const viewports = [
  { width: 1440, height: 1000 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 }
];

const laboratories = [
  'ac-rlc', 'acoustic-impedance', 'bridge-rectifier', 'capacitor-rc', 'circuit-builder',
  'collisions', 'damping', 'diffraction-grating', 'doppler', 'double-slit',
  'driven-resonance', 'electric-field', 'energy', 'forces', 'induction',
  'interference', 'internal-resistance', 'lenses', 'magnetic-force', 'moments',
  'momentum-2d', 'motion-graphs', 'ohms-law', 'pendulum', 'polarization',
  'potential-divider', 'potentiometer', 'projectile-motion', 'refraction', 'resistivity',
  'standing-waves', 'wave-explorer',
];
const screenshots = process.env.OSC_EXPLANATION_SCREENSHOTS;

async function checkExplanation(lab, viewport) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://static.cloudflareinsights.com/**', route => route.abort());
  await page.goto(new URL(lab + '.html', base).href);

  const panel = page.locator('.science-explanation');
  const summary = panel.getByText('Explain the science', { exact: true });
  const body = panel.locator('.science-explanation-body');
  assert.equal(await body.isVisible(), false);
  await summary.focus();
  await page.keyboard.press('Enter');
  assert.equal(await body.isVisible(), true);

  const equations = body.locator('math[display="block"]');
  assert.ok(await equations.count(), lab + ' must have a display equation');
  const layout = await body.evaluate(section => {
    const bounds = section.getBoundingClientRect();
    return {
      noOverflow: section.scrollWidth <= section.clientWidth,
      rendered: [...section.querySelectorAll('math[display="block"]')].every(math => {
        const equation = math.getBoundingClientRect();
        return math.namespaceURI === 'http://www.w3.org/1998/Math/MathML' &&
          equation.height >= 18 && equation.left >= bounds.left && equation.right <= bounds.right;
      })
    };
  });
  assert.deepEqual(layout, { noOverflow: true, rendered: true }, lab + ' at ' + viewport.width);
  if (screenshots) {
    await panel.screenshot({ path: `${screenshots}/${engine}-${viewport.width}-${lab}.png` });
  }

  await page.keyboard.press('Space');
  assert.equal(await body.isVisible(), false);
  if (lab === 'electric-field') assert.ok(await page.locator('#fieldGraphs line').count());
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  for (const lab of laboratories) {
    for (const viewport of viewports) await checkExplanation(lab, viewport);
  }
  console.log(`${laboratories.length} science explanations passed in ${engine} at three viewport sizes.`);
} finally {
  await browser.close();
}
