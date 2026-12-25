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
const jsPolCtrl = readFileSync('polarization.js', 'utf8');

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
assert.ok(!jsPolCtrl.includes('\u2014'), 'polarization.js must have zero em dashes');
checks += 4;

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


/* === Stage 11.3 / Batch 15B (F15B-4): hubble-law.html & hubble-law-2d.js === */
loadScript('hubble-law-2d.js', ctx);
const H2D = ctx.OSCHubble2D;
assert.ok(H2D && typeof H2D.galaxyMetrics === 'function' && typeof H2D.waveCrestStretch === 'function' && typeof H2D.signalState === 'function', 'OSCHubble2D must export galaxyMetrics, waveCrestStretch, signalState');
assert.equal(H2D.H0, 70, 'Fixed present-day Hubble constant must be 70 km/s/Mpc');
assert.equal(H2D.HA_REST_NM, 656.47, 'Reference spectral line must be vacuum H-alpha 656.47 nm');
checks += 3;

/* 8. Deterministic 12-galaxy population across fresh reloads */
const ctx2 = vm.createContext({ window: {}, globalThis: {} });
ctx2.window = ctx2;
ctx2.globalThis = ctx2;
loadScript('lab-models.js', ctx2);
loadScript('hubble-law-2d.js', ctx2);
assert.equal(H2D.GALAXIES.length, 12, 'Animated Hubble model must define exactly 12 galaxies');
assert.equal(
  JSON.stringify(H2D.GALAXIES.map(g => [g.id, g.d0, Array.from(g.comoving)])),
  JSON.stringify(ctx2.OSCHubble2D.GALAXIES.map(g => [g.id, g.d0, Array.from(g.comoving)])),
  '12-galaxy distribution must be strictly deterministic across reloads'
);
checks += 2;

/* 9. Monotonic coasting expansion law a(t), decreasing H_anim(t), fixed comoving vs. growing proper distances */
let prevA = 0, prevH = Infinity;
for (const t of [0, 2, 4, 8, 12, 16, 20]) {
  const a = H2D.scaleFactor(t);
  const ha = H2D.hubbleRateAnim(t);
  const expectedA = Math.min(H2D.SCALE_MAX, H2D.SCALE_START + H2D.A_DOT * t);
  near(a, expectedA, 1e-12, `Coasting scaleFactor(${t})`);
  near(ha, H2D.A_DOT / a, 1e-12, `Coasting hubbleRateAnim(${t}) = aDot/a`);
  if (t <= 16) {
    assert.ok(a >= prevA, `Scale factor must be monotonic non-decreasing at t=${t}`);
    assert.ok(ha <= prevH, `Coasting Hubble rate H_anim(t) must decrease monotonically at t=${t}`);
  } else {
    near(a, H2D.SCALE_MAX, 1e-12, 'Scale factor must clamp at SCALE_MAX without contraction or wrap');
  }
  prevA = a;
  prevH = ha;
  checks += 3;
}
assert.ok(H2D.hubbleRateAnim(16) < H2D.hubbleRateAnim(0), 'H_anim(t) must strictly decrease across expansion (never constant H(t))');
checks++;

/* 9a. All 12 galaxies: velocities, low-z vs. exact coasting redshift, frequency/wavelength identities, and bounds */
const expectedD0 = [40, 65, 90, 115, 140, 165, 190, 215, 240, 265, 285, 300];
assert.deepEqual(Array.from(H2D.GALAXIES, g => g.d0), expectedD0, '12 galaxy present-day distances must match design specification');
for (const g of H2D.GALAXIES) {
  near(Math.hypot(g.comoving[0], g.comoving[1]), g.d0, 1e-10, `Comoving radius equals d0 for ${g.id}`);
  for (const a of [1.0, 1.25, 1.55]) {
    const m = H2D.galaxyMetrics(g.id, a);
    near(m.d0, g.d0, 1e-12, `d0 for ${g.id}`);
    near(m.chi, g.d0, 1e-12, `Fixed comoving separation chi=d0 for ${g.id}`);
    near(m.dProper, a * g.d0, 1e-12, `Growing proper distance d(a)=a*d0 for ${g.id} at a=${a}`);
    near(m.v0, 70 * g.d0, 1e-12, `Present-day velocity v0=70*d0 for ${g.id}`);
    near(m.z, (70 * g.d0) / 299792.458, 1e-12, `Low-z approximation z=v0/c for ${g.id}`);
    near(m.zCoasting, Math.exp((70 * g.d0) / 299792.458) - 1, 1e-12, `Exact coasting redshift for ${g.id}`);
    assert.ok(m.zCoasting > m.z && m.z > 0, `Exact coasting redshift must exceed low-z linear approximation for ${g.id}`);
    near(m.lambdaEmit, 656.47, 1e-12, `lambda_emit for ${g.id}`);
    near(m.lambdaObs, 656.47 * (1 + m.z), 1e-12, `lambda_obs = lambda_emit*(1+z) for ${g.id}`);
    near(m.fObsTHz, m.fEmitTHz / (1 + m.z), 1e-12, `f_obs = f_emit/(1+z) for ${g.id}`);
    near(m.zFromFreq, m.z, 1e-12, `Exact frequency redshift identity z = f_emit/f_obs - 1 for ${g.id}`);
    near(m.deltaFTHz, m.fObsTHz - m.fEmitTHz, 1e-12, `delta_f = f_obs - f_emit for ${g.id}`);
    assert.ok(m.deltaFTHz < 0, `Frequency shift delta_f must be strictly negative for ${g.id}`);
    near(m.cCheckKms, 299792.458, 1e-9, `Invariant local speed of light f_obs*lambda_obs = c for ${g.id}`);
    /* Bounds inside desktop and compact scenes through a = 1.55 */
    const [dx, dy] = H2D.toScreen(g.comoving, a, false);
    assert.ok(dx > 20 && dx < 1020 && dy > 66 && dy < 554, `Desktop bounds for ${g.id} at a=${a}: (${dx.toFixed(1)}, ${dy.toFixed(1)})`);
    const [mx, my] = H2D.toScreen(g.comoving, a, true);
    assert.ok(mx > 12 && mx < 408 && my > 80 && my < 488, `Compact bounds for ${g.id} at a=${a}: (${mx.toFixed(1)}, ${my.toFixed(1)})`);
    checks += 12;
  }
}

/* 9b. In-flight photon crest stretching at multiple propagation points & distance scaling */
for (const g of H2D.GALAXIES) {
  const fracs = [1.0, 0.75, 0.5, 0.25, 0.0];
  let prevSpacing = 0;
  for (const frac of fracs) {
    const st = H2D.waveCrestStretch(g.d0, g.d0 * frac);
    if (frac === 1.0) {
      near(st.physicalRatio, 1.0, 1e-12, `Zero stretch at emission for ${g.id}`);
    } else {
      assert.ok(st.spacingPx > prevSpacing, `Crest spacing must increase strictly during propagation for ${g.id} at frac=${frac}`);
    }
    prevSpacing = st.spacingPx;
    checks++;
  }
}
const nearEnd = H2D.waveCrestStretch(40, 0);
const farEnd = H2D.waveCrestStretch(300, 0);
assert.ok(farEnd.physicalRatio > nearEnd.physicalRatio && farEnd.spacingPx > nearEnd.spacingPx, 'More distant galaxy must exhibit greater in-flight wave crest stretching');
checks++;

/* 9b-ii. Continuous wave phase: invariant local proper phase speed v_phase = omega/k === C_VIS everywhere (F15B-4-R1) */
for (const isCompact of [false, true]) {
  const baseLam = isCompact ? H2D.COMPACT_BASE_CREST_PX : H2D.BASE_CREST_PX;
  const sc = isCompact ? H2D.COMPACT_SC.scale : H2D.DESKTOP_SC.scale;
  const lam0Mpc = baseLam / sc;
  const f0 = H2D.C_VIS_MPC_PER_S / lam0Mpc;
  for (const g of [H2D.GALAXIES[0], H2D.GALAXIES[5], H2D.GALAXIES[11]]) {
    for (const t of [0.5, 4.0, 8.0, 12.0, 15.5]) {
      const a = H2D.scaleFactor(t);
      const dt = 1e-4;
      const dChi = 1e-3;
      let prevLam = 0;
      let prevFreq = Infinity;
      for (const frac of [0.95, 0.75, 0.50, 0.25, 0.05]) {
        const chi = g.d0 * frac;
        const omega = -(H2D.wavePhase(g.d0, chi, t + dt, isCompact) - H2D.wavePhase(g.d0, chi, t - dt, isCompact)) / (2 * dt);
        const kProper = -(1 / a) * (H2D.wavePhase(g.d0, chi + dChi, t, isCompact) - H2D.wavePhase(g.d0, chi - dChi, t, isCompact)) / (2 * dChi);
        const vPhase = omega / kProper;
        const lamLocal = (2 * Math.PI) / kProper;
        const fLocal = omega / (2 * Math.PI);
        const st = H2D.waveCrestStretch(g.d0, chi, isCompact);
        near(vPhase, H2D.C_VIS_MPC_PER_S, 1e-4, `Local phase speed must equal C_VIS for ${g.id} at frac=${frac}, t=${t}, compact=${isCompact}`);
        near(lamLocal, lam0Mpc * st.physicalRatio, 1e-4, `Local wavelength must equal lam0*R(chi) for ${g.id} at frac=${frac}`);
        near(fLocal, f0 / st.physicalRatio, 1e-4, `Local frequency must equal f0/R(chi) for ${g.id} at frac=${frac}`);
        near(fLocal * lamLocal, H2D.C_VIS_MPC_PER_S, 1e-4, `f_local * lam_local === C_VIS for ${g.id} at frac=${frac}`);
        assert.ok(lamLocal > prevLam, `Local wavelength must strictly widen toward observer for ${g.id}`);
        assert.ok(fLocal < prevFreq, `Local frequency must strictly decrease toward observer for ${g.id}`);
        prevLam = lamLocal;
        prevFreq = fLocal;
        checks += 6;
      }
    }
  }
}

