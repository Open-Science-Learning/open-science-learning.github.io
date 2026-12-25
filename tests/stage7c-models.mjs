import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const window = {};
runInNewContext(await readFile(new URL('../models/thermal.js', import.meta.url), 'utf8'), { window });
runInNewContext(await readFile(new URL('../models/electromagnetism.js', import.meta.url), 'utf8'), { window });
const m = { ...window.OSCThermal, ...window.OSCElectromagnetism };

let checks = 0;
function near(actual, expected, label) {
  const tol = Math.max(1e-9, Math.abs(expected) * 1e-6);
  assert.ok(Math.abs(actual - expected) <= tol, `${label}: got ${actual}, expected ${expected} (tol ${tol})`);
  checks++;
}

// 1. Conduction reference and boundary tests
const cRef = m.conduction(2, 0.01, 0.02, 320, 300);
near(cRef.heatRate, 20, 'conduction reference heat rate');
near(cRef.heatFlux, 2000, 'conduction reference heat flux');
near(cRef.thermalResistance, 1, 'conduction reference thermal resistance');
near(cRef.temperatureAt(0), 320, 'conduction T(0)');
near(cRef.temperatureAt(0.01), 310, 'conduction T(L/2)');
near(cRef.temperatureAt(0.02), 300, 'conduction T(L)');
assert.equal(cRef.direction, 1);

const cRev = m.conduction(2, 0.01, 0.02, 300, 320);
near(cRev.heatRate, -20, 'conduction reversed sign');
assert.equal(cRev.direction, -1);

const cZero = m.conduction(50, 0.05, 0.1, 350, 350);
near(cZero.heatRate, 0, 'conduction zero temperature difference');
assert.equal(cZero.direction, 0);

// 2. Convection reference, exponential cooling/heating, and buoyancy state
const vRef = m.convection(10, 0.1, 320, 300, 100, 100, 'bottom');
near(vRef.initialHeatRate, 20, 'convection reference initial heat rate');
near(vRef.tau, 100, 'convection reference time constant');
near(vRef.fluidTempAtTime, 320 - 20 * Math.exp(-1), 'convection T_f(tau)');
near(vRef.heatRateAtTime, 20 * Math.exp(-1), 'convection Qdot(tau)');
near(vRef.cumulativeEnergy, 100 * 20 * (1 - Math.exp(-1)), 'convection energy(tau)');
assert.equal(vRef.circulation, 'circulating');

const vTopHeat = m.convection(10, 0.1, 340, 300, 500, 0, 'top');
assert.equal(vTopHeat.circulation, 'stratified');

const vTopCool = m.convection(10, 0.1, 280, 300, 500, 0, 'top');
assert.equal(vTopCool.circulation, 'circulating');

const vZero = m.convection(10, 0.1, 300, 300, 500, 50, 'bottom');
near(vZero.initialHeatRate, 0, 'convection zero deltaT');
assert.equal(vZero.circulation, 'none');

// 3. Radiation reference, zero emissivity, reversal, kelvin conversion
const SIGMA = 5.670374419e-8;
const rRef = m.radiation(1, 0.1, 400, 300);
near(rRef.netHeatRate, 99.2315523325, 'radiation reference 400/300 K');
near(rRef.emitted, SIGMA * 0.1 * 400 ** 4, 'radiation emitted');
near(rRef.absorbed, SIGMA * 0.1 * 300 ** 4, 'radiation absorbed');
assert.equal(rRef.direction, 1);

const rZeroEps = m.radiation(0, 0.5, 600, 300);
near(rZeroEps.netHeatRate, 0, 'radiation zero emissivity');
assert.equal(rZeroEps.direction, 0);

const rRev = m.radiation(0.8, 0.2, 260, 350);
near(rRev.netHeatRate, 0.8 * SIGMA * 0.2 * (260 ** 4 - 350 ** 4), 'radiation reversed net heat');
assert.equal(rRev.direction, -1);

