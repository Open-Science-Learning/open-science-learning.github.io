import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const D = require('../lab-3d.js');

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}
function eq(a, b, msg) {
  assert.equal(a, b, msg);
  assertions++;
}

/* 1. estimateLabelBox: glyph classes, short/long text, Greek/subscripts/superscripts, measuredWidth, responsiveScale */
const shortBox = D.estimateLabelBox('N');
const longBox = D.estimateLabelBox('Alternating flux in laminated soft-iron core (100 turns)');
check(shortBox.width > 0 && shortBox.height > 0, 'Short label has positive dimensions');
check(longBox.width > shortBox.width * 5, 'Long label scales substantially wider than short label');

const narrowBox = D.estimateLabelBox('iiiiii');
const wideBox = D.estimateLabelBox('MMMMMM');
check(wideBox.width > narrowBox.width * 1.8, 'Wide glyphs estimate wider than narrow glyphs');

const greekBox = D.estimateLabelBox('θ = 45° · Φ₀ (mWb) · Hα = 656.5 nm · m²');
check(greekBox.width > 180 && greekBox.height >= 20, 'Greek, subscript, and superscript label estimates cleanly');

const measuredBox = D.estimateLabelBox('I (2.5 A)', { measuredWidth: 74, padX: 7 });
check(measuredBox.width >= 88 && measuredBox.width <= 96, 'Optional measuredWidth overrides glyph heuristic cleanly');

const scaledLo = D.estimateLabelBox('F_wire', { fontSize: 12.5, responsiveScale: 0.4 });
const scaledHi = D.estimateLabelBox('F_wire', { fontSize: 12.5, responsiveScale: 3.0 });
check(scaledLo.fontSize >= D.LABEL_FONT_DEFAULTS.minFontSize, 'Responsive scale respects minimum font floor');
check(scaledHi.fontSize <= D.LABEL_FONT_DEFAULTS.maxFontSize, 'Responsive scale respects maximum font ceiling');

/* 2. Negative & fractional coordinates + exact viewport boundary clamping (no silent clipping) */
const bounds = { minX: 12, maxX: 888, minY: 14, maxY: 360 };
const boundaryPlaced = D.resolveLabelCollisions([
  { id: 'neg', text: 'Neg (-12.5, -4.2)', x: -12.5, y: -4.2 },
  { id: 'topRight', text: 'Reaction (-0.35 N)', x: 888, y: 14 },
  { id: 'botLeft', text: 'I (2.25 A)', x: 12, y: 360 },
  { id: 'frac', text: 'θ = 37.5°', x: 450.37, y: 180.63 }
], { bounds });
eq(boundaryPlaced.length, 4, 'All 4 boundary/negative/fractional labels preserved');
for (const p of boundaryPlaced) {
  check(p.box.x >= bounds.minX - 1e-6, `${p.id} left edge inside minX`);
  check(p.box.x + p.box.width <= bounds.maxX + 1e-6, `${p.id} right edge inside maxX`);
  check(p.box.y >= bounds.minY - 1e-6, `${p.id} top edge inside minY`);
  check(p.box.y + p.box.height <= bounds.maxY + 1e-6, `${p.id} bottom edge inside maxY`);
  check(['clear', 'constrained'].includes(p.status), `${p.id} resolves without hard overlap`);
}

/* 3. Equal-priority deterministic tie-breaking */
const tieInputs = [
  { id: 'B', text: 'Label B', x: 300, y: 180, priority: 1 },
  { id: 'A', text: 'Label A', x: 300, y: 180, priority: 1 },
  { id: 'C', text: 'Label C', x: 300, y: 180, priority: 1 }
];
const run1 = D.resolveLabelCollisions(tieInputs, { bounds });
const run2 = D.resolveLabelCollisions(tieInputs, { bounds });
const runRev = D.resolveLabelCollisions([tieInputs[2], tieInputs[1], tieInputs[0]], { bounds });
eq(JSON.stringify(run1.map(r => [r.id, r.lx, r.ly, r.status])), JSON.stringify(run2.map(r => [r.id, r.lx, r.ly, r.status])), 'Repeated calls produce identical placement');
const byId = arr => Object.fromEntries(arr.map(r => [r.id, [r.lx, r.ly]]).sort((a, b) => a[0].localeCompare(b[0])));
eq(JSON.stringify(byId(run1)), JSON.stringify(byId(runRev)), 'Equal-priority tie-breaking is invariant to input order');
for (let i = 0; i < run1.length; i++) {
  for (let j = i + 1; j < run1.length; j++) {
    const a = run1[i].box, b = run1[j].box;
    const overlap = Math.min(a.x + a.width, b.x + b.width) > Math.max(a.x, b.x) &&
                    Math.min(a.y + a.height, b.y + b.height) > Math.max(a.y, b.y);
    check(!overlap, `Co-located equal-priority labels ${run1[i].id} and ${run1[j].id} separate cleanly`);
  }
}

