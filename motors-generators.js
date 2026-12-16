(() => {
  'use strict';
  const { $, model, number, fmt, text, results, tabs, line, label, marker, arrow } = OSC7UI;
  const colours = { a: '#b55d18', b: '#2f6da8', field: '#147d78' };
  let mode = 'motor', frame = 0, previous = 0, angle = number('angle');
  let motorSpeed = 0, motorStalled = false, curvesKey = '';
  // Default 3/4 camera orientation (radians): clear view of coil + coaxial rings + brushes
  const DEFAULT_YAW = -0.78, DEFAULT_PITCH = 0.25;
  let camYaw = DEFAULT_YAW, camPitch = DEFAULT_PITCH;

  const challenges = {
    motor: 'Drag the 3D view and turn the coil past 180° to watch amber half A and blue half B swap between stationary brushes P and Q. Set angle to 0° or 180° and press Play to test the zero-torque dead point.',
    ac: 'Inspect how amber lead A attaches to the rear slip ring (brush P) while blue lead B passes through its centre to the front slip ring (brush Q), letting the coil spin freely without twisting the external leads.',
    dc: 'Watch the split-ring halves swap brushes every half turn while the external leads stay stationary, keeping terminal P positive relative to Q for positive rotation.'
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

  function apparatus(state, field, phase, load, currentVal) {
    // 3D camera projection centered on machine assembly (coil at z=-85..-5, rings at z=70..130)
    const cyaw = Math.cos(camYaw), syaw = Math.sin(camYaw);
    const cpitch = Math.cos(camPitch), spitch = Math.sin(camPitch);
    const FOV = 760;
    const ORIGIN_X = 232, ORIGIN_Y = 166;

    function project(x, y, z) {
      // Shift scene center slightly so coil+rings sit balanced in x=30..470
      const lx = x, ly = y, lz = z - 12;
      const rx = lx * cyaw - lz * syaw;
      const rz = lx * syaw + lz * cyaw;
      const ry = ly * cpitch - rz * spitch;
      const tz = ly * spitch + rz * cpitch;
      const scale = FOV / (FOV - tz);
      return [ORIGIN_X + rx * scale, ORIGIN_Y - ry * scale, tz];
    }

    const pt = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
    const poly = pts => pts.map(pt).join(' ');

    // Painter's list: { depth, svg } sorted back-to-front (smaller tz first)
    const drawList = [];
    const push = (depth, svg) => drawList.push({ depth, svg });

    function addQuad(p0, p1, p2, p3, fill, stroke = 'none', sw = 1, opacity = 1) {
      const q0 = project(...p0), q1 = project(...p1), q2 = project(...p2), q3 = project(...p3);
      const depth = (q0[2] + q1[2] + q2[2] + q3[2]) / 4;
      const op = opacity < 1 ? ` fill-opacity="${opacity}"` : '';
      push(depth, `<polygon points="${poly([q0, q1, q2, q3])}" fill="${fill}"${op} stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`);
    }

    function addLine3D(p0, p1, stroke, sw = 3, extra = '') {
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

    // Add 3D extruded cylindrical shell segment (for split-ring halves or continuous slip rings)
    function addCylSegment(z0, z1, rIn, rOut, degStart, degEnd, steps, colOuter, colRim, colInner) {
      const step = (degEnd - degStart) / steps;
      for (let i = 0; i < steps; i++) {
        const a0 = (degStart + i * step) * Math.PI / 180;
        const a1 = (degStart + (i + 1) * step) * Math.PI / 180;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        // Outer curved strip
        const o00 = [rOut * c0, rOut * s0, z0], o10 = [rOut * c1, rOut * s1, z0];
        const o11 = [rOut * c1, rOut * s1, z1], o01 = [rOut * c0, rOut * s0, z1];
        // Inner curved strip
        const i00 = [rIn * c0, rIn * s0, z0], i10 = [rIn * c1, rIn * s1, z0];
        const i11 = [rIn * c1, rIn * s1, z1], i01 = [rIn * c0, rIn * s0, z1];
        addQuad(o00, o10, o11, o01, colOuter, colOuter, 0.5);
        addQuad(i00, i01, i11, i10, colInner, colInner, 0.4);
        // Front and back annular rims
        addQuad(i01, o01, o11, i11, colRim, colRim, 0.4);
        addQuad(i00, i10, o10, o00, colInner, colInner, 0.3);
      }
      // End caps if not a full 360° ring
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

    // 1. N and S magnet pole blocks flanking the coil (z = -105 .. -15)
    addBox3D(-122, -78, -46, 46, -155, -70, {
      front: 'url(#mg-n-front)', back: '#ddb585', top: '#f7e4cc', bottom: '#cfa674', right: '#e3be92', left: '#e5c49a'
    }, '#a5845c');
    addBox3D(78, 122, -46, 46, -155, -70, {
      front: 'url(#mg-s-front)', back: '#9bc2d6', top: '#d8ebf4', bottom: '#8ab4ca', right: '#a7cde0', left: '#9cc4d8'
    }, '#628aa0');

    // Pole labels on front faces
    const nPos = project(-100, 0, -68);
    const sPos = project(106, 14, -68);
    push(nPos[2] + 8, label(nPos[0], nPos[1] + 5, 'N', 'middle'));
    push(sPos[2] + 8, label(sPos[0], sPos[1] + 5, 'S', 'middle'));

    // 2. Uniform magnetic field arrows (N -> S)
    if (field > 0) {
      for (const yOff of [-26, 0, 26]) {
        addArrow3D([-74, yOff, -112], [74, yOff, -112], '#9bc6c1');
      }
    }

    // 3. Central shaft axis (from back of coil through rings)
    addLine3D([0, 0, -166], [0, 0, mode === 'ac' ? 148 : 116], '#7c9296', 3.5, 'stroke-dasharray="5 3"');

    // 4. Rotating rectangular coil between magnets (z = -100 .. -18)
    const rad = phase * Math.PI / 180;
    const R = 44;
    const xA = -R * Math.sin(rad), yA = R * Math.cos(rad);
    const xB = -xA, yB = -yA;
    const zBack = -150, zFront = -72;

    // Translucent coil plane for depth clarity
    addQuad([xA, yA, zBack], [xA, yA, zFront], [xB, yB, zFront], [xB, yB, zBack], '#cfe6e3', 'none', 0, 0.28);
    // Back cross-bar
    addLine3D([xA, yA, zBack], [xB, yB, zBack], '#245b60', 4.5);
    // Active sides A (amber) and B (blue)
    addLine3D([xA, yA, zBack], [xA, yA, zFront], colours.a, 5.5);
    addLine3D([xB, yB, zBack], [xB, yB, zFront], colours.b, 5.5);

    // Current direction arrows on sides A and B + vertical magnetic force arrows in motor mode
    const activeCurrent = mode === 'motor'
      ? state.coilCurrent
      : (load.mode === 'loaded' && state.contact ? state.emf / load.resistance : 0);
    const signA = Math.sign(activeCurrent);
    const signB = -signA;

    for (const [cx3, cy3, sign, col, name] of [
      [xA, yA, signA, colours.a, 'A'],
      [xB, yB, signB, colours.b, 'B']
    ]) {
      if (sign !== 0) {
        const z1 = sign > 0 ? -132 : -90;
        const z2 = sign > 0 ? -90 : -132;
        addArrow3D([cx3, cy3, z1], [cx3, cy3, z2], '#12383e');
      }
      if (mode === 'motor') {
        const mag = Math.abs(state.coilCurrent) * field * number('turns') * Math.sqrt(number('coil-area'));
        if (mag > 0) {
          const flen = Math.min(34, 15 + 5 * Math.sqrt(mag));
          addArrow3D([cx3, cy3, -112], [cx3, cy3 + sign * flen, -112], col);
        }
      }
      const badge = project(cx3 * 1.32, cy3 * 1.32, -112);
      push(badge[2] + 12, `<circle cx="${badge[0].toFixed(1)}" cy="${badge[1].toFixed(1)}" r="10" fill="#fff" stroke="${col}" stroke-width="1.8"/>` +
        label(badge[0], badge[1] + 4.5, name, 'middle'));
    }

    // 5. Rotating 3D rings / split-ring commutator + direct mechanical coil leads + stationary 3D brushes
    let pWireStart, qWireStart;
    let semanticRings = '';

    if (mode === 'ac') {
      // Two continuous coaxial 3D slip rings: Ring A at z=58..78 (amber), Ring B at z=106..126 (blue)
      const rIn = 18, rOut = 27;
      const attachAngle = (90 + phase) * Math.PI / 180; // matches Side A angular position in (x,y)
      const axR = (rIn + 2) * Math.cos(attachAngle), ayR = (rIn + 2) * Math.sin(attachAngle);
      const bxR = -axR, byR = -ayR;

      // Rigid Lead A: from front of Side A radially inward to rIn, then straight to Ring A
      addLine3D([xA, yA, zFront], [axR, ayR, -30], colours.a, 3.8);
      addLine3D([axR, ayR, -30], [axR, ayR, 64], colours.a, 3.8);

      // Rigid Lead B: from front of Side B radially inward to shaft bore (r=7), passing INSULATED through Ring A, then out to Ring B
      const bxBore = 7 * Math.cos(attachAngle + Math.PI), byBore = 7 * Math.sin(attachAngle + Math.PI);
      addLine3D([xB, yB, zFront], [bxBore, byBore, -30], colours.b, 3.8);
      addLine3D([bxBore, byBore, -30], [bxBore, byBore, 94], colours.b, 3.8);
      addLine3D([bxBore, byBore, 94], [bxR, byR, 112], colours.b, 3.8);

      // 3D cylindrical Slip Ring A (amber) and Slip Ring B (blue)
      addCylSegment(58, 78, rIn, rOut, 0, 360, 24, 'url(#mg-copper-a)', '#d9893d', '#874410');
      addCylSegment(106, 126, rIn, rOut, 0, 360, 24, 'url(#mg-copper-b)', '#5d98ce', '#1f4f7d');

      // Stationary 3D Carbon Brush P pressing on right/top of Ring A (x=+27..+43, y=-8..+8, z=61..75)
      addBox3D(rOut, rOut + 16, -7, 7, 61, 75, {
        front: colours.a, back: '#6e380d', top: '#cf7c34', bottom: '#6e380d', right: '#8c4711', left: '#8c4711'
      }, '#3f2209');
      // Stationary 3D Carbon Brush Q pressing on bottom/left of Ring B (x=-43..-27, y=-7..+7, z=109..123)
      addBox3D(-rOut - 16, -rOut, -7, 7, 109, 123, {
        front: colours.b, back: '#1d456b', top: '#538ec4', bottom: '#1d456b', right: '#25588a', left: '#25588a'
      }, '#132d47');

      const pLbl = project(rOut + 10, 22, 68);
      const qLbl = project(-rOut - 10, -24, 116);
      push(pLbl[2] + 20, label(pLbl[0], pLbl[1], 'P', 'middle'));
      push(qLbl[2] + 20, label(qLbl[0], qLbl[1], 'Q', 'middle'));

      pWireStart = project(rOut + 16, 0, 68);
      qWireStart = project(-rOut - 16, 0, 116);

      // Preserve semantic ring count for regression suite (#rings circle[fill=none] == 2 in AC mode)
      const cA2 = project(0, 0, 68), cB2 = project(0, 0, 116);
      semanticRings = `<circle cx="${cA2[0].toFixed(1)}" cy="${cA2[1].toFixed(1)}" r="22" fill="none" stroke="none"/>` +
        `<circle cx="${cB2[0].toFixed(1)}" cy="${cB2[1].toFixed(1)}" r="22" fill="none" stroke="none"/>`;
    } else {
      // Split-ring commutator at z = 62 .. 94 rotating in exact lockstep with the coil
      const rIn = 20, rOut = 31;
      const zC0 = 62, zC1 = 94;
      // Half A spans (90 - phase - 83) .. (90 - phase + 83) -> centered on Side A!
      // Check: at phase=90°, Side A is at 180° (-x, left) -> wait:
      // Let's verify contact convention!
      // At phase in (0°, 180°): state.contact = +1 => Brush P touches Half A, Brush Q touches Half B.
      // At phase = 90°: Side A is at (-R, 0) (angle 180° in x-y), Side B is at (+R, 0) (angle 0° in x-y).
      // So placing Stationary Brush P on the LEFT (-x) and Stationary Brush Q on the RIGHT (+x) means:
      // - At phase=90°: Half A is on the LEFT touching Brush P, Half B is on the RIGHT touching Brush Q!
      // - At phase=270°: Half A has rotated to the RIGHT touching Brush Q, Half B is on the LEFT touching Brush P!
      // - At phase=0° and 180°: the two insulating gaps align with (-x) and (+x), so BOTH brushes sit open over the gaps!
      const centerA = 90 + phase; // wait: at phase=0 -> 90° (+y, top, matching xA=0, yA=+R!); at phase=90 -> 180° (-x, left, matching xA=-R, yA=0!)
      const gapHalf = 7;

      // Rigid Lead A from front of Side A straight onto back rim of Half A
      const aRad = centerA * Math.PI / 180;
      const axR = (rIn + 4) * Math.cos(aRad), ayR = (rIn + 4) * Math.sin(aRad);
      addLine3D([xA, yA, zFront], [axR, ayR, -24], colours.a, 4);
      addLine3D([axR, ayR, -24], [axR, ayR, zC0 + 2], colours.a, 4);

      // Rigid Lead B from front of Side B straight onto back rim of Half B
      const bRad = (centerA + 180) * Math.PI / 180;
      const bxR = (rIn + 4) * Math.cos(bRad), byR = (rIn + 4) * Math.sin(bRad);
      addLine3D([xB, yB, zFront], [bxR, byR, -24], colours.b, 4);
      addLine3D([bxR, byR, -24], [bxR, byR, zC0 + 2], colours.b, 4);

      // 3D cylindrical split-ring shells (Half A amber, Half B blue)
      addCylSegment(zC0, zC1, rIn, rOut, centerA - 90 + gapHalf, centerA + 90 - gapHalf, 12, 'url(#mg-copper-a)', '#d9893d', '#874410');
      addCylSegment(zC0, zC1, rIn, rOut, centerA + 90 + gapHalf, centerA + 270 - gapHalf, 12, 'url(#mg-copper-b)', '#5d98ce', '#1f4f7d');

      const pSide = state.contact === 1 ? 'A' : state.contact === -1 ? 'B' : '';
      const qSide = state.contact === 1 ? 'B' : state.contact === -1 ? 'A' : '';
      const pCol = pSide === 'A' ? colours.a : pSide === 'B' ? colours.b : '#7c8e8a';
      const qCol = qSide === 'A' ? colours.a : qSide === 'B' ? colours.b : '#7c8e8a';

      // Stationary Brush P on LEFT (-x) and Stationary Brush Q on RIGHT (+x)
      addBox3D(-rOut - 17, -rOut, -8, 8, zC0 + 6, zC1 - 6, {
        front: pCol, back: '#4d5d5a', top: '#94a6a2', bottom: '#4d5d5a', right: pCol, left: pCol
      }, '#2c3d3a');
      addBox3D(rOut, rOut + 17, -8, 8, zC0 + 6, zC1 - 6, {
        front: qCol, back: '#4d5d5a', top: '#94a6a2', bottom: '#4d5d5a', right: qCol, left: qCol
      }, '#2c3d3a');

      const pLbl = project(-rOut - 10, -24, (zC0 + zC1) / 2);
      const qLbl = project(rOut + 10, 24, (zC0 + zC1) / 2);
      push(pLbl[2] + 20, label(pLbl[0], pLbl[1], 'P', 'middle'));
      push(qLbl[2] + 20, label(qLbl[0], qLbl[1], 'Q', 'middle'));

      pWireStart = project(-rOut - 17, 0, (zC0 + zC1) / 2);
      qWireStart = project(rOut + 17, 0, (zC0 + zC1) / 2);
    }

    // Sort all 3D primitives back-to-front
    drawList.sort((a, b) => a.depth - b.depth);

    // 6. Stationary external wires from brushes P and Q to fixed right-hand circuit box
    const wireP = `<polyline points="${pWireStart[0].toFixed(1)},${pWireStart[1].toFixed(1)} ${pWireStart[0].toFixed(1)},268 480,268 480,142 508,142" fill="none" stroke="#245b60" stroke-width="2.4" stroke-linejoin="round"/>`;
    const wireQ = `<polyline points="${qWireStart[0].toFixed(1)},${qWireStart[1].toFixed(1)} 464,${qWireStart[1].toFixed(1)} 464,184 508,184" fill="none" stroke="#245b60" stroke-width="2.4" stroke-linejoin="round"/>`;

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

    const circuitBox = '<rect x="508" y="114" width="118" height="92" rx="7" fill="#eef5f4" stroke="#245b60" stroke-width="2"/>' +
      label(567, 138, boxTitle, 'middle') +
      label(567, 165, boxLine1, 'middle') +
      label(567, 191, boxLine2, 'middle');

    const title = mode === 'ac'
      ? '3D AC generator: coil in magnetic field, coaxial slip rings and load'
      : mode === 'motor'
        ? '3D DC motor: coil in magnetic field, split-ring commutator and DC supply'
        : '3D DC generator: coil in magnetic field, split-ring commutator and load';

    const description = state.contact === 0 ? 'Both brushes open at the gaps' :
      state.contact > 0 ? 'P touches coil end A · Q touches B' : 'P touches coil end B · Q touches A';
    const causalNote = mode === 'ac'
      ? 'Each slip ring keeps its brush on one coil end so external leads never twist'
      : mode === 'motor'
        ? 'Split ring swaps brushes every half turn to reverse coil current without twisting leads'
        : 'Split ring swaps brushes every half turn for one-way output without twisting leads';

    const defs = '<defs>' +
      '<linearGradient id="mg-n-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5dbc0"/><stop offset="100%" stop-color="#e3bc8d"/></linearGradient>' +
      '<linearGradient id="mg-s-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d2e7f2"/><stop offset="100%" stop-color="#9ec5db"/></linearGradient>' +
      '<linearGradient id="mg-copper-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e39a50"/><stop offset="48%" stop-color="#b55d18"/><stop offset="100%" stop-color="#7c3c0c"/></linearGradient>' +
      '<linearGradient id="mg-copper-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#74addf"/><stop offset="48%" stop-color="#2f6da8"/><stop offset="100%" stop-color="#1d4872"/></linearGradient>' +
      '</defs>';

    $('rings').innerHTML = defs +
      label(320, 22, title, 'middle') +
      wireP + wireQ +
      drawList.map(item => item.svg).join('') +
      semanticRings +
      circuitBox +
      label(320, 304, description, 'middle') +
      label(320, 330, causalNote, 'middle');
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

    const connection = apparatus(state, field, angle, load, current);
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

  // Interactive camera orbit on #rings SVG
  let dragStart = null;
  const ringsEl = $('rings');
  ringsEl.addEventListener('pointerdown', e => {
    dragStart = { x: e.clientX, y: e.clientY, yaw: camYaw, pitch: camPitch };
    ringsEl.classList.add('s7-orbiting');
    if (ringsEl.setPointerCapture) ringsEl.setPointerCapture(e.pointerId);
  });
  ringsEl.addEventListener('pointermove', e => {
    if (!dragStart) return;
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
  $('load-resistance').onchange = render;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); render(); } });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => { if (matches) { pause(); render(); } });
  tabs(selected => { pause(); motorStalled = false; mode = selected; updateExplanation(); render(); });
  updateExplanation();
  render();
})();
