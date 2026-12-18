/* Stage 7G: Representative Stellar Life Cycle models and H-R coordinate helpers.
 * Pure ES/browser UMD module. Uses SI constants internally for Stefan-Boltzmann
 * and Wien calculations. Track values are explicitly labelled schematic
 * solar-metallicity (Z ~ 0.014-0.02) representative stages anchored to standard
 * astrophysics references (Carroll & Ostlie; Kippenhahn & Weigert; NASA Imagine
 * the Universe), not high-precision continuous isochrone interpolations.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OSCStage7G = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CONSTANTS = Object.freeze({
    T_SUN: 5772,            // K (IAU 2015 nominal solar effective temperature)
    L_SUN: 3.828e26,        // W (IAU 2015 nominal solar luminosity)
    R_SUN: 6.957e8,         // m (IAU 2015 nominal solar radius)
    SIGMA: 5.670374419e-8,  // W m^-2 K^-4 (Stefan-Boltzmann constant)
    WIEN_B: 2.897771955e-3, // m K (Wien displacement constant)
    UNIVERSE_AGE_GYR: 13.8  // Gyr (approximate age of the Universe)
  });

  const HR_BOUNDS = Object.freeze({
    T_MAX: 50000,
    T_MIN: 2000,
    LOG_L_MIN: -5,
    LOG_L_MAX: 6
  });

  function assertFinitePositive(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      throw new RangeError(name + ' must be a finite positive number');
    }
  }

  /**
   * Computes stellar radius from luminosity (in L_sun) and effective temperature (in K)
   * using L = 4 * pi * R^2 * sigma * T^4.
   * Returns both solar-radius units and SI metres.
   */
  function radiusFromLuminosityAndTemp(luminositySolar, temperatureK) {
    assertFinitePositive(luminositySolar, 'luminositySolar');
    assertFinitePositive(temperatureK, 'temperatureK');
    const L = luminositySolar * CONSTANTS.L_SUN;
    const radiusM = Math.sqrt(L / (4 * Math.PI * CONSTANTS.SIGMA * Math.pow(temperatureK, 4)));
    // Exact solar-normalized check: R/R_sun = sqrt(L_rel) * (T_sun/T)^2
    const radiusSolar = Math.sqrt(luminositySolar) * Math.pow(CONSTANTS.T_SUN / temperatureK, 2);
    return {
      radiusSolar,
      radiusM,
      luminosityW: L
    };
  }

  /**
   * Wien's displacement law peak wavelength in nanometres.
   */
  function peakWavelengthNm(temperatureK) {
    assertFinitePositive(temperatureK, 'temperatureK');
    return (CONSTANTS.WIEN_B / temperatureK) * 1e9;
  }

  /**
   * Spectral class estimate from effective temperature (for normal/evolved stars).
   */
  function spectralClass(temperatureK, kind) {
    if (kind === 'black-hole') return 'Compact remnant (BH)';
    if (kind === 'neutron-star') return 'Compact remnant (NS)';
    if (kind === 'white-dwarf') return 'White dwarf (D)';
    if (kind === 'black-dwarf') return 'Cooled remnant';
    if (kind === 'nebula') return 'Ionising core + nebula';
    if (kind === 'supernova') return 'Core-collapse event';
    assertFinitePositive(temperatureK, 'temperatureK');
    if (temperatureK >= 30000) return 'O';
    if (temperatureK >= 10000) return 'B';
    if (temperatureK >= 7500) return 'A';
    if (temperatureK >= 6000) return 'F';
    if (temperatureK >= 5200) return 'G';
    if (temperatureK >= 3700) return 'K';
    return 'M';
  }

  /**
   * Illustrative RGB colour from effective surface temperature.
   */
  function temperatureToColor(temperatureK, kind) {
    if (kind === 'black-hole') return '#11161d';
    if (kind === 'black-dwarf') return '#2e3844';
    if (kind === 'neutron-star') return '#bfe9ff';
    if (kind === 'supernova') return '#fff4cf';
    const T = Math.max(2000, Math.min(45000, temperatureK));
    const logT = Math.log10(T);
    const stops = [
      { t: Math.log10(2500), r: 235, g: 92, b: 58 },
      { t: Math.log10(3500), r: 245, g: 132, b: 78 },
      { t: Math.log10(4800), r: 250, g: 194, b: 120 },
      { t: Math.log10(5772), r: 255, g: 234, b: 170 },
      { t: Math.log10(7500), r: 244, g: 246, b: 255 },
      { t: Math.log10(11000), r: 194, g: 222, b: 255 },
      { t: Math.log10(20000), r: 142, g: 192, b: 255 },
      { t: Math.log10(40000), r: 108, g: 162, b: 255 }
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (logT >= a.t && logT <= b.t) {
        const u = (logT - a.t) / (b.t - a.t);
        const r = Math.round(a.r + (b.r - a.r) * u);
        const g = Math.round(a.g + (b.g - a.g) * u);
        const bl = Math.round(a.b + (b.b - a.b) * u);
        return 'rgb(' + r + ',' + g + ',' + bl + ')';
      }
    }
    const last = stops[stops.length - 1];
    return 'rgb(' + last.r + ',' + last.g + ',' + last.b + ')';
  }

  /**
   * Maps effective temperature (reversed log axis) and luminosity (log axis)
   * to normalized [0, 1] x [0, 1] coordinates inside the H-R plot area.
   */
  function hrNormalized(temperatureK, luminositySolar) {
    assertFinitePositive(temperatureK, 'temperatureK');
    assertFinitePositive(luminositySolar, 'luminositySolar');
    const logT = Math.log10(temperatureK);
    const logTMax = Math.log10(HR_BOUNDS.T_MAX);
    const logTMin = Math.log10(HR_BOUNDS.T_MIN);
    const x = (logTMax - logT) / (logTMax - logTMin);
    const logL = Math.log10(luminositySolar);
    const y = (HR_BOUNDS.LOG_L_MAX - logL) / (HR_BOUNDS.LOG_L_MAX - HR_BOUNDS.LOG_L_MIN);
    return { x, y };
  }

  /**
   * Converts radius in solar units to an illustrative diagram radius (px) using
   * a monotonic logarithmic scale so compact remnants, normal stars, and supergiants
   * can all be compared visually without disappearing or clipping away.
   */
  function illustrativeDiagramRadius(radiusSolar, maxPx) {
    assertFinitePositive(radiusSolar, 'radiusSolar');
    const limit = typeof maxPx === 'number' && maxPx > 0 ? maxPx : 78;
    // Maps 0.00001 R_sun -> ~4 px, 1 R_sun -> ~28 px, 1000 R_sun -> ~72 px
    const logR = Math.log10(radiusSolar);
    const t = (logR - (-5)) / (3.2 - (-5));
    const clamped = Math.max(0, Math.min(1, t));
    return 4 + clamped * (limit - 4);
  }

  /**
   * Representative schematic evolutionary tracks for five initial masses.
   * Each stage includes:
   * - id, label, kind
   * - T (effective surface temperature, K)
   * - L (bolometric luminosity, L_sun)
   * - durationText (approximate representative timescale / note)
   * - coreProcess (physical mechanism inside the star)
   * - summary (short student-facing description)
   * - discreteTransitionFromPrev (true when preceded by mass ejection or supernova;
   *   UI must NOT draw a smooth evolutionary line across this transition)
   * - projectedFuture (true if this stage occurs after the current age of the Universe)
   * - remnantQualification (optional note on metallicity/mass-loss sensitivity)
   */
  const TRACKS = Object.freeze([
    {
      massSolar: 0.5,
      label: '0.5 M\u2609',
      category: 'Low-mass red dwarf',
      msLifetimeText: '~55 to 100 Gyr (exceeds age of Universe)',
      provenanceNote: 'Schematic solar-metallicity red dwarf track. Because the Universe is ~13.8 Gyr old, no 0.5 M\u2609 star has completed its main-sequence phase yet.',
      stages: [
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          T: 3000,
          L: 0.4,
          durationText: '~100 Myr',
          coreProcess: 'Gravitational contraction heating the core',
          summary: 'A collapsing molecular cloud heats slowly toward hydrogen ignition.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'main-sequence',
          label: 'Main sequence (red dwarf)',
          kind: 'star',
          T: 3600,
          L: 0.04,
          durationText: '~55 to 100 Gyr',
          coreProcess: 'Steady core hydrogen fusion (p-p chain)',
          summary: 'Full convection circulates almost all hydrogen through the core, giving an extraordinarily long lifetime.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'blue-dwarf-future',
          label: 'Brightening late stage (projected)',
          kind: 'star',
          T: 4800,
          L: 0.25,
          durationText: 'Future (> 13.8 Gyr)',
          coreProcess: 'Hydrogen nearing exhaustion; gradual heating',
          summary: 'Projected far-future phase: stars this small brighten and warm slightly rather than swelling into large red giants.',
          discreteTransitionFromPrev: false,
          projectedFuture: true
        },
        {
          id: 'white-dwarf-future',
          label: 'Helium white dwarf (projected)',
          kind: 'white-dwarf',
          T: 12000,
          L: 0.01,
          durationText: 'Future (> 13.8 Gyr)',
          coreProcess: 'No active fusion; electron degeneracy pressure',
          summary: 'Once hydrogen is spent, the star cools quietly as a dense helium white dwarf with no planetary nebula.',
          discreteTransitionFromPrev: true,
          projectedFuture: true,
          remnantQualification: 'Projected future remnant; too young a universe to contain evolved 0.5 M\u2609 white dwarfs.'
        }
      ]
    },
    {
      massSolar: 1,
      label: '1 M\u2609',
      category: 'Sun-like star',
      msLifetimeText: '~10 Gyr',
      provenanceNote: 'Schematic solar-metallicity 1 M\u2609 track anchored to present-day solar parameters (T = 5772 K, L = 1 L\u2609) and standard textbook giant/white-dwarf phases.',
      stages: [
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          T: 3800,
          L: 2.0,
          durationText: '~30 to 50 Myr',
          coreProcess: 'Gravitational contraction toward fusion threshold',
          summary: 'Infalling gas releases gravitational potential energy until the core reaches ~15 million K.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'main-sequence',
          label: 'Main sequence (Sun today)',
          kind: 'star',
          T: 5772,
          L: 1.0,
          durationText: '~10 Gyr',
          coreProcess: 'Core hydrogen fusion (p-p chain)',
          summary: 'Hydrostatic equilibrium balances inward gravity against outward thermal and radiation pressure.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'subgiant',
          label: 'Subgiant',
          kind: 'star',
          T: 5000,
          L: 3.5,
          durationText: '~1 to 2 Gyr',
          coreProcess: 'Hydrogen fusion in a shell around an inert helium core',
          summary: 'Core hydrogen is exhausted, so the envelope begins expanding and cooling.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'red-giant',
          label: 'Red giant branch',
          kind: 'giant',
          T: 3400,
          L: 600,
          durationText: '~1 Gyr (tip shorter)',
          coreProcess: 'Hydrogen shell burning; shrinking helium core',
          summary: 'The outer envelope swells to roughly a hundred times the Sun\'s radius while the surface cools and reddens.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'horizontal-branch',
          label: 'Horizontal branch',
          kind: 'giant',
          T: 4800,
          L: 55,
          durationText: '~100 Myr',
          coreProcess: 'Core helium fusion (triple-alpha) + H shell',
          summary: 'After helium ignition, the star contracts slightly, warms up, and burns helium steadily into carbon and oxygen.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'agb',
          label: 'Asymptotic giant branch',
          kind: 'giant',
          T: 3100,
          L: 3000,
          durationText: '~20 Myr',
          coreProcess: 'Helium and hydrogen shell burning around C-O core',
          summary: 'Thermal pulses and strong stellar winds drive off the outer layers into space.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'planetary-nebula',
          label: 'Planetary nebula',
          kind: 'nebula',
          T: 38000,
          L: 1500,
          durationText: '~10 to 50 kyr',
          coreProcess: 'Exposed hot core ionising ejected gas shells',
          summary: 'UV photons from the uncovered core make the expanding envelope glow briefly before dispersing.',
          discreteTransitionFromPrev: true,
          projectedFuture: false
        },
        {
          id: 'white-dwarf',
          label: 'Carbon-oxygen white dwarf',
          kind: 'white-dwarf',
          T: 15000,
          L: 0.02,
          durationText: 'Cooling over tens of Gyr',
          coreProcess: 'No active fusion; electron degeneracy pressure',
          summary: 'An Earth-sized remnant (~0.55 M\u2609) that slowly radiates away its stored thermal energy.',
          discreteTransitionFromPrev: true,
          projectedFuture: false,
          remnantQualification: 'Typical final remnant mass is ~0.5 to 0.6 M\u2609 after mass loss on the giant branches.'
        }
      ]
    },
    {
      massSolar: 5,
      label: '5 M\u2609',
      category: 'Intermediate-mass star',
      msLifetimeText: '~100 Myr',
      provenanceNote: 'Schematic solar-metallicity intermediate-mass track showing the higher luminosity, shorter lifetime, and helium-burning blue loop.',
      stages: [
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          T: 4800,
          L: 40,
          durationText: '~1 Myr',
          coreProcess: 'Rapid gravitational contraction',
          summary: 'Higher gravity drives a much faster collapse toward the main sequence.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'main-sequence',
          label: 'Main sequence (B-type)',
          kind: 'star',
          T: 17000,
          L: 700,
          durationText: '~100 Myr',
          coreProcess: 'Core hydrogen fusion (CNO cycle dominant)',
          summary: 'Strong temperature dependence of the CNO cycle burns fuel far faster than in a 1 M\u2609 star.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'red-giant',
          label: 'Red giant',
          kind: 'giant',
          T: 3900,
          L: 2500,
          durationText: '~10 Myr',
          coreProcess: 'Hydrogen shell fusion around a growing helium core',
          summary: 'The star expands rapidly across the H-R diagram while maintaining nearly constant luminosity.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'blue-loop',
          label: 'Blue loop (He-burning)',
          kind: 'giant',
          T: 6200,
          L: 1800,
          durationText: '~15 Myr',
          coreProcess: 'Core helium fusion (triple-alpha)',
          summary: 'While burning helium, intermediate-mass stars can loop back toward hotter temperatures and pass through the Cepheid instability strip.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'agb',
          label: 'Asymptotic giant branch',
          kind: 'giant',
          T: 3300,
          L: 12000,
          durationText: '~2 Myr',
          coreProcess: 'Double shell burning around C-O core',
          summary: 'Intense radiation pressure and winds strip the outer envelope.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'planetary-nebula',
          label: 'Planetary nebula',
          kind: 'nebula',
          T: 42000,
          L: 6000,
          durationText: '~10 to 30 kyr',
          coreProcess: 'Hot exposed core photoionising ejected gas',
          summary: 'The ejected envelope expands into space, enriching the interstellar medium with carbon and nitrogen.',
          discreteTransitionFromPrev: true,
          projectedFuture: false
        },
        {
          id: 'white-dwarf',
          label: 'Heavy white dwarf',
          kind: 'white-dwarf',
          T: 22000,
          L: 0.08,
          durationText: 'Cooling over tens of Gyr',
          coreProcess: 'No active fusion; electron degeneracy pressure',
          summary: 'A compact carbon-oxygen white dwarf (~0.9 M\u2609), below the Chandrasekhar limit.',
          discreteTransitionFromPrev: true,
          projectedFuture: false,
          remnantQualification: 'Exact remnant mass (~0.8 to 1.0 M\u2609) depends on mass-loss efficiency during the AGB.'
        }
      ]
    },
    {
      massSolar: 15,
      label: '15 M\u2609',
      category: 'High-mass star',
      msLifetimeText: '~12 Myr',
      provenanceNote: 'Schematic solar-metallicity massive-star track. Final remnant outcome depends on mass loss, binary history, and metallicity.',
      stages: [
        {
          id: 'main-sequence',
          label: 'Main sequence (B-type)',
          kind: 'star',
          T: 30000,
          L: 25000,
          durationText: '~12 Myr',
          coreProcess: 'Core hydrogen fusion (CNO cycle)',
          summary: 'Hot, blue-white, and tens of thousands of times brighter than the Sun, exhausting hydrogen rapidly.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'blue-supergiant',
          label: 'Blue supergiant',
          kind: 'giant',
          T: 18000,
          L: 60000,
          durationText: '~1 Myr',
          coreProcess: 'Core helium fusion; H shell',
          summary: 'Rapidly transitions to burning heavier fuels while remaining extraordinarily luminous.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'red-supergiant',
          label: 'Red supergiant',
          kind: 'giant',
          T: 3500,
          L: 90000,
          durationText: '~0.5 Myr',
          coreProcess: 'Successive C, Ne, O, and Si fusion shells',
          summary: 'Layered fusion shells build an iron core; fusing iron absorbs rather than releases energy.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'supernova',
          label: 'Core-collapse supernova',
          kind: 'supernova',
          T: 20000,
          L: 500000,
          durationText: 'Core collapse ~1 s; bright ~months',
          coreProcess: 'Iron-core collapse and shock-driven explosion',
          summary: 'Illustrative H-R marker only (actual peak briefly exceeds 10\u2079 L\u2609). Disperses heavy elements into the galaxy.',
          discreteTransitionFromPrev: true,
          projectedFuture: false
        },
        {
          id: 'neutron-star',
          label: 'Neutron star',
          kind: 'neutron-star',
          T: 40000,
          L: 0.0002,
          durationText: 'Cooling / spinning remnant',
          coreProcess: 'Neutron degeneracy pressure (no fusion)',
          summary: 'A city-sized remnant (~1.4 M\u2609, radius ~10 to 12 km) supported by neutron degeneracy and nuclear forces.',
          discreteTransitionFromPrev: true,
          projectedFuture: false,
          remnantQualification: 'Remnant type depends on mass loss, explosion energy, and metallicity; shown here as a typical neutron star outcome.'
        }
      ]
    },
    {
      massSolar: 25,
      label: '25 M\u2609',
      category: 'Very high-mass star',
      msLifetimeText: '~7 Myr',
      provenanceNote: 'Schematic solar-metallicity track. No single sharp black-hole mass cutoff exists; mass loss, rotation, and metallicity strongly influence the remnant.',
      stages: [
        {
          id: 'main-sequence',
          label: 'Main sequence (O-type)',
          kind: 'star',
          T: 38000,
          L: 120000,
          durationText: '~7 Myr',
          coreProcess: 'Core hydrogen fusion (CNO cycle)',
          summary: 'Intense UV radiation drives strong stellar winds that shed significant mass even before giant phases.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'yellow-supergiant',
          label: 'Yellow / blue supergiant',
          kind: 'giant',
          T: 9000,
          L: 250000,
          durationText: '~0.6 Myr',
          coreProcess: 'Core helium fusion with strong mass loss',
          summary: 'High luminosity pushes the star near the Eddington limit as outer layers expand.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'red-supergiant',
          label: 'Red supergiant',
          kind: 'giant',
          T: 3400,
          L: 350000,
          durationText: '~0.2 Myr',
          coreProcess: 'Carbon, neon, oxygen, and silicon burning to iron',
          summary: 'Final burning stages speed up dramatically: silicon burns into iron in just days.',
          discreteTransitionFromPrev: false,
          projectedFuture: false
        },
        {
          id: 'supernova',
          label: 'Core-collapse supernova',
          kind: 'supernova',
          T: 25000,
          L: 800000,
          durationText: 'Core collapse ~1 s; bright ~months',
          coreProcess: 'Iron-core collapse (or failed supernova)',
          summary: 'Illustrative H-R marker only (actual peak can exceed 10\u2079 L\u2609). Some very massive cores collapse directly with little bright explosion.',
          discreteTransitionFromPrev: true,
          projectedFuture: false
        },
        {
          id: 'black-hole',
          label: 'Black hole (possible remnant)',
          kind: 'black-hole',
          T: 3000,
          L: 0.00002,
          durationText: 'Indefinite compact remnant',
          coreProcess: 'Gravitational collapse beyond degeneracy limits',
          summary: 'Illustrative placement off the main thermal locus: an isolated black hole emits no ordinary starlight.',
          discreteTransitionFromPrev: true,
          projectedFuture: false,
          remnantQualification: 'No deterministic mass cutoff: high metallicity/winds or rotation can still leave a neutron star in some models.'
        }
      ]
    }
  ]);

  function getTrack(massSolar) {
    const match = TRACKS.find(function (t) {
      return Math.abs(t.massSolar - massSolar) < 1e-6;
    });
    if (!match) {
      throw new RangeError('Unsupported initial mass: ' + massSolar);
    }
    return match;
  }

  function getStageDetails(massSolar, stageIndex) {
    const track = getTrack(massSolar);
    const idx = Math.max(0, Math.min(track.stages.length - 1, Math.floor(stageIndex)));
    const st = track.stages[idx];
    const phys = radiusFromLuminosityAndTemp(st.L, st.T);
    const peakNm = peakWavelengthNm(st.T);
    const hr = hrNormalized(st.T, st.L);
    return {
      track: track,
      stageIndex: idx,
      stage: st,
      radiusSolar: phys.radiusSolar,
      radiusM: phys.radiusM,
      luminosityW: phys.luminosityW,
      peakWavelengthNm: peakNm,
      spectralClass: spectralClass(st.T, st.kind),
      color: temperatureToColor(st.T, st.kind),
      hr: hr,
      diagramRadiusPx: illustrativeDiagramRadius(phys.radiusSolar, 78)
    };
  }

  /**
   * Constant-radius reference line endpoints in H-R space (L/L_sun = (R/R_sun)^2 * (T/T_sun)^4).
   */
  function constantRadiusPoints(radiusSolar, steps) {
    assertFinitePositive(radiusSolar, 'radiusSolar');
    const n = Math.max(2, steps || 24);
    const logTMax = Math.log10(HR_BOUNDS.T_MAX);
    const logTMin = Math.log10(HR_BOUNDS.T_MIN);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const logT = logTMax - (i / n) * (logTMax - logTMin);
      const T = Math.pow(10, logT);
      const L = Math.pow(radiusSolar, 2) * Math.pow(T / CONSTANTS.T_SUN, 4);
      const logL = Math.log10(L);
      if (logL >= HR_BOUNDS.LOG_L_MIN && logL <= HR_BOUNDS.LOG_L_MAX) {
        pts.push({ T: T, L: L, hr: hrNormalized(T, L) });
      }
    }
    return pts;
  }

  return {
    CONSTANTS: CONSTANTS,
    HR_BOUNDS: HR_BOUNDS,
    TRACKS: TRACKS,
    radiusFromLuminosityAndTemp: radiusFromLuminosityAndTemp,
    peakWavelengthNm: peakWavelengthNm,
    spectralClass: spectralClass,
    temperatureToColor: temperatureToColor,
    hrNormalized: hrNormalized,
    illustrativeDiagramRadius: illustrativeDiagramRadius,
    getTrack: getTrack,
    getStageDetails: getStageDetails,
    constantRadiusPoints: constantRadiusPoints
  };
});
