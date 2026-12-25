/* Domain scientific models: Astrophysics (stellar life cycle tracks, Planckian RGB, limb darkening). */
((root) => {
  'use strict';


  const TRACKS = Object.freeze([
    {
      massSolar: 0.5,
      label: '0.5 M\u2609 (Very low-mass star)',
      shortLabel: '0.5 M\u2609',
      pathwaySummary: 'Very low-mass stars burn hydrogen so slowly that none have finished their stable phase yet within the current 13.8 billion year age of the Universe.',
      stages: [
        {
          id: 'nebula',
          label: 'Interstellar cloud',
          kind: 'nebula',
          color: '#7aa7c7',
          visualRadius: 68,
          duration: 'A few million years',
          summary: 'A star begins inside a vast interstellar cloud of gas and dust containing hydrogen.',
          keyIdea: 'Hydrogen gas and dust gather in space.',
          projectedFuture: false
        },
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          color: '#e89b5a',
          visualRadius: 46,
          duration: 'About 100 million years',
          summary: 'Internal gravitational attraction pulls the cloud inward, making it collapse and rise in temperature.',
          keyIdea: 'Gravitational collapse heats the core.',
          projectedFuture: false
        },
        {
          id: 'stable-star',
          label: 'Stable star',
          kind: 'stable-star',
          color: '#f29563',
          visualRadius: 40,
          duration: 'About 55 to 100 billion years (longer than the age of the Universe)',
          summary: 'The protostar becomes a stable star when the inward force of gravity is balanced by the outward force from the high temperature in its centre.',
          keyIdea: 'Inward gravity balances outward force from the hot centre.',
          projectedFuture: false
        },
        {
          id: 'white-dwarf',
          label: 'White dwarf',
          kind: 'white-dwarf',
          color: '#d8eeff',
          visualRadius: 18,
          duration: 'Cools slowly over tens of billions of years (projected future)',
          summary: 'In the distant future, once all hydrogen fuel finally runs out, a star this small cools quietly into a white dwarf without expanding into a red giant.',
          keyIdea: 'Projected future remnant once hydrogen is exhausted.',
          projectedFuture: true
        }
      ]
    },
    {
      massSolar: 1,
      label: '1 M\u2609 (Sun-like star)',
      shortLabel: '1 M\u2609',
      pathwaySummary: 'A Sun-like star spends about 10 billion years as a stable star before expanding into a red giant and ending as a planetary nebula with a white dwarf at its centre.',
      stages: [
        {
          id: 'nebula',
          label: 'Interstellar cloud',
          kind: 'nebula',
          color: '#7aa7c7',
          visualRadius: 70,
          duration: 'A few million years',
          summary: 'A star is formed from an interstellar cloud of gas and dust that contains hydrogen.',
          keyIdea: 'Cloud of hydrogen gas and dust.',
          projectedFuture: false
        },
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          color: '#f0a654',
          visualRadius: 50,
          duration: 'About 30 to 50 million years',
          summary: 'Internal gravitational attraction pulls the cloud together, causing it to collapse and increase in temperature.',
          keyIdea: 'Gravity pulls matter inward and heats the core.',
          projectedFuture: false
        },
        {
          id: 'stable-star',
          label: 'Stable star',
          kind: 'stable-star',
          color: '#ffdf7e',
          visualRadius: 48,
          duration: 'About 10 billion years',
          summary: 'The protostar becomes a stable star when the inward force of gravitational attraction is balanced by the outward force from the high temperature in the centre.',
          keyIdea: 'Balanced forces while hydrogen fuses into helium in the core.',
          projectedFuture: false
        },
        {
          id: 'red-giant',
          label: 'Red giant',
          kind: 'red-giant',
          color: '#ec6e43',
          visualRadius: 88,
          duration: 'About 1 billion years',
          summary: 'When most of the hydrogen in the centre has been converted to helium, the star runs low on core fuel and expands into a much larger, cooler red giant.',
          keyIdea: 'Core hydrogen converted to helium; outer layers swell.',
          projectedFuture: false
        },
        {
          id: 'planetary-nebula',
          label: 'Planetary nebula',
          kind: 'planetary-nebula',
          color: '#4fd1c5',
          visualRadius: 76,
          duration: 'About 10,000 to 50,000 years',
          summary: 'The red giant sheds its outer gas layers into space, forming a glowing planetary nebula with a hot white dwarf star at its centre.',
          keyIdea: 'Outer layers drift away, exposing the dense core.',
          projectedFuture: false
        },
        {
          id: 'white-dwarf',
          label: 'White dwarf',
          kind: 'white-dwarf',
          color: '#dff2ff',
          visualRadius: 18,
          duration: 'Cools slowly over tens of billions of years',
          summary: 'The gas shell disperses, leaving behind a compact, hot white dwarf at the centre that slowly cools over billions of years.',
          keyIdea: 'Dense remnant with no remaining nuclear fuel.',
          projectedFuture: false
        }
      ]
    },
    {
      massSolar: 5,
      label: '5 M\u2609 (Intermediate-mass star)',
      shortLabel: '5 M\u2609',
      pathwaySummary: 'An intermediate-mass star burns through its hydrogen much faster than the Sun, swells into a large red giant, and leaves a planetary nebula with a white dwarf at its centre.',
      stages: [
        {
          id: 'nebula',
          label: 'Interstellar cloud',
          kind: 'nebula',
          color: '#7aa7c7',
          visualRadius: 72,
          duration: 'About 1 million years',
          summary: 'A dense interstellar cloud of hydrogen gas and dust begins to gather under gravity.',
          keyIdea: 'Larger cloud of hydrogen gas and dust.',
          projectedFuture: false
        },
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          color: '#f2b86d',
          visualRadius: 54,
          duration: 'About 1 million years',
          summary: 'Stronger internal gravity collapses the cloud faster, rapidly raising the central temperature.',
          keyIdea: 'Faster gravitational collapse and heating.',
          projectedFuture: false
        },
        {
          id: 'stable-star',
          label: 'Stable star',
          kind: 'stable-star',
          color: '#b8dcff',
          visualRadius: 56,
          duration: 'About 100 million years',
          summary: 'Inward gravitational attraction is balanced by the strong outward force from the very hot centre. The star shines bright blue-white and uses hydrogen far faster.',
          keyIdea: 'Balanced forces; shorter stable lifetime than a Sun-like star.',
          projectedFuture: false
        },
        {
          id: 'red-giant',
          label: 'Red giant',
          kind: 'red-giant',
          color: '#e8683c',
          visualRadius: 96,
          duration: 'About 10 to 20 million years',
          summary: 'Once most central hydrogen has been converted to helium, the star expands into a bright red giant.',
          keyIdea: 'Core hydrogen exhausted; outer layers expand and cool.',
          projectedFuture: false
        },
        {
          id: 'planetary-nebula',
          label: 'Planetary nebula',
          kind: 'planetary-nebula',
          color: '#4fd1c5',
          visualRadius: 80,
          duration: 'About 10,000 to 30,000 years',
          summary: 'The outer layers are blown off to form a planetary nebula with a hot white dwarf at its centre.',
          keyIdea: 'Glowing gas shell surrounds the exposed central core.',
          projectedFuture: false
        },
        {
          id: 'white-dwarf',
          label: 'White dwarf',
          kind: 'white-dwarf',
          color: '#e3f4ff',
          visualRadius: 20,
          duration: 'Cools slowly over tens of billions of years',
          summary: 'A dense white dwarf remains at the centre and gradually radiates away its heat.',
          keyIdea: 'Compact white dwarf remnant cooling in space.',
          projectedFuture: false
        }
      ]
    },
    {
      massSolar: 15,
      label: '15 M\u2609 (High-mass star)',
      shortLabel: '15 M\u2609',
      pathwaySummary: 'A high-mass star expands into a red supergiant, explodes as a supernova leaving a neutron star at its centre, and seeds a nebula that can form new stars with planets.',
      stages: [
        {
          id: 'nebula',
          label: 'Interstellar cloud',
          kind: 'nebula',
          color: '#7aa7c7',
          visualRadius: 74,
          duration: 'A few hundred thousand years',
          summary: 'A massive interstellar cloud of gas and dust containing hydrogen starts to draw together.',
          keyIdea: 'Massive cloud of hydrogen gas and dust.',
          projectedFuture: false
        },
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          color: '#e3c894',
          visualRadius: 58,
          duration: 'About 100,000 years',
          summary: 'Powerful internal gravitational attraction compresses the cloud quickly, heating the centre to extreme temperatures.',
          keyIdea: 'Rapid gravitational collapse and heating.',
          projectedFuture: false
        },
        {
          id: 'stable-star',
          label: 'Stable star',
          kind: 'stable-star',
          color: '#94c6ff',
          visualRadius: 62,
          duration: 'About 12 million years',
          summary: 'Inward gravity is balanced by the intense outward force from the hot centre. Because it burns fuel so quickly, it runs out of core hydrogen in only millions of years.',
          keyIdea: 'Balanced forces; burns through hydrogen rapidly.',
          projectedFuture: false
        },
        {
          id: 'red-supergiant',
          label: 'Red supergiant',
          kind: 'red-supergiant',
          color: '#e55432',
          visualRadius: 108,
          duration: 'About 1 to 2 million years',
          summary: 'When most of the hydrogen in the centre has been converted to helium, this massive star expands enormously into a red supergiant.',
          keyIdea: 'Expands into a red supergiant as heavier elements fuse in the core.',
          projectedFuture: false
        },
        {
          id: 'supernova',
          label: 'Supernova',
          kind: 'supernova',
          color: '#fff0b8',
          visualRadius: 96,
          duration: 'Core collapses in ~1 second; glows brightly for months',
          summary: 'The red supergiant explodes as a supernova, blasting out a nebula containing hydrogen and new heavier elements.',
          keyIdea: 'Explosive death creates and disperses heavier elements.',
          projectedFuture: false
        },
        {
          id: 'neutron-star',
          label: 'Neutron star',
          kind: 'neutron-star',
          color: '#a8e4ff',
          visualRadius: 14,
          duration: 'Persists for billions of years',
          summary: 'The collapsed core left behind at the centre of the supernova is an extraordinarily dense neutron star.',
          keyIdea: 'Dense neutron star left at the centre.',
          projectedFuture: false
        },
        {
          id: 'new-stars-planets',
          label: 'New stars & planets',
          kind: 'new-stars-planets',
          color: '#ffd97a',
          visualRadius: 34,
          duration: 'Forms over millions of years from the enriched nebula',
          summary: 'The nebula from the supernova, rich in hydrogen and heavier elements, may later collapse to form new stars with orbiting planets.',
          keyIdea: 'Supernova nebula recycles material into new star systems.',
          projectedFuture: false
        }
      ]
    },
    {
      massSolar: 25,
      label: '25 M\u2609 (Very high-mass star)',
      shortLabel: '25 M\u2609',
      pathwaySummary: 'A very high-mass star swells into a red supergiant, explodes as a supernova that can leave a black hole at its centre, and disperses a nebula that may form new stars and planets.',
      stages: [
        {
          id: 'nebula',
          label: 'Interstellar cloud',
          kind: 'nebula',
          color: '#7aa7c7',
          visualRadius: 76,
          duration: 'A few hundred thousand years',
          summary: 'A very massive interstellar cloud of hydrogen gas and dust begins to pull inward.',
          keyIdea: 'Very massive cloud of hydrogen gas and dust.',
          projectedFuture: false
        },
        {
          id: 'protostar',
          label: 'Protostar',
          kind: 'protostar',
          color: '#d8cfab',
          visualRadius: 60,
          duration: 'Less than 100,000 years',
          summary: 'Intense internal gravitational attraction collapses the cloud and rapidly heats its centre.',
          keyIdea: 'Gravitational collapse heats the core to fusion temperatures.',
          projectedFuture: false
        },
        {
          id: 'stable-star',
          label: 'Stable star',
          kind: 'stable-star',
          color: '#7ab6ff',
          visualRadius: 66,
          duration: 'About 7 million years',
          summary: 'Inward gravitational attraction is balanced by the huge outward force from the hot centre. It races through its hydrogen fuel faster than smaller stars.',
          keyIdea: 'Balanced forces; very short stable lifetime.',
          projectedFuture: false
        },
        {
          id: 'red-supergiant',
          label: 'Red supergiant',
          kind: 'red-supergiant',
          color: '#df482b',
          visualRadius: 112,
          duration: 'Less than 1 million years',
          summary: 'After most hydrogen in the centre is converted to helium, the star swells into an immense red supergiant.',
          keyIdea: 'Core hydrogen exhausted; expands into a red supergiant.',
          projectedFuture: false
        },
        {
          id: 'supernova',
          label: 'Supernova',
          kind: 'supernova',
          color: '#fff2c2',
          visualRadius: 100,
          duration: 'Core collapses in ~1 second; glows brightly for months',
          summary: 'The red supergiant explodes as a supernova, forming a nebula containing hydrogen and new heavier elements.',
          keyIdea: 'Supernova spreads hydrogen and heavier elements across space.',
          projectedFuture: false
        },
        {
          id: 'black-hole',
          label: 'Black hole',
          kind: 'black-hole',
          color: '#11161d',
          visualRadius: 24,
          duration: 'Persists indefinitely',
          summary: 'The remaining core is so massive that gravity crushes it into a black hole at the centre (depending on mass loss, some very massive stars can still leave a neutron star).',
          keyIdea: 'Extreme gravity leaves a black hole at the centre.',
          projectedFuture: false
        },
        {
          id: 'new-stars-planets',
          label: 'New stars & planets',
          kind: 'new-stars-planets',
          color: '#ffd97a',
          visualRadius: 34,
          duration: 'Forms over millions of years from the enriched nebula',
          summary: 'The expanding nebula from the supernova contains hydrogen and heavier elements that may form new stars with orbiting planets.',
          keyIdea: 'Supernova nebula can seed new stars and planets.',
          projectedFuture: false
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

  function getStage(massSolar, stageIndex) {
    const track = getTrack(massSolar);
    const idx = Math.max(0, Math.min(track.stages.length - 1, Math.floor(stageIndex)));
    return {
      track: track,
      stageIndex: idx,
      stage: track.stages[idx]
    };
  }

  /**
   * Samples a continuous progress value in [0, stages.length - 1] for smooth
   * life-cycle animation between consecutive stages.
   */
  function sampleTrack(massSolar, progress) {
    const track = getTrack(massSolar);
    const maxP = track.stages.length - 1;
    const p = Number.isFinite(progress) ? Math.max(0, Math.min(maxP, progress)) : 0;
    const i0 = Math.min(maxP, Math.floor(p));
    const i1 = Math.min(maxP, i0 + 1);
    const frac = i0 === i1 ? 0 : p - i0;
    const activeIndex = Math.round(p);
    return {
      track: track,
      progress: p,
      maxProgress: maxP,
      fromIndex: i0,
      toIndex: i1,
      frac: frac,
      fromStage: track.stages[i0],
      toStage: track.stages[i1],
      activeIndex: activeIndex,
      activeStage: track.stages[activeIndex]
    };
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

  const api = Object.freeze({
    TRACKS,
    getTrack,
    getStage,
    sampleTrack,
    planckianRgb,
    limbDarkeningFactor,
    limbDarkeningStops
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCAstrophysics = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCAstrophysics = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
