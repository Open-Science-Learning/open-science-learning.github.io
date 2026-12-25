import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const models = require('../models/circuits.js');

let checks = 0;
function near(actual, expected, tol = 1e-6, label = '') {
  checks++;
  const diff = Math.abs(actual - expected);
  const scale = Math.max(1, Math.abs(expected));
  assert.ok(diff <= tol * scale, `${label}: expected ${expected}, got ${actual} (diff ${diff})`);
}

// 1. Potentiometer reference cases (Stage 7A/7D spec)
{
  const pNull = models.potentiometerState(6, 1.5, 25);
  near(pNull.vWire, 1.5, 1e-9, 'pot vWire at null');
  near(pNull.diffV, 0, 1e-9, 'pot diffV at null');
  near(pNull.currentMicroA, 0, 1e-9, 'pot current at null');
  near(pNull.balanceCm, 25, 1e-9, 'pot balanceCm');
  assert.equal(pNull.balanceOnWire, true);
  assert.equal(pNull.nearNull, true);

  const pLow = models.potentiometerState(6, 1.5, 10);
  assert.ok(pLow.currentMicroA < 0, 'pot current negative below balance');
  near(pLow.currentMicroA, -90, 1e-9, 'pot current at x=10');

  const pHigh = models.potentiometerState(6, 1.5, 50);
  assert.ok(pHigh.currentMicroA > 0, 'pot current positive above balance');
  near(pHigh.currentMicroA, 150, 1e-9, 'pot current at x=50');

  const pOff = models.potentiometerState(4, 6, 50);
  assert.equal(pOff.balanceOnWire, false);
  assert.equal(pOff.balanceCm, null);
}

// 2. Metre Bridge reference cases (Stage 7A/7D spec: X=20, R=30 -> x=40 cm)
{
  const mNull = models.metreBridge(6, 30, 20, 40);
  near(mNull.balanceCm, 40, 1e-9, 'metre bridge balanceCm');
  near(mNull.vTop, 2.4, 1e-9, 'metre bridge vTop');
  near(mNull.vWire, 2.4, 1e-9, 'metre bridge vWire');
  near(mNull.diffV, 0, 1e-9, 'metre bridge diffV at null');
  near(mNull.currentMicroA, 0, 1e-9, 'metre bridge current at null');
  near(mNull.inferredX, 20, 1e-9, 'metre bridge inferredX');
  assert.equal(mNull.nearNull, true);

  const mLow = models.metreBridge(6, 30, 20, 20);
  assert.ok(mLow.currentMicroA < 0, 'metre bridge current negative below null');
  const expectedRthLow = (20 * 30) / 50 + 10 * 0.2 * 0.8;
  near(mLow.currentMicroA, ((1.2 - 2.4) / (1000 + expectedRthLow)) * 1e6, 1e-6, 'metre bridge Thevenin current low');

  const mHigh = models.metreBridge(6, 30, 20, 75);
  assert.ok(mHigh.currentMicroA > 0, 'metre bridge current positive above null');
  const expectedRthHigh = (20 * 30) / 50 + 10 * 0.75 * 0.25;
  near(mHigh.currentMicroA, ((4.5 - 2.4) / (1000 + expectedRthHigh)) * 1e6, 1e-6, 'metre bridge Thevenin current high');

  // Endpoints: no division by zero
  const mZero = models.metreBridge(6, 30, 20, 0);
  assert.equal(mZero.inferredX, null, 'metre bridge inferredX null at x=0');
  assert.ok(Number.isFinite(mZero.currentMicroA));

  const mHundred = models.metreBridge(6, 30, 20, 100);
  assert.equal(mHundred.inferredX, null, 'metre bridge inferredX null at x=100');
  assert.ok(Number.isFinite(mHundred.currentMicroA));
}

// 3. Wheatstone Bridge reference cases (Stage 7A/7D spec: R1=10, R2=20, R3=30 -> X=60 ohm)
{
  const wNull = models.wheatstoneBridge(6, 10, 20, 30, 60);
  near(wNull.balanceX, 60, 1e-9, 'wheatstone balanceX');
  near(wNull.vLeft, 4.0, 1e-9, 'wheatstone vLeft');
  near(wNull.vRight, 4.0, 1e-9, 'wheatstone vRight');
  near(wNull.diffV, 0, 1e-9, 'wheatstone diffV at null');
  near(wNull.currentMicroA, 0, 1e-9, 'wheatstone current at null');
  assert.equal(wNull.nearNull, true);

  // Unbalanced: X too low -> vRight < vLeft -> positive diffV
  const wLow = models.wheatstoneBridge(6, 10, 20, 30, 30);
  assert.ok(wLow.currentMicroA > 0, 'wheatstone current positive when X < balanceX');
  const rThL = (10 * 20) / 30;
  const rThR = (30 * 30) / 60;
  near(wLow.currentMicroA, ((4.0 - 3.0) / (1000 + rThL + rThR)) * 1e6, 1e-6, 'wheatstone Thevenin current X=30');

  // Unbalanced: X too high -> vRight > vLeft -> negative diffV
  const wHigh = models.wheatstoneBridge(6, 10, 20, 30, 120);
  assert.ok(wHigh.currentMicroA < 0, 'wheatstone current negative when X > balanceX');
  const rThR2 = (30 * 120) / 150;
  near(wHigh.currentMicroA, ((4.0 - 4.8) / (1000 + rThL + rThR2)) * 1e6, 1e-6, 'wheatstone Thevenin current X=120');

  // Equal arms
  const wEq = models.wheatstoneBridge(10, 50, 50, 50, 50);
  near(wEq.balanceX, 50, 1e-9, 'wheatstone equal arms');
  near(wEq.currentMicroA, 0, 1e-9, 'wheatstone equal arms null current');
}

// 4. Invalid input rejections
assert.throws(() => models.potentiometerState(0, 1, 50), /RangeError|between/);
assert.throws(() => models.potentiometerState(6, 1, NaN), /RangeError|finite/);
assert.throws(() => models.metreBridge(6, 0, 20, 50), /RangeError|between/);
assert.throws(() => models.metreBridge(6, 30, 20, 101), /RangeError|between/);
assert.throws(() => models.wheatstoneBridge(6, 0, 20, 30, 60), /RangeError|between/);
assert.throws(() => models.wheatstoneBridge(6, 10, 20, 30, Infinity), /RangeError|finite/);

console.log(`Stage 7D: ${checks} numerical comparisons passed, plus endpoint, sign-reversal and invalid-input assertions.`);
