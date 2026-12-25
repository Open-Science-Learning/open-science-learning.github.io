/* Domain scientific models: Circuits (potentiometer, metre/Wheatstone bridges, DC circuit builder). */
((root) => {
  'use strict';

  function requireFinite(name, val) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new RangeError(name + ' must be a finite number');
    }
  }

  function requirePositive(name, val) {
    requireFinite(name, val);
    if (val <= 0) throw new RangeError(name + ' must be positive');
  }

  function requireRange(name, val, min, max) {
    requireFinite(name, val);
    if (val < min || val > max) {
      throw new RangeError(name + ' must be between ' + min + ' and ' + max);
    }
  }

  // Tab 1: Potentiometer (preserves existing 10 kOhm galvanometer branch convention)
  function potentiometerState(vSupply, eCell, xCm, rgOhm = 10000) {
    requireRange('vSupply', vSupply, 1, 12);
    requireRange('eCell', eCell, 0.1, 12);
    requireRange('xCm', xCm, 0, 100);
    requirePositive('rgOhm', rgOhm);

    const vWire = vSupply * (xCm / 100);
    const diffV = vWire - eCell;
    const currentA = diffV / rgOhm;
    const currentMicroA = currentA * 1e6;
    const balanceCm = (100 * eCell) / vSupply;
    const balanceOnWire = balanceCm >= 0 && balanceCm <= 100;
    const nearNull = Math.abs(diffV) < 0.006;

    return Object.freeze({
      vSupply,
      eCell,
      xCm,
      vWire,
      diffV,
      currentA,
      currentMicroA,
      balanceCm: balanceOnWire ? balanceCm : null,
      balanceOnWire,
      nearNull
    });
  }

  // Tab 2: Metre Bridge
  // Left gap: unknown resistance X (ohm), Right gap: known resistance R (ohm).
  // Uniform 100 cm slide wire of resistance rWireOhm (default 10 ohm).
  // Supply V_s has negative at left (A, x=0) and positive at right (B, x=100).
  // Top junction between X and R is at V_top = V_s * X / (X + R).
  // Jockey at x cm is at V_wire = V_s * x / 100.
  // Balance when V_top = V_wire => X / (X + R) = x / 100 => X / R = x / (100 - x).
  function metreBridge(vSupply, rKnown, xUnknown, xCm, rgOhm = 1000, rWireOhm = 10) {
    requireRange('vSupply', vSupply, 1, 12);
    requireRange('rKnown', rKnown, 1, 1000);
    requireRange('xUnknown', xUnknown, 1, 1000);
    requireRange('xCm', xCm, 0, 100);
    requirePositive('rgOhm', rgOhm);
    requireRange('rWireOhm', rWireOhm, 0, 1000);

    const frac = xCm / 100;
    const vTop = vSupply * (xUnknown / (xUnknown + rKnown));
    const vWire = vSupply * frac;
    const diffV = vWire - vTop;

    const rThTop = (xUnknown * rKnown) / (xUnknown + rKnown);
    const rThWire = rWireOhm * frac * (1 - frac);
    const rTotal = rgOhm + rThTop + rThWire;
    const currentA = diffV / rTotal;
    const currentMicroA = currentA * 1e6;

    const balanceCm = 100 * (xUnknown / (xUnknown + rKnown));
    const inferredX = (xCm > 0 && xCm < 100) ? rKnown * (xCm / (100 - xCm)) : null;
    const nearNull = Math.abs(diffV) < 0.008;

    return Object.freeze({
      vSupply,
      rKnown,
      xUnknown,
      xCm,
      vTop,
      vWire,
      diffV,
      rThTop,
      rThWire,
      currentA,
      currentMicroA,
      balanceCm,
      inferredX,
      nearNull
    });
  }

  // Tab 3: Wheatstone Bridge
  // Top-left R1, bottom-left R2, top-right R3, bottom-right X (unknown).
  // Supply V_s connected across top node (+V_s) and bottom node (0 V).
  // Left node V_left = V_s * R2 / (R1 + R2); Right node V_right = V_s * X / (R3 + X).
  // Balance when V_left = V_right => R1 / R2 = R3 / X => X = R2 * R3 / R1.
  function wheatstoneBridge(vSupply, r1, r2, r3, xUnknown, rgOhm = 1000) {
    requireRange('vSupply', vSupply, 1, 12);
    requireRange('r1', r1, 1, 1000);
    requireRange('r2', r2, 1, 1000);
    requireRange('r3', r3, 1, 1000);
    requireRange('xUnknown', xUnknown, 1, 1000);
    requirePositive('rgOhm', rgOhm);

    const vLeft = vSupply * (r2 / (r1 + r2));
    const vRight = vSupply * (xUnknown / (r3 + xUnknown));
    const diffV = vLeft - vRight;

    const rThLeft = (r1 * r2) / (r1 + r2);
    const rThRight = (r3 * xUnknown) / (r3 + xUnknown);
    const rTotal = rgOhm + rThLeft + rThRight;
    const currentA = diffV / rTotal;
    const currentMicroA = currentA * 1e6;

    const balanceX = (r2 * r3) / r1;
    const nearNull = Math.abs(diffV) < 0.008;

    return Object.freeze({
      vSupply,
      r1,
      r2,
      r3,
      xUnknown,
      vLeft,
      vRight,
      diffV,
      rThLeft,
      rThRight,
      currentA,
      currentMicroA,
      balanceX,
      nearNull
    });
  }

  const G_OFF = 1e-9;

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

  // Evaluate monotone piecewise-linear DC branch I(v) where v = phi(a) - phi(b)
  // Returns { i, g } where i is conventional current a -> b and g = dI/dv > 0.
  function evalBranch(p, v, defaultResistance, opts) {
    const rBat = opts.batteryResistance;
    const rAmm = opts.ammeterResistance;
    const rVolt = opts.voltmeterResistance;
    const rClosed = opts.closedResistance;

    switch (p.t) {
      case 'Battery': {
        const E = (p.emf ?? 6) * (p.polarity ?? 1);
        const g = 1 / rBat;
        // Battery raises potential from a to b by E when polarity === 1:
        // v = phi(a) - phi(b), so i_{a->b} = (v + E) / rBat
        return { i: (v + E) * g, g };
      }
      case 'Resistor': {
        const r = typeof p.r === 'number' && Number.isFinite(p.r) && p.r > 0 ? p.r : defaultResistance;
        const g = 1 / r;
        return { i: v * g, g };
      }
      case 'Ammeter': {
        const g = 1 / rAmm;
        return { i: v * g, g };
      }
      case 'Voltmeter': {
        const g = 1 / rVolt;
        return { i: v * g, g };
      }
      case 'Switch': {
        const closed = p.closed !== false;
        const g = closed ? 1 / rClosed : G_OFF;
        return { i: v * g, g };
      }
      case 'Fuse': {
        const blown = !!p.blown;
        const g = blown ? G_OFF : 1 / rClosed;
        return { i: v * g, g };
      }
      case 'Lamp': {
        // Illustrative quasi-static filament lamp:
        // cold R = 2 ohm for |v| <= 1 V, hot differential R = 10 ohm for |v| > 1 V
        const av = Math.abs(v);
        const s = v >= 0 ? 1 : -1;
        if (av <= 1) {
          return { i: v * 0.5, g: 0.5 };
        }
        return { i: s * (0.5 + (av - 1) * 0.1), g: 0.1 };
      }
      case 'LED': {
        // Polarised LED: forward knee 2 V, differential R = 20 ohm, ideal reverse blocking
        const pol = p.polarity === -1 ? -1 : 1;
        const vf = pol * v;
        if (vf > 2) {
          const g = 1 / 20 + G_OFF;
          const iFwd = (vf - 2) / 20 + vf * G_OFF;
          return { i: pol * iFwd, g };
        }
        return { i: v * G_OFF, g: G_OFF };
      }
      case 'Buzzer': {
        // Non-polar DC buzzer: symmetric continuous 100 ohm resistive load in either polarity.
        // Sound/indicator threshold (|V| >= 3 V) is applied post-solve so I(V) stays continuous.
        const g = 1 / 100;
        return { i: v * g, g };
      }
      default: {
        const g = 1 / defaultResistance;
        return { i: v * g, g };
      }
    }
  }

  function stepFuseDose(fuse, currentA, dtSec) {
    if (!Number.isFinite(currentA) || !Number.isFinite(dtSec) || dtSec < 0) {
      throw new RangeError('currentA and non-negative dtSec must be finite numbers');
    }
    const rating = typeof fuse.rating === 'number' && Number.isFinite(fuse.rating) && fuse.rating > 0
      ? fuse.rating
      : 1;
    const prevDose = typeof fuse.dose === 'number' && Number.isFinite(fuse.dose) && fuse.dose >= 0
      ? fuse.dose
      : 0;
    if (fuse.blown) {
      return { blown: true, dose: Math.min(1, Math.max(prevDose, 1)), trippedNow: false };
    }
    if (dtSec === 0) {
      return { blown: false, dose: prevDose, trippedNow: false };
    }
    const ratio = Math.abs(currentA) / rating;
    if (ratio <= 1) {
      return { blown: false, dose: prevDose, trippedNow: false };
    }
    const rate = ratio * ratio - 1;
    const nextDose = prevDose + rate * dtSec;
    if (nextDose >= 1 - 1e-12) {
      return { blown: true, dose: 1, trippedNow: true };
    }
    return { blown: false, dose: nextDose, trippedNow: false };
  }

  function lampBrightness(powerW) {
    if (!Number.isFinite(powerW) || powerW <= 1e-6) return 0;
    return powerW / (powerW + 4);
  }

  function ledBrightness(forwardCurrentA) {
    if (!Number.isFinite(forwardCurrentA) || forwardCurrentA <= 1e-6) return 0;
    return forwardCurrentA / (forwardCurrentA + 0.02);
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
        const curr = pot(u) - pot(v);
        wireCurrents[wIdx] = Math.abs(curr) < 1e-11 ? 0 : curr;
      }
    }
    return wireCurrents;
  }

  function solveNetwork(parts, wires, defaultResistance, options = {}) {
    if (typeof defaultResistance !== 'number' || !Number.isFinite(defaultResistance) || defaultResistance <= 0) {
      throw new RangeError('defaultResistance must be a positive finite number');
    }
    const opts = {
      batteryResistance: options.batteryResistance ?? 0.01,
      ammeterResistance: options.ammeterResistance ?? 0.01,
      voltmeterResistance: options.voltmeterResistance ?? 1e9,
      closedResistance: options.closedResistance ?? 0.01,
      maxIter: options.maxIter ?? 60,
    };
    if (!Number.isFinite(opts.batteryResistance) || opts.batteryResistance <= 0) {
      throw new RangeError('batteryResistance must be positive');
    }

    const batteries = parts.filter(p => p.t === 'Battery');
    const ambiguousWires = findCycleWires(wires);
    if (!batteries.length) {
      return {
        msg: 'Add a battery.',
        read: [],
        partCurrents: parts.map(() => 0),
        partVoltages: parts.map(() => 0),
        partPowers: parts.map(() => 0),
        partStates: parts.map(p => ({ type: p.t, active: false, brightness: 0, blown: !!p.blown, closed: p.closed !== false })),
        wireCurrents: wires.map(() => 0),
        ambiguousWires,
        hasAmbiguousLoop: false,
        kclMaxResidual: 0,
        powerBalanceResidual: 0,
        converged: true,
        iterations: 0,
      };
    }

    const all = [...new Set(parts.flatMap(ends).concat(wires.flat()))];
    const parent = Object.fromEntries(all.map(k => [k, k]));
    function findRoot(k) {
      while (parent[k] !== k) k = parent[k];
      return k;
    }
    for (const [a, b] of wires) {
      parent[findRoot(a)] = findRoot(b);
    }

    const ref = findRoot(ends(batteries[0])[0]);
    const nodes = [...new Set(all.map(findRoot))].filter(k => k !== ref);
    const idxMap = new Map(nodes.map((k, i) => [k, i]));
    const N = nodes.length;
    const partRoots = parts.map(p => ends(p).map(findRoot));

    let phi = new Float64Array(N);

    function nodePotential(r, vec) {
      if (r === ref) return 0;
      const i = idxMap.get(r);
      return i === undefined ? 0 : vec[i];
    }

    function computeResidual(vec) {
      const res = new Float64Array(N);
      for (let i = 0; i < N; i++) res[i] = 1e-12 * vec[i];
      for (let pi = 0; pi < parts.length; pi++) {
        const [ra, rb] = partRoots[pi];
        if (ra === rb) continue;
        const va = nodePotential(ra, vec);
        const vb = nodePotential(rb, vec);
        const { i: cur } = evalBranch(parts[pi], va - vb, defaultResistance, opts);
        const ia = idxMap.get(ra);
        const ib = idxMap.get(rb);
        if (ia !== undefined) res[ia] += cur;
        if (ib !== undefined) res[ib] -= cur;
      }
      let maxAbs = 0;
      for (let i = 0; i < N; i++) {
        const a = Math.abs(res[i]);
        if (a > maxAbs) maxAbs = a;
      }
      return maxAbs;
    }

    let converged = false;
    let iterations = 0;
    let residual = computeResidual(phi);

    for (let iter = 1; iter <= opts.maxIter; iter++) {
      iterations = iter;
      const A = Array.from({ length: N }, () => Array(N + 1).fill(0));
      for (let i = 0; i < N; i++) A[i][i] = 1e-12;

      for (let pi = 0; pi < parts.length; pi++) {
        const [ra, rb] = partRoots[pi];
        if (ra === rb) continue;
        const va = nodePotential(ra, phi);
        const vb = nodePotential(rb, phi);
        const v = va - vb;
        const { i: cur, g } = evalBranch(parts[pi], v, defaultResistance, opts);
        const iEq = cur - g * v;
        const ia = idxMap.get(ra);
        const ib = idxMap.get(rb);
        if (ia !== undefined) {
          A[ia][ia] += g;
          A[ia][N] -= iEq;
          if (ib !== undefined) A[ia][ib] -= g;
        }
        if (ib !== undefined) {
          A[ib][ib] += g;
          A[ib][N] += iEq;
          if (ia !== undefined) A[ib][ia] -= g;
        }
      }

      const nextRaw = N > 0 ? gaussianSolve(A) : [];
      if (nextRaw.some(x => !Number.isFinite(x))) {
        converged = false;
        break;
      }

      // Backtracking line search to guarantee monotone residual decrease across piecewise knees
      let bestPhi = null;
      let bestRes = Infinity;
      let alpha = 1;
      for (let ls = 0; ls < 8; ls++) {
        const cand = new Float64Array(N);
        for (let i = 0; i < N; i++) cand[i] = phi[i] + alpha * (nextRaw[i] - phi[i]);
        const candRes = computeResidual(cand);
        if (candRes < bestRes) {
          bestRes = candRes;
          bestPhi = cand;
        }
        if (candRes <= residual * (1 - 1e-4) || candRes < 1e-11) break;
        alpha *= 0.5;
      }

      let maxDelta = 0;
      for (let i = 0; i < N; i++) {
        const d = Math.abs(bestPhi[i] - phi[i]);
        if (d > maxDelta) maxDelta = d;
      }
      phi = bestPhi;
      residual = bestRes;

      if (residual < 1e-9 && maxDelta < 1e-9) {
        converged = true;
        break;
      }
    }

    if (!converged && residual < 1e-7) {
      converged = true;
    }

    if (!converged) {
      return {
        msg: 'Circuit solver did not converge. Check connections.',
        read: parts.map(() => 0),
        partCurrents: parts.map(() => 0),
        partVoltages: parts.map(() => 0),
        partPowers: parts.map(() => 0),
        partStates: parts.map(p => ({ type: p.t, active: false, brightness: 0, blown: !!p.blown, closed: p.closed !== false })),
        wireCurrents: wires.map(() => 0),
        ambiguousWires,
        hasAmbiguousLoop: false,
        kclMaxResidual: residual,
        powerBalanceResidual: NaN,
        converged: false,
        iterations,
      };
    }

    const pot = k => nodePotential(k, phi);

    const partVoltages = [];
    const partCurrents = [];
    const partPowers = [];
    const partStates = [];
    const read = [];

    let suppliedPower = 0;
    let dissipatedPower = 0;

    parts.forEach((p, idx) => {
      const [ra, rb] = partRoots[idx];
      const va = pot(ra);
      const vb = pot(rb);
      const vab = va - vb; // phi(a) - phi(b)
      const dv = vb - va;  // phi(b) - phi(a)
      const { i: curRaw } = evalBranch(p, vab, defaultResistance, opts);
      const cur = Math.abs(curRaw) < 1e-11 ? 0 : curRaw;

      partVoltages.push(vab);
      partCurrents.push(cur);

      if (p.t === 'Battery') {
        const E = (p.emf ?? 6) * (p.polarity ?? 1);
        read.push(cur);
        // Ideal EMF supplies E * cur; internal resistance dissipates cur^2 * rBat
        suppliedPower += E * cur;
        dissipatedPower += cur * cur * opts.batteryResistance;
        partPowers.push(E * cur - cur * cur * opts.batteryResistance);
        partStates.push({ type: 'Battery', active: Math.abs(cur) > 1e-6, brightness: 0 });
      } else if (p.t === 'Voltmeter') {
        read.push(dv);
        const pw = vab * cur;
        dissipatedPower += pw;
        partPowers.push(pw);
        partStates.push({ type: 'Voltmeter', active: Math.abs(dv) > 1e-6, brightness: 0 });
      } else if (p.t === 'Lamp') {
        const pw = Math.max(0, vab * cur);
        read.push(-cur);
        dissipatedPower += vab * cur;
        partPowers.push(pw);
        partStates.push({
          type: 'Lamp',
          active: pw > 1e-4,
          brightness: lampBrightness(pw),
          powerW: pw,
          voltageV: Math.abs(vab),
          currentA: Math.abs(cur),
        });
      } else if (p.t === 'LED') {
        const pol = p.polarity === -1 ? -1 : 1;
        const vf = pol * vab;
        const iFwd = Math.max(0, pol * cur);
        const pw = Math.max(0, vab * cur);
        read.push(-cur);
        dissipatedPower += vab * cur;
        partPowers.push(pw);
        partStates.push({
          type: 'LED',
          active: vf > 2 && iFwd > 1e-5,
          reverseBiased: vf < -1e-4,
          brightness: vf > 2 ? ledBrightness(iFwd) : 0,
          forwardVoltageV: vf,
          forwardCurrentA: iFwd,
          powerW: pw,
        });
      } else if (p.t === 'Buzzer') {
        const vMag = Math.abs(vab);
        const active = vMag >= 3.0 - 1e-9;
        const pw = Math.max(0, vab * cur);
        read.push(-cur);
        dissipatedPower += vab * cur;
        partPowers.push(pw);
        partStates.push({
          type: 'Buzzer',
          active,
          reverseBiased: false,
          voltageV: vMag,
          currentA: Math.abs(cur),
          powerW: pw,
        });
      } else if (p.t === 'Fuse') {
        const rating = typeof p.rating === 'number' && Number.isFinite(p.rating) && p.rating > 0 ? p.rating : 1;
        const pw = Math.max(0, vab * cur);
        read.push(-cur);
        dissipatedPower += vab * cur;
        partPowers.push(pw);
        partStates.push({
          type: 'Fuse',
          blown: !!p.blown,
          overloaded: !p.blown && Math.abs(cur) > rating,
          rating,
          dose: p.dose || 0,
          currentA: Math.abs(cur),
        });
      } else if (p.t === 'Switch') {
        const closed = p.closed !== false;
        const pw = Math.max(0, vab * cur);
        read.push(-cur);
        dissipatedPower += vab * cur;
        partPowers.push(pw);
        partStates.push({
          type: 'Switch',
          closed,
          active: closed && Math.abs(cur) > 1e-6,
          currentA: Math.abs(cur),
        });
      } else {
        read.push(-cur);
        const pw = vab * cur;
        dissipatedPower += pw;
        partPowers.push(pw);
        partStates.push({ type: p.t, active: Math.abs(cur) > 1e-6, brightness: 0 });
      }
    });

    const powerBalanceResidual = Math.abs(suppliedPower - dissipatedPower);

    // Per-terminal current injections into wire graph
    const injections = new Map();
    for (const k of all) injections.set(k, 0);
    parts.forEach((p, i) => {
      const [a, b] = ends(p);
      const cur = partCurrents[i];
      injections.set(a, (injections.get(a) || 0) - cur);
      injections.set(b, (injections.get(b) || 0) + cur);
    });

    const wireCurrents = solveWireCurrents(wires, injections);

    // Verify KCL at every terminal node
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

    const batRead = parts
      .map((p, i) => (p.t === 'Battery' ? Math.abs(read[i]) : null))
      .filter(v => v !== null);
    const maxI = Math.max(0, ...batRead);
    const anyBlown = parts.some(p => p.t === 'Fuse' && p.blown);
    const anyBuzzerOn = partStates.some(s => s.type === 'Buzzer' && s.active);

    let msg;
    if (maxI > 100) {
      msg = 'Short circuit detected: add resistance or a load in series with the battery.';
    } else if (maxI < 1e-5) {
      msg = anyBlown
        ? 'Fuse blown (open circuit). Replace the fuse after reducing current.'
        : 'Open circuit: connect a closed path from one battery terminal to the other.';
    } else {
      msg = batRead.length === 1
        ? 'Battery current: ' + batRead[0].toFixed(3) + ' A'
        : 'Battery currents: ' + batRead.map((v, i) => 'B' + (i + 1) + ' ' + v.toFixed(3) + ' A').join(' · ');
      if (anyBuzzerOn) msg += ' · Buzzer active';
      if (anyBlown) msg += ' · Blown fuse open';
    }

    return {
      msg,
      read,
      partCurrents,
      partVoltages,
      partPowers,
      partStates,
      wireCurrents,
      ambiguousWires,
      hasAmbiguousLoop,
      kclMaxResidual,
      powerBalanceResidual,
      converged,
      iterations,
    };
  }

  function particleSpeed(currentA) {
    const mag = Math.abs(currentA);
    if (!Number.isFinite(mag) || mag < 1e-6) return 0;
    return 18 + 142 * (1 - Math.exp(-mag / 0.85));
  }

  function samplePolyline(pts, spacing, phase) {
    if (!pts || pts.length < 2 || !Number.isFinite(spacing) || spacing <= 0) return [];
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0];
      const dy = pts[i][1] - pts[i - 1][1];
      const len = Math.hypot(dx, dy);
      if (len > 1e-6) {
        segs.push({ x0: pts[i - 1][0], y0: pts[i - 1][1], ux: dx / len, uy: dy / len, len, start: total });
        total += len;
      }
    }
    if (total < 6) return [];
    const offset = ((phase % spacing) + spacing) % spacing;
    const out = [];
    let s = offset < 6 ? offset + spacing * 0.5 : offset;
    if (s > total - 6) s = total * 0.5;
    let segIdx = 0;
    while (s <= total - 4) {
      while (segIdx < segs.length - 1 && s > segs[segIdx].start + segs[segIdx].len) segIdx++;
      const seg = segs[segIdx];
      const local = s - seg.start;
      out.push({
        x: seg.x0 + seg.ux * local,
        y: seg.y0 + seg.uy * local,
        ux: seg.ux,
        uy: seg.uy,
      });
      s += spacing;
    }
    return out;
  }

  const api = Object.freeze({
    potentiometerState,
    metreBridge,
    wheatstoneBridge,
    evalBranch,
    stepFuseDose,
    lampBrightness,
    ledBrightness,
    solveNetwork,
    particleSpeed,
    samplePolyline,
    findCycleWires
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCCircuits = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCCircuits = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
