import assert from 'node:assert/strict';
import models from '../models/medical-nuclear.js';

const {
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
} = models;

let checks = 0;
function near(actual, expected, tol = 1e-9, msg = '') {
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: expected ${expected}, got ${actual} (tol ${tol})`);
  checks++;
}

// 1. Reference ring radius 1: center event horizontal -> opposite detectors
{
  const raw = intersectRing(0, 0, 0, 1);
  near(raw.p1[0], -1, 1e-12, 'center left x');
  near(raw.p1[1], 0, 1e-12, 'center left y');
  near(raw.p2[0], 1, 1e-12, 'center right x');
  near(raw.p2[1], 0, 1e-12, 'center right y');
  const d1 = binToDetector(raw.p1[0], raw.p1[1], 32, 1);
  const d2 = binToDetector(raw.p2[0], raw.p2[1], 32, 1);
  assert.equal(Math.abs(d1.index - d2.index), 16, 'opposite detectors for N=32');
  checks++;
}

// 2. Offset event: raw line passes through true annihilation location before binning
{
  const rng = createRng(42);
  for (let i = 0; i < 40; i++) {
    const x = (rng() - 0.5) * 0.8;
    const y = (rng() - 0.5) * 0.8;
    const a = rng() * Math.PI;
    const raw = intersectRing(x, y, a, 1);
    near(Math.hypot(raw.p1[0], raw.p1[1]), 1, 1e-10, 'raw p1 on ring');
    near(Math.hypot(raw.p2[0], raw.p2[1]), 1, 1e-10, 'raw p2 on ring');
    near(pointToLineDistance(x, y, raw.p1[0], raw.p1[1], raw.p2[0], raw.p2[1]), 0, 1e-10, 'raw LOR passes through source');
  }
}

// 3. Detector binning and symmetry for centered source
{
  const rng = createRng(1234);
  const counts = new Int32Array(4); // quadrants
  const N = 48;
  for (let i = 0; i < 4000; i++) {
    const ev = sampleEvent({
      mode: 'single',
      hotspot1: [0, 0],
      detectorCount: N,
      ringRadius: 1,
      detectorRadius: 1,
      scatterFraction: 0,
    }, rng);
    assert.equal(ev.kind, 'true');
    assert.equal((ev.det1 + N / 2) % N, ev.det2, 'centered source must hit opposite detectors');
    counts[Math.floor(ev.det1 / (N / 4))]++;
    counts[Math.floor(ev.det2 / (N / 4))]++;
    checks++;
  }
  for (let q = 0; q < 4; q++) {
    assert.ok(counts[q] > 1800 && counts[q] < 2200, `quadrant ${q} roughly symmetric: ${counts[q]}`);
    checks++;
  }
}

// 4. Empty backprojection grid is identically zero
{
  const g = createBackprojectionGrid(64);
  const st = gridStats(g);
  assert.equal(st.maxVal, 0);
  assert.equal(st.sum, 0);
  checks += 2;
}

// 5. Reproducible seed & count conservation (including scatter/random fraction)
{
  function runBatch(seed) {
    const rng = createRng(seed);
    const grid = createBackprojectionGrid(64);
    let trueCount = 0;
    let randomCount = 0;
    for (let i = 0; i < 200; i++) {
      const ev = sampleEvent({
        mode: 'two',
        hotspot1: [25, -10],
        hotspot2: [-25, 15],
        detectorCount: 48,
        ringRadius: 155,
        detectorRadius: 165,
        scatterFraction: 0.2,
      }, rng);
      if (ev.kind === 'true') trueCount++;
      else randomCount++;
      assert.ok(ev.det1 >= 0 && ev.det1 < 48 && ev.det2 >= 0 && ev.det2 < 48);
      near(Math.hypot(ev.p1[0], ev.p1[1]), 165, 1e-9, 'detector p1 radius');
      near(Math.hypot(ev.p2[0], ev.p2[1]), 165, 1e-9, 'detector p2 radius');
      accumulateLOR(grid, 64, 165, ev.p1[0], ev.p1[1], ev.p2[0], ev.p2[1], 1);
    }
    assert.equal(trueCount + randomCount, 200, 'count conservation');
    checks++;
    return { grid, trueCount, randomCount };
  }
  const a = runBatch(999);
  const b = runBatch(999);
  assert.equal(a.trueCount, b.trueCount);
  assert.equal(a.randomCount, b.randomCount);
  assert.deepEqual(Array.from(a.grid), Array.from(b.grid));
  assert.ok(a.randomCount > 15 && a.randomCount < 70, `random count reasonable: ${a.randomCount}`);
  checks += 4;
}

// 6. Two separated hotspots recover local maxima within declared resolution tolerance at high counts
{
  const rng = createRng(2026);
  const gridSize = 64;
  const fovRadius = 110; // matches 110 mm reconstruction field of view (pixel ~3.5 mm)
  const scale = 1.4; // 1 mm = 1.4 SVG px
  const h1 = [-30, 0];
  const h2 = [30, 0];
  const grid = createBackprojectionGrid(gridSize);
  for (let i = 0; i < 3000; i++) {
    const ev = sampleEvent({
      mode: 'two',
      hotspot1: [h1[0] * scale, -h1[1] * scale],
      hotspot2: [h2[0] * scale, -h2[1] * scale],
      detectorCount: 64,
      ringRadius: 155,
      detectorRadius: 165,
      scatterFraction: 0,
    }, rng);
    accumulateLOR(grid, gridSize, fovRadius * scale, ev.p1[0], ev.p1[1], ev.p2[0], ev.p2[1], 1);
  }
  const peaks = findTopPeaks(grid, gridSize, fovRadius, 2, 20);
  assert.equal(peaks.length, 2, 'should find 2 separated local maxima');
  const distTo = (p, h) => Math.hypot(p.x - h[0], p.y - h[1]);
  const matchDirect = Math.max(distTo(peaks[0], h1), distTo(peaks[1], h2));
  const matchSwap = Math.max(distTo(peaks[0], h2), distTo(peaks[1], h1));
  const bestErr = Math.min(matchDirect, matchSwap);
  // Tolerance: 10 mm (~2.8 pixels at 64x64 across 220 mm)
  assert.ok(bestErr <= 10, `two-hotspot peak recovery error too large: ${bestErr.toFixed(2)} mm`);
  checks += 2;
}

// 7. Invalid inputs throw RangeError
{
  const rng = createRng(1);
  const throws = (fn, label) => {
    let caught = false;
    try { fn(); } catch (e) { caught = e && e.name === 'RangeError'; }
    assert.ok(caught, `${label} should throw RangeError`);
    checks++;
  };
  throws(() => intersectRing(NaN, 0, 0, 1), 'NaN x');
  throws(() => intersectRing(1, 0, 0, 1), 'source on ring');
  throws(() => binToDetector(1, 0, 17, 1), 'odd detector count');
  throws(() => binToDetector(1, 0, 14, 1), 'too few detectors');
  throws(() => binToDetector(1, 0, 130, 1), 'too many detectors');
  throws(() => createBackprojectionGrid(32), 'grid too small');
  throws(() => createBackprojectionGrid(256), 'grid too large');
  throws(() => sampleEvent({ mode: 'three' }, rng), 'invalid mode');
  throws(() => sampleEvent({ scatterFraction: 0.9 }, rng), 'scatter too high');
  throws(() => detectorPoint(0, 33, 1), 'odd detectorPoint');
}

console.log(`stage7e-models passed (${checks} assertions)`);
