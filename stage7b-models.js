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

  window.OSCStage7B = { quantise, measurements, statistics, propagation, gradients, buoyancy, machine };
})();