/* 9b-iii. Late-launch completion boundary (F15B-4-R3): every galaxy completes from t=0; late G12 launch detected */
for (const g of H2D.GALAXIES) {
  assert.equal(H2D.canCompleteBeforeEndpoint(g.d0, 0), true, `${g.id} launched at t=0 must arrive before expansion endpoint`);
  checks++;
}
assert.equal(H2D.canCompleteBeforeEndpoint(300, 12.0), false, 'G12 launched at t=12s cannot arrive before 16s endpoint and must trigger restart');
checks++;

/* 9c. Tracked light packet geodesic: constant local speed c_vis, progress, arrival, and local playback loop */
for (const g of [H2D.GALAXIES[0], H2D.GALAXIES[5], H2D.GALAXIES[11]]) {
  const s0 = H2D.signalState(g.d0, 0, 0);
  near(s0.progress, 0, 1e-12, `Initial signal progress 0 for ${g.id}`);
  assert.equal(s0.arrived, false, `Signal not yet arrived at launch for ${g.id}`);
  near(s0.localSpeedProper, H2D.C_VIS_MPC_PER_S, 1e-12, `Local speed invariant for ${g.id}`);
  /* Central-difference check of local proper speed a(t)*|d(chi)/dt| === C_VIS_MPC_PER_S */
  const tMid = Math.min(1.0, s0.tArrive * 0.5);
  const eps = 1e-4;
  const sMinus = H2D.signalState(g.d0, 0, tMid - eps);
  const sPlus = H2D.signalState(g.d0, 0, tMid + eps);
  const dChiDt = -(sPlus.chi - sMinus.chi) / (2 * eps);
  const localSpeedNum = H2D.scaleFactor(tMid) * dChiDt;
  near(localSpeedNum, H2D.C_VIS_MPC_PER_S, 1e-4, `Numerical local propagation speed a(t)|dchi/dt| must equal C_VIS for ${g.id}`);
  const sArr = H2D.signalState(g.d0, 0, s0.tArrive + 0.05);
  assert.equal(sArr.arrived, true, `Signal must arrive cleanly for ${g.id}`);
  near(sArr.progress, 1, 1e-12, `Arrived signal progress must be 1 for ${g.id}`);
  assert.ok(sArr.physicalRatio > 1, `Arrived signal must record stretch > 1 for ${g.id}`);
  checks += 7;
}

/* Local bounded playback loop: zero scheduling when paused, cancels pending frame on pause */
let fakeActive = false, scheduled = 0, cancelled = 0, stepped = 0;
let pendingCb = null;
const loop = H2D.createPlaybackLoop(
  () => fakeActive,
  () => { stepped++; },
  { now: () => 1000 },
  cb => { scheduled++; pendingCb = cb; return scheduled; },
  () => { cancelled++; pendingCb = null; }
);
loop.sync();
assert.equal(scheduled, 0, 'Paused playback loop must schedule 0 frames');
fakeActive = true;
loop.sync();
assert.equal(scheduled, 1, 'Active playback loop must schedule 1 frame');
fakeActive = false;
loop.sync();
assert.equal(cancelled, 1, 'Pausing playback loop must cancel pending frame');
assert.equal(loop.isScheduled(), false, 'Paused playback loop must report isScheduled() === false');
checks += 4;

/* 10. Shared Hubble measurement model: zero peculiar velocity, negative peculiar velocity, redshift & OLS */
for (const H of [50, 70, 90]) {
  for (const d of [10, 100, 200, 300]) {
    const mv0 = M.hubbleValues(H, d, 0);
    near(mv0.v, H * d, 1e-12, `Ideal Hubble speed v=H*d at H=${H}, d=${d}`);
    near(mv0.vMeasured, H * d, 1e-12, `Zero peculiar velocity must equal H*d at H=${H}, d=${d}`);
    near(mv0.z, (H * d) / 299792.458, 1e-12, `Low-z approximation z=v/c at H=${H}, d=${d}`);
    near(mv0.lambda, 656.47 * (1 + mv0.z), 1e-12, `H-alpha wavelength parity at H=${H}, d=${d}`);

    const mvNeg = M.hubbleValues(H, d, -250);
    near(mvNeg.vMeasured, H * d - 250, 1e-12, `Negative peculiar velocity at H=${H}, d=${d}`);
    assert.ok(mvNeg.vMeasured < mv0.v, `Negative peculiar velocity must fall below ideal Hubble flow at H=${H}, d=${d}`);
    checks++;
  }
}
near(M.hubbleOlsSlope([[50, 3500], [100, 7000], [200, 14000]]), 70, 1e-12, 'Shared OLS slope exact recovery');
near(
  M.hubbleOlsSlope([[50, 3300], [100, 7250], [200, 13800]]),
  (50 * 3300 + 100 * 7250 + 200 * 13800) / (50 ** 2 + 100 ** 2 + 200 ** 2),
  1e-12,
  'Shared OLS slope noisy analytical match'
);

/* 11. Static hygiene for Batch 15B hubble-law.html & hubble-law-2d.js */
const hlHtml = readFileSync('hubble-law.html', 'utf8');
const hlJs = readFileSync('hubble-law-2d.js', 'utf8');
assert.ok(
  hlHtml.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'hubble-law.html must preserve pinch-to-zoom viewport meta'
);
const strippedHlHtml = hlHtml
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedHlHtml.includes('—'), 'hubble-law.html must have zero visible em dashes');
assert.ok(!hlJs.includes('—'), 'hubble-law-2d.js must have zero em dashes');
assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(hlJs), 'Batch 15B must not require WebGL');
assert.ok(!hlHtml.includes('lab-playback.js'), 'F15B-4 must not load lab-playback.js without its rate controls');
assert.ok(!hlHtml.includes('id="H"'), 'F15B-4 must remove variable Hubble-constant #H slider');
assert.ok(!hlHtml.includes('id="noise"'), 'Batch 15B must remove peculiar-velocity #noise slider');
assert.ok(!hlHtml.includes('id="viz3d"'), 'Batch 15B must retire Hubble 3D camera SVG');
checks += 8;

for (const id of ['spaceViz', 'graphViz', 'playPause', 'reset', 'followSignal', 'clearSelection', 'showWaves', 'animReadout', 'measurePanel', 'mD0', 'mV0', 'mFEmit', 'mFObs', 'mDeltaF', 'mZ', 'mLamEmit', 'mLamObs', 'redshiftFormula', 'result']) {
  assert.ok(hlHtml.includes(`id="${id}"`), `hubble-law.html must contain id="${id}"`);
  checks++;
}


/* === Stage 11.4: induction.html & induction-3d.js === */
loadScript('induction-3d.js', ctx);
const I3D = ctx.OSCInduction3D;
assert.ok(typeof M.inductionValues === 'function', 'OSCModels must export inductionValues');
assert.ok(I3D && typeof I3D.coilTangent === 'function', 'OSCInduction3D must export coilTangent');
checks += 2;

/* 12. Independent analytical + central-difference validation of Faraday's & Lenz's law */
function indepFlux(s, p) {
  return s * 1e-3 * Math.exp(-(p * p) / 0.5);
}
for (const turns of [50, 200, 500]) {
  for (const s of [0.1, 1, 2]) {
    for (const p of [-2, -1.5, -1, -0.5, -0.1, 0, 0.1, 0.5, 1, 1.5, 2]) {
      for (const v of [-2, -0.5, -0.1, 0, 0.1, 0.5, 2]) {
        const res = M.inductionValues(turns, s, p, v);
        const phiExact = indepFlux(s, p);
        const dPhiExact = (v === 0 || p === 0) ? 0 : -(p * v / 0.25) * phiExact;
        const emfExact = -turns * dPhiExact;
        const legacy = M.inducedVoltage(turns, s, p, v);

        near(res.flux, phiExact, 1e-15, `Single-turn flux at s=${s}, p=${p}`);
        near(res.totalFlux, turns * phiExact, 1e-12, `Flux linkage N*Phi at N=${turns}, s=${s}, p=${p}`);
        near(res.dFluxDt, dPhiExact, 1e-14, `dPhi/dt at s=${s}, p=${p}, v=${v}`);
        near(res.emf, emfExact, 1e-12, `EMF = -N*dPhi/dt at N=${turns}, s=${s}, p=${p}, v=${v}`);
        near(res.emf, legacy, 1e-12, `Parity with legacy inducedVoltage at N=${turns}, s=${s}, p=${p}, v=${v}`);

        /* Independent central-difference derivative check */
        const h = 1e-6;
        const numDPhiDx = (indepFlux(s, p + h) - indepFlux(s, p - h)) / (2 * h);
        near(res.dFluxDt, numDPhiDx * v, 1e-9, `Central-difference dPhi/dt at s=${s}, p=${p}, v=${v}`);

        /* Exact physical zero conditions and four-quadrant Lenz direction */
        if (v === 0) {
          assert.equal(res.emf, 0);
          assert.equal(res.dFluxDt, 0);
          assert.equal(res.lenzDir, 0);
          assert.equal(res.zeroCause, 'stationary');
        } else if (p === 0) {
          assert.equal(res.emf, 0);
          assert.equal(res.dFluxDt, 0);
          assert.equal(res.lenzDir, 0);
          assert.equal(res.zeroCause, 'flux-peak');
        } else {
          assert.equal(res.zeroCause, null, `Non-zero state must not be clamped at N=${turns}, s=${s}, p=${p}, v=${v}`);
          assert.ok(res.emf !== 0, `Legitimate small EMF must not be clamped to 0 at N=${turns}, s=${s}, p=${p}, v=${v}`);
          const expectedLenz = (p * v < 0) ? 1 : -1;
          assert.equal(res.lenzDir, expectedLenz, `Lenz four-quadrant sign at p=${p}, v=${v}`);
        }
        checks += 7;
      }
    }
  }
}

