import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require(path.resolve('models/astrophysics.js'));

let checks = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}

// 1. Five representative initial masses
const masses = [0.5, 1, 5, 15, 25];
check(M.TRACKS.length === 5, 'Five representative star masses available');
assert.throws(() => M.getTrack(3), RangeError);
checks++;

// 2. Every stage across all masses has a non-empty plain-language approximate duration
for (const m of masses) {
  const t = M.getTrack(m);
  check(t.stages[0].kind === 'nebula', `${m} M_sun starts as interstellar cloud`);
  check(t.stages[1].kind === 'protostar', `${m} M_sun forms protostar`);
  check(t.stages[2].kind === 'stable-star', `${m} M_sun becomes stable star`);
  for (const st of t.stages) {
    check(typeof st.duration === 'string' && st.duration.trim().length > 4, `${m} ${st.id} has readable duration`);
  }
}

// 3. Less massive vs massive end states
for (const m of [1, 5]) {
  const kinds = M.getTrack(m).stages.map((s) => s.kind);
  check(kinds.includes('red-giant') && kinds.includes('planetary-nebula') && kinds.includes('white-dwarf'), `${m} M_sun follows red giant -> PN -> WD`);
}
const t15 = M.getTrack(15).stages.map((s) => s.kind);
check(t15.includes('red-supergiant') && t15.includes('supernova') && t15.includes('neutron-star') && t15.includes('new-stars-planets'), '15 M_sun ends in SN -> NS -> new stars & planets');
const t25 = M.getTrack(25).stages.map((s) => s.kind);
check(t25.includes('red-supergiant') && t25.includes('supernova') && t25.includes('black-hole') && t25.includes('new-stars-planets'), '25 M_sun ends in SN -> BH -> new stars & planets');

// 4. Continuous progress sampling for animation
const mid = M.sampleTrack(1, 1.4);
check(mid.fromIndex === 1 && mid.toIndex === 2, 'sampleTrack brackets consecutive stages');
check(Math.abs(mid.frac - 0.4) < 1e-9, 'sampleTrack returns exact fractional progress');
check(mid.activeIndex === 1, 'sampleTrack rounds activeIndex cleanly');

const clampedHigh = M.sampleTrack(1, 99);
check(clampedHigh.progress === M.getTrack(1).stages.length - 1, 'sampleTrack clamps high progress');
const clampedLow = M.sampleTrack(1, -4);
check(clampedLow.progress === 0, 'sampleTrack clamps low progress');

console.log(`Stage 7G animated stellar life cycle model checks passed (${checks} assertions)`);
