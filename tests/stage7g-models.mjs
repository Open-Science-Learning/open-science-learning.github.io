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

// 1. Five representative initial masses
const masses = [0.5, 1, 5, 15, 25];
check(M.TRACKS.length === 5, 'Five representative star masses available');
assert.throws(() => M.getTrack(3), RangeError);
checks++;

// 2. Every track begins with interstellar cloud -> protostar -> stable star
for (const m of masses) {
  const t = M.getTrack(m);
  check(t.stages[0].kind === 'nebula', `${m} M_sun starts as interstellar cloud`);
  check(t.stages[1].kind === 'protostar', `${m} M_sun forms protostar`);
  check(t.stages[2].kind === 'stable-star', `${m} M_sun becomes stable star`);
  check(t.stages[2].summary.toLowerCase().includes('balanced'), `${m} M_sun describes balanced forces in stable star`);
}

// 3. Less massive tracks (1, 5 M_sun): red giant -> planetary nebula -> white dwarf
for (const m of [1, 5]) {
  const kinds = M.getTrack(m).stages.map((s) => s.kind);
  check(kinds.includes('red-giant'), `${m} M_sun includes red giant`);
  check(kinds.includes('planetary-nebula'), `${m} M_sun includes planetary nebula`);
  check(kinds.includes('white-dwarf'), `${m} M_sun ends as white dwarf`);
  check(!kinds.includes('supernova'), `${m} M_sun does not go supernova`);
}

// 4. 0.5 M_sun marks future white dwarf stage
const dwarf = M.getTrack(0.5);
const dwarfLast = dwarf.stages[dwarf.stages.length - 1];
check(dwarfLast.kind === 'white-dwarf' && dwarfLast.projectedFuture === true, '0.5 M_sun white dwarf flagged as projected future');

// 5. Massive tracks (15, 25 M_sun): red supergiant -> supernova -> neutron star / black hole -> new stars & planets
const t15 = M.getTrack(15).stages.map((s) => s.kind);
check(t15.includes('red-supergiant'), '15 M_sun includes red supergiant');
check(t15.includes('supernova'), '15 M_sun includes supernova');
check(t15.includes('neutron-star'), '15 M_sun leaves neutron star');
check(t15.includes('new-stars-planets'), '15 M_sun recycles nebula into new stars & planets');

const t25 = M.getTrack(25).stages.map((s) => s.kind);
check(t25.includes('red-supergiant'), '25 M_sun includes red supergiant');
check(t25.includes('supernova'), '25 M_sun includes supernova');
check(t25.includes('black-hole'), '25 M_sun leaves black hole');
check(t25.includes('new-stars-planets'), '25 M_sun recycles nebula into new stars & planets');

// 6. Clamping in getStage
check(M.getStage(1, -5).stageIndex === 0, 'Negative stage index clamps to 0');
check(M.getStage(1, 99).stageIndex === M.getTrack(1).stages.length - 1, 'High stage index clamps to last stage');

console.log(`Stage 7G simplified stellar life cycle model checks passed (${checks} assertions)`);