/* Edge non-clamping, antisymmetry, linearity, and peak at x = +/- sigma = +/- 0.5 m */
const edgeSmall = M.inductionValues(50, 0.1, 2, 0.1);
assert.ok(Math.abs(edgeSmall.emf) > 1e-7 && edgeSmall.lenzDir === -1 && edgeSmall.zeroCause === null, 'Edge small EMF must remain non-zero');
near(M.inductionValues(200, 1, -0.5, 1).emf, -M.inductionValues(200, 1, 0.5, 1).emf, 1e-12, 'Spatial antisymmetry E(-x,v) = -E(x,v)');
near(M.inductionValues(400, 1, 0.5, 1).emf, 2 * M.inductionValues(200, 1, 0.5, 1).emf, 1e-12, 'Linearity in turns N');
near(M.inductionValues(200, 2, 0.5, 1).emf, 2 * M.inductionValues(200, 1, 0.5, 1).emf, 1e-12, 'Linearity in magnet strength s');
near(M.inductionValues(200, 1, 0.5, -2).emf, -2 * M.inductionValues(200, 1, 0.5, 1).emf, 1e-12, 'Linearity in velocity v');
const peakEmf = Math.abs(M.inductionValues(200, 1, 0.5, 1).emf);
assert.ok(peakEmf > Math.abs(M.inductionValues(200, 1, 0.4, 1).emf), 'Peak magnitude at x = 0.5 > x = 0.4');
assert.ok(peakEmf > Math.abs(M.inductionValues(200, 1, 0.6, 1).emf), 'Peak magnitude at x = 0.5 > x = 0.6');
checks += 7;

/* 13. Coordinate-derived right-hand grip rule & End-on View (+x -> -x) circulation proof */
const D3 = ctx.OSC3D;
const endCam = D3.createCamera({
  yaw: I3D.PRESETS.end.yaw,
  pitch: I3D.PRESETS.end.pitch,
  distance: I3D.PRESETS.end.distance,
  focal: I3D.PRESETS.end.focal,
  cx: 360,
  cy: 172,
  target: [0, -0.08, 0]
});
const endCenter = D3.project([0, 0, 0], endCam);
const coilR = I3D.COIL_GEOMETRY.radius;
for (let deg = 0; deg < 360; deg += 10) {
  const phi = deg * D3.DEG;
  const rVec = [0, coilR * Math.cos(phi), coilR * Math.sin(phi)];
  const tVec = I3D.coilTangent(phi);
  const rxT = D3.cross(rVec, tVec);
  near(rxT[0], coilR, 1e-12, `r x tHat must equal +R*xHat at phi=${deg} deg`);
  near(rxT[1], 0, 1e-12, `r x tHat y=0 at phi=${deg} deg`);
  near(rxT[2], 0, 1e-12, `r x tHat z=0 at phi=${deg} deg`);

  /* Verify End-on (+x -> -x) projected screen circulation:
     lenzDir = +1 (B_ind along +x, toward viewer) => CCW on SVG screen (cross < 0)
     lenzDir = -1 (B_ind along -x, away from viewer) => CW on SVG screen (cross > 0) */
  for (const lenzDir of [1, -1]) {
    const dir = D3.scale(tVec, lenzDir);
    const pA = D3.project(D3.add(rVec, D3.scale(dir, -0.15)), endCam);
    const pB = D3.project(D3.add(rVec, D3.scale(dir, 0.15)), endCam);
    const midX = (pA.x + pB.x) / 2 - endCenter.x;
    const midY = (pA.y + pB.y) / 2 - endCenter.y;
    const cross2d = midX * (pB.y - pA.y) - midY * (pB.x - pA.x);
    if (lenzDir === 1) {
      assert.ok(cross2d < 0, `End-on (+x -> -x) lenzDir=+1 must project CCW (cross<0) at phi=${deg}`);
    } else {
      assert.ok(cross2d > 0, `End-on (+x -> -x) lenzDir=-1 must project CW (cross>0) at phi=${deg}`);
    }
  }
  checks += 5;
}

/* 14. Static hygiene for Stage 11.4 induction.html & induction-3d.js */
const indHtml = readFileSync('induction.html', 'utf8');
const indCtrlJs = readFileSync('induction.js', 'utf8');
const indJs = readFileSync('induction-3d.js', 'utf8');
assert.ok(
  indHtml.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'induction.html must preserve pinch-to-zoom viewport meta'
);
const strippedIndHtml = indHtml
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedIndHtml.includes('—'), 'induction.html must have zero visible em dashes');
assert.ok(!indJs.includes('—'), 'induction-3d.js must have zero em dashes');
assert.ok(!indCtrlJs.includes('\u2014'), 'induction.js must have zero em dashes');
assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(indJs), 'Stage 11.4 must not require WebGL');
assert.ok(!/requestAnimationFrame/.test(indJs), 'induction-3d.js must not add a second animation loop');
assert.ok(!/Math\.exp/.test(indJs), 'induction-3d.js must consume OSCModels.inductionValues() rather than duplicating Gaussian flux math');
checks += 7;

for (const id of ['view3d', 'view2d', 'camIso', 'camSide', 'camEnd', 'camReset', 'showLenz', 'viz3d', 'apparatus', 'magnet', 'graph', 'turns', 'strength', 'speed', 'pos', 'emfScale', 'slower', 'faster', 'run', 'freeze', 'restart', 'reset', 'clearGraph', 'result']) {
  assert.ok(indHtml.includes(`id="${id}"`), `induction.html must contain id="${id}"`);
  checks++;
}


/* ============================================================================
   Stage 11.5: Electric Field & Potential 3D (electric-field.html / electric-field-3d.js)
   ============================================================================ */
loadScript('electric-field-3d.js', ctx);
const EF3D = ctx.OSCElectricField3D;
assert.ok(M.electricField3D, 'OSCModels.electricField3D must be exported');
assert.ok(EF3D && EF3D.PRESETS && EF3D.buildCamera, 'OSCElectricField3D must be exported');
checks += 2;

const K_COUL = 8.9875517923e9;

/* 15. Axial parity between electricField3D and preserved electricValue */
const efConfigs = [
  [[-0.75, 5], [0.75, -5]],
  [[-0.75, 5], [0.75, 5]],
  [[0, 1], [2, 0]],
  [[-1.8, -7.5], [1.2, 4.0]],
  [[0.5, 5], [0.5, -5]]
];
for (const cfg of efConfigs) {
  const c3 = cfg.map(([x, q]) => [x, 0, 0, q]);
  const merged1d = [];
  for (const [x, q] of cfg) {
    const hit = merged1d.find(m => m[0] === x);
    if (hit) hit[1] += q; else merged1d.push([x, q]);
  }
  const active1d = merged1d.filter(m => m[1] !== 0);
  for (let x = -3.6; x <= 3.6 + 1e-9; x += 0.3) {
    const xr = Math.round(x * 100) / 100;
    const r3 = M.electricField3D([xr, 0, 0], c3, K_COUL);
    const v1 = M.electricValue(xr, active1d, false, K_COUL);
    const e1 = M.electricValue(xr, active1d, true, K_COUL);
    if (Number.isNaN(v1)) {
      assert.equal(r3.singular, true, `Singular expected at x=${xr}`);
      assert.ok(Number.isNaN(r3.V) && Number.isNaN(r3.E[0]) && Number.isNaN(r3.Emag));
      checks += 2;
    } else {
      assert.equal(r3.singular, false, `Non-singular expected at x=${xr}`);
      near(r3.V, v1, 1e-12 * Math.max(1, Math.abs(v1)), `Axial V parity at x=${xr}`);
      near(r3.E[0], e1, 1e-12 * Math.max(1, Math.abs(e1)), `Axial Ex parity at x=${xr}`);
      near(r3.E[1], 0, 1e-15, `Axial Ey=0 at x=${xr}`);
      near(r3.E[2], 0, 1e-15, `Axial Ez=0 at x=${xr}`);
      near(r3.Emag, Math.hypot(r3.E[0], r3.E[1], r3.E[2]), 1e-12 * Math.max(1, r3.Emag), `Emag consistency at x=${xr}`);
      checks++;
    }
  }
}

/* 16. Central-difference gradient relation -grad(V) = E + step-size sensitivity */
const gradCharges = [[-0.75, 0, 0, 5], [0.75, 0, 0, -3.5]];
const gradPoints = [
  [0.2, 0.4, 0.6],
  [-1.5, -0.3, 1.1],
  [1.8, 0.7, -0.9],
  [0.0, 0.0, 1.25]
];
for (const pt of gradPoints) {
  const exact = M.electricField3D(pt, gradCharges, K_COUL);
  const errs = [];
  for (const h of [1e-4, 1e-5, 1e-6]) {
    const dVdx = (M.electricField3D([pt[0] + h, pt[1], pt[2]], gradCharges, K_COUL).V -
                  M.electricField3D([pt[0] - h, pt[1], pt[2]], gradCharges, K_COUL).V) / (2 * h);
    const dVdy = (M.electricField3D([pt[0], pt[1] + h, pt[2]], gradCharges, K_COUL).V -
                  M.electricField3D([pt[0], pt[1] - h, pt[2]], gradCharges, K_COUL).V) / (2 * h);
    const dVdz = (M.electricField3D([pt[0], pt[1], pt[2] + h], gradCharges, K_COUL).V -
                  M.electricField3D([pt[0], pt[1], pt[2] - h], gradCharges, K_COUL).V) / (2 * h);
    const err = Math.hypot(-dVdx - exact.E[0], -dVdy - exact.E[1], -dVdz - exact.E[2]);
    errs.push(err);
    near(-dVdx, exact.E[0], 1e-5 * Math.max(1, exact.Emag), `-dV/dx at h=${h}`);
    near(-dVdy, exact.E[1], 1e-5 * Math.max(1, exact.Emag), `-dV/dy at h=${h}`);
    near(-dVdz, exact.E[2], 1e-5 * Math.max(1, exact.Emag), `-dV/dz at h=${h}`);
  }
  /* O(h^2) convergence check from h=1e-4 to h=1e-5 */
  assert.ok(errs[1] < errs[0] * 0.05, `Central-difference error must drop ~100x from h=1e-4 (${errs[0]}) to h=1e-5 (${errs[1]})`);
  checks++;
}

