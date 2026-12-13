(() => {
  'use strict';
  const { $, model, number, fmt, text, results, tabs, updateRange, line, label, marker, arrow } = OSC7UI;
  const colours = { a: '#a35617', b: '#356fa8', field: '#147d78' };
  let mode = 'motor', frame = 0, previous = 0, angle = number('angle'), curvesKey = '', curves = '';

  function coil(state, field, phase) {
    const radians = phase * Math.PI / 180;
    const x = -Math.sin(radians) * 52;
    const y = -Math.cos(radians) * 52;
    const ax = 210 + x, ay = 88 + y, bx = 210 - x, by = 88 - y;
    let diagram = '<rect x="19" y="45" width="36" height="87" rx="5" fill="#f1d3ae"/>' +
      '<rect x="365" y="45" width="36" height="87" rx="5" fill="#bedbe8"/>' +
      label(37, 92, 'N', 'middle') + label(383, 92, 'S', 'middle') +
      label(210, 172, field ? 'Magnetic field points N → S' : 'Magnetic field set to zero', 'middle');
    if (field) for (const offset of [-33, 0, 33]) diagram += arrow(66, 88 + offset, 353, 88 + offset, '#b1d4cf');
    const winding = [[ax - 18, ay + 15], [ax + 18, ay - 15], [bx + 18, by - 15], [bx - 18, by + 15]];
    diagram += `<polygon points="${winding.map(point => point.join(',')).join(' ')}" fill="#d7ebe8" fill-opacity=".6" stroke="#245b60" stroke-width="3"/>` +
      line(ax, ay, bx, by, '#245b60', 1, 'stroke-dasharray="4 3"') +
      arrow(210, 88, 210 + 44 * Math.cos(radians), 88 - 44 * Math.sin(radians), '#147d78') +
      label(210 + 65 * Math.cos(radians), 93 - 65 * Math.sin(radians), 'n', 'middle');
    for (const [px, py, side, sign, colour] of [
      [ax, ay, 'A', Math.sign(state.coilCurrent), colours.a],
      [bx, by, 'B', -Math.sign(state.coilCurrent), colours.b]
    ]) {
      const labelX = px + (px < 210 ? -34 : 34);
      diagram += `<circle cx="${px}" cy="${py}" r="10" fill="#fff" stroke="${colour}" stroke-width="3"/>` +
        label(px, py + 4, sign > 0 ? '⊙' : sign < 0 ? '⊗' : '•', 'middle') +
         `<circle cx="${labelX}" cy="${py}" r="10" fill="white"/>` +
        label(labelX, py + 4, side, 'middle');
      const magnitude = Math.abs(state.coilCurrent) * field * number('turns') * Math.sqrt(number('coil-area'));
      if (magnitude > 0) diagram += arrow(px + 14, py, px + 14, py - sign * Math.min(37, 13 + 5 * Math.sqrt(magnitude)), colour);
    }
    $('coil').innerHTML = diagram;
  }

  function contacts(state, phase) {
    function arc(cx, cy, radius, rotation, colour) {
      const point = angle => [cx + radius * Math.cos(angle * Math.PI / 180), cy + radius * Math.sin(angle * Math.PI / 180)];
      return `<path d="M ${point(rotation - 90).join(' ')} A ${radius} ${radius} 0 0 1 ${point(rotation + 90).join(' ')}" stroke="${colour}" stroke-width="8" fill="none"/>`;
    }
    function brush(x, y, name, side, connected) {
      const right = side === 'right';
      const colour = connected === 'A' ? colours.a : connected === 'B' ? colours.b : '#849792';
      return `<rect x="${right ? x : x - 23}" y="${y - 8}" width="23" height="16" rx="3" fill="${colour}"/>` +
        line(right ? x + 23 : x - 23, y, right ? x + 34 : x - 34, y, '#245b60', 2) +
        label(right ? x + 38 : x - 38, y + 4, name, right ? 'start' : 'end');
    }
    let diagram;
    if (mode === 'ac') {
      diagram = label(210, 21, 'Two continuous rings', 'middle') +
        `<circle cx="134" cy="81" r="33" fill="none" stroke="${colours.a}" stroke-width="8"/>
          <circle cx="286" cy="81" r="33" fill="none" stroke="${colours.b}" stroke-width="8"/>` +
        marker(134 + 33 * Math.cos(phase * Math.PI / 180), 81 + 33 * Math.sin(phase * Math.PI / 180)) +
        marker(286 + 33 * Math.cos(phase * Math.PI / 180), 81 + 33 * Math.sin(phase * Math.PI / 180), colours.b) +
        label(134, 85, 'A', 'middle') + label(286, 85, 'B', 'middle') +
        brush(97, 81, 'P', 'left', 'A') + brush(323, 81, 'Q', 'right', 'B');
    } else {
      const p = state.contact === 1 ? 'A' : state.contact === -1 ? 'B' : '';
      const q = state.contact === 1 ? 'B' : state.contact === -1 ? 'A' : '';
      const rotation = phase - 90;
      diagram = label(210, 21, 'Split-ring commutator', 'middle') +
        arc(210, 81, 35, rotation, colours.a) + arc(210, 81, 35, rotation + 180, colours.b);
      for (const joint of [rotation - 90, rotation + 90]) {
        const radians = joint * Math.PI / 180;
        diagram += line(210 + 29 * Math.cos(radians), 81 + 29 * Math.sin(radians),
          210 + 41 * Math.cos(radians), 81 + 41 * Math.sin(radians), '#fff', 2);
      }
      diagram += brush(249, 81, 'P', 'right', p) + brush(171, 81, 'Q', 'left', q);
    }
    const description = state.contact === 0 ? 'Both brushes open at the gaps' :
      state.contact > 0 ? 'P touches coil end A · Q touches B' : 'P touches coil end B · Q touches A';
    $('rings').innerHTML = diagram + label(210, 146, description, 'middle');
    return description;
  }

  function plot(config, phase) {
    const [field, turns, area, current, omega] = config;
    const fluxPeak = field * turns * area;
    const outputPeak = fluxPeak * Math.abs(mode === 'motor' ? current : omega);
    const key = [mode, ...config].join('/');
    const x = theta => 69 + theta / 360 * 321;
    const yFlux = value => 63 - 31 * value / (fluxPeak || 1);
    const yOutput = value => 165 - 31 * value / (outputPeak || 1);
    const readings = theta => model.machine(mode, theta, ...config);
    if (key !== curvesKey) {
      curvesKey = key;
      const samples = Array.from({ length: 73 }, (_, i) => [i * 5, readings(i * 5)]);
      const path = (value, y, colour) => `<polyline points="${samples.map(([theta, s]) =>
        x(theta) + ',' + y(value(s))).join(' ')}" stroke="${colour}" fill="none" stroke-width="2.5"/>`;
      curves = label(26, 17, 'Flux linkage (Wb-turn)') + label(26, 119, mode === 'motor' ? 'Torque (N·m)' : 'Terminal EMF (V)') +
        label(63, 36, fmt(fluxPeak), 'end') + label(63, 138, fmt(outputPeak), 'end') +
        label(63, 67, '0', 'end') + label(63, 169, '0', 'end') +
        label(63, 98, fmt(-fluxPeak), 'end') + label(63, 200, fmt(-outputPeak), 'end') +
        line(69, 31, 69, 94) + line(69, 134, 69, 196) +
        line(69, 63, 390, 63, '#aabfbb') + line(69, 165, 390, 165, '#aabfbb') +
        [0, 90, 180, 270, 360].map(theta => label(x(theta), 224, theta + '°', 'middle')).join('') +
        path(s => s.flux, yFlux, '#147d78') + path(s => mode === 'motor' ? s.torque : s.terminal, yOutput, '#356fa8');
      $('waveforms').innerHTML = curves + '<g id="waveform-cursors"></g>';
    }
    const state = readings(phase);
    $('waveform-cursors').innerHTML = line(x(phase), 26, x(phase), 200, '#a35617', 2, 'stroke-dasharray="4 3"') +
      marker(x(phase), yFlux(state.flux)) + marker(x(phase), yOutput(mode === 'motor' ? state.torque : state.terminal));
  }

  function render() {
    const config = ['field', 'turns', 'coil-area', 'current', 'omega'].map(number);
    const [field, , , , omega] = config;
    const state = model.machine(mode, angle, ...config);
    $('current').disabled = mode !== 'motor';
    for (const id of ['angle', 'field', 'turns', 'coil-area', 'current', 'omega']) text(id + '-value', $(id).value);
    coil(state, field, angle);
    const connection = contacts(state, angle);
    plot(config, angle);
    results('machine-results', [
      ['Flux linkage', fmt(state.flux, 4) + ' Wb-turn'],
      ['Induced coil EMF', fmt(state.emf, 4) + ' V'],
      ['Contacts', connection],
      ...(mode === 'motor' ? [
        ['Signed coil current', fmt(state.coilCurrent, 3) + ' A'], ['Torque', fmt(state.torque, 4) + ' N·m'],
        ['Motor supply polarity', omega < 0 ? 'P positive relative to Q' : 'P negative relative to Q']
      ] : [['Terminal EMF (P relative to Q)', state.contact ? fmt(state.terminal, 4) + ' V' : '0 V in ideal waveform · brushes open'],
        ['Load current', '0 A (open circuit)']])
    ]);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    text('play', 'Play');
    $('play').setAttribute('aria-pressed', 'false');
  }

  function animate(now) {
    const elapsed = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
    previous = now;
    angle = (angle + elapsed * number('omega') * Number($('playback').value) * 180 / Math.PI + 360) % 360;
    $('angle').value = String(angle);
    render();
    frame = requestAnimationFrame(animate);
  }

  $('play').onclick = () => {
    if (frame) return pause();
    text('play', 'Pause');
    $('play').setAttribute('aria-pressed', 'true');
    frame = requestAnimationFrame(animate);
  };
  $('angle').oninput = () => { pause(); angle = number('angle'); render(); };
  for (const id of ['field', 'turns', 'coil-area', 'current', 'omega']) $(id).oninput = render;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => { if (matches) pause(); });
  tabs(selected => { pause(); mode = selected; render(); });
})();