near(m.celsiusToKelvin(0), 273.15, '0 C to K');
near(m.kelvinToCelsius(373.15), 100, '373.15 K to C');

// 4. Transformer reference, step-down, equal turns, open load, frequency/flux, DC steady-state
const tRef = m.transformer('ac', 100, 200, 6, 50, 24);
near(tRef.vsRms, 12, 'transformer ref Vs');
near(tRef.isRms, 0.5, 'transformer ref Is');
near(tRef.ipRms, 1, 'transformer ref Ip');
near(tRef.powerSecondary, 6, 'transformer ref Ps');
near(tRef.powerPrimary, 6, 'transformer ref Pp');
near(tRef.vpPeak, 6 * Math.SQRT2, 'transformer ref Vp peak');
near(tRef.vsPeak, 12 * Math.SQRT2, 'transformer ref Vs peak');
near(tRef.fluxMax, (6 * Math.SQRT2) / (2 * Math.PI * 50 * 100), 'transformer ref flux amplitude');
assert.equal(tRef.type, 'step-up');

const tDoubleFreq = m.transformer('ac', 100, 200, 6, 100, 24);
near(tDoubleFreq.vsRms, 12, 'doubling frequency leaves Vs unchanged');
near(tDoubleFreq.fluxMax, tRef.fluxMax / 2, 'doubling frequency halves flux amplitude');

const tDown = m.transformer('ac', 400, 100, 12, 50, 30);
near(tDown.vsRms, 3, 'step-down Vs');
near(tDown.isRms, 0.1, 'step-down Is');
near(tDown.ipRms, 0.025, 'step-down Ip');
near(tDown.powerPrimary, tDown.powerSecondary, 'step-down power conservation');
assert.equal(tDown.type, 'step-down');

const tIso = m.transformer('ac', 200, 200, 10, 60, 100);
near(tIso.vsRms, 10, 'isolation Vs');
assert.equal(tIso.type, 'isolation');

const tOpen = m.transformer('ac', 100, 200, 6, 50, null);
near(tOpen.vsRms, 12, 'open-load Vs');
near(tOpen.isRms, 0, 'open-load Is');
near(tOpen.ipRms, 0, 'open-load Ip');
near(tOpen.powerSecondary, 0, 'open-load power');

const tDc = m.transformer('dc', 100, 200, 6, 0, 24);
near(tDc.vsRms, 0, 'DC steady-state Vs = 0');
near(tDc.isRms, 0, 'DC steady-state Is = 0');
assert.equal(tDc.ipRms, null, 'DC ideal primary current undefined without winding resistance');
assert.equal(tDc.fluxState, 'constant');

// Waveform quadrature check
const w0 = m.transformerWave(0, tRef);
near(w0.vp, tRef.vpPeak, 'wave at 0 rad Vp peak');
near(w0.flux, 0, 'wave at 0 rad flux zero');
const wHalfPi = m.transformerWave(Math.PI / 2, tRef);
near(wHalfPi.vp, 0, 'wave at pi/2 rad Vp zero');
near(wHalfPi.flux, tRef.fluxMax, 'wave at pi/2 rad flux max');

// Invalid input rejections
assert.throws(() => m.conduction(0, 0.01, 0.02, 320, 300), { name: 'RangeError' });
assert.throws(() => m.conduction(2, 0.01, 0.02, NaN, 300), { name: 'RangeError' });
assert.throws(() => m.convection(10, 0.1, 320, 300, 50, 0, 'bottom'), { name: 'RangeError' });
assert.throws(() => m.radiation(1.2, 0.1, 400, 300), { name: 'RangeError' });
assert.throws(() => m.transformer('ac', 100, 200, 6, 0, 24), { name: 'RangeError' });
assert.throws(() => m.transformer('ac', 100, 200, 6, 50, 5), { name: 'RangeError' });

console.log(`Stage 7C: ${checks} numerical comparisons passed, plus boundary, DC steady-state and invalid-input assertions.`);
