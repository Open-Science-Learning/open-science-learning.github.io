/* Domain scientific models: Mechanics (buoyancy). SI units. */
((root) => {
  'use strict';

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

  const api = Object.freeze({
    buoyancy
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCMechanics = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCMechanics = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
