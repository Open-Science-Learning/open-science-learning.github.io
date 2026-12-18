(() => {
  const STEFAN_BOLTZMANN = 5.670374419e-8;
  const SQRT2 = Math.SQRT2;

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

  function transformer(mode, np, ns, vpRms, frequency, loadResistance) {
    if (mode !== 'ac' && mode !== 'dc') {
      throw new RangeError('Transformer mode must be "ac" or "dc".');
    }
    requireFiniteRange('Primary turns N_p', np, 10, 1000);
    requireFiniteRange('Secondary turns N_s', ns, 10, 1000);
    requireFiniteRange('Primary RMS voltage V_p', vpRms, 0, 24);
    const isOpen = loadResistance === null || loadResistance === undefined || loadResistance === 'open';
    if (!isOpen) {
      requireFiniteRange('Load resistance R', loadResistance, 10, 1000);
    }

    const turnsRatio = ns / np;
    const type = ns > np ? 'step-up' : ns < np ? 'step-down' : 'isolation';

    if (mode === 'dc') {
      return {
        mode: 'dc',
        turnsRatio,
        type,
        isOpen,
        vpRms,
        vpPeak: vpRms,
        vsRms: 0,
        vsPeak: 0,
        isRms: 0,
        isPeak: 0,
        ipRms: null,
        ipPeak: null,
        powerSecondary: 0,
        powerPrimary: null,
        fluxMax: null,
        fluxState: vpRms > 0 ? 'constant' : 'zero'
      };
    }

    requireFiniteRange('Frequency f', frequency, 1, 100);
    const vsRms = vpRms * turnsRatio;
    const vpPeak = vpRms * SQRT2;
    const vsPeak = vsRms * SQRT2;
    const fluxMax = vpPeak / (2 * Math.PI * frequency * np);
    const isRms = isOpen ? 0 : vsRms / loadResistance;
    const isPeak = isRms * SQRT2;
    const ipRms = isRms * turnsRatio;
    const ipPeak = ipRms * SQRT2;
    const powerSecondary = vsRms * isRms;
    const powerPrimary = vpRms * ipRms;

    return {
      mode: 'ac',
      turnsRatio,
      type,
      isOpen,
      vpRms,
      vpPeak,
      vsRms,
      vsPeak,
      isRms,
      isPeak,
      ipRms,
      ipPeak,
      powerSecondary,
      powerPrimary,
      fluxMax,
      fluxState: vpRms > 0 ? 'alternating' : 'zero'
    };
  }

  function transformerWave(phaseRad, state) {
    if (!Number.isFinite(phaseRad)) throw new RangeError('Phase must be finite.');
    if (state.mode === 'dc') {
      return { vp: state.vpRms, vs: 0, flux: state.vpRms > 0 ? 1 : 0, ip: 0, is: 0 };
    }
    const c = Math.cos(phaseRad);
    const s = Math.sin(phaseRad);
    return {
      vp: state.vpPeak * c,
      vs: state.vsPeak * c,
      flux: state.fluxMax * s,
      ip: state.ipPeak * c,
      is: state.isPeak * c
    };
  }

  window.OSCStage7CModels = {
    STEFAN_BOLTZMANN,
    celsiusToKelvin,
    kelvinToCelsius,
    conduction,
    convection,
    radiation,
    transformer,
    transformerWave
  };
})();
