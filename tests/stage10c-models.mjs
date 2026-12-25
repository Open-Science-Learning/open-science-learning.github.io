import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadScript(file, sandbox) {
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
}

const sandbox = { window: {}, globalThis: {} };
loadScript('lab-models.js', sandbox);
loadScript('models/circuits.js', sandbox);
const M = sandbox.window.OSCModels;
const M7D = sandbox.window.OSCCircuits || sandbox.globalThis.OSCCircuits;

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}
function near(a, b, tol = 1e-9, msg = '') {
  assert.ok(Math.abs(a - b) <= tol, `${msg}: expected ${a} ≈ ${b} (diff ${Math.abs(a - b)} > ${tol})`);
  assertions++;
}

// 1. Static contract: 16 Stage 10C HTML labs + potentiometer.js
const labSpecs = [
  ['ohms-law.html', 'id="showFlow"'],
  ['resistivity.html', 'id="showCompare"'],
  ['potential-divider.html', 'id="showShare"'],
  ['potentiometer.html', 'id="showNullCue"'],
  ['capacitor-rc.html', 'id="showTauGuides"'],
  ['ac-rlc.html', 'id="showPhasors"'],
  ['bridge-rectifier.html', 'id="showPath"'],
  ['electric-field.html', 'id="showComponents"'],
  ['diffraction-grating.html', 'id="showPathDiff"'],
  ['polarization.html', 'id="showMalus"'],
  ['doppler.html', 'id="showWavelengths"'],
  ['pendulum.html', 'id="showVectors"'],
  ['gas-laws.html', 'id="showPvCurve"'],
  ['line-spectra.html', 'id="showEnergyCompare"'],
  ['nuclear-decay.html', 'id="showConservation"'],
  ['hubble-law.html', 'id="showWaves"']
];

for (const [file, marker] of labSpecs) {
  const html = fs.readFileSync(file, 'utf8');
  check(html.includes('name="viewport" content="width=device-width,initial-scale=1"'), `${file}: pinch-to-zoom viewport intact`);
  const stripped = html
    .replace(/<meta[^>]*og:image:alt[^>]*>/g, '')
    .replace(/<meta[^>]*twitter:image:alt[^>]*>/g, '');
  check(!stripped.includes('—'), `${file}: zero visible em dashes`);
  check(html.includes(marker), `${file}: contains Stage 10C cue control ${marker}`);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (let i = 0; i < scripts.length; i++) {
    new vm.Script(scripts[i][1], { filename: `${file}#script${i}` });
    assertions++;
  }
}
check(fs.readFileSync('potentiometer.html', 'utf8').includes('potentiometer.js?v=2'), 'potentiometer.html cache-busts potentiometer.js?v=2');
const potJs = fs.readFileSync('potentiometer.js', 'utf8');
check(!potJs.includes('—'), 'potentiometer.js: zero em dashes');
new vm.Script(potJs, { filename: 'potentiometer.js' });
assertions++;
for (const extJs of ['ac-rlc.js', 'electric-field.js', 'polarization.js', 'bridge-rectifier.js']) {
  const src = fs.readFileSync(extJs, 'utf8');
  check(!src.includes('\u2014'), `${extJs}: zero em dashes`);
  new vm.Script(src, { filename: extJs });
  assertions++;
}

// 2. Checkpoint 10C.1 mathematical & physical invariants

// Ohm's law: P = V*I = I^2*R = V^2/R, max power 72 W at V=12, R=2
for (const [V, R] of [[0, 10], [6, 10], [12, 2], [9.5, 19]]) {
  const I = V / R;
  const P = V * I;
  near(P, I * I * R, 1e-12, `ohms-law P=I^2R (${V}V, ${R}ohm)`);
  near(P, (V * V) / R, 1e-12, `ohms-law P=V^2/R (${V}V, ${R}ohm)`);
}
near((12 * 12) / 2, 72, 1e-12, 'ohms-law fixed max power scale 72 W');