/* 17. Coincident aggregation (2 & 3+ charges), no rounding, permutation invariance,
       zero-charge probe, 1/r & 1/r^2 scaling, and central midpoint physics distinction */
const cancel2 = M.electricField3D([0.5, 0, 0], [[0.5, 0, 0, 5], [0.5, 0, 0, -5]], K_COUL);
assert.equal(cancel2.singular, false, 'Coincident opposite charges must not be singular');
assert.equal(cancel2.zeroSource, true, 'Coincident opposite charges must have zeroSource=true');
assert.equal(cancel2.V, 0);
assert.equal(cancel2.Emag, 0);
checks += 4;

const cancel3 = M.electricField3D([0, 0, 0], [[0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 0, -5]], K_COUL);
assert.equal(cancel3.singular, false);
assert.equal(cancel3.zeroSource, true);
assert.equal(cancel3.V, 0);
assert.equal(cancel3.Emag, 0);
checks += 4;

const merge3NonZero = M.electricField3D([1, 0, 0], [[0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 0, -1]], K_COUL);
const single4 = M.electricField3D([1, 0, 0], [[0, 0, 0, 4]], K_COUL);
near(merge3NonZero.V, single4.V, 1e-12, '3 coincident charges summing to +4 nC must match single +4 nC V');
near(merge3NonZero.E[0], single4.E[0], 1e-12, '3 coincident charges summing to +4 nC must match single +4 nC Ex');
const merge3AtOrigin = M.electricField3D([0, 0, 0], [[0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 0, -1]], K_COUL);
assert.equal(merge3AtOrigin.singular, true, 'Nonzero net coincident charge at probe must be singular');
checks++;

/* Zero-valued charge at probe position must not cause singularity */
const zeroAtProbe = M.electricField3D([1, 0, 0], [[0, 0, 0, 5], [1, 0, 0, 0]], K_COUL);
assert.equal(zeroAtProbe.singular, false, 'Zero-valued charge at probe must not cause singularity');
near(zeroAtProbe.V, K_COUL * 5e-9, 1e-12, 'Zero-valued charge must not change V');
checks++;

/* Exact coordinates (no 0.01 m rounding in electricField3D) */
const unrounded = M.electricField3D([0.1234, 0, 0], [[0.1234, 0, 0, 5], [0.1235, 0, 0, -5]], K_COUL);
assert.equal(unrounded.singular, true, 'Unrounded 0.1234 vs 0.1235 must remain distinct charges');
checks++;

/* Input permutation invariance */
const permA = M.electricField3D([0.3, -0.4, 0.8], [[-1, 0, 0, 4], [0.5, 0.2, -0.3, -2.5], [1.4, -0.1, 0.5, 1.5]], K_COUL);
const permB = M.electricField3D([0.3, -0.4, 0.8], [[1.4, -0.1, 0.5, 1.5], [-1, 0, 0, 4], [0.5, 0.2, -0.3, -2.5]], K_COUL);
near(permA.V, permB.V, 1e-12 * Math.max(1, Math.abs(permA.V)), 'Permutation invariance V');
near(permA.E[0], permB.E[0], 1e-12 * Math.max(1, permA.Emag), 'Permutation invariance Ex');
near(permA.E[1], permB.E[1], 1e-12 * Math.max(1, permA.Emag), 'Permutation invariance Ey');
near(permA.E[2], permB.E[2], 1e-12 * Math.max(1, permA.Emag), 'Permutation invariance Ez');

/* 1/r potential and 1/r^2 field scaling */
const s1 = M.electricField3D([1, 0, 0], [[0, 0, 0, 2]], K_COUL);
const s2 = M.electricField3D([2, 0, 0], [[0, 0, 0, 2]], K_COUL);
near(s2.V / s1.V, 0.5, 1e-12, 'Doubling distance halves potential');
near(s2.Emag / s1.Emag, 0.25, 1e-12, 'Doubling distance quarters field magnitude');

/* Central teaching distinction at midpoint (0, 0, 0) */
const dipoleMid = M.electricField3D([0, 0, 0], [[-0.75, 0, 0, 5], [0.75, 0, 0, -5]], K_COUL);
near(dipoleMid.V, 0, 1e-12, 'Equal & opposite charges midpoint V = 0');
const expectedDipoleE = 2 * K_COUL * 5e-9 / (0.75 * 0.75);
near(dipoleMid.E[0], expectedDipoleE, 1e-11, 'Equal & opposite charges midpoint Ex > 0');
assert.ok(dipoleMid.Emag > 0, 'Equal & opposite charges midpoint |E| > 0');
checks++;

const likeMid = M.electricField3D([0, 0, 0], [[-0.75, 0, 0, 5], [0.75, 0, 0, 5]], K_COUL);
const expectedLikeV = 2 * K_COUL * 5e-9 / 0.75;
near(likeMid.V, expectedLikeV, 1e-11, 'Equal positive charges midpoint V > 0');
near(likeMid.E[0], 0, 1e-12, 'Equal positive charges midpoint Ex = 0');
near(likeMid.Emag, 0, 1e-12, 'Equal positive charges midpoint |E| = 0');

/* 18. Dedicated Top View orthonormal camera basis (without altering lab-3d.js pitch clamp) */
const topCam = EF3D.buildCamera({ preset: 'top' });
near(topCam.pitch, Math.PI / 2, 1e-12, 'Top view must use exact pitch = pi/2');
near(D.len(topCam.right), 1, 1e-12, 'Top view |right| = 1');
near(D.len(topCam.up), 1, 1e-12, 'Top view |up| = 1');
near(D.len(topCam.w), 1, 1e-12, 'Top view |w| = 1');
near(D.dot(topCam.right, topCam.up), 0, 1e-12, 'Top view right.up = 0');
near(D.dot(topCam.right, topCam.w), 0, 1e-12, 'Top view right.w = 0');
near(D.dot(topCam.up, topCam.w), 0, 1e-12, 'Top view up.w = 0');
const topRxU = D.cross(topCam.right, topCam.up);
near(topRxU[0], topCam.w[0], 1e-12, 'Top view (right x up)_x = w_x');
near(topRxU[1], topCam.w[1], 1e-12, 'Top view (right x up)_y = w_y');
near(topRxU[2], topCam.w[2], 1e-12, 'Top view (right x up)_z = w_z');
/* Verify shared lab-3d.js clamp remains unchanged */
near(D.createCamera({ pitch: Math.PI / 2 }).pitch, 1.25, 1e-12, 'Shared lab-3d.js pitch clamp must remain 1.25');

/* 18b. Rotated top-down camera basis orthonormality (horizontal orbit from Top View) */
for (let yawDeg = -180; yawDeg <= 180; yawDeg += 30) {
  const cTop = EF3D.buildCamera({ preset: 'custom', yaw: yawDeg * D.DEG, pitch: Math.PI / 2 });
  near(cTop.pitch, Math.PI / 2, 1e-12, `Rotated top pitch at yaw=${yawDeg}`);
  near(D.len(cTop.right), 1, 1e-12, `Rotated top |right| at yaw=${yawDeg}`);
  near(D.len(cTop.up), 1, 1e-12, `Rotated top |up| at yaw=${yawDeg}`);
  near(D.dot(cTop.right, cTop.up), 0, 1e-12, `Rotated top right.up at yaw=${yawDeg}`);
  const rxu = D.cross(cTop.right, cTop.up);
  near(rxu[0], 0, 1e-12, `Rotated top (r x u)_x at yaw=${yawDeg}`);
  near(rxu[1], 1, 1e-12, `Rotated top (r x u)_y at yaw=${yawDeg}`);
  near(rxu[2], 0, 1e-12, `Rotated top (r x u)_z at yaw=${yawDeg}`);
}

/* 18b2. Continuous local camera basis across intermediate pitch band (1.25, pi/2] */
for (const yawDeg of [-90, -30, 0, 45, 135]) {
  const yRad = yawDeg * D.DEG;
  const sharedAt125 = D.createCamera({ yaw: yRad, pitch: 1.25 });
  const localJustAbove = EF3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: 1.25 + 1e-6 });
  for (let i = 0; i < 3; i++) {
    near(localJustAbove.right[i], sharedAt125.right[i], 1e-5, `Boundary continuity right[${i}] at pitch=1.25, yaw=${yawDeg}`);
    near(localJustAbove.up[i], sharedAt125.up[i], 1e-5, `Boundary continuity up[${i}] at pitch=1.25, yaw=${yawDeg}`);
    near(localJustAbove.w[i], sharedAt125.w[i], 1e-5, `Boundary continuity w[${i}] at pitch=1.25, yaw=${yawDeg}`);
  }
  for (const pVal of [1.26, 1.32, 1.40, 1.48, 1.54, Math.PI / 2]) {
    const camI = EF3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: pVal });
    near(camI.pitch, pVal, 1e-12, `Intermediate pitch preserved (${pVal})`);
    near(D.len(camI.right), 1, 1e-12, `Intermediate |right|=1 at pitch=${pVal}`);
    near(D.len(camI.up), 1, 1e-12, `Intermediate |up|=1 at pitch=${pVal}`);
    near(D.len(camI.w), 1, 1e-12, `Intermediate |w|=1 at pitch=${pVal}`);
    near(D.dot(camI.right, camI.up), 0, 1e-12, `Intermediate right.up=0 at pitch=${pVal}`);
    near(D.dot(camI.right, camI.w), 0, 1e-12, `Intermediate right.w=0 at pitch=${pVal}`);
    near(D.dot(camI.up, camI.w), 0, 1e-12, `Intermediate up.w=0 at pitch=${pVal}`);
    const rxu = D.cross(camI.right, camI.up);
    near(rxu[0], camI.w[0], 1e-12, `Intermediate (r x u)_x at pitch=${pVal}`);
    near(rxu[1], camI.w[1], 1e-12, `Intermediate (r x u)_y at pitch=${pVal}`);
    near(rxu[2], camI.w[2], 1e-12, `Intermediate (r x u)_z at pitch=${pVal}`);
  }
}
/* Confirm shared lab-3d.js pitch clamp remains unchanged at 1.25 */
near(D.createCamera({ pitch: 1.45 }).pitch, 1.25, 1e-12, 'Shared lab-3d.js pitch clamp must remain 1.25');

