(() => {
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

  // Physically calibrated Planckian blackbody RGB approximation (CIE 1931 2-deg locus, D65 white ~6500 K)
  // Guaranteed never to turn green at solar/intermediate temperatures.
  function planckianRgb(tempK) {
    const T = Math.max(1000, Math.min(40000, tempK)) / 100;
    let r, g, b;
    if (T <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(T) - 161.1195681661;
      b = T <= 19 ? 0 : 138.5177312231 * Math.log(T - 10) - 305.0447927307;
    } else {
      r = 329.698727446 * Math.pow(T - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(T - 60, -0.0755148492);
      b = 255;
    }
    const clamp255 = v => Math.max(0, Math.min(255, Math.round(v)));
    return { r: clamp255(r), g: clamp255(g), b: clamp255(b) };
  }

  // Linear limb-darkening law: I(mu)/I(1) = 1 - u * (1 - mu), where mu = sqrt(1 - rNorm^2)
  function limbDarkeningFactor(rNorm, u = 0.6) {
    const rn = Math.max(0, Math.min(1, rNorm));
    const mu = Math.sqrt(Math.max(0, 1 - rn * rn));
    return 1 - u * (1 - mu);
  }

  function limbDarkeningStops(tempK, u = 0.6) {
    const base = planckianRgb(tempK);
    const radii = [0, 0.4, 0.7, 0.9, 1.0];
    return radii.map(rNorm => {
      const f = limbDarkeningFactor(rNorm, u);
      // Slight gamma perception lift so limb stays clearly visible against background
      const scale = Math.pow(f, 0.75);
      const r = Math.max(0, Math.min(255, Math.round(base.r * scale)));
      const g = Math.max(0, Math.min(255, Math.round(base.g * scale)));
      const b = Math.max(0, Math.min(255, Math.round(base.b * scale)));
      return { offset: `${Math.round(rNorm * 100)}%`, color: `rgb(${r},${g},${b})`, factor: f };
    });
  }

  window.OSCStage8BModels = {
    HC_KEV_PM,
    XRAY_TARGETS,
    xrayCutoffPm,
    xrayHalfValueLayer,
    xrayCharacteristicLines,
    xraySpectrumIntensity,
    planckianRgb,
    limbDarkeningFactor,
    limbDarkeningStops
  };
})();
