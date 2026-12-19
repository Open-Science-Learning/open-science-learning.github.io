import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadScript(file, ctx) {
  vm.runInContext(readFileSync(file, 'utf8'), ctx, { filename: file });
}

const ctx = vm.createContext({ window: {}, globalThis: {} });
ctx.window = ctx;
ctx.globalThis = ctx;
loadScript('lab-models.js', ctx);
loadScript('lab-3d.js', ctx);

const D = ctx.OSC3D;
const M = ctx.OSCModels;
assert.ok(D, 'OSC3D must be exported');
assert.ok(M && M.polarization, 'OSCModels.polarization must be exported');

let checks = 0;
function near(a, b, tol, msg) {
  assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol, `${msg}: got ${a}, expected ${b} (tol ${tol})`);
  checks++;
}

/* 1. Right-handed camera basis orthonormality across full yaw/pitch grid */
for (let yawDeg = -180; yawDeg <= 180; yawDeg += 15) {
  for (let pitchDeg = -70; pitchDeg <= 70; pitchDeg += 10) {
    const cam = D.createCamera({ yaw: yawDeg * D.DEG, pitch: pitchDeg * D.DEG });
    near(D.len(cam.right), 1, 1e-12, `|right| at (${yawDeg},${pitchDeg})`);
    near(D.len(cam.up), 1, 1e-12, `|up| at (${yawDeg},${pitchDeg})`);
    near(D.len(cam.w), 1, 1e-12, `|w| at (${yawDeg},${pitchDeg})`);
    near(D.dot(cam.right, cam.up), 0, 1e-12, `right.up at (${yawDeg},${pitchDeg})`);
    near(D.dot(cam.right, cam.w), 0, 1e-12, `right.w at (${yawDeg},${pitchDeg})`);
    near(D.dot(cam.up, cam.w), 0, 1e-12, `up.w at (${yawDeg},${pitchDeg})`);
    const rXu = D.cross(cam.right, cam.up);
    near(rXu[0], cam.w[0], 1e-12, `(r x u)_x at (${yawDeg},${pitchDeg})`);
    near(rXu[1], cam.w[1], 1e-12, `(r x u)_y at (${yawDeg},${pitchDeg})`);
    near(rXu[2], cam.w[2], 1e-12, `(r x u)_z at (${yawDeg},${pitchDeg})`);
  }
}

/* Pitch clamping */
near(D.createCamera({ pitch: 5 }).pitch, 1.25, 1e-12, 'pitch upper clamp');
near(D.createCamera({ pitch: -5 }).pitch, -1.25, 1e-12, 'pitch lower clamp');

/* 2. Projection finiteness and depth-order monotonicity under orbit rotation */
const endCamRight = D.createCamera({ yaw: 1.18, pitch: 0.14 });
const endCamLeft = D.createCamera({ yaw: -1.18, pitch: 0.14 });
const p1R = D.project([-1.8, 0, 0], endCamRight);
const p2R = D.project([0, 0, 0], endCamRight);
const p3R = D.project([1.8, 0, 0], endCamRight);
assert.ok(p3R.depth < p2R.depth && p2R.depth < p1R.depth, 'Analyser must be closer than Middle and Polariser 1 when viewing from +x');
checks++;

const p1L = D.project([-1.8, 0, 0], endCamLeft);
const p2L = D.project([0, 0, 0], endCamLeft);
const p3L = D.project([1.8, 0, 0], endCamLeft);
assert.ok(p1L.depth < p2L.depth && p2L.depth < p3L.depth, 'Polariser 1 must be closer than Middle and Analyser when viewing from -x');
checks++;

const sorted = D.sortPainter([{ id: 'near', depth: 8 }, { id: 'far', depth: 15 }, { id: 'mid', depth: 11 }]);
assert.deepEqual(sorted.map(x => x.id), ['far', 'mid', 'near'], 'sortPainter orders farthest first');
checks++;

