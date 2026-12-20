import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const OSC3D = require('../lab-3d.js');

let count = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  count++;
}

/* 1. Existing OSC3D API and [-1.25, 1.25] pitch clamp preserved untouched */
for (const key of [
  'DEG', 'add', 'sub', 'scale', 'dot', 'cross', 'len', 'normalize',
  'clamp', 'createCamera', 'project', 'sortPainter', 'emFieldBasis',
  'emFieldVectors', 'attachOrbitController'
]) {
  check(key in OSC3D, `OSC3D exports ${key}`);
}
check(OSC3D.createCamera({ pitch: 2.5 }).pitch === 1.25, 'createCamera upper pitch clamp remains 1.25');
check(OSC3D.createCamera({ pitch: -2.5 }).pitch === -1.25, 'createCamera lower pitch clamp remains -1.25');
check(OSC3D.createCamera({ pitch: 0.4 }).pitch === 0.4, 'createCamera in-range pitch preserved');

/* Minimal synthetic event target with capture/bubble support for unit testing */
function makeTarget() {
  const listeners = new Map();
  const captured = new Set();
  const released = [];
  const classes = new Set();
  return {
    style: { cursor: 'grab' },
    classList: {
      add(c) { classes.add(c); },
      remove(c) { classes.delete(c); },
      has(c) { return classes.has(c); }
    },
    captured,
    released,
    addEventListener(type, fn, capture = false) {
      const k = `${type}:${Boolean(capture)}`;
      if (!listeners.has(k)) listeners.set(k, []);
      listeners.get(k).push(fn);
    },
    removeEventListener(type, fn, capture = false) {
      const k = `${type}:${Boolean(capture)}`;
      if (!listeners.has(k)) return;
      listeners.set(k, listeners.get(k).filter(f => f !== fn));
    },
    dispatch(type, evt = {}, capture = false) {
      const e = { type, ...evt };
      const k = `${type}:${Boolean(capture)}`;
      for (const fn of (listeners.get(k) || []).slice()) fn(e);
    },
    setPointerCapture(id) { captured.add(id); },
    releasePointerCapture(id) { captured.delete(id); released.push(id); }
  };
}

/* 2. Mouse primary-button filtering */
{
  const win = makeTarget();
  const svg = makeTarget();
  let moves = [];
  let ends = [];
  const ctrl = OSC3D.attachOrbitController(svg, {
    globalTarget: win,
    onOrbitMove: (dx, dy) => moves.push([dx, dy]),
    onOrbitEnd: (r) => ends.push(r)
  });

  // Right click ignored
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 2, isPrimary: true, pointerId: 1, clientX: 10, clientY: 10 });
  check(!ctrl.isOrbiting(), 'Right mouse button must not start orbit');
  check(svg.captured.size === 0, 'Right mouse button must not capture pointer');

  // Middle click ignored
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 1, isPrimary: true, pointerId: 2, clientX: 10, clientY: 10 });
  check(!ctrl.isOrbiting(), 'Middle mouse button must not start orbit');

  // Left click orbits
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 3, clientX: 100, clientY: 100 });
  check(ctrl.isOrbiting(), 'Primary mouse button starts orbit');
  check(svg.captured.has(3), 'Primary mouse button captures pointer 3');
  check(svg.style.cursor === 'grabbing', 'Cursor changes to grabbing during orbit');

  // Unrelated pointerId move ignored
  svg.dispatch('pointermove', { pointerType: 'mouse', pointerId: 99, clientX: 200, clientY: 200 });
  check(moves.length === 0, 'Move from unrelated pointerId ignored');

  // Active pointerId moves
  svg.dispatch('pointermove', { pointerType: 'mouse', pointerId: 3, clientX: 120, clientY: 115 });
  check(moves.length === 1 && moves[0][0] === 20 && moves[0][1] === 15, 'Active pointer move delivers exact dx/dy');

  // Release
  svg.dispatch('pointerup', { pointerType: 'mouse', pointerId: 3 });
  check(!ctrl.isOrbiting(), 'pointerup ends orbit');
  check(svg.released.includes(3), 'pointerup releases capture');
  check(ends[0] === 'pointerup', 'onOrbitEnd reports pointerup');
  check(svg.style.cursor === 'grab', 'Cursor restored to grab');
  ctrl.destroy();
}

/* 3. Explicit pointer ownership (shouldIntercept evaluated BEFORE capture) */
{
  const win = makeTarget();
  const svg = makeTarget();
  const ctrl = OSC3D.attachOrbitController(svg, {
    globalTarget: win,
    shouldIntercept: (e) => e.targetTag === 'magnet'
  });

  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 10, clientX: 50, clientY: 50, targetTag: 'magnet' });
  check(!ctrl.isOrbiting(), 'shouldIntercept returning true prevents orbit');
  check(svg.captured.size === 0, 'shouldIntercept returning true prevents pointer capture');
  ctrl.destroy();
}

