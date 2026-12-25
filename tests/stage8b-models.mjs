import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync('models/modern-physics.js', 'utf8'), sandbox, { filename: 'models/modern-physics.js' });
vm.runInNewContext(fs.readFileSync('models/astrophysics.js', 'utf8'), sandbox, { filename: 'models/astrophysics.js' });
const m = { ...sandbox.window.OSCModernPhysics, ...sandbox.window.OSCAstrophysics };

function near(a, b, eps = 1e-6, msg = '') {
  assert.ok(Math.abs(a - b) <= eps, `${msg}: expected ${b}, got ${a}`);
}

// 1. X-ray Duane-Hunt cutoff lambda_min = hc / (eV)
near(m.xrayCutoffPm(100), 12.39841984332, 1e-6, '100 kV cutoff');
near(m.xrayCutoffPm(50), 2 * m.xrayCutoffPm(100), 1e-9, 'halving kV doubles cutoff wavelength');
assert.equal(m.xraySpectrumIntensity(m.xrayCutoffPm(80), 80, 'W'), 0, 'zero intensity at cutoff');
assert.equal(m.xraySpectrumIntensity(m.xrayCutoffPm(80) * 0.5, 80, 'W'), 0, 'zero intensity below cutoff');
assert.ok(m.xraySpectrumIntensity(m.xrayCutoffPm(80) * 2, 80, 'W') > 0, 'positive Bremsstrahlung above cutoff');

// 2. X-ray characteristic lines depend on accelerating voltage > K-edge
const wBelow = m.xrayCharacteristicLines('W', 60);
const wAbove = m.xrayCharacteristicLines('W', 80);
assert.equal(wBelow.excited, false, 'W not excited at 60 kV (< 69.525 keV)');
assert.equal(wAbove.excited, true, 'W excited at 80 kV (> 69.525 keV)');
near(wAbove.kAlpha.wavelengthPm, 1239.841984332 / 59.318, 1e-5, 'W K-alpha wavelength');
near(wAbove.kBeta.wavelengthPm, 1239.841984332 / 67.244, 1e-5, 'W K-beta wavelength');

const moAbove = m.xrayCharacteristicLines('Mo', 30);
assert.equal(moAbove.excited, true, 'Mo excited at 30 kV (> 20.0 keV)');
near(moAbove.kAlpha.wavelengthPm, 1239.841984332 / 17.479, 1e-5, 'Mo K-alpha wavelength');

const cuBelow = m.xrayCharacteristicLines('Cu', 8);
const cuAbove = m.xrayCharacteristicLines('Cu', 15);
assert.equal(cuBelow.excited, false, 'Cu not excited at 8 kV (< 8.979 keV)');
assert.equal(cuAbove.excited, true, 'Cu excited at 15 kV (> 8.979 keV)');

// Characteristic peak adds visible intensity above continuum when excited
const wAtKa = m.xraySpectrumIntensity(wAbove.kAlpha.wavelengthPm, 80, 'W');
const wOffKa = m.xraySpectrumIntensity(wAbove.kAlpha.wavelengthPm + 10, 80, 'W');
assert.ok(wAtKa > wOffKa, 'W K-alpha peak rises above neighbouring continuum');

// 3. Half-value layer HVL = ln(2) / mu
near(m.xrayHalfValueLayer(1), Math.LN2, 1e-12, 'HVL at mu=1');
near(m.xrayHalfValueLayer(2), Math.LN2 / 2, 1e-12, 'HVL halves when mu doubles');
assert.throws(() => m.xrayHalfValueLayer(0), { name: 'RangeError' });

// 4. Stellar Radius: Planckian RGB validation & limb darkening
const c3000 = m.planckianRgb(3000);
const c5800 = m.planckianRgb(5800);
const c10000 = m.planckianRgb(10000);
const c7800 = m.planckianRgb(7800);
const c15000 = m.planckianRgb(15000);
const c30000 = m.planckianRgb(30000);
assert.ok(c3000.r === 255 && c3000.r > c3000.g && c3000.g > c3000.b, '3000 K is warm orange-red');
assert.ok(c5800.r >= 250 && c5800.g >= 235 && c5800.b >= 215, '5800 K is near-white solar');
assert.ok(!(c5800.g > c5800.r && c5800.g > c5800.b), '5800 K is never green');
assert.ok(c7800.b === 255 && !(c7800.g > c7800.r && c7800.g > c7800.b), '7800 K is white-blue-white, never green');
assert.ok(c10000.b === 255 && c10000.b > c10000.r, '10000 K is blue-white');
assert.ok(c15000.b === 255 && c15000.r < c10000.r, '15000 K is bluer than 10000 K');
assert.ok(c30000.b === 255 && c30000.r < c15000.r, '30000 K is hotter blue than 15000 K');