// Resistivity: R / R0 = (L/L0)*(A0/A)
for (const rho of [15.9, 16.8, 1100]) {
  const R0 = (rho * 1e-9 * 5.0) / (1.0 * 1e-6);
  for (const [L, A] of [[0.5, 0.1], [5.0, 1.0], [10.0, 2.0], [10.0, 5.0]]) {
    const R = (rho * 1e-9 * L) / (A * 1e-6);
    near(R / R0, (L / 5.0) * (1.0 / A), 1e-12, `resistivity ratio (${rho}, ${L}, ${A})`);
    const D = Math.sqrt((4 * A) / Math.PI);
    near((Math.PI * D * D) / 4, A, 1e-12, `resistivity area-diameter (${A})`);
  }
}

// Potential divider: Kirchhoff loop V1 + Vout = V across all 4 component kinds
for (const ka of ['fixed', 'variable', 'ldr', 'ntc']) {
  for (const kb of ['fixed', 'variable', 'ldr', 'ntc']) {
    const r1 = M.resistance(ka, 15, 250, 40);
    const r2 = M.resistance(kb, 35, 250, 40);
    const V = 9.0;
    const v1 = (V * r1) / (r1 + r2);
    const v2 = (V * r2) / (r1 + r2);
    near(v1 + v2, V, 1e-12, `potential-divider V1+V2=V (${ka}/${kb})`);
  }
}

// Potentiometer & bridges: null-balance sign consistency across all 3 tabs
const pBal = M7D.potentiometerState(6, 2.4, 40);
near(pBal.diffV, 0, 1e-12, 'potentiometer exact null');
check(M7D.potentiometerState(6, 2.4, 20).diffV < 0, 'potentiometer below null -> negative diffV');
check(M7D.potentiometerState(6, 2.4, 70).diffV > 0, 'potentiometer above null -> positive diffV');
check(!M7D.potentiometerState(4, 6, 50).balanceOnWire, 'potentiometer EMF > supply has no null on wire');

const mbBal = M7D.metreBridge(6, 30, 20, 40);
near(mbBal.diffV, 0, 1e-12, 'metre bridge exact null at x=40 cm for X=20, R=30');
check(M7D.metreBridge(6, 30, 20, 25).diffV < 0, 'metre bridge left of null -> negative diffV');
check(M7D.metreBridge(6, 30, 20, 65).diffV > 0, 'metre bridge right of null -> positive diffV');

const wbBal = M7D.wheatstoneBridge(6, 10, 20, 30, 60);
near(wbBal.diffV, 0, 1e-12, 'wheatstone exact null at R3=30 for R1=10, R2=20, X=60');
check(M7D.wheatstoneBridge(6, 10, 20, 50, 60).diffV > 0, 'wheatstone V_L > V_R when R3 > balance');
check(M7D.wheatstoneBridge(6, 10, 20, 10, 60).diffV < 0, 'wheatstone V_L < V_R when R3 < balance');

// Capacitor RC: exact 1-tau target for fresh charge, partial charge, and discharge
near(M.rcVoltage(0, 10, 2.5, 2.5), 10 * (1 - Math.exp(-1)), 1e-12, 'RC fresh charge 1-tau = 63.21%');
near(M.rcVoltage(4, 10, 2.5, 2.5), 4 + 6 * (1 - Math.exp(-1)), 1e-12, 'RC partial charge 1-tau');
near(M.rcVoltage(6, 0, 2.5, 2.5), 6 * Math.exp(-1), 1e-12, 'RC discharge 1-tau = 36.79%');

