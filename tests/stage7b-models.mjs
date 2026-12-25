import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const window = {};
for (const rel of ['../models/mechanics.js', '../models/measurement.js', '../models/electromagnetism.js']) {
  runInNewContext(await readFile(new URL(rel, import.meta.url), 'utf8'), { window });
}
const { quantise, measurements, statistics, propagation, gradients } = window.OSCMeasurement;
const { buoyancy } = window.OSCMechanics;
const { machine } = window.OSCElectromagnetism;
let assertions = 0;
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= Math.max(1e-9, Math.abs(expected) * 1e-6), `${actual} differs from ${expected}`);
  assertions++;
}
const rangeError = { name: 'RangeError' };

near(quantise(12.34, 0.1), 12.3);
near(quantise(12.35, 0.1), 12.4);
near(quantise(-12.35, 0.1), -12.4);
near(quantise(12.345, 0.01), 12.35);
const stats = statistics([9, 10, 11]);
near(stats.mean, 10);
near(stats.sd, 1);
near(stats.sem, 0.5773502691896258);
for (const count of [2, 100]) {
  const original = measurements(count, 40, 0, 1.3, 761);
  assert.equal(original.length, count);
  assert.deepEqual(original, measurements(count, 40, 0, 1.3, 761));
  assert.notDeepEqual(original, measurements(count, 40, 0, 1.3, 762));
  const shifted = statistics(measurements(count, 40, 2, 1.3, 761));
  near(shifted.mean, statistics(original).mean + 2);
  near(shifted.sd, statistics(original).sd);
}
assert.ok(measurements(100, 12.34, 0, 0, 20, 0.1).every(value => Math.abs(value - 12.3) < 1e-9));
const expectedPropagation = {
  add: [15, 1.5, Math.sqrt(1.25), 13.5, 16.5],
  subtract: [5, 1.5, Math.sqrt(1.25), 3.5, 6.5],
  multiply: [50, 10, 7.0710678118654755, 40.5, 60.5],
  divide: [2, 0.4, 0.282842712474619, 18 / 11, 22 / 9],
  power: [0.01, 0.002, 0.002, 1 / 121, 1 / 81]
};
for (const [operation, expected] of Object.entries(expectedPropagation)) {
  Object.values(propagation(operation, 10, 5, 1, 0.5, -2)).forEach((value, i) => near(value, expected[i]));
}
assert.equal(propagation('divide', 4, 1, 0.1, 1), null);
const points = [1, 3, 5].map((y, x) => ({ x, y, dy: 0.5 }));
const fit = gradients(points);
near(fit.nominal.slope, 2);
near(fit.extremes[0].slope, 1.5);
near(fit.extremes[1].slope, 2.5);
for (const f of fit.extremes) for (const p of points) assert.ok(Math.abs(f.slope * p.x + f.intercept - p.y) <= p.dy);
assert.equal(gradients(points.map(p => p.x === 1 ? { ...p, y: 8 } : p)).extremes, null);
near(gradients(points.map(p => ({ ...p, dy: 0 }))).extremes[0].slope, 2);

const block = (density, mode, depth, fluid = 1000) => buoyancy(0.01, 0.1, density, fluid, mode, depth);
let state = block(600, 'free');
near(state.weight, 5.886);
near(state.upthrust, 5.886);
near(state.fraction, 0.6);
near(state.displaced, 0.0006);
state = block(1200, 'free');
near(state.weight, 11.772);
near(state.upthrust, 9.81);
near(state.support, 1.962);
near(block(600, 'held', 0.05).upthrust, 4.905);
near(block(600, 'held', 0.5).hold, -3.924);
near(block(600, 'held', -1).upthrust, 0);
near(block(1000, 'free').support, 0);
near(block(1000, 'free').fraction, 1);
near(block(600, 'free', 0, 1200).fraction, 0.5);
const heldLowDensity = block(600, 'held', 0.05, 1000);
const heldHighDensity = block(600, 'held', 0.05, 1200);
near(heldHighDensity.weight, heldLowDensity.weight);
near(heldHighDensity.upthrust, heldLowDensity.upthrust * 1.2);