/* 4. Hard obstacles vs. soft obstacles */
const hardObs = [{ id: 'rhr', x: 16, y: 12, width: 180, height: 130 }];
const softObs = [{ id: 'wire', x: 380, y: 165, width: 140, height: 30, weight: 1.5 }];
const obsPlaced = D.resolveLabelCollisions([
  { id: 'nearHud', text: 'F_wire (0.42 N)', x: 90, y: 70 },
  { id: 'onWire', text: 'I (2.0 A)', x: 450, y: 180 }
], { bounds, hardObstacles: hardObs, softObstacles: softObs });
const nearHud = obsPlaced.find(p => p.id === 'nearHud');
const onWire = obsPlaced.find(p => p.id === 'onWire');
check(!nearHud.hardOverlap, 'Label near hard HUD obstacle avoids hard overlap');
check(nearHud.box.x + nearHud.box.width <= 16 || nearHud.box.x >= 196 || nearHud.box.y + nearHud.box.height <= 12 || nearHud.box.y >= 142, 'nearHud sits strictly outside RHR hard obstacle');
check(!onWire.softOverlap, 'Label placed on soft wire obstacle shifts clear of the wire when space exists');

/* 5. Impossible packing / saturated bounds: zero dropped labels + explicit 'overlap' status */
const tinyBounds = { minX: 0, maxX: 90, minY: 0, maxY: 36 };
const saturated = D.resolveLabelCollisions([
  { id: 's1', text: 'Very Long Label One', x: 45, y: 18 },
  { id: 's2', text: 'Very Long Label Two', x: 45, y: 18 },
  { id: 's3', text: 'Very Long Label Three', x: 45, y: 18 }
], { bounds: tinyBounds });
eq(saturated.length, 3, 'Impossible packing never drops labels');
check(saturated[0].boundsOverflow === true && saturated[0].overflowX > 0, 'First oversized label in saturated fixture explicitly flags boundsOverflow');
eq(saturated[0].status, 'overflow', 'Oversized first label is never misreported as clear');
check(saturated.every(p => p.boundsOverflow && p.status === 'overflow'), 'All oversized labels in tiny bounds report unmistakable overflow status');

/* 5b. Oversized labels in width-only, height-only, and responsive downscale recovery */
const wideOnly = D.resolveLabelCollisions([
  { id: 'wide', text: 'Extremely Long Scientific Annotation Text', x: 30, y: 60 }
], { bounds: { minX: 0, maxX: 60, minY: 0, maxY: 120 } })[0];
check(wideOnly.boundsOverflow && wideOnly.overflowX > 0 && wideOnly.overflowY === 0, 'Width-only oversized label reports overflowX > 0 and overflowY === 0');
eq(wideOnly.status, 'overflow', 'Width-only oversized label reports status=overflow');

const tallOnly = D.resolveLabelCollisions([
  { id: 'tall', text: 'F', x: 150, y: 6 }
], { bounds: { minX: 0, maxX: 300, minY: 0, maxY: 12 } })[0];
check(tallOnly.boundsOverflow && tallOnly.overflowY > 0 && tallOnly.overflowX === 0, 'Height-only oversized label reports overflowY > 0 and overflowX === 0');
eq(tallOnly.status, 'overflow', 'Height-only oversized label reports status=overflow');

const fitBase = D.estimateLabelBox('Polariser 1 · 0°', { fontSize: 12.5 });
const fitTight = D.resolveLabelCollisions([
  { id: 'fit', text: 'Polariser 1 · 0°', x: 60, y: 40 }
], { bounds: { minX: 0, maxX: Math.ceil(fitBase.width * 0.90), minY: 0, maxY: 80 }, fontSize: 12.5 })[0];
check(fitTight.scaledDown === true && fitTight.boundsOverflow === false, 'Moderately wide label fits inside bounds via explicit responsive downscale');
check(fitTight.box.x >= -1e-4 && fitTight.box.x + fitTight.box.width <= Math.ceil(fitBase.width * 0.90) + 1e-4, 'Downscaled label box stays strictly inside bounds');
eq(fitTight.status, 'constrained', 'Downscaled label reports status=constrained');

/* 5c. Pure overlap inside bounds (fitting labels in cramped region) */
const crampedOverlap = D.resolveLabelCollisions([
  { id: 'c1', text: 'A', x: 25, y: 15 },
  { id: 'c2', text: 'B', x: 25, y: 15 },
  { id: 'c3', text: 'C', x: 25, y: 15 }
], { bounds: { minX: 0, maxX: 50, minY: 0, maxY: 32 } });
check(crampedOverlap.every(p => !p.boundsOverflow), 'Small fitting labels remain within bounds');
check(crampedOverlap.some(p => p.status === 'overlap' && p.hardOverlap && p.overlapWith.length > 0), 'Cramped fitting labels explicitly report overlap status and targets');