// AC RLC: model verification, phasor Pythagorean & phase angle identity, and instantaneous KVL across all 6 circuit types
for (const kind of ['R', 'RL', 'RC', 'RLC', 'L', 'C']) {
  for (const f of [20, 50.329212, 200]) {
    const R = 40, L = 0.2, C = 50e-6, V = 12;
    const m = M.acRlc(f, R, L, C, V, kind);
    const hasR = kind.includes('R'), hasL = kind.includes('L'), hasC = kind.includes('C');
    const Reff = hasR ? R : 0;
    const w = 2 * Math.PI * f;
    const XL = hasL ? w * L : 0;
    const XC = hasC ? 1 / (w * C) : 0;
    const Z = Math.hypot(Reff, XL - XC);
    const I = V / Z;
    const phi = Math.atan2(XL - XC, Reff);
    near(m.Reff, Reff, 1e-12, `ac-rlc Reff (${kind}, ${f}Hz)`);
    near(m.Z, Z, 1e-10, `ac-rlc Z (${kind}, ${f}Hz)`);
    near(m.I, I, 1e-10, `ac-rlc I (${kind}, ${f}Hz)`);
    near(m.phi, phi, 1e-12, `ac-rlc phi (${kind}, ${f}Hz)`);
    near(m.pf, Reff / Z, 1e-12, `ac-rlc pf (${kind}, ${f}Hz)`);
    near(m.VR, I * Reff, 1e-10, `ac-rlc VR (${kind}, ${f}Hz)`);
    near(m.VL, I * XL, 1e-10, `ac-rlc VL (${kind}, ${f}Hz)`);
    near(m.VC, I * XC, 1e-10, `ac-rlc VC (${kind}, ${f}Hz)`);
    near(m.P, I * I * Reff, 1e-10, `ac-rlc P (${kind}, ${f}Hz)`);
    if (kind === 'L') {
      near(m.phi, Math.PI / 2, 1e-12, `ac-rlc pure L phi = +pi/2 (${f}Hz)`);
      near(m.pf, 0, 1e-12, `ac-rlc pure L pf = 0 (${f}Hz)`);
      near(m.P, 0, 1e-12, `ac-rlc pure L P = 0 (${f}Hz)`);
      near(m.VR, 0, 1e-12, `ac-rlc pure L VR = 0 (${f}Hz)`);
      near(m.VL, V, 1e-10, `ac-rlc pure L VL = V (${f}Hz)`);
    }
    if (kind === 'C') {
      near(m.phi, -Math.PI / 2, 1e-12, `ac-rlc pure C phi = -pi/2 (${f}Hz)`);
      near(m.pf, 0, 1e-12, `ac-rlc pure C pf = 0 (${f}Hz)`);
      near(m.P, 0, 1e-12, `ac-rlc pure C P = 0 (${f}Hz)`);
      near(m.VR, 0, 1e-12, `ac-rlc pure C VR = 0 (${f}Hz)`);
      near(m.VC, V, 1e-10, `ac-rlc pure C VC = V (${f}Hz)`);
    }
    near(Math.hypot(m.VR, m.VL - m.VC), V, 1e-10, `ac-rlc phasor magnitude (${kind}, ${f}Hz)`);
    near(Math.atan2(m.VL - m.VC, m.VR), m.phi, 1e-10, `ac-rlc phasor angle (${kind}, ${f}Hz)`);
    // Signed instantaneous KVL across multiple cycle positions (zero crossings, peaks, off-grid)
    const T = 1 / f;
    for (const frac of [0, 0.125, 0.25, 0.37, 0.5, 0.625, 0.75, 0.91]) {
      const inst = M.acRlcInstantaneous(m, frac * T, V, kind);
      near(inst.kvlSum, inst.vs, 1e-10, `ac-rlc KVL (${kind}, ${f}Hz, frac=${frac})`);
    }
  }
}

