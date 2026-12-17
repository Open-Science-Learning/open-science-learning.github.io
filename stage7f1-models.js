(function (root) {
  function key(x, y) {
    return x + ',' + y;
  }

  function ends(p) {
    return [key(p.x - 1, p.y), key(p.x + 1, p.y)];
  }

  function gaussianSolve(A) {
    const N = A.length;
    for (let i = 0; i < N; i++) {
      let pivot = i;
      for (let j = i + 1; j < N; j++) {
        if (Math.abs(A[j][i]) > Math.abs(A[pivot][i])) pivot = j;
      }
      const tmp = A[i];
      A[i] = A[pivot];
      A[pivot] = tmp;
      const d = A[i][i];
      if (Math.abs(d) < 1e-18) continue;
      for (let j = i; j <= N; j++) A[i][j] /= d;
      for (let k = 0; k < N; k++) {
        if (k === i) continue;
        const f = A[k][i];
        if (f === 0) continue;
        for (let j = i; j <= N; j++) A[k][j] -= f * A[i][j];
      }
    }
    return A.map(row => row[N]);
  }

  // Check whether wire index `skipIdx` is redundant (lies on a pure-wire cycle)
  function findCycleWires(wires) {
    const adj = new Map();
    wires.forEach(([u, v], idx) => {
      if (!adj.has(u)) adj.set(u, []);
      if (!adj.has(v)) adj.set(v, []);
      adj.get(u).push({ to: v, idx });
      adj.get(v).push({ to: u, idx });
    });
    return wires.map(([u, v], skipIdx) => {
      if (u === v) return true;
      const seen = new Set([u]);
      const queue = [u];
      while (queue.length) {
        const cur = queue.shift();
        for (const edge of adj.get(cur) || []) {
          if (edge.idx === skipIdx) continue;
          if (edge.to === v) return true;
          if (!seen.has(edge.to)) {
            seen.add(edge.to);
            queue.push(edge.to);
          }
        }
      }
      return false;
    });
  }

  // Solve signed conventional current (from w[0] to w[1]) on each wire using exact KCL Laplacian
  // On any tree of wires this gives the unique KCL current; on a pure-wire cycle it gives
  // the deterministic equal-wire-resistance split with zero circulating loop current.
  function solveWireCurrents(wires, injections) {
    const wireCurrents = new Array(wires.length).fill(0);
    if (!wires.length) return wireCurrents;

    const adj = new Map();
    wires.forEach(([u, v], idx) => {
      if (!adj.has(u)) adj.set(u, []);
      if (!adj.has(v)) adj.set(v, []);
      adj.get(u).push({ to: v, idx });
      adj.get(v).push({ to: u, idx });
    });

    const visited = new Set();
    for (const start of adj.keys()) {
      if (visited.has(start)) continue;
      const compNodes = [];
      const compWireSet = new Set();
      const queue = [start];
      visited.add(start);
      while (queue.length) {
        const u = queue.shift();
        compNodes.push(u);
        for (const edge of adj.get(u) || []) {
          compWireSet.add(edge.idx);
          if (!visited.has(edge.to)) {
            visited.add(edge.to);
            queue.push(edge.to);
          }
        }
      }
      if (compNodes.length <= 1) continue;

      // Ground node 0 of this wire component; solve L * phi = I_inj for remaining nodes
      const unkNodes = compNodes.slice(1);
      const idxMap = new Map(unkNodes.map((k, i) => [k, i]));
      const M = unkNodes.length;
      const A = Array.from({ length: M }, () => Array(M + 1).fill(0));
      for (const node of unkNodes) {
        A[idxMap.get(node)][M] = injections.get(node) || 0;
      }
      for (const wIdx of compWireSet) {
        const [u, v] = wires[wIdx];
        if (u === v) continue;
        const iu = idxMap.has(u) ? idxMap.get(u) : -1;
        const iv = idxMap.has(v) ? idxMap.get(v) : -1;
        if (iu >= 0) {
          A[iu][iu] += 1;
          if (iv >= 0) A[iu][iv] -= 1;
        }
        if (iv >= 0) {
          A[iv][iv] += 1;
          if (iu >= 0) A[iv][iu] -= 1;
        }
      }
      const phi = gaussianSolve(A);
      const pot = node => (idxMap.has(node) ? phi[idxMap.get(node)] : 0);
      for (const wIdx of compWireSet) {
        const [u, v] = wires[wIdx];
        const curr = pot(u) - pot(v); // conventional current u -> v
        wireCurrents[wIdx] = Math.abs(curr) < 1e-11 ? 0 : curr;
      }
    }
    return wireCurrents;
  }

  function solveNetwork(parts, wires, defaultResistance, options = {}) {
    if (typeof defaultResistance !== 'number' || !Number.isFinite(defaultResistance) || defaultResistance <= 0) {
      throw new RangeError('defaultResistance must be a positive finite number');
    }
    const rBat = options.batteryResistance ?? 0.01;
    const rAmm = options.ammeterResistance ?? 0.01;
    const rVolt = options.voltmeterResistance ?? 1e9;
    if (!Number.isFinite(rBat) || rBat <= 0) throw new RangeError('batteryResistance must be positive');

    const batteries = parts.filter(p => p.t === 'Battery');
    const ambiguousWires = findCycleWires(wires);
    if (!batteries.length) {
      return {
        msg: 'Add a battery.',
        read: [],
        partCurrents: parts.map(() => 0),
        wireCurrents: wires.map(() => 0),
        ambiguousWires,
        hasAmbiguousLoop: false,
        kclMaxResidual: 0,
      };
    }

    const all = [...new Set(parts.flatMap(ends).concat(wires.flat()))];
    const parent = Object.fromEntries(all.map(k => [k, k]));
    function root(k) {
      while (parent[k] !== k) k = parent[k];
      return k;
    }
    for (const [a, b] of wires) {
      parent[root(a)] = root(b);
    }

    const ref = root(ends(batteries[0])[0]);
    const nodes = [...new Set(all.map(root))].filter(k => k !== ref);
    const idx = k => nodes.indexOf(k);
    const N = nodes.length;
    const A = Array.from({ length: N }, () => Array(N + 1).fill(0));
    for (let i = 0; i < N; i++) A[i][i] = 1e-12;

    function stamp(a, b, g, j = 0) {
      const i = idx(a);
      const k = idx(b);
      if (i >= 0) {
        A[i][i] += g;
        A[i][N] -= j;
        if (k >= 0) A[i][k] -= g;
      }
      if (k >= 0) {
        A[k][k] += g;
        A[k][N] += j;
        if (i >= 0) A[k][i] -= g;
      }
    }

    function res(p) {
      if (p.t === 'Resistor') return typeof p.r === 'number' && Number.isFinite(p.r) && p.r > 0 ? p.r : defaultResistance;
      if (p.t === 'Voltmeter') return rVolt;
      if (p.t === 'Ammeter') return rAmm;
      return rBat;
    }

    function emf(p) {
      return (p.emf ?? 6) * (p.polarity ?? 1);
    }

    for (const p of parts) {
      const [a, b] = ends(p).map(root);
      if (a !== b) {
        stamp(a, b, 1 / res(p), p.t === 'Battery' ? emf(p) / rBat : 0);
      }
    }

    const sol = gaussianSolve(A);
    const pot = k => (k === ref ? 0 : sol[idx(k)]);

    const read = parts.map(p => {
      const [a, b] = ends(p).map(root);
      const dv = pot(b) - pot(a);
      if (p.t === 'Battery') return (emf(p) - dv) / rBat;
      if (p.t === 'Voltmeter') return dv;
      return dv / res(p);
    });

    // Signed conventional current flowing left->right (ends(p)[0] -> ends(p)[1]) inside each part
    const partCurrents = parts.map((p, i) => {
      const [a, b] = ends(p).map(root);
      const dv = pot(b) - pot(a);
      let cur;
      if (p.t === 'Battery') cur = (emf(p) - dv) / rBat;
      else if (p.t === 'Voltmeter') cur = -dv / rVolt;
      else cur = -dv / res(p);
      return Math.abs(cur) < 1e-11 ? 0 : cur;
    });

    // Build per-terminal current injections into the wire graph
    const injections = new Map();
    for (const k of all) injections.set(k, 0);
    parts.forEach((p, i) => {
      const [a, b] = ends(p);
      const cur = partCurrents[i];
      injections.set(a, (injections.get(a) || 0) - cur);
      injections.set(b, (injections.get(b) || 0) + cur);
    });

    const wireCurrents = solveWireCurrents(wires, injections);

    // Verify KCL at every terminal node: net injection from parts - net outgoing wire currents = 0
    const netOut = new Map();
    for (const k of all) netOut.set(k, 0);
    wires.forEach(([u, v], i) => {
      const cur = wireCurrents[i];
      netOut.set(u, (netOut.get(u) || 0) + cur);
      netOut.set(v, (netOut.get(v) || 0) - cur);
    });
    let kclMaxResidual = 0;
    for (const k of all) {
      const r = Math.abs((injections.get(k) || 0) - (netOut.get(k) || 0));
      if (r > kclMaxResidual) kclMaxResidual = r;
    }

    const hasAmbiguousLoop = ambiguousWires.some((isCyc, i) => isCyc && Math.abs(wireCurrents[i]) > 1e-6);

    const currents = batteries.map(p => Math.abs(read[parts.indexOf(p)]));
    const shorted = parts.filter(p => p.t === 'Resistor' && ends(p).map(root)[0] === ends(p).map(root)[1]).length;
    const msg =
      (batteries.length === 1
        ? 'Battery current: ' + currents[0].toFixed(3) + ' A'
        : currents.map((c, i) => 'Battery ' + (i + 1) + ': ' + c.toFixed(3) + ' A').join(' · ')) +
      (batteries.some(p => ends(p).map(root)[0] === ends(p).map(root)[1])
        ? ' · Short circuit across battery terminals.'
        : currents.every(c => c < 1e-7)
          ? ' · Open circuit or no net current'
          : currents.some((c, i) => c > Math.abs(emf(batteries[i])) / 0.1 && c > 1)
            ? ' · High battery current: check connections and EMFs'
            : '') +
      (shorted ? ' · ' + shorted + ' resistor(s) bypassed by wires' : '');

    return {
      msg,
      read,
      partCurrents,
      wireCurrents,
      ambiguousWires,
      hasAmbiguousLoop,
      kclMaxResidual,
    };
  }

  // Monotonic, bounded illustrative particle speed (px/s) for equal wire cross-section
  function particleSpeed(currentAmp, options = {}) {
    if (typeof currentAmp !== 'number' || !Number.isFinite(currentAmp)) {
      throw new RangeError('currentAmp must be finite');
    }
    const minCurrent = options.minCurrent ?? 1e-6;
    const vMax = options.vMax ?? 115;
    const iHalf = options.iHalf ?? 1.0;
    const mag = Math.abs(currentAmp);
    if (mag < minCurrent) return 0;
    return (vMax * mag) / (mag + iHalf);
  }

  // Sample evenly spaced particle positions along a polyline path
  function samplePolyline(pts, spacing, phasePx) {
    if (!Array.isArray(pts) || pts.length < 2 || spacing <= 0) return [];
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0];
      const dy = pts[i][1] - pts[i - 1][1];
      const len = Math.hypot(dx, dy);
      if (len > 1e-6) {
        segs.push({ x: pts[i - 1][0], y: pts[i - 1][1], ux: dx / len, uy: dy / len, start: total, len });
        total += len;
      }
    }
    if (total < 1e-6) return [];

    let offset = ((phasePx % spacing) + spacing) % spacing;
    const out = [];
    let sIdx = 0;
    for (let d = offset; d < total; d += spacing) {
      while (sIdx < segs.length - 1 && d > segs[sIdx].start + segs[sIdx].len) {
        sIdx++;
      }
      const s = segs[sIdx];
      const local = d - s.start;
      out.push({
        x: s.x + s.ux * local,
        y: s.y + s.uy * local,
        ux: s.ux,
        uy: s.uy,
      });
    }
    return out;
  }

  const api = {
    key,
    ends,
    solveNetwork,
    particleSpeed,
    samplePolyline,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.Stage7F1Models = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