/* 3. Maxwell transverse EM wave invariants across all 360 integer degrees */
const phases = [0, 0.37, Math.PI / 2, 2.41, Math.PI, 4.9];
for (let deg = 0; deg < 360; deg++) {
  const { kHat, eHat, bHat } = D.emFieldBasis(deg);
  near(D.len(kHat), 1, 1e-12, `|kHat| at ${deg}`);
  near(D.len(eHat), 1, 1e-12, `|eHat| at ${deg}`);
  near(D.len(bHat), 1, 1e-12, `|bHat| at ${deg}`);
  near(D.dot(eHat, bHat), 0, 1e-12, `eHat.bHat at ${deg}`);
  near(D.dot(eHat, kHat), 0, 1e-12, `eHat.kHat at ${deg}`);
  near(D.dot(bHat, kHat), 0, 1e-12, `bHat.kHat at ${deg}`);
  const eXb = D.cross(eHat, bHat);
  near(eXb[0], 1, 1e-12, `(eHat x bHat)_x at ${deg}`);
  near(eXb[1], 0, 1e-12, `(eHat x bHat)_y at ${deg}`);
  near(eXb[2], 0, 1e-12, `(eHat x bHat)_z at ${deg}`);

  for (const phi of phases) {
    const amp = 0.8;
    const v = D.emFieldVectors(deg, amp, phi);
    near(D.dot(v.E, v.B), 0, 1e-12, `E.B at ${deg}, phi=${phi}`);
    near(D.dot(v.E, v.kHat), 0, 1e-12, `E.k at ${deg}, phi=${phi}`);
    near(D.dot(v.B, v.kHat), 0, 1e-12, `B.k at ${deg}, phi=${phi}`);
    const poynting = D.cross(v.E, v.B);
    const expectedS = (amp * Math.sin(phi)) ** 2;
    near(poynting[0], expectedS, 1e-12, `Poynting S_x at ${deg}, phi=${phi}`);
    assert.ok(poynting[0] >= -1e-15, `Poynting S_x non-negative at ${deg}, phi=${phi}`);
    checks++;
  }
}

/* 4. Malus law amplitude sqrt(I/I0) consistency across 0..180 deg */
for (const third of [false, true]) {
  for (let b = 0; b <= 180; b++) {
    const q = M.polarization(0, b, 45, third, false);
    const amp = 0.80 * Math.sqrt(q.out);
    const expectedI = third
      ? 0.5 * (Math.cos(45 * D.DEG) ** 2) * (Math.cos((b - 45) * D.DEG) ** 2)
      : 0.5 * (Math.cos(b * D.DEG) ** 2);
    near(amp, 0.80 * Math.sqrt(expectedI), 1e-12, `3D wave amplitude at b=${b}, third=${third}`);
  }
}

/* 5. Static HTML/JS hygiene: pinch-to-zoom, zero visible em dashes, zero WebGL dependency */
const html = readFileSync('polarization.html', 'utf8');
const js3d = readFileSync('lab-3d.js', 'utf8');
const jsPol3d = readFileSync('polarization-3d.js', 'utf8');

assert.ok(
  html.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'polarization.html must preserve pinch-to-zoom viewport meta'
);
checks++;

const strippedHtml = html
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedHtml.includes('\u2014'), 'polarization.html must have zero visible em dashes');
assert.ok(!js3d.includes('\u2014'), 'lab-3d.js must have zero em dashes');
assert.ok(!jsPol3d.includes('\u2014'), 'polarization-3d.js must have zero em dashes');
checks += 3;

for (const id of ['view3d', 'view2d', 'camIso', 'camEnd', 'camTop', 'camReset', 'camHint', 'viz', 'malusGraph', 'showMalus']) {
  assert.ok(html.includes(`id="${id}"`), `polarization.html must contain id="${id}"`);
  checks++;
}

assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(js3d + jsPol3d), 'Stage 11.1 must not require WebGL');
checks++;


/* === Stage 11.2: Magnetic Force on a Current-Carrying Wire (3D) === */
loadScript('magnetic-force-3d.js', ctx);
const MF3D = ctx.OSCMagneticForce3D;
assert.ok(MF3D && MF3D.zeroForceReason, 'OSCMagneticForce3D must be exported');
assert.ok(M.magneticValues, 'OSCModels.magneticValues must be exported');

/* Independent first-principles Lorentz force cross-product helper with explicit 1e-12 zero-clamp */
function lorentzForce3D(B, I, L, angleDeg) {
  const q = angleDeg * D.DEG;
  const lHat = [Math.cos(q), 0, Math.sin(q)];
  const IL = D.scale(lHat, I * L);
  const Bvec = [B, 0, 0];
  let Fvec = D.cross(IL, Bvec);
  if (D.len(Fvec) < 1e-12) Fvec = [0, 0, 0];
  const Freaction = D.scale(Fvec, -1);
  const eDriftDir = I === 0 ? [0, 0, 0] : D.scale(lHat, -Math.sign(I));
  return { lHat, IL, Bvec, Fvec, Freaction, eDriftDir };
}

