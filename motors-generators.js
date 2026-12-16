(() => {
  'use strict';
  const { $, model, number, fmt, text, results, tabs, line, label, marker, arrow } = OSC7UI;
  const colours = { a: '#a35617', b: '#356fa8', field: '#147d78' };
  let mode = 'motor', frame = 0, previous = 0, angle = number('angle');
  let motorSpeed = 0, motorStalled = false, curvesKey = '';

  const challenges = {
    motor: 'Set the coil angle to 0° or 180° in DC motor mode and press Play to observe a zero-torque dead point, then reverse the DC supply polarity and compare the torque curve.',
    ac: 'Find the two angles where flux linkage is greatest and induced EMF is zero. Switch to the 10 Ω load and reverse the shaft speed to see how the alternating current responds.',
    dc: 'Compare the split-ring terminal EMF with the AC generator at 270°, then reverse the shaft angular speed to verify how the rectified output polarity flips.'
  };

  function getPolarity() {
    return Number($('polarity').value) < 0 ? -1 : 1;
  }

  function getLoadResistance() {
    const val = Number($('load-resistance').value);
    return val > 0 ? val : 0;
  }

  function effectiveOmega() {
    return mode === 'motor' ? getPolarity() : number('omega');
  }

  function updateExplanation() {
    const tpl = $('explain-' + mode);
    const body = $('science-body');
    if (tpl && body) body.replaceChildren(tpl.content.cloneNode(true));
  }

  function coil(state, field, phase, load) {
    const radians = phase * Math.PI / 180;
    const x = -Math.sin(radians) * 50;
    const y = -Math.cos(radians) * 50;
    const ax = 210 + x, ay = 90 + y, bx = 210 - x, by = 90 - y;
    const footer = !field
      ? 'Magnetic field set to zero'
      : mode === 'motor'
        ? 'Field N → S · Force couple drives rotation'
        : 'Field N → S · Mechanical shaft turns coil';
    let diagram = '<rect x="16" y="42" width="36" height="96" rx="5" fill="#f1d3ae"/>' +
      '<rect x="368" y="42" width="36" height="96" rx="5" fill="#bedbe8"/>' +
      label(34, 94, 'N', 'middle') + label(386, 94, 'S', 'middle') +
      label(210, 178, footer, 'middle');
    if (field) {
      for (const offset of [-33, 0, 33]) {
        diagram += arrow(62, 90 + offset, 358, 90 + offset, '#b1d4cf');
      }
    }
    const winding = [[ax - 17, ay + 14], [ax + 17, ay - 14], [bx + 17, by - 14], [bx - 17, by + 14]];
    diagram += `<polygon points="${winding.map(p => p.join(',')).join(' ')}" fill="#d7ebe8" fill-opacity=".6" stroke="#245b60" stroke-width="3"/>` +
      line(ax, ay, bx, by, '#245b60', 1, 'stroke-dasharray="4 3"') +
      arrow(210, 90, 210 + 40 * Math.cos(radians), 90 - 40 * Math.sin(radians), '#147d78') +
      label(210 + 58 * Math.cos(radians), 94 - 58 * Math.sin(radians), 'n', 'middle');

    const activeCurrent = mode === 'motor'
      ? state.coilCurrent
      : (load.mode === 'loaded' && state.contact ? state.emf / load.resistance : 0);

    for (const [px, py, side, sign, colour] of [
      [ax, ay, 'A', Math.sign(activeCurrent), colours.a],
      [bx, by, 'B', -Math.sign(activeCurrent), colours.b]
    ]) {
      const labelX = Math.abs(px - 210) < 12 ? (side === 'A' ? px - 28 : px + 28) : px + (px < 210 ? -28 : 28);
      diagram += `<circle cx="${px}" cy="${py}" r="10" fill="#fff" stroke="${colour}" stroke-width="3"/>` +
        label(px, py + 4, sign > 0 ? '⊙' : sign < 0 ? '⊗' : '•', 'middle') +
        `<circle cx="${labelX}" cy="${py}" r="10" fill="#fff"/>` +
        label(labelX, py + 4, side, 'middle');
      if (mode === 'motor') {
        const magnitude = Math.abs(state.coilCurrent) * field * number('turns') * Math.sqrt(number('coil-area'));
        if (magnitude > 0) {
          diagram += arrow(px + 14, py, px + 14, py - sign * Math.min(34, 13 + 5 * Math.sqrt(magnitude)), colour);
        }
      }
    }
    $('coil').innerHTML = diagram;
  }

  function contacts(state, phase, load, currentVal) {
    function arc(cx, cy, radius, rotation, colour) {
      const point = deg => [cx + radius * Math.cos(deg * Math.PI / 180), cy + radius * Math.sin(deg * Math.PI / 180)];
      return `<path d="M ${point(rotation - 90).join(' ')} A ${radius} ${radius} 0 0 1 ${point(rotation + 90).join(' ')}" stroke="${colour}" stroke-width="7" fill="none"/>`;
    }

    const title = mode === 'ac'
      ? 'Shaft, two slip rings, brushes and external circuit'
      : mode === 'motor'
        ? 'Shaft, split-ring commutator, brushes and DC supply'
        : 'Shaft, split-ring commutator, brushes and output';

    // Left rotating coil + shaft assembly
    let diagram = label(210, 18, title, 'middle') +
      '<rect x="14" y="62" width="36" height="42" rx="4" fill="#d7ebe8" stroke="#245b60" stroke-width="2"/>' +
      label(32, 87, 'Coil', 'middle') +
      line(50, 83, 114, 83, '#6b8286', 4) +
      label(82, 70, 'Shaft', 'middle');

    if (mode === 'ac') {
      const rad = phase * Math.PI / 180;
      diagram += line(114, 83, 226, 83, '#6b8286', 2, 'stroke-dasharray="4 3"') +
        `<circle cx="144" cy="83" r="26" fill="none" stroke="${colours.a}" stroke-width="7"/>` +
        `<circle cx="226" cy="83" r="26" fill="none" stroke="${colours.b}" stroke-width="7"/>` +
        marker(144 + 26 * Math.cos(rad), 83 + 26 * Math.sin(rad)) +
        marker(226 + 26 * Math.cos(rad), 83 + 26 * Math.sin(rad), colours.b) +
        '<circle cx="144" cy="83" r="9" fill="#fff"/><circle cx="226" cy="83" r="9" fill="#fff"/>' + label(144, 87, 'A', 'middle') + label(226, 87, 'B', 'middle') +
        // Stationary brush P on top of ring A
        `<rect x="134" y="42" width="20" height="12" rx="2" fill="${colours.a}"/>` +
        label(126, 52, 'P', 'end') +
        `<polyline points="144,42 144,32 284,32 282,64 300,64" fill="none" stroke="#245b60" stroke-width="2"/>` +
        // Stationary brush Q on bottom of ring B
        `<rect x="216" y="112" width="20" height="12" rx="2" fill="${colours.b}"/>` +
        label(208, 123, 'Q', 'end') +
        `<polyline points="226,124 226,136 284,136 282,102 300,102" fill="none" stroke="#245b60" stroke-width="2"/>`;
    } else {
      const pSide = state.contact === 1 ? 'A' : state.contact === -1 ? 'B' : '';
      const qSide = state.contact === 1 ? 'B' : state.contact === -1 ? 'A' : '';
      const pCol = pSide === 'A' ? colours.a : pSide === 'B' ? colours.b : '#849792';
      const qCol = qSide === 'A' ? colours.a : qSide === 'B' ? colours.b : '#849792';
      const rotation = phase - 90;
      diagram += line(114, 83, 186, 83, '#6b8286', 2, 'stroke-dasharray="4 3"') +
        arc(186, 83, 30, rotation, colours.a) +
        arc(186, 83, 30, rotation + 180, colours.b);
      for (const joint of [rotation - 90, rotation + 90]) {
        const rad = joint * Math.PI / 180;
        diagram += line(186 + 24 * Math.cos(rad), 83 + 24 * Math.sin(rad),
          186 + 36 * Math.cos(rad), 83 + 36 * Math.sin(rad), '#fff', 2.5);
      }
      diagram += '<circle cx="186" cy="83" r="4" fill="#6b8286"/>' +
        // Brush Q (left) and Brush P (right)
        `<rect x="134" y="75" width="19" height="16" rx="3" fill="${qCol}"/>` +
        label(143, 68, 'Q', 'middle') +
        `<rect x="219" y="75" width="19" height="16" rx="3" fill="${pCol}"/>` +
        label(229, 68, 'P', 'middle') +
        // Fixed external leads to right box
        `<polyline points="238,83 280,83 280,64 300,64" fill="none" stroke="#245b60" stroke-width="2"/>` +
        `<polyline points="143,91 143,134 280,134 280,102 300,102" fill="none" stroke="#245b60" stroke-width="2"/>`;
    }

    // Stationary external circuit box on right
    let boxTitle, boxLine1, boxLine2;
    if (mode === 'motor') {
      const pol = getPolarity();
      boxTitle = 'DC supply';
      boxLine1 = pol > 0 ? 'P (-) / Q (+)' : 'P (+) / Q (-)';
      boxLine2 = fmt(currentVal, 2) + ' A';
    } else {
      boxTitle = 'External load';
      boxLine1 = load.mode === 'loaded' ? '10 Ω load' : 'Open circuit';
      boxLine2 = load.mode === 'loaded'
        ? (state.contact ? fmt(load.current, 2) + ' A' : '0.00 A')
        : '0 A (open)';
    }
    diagram += '<rect x="300" y="46" width="110" height="74" rx="6" fill="#eef5f4" stroke="#245b60" stroke-width="1.8"/>' +
      label(355, 65, boxTitle, 'middle') +
      label(355, 87, boxLine1, 'middle') +
      label(355, 108, boxLine2, 'middle');

    const description = state.contact === 0 ? 'Both brushes open at the gaps' :
      state.contact > 0 ? 'P touches coil end A · Q touches B' : 'P touches coil end B · Q touches A';
    diagram += label(210, 166, description, 'middle') +
      label(210, 192, 'Fixed brushes keep external wires from twisting', 'middle');
    $('rings').innerHTML = diagram;
    return description;
  }

  function plot(config, phase) {
    const [field, turns, area, current, omega] = config;
    const isMotor = mode === 'motor';
    const topPeak = isMotor ? Math.abs(current) : field * turns * area;
    const bottomPeak = field * turns * area * Math.abs(isMotor ? current : omega);
    const key = [mode, ...config].join('/');
    const x = theta => 69 + theta / 360 * 321;
    const yTop = value => 63 - 31 * value / (topPeak || 1);
    const yBottom = value => 167 - 31 * value / (bottomPeak || 1);
    const readings = theta => model.machine(mode, theta, ...config);

    if (key !== curvesKey) {
      curvesKey = key;
      const topLabel = isMotor ? 'Coil current in side A (A)' : 'Flux linkage (Wb-turn)';
      const bottomLabel = isMotor ? 'Magnetic torque (N·m)' : 'Terminal EMF (V)';

      const segment = (thetas, getter, yFn, colour) => `<polyline points="${thetas.map(theta =>
        x(theta) + ',' + yFn(getter(readings(theta)))).join(' ')}" stroke="${colour}" fill="none" stroke-width="2.5"/>`;

      let topCurve = '';
      let bottomCurve = '';
      if (isMotor) {
        const half1 = [0.5, 10, 90, 170, 179.5];
        const half2 = [180.5, 190, 270, 350, 359.5];
        topCurve = segment(half1, s => s.coilCurrent, yTop, colours.a) +
          segment(half2, s => s.coilCurrent, yTop, colours.a);
        const torqueAngles = Array.from({ length: 73 }, (_, i) => i * 5);
        bottomCurve = segment(torqueAngles, s => s.torque, yBottom, colours.b);
      } else {
        const allAngles = Array.from({ length: 73 }, (_, i) => i * 5);
        topCurve = segment(allAngles, s => s.flux, yTop, colours.field);
        if (mode === 'dc') {
          const half1 = Array.from({ length: 37 }, (_, i) => i === 0 ? 0.5 : i === 36 ? 179.5 : i * 5);
          const half2 = Array.from({ length: 37 }, (_, i) => i === 0 ? 180.5 : i === 36 ? 359.5 : 180 + i * 5);
          bottomCurve = segment(half1, s => s.terminal, yBottom, colours.b) +
            segment(half2, s => s.terminal, yBottom, colours.b);
        } else {
          bottomCurve = segment(allAngles, s => s.terminal, yBottom, colours.b);
        }
      }

      const curves = label(26, 17, topLabel) + label(26, 121, bottomLabel) +
        label(63, 36, fmt(topPeak), 'end') + label(63, 140, fmt(bottomPeak), 'end') +
        label(63, 67, '0', 'end') + label(63, 171, '0', 'end') +
        label(63, 98, fmt(-topPeak), 'end') + label(63, 202, fmt(-bottomPeak), 'end') +
        line(69, 31, 69, 94) + line(69, 136, 69, 198) +
        line(69, 63, 390, 63, '#aabfbb') + line(69, 167, 390, 167, '#aabfbb') +
        [0, 90, 180, 270, 360].map(theta => label(x(theta), 228, theta + '°', 'middle')).join('') +
        topCurve + bottomCurve;
      $('waveforms').innerHTML = curves + '<g id="waveform-cursors"></g>';
    }

    const state = readings(phase);
    const topVal = isMotor ? state.coilCurrent : state.flux;
    const bottomVal = isMotor ? state.torque : (state.contact ? state.terminal : 0);
    $('waveform-cursors').innerHTML = line(x(phase), 26, x(phase), 202, '#a35617', 2, 'stroke-dasharray="4 3"') +
      marker(x(phase), yTop(topVal)) + marker(x(phase), yBottom(bottomVal));
  }

  function render() {
    const field = number('field');
    const turns = number('turns');
    const area = number('coil-area');
    const current = number('current');
    const omega = effectiveOmega();
    const config = [field, turns, area, current, omega];
    const state = model.machine(mode, angle, ...config);
    const load = mode === 'motor'
      ? { mode: 'open', current: 0, power: 0, resistance: Infinity }
      : model.generatorLoad(state.contact ? state.terminal : 0, getLoadResistance());

    const isMotor = mode === 'motor';
    $('current').disabled = !isMotor;
    $('omega').disabled = isMotor;
    $('motor-polarity-group').hidden = !isMotor;
    $('generator-load-group').hidden = isMotor;
    $('nudge').hidden = !isMotor;

    for (const id of ['angle', 'field', 'turns', 'coil-area', 'current']) text(id + '-value', $(id).value);
    text('omega-value', isMotor ? 'driven by torque' : $('omega').value);
    text('machine-challenge', challenges[mode]);

    coil(state, field, angle, load);
    const connection = contacts(state, angle, load, current);
    plot(config, angle);

    const statusEl = $('machine-status');
    const atDeadPoint = isMotor && state.contact === 0;
    const zeroDrive = isMotor && (current === 0 || field === 0);
    if (isMotor) {
      if (zeroDrive) {
        statusEl.dataset.state = 'stalled';
        statusEl.textContent = 'Supply current or magnetic field is zero, so no magnetic torque is produced.';
      } else if (atDeadPoint && Math.abs(motorSpeed) < 1e-6) {
        statusEl.dataset.state = 'stalled';
        statusEl.textContent = motorStalled
          ? 'Stalled at a zero-torque dead point (0° or 180°). Use Nudge +15° or drag the angle slider to start.'
          : 'Zero-torque dead point at 0° or 180°. Cannot self-start from rest; use Nudge +15° or drag the coil.';
      } else {
        statusEl.dataset.state = 'ready';
        statusEl.textContent = frame
          ? 'Torque drives the rotor across the commutator gaps using rotational inertia.'
          : 'Press Play to let magnetic torque accelerate the rotor from this angle.';
      }
    } else {
      statusEl.dataset.state = 'ready';
      statusEl.textContent = load.mode === 'loaded'
        ? '10 Ω resistive load connected across stationary brushes P and Q.'
        : 'Open-circuit terminals: induced EMF is measured with zero load current.';
    }

    if (isMotor) {
      const pol = getPolarity();
      const rotorNote = zeroDrive
        ? 'No drive torque (zero current or field)'
        : atDeadPoint && Math.abs(motorSpeed) < 1e-6
          ? 'Zero-torque dead point (cannot self-start from rest)'
          : 'Driven by magnetic torque';
      results('machine-results', [
        ['Torque', fmt(state.torque, 4) + ' N·m'],
        ['Coil current (side A)', fmt(state.coilCurrent, 3) + ' A'],
        ['Motor supply polarity', pol < 0 ? 'P positive relative to Q' : 'P negative relative to Q'],
        ['Rotor angular speed', fmt(motorSpeed, 2) + ' rad/s'],
        ['Contacts', connection],
        ['Rotor state', rotorNote]
      ]);
    } else {
      results('machine-results', [
        ['Flux linkage', fmt(state.flux, 4) + ' Wb-turn'],
        ['Induced coil EMF', fmt(state.emf, 4) + ' V'],
        ['Terminal EMF (P relative to Q)', state.contact ? fmt(state.terminal, 4) + ' V' : '0 V in ideal waveform · brushes open'],
        ['Contacts', connection],
        ['Load current', load.mode === 'loaded'
          ? (state.contact ? fmt(load.current, 3) + ' A (10 Ω load)' : '0 A (brushes open)')
          : '0 A (open circuit)'],
        ['Load power', load.mode === 'loaded'
          ? (state.contact ? fmt(load.power, 3) + ' W' : '0 W (brushes open)')
          : '0 W (open circuit)']
      ]);
    }
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    if (mode === 'motor') motorSpeed = 0;
    text('play', 'Play');
    $('play').setAttribute('aria-pressed', 'false');
  }

  function animate(now) {
    const elapsed = previous ? Math.min(0.05, (now - previous) / 1000) : 0.016;
    previous = now;
    const scale = Number($('playback').value);
    if (mode === 'motor') {
      const step = model.motorStep(
        angle, motorSpeed, number('field'), number('turns'),
        number('coil-area'), number('current'), getPolarity(), elapsed * scale
      );
      angle = step.degrees;
      motorSpeed = step.speed;
      motorStalled = step.stalled;
      $('angle').value = String(Math.round(angle * 10) / 10);
      render();
      if (step.stalled) {
        pause();
        render();
        return;
      }
    } else {
      angle = (angle + elapsed * number('omega') * scale * 180 / Math.PI + 360) % 360;
      $('angle').value = String(angle);
      render();
    }
    frame = requestAnimationFrame(animate);
  }

  $('play').onclick = () => {
    if (frame) {
      pause();
      render();
      return;
    }
    motorStalled = false;
    if (mode === 'motor') {
      const check = model.motorStep(
        angle, motorSpeed, number('field'), number('turns'),
        number('coil-area'), number('current'), getPolarity(), 0.016
      );
      if (check.stalled) {
        motorStalled = true;
        render();
        return;
      }
    }
    text('play', 'Pause');
    $('play').setAttribute('aria-pressed', 'true');
    frame = requestAnimationFrame(animate);
  };

  $('nudge').onclick = () => {
    pause();
    motorStalled = false;
    angle = (angle + 15) % 360;
    $('angle').value = String(Math.round(angle * 10) / 10);
    render();
  };

  $('angle').oninput = () => { pause(); motorStalled = false; angle = number('angle'); render(); };
  for (const id of ['field', 'turns', 'coil-area', 'current', 'omega']) $(id).oninput = () => { motorStalled = false; render(); };
  $('polarity').onchange = () => { motorStalled = false; render(); };
  $('load-resistance').onchange = render;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); render(); } });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => { if (matches) { pause(); render(); } });
  tabs(selected => { pause(); motorStalled = false; mode = selected; updateExplanation(); render(); });
  updateExplanation();
  render();
})();
