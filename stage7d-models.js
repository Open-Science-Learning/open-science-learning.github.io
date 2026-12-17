(function (root) {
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

  const api = Object.freeze({
    potentiometerState,
    metreBridge,
    wheatstoneBridge
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OSCStage7DModels = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
