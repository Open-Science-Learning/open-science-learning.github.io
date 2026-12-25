/* Domain scientific models: Electromagnetism (motors, generators, transformers). SI units. */
((root) => {
  'use strict';

  const SQRT2 = Math.SQRT2;

  function requireFiniteRange(name, value, min, max) {
    if (!(Number.isFinite(value) && value >= min && value <= max)) {
      throw new RangeError(`${name} must be finite and within [${min}, ${max}].`);
    }
  }

  function machine(mode, degrees, field, turns, area, current, omega) {
    const phase = ((degrees % 360) + 360) % 360;
    const theta = phase * Math.PI / 180;
    const half = phase === 0 || phase === 180 ? 0 : phase < 180 ? 1 : -1;
    const sine = half ? Math.sin(theta) : 0;
    const direction = omega < 0 ? -1 : 1;
    const flux = turns * field * area * Math.cos(theta);
    const emf = turns * field * area * omega * sine;
    const motor = mode === 'motor';
    const contact = mode === 'ac' ? 1 : half;
    const coilCurrent = motor ? -contact * direction * current : 0;
    const torque = -turns * coilCurrent * field * area * sine;
    return { flux, emf, terminal: motor ? null : contact * emf, torque, coilCurrent, contact };
  }

  function motorStep(degrees, speed, field, turns, area, current, polarity, dt, inertia = 0.008, damping = 0.025) {
    const dir = polarity < 0 ? -1 : 1;
    let deg = ((degrees % 360) + 360) % 360;
    let v = Number.isFinite(speed) ? speed : 0;
    const initial = machine('motor', deg, field, turns, area, current, dir);
    if (Math.abs(initial.torque) < 1e-12 && Math.abs(v) < 1e-9) {
      return { degrees: deg, speed: 0, torque: 0, stalled: true };
    }
    const step = Math.max(0, Math.min(0.05, Number(dt) || 0));
    const substeps = 4;
    const h = step / substeps;
    let lastTorque = initial.torque;
    for (let i = 0; i < substeps; i++) {
      const state = machine('motor', deg, field, turns, area, current, dir);
      lastTorque = state.torque;
      const alpha = (state.torque - damping * v) / inertia;
      v += alpha * h;
      deg = ((deg + v * h * 180 / Math.PI) % 360 + 360) % 360;
    }
    if ((current === 0 || field === 0) && Math.abs(v) < 0.02) v = 0;
    return { degrees: deg, speed: v, torque: lastTorque, stalled: false };
  }

  function generatorLoad(terminalEmf, resistance) {
    if (resistance === null || resistance === undefined || !Number.isFinite(resistance) || resistance <= 0) {
      return { mode: 'open', current: 0, power: 0, resistance: Infinity };
    }
    const emf = Number.isFinite(terminalEmf) ? terminalEmf : 0;
    const current = emf / resistance;
    return { mode: 'loaded', current, power: emf * current, resistance };
  }

  function transformer(mode, np, ns, vpRms, frequency, loadResistance) {
    if (mode !== 'ac' && mode !== 'dc') {
      throw new RangeError('Transformer mode must be "ac" or "dc".');
    }
    requireFiniteRange('Primary turns N_p', np, 10, 1000);
    requireFiniteRange('Secondary turns N_s', ns, 10, 1000);
    requireFiniteRange('Primary RMS voltage V_p', vpRms, 0, 24);
    const isOpen = loadResistance === null || loadResistance === undefined || loadResistance === 'open';
    if (!isOpen) {
      requireFiniteRange('Load resistance R', loadResistance, 10, 1000);
    }

    const turnsRatio = ns / np;
    const type = ns > np ? 'step-up' : ns < np ? 'step-down' : 'isolation';

    if (mode === 'dc') {
      return {
        mode: 'dc',
        turnsRatio,
        type,
        isOpen,
        vpRms,
        vpPeak: vpRms,
        vsRms: 0,
        vsPeak: 0,
        isRms: 0,
        isPeak: 0,
        ipRms: null,
        ipPeak: null,
        powerSecondary: 0,
        powerPrimary: null,
        fluxMax: null,
        fluxState: vpRms > 0 ? 'constant' : 'zero'
      };
    }

    requireFiniteRange('Frequency f', frequency, 1, 100);
    const vsRms = vpRms * turnsRatio;
    const vpPeak = vpRms * SQRT2;
    const vsPeak = vsRms * SQRT2;
    const fluxMax = vpPeak / (2 * Math.PI * frequency * np);
    const isRms = isOpen ? 0 : vsRms / loadResistance;
    const isPeak = isRms * SQRT2;
    const ipRms = isRms * turnsRatio;
    const ipPeak = ipRms * SQRT2;
    const powerSecondary = vsRms * isRms;
    const powerPrimary = vpRms * ipRms;

    return {
      mode: 'ac',
      turnsRatio,
      type,
      isOpen,
      vpRms,
      vpPeak,
      vsRms,
      vsPeak,
      isRms,
      isPeak,
      ipRms,
      ipPeak,
      powerSecondary,
      powerPrimary,
      fluxMax,
      fluxState: vpRms > 0 ? 'alternating' : 'zero'
    };
  }

  function transformerWave(phaseRad, state) {
    if (!Number.isFinite(phaseRad)) throw new RangeError('Phase must be finite.');
    if (state.mode === 'dc') {
      return { vp: state.vpRms, vs: 0, flux: state.vpRms > 0 ? 1 : 0, ip: 0, is: 0 };
    }
    const c = Math.cos(phaseRad);
    const s = Math.sin(phaseRad);
    return {
      vp: state.vpPeak * c,
      vs: state.vsPeak * c,
      flux: state.fluxMax * s,
      ip: state.ipPeak * c,
      is: state.isPeak * c
    };
  }

  const api = Object.freeze({
    machine,
    motorStep,
    generatorLoad,
    transformer,
    transformerWave
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCElectromagnetism = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCElectromagnetism = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
