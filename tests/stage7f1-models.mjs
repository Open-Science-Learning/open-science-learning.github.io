import assert from 'node:assert/strict';
import models from '../stage7f2-models.js';

// Stage 12A migration: stage7f1-models.js retired after parity verification against stage7f2-models.js.
const key = (x, y) => `${x},${y}`;
const { solveNetwork, particleSpeed, samplePolyline } = models;

let checks = 0;
function near(actual, expected, tol = 1e-6, msg = '') {
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: expected ${expected}, got ${actual} (tol ${tol})`);
  checks++;
}

// 1. Reference 6V / 3 ohm = 2 A (ideal battery internal resistance 1e-9)
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 6, y: 1, r: 3 },
  ];
  const wires = [
    [key(7, 4), key(7, 1)], // + terminal to resistor right
    [key(5, 1), key(5, 4)], // resistor left to - terminal
  ];
  const res = solveNetwork(parts, wires, 3, { batteryResistance: 1e-6 });
  near(res.partCurrents[0], 2, 5e-6, 'battery current 6V/3ohm');
  near(res.partCurrents[1], -2, 5e-6, 'resistor current right->left (-2 A left->right)');
  near(res.wireCurrents[0], 2, 5e-6, 'wire 0 carries +2 A');
  near(res.wireCurrents[1], 2, 5e-6, 'wire 1 carries +2 A');
  near(res.kclMaxResidual, 0, 1e-8, 'KCL residual');
  assert.equal(res.hasAmbiguousLoop, false);
  checks++;
}

// 2. Reference parallel 3 ohm and 6 ohm -> 2 A and 1 A, total 3 A
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 6, y: 2, r: 3 },
    { t: 'Resistor', x: 6, y: 0, r: 6 },
  ];
  const wires = [
    [key(7, 4), key(7, 2)], // trunk +
    [key(7, 2), key(7, 0)], // upper branch +
    [key(5, 0), key(5, 2)], // upper branch -
    [key(5, 2), key(5, 4)], // trunk -
  ];
  const res = solveNetwork(parts, wires, 10, { batteryResistance: 1e-6 });
  near(res.partCurrents[0], 3, 5e-6, 'total battery current 3 A');
  near(Math.abs(res.partCurrents[1]), 2, 5e-6, '3 ohm branch 2 A');
  near(Math.abs(res.partCurrents[2]), 1, 1e-6, '6 ohm branch 1 A');
  near(res.wireCurrents[0], 3, 5e-6, 'trunk + carries 3 A');
  near(res.wireCurrents[1], 1, 1e-6, 'upper branch + carries 1 A');
  near(res.wireCurrents[2], 1, 1e-6, 'upper branch - carries 1 A');
  near(res.wireCurrents[3], 3, 5e-6, 'trunk - carries 3 A');
  near(res.kclMaxResidual, 0, 1e-8, 'parallel KCL residual');
  assert.equal(res.hasAmbiguousLoop, false);
  checks++;
}

// 3. Reverse polarity reverses all signed currents
{
  const partsPos = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 6, y: 1 },
  ];
  const partsNeg = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: -1 },
    { t: 'Resistor', x: 6, y: 1 },
  ];
  const wires = [
    [key(7, 4), key(7, 1)],
    [key(5, 1), key(5, 4)],
  ];
  const rPos = solveNetwork(partsPos, wires, 10);
  const rNeg = solveNetwork(partsNeg, wires, 10);
  near(rPos.partCurrents[0], -rNeg.partCurrents[0], 1e-9, 'battery reversal');
  near(rPos.partCurrents[1], -rNeg.partCurrents[1], 1e-9, 'resistor reversal');
  near(rPos.wireCurrents[0], -rNeg.wireCurrents[0], 1e-9, 'wire 0 reversal');
  near(rPos.wireCurrents[1], -rNeg.wireCurrents[1], 1e-9, 'wire 1 reversal');
}

// 4. Open circuit and disconnected island -> zero current
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 6, y: 1 },
    { t: 'Resistor', x: 2, y: 1 },
  ];
  // Only one side connected; island resistor at x=2 unconnected
  const wires = [
    [key(7, 4), key(7, 1)],
  ];
  const res = solveNetwork(parts, wires, 10);
  near(res.partCurrents[0], 0, 1e-9, 'open battery 0 A');
  near(res.partCurrents[1], 0, 1e-9, 'open resistor 0 A');
  near(res.partCurrents[2], 0, 1e-9, 'island resistor 0 A');
  near(res.wireCurrents[0], 0, 1e-9, 'open wire 0 A');
  near(particleSpeed(res.wireCurrents[0]), 0, 1e-12, 'zero current -> zero speed');
}

// 5. Multiple batteries (opposing equal EMFs -> 0 A; aiding -> doubled)
{
  const wires = [
    [key(7, 4), key(7, 1)],
    [key(5, 1), key(5, 4)],
  ];
  const opp = solveNetwork([
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Battery', x: 6, y: 1, emf: 6, polarity: 1 },
  ], wires, 10);
  near(opp.partCurrents[0], 0, 1e-9, 'opposing equal batteries 0 A');
  near(opp.wireCurrents[0], 0, 1e-9, 'opposing wire 0 A');

  const aid = solveNetwork([
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Battery', x: 6, y: 1, emf: 6, polarity: -1 },
    { t: 'Resistor', x: 2, y: 2, r: 10 },
  ], [
    [key(7, 4), key(7, 1)],
    [key(5, 1), key(3, 2)],
    [key(1, 2), key(5, 4)],
  ], 10);
  near(aid.partCurrents[0], 12 / 10.02, 1e-6, 'aiding batteries 12V / 10.02 ohm');
  near(aid.kclMaxResidual, 0, 1e-8, 'multi-battery KCL');
}

// 6. Short circuit across battery -> finite current (600 A), exact KCL
{
  const parts = [{ t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 }];
  const wires = [[key(7, 4), key(5, 4)]];
  const res = solveNetwork(parts, wires, 10);
  near(res.partCurrents[0], 600, 1e-6, 'shorted battery 6V/0.01ohm');
  near(res.wireCurrents[0], 600, 1e-6, 'shorting wire carries 600 A');
  near(res.kclMaxResidual, 0, 1e-6, 'short circuit KCL');
  assert.ok(particleSpeed(600) <= 160 && particleSpeed(600) > 100, 'bounded speed on short (stage7f2 cap 160)');
  checks++;
}

// 7. Ideal wire loop detection (triangle of wires carrying current -> ambiguousWires flagged & equal split)
{
  const parts = [
    { t: 'Battery', x: 6, y: 4, emf: 6, polarity: 1 },
    { t: 'Resistor', x: 6, y: 1, r: 3 },
  ];
  // Two paths between (7,4) and (7,1): direct wire and via junction (9,2)
  const wires = [
    [key(7, 4), key(7, 1)],     // direct (1 segment)
    [key(7, 4), key(9, 2)],     // detour leg 1
    [key(9, 2), key(7, 1)],     // detour leg 2
    [key(5, 1), key(5, 4)],     // return (not in cycle)
  ];
  const res = solveNetwork(parts, wires, 3, { batteryResistance: 1e-6 });
  assert.equal(res.hasAmbiguousLoop, true, 'wire loop should be flagged');
  assert.deepEqual(res.ambiguousWires, [true, true, true, false]);
  // Equal-resistance split: 1-wire branch gets 2/3 of 2 A, 2-wire branch gets 1/3 of 2 A
  near(res.wireCurrents[0], 4 / 3, 5e-6, 'direct branch deterministic split');
  near(res.wireCurrents[1], 2 / 3, 5e-6, 'detour leg 1 deterministic split');
  near(res.wireCurrents[2], 2 / 3, 5e-6, 'detour leg 2 deterministic split');
  near(res.wireCurrents[3], 2, 5e-6, 'return wire full 2 A');
  near(res.kclMaxResidual, 0, 1e-8, 'wire loop KCL residual');
  checks += 2;
}

// 8. Particle speed monotonicity and bounds
{
  near(particleSpeed(0), 0, 1e-12, 'zero speed at 0 A');
  near(particleSpeed(1e-9), 0, 1e-12, 'zero speed below threshold');
  const s1 = particleSpeed(0.2);
  const s2 = particleSpeed(1.0);
  const s3 = particleSpeed(5.0);
  const s4 = particleSpeed(500);
  assert.ok(s1 > 0 && s1 < s2 && s2 < s3 && s3 < s4 && s4 <= 160, 'strictly monotonic bounded speed (stage7f2 cap 160)');
  near(particleSpeed(Number.NaN), 0, 1e-12, 'non-finite NaN -> 0 speed');
  near(particleSpeed(Number.POSITIVE_INFINITY), 0, 1e-12, 'non-finite Infinity -> 0 speed');
  checks++;
}

// 9. Polyline sampling continuity across corners
{
  const pts = [[0, 0], [50, 0], [50, 50]]; // total length 100
  const samples = samplePolyline(pts, 25, 10);
  assert.equal(samples.length, 4);
  near(samples[0].x, 10, 1e-9, 'sample 0 x');
  near(samples[1].x, 35, 1e-9, 'sample 1 x');
  near(samples[2].x, 50, 1e-9, 'sample 2 x after corner');
  near(samples[2].y, 10, 1e-9, 'sample 2 y after corner');
  near(samples[3].y, 35, 1e-9, 'sample 3 y');
  assert.deepEqual(samplePolyline([[0, 0], [3, 0]], 25, 0), [], 'short segment below 6px returns empty array');
  checks += 2;
}

console.log(`stage7f1-models passed (${checks} assertions)`);
