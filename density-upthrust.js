(() => {
  'use strict';
  const { $, model, number, fmt, text, results, updateRange, setMaximum, drag, line, label, marker, arrow } = OSC7UI;
  const surface = 112;
  const pixelsPerMetre = 198;
  const forceArrowLengthAtWeight = 42;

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
    const bottom = state.support > 0 ? floor - 35 : surface + pixelsPerMetre * state.depth;
    const top = bottom - pixelsPerMetre * height;
    const submergedTop = Math.max(top, surface);
    // Keep the block visually substantial across the full area range.
    const width = 82 + 24 * Math.sqrt(area / 0.01);
    const left = 139 - width / 2;
    const submergedHeight = Math.max(0, bottom - submergedTop);
    let tank = `<rect x="24" y="${surface}" width="230" height="${floor - surface}" fill="#daeff8"/>
      <path d="M24 22 V${floor} H254 V22" fill="none" stroke="#245b60" stroke-width="2"/>
      <rect id="tank-block" x="${left}" y="${top}" width="${width}" height="${bottom - top}" fill="#f4dfbb" stroke="#755118" stroke-width="1.5"/>
      <rect id="tank-submerged" x="${left}" y="${submergedTop}" width="${width}" height="${submergedHeight}" fill="#9ecfc9" stroke="#245b60" stroke-width="1.5"/>` +
      line(24, surface, 254, surface, '#356fa8', 2, 'stroke-dasharray="5 4"') +
      label(260, 103, 'Fluid surface') + label(139, 270, 'Immersed block', 'middle');

    // Immersion depth is measured from the fluid surface to the bottom of the block.
    const dimensionX = left - 13;
    tank += line(dimensionX, surface, dimensionX, bottom, '#245b60', 1.6) +
      line(dimensionX - 5, surface, dimensionX + 5, surface, '#245b60', 1.6) +
      line(dimensionX - 5, bottom, dimensionX + 5, bottom, '#245b60', 1.6) +
      `<text x="${dimensionX - 7}" y="${(surface + bottom) / 2}" text-anchor="middle" transform="rotate(-90 ${dimensionX - 7} ${(surface + bottom) / 2})">Immersion depth d = ${fmt(state.depth, 3)} m</text>`;

    // The force scale is anchored to the object's invariant weight. Upthrust is
    // allowed to grow independently; the SVG viewBox expands rather than shrinking
    // the weight arrow or silently changing the force scale.
    const forceScale = state.weight > 0 ? forceArrowLengthAtWeight / state.weight : 0;
    const upLength = state.upthrust * forceScale;
    const holdValue = mode === 'free' ? state.support : state.hold;
    const holdLength = Math.abs(holdValue) * forceScale;
    const baseY = Math.max(155, upLength + 34, holdLength + 34);
    const viewHeight = Math.max(290, baseY + 84, floor + 28);
    $('tank').setAttribute('viewBox', `0 0 420 ${viewHeight}`);
    tank += label(337, 28, 'Forces on block', 'middle') +
      line(268, baseY, 410, baseY, '#b5c9c5', 1, 'stroke-dasharray="3 3"');
    const forceItems = [
      [287, -state.weight, '#a35617', 'Weight'],
      [337, state.upthrust, '#147d78', 'Upthrust'],
      [387, holdValue, '#356fa8', mode === 'free' ? 'Support' : 'Hold']
    ];
    for (const [x, force, colour, name] of forceItems) {
      if (Math.abs(force) > 1e-9) {
        const endY = baseY - force * forceScale;
        tank += arrow(x, baseY, x, endY, colour);
      }
      tank += label(x, viewHeight - 32, name, 'middle');
    }
    tank += label(337, viewHeight - 12, 'Arrow lengths use one fixed force scale', 'middle');
    $('tank').innerHTML = tank;

    const maximum = fluid * 9.81 * area * height;
    const x = 57 + 335 * state.fraction;
    const y = 143 - 112 * state.fraction;
    $('buoyancy-plot').innerHTML = line(57, 31, 57, 143) + line(57, 143, 392, 143) +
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
  for (const id of ['area', 'height', 'object-density', 'fluid-density', 'depth', 'buoyancy-mode']) $(id).oninput = render;
  drag($('tank'), ({ x, y }) => {
    if (x < 24 || x > 254) return;
    $('buoyancy-mode').value = 'held';
    updateRange('depth', (y - surface) / pixelsPerMetre);
  });
  render();
})();