const rotor = (mode, angle, omega = 10, field = 0.5, current = 2) => machine(mode, angle, field, 20, 0.01, current, omega);
for (const angle of [0, 180, 360]) {
  near(rotor('ac', angle).emf, 0);
  near(rotor('ac', angle).flux, angle === 180 ? -0.1 : 0.1);
  near(rotor('motor', angle).torque, 0);
  assert.equal(rotor('motor', angle).contact, 0);
  assert.equal(rotor('dc', angle).contact, 0);
  assert.equal(rotor('ac', angle).contact, 1);
}
for (const [angle, sign] of [[90, 1], [270, -1]]) {
  near(rotor('ac', angle).flux, 0);
  near(rotor('ac', angle).terminal, sign);
  near(rotor('ac', angle, -10).terminal, -sign);
  near(rotor('dc', angle).terminal, 1);
  near(rotor('dc', angle, -10).terminal, -1);
  near(rotor('motor', angle).torque, 0.2);
  near(rotor('motor', angle, -10).torque, -0.2);
  near(rotor('motor', angle).coilCurrent, -2 * sign);
  near(rotor('motor', angle, 0).emf, 0);
  near(rotor('motor', angle, 10, 0).torque, 0);
  near(rotor('motor', angle, 10, 0.5, 0).torque, 0);
  near(rotor('ac', angle, 0).terminal, 0);
}
for (const [angle, contact] of [[0.1, 1], [179.9, 1], [180.1, -1], [359.9, -1]]) {
  assert.equal(rotor('dc', angle).contact, contact);
  assert.equal(rotor('motor', angle).coilCurrent, -2 * contact);
}

const {
  pendulumPeriod,
  pendulumGravity,
  pendulumTrialPeriod,
  pendulumSummary,
  pendulumUncertainty,
  pendulumStopwatchReading,
  pendulumGraphFit
} = window.OSCMeasurement;

near(pendulumPeriod(1), 2 * Math.PI / Math.sqrt(9.81));
near(pendulumPeriod(0.25, 9.81), Math.PI / Math.sqrt(9.81));
near(pendulumGravity(1, pendulumPeriod(1)), 9.81);
near(pendulumTrialPeriod(2.01, 1), 2.01);
near(pendulumTrialPeriod(20.10, 10), 2.01);
const oneCycle = pendulumSummary([2.00, 2.02, 1.98], 1);
const tenCycles = pendulumSummary([20.00, 20.20, 19.80], 10);
near(oneCycle.meanPeriod, 2);
near(tenCycles.meanPeriod, 2);
near(oneCycle.halfRangePeriod, 0.02);
near(tenCycles.halfRangePeriod, 0.02);
assert.equal(oneCycle.count, 3);
assert.equal(tenCycles.count, 3);
assert.deepEqual(tenCycles.periods, [2, 2.02, 1.98]);
const zeroSpread = pendulumSummary([20.0, 20.0], 10);
near(zeroSpread.meanPeriod, 2);
near(zeroSpread.halfRangePeriod, 0);

const uncertainty = pendulumUncertainty(1, 2, 0.005, 0.02);
near(uncertainty.gravity, Math.PI ** 2);
near(uncertainty.relativeLength, 0.005);
near(uncertainty.relativePeriod, 0.02);
near(uncertainty.rssRelative, Math.hypot(0.005, 0.02));
near(uncertainty.worstCaseRelative, 0.025);
near(uncertainty.rssAbsolute, uncertainty.gravity * uncertainty.rssRelative);
near(uncertainty.worstCaseAbsolute, uncertainty.gravity * 0.025);
assert.ok(uncertainty.rssRelative < uncertainty.worstCaseRelative);

