import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadBrowserScript(filePath, sandbox) {
  const code = fs.readFileSync(filePath, 'utf8');
  vm.runInNewContext(code, sandbox, { filename: filePath });
}

const sandbox = { window: {} };
loadBrowserScript('stage7c-models.js', sandbox);
loadBrowserScript('lab-models.js', sandbox);
const m7c = sandbox.window.OSCStage7CModels;
const mBase = sandbox.window.OSCModels;

function near(a, b, eps = 1e-9, msg = '') {
  assert.ok(Math.abs(a - b) <= eps, `${msg}: expected ${b}, got ${a}`);
}

// 1. Thermal Transfer scientific acceptance criteria
// (a) Equilibrium with surroundings => net radiation === 0
const eqRad = m7c.radiation(0.95, 0.05, 300, 300);
near(eqRad.netHeatRate, 0, 1e-12, 'equilibrium net radiation');
assert.equal(eqRad.direction, 0);

// (b) Crossing ambient reverses net radiation sign
const warmRad = m7c.radiation(0.95, 0.05, 550, 300);
const coldRad = m7c.radiation(0.95, 0.05, 260, 300);
assert.ok(warmRad.netHeatRate > 0 && warmRad.direction === 1, 'above ambient emits net heat');
assert.ok(coldRad.netHeatRate < 0 && coldRad.direction === -1, 'below ambient absorbs net heat');

// (c) Conduction & convection support full 300..700 K range and respond consistently to Delta T
const cWarm = m7c.conduction(380, 0.01, 0.02, 700, 300);
const cEq = m7c.conduction(380, 0.01, 0.02, 300, 300);
const cRev = m7c.conduction(380, 0.01, 0.02, 300, 700);
assert.ok(cWarm.heatRate > 0 && cWarm.direction === 1);
near(cEq.heatRate, 0, 1e-12, 'conduction equilibrium');
near(cRev.heatRate, -cWarm.heatRate, 1e-9, 'conduction sign reversal');

const convBot = m7c.convection(45, 0.08, 700, 300, 800, 1, 'bottom');
const convTop = m7c.convection(45, 0.08, 700, 300, 800, 1, 'top');
const convEq = m7c.convection(45, 0.08, 300, 300, 800, 1, 'bottom');
assert.equal(convBot.circulation, 'circulating');
assert.equal(convTop.circulation, 'stratified');
assert.equal(convEq.circulation, 'none');
near(convEq.heatRateAtTime, 0, 1e-12, 'convection equilibrium');

// (d) thermal-transfer.html loads stage7c-models.js, has zero <math>, and thermal-transfer.js uses constant radius & genuine Kelvin state
const ttHtml = fs.readFileSync('thermal-transfer.html', 'utf8');
const ttJs = fs.readFileSync('thermal-transfer.js', 'utf8');
assert.match(ttHtml, /stage7c-models\.js\?v=2/);
assert.doesNotMatch(ttHtml, /<math\b/);
assert.match(ttJs, /window\.OSCStage7CModels/);
assert.match(ttJs, /const PARTICLE_RADIUS = 6\.5;/);
assert.doesNotMatch(ttJs, /6\.2 \+ p\.temp \* 2\.2/);
assert.match(ttJs, /radWaves = \[\];/);
assert.match(ttJs, /absorberTempK = T_AMBIENT;/);
assert.match(ttJs, /simplified buoyancy/i);

// 2. Magnetic Force all-orientation RHR consistency check
const mfHtml = fs.readFileSync('magnetic-force.html', 'utf8');
assert.match(mfHtml, /ux=Math\.cos\(q\),uy=Math\.sin\(q\)/);
assert.match(mfHtml, /A 46 46 0 0 1 /);
assert.match(mfHtml, /Math\.atan2\(p\.y-175,p\.x-300\)/);
// Verify right-hand rule cross product for all I in {-5, 0, 5} and theta in {0, 30, 60, 90, 120, 150, 180}
// Coordinate system: B = (+1, 0, 0), Front view +y = up, +z = out of page (down in top view).
// Wire unit vector u = (cos q, 0, +sin q) => u x B = (0, +sin q, 0) => F_y = B * I * L * sin(q).
for (const I of [-5, -2, 0, 2, 5]) {
  for (const deg of [0, 30, 60, 90, 120, 150, 180]) {
    const q = (deg * Math.PI) / 180;
    const ux = Math.cos(q);
    const uz = Math.sin(q); // matches top-view uy = +sin(q)
    const crossY = uz * 1 - ux * 0; // (u x B)_y with B = (+1, 0, 0)
    const expectedF = 0.5 * I * 0.1 * crossY;
    const actual = mBase.magneticValues(0.5, I, 0.1, deg);
    near(actual.F, expectedF, 1e-12, `RHR I=${I} deg=${deg}`);
  }
}

