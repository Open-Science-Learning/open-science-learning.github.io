/* Stage 7B scientific models. Mechanical and electrical inputs use SI units. */
(() => {
  'use strict';

  function quantise(value, increment) {
    const magnitude = Math.abs(value / increment);
    // Round halfway cases away from zero, including decimal inputs.
    return Math.sign(value) * Math.floor(magnitude + 0.5 + Number.EPSILON * magnitude) * increment;
  }

  function measurements(count, truth, bias, sigma, seed, increment = 0) {
    let state = seed >>> 0;
    function uniform() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return (state + 0.5) / 4294967296;
    }
    return Array.from({ length: count }, () => {
      const normal = Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
      const reading = truth + bias + sigma * normal;
      return increment ? quantise(reading, increment) : reading;
    });
  }

  function statistics(values) {
    const mean = values.reduce((sum, x) => sum + x, 0) / values.length;
    const sd = Math.sqrt(values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (values.length - 1));
    return { mean, sd, sem: sd / Math.sqrt(values.length) };
  }

  function propagation(operation, a, b, da, db, exponent = 2) {
    const al = a - da, ah = a + da, bl = b - db, bh = b + db;
    let value, termA, termB, lower, upper;
    switch (operation) {
      case 'add':
        [value, termA, termB, lower, upper] = [a + b, da, db, al + bl, ah + bh];
        break;
      case 'subtract':
        [value, termA, termB, lower, upper] = [a - b, da, -db, al - bh, ah - bl];
        break;
      case 'multiply':
        [value, termA, termB, lower, upper] = [a * b, b * da, a * db, al * bl, ah * bh];
        break;
      case 'divide':
        if (bl <= 0) return null;
        [value, termA, termB, lower, upper] = [a / b, da / b, -a * db / b ** 2, al / bh, ah / bl];
        break;
      case 'power': {
        const ends = [al ** exponent, ah ** exponent];
        [value, termA, termB, lower, upper] = [
          a ** exponent, exponent * a ** (exponent - 1) * da, 0, Math.min(...ends), Math.max(...ends)
        ];
        break;
      }
      default: throw new RangeError('Unknown operation');
    }
    return { value, worst: Math.abs(termA) + Math.abs(termB), standard: Math.hypot(termA, termB), lower, upper };
  }

  function gradients(points) {
    const meanX = statistics(points.map(p => p.x)).mean;
    const meanY = statistics(points.map(p => p.y)).mean;
    const slope = points.reduce((sum, p) => sum + (p.x - meanX) * (p.y - meanY), 0) /
      points.reduce((sum, p) => sum + (p.x - meanX) ** 2, 0);
    let min = -Infinity, max = Infinity;
    for (let i = 0; i < points.length; i++) {
      const left = points[i];
      for (const right of points.slice(i + 1)) {
        const dx = right.x - left.x;
        min = Math.max(min, (right.y - right.dy - left.y - left.dy) / dx);
        max = Math.min(max, (right.y + right.dy - left.y + left.dy) / dx);
      }
    }
    function line(m) {
      const lower = Math.max(...points.map(p => p.y - p.dy - m * p.x));
      const upper = Math.min(...points.map(p => p.y + p.dy - m * p.x));
      return { slope: m, intercept: (lower + upper) / 2 };
    }
    return {
      nominal: { slope, intercept: meanY - slope * meanX },
      extremes: min <= max ? [line(min), line(max)] : null
    };
  }

  function buoyancy(area, height, objectDensity, fluidDensity, mode, requestedDepth) {
    const volume = area * height;
    const mass = volume * objectDensity;
    const weight = 9.81 * mass;
    const ratio = objectDensity / fluidDensity;
    const depth = mode === 'free' ? height * Math.min(1, ratio) : Math.max(0, Math.min(height, requestedDepth));
    const displaced = area * depth;
    const upthrust = 9.81 * fluidDensity * displaced;
    const imbalance = weight - upthrust;
    const hold = mode === 'held' ? imbalance : 0;
    const support = mode === 'free' && ratio > 1 ? imbalance : 0;
    const equilibrium = ratio < 1 ? 'Floats' : ratio === 1 ? 'Neutrally buoyant when submerged' : 'Rests on the bottom';
    return { volume, mass, weight, depth, displaced, upthrust, hold, support, equilibrium, fraction: depth / height };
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

  function pendulumPeriod(length, gravity = 9.81) {
    if (!(Number.isFinite(length) && length > 0 && Number.isFinite(gravity) && gravity > 0)) {
      throw new RangeError('Length and gravitational acceleration must be positive and finite.');
    }
    return 2 * Math.PI * Math.sqrt(length / gravity);
  }

  function pendulumGravity(length, period) {
    if (!(Number.isFinite(length) && length > 0 && Number.isFinite(period) && period > 0)) {
      throw new RangeError('Length and period must be positive and finite.');
    }
    return 4 * Math.PI ** 2 * length / period ** 2;
  }

  function pendulumTrialPeriod(totalTime, oscillations = 1) {
    if (!(Number.isFinite(totalTime) && totalTime > 0 && Number.isInteger(oscillations) && [1, 10].includes(oscillations))) {
      throw new RangeError('Total time must be positive and finite, with 1 or 10 oscillations.');
    }
    return totalTime / oscillations;
  }

  function pendulumSummary(totalTimes, oscillations = 1) {
    if (!Array.isArray(totalTimes) || totalTimes.length < 2 ||
        !totalTimes.every(value => Number.isFinite(value) && value > 0) ||
        !Number.isInteger(oscillations) || ![1, 10].includes(oscillations)) {
      throw new RangeError('Provide at least two positive finite timings and select 1 or 10 oscillations.');
    }
    const periods = totalTimes.map(value => pendulumTrialPeriod(value, oscillations));
    const summary = statistics(periods);
    const minimum = Math.min(...periods), maximum = Math.max(...periods);
    return {
      count: periods.length,
      meanTotalTime: totalTimes.reduce((sum, value) => sum + value, 0) / totalTimes.length,
      meanPeriod: summary.mean,
      halfRangePeriod: (maximum - minimum) / 2,
      minimumPeriod: minimum,
      maximumPeriod: maximum,
      periods
    };
  }

  function pendulumUncertainty(length, period, lengthBound, periodBound) {
    if (![length, period].every(value => Number.isFinite(value) && value > 0) ||
        ![lengthBound, periodBound].every(value => Number.isFinite(value) && value >= 0)) {
      throw new RangeError('Measured values must be positive and uncertainty bounds non-negative.');
    }
    const gravity = pendulumGravity(length, period);
    const relativeLength = lengthBound / length;
    const relativePeriod = 2 * periodBound / period;
    const rssRelative = Math.hypot(relativeLength, relativePeriod);
    const worstCaseRelative = relativeLength + relativePeriod;
    return {
      gravity,
      relativeLength,
      relativePeriod,
      rssRelative,
      rssAbsolute: gravity * rssRelative,
      worstCaseRelative,
      worstCaseAbsolute: gravity * worstCaseRelative
    };
  }

  function pendulumStopwatchReading(elapsed, leastCount, offset = 0) {
    if (!(Number.isFinite(elapsed) && elapsed >= 0 && Number.isFinite(leastCount) && leastCount > 0 && Number.isFinite(offset))) {
      throw new RangeError('Elapsed time must be non-negative, least count positive, and offset finite.');
    }
    const shifted = Math.max(0, elapsed + offset);
    const displayed = Math.max(0, quantise(shifted, leastCount));
    return { raw: elapsed, shifted, displayed, leastCount, offset };
  }

  function pendulumGraphFit(points) {
    if (!Array.isArray(points)) {
      throw new RangeError('Provide an array of pendulum graph points.');
    }
    const transformed = points.map(point => {
      if (!point || !(Number.isFinite(point.length) && point.length > 0 &&
          Number.isFinite(point.period) && point.period > 0 &&
          Number.isFinite(point.periodBound) && point.periodBound >= 0)) {
        throw new RangeError('Each graph point needs positive finite length and period, and non-negative period bound.');
      }
      return {
        length: point.length,
        period: point.period,
        periodBound: point.periodBound,
        t2: point.period ** 2,
        dt2: 2 * point.period * point.periodBound
      };
    });

    if (transformed.length < 2) {
      return { status: 'insufficient', reason: 'Add at least two different lengths to fit T² against L.', points: transformed, nominal: null, extremes: null, gravity: null, gravityBounds: null };
    }

    const sorted = [...transformed].sort((a, b) => a.length - b.length);
    const meanX = sorted.reduce((sum, p) => sum + p.length, 0) / sorted.length;
    const meanY = sorted.reduce((sum, p) => sum + p.t2, 0) / sorted.length;
    const sxx = sorted.reduce((sum, p) => sum + (p.length - meanX) ** 2, 0);
    if (sxx <= 1e-12) {
      return { status: 'insufficient', reason: 'At least two distinct pendulum lengths are required for a gradient.', points: sorted, nominal: null, extremes: null, gravity: null, gravityBounds: null };
    }

    const slope = sorted.reduce((sum, p) => sum + (p.length - meanX) * (p.t2 - meanY), 0) / sxx;
    const intercept = meanY - slope * meanX;
    const nominal = { slope, intercept };
    const gravity = slope > 0 ? 4 * Math.PI ** 2 / slope : null;

    let min = -Infinity, max = Infinity, compatible = true;
    for (let i = 0; i < sorted.length && compatible; i++) {
      const left = sorted[i];
      for (let j = i + 1; j < sorted.length; j++) {
        const right = sorted[j];
        const dx = right.length - left.length;
        if (dx <= 1e-12) {
          const overlapLow = Math.max(left.t2 - left.dt2, right.t2 - right.dt2);
          const overlapHigh = Math.min(left.t2 + left.dt2, right.t2 + right.dt2);
          if (overlapLow > overlapHigh + 1e-12) {
            compatible = false;
            break;
          }
          continue;
        }
        min = Math.max(min, (right.t2 - right.dt2 - left.t2 - left.dt2) / dx);
        max = Math.min(max, (right.t2 + right.dt2 - left.t2 + left.dt2) / dx);
      }
    }

    function extremeLine(m) {
      const lower = Math.max(...sorted.map(p => p.t2 - p.dt2 - m * p.length));
      const upper = Math.min(...sorted.map(p => p.t2 + p.dt2 - m * p.length));
      if (lower > upper + 1e-10) return null;
      return { slope: m, intercept: (lower + upper) / 2 };
    }

    let extremes = null;
    if (compatible && Number.isFinite(min) && Number.isFinite(max) && min <= max + 1e-12) {
      const clampedMin = Math.min(min, max);
      const clampedMax = Math.max(min, max);
      const shallow = extremeLine(clampedMin);
      const steep = extremeLine(clampedMax);
      if (shallow && steep) extremes = [shallow, steep];
    }

    const gravityBounds = extremes && extremes[0].slope > 0 && extremes[1].slope > 0
      ? { min: 4 * Math.PI ** 2 / extremes[1].slope, max: 4 * Math.PI ** 2 / extremes[0].slope }
      : null;

    return {
      status: extremes ? 'feasible' : 'incompatible',
      reason: extremes
        ? 'Geometric extreme lines fit within all stated error bars.'
        : 'No common straight line passes through every error bar.',
      points: sorted,
      nominal,
      extremes,
      gravity,
      gravityBounds
    };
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

  window.OSCStage7B = {
    quantise, measurements, statistics, propagation, gradients, buoyancy, machine,
    motorStep, generatorLoad,
    pendulumPeriod, pendulumGravity, pendulumTrialPeriod, pendulumSummary,
    pendulumUncertainty, pendulumStopwatchReading, pendulumGraphFit
  };
})();
