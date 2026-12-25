/* Shared physical constants with authoritative provenance for Open Science Learning.
 * Zero-dependency UMD/global module (window.OSCConstants).
 * Preserves existing lab numerical values verbatim; see .github/STAGE-12-AUDIT.md.
 */
(function (root) {
  'use strict';

  const ENTRIES = Object.freeze({
    C_LIGHT: Object.freeze({
      value: 299792458,
      unit: 'm/s',
      source: 'BIPM SI Brochure 9th ed.',
      version: '2019 (exact)',
      note: 'Speed of light in vacuum; exact SI defining constant.'
    }),
    H_PLANCK: Object.freeze({
      value: 6.62607015e-34,
      unit: 'J*s',
      source: 'BIPM SI / CODATA',
      version: '2018 & 2022 (exact)',
      note: 'Planck constant; exact SI defining constant.'
    }),
    E_CHARGE: Object.freeze({
      value: 1.602176634e-19,
      unit: 'C',
      source: 'BIPM SI / CODATA',
      version: '2018 & 2022 (exact)',
      note: 'Elementary charge; exact SI defining constant.'
    }),
    SIGMA_SB: Object.freeze({
      value: 5.670374419e-8,
      unit: 'W/(m^2*K^4)',
      source: 'CODATA',
      version: '2018 & 2022',
      note: 'Stefan-Boltzmann constant (exact derived SI 2019 value to 10 significant figures).'
    }),
    HC_EV_NM: Object.freeze({
      value: (6.62607015e-34 * 299792458 / 1.602176634e-19) * 1e9,
      unit: 'eV*nm',
      source: 'BIPM SI / CODATA (derived)',
      version: '2018 & 2022',
      note: 'Exact SI 2019 product hc/e in eV*nm (1239.8419843320026 eV*nm).'
    }),
    K_COULOMB_2018: Object.freeze({
      value: 8.9875517923e9,
      unit: 'N*m^2/C^2',
      source: 'CODATA',
      version: '2018',
      note: 'Coulomb constant retained at CODATA 2018 value for exact parity with existing electrostatics labs.'
    }),
    R_SUN: Object.freeze({
      value: 6.957e8,
      unit: 'm',
      source: 'IAU Resolution B3',
      version: '2015',
      note: 'Nominal solar radius.'
    }),
    L_SUN: Object.freeze({
      value: 3.828e26,
      unit: 'W',
      source: 'IAU Resolution B3',
      version: '2015',
      note: 'Nominal solar luminosity.'
    }),
    E_HYDROGEN_REDUCED_EV: Object.freeze({
      value: 13.598287,
      unit: 'eV',
      source: 'NIST Atomic Spectra Database / CODATA',
      version: '2018',
      note: 'Reduced-mass neutral hydrogen ground-state ionisation energy (matches vacuum H-alpha 656.47 nm).'
    }),
    G_LAB: Object.freeze({
      value: 9.81,
      unit: 'm/s^2',
      source: 'Teaching convention',
      version: 'Classroom standard',
      note: 'Classroom standard gravitational field strength (distinct from CGPM 1901 standard gravity 9.80665 m/s^2).'
    }),
    R_GAS_LAB: Object.freeze({
      value: 8.314,
      unit: 'J/(mol*K)',
      source: 'Teaching convention',
      version: 'Classroom 4 s.f. standard',
      note: 'Classroom molar gas constant (distinct from exact SI 2019 value 8.31446261815324 J/(mol*K)).'
    })
  });

  const valuesObj = {};
  for (const k of Object.keys(ENTRIES)) {
    valuesObj[k] = ENTRIES[k].value;
  }
  const VALUES = Object.freeze(valuesObj);

  const api = Object.freeze({
    VERSION: '1.0.0',
    ENTRIES,
    VALUES,
    get(key) {
      if (!Object.prototype.hasOwnProperty.call(ENTRIES, key)) {
        throw new RangeError('Unknown physical constant: ' + key);
      }
      return ENTRIES[key].value;
    },
    meta(key) {
      if (!Object.prototype.hasOwnProperty.call(ENTRIES, key)) {
        throw new RangeError('Unknown physical constant: ' + key);
      }
      return ENTRIES[key];
    }
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.OSCConstants = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
