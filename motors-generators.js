(() => {
  'use strict';
  const { $, model, number, fmt, text, tabs, line, label, marker, arrow } = OSC7UI;
  // Fixed electrical polarity colours: Red = Positive (+), Black = Negative (-), Slate = Open/Neutral
  const COL_POS = '#c62828';
  const COL_NEG = '#1e2326';
  const COL_OPEN = '#7c8e8a';
  const COL_FIELD = '#147d78';

  let mode = 'motor', frame = 0, previous = 0, angle = number('angle');
  let motorSpeed = 0, motorStalled = false, curvesKey = '';
  const DEFAULT_YAW = -0.76, DEFAULT_PITCH = 0.24;
  let camYaw = DEFAULT_YAW, camPitch = DEFAULT_PITCH;

  const challenges = {
    motor: 'Drag the 3D view and turn the coil past 180° to see side A and side B swap between the stationary red (+) and black (−) brushes. Set angle to 0° or 180° and press Play to test the zero-torque dead point.',
    ac: 'Inspect how coil end A stays on the rear slip ring (red + brush) while coil end B passes coaxially to the front slip ring (black − brush), letting the coil spin freely without twisting the external leads.',
    dc: 'Watch the split-ring halves swap between the stationary red (+) and black (−) brushes every half turn so each coil side reverses polarity while the external leads stay fixed.'
  };

  function getPolarity() {
    return Number($('polarity').value) < 0 ? -1 : 1;
  }

  function effectiveOmega() {
    return mode === 'motor' ? getPolarity() : number('omega');
  }

  function updateExplanation() {
    const tpl = $('explain-' + mode);
    const body = $('science-body');
    if (tpl && body) body.replaceChildren(tpl.content.cloneNode(true));
  }

  function apparatus(state, field, phase, currentVal) {
    const cyaw = Math.cos(camYaw), syaw = Math.sin(camYaw);
    const cpitch = Math.cos(camPitch), spitch = Math.sin(camPitch);
    const FOV = 780;
    const SCALE = 1.24;
    const ORIGIN_X = 285, ORIGIN_Y = 166;

    function project(x, y, z) {
      const lx = x * SCALE, ly = y * SCALE, lz = (z - 4) * SCALE;
      const rx = lx * cyaw - lz * syaw;
      const rz = lx * syaw + lz * cyaw;
      const ry = ly * cpitch - rz * spitch;
      const tz = ly * spitch + rz * cpitch;
      const persp = FOV / (FOV - tz);
      return [ORIGIN_X + rx * persp, ORIGIN_Y - ry * persp, tz];
    }

    const pt = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
    const poly = pts => pts.map(pt).join(' ');
    const drawList = [];
    const push = (depth, svg) => drawList.push({ depth, svg });

    function addQuad(p0, p1, p2, p3, fill, stroke = 'none', sw = 1, opacity = 1) {
      const q0 = project(...p0), q1 = project(...p1), q2 = project(...p2), q3 = project(...p3);
      const depth = (q0[2] + q1[2] + q2[2] + q3[2]) / 4;
      const op = opacity < 1 ? ` fill-opacity="${opacity}"` : '';
      push(depth, `<polygon points="${poly([q0, q1, q2, q3])}" fill="${fill}"${op} stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`);
    }

    function addLine3D(p0, p1, stroke, sw = 3.5, extra = '') {
      const q0 = project(...p0), q1 = project(...p1);
      push((q0[2] + q1[2]) / 2, line(q0[0], q0[1], q1[0], q1[1], stroke, sw, extra));
    }

    function addArrow3D(p0, p1, colour) {
      const q0 = project(...p0), q1 = project(...p1);
      push((q0[2] + q1[2]) / 2 + 4, arrow(q0[0], q0[1], q1[0], q1[1], colour));
    }

    function addBox3D(x0, x1, y0, y1, z0, z1, fills, stroke = '#738e93') {
      const c = [
        [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
        [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]
      ];
      const faces = [
        [c[4], c[5], c[6], c[7], fills.front],
        [c[0], c[3], c[2], c[1], fills.back],
        [c[3], c[7], c[6], c[2], fills.top],
        [c[0], c[1], c[5], c[4], fills.bottom],
        [c[1], c[2], c[6], c[5], fills.right],
        [c[0], c[4], c[7], c[3], fills.left]
      ];
      for (const [a, b, d, e, fill] of faces) addQuad(a, b, d, e, fill, stroke, 1);
    }

    function addCylSegment(z0, z1, rIn, rOut, degStart, degEnd, steps, colOuter, colRim, colInner) {
      const step = (degEnd - degStart) / steps;
      for (let i = 0; i < steps; i++) {
        const a0 = (degStart + i * step) * Math.PI / 180;
        const a1 = (degStart + (i + 1) * step) * Math.PI / 180;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const o00 = [rOut * c0, rOut * s0, z0], o10 = [rOut * c1, rOut * s1, z0];
        const o11 = [rOut * c1, rOut * s1, z1], o01 = [rOut * c0, rOut * s0, z1];
        const i00 = [rIn * c0, rIn * s0, z0], i10 = [rIn * c1, rIn * s1, z0];
        const i11 = [rIn * c1, rIn * s1, z1], i01 = [rIn * c0, rIn * s0, z1];
        addQuad(o00, o10, o11, o01, colOuter, colOuter, 0.5);
        addQuad(i00, i01, i11, i10, colInner, colInner, 0.4);
        addQuad(i01, o01, o11, i11, colRim, colRim, 0.4);
        addQuad(i00, i10, o10, o00, colInner, colInner, 0.3);
      }
      if (Math.abs(degEnd - degStart) < 359) {
        for (const deg of [degStart, degEnd]) {
          const a = deg * Math.PI / 180;
          const ca = Math.cos(a), sa = Math.sin(a);
          addQuad(
            [rIn * ca, rIn * sa, z0], [rOut * ca, rOut * sa, z0],
            [rOut * ca, rOut * sa, z1], [rIn * ca, rIn * sa, z1],
            '#ffffff', '#526a6e', 0.8
          );
        }
      }
    }

    // Determine instantaneous electrical polarity of coil sides A and B
    // Positive (+ brush) is ALWAYS Red (COL_POS); Negative (- brush) is ALWAYS Black (COL_NEG).
    let colA = COL_OPEN, colB = COL_OPEN;
    if (mode === 'ac') {
      colA = COL_POS;
      colB = COL_NEG;
    } else if (state.contact !== 0) {
      const leftSign = mode === 'motor' ? (getPolarity() > 0 ? '−' : '+') : (number('omega') < 0 ? '−' : '+');
      const aTouchesLeft = state.contact === 1;
      const aSign = aTouchesLeft ? leftSign : (leftSign === '+' ? '−' : '+');
      colA = aSign === '+' ? COL_POS : COL_NEG;
      colB = aSign === '+' ? COL_NEG : COL_POS;
    }

    // 1. N and S magnet pole blocks (z = -155 .. -70)
    addBox3D(-122, -78, -46, 46, -155, -70, {
      front: 'url(#mg-n-front)', back: '#ddb585', top: '#f7e4cc', bottom: '#cfa674', right: '#e3be92', left: '#e5c49a'
    }, '#a5845c');
    addBox3D(78, 122, -46, 46, -155, -70, {
      front: 'url(#mg-s-front)', back: '#9bc2d6', top: '#d8ebf4', bottom: '#8ab4ca', right: '#a7cde0', left: '#9cc4d8'
    }, '#628aa0');

    const nPos = project(-100, 0, -68);
    const sPos = project(106, 14, -68);
    push(nPos[2] + 8, label(nPos[0], nPos[1] + 5, 'N', 'middle'));
    push(sPos[2] + 8, label(sPos[0], sPos[1] + 5, 'S', 'middle'));

    // 2. Uniform magnetic field arrows N -> S
    if (field > 0) {
      for (const yOff of [-26, 0, 26]) {
        addArrow3D([-74, yOff, -112], [74, yOff, -112], '#9bc6c1');
      }
    }

    // 3. Central shaft axis
    addLine3D([0, 0, -166], [0, 0, mode === 'ac' ? 148 : 116], '#7c9296', 3.5, 'stroke-dasharray="5 3"');

    // 4. Rotating rectangular coil between magnets
    const rad = phase * Math.PI / 180;
    const R = 44;
    const xA = -R * Math.sin(rad), yA = R * Math.cos(rad);
    const xB = -xA, yB = -yA;
    const zBack = -150, zFront = -72;

    addQuad([xA, yA, zBack], [xA, yA, zFront], [xB, yB, zFront], [xB, yB, zBack], '#cfe6e3', 'none', 0, 0.28);
    addLine3D([xA, yA, zBack], [xB, yB, zBack], '#526a6e', 4.5);
    addLine3D([xA, yA, zBack], [xA, yA, zFront], colA, 6);
    addLine3D([xB, yB, zBack], [xB, yB, zFront], colB, 6);

    const signA = mode === 'motor' ? Math.sign(state.coilCurrent) : (Math.abs(state.emf) > 1e-9 ? Math.sign(state.emf) : 0);
    const signB = -signA;

    for (const [cx3, cy3, sign, col, name] of [
      [xA, yA, signA, colA, 'A'],
      [xB, yB, signB, colB, 'B']
    ]) {
      if (sign !== 0) {
        const z1 = sign > 0 ? -132 : -90;
        const z2 = sign > 0 ? -90 : -132;
        addArrow3D([cx3, cy3, z1], [cx3, cy3, z2], col);
      }
      if (mode === 'motor') {
        const mag = Math.abs(state.coilCurrent) * field * number('turns') * Math.sqrt(number('coil-area'));
        if (mag > 0) {
          const flen = Math.min(34, 15 + 5 * Math.sqrt(mag));
          addArrow3D([cx3, cy3, -112], [cx3, cy3 + sign * flen, -112], col);
        }
      }
      const badge = project(cx3 * 1.32, cy3 * 1.32, -112);
      push(badge[2] + 12, `<circle cx="${badge[0].toFixed(1)}" cy="${badge[1].toFixed(1)}" r="10.5" fill="#fff" stroke="${col}" stroke-width="2"/>` +
        label(badge[0], badge[1] + 4.5, name, 'middle'));
    }

    // 5. Rotating 3D rings / split-ring commutator + stationary Red (+) and Black (−) brushes
    let topWireStart, botWireStart;
    let topTerminalSign = '+', botTerminalSign = '−';
    let topWireCol = COL_POS, botWireCol = COL_NEG;
    let semanticRings = '';
    let description = '';

    if (mode === 'ac') {
      const rIn = 18, rOut = 27;
      const attachAngle = (90 + phase) * Math.PI / 180;
      const axR = (rIn + 2) * Math.cos(attachAngle), ayR = (rIn + 2) * Math.sin(attachAngle);
      const bxR = -axR, byR = -ayR;

      addLine3D([xA, yA, zFront], [axR, ayR, -30], COL_POS, 4);
      addLine3D([axR, ayR, -30], [axR, ayR, 64], COL_POS, 4);

      const bxBore = 7 * Math.cos(attachAngle + Math.PI), byBore = 7 * Math.sin(attachAngle + Math.PI);
      addLine3D([xB, yB, zFront], [bxBore, byBore, -30], COL_NEG, 4);
      addLine3D([bxBore, byBore, -30], [bxBore, byBore, 94], COL_NEG, 4);
      addLine3D([bxBore, byBore, 94], [bxR, byR, 112], COL_NEG, 4);

      addCylSegment(58, 78, rIn, rOut, 0, 360, 24, 'url(#mg-pos)', '#e04848', '#7f1616');
      addCylSegment(106, 126, rIn, rOut, 0, 360, 24, 'url(#mg-neg)', '#454d52', '#111416');

      // Stationary Brush (+) ALWAYS Red on right of rear Ring A
      addBox3D(rOut, rOut + 16, -7, 7, 61, 75, {
        front: COL_POS, back: '#7f1616', top: '#e04848', bottom: '#7f1616', right: COL_POS, left: COL_POS
      }, '#5a1010');
      // Stationary Brush (−) ALWAYS Black on left of front Ring B
      addBox3D(-rOut - 16, -rOut, -7, 7, 109, 123, {
        front: COL_NEG, back: '#101214', top: '#4a5257', bottom: '#101214', right: COL_NEG, left: COL_NEG
      }, '#0a0c0d');

      const pLbl = project(rOut + 10, 22, 68);
      const qLbl = project(-rOut - 10, -24, 116);
      push(pLbl[2] + 20, label(pLbl[0], pLbl[1], '+', 'middle'));
      push(qLbl[2] + 20, label(qLbl[0], qLbl[1], '−', 'middle'));

      topWireStart = project(rOut + 16, 0, 68);
      botWireStart = project(-rOut - 16, 0, 116);
      topTerminalSign = '+';
      botTerminalSign = '−';
      topWireCol = COL_POS;
      botWireCol = COL_NEG;
      description = 'Brush (+) touches coil end A · Brush (−) touches B';

      const cA2 = project(0, 0, 68), cB2 = project(0, 0, 116);
      semanticRings = `<circle cx="${cA2[0].toFixed(1)}" cy="${cA2[1].toFixed(1)}" r="22" fill="none" stroke="none"/>` +
        `<circle cx="${cB2[0].toFixed(1)}" cy="${cB2[1].toFixed(1)}" r="22" fill="none" stroke="none"/>`;
    } else {
      const rIn = 20, rOut = 31;
      const zC0 = 62, zC1 = 94;
      const centerA = 90 + phase;
      const gapHalf = 7;

      const aRad = centerA * Math.PI / 180;
      const axR = (rIn + 4) * Math.cos(aRad), ayR = (rIn + 4) * Math.sin(aRad);
      addLine3D([xA, yA, zFront], [axR, ayR, -24], colA, 4.2);
      addLine3D([axR, ayR, -24], [axR, ayR, zC0 + 2], colA, 4.2);

      const bRad = (centerA + 180) * Math.PI / 180;
      const bxR = (rIn + 4) * Math.cos(bRad), byR = (rIn + 4) * Math.sin(bRad);
      addLine3D([xB, yB, zFront], [bxR, byR, -24], colB, 4.2);
      addLine3D([bxR, byR, -24], [bxR, byR, zC0 + 2], colB, 4.2);

      const ringStyle = col => col === COL_POS
        ? ['url(#mg-pos)', '#e04848', '#7f1616']
        : col === COL_NEG
          ? ['url(#mg-neg)', '#454d52', '#111416']
          : ['#8c9e9a', '#aebfbd', '#5c6c68'];

      addCylSegment(zC0, zC1, rIn, rOut, centerA - 90 + gapHalf, centerA + 90 - gapHalf, 12, ...ringStyle(colA));
      addCylSegment(zC0, zC1, rIn, rOut, centerA + 90 + gapHalf, centerA + 270 - gapHalf, 12, ...ringStyle(colB));

      const leftSign = mode === 'motor' ? (getPolarity() > 0 ? '−' : '+') : (number('omega') < 0 ? '−' : '+');
      const rightSign = leftSign === '+' ? '−' : '+';
      const leftCol = leftSign === '+' ? COL_POS : COL_NEG;
      const rightCol = rightSign === '+' ? COL_POS : COL_NEG;

      // Stationary brushes ALWAYS keep their polarity colour (Red = +, Black = -)
      addBox3D(-rOut - 17, -rOut, -8, 8, zC0 + 6, zC1 - 6, {
        front: leftCol, back: '#101214', top: leftSign === '+' ? '#e04848' : '#4a5257', bottom: '#101214', right: leftCol, left: leftCol
      }, '#1a1f22');
      addBox3D(rOut, rOut + 17, -8, 8, zC0 + 6, zC1 - 6, {
        front: rightCol, back: '#101214', top: rightSign === '+' ? '#e04848' : '#4a5257', bottom: '#101214', right: rightCol, left: rightCol
      }, '#1a1f22');

      const leftLbl = project(-rOut - 10, -24, (zC0 + zC1) / 2);
      const rightLbl = project(rOut + 10, 24, (zC0 + zC1) / 2);
      push(leftLbl[2] + 20, label(leftLbl[0], leftLbl[1], leftSign, 'middle'));
      push(rightLbl[2] + 20, label(rightLbl[0], rightLbl[1], rightSign, 'middle'));

      topWireStart = project(rOut + 17, 0, (zC0 + zC1) / 2);
      botWireStart = project(-rOut - 17, 0, (zC0 + zC1) / 2);
      topTerminalSign = rightSign;
      botTerminalSign = leftSign;
      topWireCol = rightCol;
      botWireCol = leftCol;

      const leftSide = state.contact === 1 ? 'A' : state.contact === -1 ? 'B' : '';
      const rightSide = state.contact === 1 ? 'B' : state.contact === -1 ? 'A' : '';
      if (state.contact === 0) {
        description = 'Both brushes open at the gaps';
      } else {
        description = `Brush (${leftSign}) touches coil end ${leftSide} · Brush (${rightSign}) touches ${rightSide}`;
      }
    }

    drawList.sort((a, b) => a.depth - b.depth);

    // 6. Clean, non-crossing external leads coloured Red (+) and Black (-)
    const termX = mode === 'motor' ? 592 : 610;
    const topY = 128, botY = 214;
    const wireTop = `<polyline points="${topWireStart[0].toFixed(1)},${topWireStart[1].toFixed(1)} 528,${topWireStart[1].toFixed(1)} 528,${topY} ${termX},${topY}" fill="none" stroke="${topWireCol}" stroke-width="2.8" stroke-linejoin="round"/>`;
    const wireBot = `<polyline points="${botWireStart[0].toFixed(1)},${botWireStart[1].toFixed(1)} ${botWireStart[0].toFixed(1)},266 528,266 528,${botY} ${termX},${botY}" fill="none" stroke="${botWireCol}" stroke-width="2.8" stroke-linejoin="round"/>`;

    let rightCircuit = '';
    if (mode === 'motor') {
      const topIsPos = topTerminalSign === '+';
      const midY = (topY + botY) / 2;
      rightCircuit =
        '<rect x="554" y="100" width="128" height="142" rx="8" fill="#eef5f4" stroke="#245b60" stroke-width="1.8"/>' +
        label(618, 120, 'DC supply', 'middle') +
        line(termX, topY, termX, midY - 8, topWireCol, 2.6) +
        line(termX, botY, termX, midY + 8, botWireCol, 2.6) +
        line(termX - (topIsPos ? 20 : 11), midY - 8, termX + (topIsPos ? 20 : 11), midY - 8, topWireCol, topIsPos ? 2.8 : 5.5) +
        line(termX - (topIsPos ? 11 : 20), midY + 8, termX + (topIsPos ? 11 : 20), midY + 8, botWireCol, topIsPos ? 5.5 : 2.8) +
        label(termX + 26, midY - 4, topTerminalSign, 'start') +
        label(termX + 26, midY + 14, botTerminalSign, 'start') +
        label(618, 232, fmt(currentVal, 2) + ' A', 'middle');
    } else {
      rightCircuit =
        `<circle cx="${termX}" cy="${topY}" r="5.5" fill="#fff" stroke="${topWireCol}" stroke-width="2.6"/>` +
        `<circle cx="${termX}" cy="${botY}" r="5.5" fill="#fff" stroke="${botWireCol}" stroke-width="2.6"/>` +
        label(termX + 14, topY + 5, topTerminalSign, 'start') +
        label(termX + 14, botY + 5, botTerminalSign, 'start') +
        label(termX + 10, (topY + botY) / 2 + 4, 'EMF', 'middle');
    }

    const title = mode === 'ac'
      ? '3D AC generator: coil in magnetic field, coaxial slip rings and terminals'
      : mode === 'motor'
        ? '3D DC motor: coil in magnetic field, split-ring commutator and DC supply'
        : '3D DC generator: coil in magnetic field, split-ring commutator and terminals';

    const causalNote = mode === 'ac'
      ? 'Each slip ring keeps its brush on one coil end; arrows show induced EMF direction'
      : mode === 'motor'
        ? 'Split ring swaps + (red) and − (black) brushes every half turn without twisting leads'
        : 'Split ring swaps + (red) and − (black) brushes every half turn; arrows show induced EMF';

    const defs = '<defs>' +
      '<linearGradient id="mg-n-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5dbc0"/><stop offset="100%" stop-color="#e3bc8d"/></linearGradient>' +
      '<linearGradient id="mg-s-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d2e7f2"/><stop offset="100%" stop-color="#9ec5db"/></linearGradient>' +
      '<linearGradient id="mg-pos" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e55353"/><stop offset="50%" stop-color="#c62828"/><stop offset="100%" stop-color="#841717"/></linearGradient>' +
      '<linearGradient id="mg-neg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4e565c"/><stop offset="50%" stop-color="#1e2326"/><stop offset="100%" stop-color="#0d0f11"/></linearGradient>' +
      '</defs>';

    const ringsSvg = $('rings');
    ringsSvg.dataset.torque = fmt(state.torque, 4);
    ringsSvg.dataset.terminalEmf = state.contact && state.terminal !== null ? fmt(state.terminal, 4) : '0.0000';
    ringsSvg.dataset.coilCurrent = fmt(state.coilCurrent, 3);

    ringsSvg.innerHTML = defs +
      label(350, 22, title, 'middle') +
      wireTop + wireBot +
      drawList.map(item => item.svg).join('') +
      semanticRings +
      rightCircuit +
      label(350, 306, description, 'middle') +
      label(350, 332, causalNote, 'middle');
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
        topCurve = segment(half1, s => s.coilCurrent, yTop, COL_POS) +
          segment(half2, s => s.coilCurrent, yTop, COL_POS);
        const torqueAngles = Array.from({ length: 73 }, (_, i) => i * 5);
        bottomCurve = segment(torqueAngles, s => s.torque, yBottom, '#2f6da8');
      } else {
        const allAngles = Array.from({ length: 73 }, (_, i) => i * 5);
        topCurve = segment(allAngles, s => s.flux, yTop, COL_FIELD);
        if (mode === 'dc') {
          const half1 = Array.from({ length: 37 }, (_, i) => i === 0 ? 0.5 : i === 36 ? 179.5 : i * 5);
          const half2 = Array.from({ length: 37 }, (_, i) => i === 0 ? 180.5 : i === 36 ? 359.5 : 180 + i * 5);
          bottomCurve = segment(half1, s => s.terminal, yBottom, '#2f6da8') +
            segment(half2, s => s.terminal, yBottom, '#2f6da8');
        } else {
          bottomCurve = segment(allAngles, s => s.terminal, yBottom, '#2f6da8');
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

    const isMotor = mode === 'motor';
    $('current').disabled = !isMotor;
    $('omega').disabled = isMotor;
    $('motor-polarity-group').hidden = !isMotor;
    $('nudge').hidden = false;

    for (const id of ['angle', 'field', 'turns', 'coil-area', 'current']) text(id + '-value', $(id).value);
    text('omega-value', isMotor ? 'driven by torque' : $('omega').value);
    text('machine-challenge', challenges[mode]);

    apparatus(state, field, angle, current);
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
      if (state.contact === 0) {
        statusEl.textContent = 'At 0° or 180°, brushes cross the commutator gaps and coil sides move parallel to B (0 V).';
      } else if (Math.abs(state.emf) <= 1e-9) {
        statusEl.textContent = 'Induced EMF is 0 V because field B, angular speed, or sin θ is zero.';
      } else {
        const signText = state.terminal >= 0 ? 'positive (+)' : 'negative (−)';
        statusEl.textContent = `Induced EMF arrows follow Fleming's right-hand rule; terminal EMF is ${signText}.`;
      }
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

  let dragStart = null;
  const ringsEl = $('rings');
  ringsEl.addEventListener('touchstart', e => { e.preventDefault(); }, { passive: false });
  ringsEl.addEventListener('touchmove', e => { e.preventDefault(); }, { passive: false });
  ringsEl.addEventListener('pointerdown', e => {
    e.preventDefault();
    dragStart = { x: e.clientX, y: e.clientY, yaw: camYaw, pitch: camPitch };
    ringsEl.classList.add('s7-orbiting');
    if (ringsEl.setPointerCapture) ringsEl.setPointerCapture(e.pointerId);
  });
  ringsEl.addEventListener('pointermove', e => {
    if (!dragStart) return;
    e.preventDefault();
    camYaw = Math.max(-1.15, Math.min(-0.15, dragStart.yaw + (e.clientX - dragStart.x) * 0.008));
    camPitch = Math.max(-0.25, Math.min(0.75, dragStart.pitch + (e.clientY - dragStart.y) * 0.008));
    render();
  });
  const endOrbit = () => {
    dragStart = null;
    ringsEl.classList.remove('s7-orbiting');
  };
  ringsEl.addEventListener('pointerup', endOrbit);
  ringsEl.addEventListener('pointercancel', endOrbit);
  $('reset-view').onclick = () => {
    camYaw = DEFAULT_YAW;
    camPitch = DEFAULT_PITCH;
    render();
  };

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
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); render(); } });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => { if (matches) { pause(); render(); } });
  tabs(selected => { pause(); motorStalled = false; mode = selected; updateExplanation(); render(); });
  updateExplanation();
  render();
})();
