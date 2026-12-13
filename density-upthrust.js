(() => {
  'use strict';
  const { $, model, number, fmt, text, results, updateRange, setMaximum, drag, line, label, marker, arrow } = OSC7UI;
  const surface = 128;
  const pixelsPerMetre = 198;

  function render() {
    const area = number('area'), height = number('height'), fluid = number('fluid-density');
    const mode = $('buoyancy-mode').value;
    const depth = $('depth');
    setMaximum('depth', height);
    depth.disabled = mode === 'free';
    const state = model.buoyancy(area, height, number('object-density'), fluid, mode, number('depth'));
    if (mode === 'free') depth.value = String(state.depth);
    for (const id of ['area', 'height', 'object-density', 'fluid-density']) text(id + '-value', $(id).value);
    text('depth-value', fmt(state.depth, 4));

    const floor = 239;
    const bottom = state.support > 0 ? floor : surface + pixelsPerMetre * state.depth;
    const top = bottom - pixelsPerMetre * height;
    const submergedTop = Math.max(top, surface);
    const width = 35 + 300 * Math.sqrt(area);
    const left = 139 - width / 2;
    let tank = `<rect x="24" y="${surface}" width="230" height="${floor - surface}" fill="#daeff8"/>
      <path d="M24 22 V${floor} H254 V22" fill="none" stroke="#245b60" stroke-width="2"/>
      <rect id="tank-block" x="${left}" y="${top}" width="${width}" height="${bottom - top}" fill="#f4dfbb" stroke="#755118"/>
      <rect id="tank-submerged" x="${left}" y="${submergedTop}" width="${width}" height="${bottom - submergedTop}" fill="#9ecfc9" stroke="#245b60"/>` +
      line(24, surface, 254, surface, '#356fa8', 2, 'stroke-dasharray="5 4"') +
      label(34, 119, 'Surface') + label(139, 256, 'Tank cross-section', 'middle') +
      label(342, 30, 'Forces on block', 'middle') +
      line(271, 130, 410, 130, '#b5c9c5', 1, 'stroke-dasharray="3 3"');
    const scale = 69 / Math.max(state.weight, state.upthrust, Math.abs(state.hold), state.support, 1e-9);
    const netLabel = state.support ? 'Support' : 'Hold';
    for (const [x, force, color, name] of [
      [286, -state.weight, '#a35617', 'Weight'], [342, state.upthrust, '#147d78', 'Upthrust'],
      [394, state.support || state.hold, '#356fa8', netLabel]
    ]) {
      if (Math.abs(force) > 1e-9) tank += arrow(x, 130, x, 130 - force * scale, color);
      tank += label(x, x === 394 ? 240 : 222, name, 'middle');
    }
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
      ['Mass', fmt(state.mass) + ' kg'], ['Total volume', fmt(state.volume * 1000) + ' L'],
      ['Displaced volume', fmt(state.displaced * 1000) + ' L'], ['Submerged fraction', fmt(state.fraction * 100, 1) + '%'],
      ['Weight', fmt(state.weight) + ' N down'], ['Upthrust', fmt(state.upthrust) + ' N up'],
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
