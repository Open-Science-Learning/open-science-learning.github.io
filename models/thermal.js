/* Domain scientific models: Thermal transfer (conduction, convection, radiation). SI units. */
((root) => {
  'use strict';

  const STEFAN_BOLTZMANN = 5.670374419e-8;

  function requireFiniteRange(name, value, min, max) {
    if (!(Number.isFinite(value) && value >= min && value <= max)) {
      throw new RangeError(`${name} must be finite and within [${min}, ${max}].`);
    }
  }

  function celsiusToKelvin(c) {
    if (!Number.isFinite(c)) throw new RangeError('Temperature must be finite.');
    return c + 273.15;
  }

  function kelvinToCelsius(k) {
    if (!Number.isFinite(k)) throw new RangeError('Temperature must be finite.');
    return k - 273.15;
  }

  function conduction(k, area, length, tHot, tCold) {
    requireFiniteRange('Thermal conductivity k', k, 0.1, 400);
    requireFiniteRange('Cross-sectional area A', area, 0.001, 0.1);
    requireFiniteRange('Slab thickness L', length, 0.005, 0.2);
    requireFiniteRange('Left boundary temperature T_left', tHot, 250, 800);
    requireFiniteRange('Right boundary temperature T_right', tCold, 250, 800);

    const deltaT = tHot - tCold;
    const heatRate = (k * area * deltaT) / length;
    const heatFlux = heatRate / area;
    const thermalResistance = length / (k * area);
    const gradient = (tCold - tHot) / length;
    const direction = deltaT > 0 ? 1 : deltaT < 0 ? -1 : 0;

    return {
      heatRate,
      heatFlux,
      thermalResistance,
      deltaT,
      gradient,
      direction,
      temperatureAt(x) {
        requireFiniteRange('Position x', x, 0, length);
        return tHot + (tCold - tHot) * (x / length);
      }
    };
  }

  function convection(h, area, tSurface, tFluid, heatCapacity, time = 0, heaterPosition = 'bottom') {
    requireFiniteRange('Convection coefficient h', h, 1, 100);
    requireFiniteRange('Surface area A', area, 0.001, 1);
    requireFiniteRange('Surface temperature T_s', tSurface, 250, 800);
    requireFiniteRange('Initial fluid temperature T_f', tFluid, 250, 800);
    requireFiniteRange('Fluid heat capacity C', heatCapacity, 100, 5000);
    if (!(Number.isFinite(time) && time >= 0)) {
      throw new RangeError('Time must be finite and non-negative.');
    }
    if (heaterPosition !== 'bottom' && heaterPosition !== 'top') {
      throw new RangeError('Heater position must be "bottom" or "top".');
    }

    const conductance = h * area;
    const tau = heatCapacity / conductance;
    const deltaT0 = tSurface - tFluid;
    const initialHeatRate = conductance * deltaT0;
    const fluidTempAtTime = tSurface - deltaT0 * Math.exp(-time / tau);
    const heatRateAtTime = conductance * (tSurface - fluidTempAtTime);
    const cumulativeEnergy = heatCapacity * (fluidTempAtTime - tFluid);

    let circulation = 'none';
    if (Math.abs(deltaT0) > 1e-12) {
      if ((heaterPosition === 'bottom' && deltaT0 > 0) || (heaterPosition === 'top' && deltaT0 < 0)) {
        circulation = 'circulating';
      } else {
        circulation = 'stratified';
      }
    }

    return {
      initialHeatRate,
      heatRateAtTime,
      tau,
      fluidTempAtTime,
      cumulativeEnergy,
      deltaT0,
      circulation
    };
  }

  function radiation(emissivity, area, tSurface, tEnv) {
    requireFiniteRange('Emissivity', emissivity, 0, 1);
    requireFiniteRange('Surface area A', area, 0.01, 1);
    requireFiniteRange('Surface temperature T', tSurface, 250, 800);
    requireFiniteRange('Surroundings temperature T_env', tEnv, 250, 400);

    const emitted = emissivity * STEFAN_BOLTZMANN * area * Math.pow(tSurface, 4);
    const absorbed = emissivity * STEFAN_BOLTZMANN * area * Math.pow(tEnv, 4);
    const netHeatRate = emitted - absorbed;
    const direction = netHeatRate > 0 ? 1 : netHeatRate < 0 ? -1 : 0;

    return {
      emitted,
      absorbed,
      netHeatRate,
      direction
    };
  }

  const api = Object.freeze({
    STEFAN_BOLTZMANN,
    celsiusToKelvin,
    kelvinToCelsius,
    conduction,
    convection,
    radiation
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCThermal = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCThermal = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