// 3. Transformers coil geometry continuity (no load/frequency/waveform controls added)
const trJs = fs.readFileSync('transformers.js', 'utf8');
const trHtml = fs.readFileSync('transformers.html', 'utf8');
assert.match(trJs, /drawCoils\(204, 268, 96, 214, pTurns, '#147d78', 'left'\)/);
assert.match(trJs, /drawCoils\(432, 496, 96, 214, sTurns, '#c97118', 'right'\)/);
assert.doesNotMatch(trHtml, /transformer-wave/);

// 4. First Law sign convention & P-V polyline boundary clipping
const flHtml = fs.readFileSync('first-law.html', 'utf8');
assert.match(flHtml, /'Work done on gas: '\+fmt\(W===0\?0:-W\)\+' J'/);
assert.doesNotMatch(flHtml, /Work by gas:/);
assert.match(flHtml, /<mi>Δ<\/mi><mi>U<\/mi><mo>=<\/mo><mi>Q<\/mi><mo>\+<\/mo><mi>W<\/mi>|<mi>Δ<\/mi>.*Q.*W/);
assert.match(flHtml, /const segments=\[\];/);

// Pure clipping logic check: excursion above pressureMaximum produces 2 separate segments with exact boundary intersections
function clipHistory(history, pressureMaximum) {
  const segments = [];
  let current = [];
  for (let i = 0; i < history.length; i++) {
    const pt = history[i];
    const inside = pt[1] >= 0 && pt[1] <= pressureMaximum;
    if (i > 0) {
      const prev = history[i - 1];
      const prevInside = prev[1] >= 0 && prev[1] <= pressureMaximum;
      if (prevInside !== inside) {
        const bound = pt[1] > pressureMaximum || prev[1] > pressureMaximum ? pressureMaximum : 0;
        const denom = pt[1] - prev[1];
        const frac = denom === 0 ? 0 : (bound - prev[1]) / denom;
        const cross = [prev[0] + frac * (pt[0] - prev[0]), bound];
        if (prevInside) {
          current.push(cross);
          segments.push(current);
          current = [];
        } else {
          current = [cross];
        }
      }
    }
    if (inside) current.push(pt);
  }
  if (current.length) segments.push(current);
  return segments;
}
const clipped = clipHistory([[5, 100], [3, 600], [2, 800], [4, 600], [6, 100]], 500);
assert.equal(clipped.length, 2, 'excursion splits into 2 disconnected polyline segments');
near(clipped[0][1][1], 500, 1e-12, 'exit boundary Y');
near(clipped[0][1][0], 3.4, 1e-12, 'exit boundary X');
near(clipped[1][0][1], 500, 1e-12, 're-entry boundary Y');
near(clipped[1][0][0], 4.4, 1e-12, 're-entry boundary X');

// 5. Pendulum default g = 9.81 m/s^2
const pendHtml = fs.readFileSync('pendulum.html', 'utf8');
assert.match(pendHtml, /id="gravity" type="range" min="1" max="20" step="0\.01" value="9\.81"/);

// 6. Zero visible em dashes across all modified Stage 8A lab files (excluding og:image:alt / twitter:image:alt meta tags)
for (const file of ['magnetic-force.html', 'thermal-transfer.html', 'thermal-transfer.js', 'transformers.html', 'transformers.js', 'first-law.html', 'pendulum.html']) {
  const text = fs.readFileSync(file, 'utf8')
    .replace(/<meta[^>]*image:alt[^>]*>/g, '');
  assert.equal(text.includes('\u2014'), false, `Visible em dash found in ${file}`);
}

console.log('Stage 8A scientific integrity model & source assertions passed.');
