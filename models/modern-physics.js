/* Domain scientific models: Modern physics (X-ray tube spectrum and attenuation). */
((root) => {
  'use strict';

  // CODATA 2022 exact SI constants:
  // h = 6.62607015e-34 J*s, c = 299792458 m/s, e = 1.602176634e-19 C
  // hc / e = 1.2398419843320026e-6 V*m = 1239.8419843320026 keV*pm
  const HC_KEV_PM = 1239.8419843320026;

  // Standard X-ray anode target atomic transition energies (keV)
  const XRAY_TARGETS = {
    W:  { name: 'Tungsten (W, Z = 74)',    z: 74, kEdgeKeV: 69.525, kAlphaKeV: 59.318, kBetaKeV: 67.244 },
    Mo: { name: 'Molybdenum (Mo, Z = 42)', z: 42, kEdgeKeV: 20.000, kAlphaKeV: 17.479, kBetaKeV: 19.608 },
    Cu: { name: 'Copper (Cu, Z = 29)',     z: 29, kEdgeKeV: 8.979,  kAlphaKeV: 8.048,  kBetaKeV: 8.905 }
  };

  function xrayCutoffPm(kv) {
    if (!(Number.isFinite(kv) && kv > 0)) {
      throw new RangeError('Accelerating voltage kV must be finite and positive.');
    }
    return HC_KEV_PM / kv;
  }

  function xrayHalfValueLayer(mu) {
    if (!(Number.isFinite(mu) && mu > 0)) {
      throw new RangeError('Attenuation coefficient mu must be finite and positive.');
    }
    return Math.LN2 / mu;
  }

  function xrayCharacteristicLines(targetKey, kv) {
    const target = XRAY_TARGETS[targetKey];
    if (!target) throw new RangeError(`Unknown X-ray target: ${targetKey}`);
    if (!(Number.isFinite(kv) && kv > 0)) {
      throw new RangeError('Accelerating voltage kV must be finite and positive.');
    }
    const excited = kv > target.kEdgeKeV;
    return {
      target: target.name,
      z: target.z,
      kEdgeKeV: target.kEdgeKeV,
      excited,
      kAlpha: {
        energyKeV: target.kAlphaKeV,
        wavelengthPm: HC_KEV_PM / target.kAlphaKeV,
        active: excited
      },
      kBeta: {
        energyKeV: target.kBetaKeV,
        wavelengthPm: HC_KEV_PM / target.kBetaKeV,
        active: excited
      }
    };
  }

  // Relative Kramers Bremsstrahlung + characteristic peaks at wavelength lambdaPm (pm)
  // Normalized cleanly against a fixed reference scale (120 kV Tungsten continuum peak)
  // so changing kV or anode visibly scales output without autoscaling.
  function xraySpectrumIntensity(lambdaPm, kv, targetKey = 'W') {
    const target = XRAY_TARGETS[targetKey];
    if (!target) throw new RangeError(`Unknown X-ray target: ${targetKey}`);
    if (!(Number.isFinite(lambdaPm) && lambdaPm > 0)) return 0;
    const lMin = xrayCutoffPm(kv);
    if (lambdaPm <= lMin) return 0;

    // Kramers' law: I_brem(lambda) ~ Z * (lambda / lMin - 1) / lambda^2
    // Reference peak of (lambda/lMin - 1)/lambda^2 occurs at lambda = 2*lMin with value 1/(4*lMin^2).
    const lMinRef = HC_KEV_PM / 120;
    const refPeak = 74 / (4 * lMinRef * lMinRef);
    const brem = (target.z * (lambdaPm / lMin - 1) / (lambdaPm * lambdaPm)) / refPeak;

    let charPeak = 0;
    if (kv > target.kEdgeKeV) {
      const overvoltage = Math.pow((kv / target.kEdgeKeV) - 1, 1.5);
      const lAlpha = HC_KEV_PM / target.kAlphaKeV;
      const lBeta = HC_KEV_PM / target.kBetaKeV;
      const sigma = 1.6; // pm display broadening
      const gAlpha = Math.exp(-0.5 * ((lambdaPm - lAlpha) / sigma) ** 2);
      const gBeta = Math.exp(-0.5 * ((lambdaPm - lBeta) / sigma) ** 2);
      charPeak = Math.min(0.92, 4.0 * overvoltage) * (gAlpha + 0.28 * gBeta);
    }
    return brem + charPeak;
  }

  const api = Object.freeze({
    HC_KEV_PM,
    XRAY_TARGETS,
    xrayCutoffPm,
    xrayHalfValueLayer,
    xrayCharacteristicLines,
    xraySpectrumIntensity
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCModernPhysics = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCModernPhysics = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