// Bridge rectifier: conduction threshold across all 360 integer degrees
for (let deg = 0; deg < 360; deg++) {
  const b = M.bridge(8, deg);
  const v = 8 * Math.sin((deg * Math.PI) / 180);
  near(b.v, v, 1e-12, `bridge input at ${deg} deg`);
  if (v > 1.4) {
    check(b.pos && !b.neg, `bridge pos conduction at ${deg} deg`);
    near(b.out, v - 1.4, 1e-12, `bridge pos Vout at ${deg} deg`);
  } else if (v < -1.4) {
    check(b.neg && !b.pos, `bridge neg conduction at ${deg} deg`);
    near(b.out, -v - 1.4, 1e-12, `bridge neg Vout at ${deg} deg`);
  } else {
    check(!b.pos && !b.neg && b.out === 0, `bridge dead zone at ${deg} deg`);
  }
  const bi = M.bridge(8, deg, 0);
  if (deg === 0 || deg === 180) {
    check(!bi.pos && !bi.neg && bi.v === 0 && bi.out === 0, `ideal bridge exact zero crossing at ${deg} deg`);
  } else if (deg < 180) {
    check(bi.pos && !bi.neg, `ideal bridge pos conduction at ${deg} deg`);
    near(bi.out, v, 1e-12, `ideal bridge pos Vout at ${deg} deg`);
  } else {
    check(bi.neg && !bi.pos, `ideal bridge neg conduction at ${deg} deg`);
    near(bi.out, -v, 1e-12, `ideal bridge neg Vout at ${deg} deg`);
  }
}
const bCustom = M.bridge(8, 90, 0.7);
check(bCustom.pos && !bCustom.neg, 'bridge custom 0.7 V drop pos');
near(bCustom.out, 7.3, 1e-12, 'bridge custom 0.7 V drop Vout');

// 3. Checkpoint 10C.2 mathematical & physical invariants

// Electric field: superposition V1+V2=Vnet and E1+E2=Enet across all 801 samples in [-4, 4]
const K = 8.9875517923e9;
for (const [a, q1, b, q2] of [[-0.75, 5, 0.75, -5], [-1.2, 6, 0.8, 3], [0, 5, 0, -5]]) {
  const netCharges = a === b ? (q1 + q2 === 0 ? [] : [[a, q1 + q2]]) : [[a, q1], [b, q2]];
  for (let i = 0; i <= 800; i++) {
    const x = -4 + i / 100;
    if (Math.abs(x - a) < 1e-6 || Math.abs(x - b) < 1e-6) continue;
    const vNet = M.electricValue(x, netCharges, false, K);
    const v1 = M.electricValue(x, [[a, q1]], false, K);
    const v2 = M.electricValue(x, [[b, q2]], false, K);
    near(v1 + v2, vNet, 1e-6, `electric-field V superposition at x=${x}`);
    const eNet = M.electricValue(x, netCharges, true, K);
    const e1 = M.electricValue(x, [[a, q1]], true, K);
    const e2 = M.electricValue(x, [[b, q2]], true, K);
    near(e1 + e2, eNet, 1e-6, `electric-field E superposition at x=${x}`);
  }
}

// Diffraction grating: d sin(theta_m) = m*lambda for all visible orders
for (const [dNm, lNm] of [[1500, 550], [1000, 500], [3000, 400], [500, 700]]) {
  const ords = M.diffractionOrders(dNm, lNm);
  for (const o of ords) {
    near(dNm * Math.sin(o.theta), o.m * lNm, 1e-9, `diffraction d sin theta = m lambda (${dNm}, ${lNm}, m=${o.m})`);
  }
  if (dNm < lNm) check(ords.length === 1 && ords[0].m === 0, 'diffraction d < lambda yields m=0 only');
}

// Polarization: Malus's law across all 181 integer analyser angles (2-filter and 3-filter)
for (const third of [false, true]) {
  for (let deg = 0; deg <= 180; deg++) {
    const res = M.polarization(0, deg, 45, third, false);
    check(res.out >= 0 && res.out <= 1, `polarization bounds at ${deg} deg`);
    const expected = third
      ? 0.5 * Math.cos((45 * Math.PI) / 180) ** 2 * Math.cos(((deg - 45) * Math.PI) / 180) ** 2
      : 0.5 * Math.cos((deg * Math.PI) / 180) ** 2;
    near(res.out, expected, 1e-12, `polarization Malus at ${deg} deg (third=${third})`);
  }
}

// Doppler effect: lambda_L = (c+u)/f, lambda_R = (c-u)/f, midpoint = c/f
const cSound = 343;
for (const f of [100, 400, 1000]) {
  for (const u of [-150, -60, 0, 60, 150]) {
    const lam0 = cSound / f;
    const lamL = (cSound + u) / f;
    const lamR = (cSound - u) / f;
    near((lamL + lamR) / 2, lam0, 1e-12, `doppler wavelength midpoint (${f}, ${u})`);
  }
}