const watchFine = pendulumStopwatchReading(2.04, 0.1, 0);
const watchFineBiased = pendulumStopwatchReading(2.04, 0.1, 0.3);
const watchCoarse = pendulumStopwatchReading(2.04, 0.5, 0);
near(watchFine.displayed, 2.0);
near(watchFineBiased.displayed, 2.3);
near(watchCoarse.displayed, 2.0);

const graphLengths = [0.4, 0.8, 1.2, 1.6];
const graphPoints = graphLengths.map(length => ({ length, period: pendulumPeriod(length, 9.81), periodBound: 0.02 }));
const graphFit = pendulumGraphFit(graphPoints);
assert.equal(graphFit.status, 'feasible');
near(graphFit.nominal.slope, 4 * Math.PI ** 2 / 9.81);
near(graphFit.gravity, 9.81);
assert.ok(graphFit.gravityBounds.min < 9.81 && graphFit.gravityBounds.max > 9.81);
for (const line of graphFit.extremes) {
  for (const p of graphFit.points) {
    assert.ok(Math.abs(line.slope * p.length + line.intercept - p.t2) <= p.dt2 + 1e-9);
  }
}
const singlePointGraph = pendulumGraphFit([graphPoints[0]]);
assert.equal(singlePointGraph.status, 'insufficient');
const duplicateLengthGraph = pendulumGraphFit([
  { length: 1.0, period: 2.0, periodBound: 0.02 },
  { length: 1.0, period: 2.01, periodBound: 0.02 }
]);
assert.equal(duplicateLengthGraph.status, 'insufficient');
const incompatibleGraph = pendulumGraphFit([
  { length: 0.4, period: 1.27, periodBound: 0.01 },
  { length: 0.8, period: 2.80, periodBound: 0.01 },
  { length: 1.2, period: 2.20, periodBound: 0.01 }
]);
assert.equal(incompatibleGraph.status, 'incompatible');
assert.equal(incompatibleGraph.extremes, null);
assert.equal(incompatibleGraph.gravityBounds, null);

assert.throws(() => pendulumSummary([2], 10), rangeError);
assert.throws(() => pendulumSummary([2, 20], 5), rangeError);
assert.throws(() => pendulumGravity(0, 2), rangeError);
assert.throws(() => pendulumPeriod(-1, 9.81), rangeError);
assert.throws(() => pendulumPeriod(NaN, 9.81), rangeError);
assert.throws(() => pendulumUncertainty(1, 2, -0.01, 0.01), rangeError);
assert.throws(() => pendulumTrialPeriod(Infinity, 1), rangeError);
assert.throws(() => pendulumStopwatchReading(-0.1, 0.1, 0), rangeError);


const { motorStep, generatorLoad } = window.OSCElectromagnetism;
for (const deadAngle of [0, 180]) {
  const stalled = motorStep(deadAngle, 0, 0.5, 20, 0.01, 2, 1, 0.02);
  assert.equal(stalled.stalled, true);
  assert.equal(stalled.speed, 0);
  near(stalled.degrees, deadAngle);
}
const fwd = motorStep(90, 0, 0.5, 20, 0.01, 2, 1, 0.02);
assert.equal(fwd.stalled, false);
assert.ok(fwd.speed > 0 && fwd.degrees > 90);
const rev = motorStep(90, 0, 0.5, 20, 0.01, 2, -1, 0.02);
assert.equal(rev.stalled, false);
assert.ok(rev.speed < 0 && rev.degrees < 90);
const crossing = motorStep(180, 4, 0.5, 20, 0.01, 2, 1, 0.02);
assert.equal(crossing.stalled, false);
assert.ok(crossing.degrees > 180 && crossing.speed > 0);
const openLoad = generatorLoad(1.0, 0);
assert.equal(openLoad.mode, 'open');
near(openLoad.current, 0);
near(openLoad.power, 0);
const tenOhm = generatorLoad(-1.0, 10);
assert.equal(tenOhm.mode, 'loaded');
near(tenOhm.current, -0.1);
near(tenOhm.power, 0.1);

console.log(`Stage 7B: ${assertions} numerical comparisons passed, plus reproducibility, feasibility and contact assertions.`);
