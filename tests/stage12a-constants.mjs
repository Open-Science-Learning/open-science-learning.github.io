import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../lab-constants.js');

let checks = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}

function extractNumber(file, regex, label) {
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(regex);
  ok(m && m[1] !== undefined, `${label}: pattern found in ${file}`);
  const val = Number(m[1]);
  ok(Number.isFinite(val), `${label}: parsed finite number from ${file}`);
  return val;
}

// 1. Browser-global simulation (F12A-1: window and globalThis share the same global object)
const sandbox = {};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync('lab-constants.js', 'utf8'), sandbox, { filename: 'lab-constants.js' });
ok(
  sandbox.window.OSCConstants &&
    typeof sandbox.window.OSCConstants.get === 'function' &&
    typeof sandbox.window.OSCConstants.meta === 'function',
  'Browser global window.OSCConstants exposed with get() and meta()'
);
ok(
  sandbox.window.OSCConstants === sandbox.globalThis.OSCConstants,
  'window.OSCConstants and globalThis.OSCConstants reference the same frozen API'
);
ok(
  Object.isFrozen(C) && Object.isFrozen(C.ENTRIES) && Object.isFrozen(C.VALUES),
  'API, ENTRIES, and VALUES are frozen'
);

// 2. Complete provenance metadata and immutability for every entry
const EXPECTED_KEYS = [
  'C_LIGHT',
  'H_PLANCK',
  'E_CHARGE',
  'SIGMA_SB',
  'HC_EV_NM',
  'K_COULOMB_2018',
  'R_SUN',
  'L_SUN',
  'E_HYDROGEN_REDUCED_EV',
  'G_LAB',
  'R_GAS_LAB'
];
assert.deepEqual(Object.keys(C.ENTRIES), EXPECTED_KEYS, 'Expected 11 documented constants');
checks++;

for (const key of EXPECTED_KEYS) {
  const entry = C.meta(key);
  ok(Object.isFrozen(entry), `${key} entry is frozen`);
  ok(typeof entry.value === 'number' && Number.isFinite(entry.value), `${key} value is finite number`);
  ok(typeof entry.unit === 'string' && entry.unit.length > 0, `${key} has unit`);
  ok(typeof entry.source === 'string' && entry.source.length > 0, `${key} has authoritative source`);
  ok(typeof entry.version === 'string' && entry.version.length > 0, `${key} has version/adoption date`);
  ok(typeof entry.note === 'string' && entry.note.length > 0, `${key} has explanatory note`);
  ok(Object.is(C.get(key), entry.value) && Object.is(C.VALUES[key], entry.value), `${key} get()/VALUES parity`);
  ok(
    Object.is(sandbox.window.OSCConstants.VALUES[key], entry.value) &&
      Object.is(sandbox.window.OSCConstants.get(key), entry.value),
    `${key} window.OSCConstants parity`
  );
}

assert.throws(() => C.get('NOT_A_CONSTANT'), RangeError, 'Unknown key throws RangeError in get()');
assert.throws(() => C.meta('NOT_A_CONSTANT'), RangeError, 'Unknown key throws RangeError in meta()');
checks += 2;

// 3. Derived constant exact identity
const derivedHc = (C.VALUES.H_PLANCK * C.VALUES.C_LIGHT / C.VALUES.E_CHARGE) * 1e9;
ok(Object.is(C.VALUES.HC_EV_NM, derivedHc), 'HC_EV_NM matches exact SI derived hc/e in eV*nm');
ok(Math.abs(C.VALUES.HC_EV_NM - 1239.8419843320026) < 1e-12, 'HC_EV_NM numeric accuracy');

// 4. Exact numerical and unit-converted parity across EVERY listed consumer (F12A-2)
// C_LIGHT (m/s)
const petCmmPerPs = extractNumber('pet-scanning.js', /const C_MM_PER_PS = ([\d.eE+-]+);/, 'pet-scanning C_MM_PER_PS');
ok(Object.is(petCmmPerPs * 1e9, C.VALUES.C_LIGHT), 'pet-scanning.js C_MM_PER_PS (mm/ps -> m/s) matches C_LIGHT');
const s8bC = extractNumber('models/modern-physics.js', /c = ([\d.eE+-]+) m\/s/, 'modern-physics c provenance');
ok(Object.is(s8bC, C.VALUES.C_LIGHT), 'models/modern-physics.js c matches C_LIGHT');

// H_PLANCK (J*s) and E_CHARGE (C)
const s8bH = extractNumber('models/modern-physics.js', /h = ([\d.eE+-]+) J\*s/, 'modern-physics h provenance');
ok(Object.is(s8bH, C.VALUES.H_PLANCK), 'models/modern-physics.js h matches H_PLANCK');
const s8bE = extractNumber('models/modern-physics.js', /e = ([\d.eE+-]+) C/, 'modern-physics e provenance');
ok(Object.is(s8bE, C.VALUES.E_CHARGE), 'models/modern-physics.js e matches E_CHARGE');

// HC_EV_NM (1 keV*pm = 1 eV*nm)
const s8bHc = extractNumber('models/modern-physics.js', /const HC_KEV_PM = ([\d.eE+-]+);/, 'modern-physics HC_KEV_PM');
ok(Object.is(s8bHc, C.VALUES.HC_EV_NM), 'models/modern-physics.js HC_KEV_PM (keV*pm = eV*nm) matches HC_EV_NM');