/* 18c. Combined-potential clipping contours |V(x, z)| = vLim */
const dipCharges = [[-0.75, 0, 0, 5], [0.75, 0, 0, -5]];
const dipContours = EF3D.clipContourSegments(dipCharges, 100, K_COUL);
assert.equal(dipContours.length, 2, 'Dipole at ±100 V must produce 2 closed clipping contours');
checks++;
for (const poly of dipContours) {
  assert.ok(poly.points.length >= 20, 'Each clipping contour must sample >= 20 points');
  checks++;
  for (const [rx, rz] of poly.points) {
    const vr = M.electricField3D([rx, 0, rz], dipCharges, K_COUL).V;
    near(vr, poly.sgn * 100, 1e-2, `Combined potential on clipping contour (${rx.toFixed(3)},${rz.toFixed(3)})`);
  }
}
/* Non-circularity check: on Q1 (+5 nC at -0.75), inner radius toward Q2 (+x) is strictly smaller than outer radius (-x) */
const q1Poly = dipContours.find(c => c.sgn > 0);
const rInner = Math.max(...q1Poly.points.map(([rx]) => rx)) - (-0.75);
const rOuter = (-0.75) - Math.min(...q1Poly.points.map(([rx]) => rx));
assert.ok(rInner < rOuter - 0.03, `Combined-potential contour must be pulled inward toward Q2: rInner=${rInner}, rOuter=${rOuter}`);
checks++;

/* 19. Static hygiene for Stage 11.5 electric-field.html & electric-field-3d.js */
const efHtml = readFileSync('electric-field.html', 'utf8');
const efCtrlJs = readFileSync('electric-field.js', 'utf8');
const efJs = readFileSync('electric-field-3d.js', 'utf8');
assert.ok(
  efHtml.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'electric-field.html must preserve pinch-to-zoom viewport meta'
);
const strippedEfHtml = efHtml
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedEfHtml.includes('—'), 'electric-field.html must have zero visible em dashes');
assert.ok(!efJs.includes('—'), 'electric-field-3d.js must have zero em dashes');
assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(efJs), 'Stage 11.5 must not require WebGL');
assert.ok(!/requestAnimationFrame/.test(efJs), 'electric-field-3d.js must be strictly event-driven (0 rAF)');
assert.ok(!/requestAnimationFrame/.test(efHtml), 'electric-field.html must be strictly event-driven (0 rAF)');
assert.ok(!efCtrlJs.includes('\u2014'), 'electric-field.js must have zero em dashes');
assert.ok(!/requestAnimationFrame/.test(efCtrlJs), 'electric-field.js must be strictly event-driven (0 rAF)');
assert.ok(!/data-probe/.test(efJs), 'electric-field-3d.js must never emit data-probe (reserved for 1D graph contract)');
assert.ok(efJs.includes('M.electricField3D'), 'electric-field-3d.js must consume OSCModels.electricField3D');
checks += 10;

for (const id of ['view3d', 'view2d', 'camIso', 'camTop', 'camSide', 'camReset', 'showSurface3d', 'showField3d', 'viz3d', 'ef3dStatus', 'fieldGraphs', 'q1', 'q2', 'a', 'b', 'separation', 'scale', 'manualRange', 'vmax', 'emax', 'reference', 'showComponents', 'p', 'result', 'calculation', 'calculationTitle', 'calculationTable', 'calculationNote']) {
  assert.ok(efHtml.includes(`id="${id}"`), `electric-field.html must contain id="${id}"`);
  checks++;
}

/* === Stage 11.6: transformers.html (3D laminated-core transformer) === */
loadScript('models/electromagnetism.js', ctx);
loadScript('transformers-3d.js', ctx);
const S7C = ctx.OSCElectromagnetism;
const TR3D = ctx.OSCTransformers3D;
assert.ok(S7C && typeof S7C.transformer === 'function', 'OSCElectromagnetism.transformer must be loaded');
assert.ok(TR3D && typeof TR3D.buildCamera === 'function' && typeof TR3D.visualTurns === 'function', 'OSCTransformers3D must be loaded');
checks += 2;

/* 20. Actual models/electromagnetism.js transformer() verification: AC step-up, step-down, isolation, Vp=0, DC nonzero & DC zero */
const trStepUp = S7C.transformer('ac', 100, 200, 6, 50, null);
assert.equal(trStepUp.mode, 'ac');
assert.equal(trStepUp.type, 'step-up');
assert.equal(trStepUp.isOpen, true);
assert.equal(trStepUp.fluxState, 'alternating');
near(trStepUp.turnsRatio, 2, 1e-12, 'AC step-up turns ratio Ns/Np = 2');
near(trStepUp.vsRms, 12, 1e-12, 'AC step-up Vs,rms = 12 V');
near(trStepUp.vsRms / trStepUp.vpRms, trStepUp.turnsRatio, 1e-12, 'AC step-up Vs,rms/Vp,rms = Ns/Np');
near(trStepUp.isRms, 0, 1e-12, 'Open-circuit secondary current Is = 0');
near(trStepUp.powerSecondary, 0, 1e-12, 'Open-circuit secondary power = 0');
checks += 4;

const trStepDown = S7C.transformer('ac', 400, 100, 12, 50, null);
assert.equal(trStepDown.type, 'step-down');
assert.equal(trStepDown.fluxState, 'alternating');
near(trStepDown.turnsRatio, 0.25, 1e-12, 'AC step-down turns ratio Ns/Np = 0.25');
near(trStepDown.vsRms, 3, 1e-12, 'AC step-down Vs,rms = 3 V');
near(trStepDown.vsRms / trStepDown.vpRms, trStepDown.turnsRatio, 1e-12, 'AC step-down Vs,rms/Vp,rms = Ns/Np');
checks += 2;

const trIso = S7C.transformer('ac', 250, 250, 15, 50, null);
assert.equal(trIso.type, 'isolation');
assert.equal(trIso.fluxState, 'alternating');
near(trIso.turnsRatio, 1, 1e-12, 'AC isolation turns ratio = 1');
near(trIso.vsRms, 15, 1e-12, 'AC isolation Vs,rms = Vp,rms');
checks += 2;

const trAcZero = S7C.transformer('ac', 100, 200, 0, 50, null);
assert.equal(trAcZero.fluxState, 'zero');
near(trAcZero.vsRms, 0, 1e-12, 'AC Vp=0 yields Vs,rms = 0');
near(trAcZero.fluxMax, 0, 1e-12, 'AC Vp=0 yields fluxMax = 0');
checks++;

const trDcNonZero = S7C.transformer('dc', 100, 200, 12, 50, null);
assert.equal(trDcNonZero.mode, 'dc');
assert.equal(trDcNonZero.fluxState, 'constant');
near(trDcNonZero.vsRms, 0, 1e-12, 'Steady-state DC nonzero Vp yields Vs = 0');
near(trDcNonZero.vsPeak, 0, 1e-12, 'Steady-state DC nonzero Vp yields vsPeak = 0');
near(trDcNonZero.turnsRatio, 2, 1e-12, 'DC preserves geometric turns ratio Ns/Np');
assert.equal(trDcNonZero.ipRms, null, 'Ideal DC model does not predict primary DC current');
checks += 3;

const trDcZero = S7C.transformer('dc', 100, 200, 0, 50, null);
assert.equal(trDcZero.fluxState, 'zero');
near(trDcZero.vsRms, 0, 1e-12, 'DC Vp=0 yields Vs = 0');
checks++;

/* Parametric sweep across permitted turns and voltage ranges */
for (const np of [10, 100, 500, 1000]) {
  for (const ns of [10, 100, 500, 1000]) {
    for (const vp of [0, 6, 24]) {
      const ac = S7C.transformer('ac', np, ns, vp, 50, null);
      near(ac.turnsRatio, ns / np, 1e-12, `AC turnsRatio (${np},${ns},${vp})`);
      near(ac.vsRms, vp * (ns / np), 1e-11, `AC vsRms (${np},${ns},${vp})`);
      assert.equal(ac.fluxState, vp > 0 ? 'alternating' : 'zero');
      const dc = S7C.transformer('dc', np, ns, vp, 50, null);
      near(dc.vsRms, 0, 1e-12, `DC vsRms (${np},${ns},${vp})`);
      assert.equal(dc.fluxState, vp > 0 ? 'constant' : 'zero');
      checks += 2;
    }
  }
}

/* 21. visualTurns() monotonicity and boundaries across entire permitted range 10..1000 */
let prevVis = TR3D.visualTurns(10);
assert.equal(prevVis, 3, 'visualTurns(10) must be lower bound 3');
assert.equal(TR3D.visualTurns(1000), 12, 'visualTurns(1000) must be upper bound 12');
checks += 2;
for (let n = 10; n <= 1000; n++) {
  const v = TR3D.visualTurns(n);
  assert.ok(Number.isInteger(v) && v >= 3 && v <= 12, `visualTurns(${n}) must be integer in [3,12], got ${v}`);
  assert.ok(v >= prevVis, `visualTurns must be monotonically non-decreasing: visualTurns(${n})=${v} < prev=${prevVis}`);
  prevVis = v;
  checks++;
}

