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

// 1. Browser global loading parity (UMD -> window.OSCConstants)
const sandbox = { window: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync('lab-constants.js', 'utf8'), sandbox, { filename: 'lab-constants.js' });
ok(sandbox.OSCConstants && typeof sandbox.OSCConstants.get === 'function', 'Browser global OSCConstants exposed');
ok(Object.isFrozen(C) && Object.isFrozen(C.ENTRIES) && Object.isFrozen(C.VALUES), 'API, ENTRIES, and VALUES are frozen');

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
  ok(Object.is(sandbox.OSCConstants.VALUES[key], entry.value), `${key} browser global parity`);
}

assert.throws(() => C.get('NOT_A_CONSTANT'), RangeError, 'Unknown key throws RangeError in get()');
assert.throws(() => C.meta('NOT_A_CONSTANT'), RangeError, 'Unknown key throws RangeError in meta()');
checks += 2;

// 3. Derived constant exact identity
const derivedHc = (C.VALUES.H_PLANCK * C.VALUES.C_LIGHT / C.VALUES.E_CHARGE) * 1e9;
ok(Object.is(C.VALUES.HC_EV_NM, derivedHc), 'HC_EV_NM matches exact SI derived hc/e in eV*nm');
ok(Math.abs(C.VALUES.HC_EV_NM - 1239.8419843320026) < 1e-12, 'HC_EV_NM numeric accuracy');

// 4. Existing-value preservation checks against live repository files
const read = p => fs.readFileSync(p, 'utf8');
ok(read('stage8b-models.js').includes(String(C.VALUES.C_LIGHT)), 'C_LIGHT matches stage8b-models.js');
ok(read('pet-scanning.js').includes(String(C.VALUES.C_LIGHT)), 'C_LIGHT matches pet-scanning.js');
ok(read('stage8b-models.js').includes('6.62607015e-34'), 'H_PLANCK matches stage8b-models.js');
ok(read('stage8b-models.js').includes('1.602176634e-19'), 'E_CHARGE matches stage8b-models.js');
ok(read('stage7c-models.js').includes('5.670374419e-8'), 'SIGMA_SB matches stage7c-models.js');
ok(read('stellar-radius.html').includes('5.670374419e-8'), 'SIGMA_SB matches stellar-radius.html');
ok(read('stellar-radius.html').includes('6.957e8'), 'R_SUN matches stellar-radius.html');
ok(read('stellar-radius.html').includes('3.828e26'), 'L_SUN matches stellar-radius.html');
ok(read('lab-models.js').includes('8.9875517923e9'), 'K_COULOMB_2018 matches lab-models.js');
ok(read('electric-field.html').includes('8.9875517923e9'), 'K_COULOMB_2018 matches electric-field.html');
ok(read('line-spectra.html').includes('13.598287'), 'E_HYDROGEN_REDUCED_EV matches line-spectra.html');
ok(read('lab-models.js').includes('9.81') && read('stage7b-models.js').includes('9.81'), 'G_LAB matches lab-models.js & stage7b-models.js');
ok(read('lab-models.js').includes('8.314') && read('gas-laws.html').includes('8.314'), 'R_GAS_LAB matches lab-models.js & gas-laws.html');

// 5. Orphan retirement check: stage7f1-models.js must be absent
ok(!fs.existsSync('stage7f1-models.js'), 'Retired stage7f1-models.js must not exist in repository');

console.log(`stage12a-constants passed (${checks} assertions)`);