// SIGMA_SB (W/(m^2*K^4))
const s7cSigma = extractNumber('models/thermal.js', /const STEFAN_BOLTZMANN = ([\d.eE+-]+);/, 'thermal STEFAN_BOLTZMANN');
ok(Object.is(s7cSigma, C.VALUES.SIGMA_SB), 'models/thermal.js STEFAN_BOLTZMANN matches SIGMA_SB');
const srSigma = extractNumber('stellar-radius.html', /4\*Math\.PI\*([\d.eE+-]+)\*T\*\*4/, 'stellar-radius sigma');
ok(Object.is(srSigma, C.VALUES.SIGMA_SB), 'stellar-radius.html sigma matches SIGMA_SB');

// K_COULOMB_2018 (N*m^2/C^2)
const efHtmlK = extractNumber('electric-field.html', /K=([\d.eE+-]+);/, 'electric-field.html K');
ok(Object.is(efHtmlK, C.VALUES.K_COULOMB_2018), 'electric-field.html K matches K_COULOMB_2018');
const ef3dK = extractNumber('electric-field-3d.js', /const K_DEFAULT=([\d.eE+-]+);/, 'electric-field-3d.js K_DEFAULT');
ok(Object.is(ef3dK, C.VALUES.K_COULOMB_2018), 'electric-field-3d.js K_DEFAULT matches K_COULOMB_2018');
const lmK = extractNumber('lab-models.js', /electricField3D\(pos,charges,K=([\d.eE+-]+)\)/, 'lab-models.js K');
ok(Object.is(lmK, C.VALUES.K_COULOMB_2018), 'lab-models.js K matches K_COULOMB_2018');

// R_SUN (m) and L_SUN (W)
const srRsun = extractNumber('stellar-radius.html', /rel=R\/([\d.eE+-]+)/, 'stellar-radius R_SUN');
ok(Object.is(srRsun, C.VALUES.R_SUN), 'stellar-radius.html R_SUN matches R_SUN');
const srLsun = extractNumber('stellar-radius.html', /L=n\('l'\)\*([\d.eE+-]+)/, 'stellar-radius L_SUN');
ok(Object.is(srLsun, C.VALUES.L_SUN), 'stellar-radius.html L_SUN matches L_SUN');

// E_HYDROGEN_REDUCED_EV (eV)
const lsEh = extractNumber('line-spectra.html', /E=n=>-([\d.eE+-]+)\/n\*\*2/, 'line-spectra E_H');
ok(Object.is(lsEh, C.VALUES.E_HYDROGEN_REDUCED_EV), 'line-spectra.html E_H matches E_HYDROGEN_REDUCED_EV');

// G_LAB (9.81 m/s^2) across ALL 9 listed consumers
const gConsumers = [
  ['density-upthrust.js', /fluid \* ([\d.]+) \* area \* height/, 'density-upthrust.js g'],
  ['energy.html', /const g=([\d.]+);/, 'energy.html g'],
  ['lab-models.js', /g=([\d.]+),T=2\*s/, 'lab-models.js g'],
  ['moments.html', /q\.w\/([\d.]+)/, 'moments.html g'],
  ['motion-graphs.html', /,g=([\d.]+),k=/, 'motion-graphs.html g'],
  ['pendulum.html', /id="gravity"[^>]*value="([\d.]+)"/, 'pendulum.html default g'],
  ['projectile-motion.html', /<mn>([\d.]+)<\/mn>/, 'projectile-motion.html g'],
  ['models/mechanics.js', /const weight = ([\d.]+) \* mass;/, 'models/mechanics.js g'],
  ['models/measurement.js', /function pendulumPeriod\(length, gravity = ([\d.]+)\)/, 'models/measurement.js g'],
  ['uncertainties.js', /const G_REF = ([\d.]+);/, 'uncertainties.js G_REF']
];
for (const [file, regex, label] of gConsumers) {
  const val = extractNumber(file, regex, label);
  ok(Object.is(val, C.VALUES.G_LAB), `${label} matches G_LAB`);
}

// R_GAS_LAB (8.314 J/(mol*K)) across ALL 4 listed consumers
const rConsumers = [
  ['first-law.html', /const NR=\.2\*([\d.]+),/, 'first-law.html R'],
  ['gas-laws.html', /P=\.2\*([\d.]+)\*T\/V/, 'gas-laws.html R'],
  ['lab-models.js', /Math\.sqrt\(3\*([\d.]+)\*T/, 'lab-models.js R'],
  ['rms-speed.html', /,R=([\d.]+),u=Math\.sqrt/, 'rms-speed.html R']
];
for (const [file, regex, label] of rConsumers) {
  const val = extractNumber(file, regex, label);
  ok(Object.is(val, C.VALUES.R_GAS_LAB), `${label} matches R_GAS_LAB`);
}

// 5. Orphan retirement check: stage7f1-models.js must be absent
ok(!fs.existsSync('stage7f1-models.js'), 'Retired stage7f1-models.js must not exist in repository');

console.log(`stage12a-constants passed (${checks} assertions)`);