/* 5d. Soft obstacle overlap is never misreported as status=clear */
const softCovered = D.resolveLabelCollisions([
  { id: 'soft', text: 'I (2 A)', x: 60, y: 30 }
], {
  bounds: { minX: 0, maxX: 120, minY: 0, maxY: 60 },
  softObstacles: [{ id: 'apparatus', x: 0, y: 0, width: 120, height: 60, weight: 1 }]
})[0];
check(softCovered.softOverlap === true, 'Label covering soft obstacle sets softOverlap=true');
eq(softCovered.status, 'constrained', 'Label covering soft obstacle reports status=constrained rather than clear');

/* 6. Leader endpoints for circles and rounded pills */
const circleEp = D.computeLeaderEndpoints({ shape: 'circle', lx: 36, ly: 120, r: 10.5 }, { x: 180, y: 160 }, { pad: 1 });
check(circleEp.visible, 'Circle leader endpoint is visible');
const cDist = Math.hypot(circleEp.x1 - 36, circleEp.y1 - 120);
check(Math.abs(cDist - 11.5) < 1e-4, 'Circle leader exits at exact radius + pad');

const pillEp = D.computeLeaderEndpoints({ shape: 'pill', lx: 200, ly: 100, width: 80, height: 24 }, { x: 200, y: 180 }, { pad: 1 });
check(pillEp.visible, 'Pill leader endpoint is visible');
check(Math.abs(pillEp.x1 - 200) < 1e-4 && Math.abs(pillEp.y1 - 113) < 1e-4, 'Pill leader exits cleanly at bottom perimeter + pad');

/* 7. Coordinated leader routing: obstacle avoidance, crossing resolution, and infeasible reporting */
const routed = D.routeLeader(
  { shape: 'pill', lx: 80, ly: 200, width: 60, height: 22 },
  { x: 300, y: 200 },
  { mode: 'auto', hardObstacles: [{ x: 160, y: 180, width: 60, height: 40 }] }
);
check(routed.visible && routed.points.length >= 3, 'Leader detours around hard obstacle via multi-segment route');
check(!routed.crossesHardObstacle && routed.status === 'constrained', 'Detoured leader avoids hard obstacle cleanly');
check(routed.pathD.startsWith('M'), 'Routed leader generates valid SVG path data');

const softRouted = D.routeLeader(
  { shape: 'pill', lx: 80, ly: 200, width: 60, height: 22 },
  { x: 300, y: 200 },
  { mode: 'auto', softObstacles: [{ x: 160, y: 185, width: 60, height: 30 }] }
);
check(softRouted.visible && !softRouted.crossesSoftObstacle && softRouted.mode === 'elbow', 'Leader detours around soft obstacle when feasible');

/* Feasible crossing pair: straight leaders form an X; coordinated pipeline resolves to 0 crossings */
const xBadges = [
  { id: 'L1', text: 'Alpha', lx: 90, ly: 80, ax: 280, ay: 220, width: 64, height: 22, moved: true, status: 'clear' },
  { id: 'L2', text: 'Beta', lx: 90, ly: 220, ax: 280, ay: 80, width: 64, height: 22, moved: true, status: 'clear' }
];
const resolvedDesc = D.buildAnnotationDescriptors(xBadges, { alwaysLeader: true, leaderMode: 'auto', bounds: { minX: 10, maxX: 400, minY: 10, maxY: 300 } });
eq(resolvedDesc.crossings.count, 0, 'Coordinated leader routing resolves feasible X-crossing to 0 crossings');
eq(resolvedDesc.obstructedLeaders, 0, 'Resolved leader pair reports 0 obstructed leaders');
check(resolvedDesc.leaders.some(l => l.mode === 'elbow'), 'At least one leader uses an elbow/detour to eliminate crossing');

/* Infeasible / forced crossing in straight mode explicitly reports obstruction */
const forcedCrossDesc = D.buildAnnotationDescriptors(xBadges, { alwaysLeader: true, leaderMode: 'straight' });
eq(forcedCrossDesc.crossings.count, 1, 'Straight-mode forced crossing reports 1 crossing');
eq(forcedCrossDesc.obstructedLeaders, 2, 'Straight-mode forced crossing marks both leaders obstructed');
check(forcedCrossDesc.leaders.every(l => l.status === 'obstructed' && l.leaderCrossings === 1), 'Obstructed crossing leaders expose status=obstructed and crossing count');