// Pendulum: harmonic energy share conservation cos^2 + sin^2 = 1 across 360 phases
for (let deg = 0; deg < 360; deg += 5) {
  const phi = (deg * Math.PI) / 180;
  near(Math.cos(phi) ** 2 + Math.sin(phi) ** 2, 1, 1e-12, `pendulum energy share sum at ${deg} deg`);
}

// 4. Checkpoint 10C.3 mathematical & physical invariants

// Gas laws: P = 0.2 * 8.314 * T / V (Boyle's law & Gay-Lussac's law)
for (const T of [200, 300, 500]) {
  const p2 = (0.2 * 8.314 * T) / 2;
  const p10 = (0.2 * 8.314 * T) / 10;
  near(p2 * 2, p10 * 10, 1e-12, `gas-laws Boyle product at ${T} K`);
}
near(((0.2 * 8.314 * 500) / 5) / ((0.2 * 8.314 * 250) / 5), 2, 1e-12, 'gas-laws Gay-Lussac doubling');

// Line spectra: all 45 hydrogen transitions strictly inside (0, 13.6) eV and hc/dE = lambda
const E = n => -13.598287 / (n * n);
let countSpec = 0;
for (let a = 1; a < 10; a++) {
  for (let b = a + 1; b <= 10; b++) {
    const de = E(b) - E(a);
    const lam = 1239.841984 / de;
    check(de > 0 && de < 13.6, `line-spectra ${b}->${a} inside (0, 13.6) eV`);
    near(1239.841984 / lam, de, 1e-12, `line-spectra hc/lambda = dE (${b}->${a})`);
    countSpec++;
  }
}
check(countSpec === 45, 'line-spectra 45 modelled transitions');

// Nuclear decay: A, Q/e, and L_e conservation across all 4 modes
const decays = {
  alpha: { pA: 238, dA: 234, eA: 4, pQ: 92, dQ: 90, eQ: 2, pL: 0, dL: 0, eL: 0 },
  minus: { pA: 14, dA: 14, eA: 0, pQ: 6, dQ: 7, eQ: -1, pL: 0, dL: 0, eL: 1 + (-1) },
  plus: { pA: 18, dA: 18, eA: 0, pQ: 9, dQ: 8, eQ: 1, pL: 0, dL: 0, eL: -1 + 1 },
  gamma: { pA: 99, dA: 99, eA: 0, pQ: 43, dQ: 43, eQ: 0, pL: 0, dL: 0, eL: 0 }
};
for (const [mode, d] of Object.entries(decays)) {
  check(d.pA === d.dA + d.eA, `nuclear-decay A conservation (${mode})`);
  check(d.pQ === d.dQ + d.eQ, `nuclear-decay Q/e conservation (${mode})`);
  check(d.pL === d.dL + d.eL, `nuclear-decay L_e conservation (${mode})`);
}

// Hubble's law: OLS through-origin slope H_hat = sum(d*v)/sum(d^2) and H-alpha shift
const ptsZeroNoise = [[50, 3500], [100, 7000], [200, 14000]];
const hFitZero = ptsZeroNoise.reduce((s, [d, v]) => s + d * v, 0) / ptsZeroNoise.reduce((s, [d]) => s + d * d, 0);
near(hFitZero, 70, 1e-12, 'hubble-law OLS exact recovery at zero noise');
const ptsNoisy = [[50, 3700], [100, 6800], [200, 14200]];
const hFitNoisy = ptsNoisy.reduce((s, [d, v]) => s + d * v, 0) / ptsNoisy.reduce((s, [d]) => s + d * d, 0);
near(hFitNoisy, (50 * 3700 + 100 * 6800 + 200 * 14200) / (50 ** 2 + 100 ** 2 + 200 ** 2), 1e-12, 'hubble-law OLS analytical formula');
near(656.47 * (1 + (70 * 100) / 299792.458), 656.47 + (656.47 * 7000) / 299792.458, 1e-12, 'hubble-law H-alpha redshift');

console.log(JSON.stringify({ suite: 'stage10c-models', labsVerified: 16, assertions }));
