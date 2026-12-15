import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const window = {};
runInNewContext(await readFile(new URL('../stage7b-models.js', import.meta.url), 'utf8'), { window });
const { quantise, measurements, statistics, propagation, gradients, buoyancy, machine } = window.OSCStage7B;
let assertions = 0;
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= Math.max(1e-9, Math.abs(expected) * 1e-6), `${actual} differs from ${expected}`);
  assertions++;
}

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

const pendulumPeriod = window.OSCStage7B.pendulumPeriod;
const pendulumGravity = window.OSCStage7B.pendulumGravity;
const pendulumSummary = window.OSCStage7B.pendulumSummary;
const pendulumUncertainty = window.OSCStage7B.pendulumUncertainty;
near(pendulumPeriod(1), 2 * Math.PI / Math.sqrt(9.81));
near(pendulumGravity(1, pendulumPeriod(1)), 9.81);
const oneCycle = pendulumSummary([2.00, 2.02, 1.98], 1);
const tenCycles = pendulumSummary([20.00, 20.20, 19.80], 10);
near(oneCycle.meanPeriod, 2);
near(tenCycles.meanPeriod, 2);
near(oneCycle.halfRangePeriod, 0.02);
near(tenCycles.halfRangePeriod, 0.02);
assert.equal(oneCycle.count, 3);
assert.equal(tenCycles.count, 3);
assert.deepEqual(tenCycles.periods, [2, 2.02, 1.98]);
const uncertainty = pendulumUncertainty(1, 2, 0.005, 0.02);
near(uncertainty.gravity, Math.PI ** 2);
near(uncertainty.rssRelative, Math.hypot(0.005, 0.02));
near(uncertainty.worstCaseRelative, 0.025);
near(uncertainty.rssAbsolute, uncertainty.gravity * uncertainty.rssRelative);
near(uncertainty.worstCaseAbsolute, uncertainty.gravity * 0.025);
assert.throws(() => pendulumSummary([2], 10), RangeError);
assert.throws(() => pendulumSummary([2, 20], 5), RangeError);
assert.throws(() => pendulumGravity(0, 2), RangeError);

console.log(`Stage 7B: ${assertions} numerical comparisons passed, plus reproducibility, feasibility and contact assertions.`);