/* Infeasible hard-obstacle enclosure (anchor trapped inside hard obstacle) explicitly reports obstructed */
const trappedLeader = D.routeLeader(
  { shape: 'pill', lx: 80, ly: 100, width: 60, height: 22 },
  { x: 250, y: 100 },
  { mode: 'auto', hardObstacles: [{ x: 220, y: 70, width: 60, height: 60 }] }
);
check(trappedLeader.crossesHardObstacle === true && trappedLeader.status === 'obstructed', 'Unavoidable hard-obstacle intersection explicitly reports status=obstructed');

const crossCheck1 = D.countLeaderCrossings([
  { points: [{ x: 0, y: 0 }, { x: 100, y: 100 }] },
  { points: [{ x: 0, y: 100 }, { x: 100, y: 0 }] }
]);
eq(crossCheck1.count, 1, 'Crossing leaders detected');

const crossCheck0 = D.countLeaderCrossings([
  { points: [{ x: 36, y: 80 }, { x: 180, y: 90 }] },
  { points: [{ x: 36, y: 120 }, { x: 180, y: 140 }] }
]);
eq(crossCheck0.count, 0, 'Non-crossing sorted column leaders report 0 crossings');

/* 8. Margin-column capacity & overflow reporting */
const colOk = D.layoutMarginColumns([
  { id: 'N', txt: 'N', pt: { x: 120, y: 140 }, prefSide: 'left' },
  { id: 'A', txt: 'A', pt: { x: 190, y: 100 }, prefSide: 'left' },
  { id: 'S', txt: 'S', pt: { x: 360, y: 140 }, prefSide: 'right' },
  { id: 'B', txt: 'B', pt: { x: 310, y: 190 }, prefSide: 'right' }
], { originX: 260, leftColX: 36, rightColX: 486, minY: 66, maxY: 264, gap: 28 });
eq(colOk.capacity, 8, 'Margin-column capacity computed accurately');
eq(colOk.overflow, false, 'Within-capacity margin columns report overflow=false');
check(colOk.left[0].ly < colOk.left[1].ly && colOk.left[1].ly - colOk.left[0].ly >= 28 - 1e-6, 'Left column maintains >= gap separation');

const tooMany = Array.from({ length: 10 }, (_, i) => ({ id: `L${i}`, txt: `L${i}`, pt: { x: 100, y: 100 + i * 5 }, prefSide: 'left' }));
const colOver = D.layoutMarginColumns(tooMany, { originX: 260, leftColX: 36, rightColX: 486, minY: 66, maxY: 264, gap: 28 });
eq(colOver.overflow, true, 'Over-capacity margin column explicitly reports overflow=true');
eq(colOver.leftOverflow, 2, 'Over-capacity column reports exact overflow count');
check(colOver.left.every(it => it.ly >= 66 - 1e-6 && it.ly <= 264 + 1e-6 && it.status === 'overlap'), 'Overflow items stay in bounds with explicit overlap status');

/* 9. Canonical descriptor & string-SVG escaping parity */
const markupRes = D.annotationMarkup([
  { id: 'esc', text: 'E < 0 & "q" > 0', lx: 150, ly: 90, ax: 150, ay: 160, width: 110, height: 24, moved: true, fill: '#173b40', status: 'clear' }
], { alwaysLeader: true });
check(markupRes.badgesSvg.includes('E &lt; 0 &amp; &quot;q&quot; &gt; 0'), 'annotationMarkup escapes XML characters cleanly');
check(markupRes.leadersSvg.includes('stroke="#ffffff"'), 'annotationMarkup renders white contrast halo beneath leader');
eq(markupRes.descriptors.badges.length, 1, 'annotationMarkup shares canonical descriptors');

/* 10. WCAG 2.1 >= 4.5:1 contrast check of all 3D label foreground colours against white backing */
const labelColors = [
  '#173b40', // dark slate-teal (default)
  '#0f6d69', // force / teal
  '#0e3d40', // observer A
  '#245b60', // observer B
  '#7c4308', // current I / amber-brown
  '#7c3b09', // reaction / target amber-brown
  '#8f4b09', // N pole / transformers output
  '#1f5f8b', // electron drift blue
  '#1f5a78', // S pole blue
  '#5b21b6', // Lenz B_ind purple
  '#c62828', // + brush red
  '#1e2326'  // - brush dark charcoal
];
for (const col of labelColors) {
  const cr = D.contrastRatio(col, '#ffffff');
  check(cr >= 4.5, `Foreground ${col} meets WCAG AA >= 4.5:1 on white backing (got ${cr.toFixed(2)}:1)`);
}

console.log(JSON.stringify({ suite: 'stage14b-models', assertions }));
