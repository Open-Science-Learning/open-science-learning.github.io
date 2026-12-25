/* Domain scientific models: Medical & nuclear physics (PET scanning reconstruction). */
((root) => {
  'use strict';

  function requireFinite(name, val) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new RangeError(name + ' must be a finite number');
    }
  }

  function requireRange(name, val, min, max) {
    requireFinite(name, val);
    if (val < min || val > max) {
      throw new RangeError(name + ' must be between ' + min + ' and ' + max);
    }
  }

  function requireEvenDetectors(count) {
    requireRange('detectorCount', count, 16, 128);
    if (!Number.isInteger(count) || count % 2 !== 0) {
      throw new RangeError('detectorCount must be an even integer between 16 and 128');
    }
  }

  function requireGridSize(gridSize) {
    requireRange('gridSize', gridSize, 64, 128);
    if (!Number.isInteger(gridSize)) {
      throw new RangeError('gridSize must be an integer between 64 and 128');
    }
  }

  function requireBatchCount(batchCount) {
    requireRange('batchCount', batchCount, 10, 5000);
    if (!Number.isInteger(batchCount)) {
      throw new RangeError('batchCount must be an integer between 10 and 5000');
    }
  }

  // Deterministic seeded PRNG (Mulberry32)
  function createRng(seed) {
    let state = (Math.floor(Number.isFinite(seed) ? seed : 2026) >>> 0);
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Exact intersection of opposite rays from (x, y) along angleRad with circle of radius R centered at origin
  function intersectRing(x, y, angleRad, ringRadius) {
    requireFinite('x', x);
    requireFinite('y', y);
    requireFinite('angleRad', angleRad);
    requireRange('ringRadius', ringRadius, 0.1, 10000);
    const r2 = x * x + y * y;
    const R2 = ringRadius * ringRadius;
    if (r2 >= R2) {
      throw new RangeError('Source point must lie strictly inside the ring');
    }
    const dx = Math.cos(angleRad);
    const dy = Math.sin(angleRad);
    const b = x * dx + y * dy;
    const c = r2 - R2;
    const disc = Math.max(0, b * b - c);
    const rootDisc = Math.sqrt(disc);
    const t1 = -b - rootDisc;
    const t2 = -b + rootDisc;
    return {
      p1: [x + t1 * dx, y + t1 * dy],
      p2: [x + t2 * dx, y + t2 * dy],
    };
  }

  // Bin an intersection point (px, py) to the nearest detector center on a uniform ring of radius detectorRadius
  function binToDetector(px, py, detectorCount, detectorRadius) {
    requireFinite('px', px);
    requireFinite('py', py);
    requireEvenDetectors(detectorCount);
    requireRange('detectorRadius', detectorRadius, 0.1, 10000);
    const step = (2 * Math.PI) / detectorCount;
    const angle = Math.atan2(py, px);
    let idx = Math.round(angle / step);
    idx = ((idx % detectorCount) + detectorCount) % detectorCount;
    const centerAngle = idx * step;
    return {
      index: idx,
      angle: centerAngle,
      point: [detectorRadius * Math.cos(centerAngle), detectorRadius * Math.sin(centerAngle)],
    };
  }

  function detectorPoint(index, detectorCount, detectorRadius) {
    requireEvenDetectors(detectorCount);
    requireRange('detectorRadius', detectorRadius, 0.1, 10000);
    const wrapped = ((Math.floor(index) % detectorCount) + detectorCount) % detectorCount;
    const angle = (wrapped * 2 * Math.PI) / detectorCount;
    return {
      index: wrapped,
      angle,
      point: [detectorRadius * Math.cos(angle), detectorRadius * Math.sin(angle)],
    };
  }

  function pointToLineDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len === 0) return Math.hypot(px - x1, py - y1);
    return Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / len;
  }

  // Sample a single coincidence event (true annihilation pair or optional random/scatter contamination)
  function sampleEvent(params, rng) {
    const {
      mode = 'single',
      hotspot1 = [0, 0],
      hotspot2 = [-30, 20],
      detectorCount = 48,
      ringRadius = 155,
      detectorRadius = 165,
      scatterFraction = 0,
    } = params || {};

    if (mode !== 'single' && mode !== 'two') {
      throw new RangeError('mode must be "single" or "two"');
    }
    requireEvenDetectors(detectorCount);
    requireRange('ringRadius', ringRadius, 0.1, 10000);
    requireRange('detectorRadius', detectorRadius, 0.1, 10000);
    requireRange('scatterFraction', scatterFraction, 0, 0.5);
    if (typeof rng !== 'function') {
      throw new TypeError('rng must be a function');
    }

    const isRandom = scatterFraction > 0 && rng() < scatterFraction;
    if (isRandom) {
      const idx1 = Math.floor(rng() * detectorCount);
      let idx2 = Math.floor(rng() * (detectorCount - 1));
      if (idx2 >= idx1) idx2 += 1;
      const d1 = detectorPoint(idx1, detectorCount, detectorRadius);
      const d2 = detectorPoint(idx2, detectorCount, detectorRadius);
      return {
        kind: 'random',
        hotspotIndex: -1,
        truePoint: null,
        rawP1: d1.point,
        rawP2: d2.point,
        det1: d1.index,
        det2: d2.index,
        p1: d1.point,
        p2: d2.point,
      };
    }

    const useSecond = mode === 'two' && rng() >= 0.5;
    const hp = useSecond ? hotspot2 : hotspot1;
    requireFinite('hotspot.x', hp[0]);
    requireFinite('hotspot.y', hp[1]);
    const angle = rng() * Math.PI;
    const raw = intersectRing(hp[0], hp[1], angle, ringRadius);
    const d1 = binToDetector(raw.p1[0], raw.p1[1], detectorCount, detectorRadius);
    const d2 = binToDetector(raw.p2[0], raw.p2[1], detectorCount, detectorRadius);
    return {
      kind: 'true',
      hotspotIndex: useSecond ? 1 : 0,
      truePoint: [hp[0], hp[1]],
      rawP1: raw.p1,
      rawP2: raw.p2,
      det1: d1.index,
      det2: d2.index,
      p1: d1.point,
      p2: d2.point,
    };
  }

  // Create a bounded zero-initialized backprojection grid
  function createBackprojectionGrid(gridSize) {
    requireGridSize(gridSize);
    return new Float32Array(gridSize * gridSize);
  }

  // Accumulate one LOR into the unfiltered backprojection grid via symmetric DDA line traversal
  // Coordinates are in physical world units centered at (0,0) covering [-fovRadius, +fovRadius]
  function accumulateLOR(grid, gridSize, fovRadius, x1, y1, x2, y2, weight = 1) {
    requireGridSize(gridSize);
    requireRange('fovRadius', fovRadius, 0.1, 10000);
    requireFinite('x1', x1);
    requireFinite('y1', y1);
    requireFinite('x2', x2);
    requireFinite('y2', y2);
    requireFinite('weight', weight);
    if (!(grid instanceof Float32Array) || grid.length !== gridSize * gridSize) {
      throw new RangeError('grid must be a Float32Array of length gridSize*gridSize');
    }

    const scale = (gridSize - 1) / (2 * fovRadius);
    const gx1 = (x1 + fovRadius) * scale;
    const gy1 = (y1 + fovRadius) * scale;
    const gx2 = (x2 + fovRadius) * scale;
    const gy2 = (y2 + fovRadius) * scale;
    const dx = gx2 - gx1;
    const dy = gy2 - gy1;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    const sx = dx / steps;
    const sy = dy / steps;

    let lastIdx = -1;
    for (let i = 0; i <= steps; i++) {
      const ix = Math.round(gx1 + sx * i);
      const iy = Math.round(gy1 + sy * i);
      if (ix >= 0 && ix < gridSize && iy >= 0 && iy < gridSize) {
        const idx = iy * gridSize + ix;
        if (idx !== lastIdx) {
          grid[idx] += weight;
          lastIdx = idx;
        }
      }
    }
    return grid;
  }

  function gridStats(grid) {
    let maxVal = 0;
    let sum = 0;
    for (let i = 0; i < grid.length; i++) {
      const v = grid[i];
      if (v > maxVal) maxVal = v;
      sum += v;
    }
    return { maxVal, sum };
  }

  // Locate top separated local maxima in physical world coordinates (x, y)
  function findTopPeaks(grid, gridSize, fovRadius, count = 2, minSeparation = 12) {
    requireGridSize(gridSize);
    requireRange('fovRadius', fovRadius, 0.1, 10000);
    const candidates = [];
    for (let iy = 1; iy < gridSize - 1; iy++) {
      for (let ix = 1; ix < gridSize - 1; ix++) {
        const v = grid[iy * gridSize + ix];
        if (v <= 0) continue;
        let isMax = true;
        for (let oy = -1; oy <= 1 && isMax; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (ox === 0 && oy === 0) continue;
            if (grid[(iy + oy) * gridSize + (ix + ox)] > v) {
              isMax = false;
              break;
            }
          }
        }
        if (isMax) {
          const x = (ix / (gridSize - 1)) * (2 * fovRadius) - fovRadius;
          const y = (iy / (gridSize - 1)) * (2 * fovRadius) - fovRadius;
          candidates.push({ x, y, value: v, ix, iy });
        }
      }
    }
    candidates.sort((a, b) => b.value - a.value);
    const chosen = [];
    for (const c of candidates) {
      if (chosen.every(p => Math.hypot(p.x - c.x, p.y - c.y) >= minSeparation)) {
        chosen.push(c);
        if (chosen.length >= count) break;
      }
    }
    return chosen;
  }

  const api = Object.freeze({
    createRng,
    intersectRing,
    binToDetector,
    detectorPoint,
    pointToLineDistance,
    sampleEvent,
    createBackprojectionGrid,
    accumulateLOR,
    gridStats,
    findTopPeaks,
    requireEvenDetectors,
    requireGridSize,
    requireBatchCount
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCMedicalNuclear = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCMedicalNuclear = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