/* 4. Multi-touch cancellation: 2nd finger INSIDE and OUTSIDE svgEl */
{
  const win = makeTarget();
  const svg = makeTarget();
  let moves = 0;
  let endReasons = [];
  const ctrl = OSC3D.attachOrbitController(svg, {
    globalTarget: win,
    onOrbitMove: () => { moves++; },
    onOrbitEnd: (r) => endReasons.push(r)
  });

  // Case A: 2nd finger lands INSIDE svgEl
  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 21, clientX: 50, clientY: 50 }, true);
  svg.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 21, clientX: 50, clientY: 50 });
  check(ctrl.isOrbiting(), 'Single-finger touch starts orbit');
  svg.dispatch('pointermove', { pointerType: 'touch', pointerId: 21, clientX: 60, clientY: 55 });
  check(moves === 1, 'Single-finger touch move orbits');

  // 2nd finger lands inside svg
  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: false, pointerId: 22, clientX: 80, clientY: 80 }, true);
  svg.dispatch('pointerdown', { pointerType: 'touch', isPrimary: false, pointerId: 22, clientX: 80, clientY: 80 });
  check(!ctrl.isOrbiting(), 'Second finger inside svg cancels orbit immediately');
  check(endReasons.at(-1) === 'multitouch', 'End reason is multitouch');
  check(svg.released.includes(21), 'First touch pointer capture released on multitouch');

  // First finger lifts while 2nd finger remains down -> new touch cannot restart orbit
  win.dispatch('pointerup', { pointerType: 'touch', pointerId: 21 }, true);
  svg.dispatch('pointerup', { pointerType: 'touch', pointerId: 21 });
  check(ctrl.getActiveTouchCount() === 1, 'One touch remains active');
  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 23, clientX: 40, clientY: 40 }, true);
  svg.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 23, clientX: 40, clientY: 40 });
  check(!ctrl.isOrbiting(), 'Cancelled orbit cannot restart while second finger remains down');

  // Lift all remaining fingers
  win.dispatch('pointerup', { pointerType: 'touch', pointerId: 22 }, true);
  win.dispatch('pointerup', { pointerType: 'touch', pointerId: 23 }, true);
  check(ctrl.getActiveTouchCount() === 0, 'All touches cleared');

  // Case B: 2nd finger lands OUTSIDE svgEl (dispatched on window only)
  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 31, clientX: 50, clientY: 50 }, true);
  svg.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 31, clientX: 50, clientY: 50 });
  check(ctrl.isOrbiting(), 'Fresh single-finger touch resumes orbit after all fingers lifted');

  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: false, pointerId: 32, clientX: 10, clientY: 10 }, true);
  check(!ctrl.isOrbiting(), 'Second finger OUTSIDE svg cancels orbit immediately');
  check(svg.released.includes(31), 'Capture released when second finger lands outside svg');

  // Cleanup all touches
  win.dispatch('pointercancel', { pointerType: 'touch', pointerId: 31 }, true);
  win.dispatch('pointercancel', { pointerType: 'touch', pointerId: 32 }, true);
  check(ctrl.getActiveTouchCount() === 0, 'pointercancel clears activeTouchIds');
  ctrl.destroy();
}

/* 5. pointercancel, lostpointercapture, explicit cancel(), and isEnabled() */
{
  const win = makeTarget();
  const svg = makeTarget();
  let enabled = true;
  let reasons = [];
  const ctrl = OSC3D.attachOrbitController(svg, {
    globalTarget: win,
    isEnabled: () => enabled,
    orbitingClass: 'is-orbiting',
    onOrbitEnd: (r) => reasons.push(r)
  });

  // lostpointercapture
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 41, clientX: 0, clientY: 0 });
  check(ctrl.isOrbiting() && svg.classList.has('is-orbiting'), 'Orbiting class set');
  svg.dispatch('lostpointercapture', { pointerId: 41 });
  check(!ctrl.isOrbiting() && !svg.classList.has('is-orbiting'), 'lostpointercapture clears orbit and class');
  check(reasons.at(-1) === 'lostpointercapture', 'Reason recorded as lostpointercapture');

  // pointercancel
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 42, clientX: 0, clientY: 0 });
  svg.dispatch('pointercancel', { pointerType: 'mouse', pointerId: 42 });
  check(!ctrl.isOrbiting() && reasons.at(-1) === 'pointercancel', 'pointercancel clears orbit');

  // Explicit cancel() during mode switch
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 43, clientX: 0, clientY: 0 });
  enabled = false;
  ctrl.cancel();
  check(!ctrl.isOrbiting() && svg.released.includes(43), 'Explicit cancel() releases capture and clears orbit');

  // Disabled cannot start orbit
  svg.dispatch('pointerdown', { pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 44, clientX: 0, clientY: 0 });
  check(!ctrl.isOrbiting(), 'Disabled controller does not start orbit');
  ctrl.destroy();
}


/* 6. Touch lostpointercapture clears activeTouchIds so subsequent single-finger touch orbits cleanly */
{
  const win = makeTarget();
  const svg = makeTarget();
  const ctrl = OSC3D.attachOrbitController(svg, { globalTarget: win });
  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 51, clientX: 10, clientY: 10 }, true);
  svg.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 51, clientX: 10, clientY: 10 });
  check(ctrl.isOrbiting() && ctrl.getActiveTouchCount() === 1, 'Touch 51 starts orbit');
  svg.dispatch('lostpointercapture', { pointerType: 'touch', pointerId: 51 });
  check(!ctrl.isOrbiting() && ctrl.getActiveTouchCount() === 0, 'Touch lostpointercapture clears both orbit and activeTouchIds');
  win.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 52, clientX: 20, clientY: 20 }, true);
  svg.dispatch('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 52, clientX: 20, clientY: 20 });
  check(ctrl.isOrbiting(), 'Fresh single-finger touch 52 orbits cleanly after lostpointercapture');
  ctrl.destroy();
}

console.log(JSON.stringify({ suite: 'stage14a-models', assertions: count }));
