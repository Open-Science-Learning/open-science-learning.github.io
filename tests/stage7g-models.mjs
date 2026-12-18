import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require(path.resolve('stage7g-models.js'));

let checks = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}
function near(actual, expected, relTol = 1e-6, msg = '') {
  const denom = Math.max(1e-12, Math.abs(expected));
  const err = Math.abs(actual - expected) / denom;
  assert.ok(err <= relTol, `${msg}: got ${actual}, expected ${expected} (rel err ${err})`);
  checks++;
}

// 1. Reference Stefan-Boltzmann radius cases from STAGE-7-AUDIT.md
const sun = M.radiusFromLuminosityAndTemp(1, 5772);
near(sun.radiusSolar, 1.0, 1e-9, 'Sun normalized radius');
near(sun.luminosityW, 3.828e26, 1e-9, 'Sun luminosity in W');
near(sun.radiusM, 6.957e8, 5e-3, 'Sun SI radius matches IAU nominal within 0.5%');

const bigSameT = M.radiusFromLuminosityAndTemp(100, 5772);
near(bigSameT.radiusSolar, 10.0, 1e-9, 'L=100, T=5772 -> R=10 R_sun');

const coolSameL = M.radiusFromLuminosityAndTemp(1, 2886);
near(coolSameL.radiusSolar, 4.0, 1e-9, 'L=1, T=2886 -> R=4 R_sun');

// 2. Wien's law peak wavelength
near(M.peakWavelengthNm(5772), 502.0394932432, 1e-6, 'Solar Wien peak wavelength');
near(M.peakWavelengthNm(2886), 2 * M.peakWavelengthNm(5772), 1e-9, 'Wien inverse proportionality');

// 3. Reject non-finite / non-positive inputs
for (const bad of [0, -1, NaN, Infinity, -Infinity]) {
  assert.throws(() => M.radiusFromLuminosityAndTemp(bad, 5772), RangeError);
  checks++;
  assert.throws(() => M.radiusFromLuminosityAndTemp(1, bad), RangeError);
  checks++;
  assert.throws(() => M.peakWavelengthNm(bad), RangeError);
  checks++;
  assert.throws(() => M.hrNormalized(bad, 1), RangeError);
  checks++;
}
assert.throws(() => M.getTrack(3.14), RangeError);
checks++;

// 4. Tracks cover all 5 representative masses
const expectedMasses = [0.5, 1, 5, 15, 25];
check(M.TRACKS.length === 5, 'Five representative mass tracks');
for (const mass of expectedMasses) {
  const t = M.getTrack(mass);
  check(t.stages.length >= 4, `Track ${mass} has at least 4 stages`);
  check(t.provenanceNote.toLowerCase().includes('schematic'), `Track ${mass} declares schematic provenance`);
}

// 5. 0.5 M_sun future stages flagged (> age of Universe)
const dwarf = M.getTrack(0.5);
const dwarfWD = dwarf.stages.find((s) => s.id === 'white-dwarf-future');
check(dwarfWD && dwarfWD.projectedFuture === true, '0.5 M_sun white dwarf flagged as projected future');

// 6. Explosive / mass-ejection transitions explicitly marked discrete (no interpolation)
const sunTrack = M.getTrack(1);
check(sunTrack.stages.find((s) => s.id === 'planetary-nebula').discreteTransitionFromPrev === true, '1 M_sun PN transition is discrete');
check(sunTrack.stages.find((s) => s.id === 'white-dwarf').discreteTransitionFromPrev === true, '1 M_sun WD transition is discrete');
const t15 = M.getTrack(15);
check(t15.stages.find((s) => s.id === 'supernova').discreteTransitionFromPrev === true, '15 M_sun SN transition is discrete');
check(t15.stages.find((s) => s.id === 'neutron-star').discreteTransitionFromPrev === true, '15 M_sun NS transition is discrete');
const t25 = M.getTrack(25);
check(t25.stages.find((s) => s.id === 'black-hole').discreteTransitionFromPrev === true, '25 M_sun BH transition is discrete');
check(t25.stages.find((s) => s.id === 'black-hole').remnantQualification.toLowerCase().includes('no deterministic'), '25 M_sun qualifies no deterministic BH cutoff');

// 7. H-R diagram reversed temperature axis & vertical luminosity axis
const hot = M.hrNormalized(30000, 1);
const cool = M.hrNormalized(3000, 1);
check(hot.x < cool.x, 'Hot stars sit left of cool stars on H-R diagram');
const bright = M.hrNormalized(5772, 1000);
const dim = M.hrNormalized(5772, 0.01);
check(bright.y < dim.y, 'Bright stars sit above dim stars on H-R diagram');

// 8. Every stage produces finite, in-bounds H-R coordinates and monotonic radius scaling
for (const mass of expectedMasses) {
  const track = M.getTrack(mass);
  for (let i = 0; i < track.stages.length; i++) {
    const d = M.getStageDetails(mass, i);
    check(Number.isFinite(d.radiusSolar) && d.radiusSolar > 0, `Finite radius for ${mass} stage ${i}`);
    check(d.hr.x >= 0 && d.hr.x <= 1, `H-R x in [0,1] for ${mass} stage ${i}`);
    check(d.hr.y >= 0 && d.hr.y <= 1, `H-R y in [0,1] for ${mass} stage ${i}`);
    check(d.diagramRadiusPx >= 4 && d.diagramRadiusPx <= 78, `Diagram radius bounded for ${mass} stage ${i}`);
  }
}

// 9. Illustrative diagram radius is strictly monotonic across normal sizes
check(
  M.illustrativeDiagramRadius(0.01, 78) < M.illustrativeDiagramRadius(1, 78) &&
    M.illustrativeDiagramRadius(1, 78) < M.illustrativeDiagramRadius(100, 78),
  'Diagram radius grows monotonically with log R'
);

// 10. Constant-radius line obeys L = R^2 * (T/T_sun)^4
const iso = M.constantRadiusPoints(1, 20);
check(iso.length >= 5, 'R=1 solar radius contour has multiple points');
for (const pt of iso) {
  const checkR = M.radiusFromLuminosityAndTemp(pt.L, pt.T).radiusSolar;
  near(checkR, 1.0, 1e-9, 'Constant-radius contour stays on R=1 R_sun');
}

// 11. Spectral class labels
check(M.spectralClass(35000, 'star') === 'O', '35000 K is O-type');
check(M.spectralClass(5772, 'star') === 'G', '5772 K is G-type');
check(M.spectralClass(3200, 'star') === 'M', '3200 K is M-type');
check(M.spectralClass(12000, 'white-dwarf').includes('White dwarf'), 'White dwarf remnant label');

console.log(`Stage 7G stellar life cycle model checks passed (${checks} assertions)`);
