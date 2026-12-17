import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../stage7f2-models.js');

let checks = 0;
function approx(actual, expected, tol = 1e-6, label = '') {
  checks++;
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: expected ${expected} (±${tol}), got ${actual}`
  );
}
function check(cond, msg) {
  checks++;
  assert.ok(cond, msg);
}

// 1. Filament Lamp: cold (|V| <= 1V) and hot (|V| > 1V) exact analytic I-V + symmetry
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Lamp', x: 6, y: 1 },
  ];
  const wires = [['5,4', '5,1'], ['7,4', '7,1']];
  // Ideal source check: 6V across lamp -> I = 1.0 A, P = 6.0 W
  const ideal = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  check(ideal.converged, 'Lamp ideal circuit must converge');
  approx(Math.abs(ideal.partCurrents[1]), 1.0, 1e-6, 'Lamp 6V ideal current');
  approx(ideal.partPowers[1], 6.0, 1e-5, 'Lamp 6V ideal power');
  check(ideal.kclMaxResidual < 1e-8, 'Lamp ideal KCL residual');
  check(ideal.powerBalanceResidual < 1e-7, 'Lamp ideal power balance');

  // Realistic 0.01 ohm internal battery resistance:
  // 6 - 0.01*I = V_L, I = 0.5 + (V_L - 1)/10 => I = (0.4 + 0.6)/(1 + 0.001) = 1 / 1.001
  const real = M.solveNetwork(parts, wires, 10);
  const expectedI = 1 / 1.001;
  approx(Math.abs(real.partCurrents[1]), expectedI, 1e-6, 'Lamp 6V realistic current');
  check(real.partStates[1].active === true, 'Lamp active at 6V');
  check(real.partStates[1].brightness > 0.5 && real.partStates[1].brightness < 1, 'Lamp brightness bounded');
  check(real.powerBalanceResidual < 1e-8, 'Lamp realistic power balance');

  // Cold region check: 0.8V ideal -> I = 0.8 / 2 = 0.4 A
  parts[0].emf = 0.8;
  const cold = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  approx(Math.abs(cold.partCurrents[1]), 0.4, 1e-6, 'Lamp 0.8V cold current');
  check(cold.partStates[1].brightness < real.partStates[1].brightness, 'Lamp brightness monotonic with power');

  // Symmetry under polarity reversal
  parts[0].emf = 6;
  parts[0].polarity = -1;
  const rev = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  approx(rev.partCurrents[1], -ideal.partCurrents[1], 1e-6, 'Lamp symmetric current on polarity reversal');
  approx(rev.partPowers[1], ideal.partPowers[1], 1e-5, 'Lamp symmetric power on polarity reversal');
}

// 2. LED: forward knee 2V, differential R = 20 ohm, ideal reverse blocking
{
  // Battery polarity=1 has + on right (7,4) and - on left (5,4).
  // Wire (7,4)->(7,1) feeds right terminal (7,1) of LED.
  // So LED with polarity=-1 has anode on right (7,1), cathode on left (5,1) -> forward-biased!
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 3, y: 1, r: 200 },
    { t: 'LED', x: 6, y: 1, polarity: -1 },
  ];
  const wires = [['5,4', '2,1'], ['4,1', '5,1'], ['7,1', '7,4']];

  const ideal = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  check(ideal.converged, 'LED forward circuit must converge');
  const expectedIdealI = (6 - 2) / (200 + 20); // 18.181818... mA
  approx(Math.abs(ideal.partCurrents[2]), expectedIdealI, 1e-6, 'LED 6V + 200ohm forward current (18.1818 mA)');
  check(ideal.partStates[2].active === true, 'LED active when forward biased above 2V');
  check(ideal.partStates[2].brightness > 0.4 && ideal.partStates[2].brightness < 0.6, 'LED brightness ~0.48 at 18.2 mA');
  check(ideal.kclMaxResidual < 1e-8, 'LED forward KCL residual');
  check(ideal.powerBalanceResidual < 1e-8, 'LED forward power balance');

  // Below knee (1.5V) -> zero conduction
  parts[0].emf = 1.5;
  const below = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  check(Math.abs(below.partCurrents[2]) < 1e-7, 'LED below 2V knee blocks current');
  check(below.partStates[2].active === false, 'LED inactive below 2V');
  check(below.partStates[2].brightness === 0, 'LED brightness zero below knee');

  // Reverse polarity -> ideal blocking
  parts[0].emf = 6;
  parts[2].polarity = 1;
  const rev = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  check(Math.abs(rev.partCurrents[2]) < 1e-7, 'LED reverse polarity blocks current');
  check(rev.partStates[2].active === false, 'LED inactive in reverse');
  check(rev.partStates[2].reverseBiased === true, 'LED reports reverseBiased');
}

// 3. Active DC Buzzer: 100 ohm continuous forward load, 3V threshold, reverse blocking
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Buzzer', x: 6, y: 1, polarity: -1 },
  ];
  const wires = [['5,4', '5,1'], ['7,4', '7,1']];

  const on = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  check(on.converged, 'Buzzer 6V forward must converge');
  approx(Math.abs(on.partCurrents[1]), 0.06, 1e-6, 'Buzzer 6V current = 0.06 A');
  check(on.partStates[1].active === true, 'Buzzer active at 6V');
  check(on.powerBalanceResidual < 1e-8, 'Buzzer power balance');

  // Below 3V threshold (2.5V): continuous 100 ohm load (0.025 A), inactive sound/indicator
  parts[0].emf = 2.5;
  const low = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  approx(Math.abs(low.partCurrents[1]), 0.025, 1e-6, 'Buzzer 2.5V continuous load = 0.025 A');
  check(low.partStates[1].active === false, 'Buzzer inactive below 3V');

  // Reverse polarity: non-polar buzzer still conducts 0.06 A and stays active
  parts[0].emf = 6;
  parts[0].polarity = -1;
  const rev = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  approx(Math.abs(rev.partCurrents[1]), 0.06, 1e-6, 'Non-polar buzzer 6V reverse current = 0.06 A');
  check(rev.partStates[1].active === true, 'Non-polar buzzer active in reverse polarity');
  check(rev.partStates[1].reverseBiased === false, 'Non-polar buzzer not reverseBiased');
}

// 4. Switch: closed vs open in parallel circuit
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 6, y: 2, r: 10 },
    { t: 'Switch', x: 3, y: 0, closed: true },
    { t: 'Resistor', x: 6, y: 0, r: 10 },
  ];
  const wires = [
    ['5,4', '5,2'], ['7,4', '7,2'],
    ['5,2', '2,0'], ['4,0', '5,0'], ['7,0', '7,2'],
  ];

  const closedRes = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6, closedResistance: 1e-6 });
  approx(Math.abs(closedRes.partCurrents[1]), 0.6, 1e-5, 'Branch 1 current with switch closed');
  approx(Math.abs(closedRes.partCurrents[3]), 0.6, 1e-5, 'Branch 2 current with switch closed');
  approx(Math.abs(closedRes.read[0]), 1.2, 1e-5, 'Total battery current with switch closed');

  parts[2].closed = false;
  const openRes = M.solveNetwork(parts, wires, 10, { batteryResistance: 1e-6, closedResistance: 1e-6 });
  approx(Math.abs(openRes.partCurrents[1]), 0.6, 1e-5, 'Branch 1 unaffected when parallel switch opens');
  check(Math.abs(openRes.partCurrents[3]) < 1e-7, 'Switched branch zero current when open');
  approx(Math.abs(openRes.read[0]), 0.6, 1e-5, 'Battery current halves when parallel switch opens');
  check(openRes.kclMaxResidual < 1e-8, 'Switch open KCL residual');
}

// 5. Fuse: dose integral exact 1/3 s at 2*Ir, never trips at Ir, time-step independence, latches open
{
  const f1 = { t: 'Fuse', rating: 2.0, blown: false, dose: 0 };
  // At rated current (2.0 A) for 1000 s -> never trips
  const atRating = M.stepFuseDose(f1, 2.0, 1000);
  check(atRating.blown === false && atRating.dose === 0, 'Fuse never trips at rated current');

  // At 2*Ir = 4.0 A: (2^2 - 1) = 3/s -> trips at t = 1/3 s
  const beforeTrip = M.stepFuseDose(f1, 4.0, 0.3);
  check(beforeTrip.blown === false, 'Fuse not yet blown at 0.3s (< 1/3s)');
  approx(beforeTrip.dose, 0.9, 1e-12, 'Fuse dose at 0.3s for 2*Ir');

  const exactTrip = M.stepFuseDose(f1, 4.0, 1 / 3);
  check(exactTrip.blown === true && exactTrip.trippedNow === true, 'Fuse trips at exact 1/3s for 2*Ir');

  // Time-step independence: 1000 steps of (1/3000)s vs 10 steps of (1/30)s
  let stateA = { rating: 1.5, blown: false, dose: 0 };
  for (let k = 0; k < 10; k++) stateA = { ...stateA, ...M.stepFuseDose(stateA, 3.0, 1 / 30) };
  let stateB = { rating: 1.5, blown: false, dose: 0 };
  for (let k = 0; k < 1000; k++) stateB = { ...stateB, ...M.stepFuseDose(stateB, 3.0, 1 / 3000) };
  check(stateA.blown === true && stateB.blown === true, 'Fuse trip is time-step independent');

  // Latched open in circuit solver
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Fuse', x: 3, y: 1, rating: 1.0, blown: true, dose: 1 },
    { t: 'Resistor', x: 6, y: 1, r: 2 },
  ];
  const wires = [['5,4', '2,1'], ['4,1', '5,1'], ['7,1', '7,4']];
  const blownRes = M.solveNetwork(parts, wires, 10);
  check(Math.abs(blownRes.read[0]) < 1e-7, 'Blown fuse opens circuit');
  check(blownRes.msg.includes('Fuse blown'), 'Blown fuse status message');
}

// 6. Mixed nonlinear multi-source circuit + disconnected island + invalid input guard
{
  const parts = [
    { t: 'Battery', x: 3, y: 4, emf: 9, polarity: 1 },
    { t: 'Battery', x: 8, y: 4, emf: 3, polarity: -1 },
    { t: 'Lamp', x: 3, y: 1 },
    { t: 'LED', x: 6, y: 1, polarity: -1 },
    { t: 'Buzzer', x: 9, y: 1, polarity: -1 },
    { t: 'Lamp', x: 11, y: 3 }, // disconnected island
  ];
  const wires = [
    ['2,4', '2,1'], ['4,4', '7,4'], ['9,4', '10,1'],
    ['2,1', '5,1'], ['4,1', '7,1'], ['7,1', '8,1'], ['4,1', '10,1'],
  ];
  const res = M.solveNetwork(parts, wires, 10);
  check(res.converged, 'Mixed nonlinear multi-source circuit converges');
  check(res.kclMaxResidual < 1e-8, `Mixed KCL residual: ${res.kclMaxResidual}`);
  check(res.powerBalanceResidual < 1e-7, `Mixed power balance residual: ${res.powerBalanceResidual}`);
  check(Math.abs(res.partCurrents[5]) === 0, 'Disconnected island has zero current');

  assert.throws(() => M.solveNetwork(parts, wires, -5), RangeError);
  assert.throws(() => M.solveNetwork(parts, wires, NaN), RangeError);
  assert.throws(() => M.stepFuseDose({ rating: 1 }, NaN, 0.1), RangeError);
  checks += 3;
}

console.log(`stage7f2-models passed (${checks} assertions)`);
