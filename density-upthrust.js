(() => {
  'use strict';
  const { $, number, fmt, text, results, updateRange, setMaximum, drag, line, label, marker, arrow } = OSC7UI;
  const model = window.OSCMechanics;
  const surface = 112;
  const pixelsPerMetre = 198;
  const forceArrowLengthAtWeight = 42;
  const compact = window.matchMedia('(max-width: 600px)').matches;

  function render() {
    const area = number('area'), height = number('height'), fluid = number('fluid-density');
    const mode = $('buoyancy-mode').value;
    const depth = $('depth');
    setMaximum('depth', height);
    depth.disabled = mode === 'free';
    const state = model.buoyancy(area, height, number('object-density'), fluid, mode, number('depth'));
    if (mode === 'free') depth.value = String(state.depth);
    for (const id of ['area', 'height', 'object-density', 'fluid-density']) text(id + '-value', $(id).value);
    text('depth-value', fmt(state.depth, 3));

    const floor = surface + pixelsPerMetre * height + 35;
    const bottom = state.support > 0 ? floor : surface + pixelsPerMetre * state.depth;
    const top = bottom - pixelsPerMetre * height;
    const submergedTop = Math.max(top, surface);
    // Keep the block visually substantial across the full area range.
    const width = 94 + 28 * Math.sqrt(area / 0.01);
    const left = 154 - width / 2;
    const submergedHeight = Math.max(0, bottom - submergedTop);
    let tank = `<rect x="24" y="${surface}" width="260" height="${floor - surface}" fill="#daeff8"/>
      <path d="M24 22 V${floor} H284 V22" fill="none" stroke="#245b60" stroke-width="2"/>
      <rect id="tank-block" x="${left}" y="${top}" width="${width}" height="${bottom - top}" fill="#f4dfbb" stroke="#755118" stroke-width="1.5"/>
      <rect id="tank-submerged" x="${left}" y="${submergedTop}" width="${width}" height="${submergedHeight}" fill="#9ecfc9" stroke="#245b60" stroke-width="1.5"/>` +
      line(24, surface, 284, surface, '#356fa8', 2, 'stroke-dasharray="5 4"') +
      label(292, 92, 'Fluid surface') + label(154, floor + 20, 'Immersed block', 'middle');

    // Submerged depth bracket spans strictly from submergedTop to bottom (guarded when d = 0).
    const dimensionX = left - 13;
    const dimensionStart = submergedTop;
    if (submergedHeight > 0.5) {
      tank += `<g data-submerged-bracket="true">` +
        line(dimensionX, dimensionStart, dimensionX, bottom, '#245b60', 1.6) +
        line(dimensionX - 5, dimensionStart, dimensionX + 5, dimensionStart, '#245b60', 1.6) +
        line(dimensionX - 5, bottom, dimensionX + 5, bottom, '#245b60', 1.6) +
        label(dimensionX - 7, (dimensionStart + bottom) / 2 + 4, 'd', 'end') +
        '</g>';
    }
    tank += label(154, floor + (compact ? 40 : 45), `Immersion depth d = ${fmt(state.depth, 3)} m`, 'middle');

    // The force scale is anchored to the object's invariant weight. Upthrust is
    // allowed to grow independently; the SVG viewBox expands rather than shrinking
    // the weight arrow or silently changing the force scale.
    const forceScale = state.weight > 0 ? forceArrowLengthAtWeight / state.weight : 0;
    const upLength = state.upthrust * forceScale;
    const holdValue = mode === 'free' ? state.support : state.hold;
    const holdLength = Math.abs(holdValue) * forceScale;
    const baseY = compact ? floor + 130 : Math.max(155, upLength + 34, holdLength + 34);
    const viewHeight = compact ? baseY + 100 : Math.max(290, baseY + 84, floor + 72);
    const forceCentre = compact ? 210 : 390;
    $('tank').setAttribute('viewBox', `0 0 ${compact ? 420 : 500} ${viewHeight}`);
    tank += label(forceCentre, compact ? floor + 65 : 28, 'Forces on block', 'middle') +
      line(compact ? 24 : 300, baseY, compact ? 396 : 490, baseY, '#b5c9c5', 1, 'stroke-dasharray="3 3"');
    const forceItems = compact ? [
      [80, -state.weight, '#a35617', 'Weight'],
      [210, state.upthrust, '#147d78', 'Upthrust'],
      [340, holdValue, '#356fa8', mode === 'free' ? 'Support' : 'Hold']
    ] : [
      [320, -state.weight, '#a35617', 'Weight'],
      [390, state.upthrust, '#147d78', 'Upthrust'],
      [460, holdValue, '#356fa8', mode === 'free' ? 'Support' : 'Hold']
    ];
    for (const [x, force, colour, name] of forceItems) {
      if (Math.abs(force) > 1e-9) {
        const endY = baseY - force * forceScale;
        tank += `<g data-force="${name.toLowerCase()}">` + arrow(x, baseY, x, endY, colour) + '</g>';
      }
      tank += label(x, viewHeight - (compact ? 36 : 32), name, 'middle');
    }
    tank += label(forceCentre, viewHeight - (compact ? 14 : 12), 'Fixed force scale', 'middle');
    $('tank').innerHTML = tank;

    const maximum = fluid * 9.81 * area * height;
    const x = 57 + 335 * state.fraction;
    const y = 143 - 112 * state.fraction;
    const showWeight = !$('show-weight-line') || $('show-weight-line').checked;
    let weightCue = '';
    if (showWeight && maximum > 0) {
      const ratio = state.weight / maximum;
      if (ratio <= 1.0001) {
        const yW = 143 - 112 * Math.min(1, ratio);
        weightCue = `<g data-weight-line="true">` +
          line(57, yW, 392, yW, '#a35617', 2, 'stroke-dasharray="6 4"') +
          label(388, Math.max(26, yW - 6), `Weight W = ${fmt(state.weight, 2)} N`, 'end') +
          '</g>';
      } else {
        weightCue = `<g data-weight-line="overflow">` +
          `<rect x="132" y="8" width="260" height="20" rx="4" fill="#fff3e0" stroke="#b56b25" stroke-width="1"/>` +
          label(262, 22, `Weight W = ${fmt(state.weight, 2)} N > max upthrust`, 'middle') +
          '</g>';
      }
    }
    $('buoyancy-plot').innerHTML = line(57, 31, 57, 143) + line(57, 143, 392, 143) +
      weightCue +
      line(57, 143, 392, 31, '#147d78', 3) + marker(x, y) +
      label(14, 18, 'Upthrust (N)') + label(51, 35, fmt(maximum, 2), 'end') +
      label(49, 147, '0', 'end') + label(392, 160, fmt(height, 3), 'end') +
      label(224, 181, 'Immersion depth (m)', 'middle');
    results('buoyancy-results', [
      ['Condition', mode === 'free' ? state.equilibrium : 'Externally held'],
      ['Weight (constant for this block)', fmt(state.weight) + ' N down'],
      ['Upthrust', fmt(state.upthrust) + ' N up'],
      ...(mode === 'free' ? [['Bottom support', fmt(state.support) + ' N']] : [
        ['External hold (up positive)', fmt(state.hold) + ' N'],
        ['Overhead spring balance', state.hold < -1e-9 ? 'Downward push required' : fmt(Math.max(0, state.hold)) + ' N']
      ])
    ]);
  }
  for (const id of ['area', 'height', 'object-density', 'fluid-density', 'depth', 'buoyancy-mode', 'show-weight-line']) { if ($(id)) { $(id).oninput = render; $(id).onchange = render; } }
  drag($('tank'), ({ x, y }) => {
    if (x < 24 || x > 284) return;
    $('buoyancy-mode').value = 'held';
    updateRange('depth', (y - surface) / pixelsPerMetre);
  });
  render();
})();