/* 22. Stage 11.6 camera basis orthonormality, right-handedness, Top View & boundary continuity at pitch=1.25 */
for (const yawDeg of [-180, -120, -60, -30, 0, 30, 60, 120, 180]) {
  const yRad = yawDeg * D.DEG;
  const sharedAt125 = D.createCamera({ yaw: yRad, pitch: 1.25 });
  const localJustAbove = TR3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: 1.25 + 1e-6 });
  for (let i = 0; i < 3; i++) {
    near(localJustAbove.right[i], sharedAt125.right[i], 1e-5, `TR3D boundary right[${i}] at pitch=1.25, yaw=${yawDeg}`);
    near(localJustAbove.up[i], sharedAt125.up[i], 1e-5, `TR3D boundary up[${i}] at pitch=1.25, yaw=${yawDeg}`);
    near(localJustAbove.w[i], sharedAt125.w[i], 1e-5, `TR3D boundary w[${i}] at pitch=1.25, yaw=${yawDeg}`);
  }
  for (const pVal of [-1.25, -0.5, 0, 0.34, 1.25, 1.26, 1.38, 1.48, Math.PI / 2]) {
    const camT = TR3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: pVal });
    near(camT.pitch, pVal, 1e-12, `TR3D pitch preserved (${pVal})`);
    near(D.len(camT.right), 1, 1e-12, `TR3D |right|=1 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.len(camT.up), 1, 1e-12, `TR3D |up|=1 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.len(camT.w), 1, 1e-12, `TR3D |w|=1 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.dot(camT.right, camT.up), 0, 1e-12, `TR3D right.up=0 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.dot(camT.right, camT.w), 0, 1e-12, `TR3D right.w=0 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.dot(camT.up, camT.w), 0, 1e-12, `TR3D up.w=0 at yaw=${yawDeg}, pitch=${pVal}`);
    const rxu = D.cross(camT.right, camT.up);
    near(rxu[0], camT.w[0], 1e-12, `TR3D (r x u)_x at yaw=${yawDeg}, pitch=${pVal}`);
    near(rxu[1], camT.w[1], 1e-12, `TR3D (r x u)_y at yaw=${yawDeg}, pitch=${pVal}`);
    near(rxu[2], camT.w[2], 1e-12, `TR3D (r x u)_z at yaw=${yawDeg}, pitch=${pVal}`);
  }
}
near(D.createCamera({ pitch: Math.PI / 2 }).pitch, 1.25, 1e-12, 'Shared lab-3d.js pitch clamp must remain 1.25');

/* 23. Static hygiene for Stage 11.6 transformers.html, transformers.js & transformers-3d.js */
const trHtml = readFileSync('transformers.html', 'utf8');
const trJs = readFileSync('transformers.js', 'utf8');
const tr3dJs = readFileSync('transformers-3d.js', 'utf8');
assert.ok(
  trHtml.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'transformers.html must preserve pinch-to-zoom viewport meta'
);
const strippedTrHtml = trHtml
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedTrHtml.includes('—'), 'transformers.html must have zero visible em dashes');
assert.ok(!trJs.includes('—'), 'transformers.js must have zero em dashes');
assert.ok(!tr3dJs.includes('—'), 'transformers-3d.js must have zero em dashes');
assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(tr3dJs), 'Stage 11.6 must not require WebGL');
assert.ok(!/requestAnimationFrame/.test(tr3dJs), 'transformers-3d.js must be strictly event-driven (0 rAF)');
assert.ok(!/requestAnimationFrame/.test(trJs), 'transformers.js must be strictly event-driven (0 rAF)');
assert.ok(!/transformer-wave/.test(trHtml), 'transformers.html must NOT add waveform UI');
assert.ok(!/load-resistance|frequency-slider/i.test(trHtml), 'transformers.html must NOT add load resistance or frequency UI');
assert.ok(trJs.includes("drawCoils(204, 268, 96, 214, pTurns, '#147d78', 'left')"), '2D primary drawCoils preserved verbatim');
assert.ok(trJs.includes("drawCoils(432, 496, 96, 214, sTurns, '#c97118', 'right')"), '2D secondary drawCoils preserved verbatim');
checks += 11;

for (const id of ['transformer-scene', 'transformer-status', 'tr3dMobileHud', 'view3d', 'view2d', 'tr3dCamGroup', 'camIso', 'camFront', 'camTop', 'camReset', 'tr3dOverlayBar', 'showFlux3d', 'np', 'ns', 'supply-mode', 'vp', 'reset-tr']) {
  assert.ok(trHtml.includes(`id="${id}"`), `transformers.html must contain id="${id}"`);
  checks++;
}


/* === Stage 11.7: motors-generators.html (360° 3D + 2D end-on cross-section) === */
loadScript('models/electromagnetism.js', ctx);
loadScript('motors-generators-3d.js', ctx);
const S7B = ctx.OSCElectromagnetism;
const MG3D = ctx.OSCMotorsGenerators3D;
assert.ok(S7B && typeof S7B.machine === 'function' && typeof S7B.motorStep === 'function', 'OSCElectromagnetism must be loaded');
assert.ok(MG3D && typeof MG3D.buildCamera === 'function' && typeof MG3D.wrapYaw === 'function', 'OSCMotorsGenerators3D must be loaded');
checks += 2;

/* 24. Actual models/electromagnetism.js machine() & motorStep() verification across all 3 modes */
const mgMotor90Fwd = S7B.machine('motor', 90, 0.5, 20, 0.01, 2, 1);
near(mgMotor90Fwd.torque, 0.2, 1e-12, 'DC motor 90° forward torque = 0.2 N·m');
near(mgMotor90Fwd.coilCurrent, -2, 1e-12, 'DC motor 90° forward coilCurrent = -2 A');
assert.equal(mgMotor90Fwd.terminal, null, 'DC motor terminal EMF must be null');
const mgMotor90Rev = S7B.machine('motor', 90, 0.5, 20, 0.01, 2, -1);
near(mgMotor90Rev.torque, -0.2, 1e-12, 'DC motor 90° reversed torque = -0.2 N·m');
for (const deadDeg of [0, 180]) {
  const dead = S7B.machine('motor', deadDeg, 0.5, 20, 0.01, 2, 1);
  assert.equal(dead.contact, 0, `DC motor dead point ${deadDeg}° must have contact=0`);
  near(dead.coilCurrent, 0, 1e-12, `DC motor dead point ${deadDeg}° must have coilCurrent=0`);
  near(dead.torque, 0, 1e-12, `DC motor dead point ${deadDeg}° must have torque=0`);
  const stall = S7B.motorStep(deadDeg, 0, 0.5, 20, 0.01, 2, 1, 0.016);
  assert.equal(stall.stalled, true, `DC motor at rest at ${deadDeg}° must stall`);
  checks += 2;
}
const mgMotorRun = S7B.motorStep(45, 0, 0.5, 20, 0.01, 2, 1, 0.016);
assert.equal(mgMotorRun.stalled, false, 'DC motor at 45° must accelerate (not stall)');
assert.ok(mgMotorRun.speed > 0, 'DC motor at 45° forward must gain positive angular speed');
checks += 3;

const mgAc90 = S7B.machine('ac', 90, 0.5, 20, 0.01, 2, 10);
const mgAc270 = S7B.machine('ac', 270, 0.5, 20, 0.01, 2, 10);
near(mgAc90.terminal, 1.0, 1e-12, 'AC generator 90° terminal EMF = +1.0 V');
near(mgAc270.terminal, -1.0, 1e-12, 'AC generator 270° terminal EMF = -1.0 V');
near(mgAc90.coilCurrent, 0, 1e-12, 'AC generator open-circuit coilCurrent = 0');
near(mgAc90.flux, 0, 1e-12, 'AC generator 90° flux = 0');

const mgDc90 = S7B.machine('dc', 90, 0.5, 20, 0.01, 2, 10);
const mgDc270 = S7B.machine('dc', 270, 0.5, 20, 0.01, 2, 10);
const mgDc270Neg = S7B.machine('dc', 270, 0.5, 20, 0.01, 2, -10);
const mgDc180 = S7B.machine('dc', 180, 0.5, 20, 0.01, 2, 10);
near(mgDc90.terminal, 1.0, 1e-12, 'DC generator 90° terminal EMF = +1.0 V');
near(mgDc270.terminal, 1.0, 1e-12, 'DC generator 270° rectified terminal EMF = +1.0 V');
near(mgDc270Neg.terminal, -1.0, 1e-12, 'DC generator 270° negative omega terminal EMF = -1.0 V');
assert.equal(mgDc180.contact, 0, 'DC generator 180° brushes must be open');
near(mgDc180.terminal, 0, 1e-12, 'DC generator 180° terminal EMF = 0');
near(mgDc90.coilCurrent, 0, 1e-12, 'DC generator open-circuit coilCurrent = 0');
checks++;

/* 25. Clarification A: Full 24-yaw (0..345° in 15° steps) x 5°-pitch + exact boundary sampling grid */
const mgYawsDeg = Array.from({ length: 24 }, (_, i) => i * 15);
const mgPitches = [];
for (let deg = -70; deg <= 90; deg += 5) {
  const rad = deg * D.DEG;
  if (rad >= -1.25 && rad <= Math.PI / 2) mgPitches.push(rad);
}
for (const exact of [-1.25, 0, 1.25 - 1e-4, 1.25, 1.25 + 1e-4, Math.PI / 2]) {
  mgPitches.push(exact);
}
for (const yawDeg of mgYawsDeg) {
  const yRad = yawDeg * D.DEG;
  /* Continuity across pitch = 1.25 */
  const cBelow = MG3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: 1.25 - 1e-4 });
  const cAt = MG3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: 1.25 });
  const cAbove = MG3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: 1.25 + 1e-4 });
  for (let i = 0; i < 3; i++) {
    near(cAbove.right[i], cAt.right[i], 2e-4, `MG3D right[${i}] continuity above 1.25 at yaw=${yawDeg}`);
    near(cAbove.up[i], cAt.up[i], 2e-4, `MG3D up[${i}] continuity above 1.25 at yaw=${yawDeg}`);
    near(cAbove.w[i], cAt.w[i], 2e-4, `MG3D w[${i}] continuity above 1.25 at yaw=${yawDeg}`);
    near(cBelow.w[i], cAt.w[i], 2e-4, `MG3D w[${i}] continuity below 1.25 at yaw=${yawDeg}`);
  }
  /* Full yaw x pitch grid orthonormality and right-handedness */
  for (const pVal of mgPitches) {
    const camM = MG3D.buildCamera({ preset: 'custom', yaw: yRad, pitch: pVal });
    near(camM.pitch, pVal, 1e-12, `MG3D pitch preserved (${pVal}) at yaw=${yawDeg}`);
    near(D.len(camM.right), 1, 1e-12, `MG3D |right|=1 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.len(camM.up), 1, 1e-12, `MG3D |up|=1 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.len(camM.w), 1, 1e-12, `MG3D |w|=1 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.dot(camM.right, camM.up), 0, 1e-12, `MG3D right.up=0 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.dot(camM.right, camM.w), 0, 1e-12, `MG3D right.w=0 at yaw=${yawDeg}, pitch=${pVal}`);
    near(D.dot(camM.up, camM.w), 0, 1e-12, `MG3D up.w=0 at yaw=${yawDeg}, pitch=${pVal}`);
    const rxu = D.cross(camM.right, camM.up);
    near(rxu[0], camM.w[0], 1e-12, `MG3D (r x u)_x at yaw=${yawDeg}, pitch=${pVal}`);
    near(rxu[1], camM.w[1], 1e-12, `MG3D (r x u)_y at yaw=${yawDeg}, pitch=${pVal}`);
    near(rxu[2], camM.w[2], 1e-12, `MG3D (r x u)_z at yaw=${yawDeg}, pitch=${pVal}`);
  }
}
/* Continuity across +/-pi yaw wraparound */
const wrapNeg = MG3D.buildCamera({ preset: 'custom', yaw: Math.PI - 1e-4, pitch: 0.24 });
const wrapPos = MG3D.buildCamera({ preset: 'custom', yaw: Math.PI + 1e-4, pitch: 0.24 });
assert.ok(wrapNeg.yaw > 3.14 && wrapPos.yaw < -3.14, 'wrapYaw must cross from +pi to -pi cleanly');
for (let i = 0; i < 3; i++) {
  near(wrapNeg.right[i], wrapPos.right[i], 3e-4, `MG3D wraparound right[${i}] continuous across +/-pi`);
  near(wrapNeg.up[i], wrapPos.up[i], 3e-4, `MG3D wraparound up[${i}] continuous across +/-pi`);
  near(wrapNeg.w[i], wrapPos.w[i], 3e-4, `MG3D wraparound w[${i}] continuous across +/-pi`);
}
near(D.createCamera({ pitch: Math.PI / 2 }).pitch, 1.25, 1e-12, 'Shared lab-3d.js pitch clamp must remain 1.25');
checks++;

/* 26. Static hygiene for Stage 11.7 motors-generators.html, motors-generators.js & motors-generators-3d.js */
const mgHtml = readFileSync('motors-generators.html', 'utf8');
const mgJs = readFileSync('motors-generators.js', 'utf8');
const mg3dJs = readFileSync('motors-generators-3d.js', 'utf8');
assert.ok(
  mgHtml.includes('<meta name="viewport" content="width=device-width,initial-scale=1">'),
  'motors-generators.html must preserve pinch-to-zoom viewport meta'
);
const strippedMgHtml = mgHtml
  .replace(/<meta property="og:image:alt"[^>]*>/g, '')
  .replace(/<meta name="twitter:image:alt"[^>]*>/g, '');
assert.ok(!strippedMgHtml.includes('—'), 'motors-generators.html must have zero visible em dashes');
assert.ok(!mgJs.includes('—'), 'motors-generators.js must have zero em dashes');
assert.ok(!mg3dJs.includes('—'), 'motors-generators-3d.js must have zero em dashes');
assert.ok(!/getContext\s*\(\s*['"]webgl/i.test(mg3dJs), 'Stage 11.7 must not require WebGL');
assert.ok(!/requestAnimationFrame/.test(mg3dJs), 'motors-generators-3d.js must have 0 requestAnimationFrame');
assert.ok(!/touchstart|touchmove/.test(mgJs), 'motors-generators.js must remove legacy touchstart/touchmove listeners');
assert.ok(!/label,a,svg\{touch-action:manipulation\}/.test(mgHtml), 'motors-generators.html must remove global svg from touch-action:manipulation');
assert.ok(mgHtml.includes('#rings.s7-3d-active{touch-action:pinch-zoom'), 'motors-generators.html must scope touch-action:pinch-zoom to #rings.s7-3d-active');
checks += 9;

for (const id of ['rings', 'view3d', 'view2d', 'mg3dCamGroup', 'camIso', 'camEnd', 'camTop', 'camContacts', 'reset-view', 'rings-kb-hint', 'play', 'nudge', 'playback', 'waveforms', 'machine-status', 'angle', 'field', 'turns', 'coil-area', 'current', 'polarity', 'omega']) {
  assert.ok(mgHtml.includes(`id="${id}"`), `motors-generators.html must contain id="${id}"`);
  checks++;
}

/* 27. Stage 15 Batch 15E: Contacts preset, 3D Top-view Lorentz force markers, WCAG contrast, 2D F-vs-A/B clearance, 2D AC non-crossing brushes, DC generator fixed reference brushes */
const mgCamContacts = MG3D.buildCamera({ preset: 'contacts' });
near(mgCamContacts.target[0], 0, 1e-12, 'Contacts preset target[0] = 0');
near(mgCamContacts.target[1], 0, 1e-12, 'Contacts preset target[1] = 0');
near(mgCamContacts.target[2], 0.72, 1e-12, 'Contacts preset target[2] = 0.72');
near(D.len(mgCamContacts.right), 1, 1e-12, 'Contacts preset |right| = 1');
near(D.len(mgCamContacts.up), 1, 1e-12, 'Contacts preset |up| = 1');
near(D.len(mgCamContacts.w), 1, 1e-12, 'Contacts preset |w| = 1');
checks += 6;

/* COL_OPEN WCAG AA contrast check (>= 4.5:1 on #ffffff) */
const colOpenMatch = mg3dJs.match(/const COL_OPEN = '(#[0-9a-fA-F]{6})'/);
assert.ok(colOpenMatch, 'motors-generators-3d.js must declare COL_OPEN hex color');
const hexLum = h => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const colOpenContrast = (1.05) / (hexLum(colOpenMatch[1]) + 0.05);
assert.ok(colOpenContrast >= 4.5, `COL_OPEN (${colOpenMatch[1]}) contrast on #ffffff must be >= 4.5:1, got ${colOpenContrast.toFixed(2)}`);
checks += 2;

/* 3D Top-view Lorentz force dot/cross markers for forward and reversed polarity */
for (const pol of [1, -1]) {
  const st = S7B.machine('motor', 90, 0.5, 20, 0.01, 2, pol);
  const fakeSvg = { innerHTML: '' };
  MG3D.render3D(fakeSvg, { mode: 'motor', state: st, field: 0.5, turns: 20, area: 0.01, phase: 90, currentVal: 2, polarity: pol, omega: pol }, { preset: 'top' });
  const expectA = pol === 1 ? 'data-mg-force="A" data-mg-force-dir="down" data-mg-force-view="top-marker" data-mg-force-symbol="in"' : 'data-mg-force="A" data-mg-force-dir="up" data-mg-force-view="top-marker" data-mg-force-symbol="out"';
  const expectB = pol === 1 ? 'data-mg-force="B" data-mg-force-dir="up" data-mg-force-view="top-marker" data-mg-force-symbol="out"' : 'data-mg-force="B" data-mg-force-dir="down" data-mg-force-view="top-marker" data-mg-force-symbol="in"';
  assert.ok(fakeSvg.innerHTML.includes(expectA), `Top-view side A Lorentz marker mismatch for pol=${pol}`);
  assert.ok(fakeSvg.innerHTML.includes(expectB), `Top-view side B Lorentz marker mismatch for pol=${pol}`);
  checks += 2;
}

/* DC generator fixed reference brushes (left +, right -) for both omega > 0 and omega < 0 */
for (const om of [10, -10]) {
  const stDc = S7B.machine('dc', 270, 0.5, 20, 0.01, 2, om);
  const svg3 = { innerHTML: '' };
  MG3D.render3D(svg3, { mode: 'dc', state: stDc, field: 0.5, turns: 20, area: 0.01, phase: 270, currentVal: 2, polarity: 1, omega: om }, { preset: 'iso' });
  assert.ok(svg3.innerHTML.includes('Brush (+) touches coil end B'), `DC 3D omega=${om} must keep left + brush fixed on coil end B at 270°`);
  const svg2 = { innerHTML: '' };
  MG3D.render2D(svg2, { mode: 'dc', state: stDc, field: 0.5, turns: 20, area: 0.01, phase: 270, currentVal: 2, polarity: 1, omega: om });
  assert.ok(svg2.innerHTML.includes('Brush (+) touches coil end B'), `DC 2D omega=${om} must keep left + brush fixed on coil end B at 270°`);
  assert.ok(svg2.innerHTML.includes('data-mg2d-comm-label="A"') && svg2.innerHTML.includes('data-mg2d-comm-label="B"'), 'DC 2D must label rotating commutator halves A and B');
  checks += 3;
}

/* 1,512-case 3D callout sweep (3 modes x 6 angles x 12 yaws x 7 pitches) + 18 contacts preset checks */
const mgSweepYaws = Array.from({ length: 12 }, (_, i) => -Math.PI + (i + 1) * Math.PI / 6);
const mgSweepPitches = [-1.25, -0.75, -0.25, 0.08, 0.24, 0.9, Math.PI / 2];
for (const mName of ['motor', 'ac', 'dc']) {
  for (const ph of [0, 45, 90, 135, 180, 270]) {
    const om = mName === 'motor' ? 1 : 10;
    const st = S7B.machine(mName, ph, 0.5, 20, 0.01, 2, om);
    const cached = { mode: mName, state: st, field: 0.5, turns: 20, area: 0.01, phase: ph, currentVal: 2, polarity: 1, omega: om };
    for (const yw of mgSweepYaws) {
      for (const pt of mgSweepPitches) {
        const fakeSvg = { innerHTML: '' };
        MG3D.render3D(fakeSvg, cached, { preset: 'custom', yaw: yw, pitch: pt });
        assert.ok(fakeSvg.innerHTML.includes('data-mg-leader-crossings="0"'), `3D leader crossing at ${mName} ${ph}°`);
        assert.ok(fakeSvg.innerHTML.includes('data-mg-col-overflow="false"'), `3D col overflow at ${mName} ${ph}°`);
      }
    }
    const fakeC = { innerHTML: '' };
    const outC = MG3D.render3D(fakeC, cached, { preset: 'contacts' });
    assert.ok(fakeC.innerHTML.includes('data-mg-leader-crossings="0"') && fakeC.innerHTML.includes('data-mg-col-overflow="false"'), `Contacts view callouts clean for ${mName} ${ph}°`);
    assert.ok(outC.bounds.minX > 48 && outC.bounds.maxX < 474, `Contacts view apparatus bounds clear of label columns for ${mName} ${ph}°`);
    checks += 2;
  }
}


/* F15E-1 regression: default DC motor 3D force-arrow projected length >= 18 px (within 18-26 px) in 3/4 and End-on views */
const mgDefMotorSt = S7B.machine('motor', 45, 0.5, 20, 0.01, 2, 10);
const mgDefMotorCached = { mode: 'motor', state: mgDefMotorSt, field: 0.5, turns: 20, area: 0.01, phase: 45, currentVal: 2, polarity: 1, omega: 10 };
for (const presetName of ['iso', 'end']) {
  const fakeSvg = { innerHTML: '' };
  MG3D.render3D(fakeSvg, mgDefMotorCached, { preset: presetName });
  const forceGroups = [...fakeSvg.innerHTML.matchAll(/<g data-mg-force="([AB])"[^>]*data-mg-force-view="arrow">.*?<\/g>/g)];
  assert.equal(forceGroups.length, 2, `Default ${presetName} view must render 2 3D force arrows`);
  for (const fg of forceGroups) {
    const lineM = fg[0].match(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/);
    const polyM = fg[0].match(/<polygon points="([\d.-]+),([\d.-]+) /);
    assert.ok(lineM && polyM, `3D force arrow ${fg[1]} in ${presetName} must include shaft line and arrowhead polygon`);
    const projLen = Math.hypot(parseFloat(polyM[1]) - parseFloat(lineM[1]), parseFloat(polyM[2]) - parseFloat(lineM[2]));
    assert.ok(projLen >= 18 && projLen <= 26, `Default ${presetName} side ${fg[1]} projected force arrow length must be 18-26 px, got ${projLen.toFixed(2)} px`);
    checks += 2;
  }
  checks++;
}

/* F15E-2 regression: direct brush-anchor geometric assertion in all 3 modes (including motor reversed & DC omega < 0) across iso, end, top, and contacts presets */
const brushCases = [
  { mode: 'motor', phase: 45, polarity: 1, omega: 10 },
  { mode: 'motor', phase: 45, polarity: -1, omega: -10 },
  { mode: 'ac', phase: 90, polarity: 1, omega: 10 },
  { mode: 'dc', phase: 270, polarity: 1, omega: 10 },
  { mode: 'dc', phase: 270, polarity: 1, omega: -10 }
];
for (const bc of brushCases) {
  const st = S7B.machine(bc.mode, bc.phase, 0.5, 20, 0.01, 2, bc.omega);
  const cached = { mode: bc.mode, state: st, field: 0.5, turns: 20, area: 0.01, phase: bc.phase, currentVal: 2, polarity: bc.polarity, omega: bc.omega };
  for (const presetName of ['iso', 'end', 'top', 'contacts']) {
    const fakeSvg = { innerHTML: '' };
    MG3D.render3D(fakeSvg, cached, { preset: presetName });
    const leaderEnds = [...fakeSvg.innerHTML.matchAll(/<path d="M[\d.-]+ [\d.-]+ L([\d.-]+) ([\d.-]+)"[^>]*stroke-dasharray="3 2"/g)]
      .map(m => [parseFloat(m[1]), parseFloat(m[2])]);
    for (const kind of ['pos', 'neg']) {
      const lblM = fakeSvg.innerHTML.match(new RegExp(`data-mg-label="brush-${kind}"[^>]*data-mg-anchor-x="([\\d.-]+)"[^>]*data-mg-anchor-y="([\\d.-]+)"`));
      assert.ok(lblM, `Missing brush-${kind} anchor attributes for ${bc.mode} ${presetName}`);
      const ax = parseFloat(lblM[1]), ay = parseFloat(lblM[2]);
      const hasMatchingLeader = leaderEnds.some(([lx, ly]) => Math.hypot(lx - ax, ly - ay) <= 0.25);
      assert.ok(hasMatchingLeader, `brush-${kind} leader must terminate at (${ax},${ay}) in ${bc.mode} ${presetName}`);
      const polyMatches = [...fakeSvg.innerHTML.matchAll(new RegExp(`<polygon points="([^"]+)"[^>]*data-mg-brush-block="${kind}"`, 'g'))];
      assert.ok(polyMatches.length >= 1, `Visible brush-${kind} block polygons must exist in ${bc.mode} ${presetName}`);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const pm of polyMatches) {
        for (const pair of pm[1].trim().split(/\s+/)) {
          const [px, py] = pair.split(',').map(Number);
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
      }
      assert.ok(ax >= minX - 1.0 && ax <= maxX + 1.0 && ay >= minY - 1.0 && ay <= maxY + 1.0,
        `brush-${kind} anchor (${ax},${ay}) outside visible brush block [${minX.toFixed(1)},${maxX.toFixed(1)}]x[${minY.toFixed(1)},${maxY.toFixed(1)}] in ${bc.mode} (pol=${bc.polarity}, om=${bc.omega}) ${presetName}`);
      checks += 4;
    }
  }
}

/* F15E-5 regression: deterministic 0°-359° 2D force-label vs A/B side-label clearance sweep (forward & reversed polarity) */
let min2dForceClearance = Infinity;
let active2dAnglesChecked = 0;
for (const pol of [1, -1]) {
  for (let ang = 0; ang < 360; ang++) {
    const st = S7B.machine('motor', ang, 0.5, 20, 0.01, 2, pol);
    const svg2 = { innerHTML: '' };
    MG3D.render2D(svg2, { mode: 'motor', state: st, field: 0.5, turns: 20, area: 0.01, phase: ang, currentVal: 2, polarity: pol, omega: pol });
    const fLabels = [...svg2.innerHTML.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" text-anchor="(start|end|middle)"[^>]*data-mg2d-force-label="([AB])">F<\/text>/g)]
      .map(m => {
        const x = parseFloat(m[1]), y = parseFloat(m[2]), anc = m[3];
        const cx = anc === 'start' ? x + 4 : anc === 'end' ? x - 4 : x;
        const cy = y - 3.5;
        return { side: m[4], cx, cy, x0: cx - 5, x1: cx + 5, y0: cy - 6, y1: cy + 6 };
      });
    const sLabels = [...svg2.innerHTML.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" text-anchor="middle"[^>]*data-mg2d-side-label="([AB])">[AB]<\/text>/g)]
      .map(m => {
        const cx = parseFloat(m[1]), cy = parseFloat(m[2]) - 4;
        return { side: m[3], cx, cy, x0: cx - 5.5, x1: cx + 5.5, y0: cy - 6.5, y1: cy + 6.5 };
      });
    assert.equal(sLabels.length, 2, `2D motor at ${ang}° (pol=${pol}) must render 2 coil-side labels`);
    if (ang === 0 || ang === 180) {
      assert.equal(fLabels.length, 0, `2D motor dead-point ${ang}° (pol=${pol}) must omit inactive F labels`);
    } else {
      assert.equal(fLabels.length, 2, `2D motor active angle ${ang}° (pol=${pol}) must render 2 F labels`);
      for (const fl of fLabels) {
        for (const sl of sLabels) {
          const dist = Math.hypot(fl.cx - sl.cx, fl.cy - sl.cy);
          if (dist < min2dForceClearance) min2dForceClearance = dist;
          const overlaps = fl.x0 < sl.x1 && fl.x1 > sl.x0 && fl.y0 < sl.y1 && fl.y1 > sl.y0;
          assert.equal(overlaps, false, `2D F(${fl.side}) overlaps side(${sl.side}) at ${ang}° pol=${pol} (dist=${dist.toFixed(1)} px)`);
        }
      }
      const fPairOverlap = fLabels[0].x0 < fLabels[1].x1 && fLabels[0].x1 > fLabels[1].x0 && fLabels[0].y0 < fLabels[1].y1 && fLabels[0].y1 > fLabels[1].y0;
      assert.equal(fPairOverlap, false, `2D F(A) and F(B) overlap at ${ang}° pol=${pol}`);
      active2dAnglesChecked++;
    }
    checks += 2;
  }
}
assert.equal(active2dAnglesChecked, 716, '2D motor sweep must verify all 358 active angles for both polarities (716 cases)');
assert.ok(min2dForceClearance >= 18, `Minimum 2D F-vs-A/B center clearance across 0°-359° must be >= 18 px, got ${min2dForceClearance.toFixed(2)} px`);
checks += 2;

console.log(`PASS stage11-models: ${checks} assertions passed.`);