// Limb darkening monotonically decreases from centre (r=0) to limb (r=1)
const stops = m.limbDarkeningStops(5778, 0.6);
near(stops[0].factor, 1.0, 1e-12, 'centre intensity = 1');
near(stops.at(-1).factor, 0.4, 1e-12, 'limb intensity = 1 - u = 0.4');
for (let i = 1; i < stops.length; i++) {
  assert.ok(stops[i].factor < stops[i - 1].factor, 'limb darkening strictly decreasing');
}

// 5. Photoelectric discrete photon quantum check (no wave squiggle path)
const peHtml = fs.readFileSync('photoelectric.html', 'utf8');
assert.doesNotMatch(peHtml, /q3 -5 6 0t6 0t6 0/);
assert.match(peHtml, /Photons \(E = hf\)/);

// 6. Uncertainties 10x finer stopwatch steps (no resolution floor applied)
const uncHtml = fs.readFileSync('uncertainties.html', 'utf8');
const uncJs = fs.readFileSync('uncertainties.js', 'utf8');
assert.match(uncHtml, /Analogue stopwatch \(0\.001 s\)/);
assert.match(uncHtml, /Digital stopwatch \(fine, 0\.001 s\)/);
assert.match(uncHtml, /Digital stopwatch \(coarse, 0\.05 s\)/);
assert.match(uncJs, /analogue:\s*\{[\s\S]*?leastCount:\s*0\.001/);
assert.match(uncJs, /leastCount:\s*0\.001/);
assert.match(uncJs, /leastCount:\s*0\.05/);

// 7. Remaining Stage 8B source integrity checks
const petJs = fs.readFileSync('pet-scanning.js', 'utf8');
assert.match(petJs, /const RING_R = 165;/);
assert.match(petJs, /const DET_R = 165;/);
assert.match(petJs, /function clampToBodyEllipse/);
assert.doesNotMatch(petJs, /hotspot2|scatterToggle|twoHotspot/i);

const lsHtml = fs.readFileSync('line-spectra.html', 'utf8');
const hlHtml = fs.readFileSync('hubble-law.html', 'utf8');
assert.match(lsHtml, /13\.598287/);
assert.match(hlHtml, /656\.47/);
near(1239.841984 / (13.598287 * (1 / 4 - 1 / 9)), 656.47, 0.01, 'H-alpha vacuum harmonisation');

assert.match(uncJs, /const bandLeft = Math\.max\(left, minX\);/);
assert.doesNotMatch(uncHtml, /vernier and micrometer/);

assert.match(peHtml, /id="cathodePol"/);
assert.match(peHtml, /id="collectorPol"/);
assert.match(peHtml, /function signature\(type\)\{return type==='iv'\?\[n\('f'\),n\('i'\),n\('w'\)\]/);

const srHtml = fs.readFileSync('stellar-radius.html', 'utf8');
assert.match(srHtml, /visBand/);
assert.match(srHtml, /Visible \(380–750 nm\)/);

const xrHtml = fs.readFileSync('xray.html', 'utf8');
assert.match(xrHtml, /slabDepth/);
assert.match(xrHtml, /beamDepth/);

// 8. Zero visible em dashes across all modified Stage 8B files (excluding og/twitter image:alt)
for (const file of ['models/modern-physics.js', 'models/astrophysics.js', 'xray.html', 'photoelectric.html', 'stellar-radius.html', 'uncertainties.html', 'uncertainties.js', 'pet-scanning.js', 'pet-scanning.html', 'line-spectra.html', 'hubble-law.html']) {
  const clean = fs.readFileSync(file, 'utf8').replace(/<meta[^>]*image:alt[^>]*>/g, '');
  assert.equal(clean.includes('\u2014'), false, `Visible em dash found in ${file}`);
}

console.log('Stage 8B scientific integrity model & source assertions passed.');