/* 6. Model parity & vector invariants across all 181 integer angles and 5 signed currents */
const currents = [-5, -2, 0, 2, 5];
for (const I of currents) {
  for (let deg = 0; deg <= 180; deg++) {
    const B = 0.5, L = 0.1;
    const mod = M.magneticValues(B, I, L, deg);
    const vec = lorentzForce3D(B, I, L, deg);
    near(vec.Fvec[0], 0, 1e-12, `F_x=0 at I=${I}, deg=${deg}`);
    near(vec.Fvec[1], mod.F, 1e-12, `F_y parity with magneticValues at I=${I}, deg=${deg}`);
    near(vec.Fvec[2], 0, 1e-12, `F_z=0 at I=${I}, deg=${deg}`);
    near(D.dot(vec.Fvec, vec.Bvec), 0, 1e-12, `F.B=0 at I=${I}, deg=${deg}`);
    near(D.dot(vec.Fvec, vec.IL), 0, 1e-12, `F.(IL)=0 at I=${I}, deg=${deg}`);
    near(vec.Fvec[1] + vec.Freaction[1], 0, 1e-12, `Newton 3rd law at I=${I}, deg=${deg}`);

    /* Sign reversal check */
    const modNeg = M.magneticValues(B, -I, L, deg);
    near(mod.F + modNeg.F, 0, 1e-12, `Current reversal sign flip at I=${I}, deg=${deg}`);

    /* Electron drift Lorentz identity: (-1) * (v_e x B) matches direction of (IL x B) */
    if (I !== 0) {
      const eForce = D.scale(D.cross(vec.eDriftDir, vec.Bvec), -1);
      const cForce = D.cross(D.scale(vec.lHat, Math.sign(I)), vec.Bvec);
      near(eForce[0], cForce[0], 1e-12, `e- force_x parity at I=${I}, deg=${deg}`);
      near(eForce[1], cForce[1], 1e-12, `e- force_y parity at I=${I}, deg=${deg}`);
      near(eForce[2], cForce[2], 1e-12, `e- force_z parity at I=${I}, deg=${deg}`);
    }
  }
}

/* Explicit zero-force clamping cases: parallel, antiparallel, zero current, zero field */
assert.equal(M.magneticValues(0.5, 3, 0.1, 0).F, 0, 'Parallel (0 deg) must clamp to 0');
assert.equal(M.magneticValues(0.5, 3, 0.1, 180).F, 0, 'Antiparallel (180 deg) must clamp to 0');
assert.equal(M.magneticValues(0.5, 0, 0.1, 90).F, 0, 'Zero current must yield 0');
assert.equal(M.magneticValues(0, 3, 0.1, 90).F, 0, 'Zero field must yield 0');
assert.match(MF3D.zeroForceReason(0.5, 2, 0), /parallel/i);
assert.match(MF3D.zeroForceReason(0.5, 2, 180), /antiparallel/i);
assert.match(MF3D.zeroForceReason(0.5, 0, 90), /zero current/i);
assert.match(MF3D.zeroForceReason(0, 2, 90), /zero magnetic field/i);
checks += 8;

/* 7. Static hygiene for Stage 11.2 magnetic-force.html & magnetic-force-3d.js */
const mfHtml = readFileSync('magnetic-force.html', 'utf8');
const mfJs = readFileSync('magnetic-force-3d.js', 'utf8');
assert.ok(
  mfHtml.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'magnetic-force.html must preserve pinch-to-zoom viewport meta'
);
const strippedMfHtml = mfHtml
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedMfHtml.includes('—'), 'magnetic-force.html must have zero visible em dashes');
assert.ok(!mfJs.includes('—'), 'magnetic-force-3d.js must have zero em dashes');
assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(mfJs), 'Stage 11.2 must not require WebGL');
assert.ok(!/requestAnimationFrame/.test(mfHtml + mfJs), 'Stage 11.2 must be strictly event-driven with zero rAF loop');
assert.ok(!/B\s*\*\s*I\s*\*\s*L/.test(mfJs), 'magnetic-force-3d.js must consume OSCModels.magneticValues() rather than duplicating force calculation');
checks += 6;

for (const id of ['view3d', 'view2d', 'camIso', 'camFront', 'camTop', 'camReset', 'viz3d', 'front', 'top', 'showElectrons', 'presetMax', 'presetPar', 'presetAnti', 'presetRev', 'tare', 'reset', 'result']) {
  assert.ok(mfHtml.includes(`id="${id}"`), `magnetic-force.html must contain id="${id}"`);
  checks++;
}

console.log(`PASS stage11-models: ${checks} assertions passed.`);
