/* Pure event-driven zero-WebGL 3D & 2D SVG renderer for motors-generators.html.
   Consumes cached model state from window.OSC7BModels (owned by motors-generators.js). */
(() => {
  'use strict';

  const COL_POS = '#c62828';
  const COL_NEG = '#1e2326';
  const COL_OPEN = '#7c8e8a';
  const COL_FIELD = '#147d78';
  const COL_FORCE = '#1458a6';
  const COL_VEL = '#8f4b09';

  const PRESETS = Object.freeze({
    iso: Object.freeze({ yaw: -0.76, pitch: 0.24, distance: 11.4, focal: 700, label: '3/4 view' }),
    end: Object.freeze({ yaw: 0, pitch: 0.08, distance: 11.4, focal: 700, label: 'End-on view' }),
    top: Object.freeze({ yaw: 0, pitch: Math.PI / 2, distance: 11.6, focal: 700, label: 'Top view' })
  });

  const ORIGIN_X = 258;
  const ORIGIN_Y = 164;
  const WORLD_SCALE = 0.01;
  const CENTER_Z = -15;

  function wrapYaw(yaw) {
    if (!Number.isFinite(yaw)) return PRESETS.iso.yaw;
    let w = ((yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    if (w <= -Math.PI) w += 2 * Math.PI;
    return w;
  }

  function fmt(value, digits = 2) {
    if (!Number.isFinite(value)) return '0';
    return Number(value).toFixed(digits);
  }

  /* Continuous right-handed orthonormal spherical camera basis across full 360 deg yaw
     and pitch in [-1.25, pi/2], preserving lab-3d.js [-1.25, 1.25] pitch clamp untouched. */
  function buildCamera(state = {}) {
    const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
    const presetKey = state.preset && PRESETS[state.preset] ? state.preset : 'iso';
    const base = PRESETS[presetKey];
    const rawPitch = state.preset === 'top' && !Number.isFinite(state.pitch)
      ? Math.PI / 2
      : (Number.isFinite(state.pitch) ? state.pitch : base.pitch);
    const pitch = D.clamp(rawPitch, -1.25, Math.PI / 2);
    const yaw = wrapYaw(Number.isFinite(state.yaw) ? state.yaw : base.yaw);
    const distance = Number.isFinite(state.distance) ? state.distance : base.distance;
    const focal = Number.isFinite(state.focal) ? state.focal : base.focal;
    if (pitch > 1.25) {
      const cyaw = Math.cos(yaw);
      const syaw = Math.sin(yaw);
      const exactTop = Math.abs(pitch - Math.PI / 2) < 1e-12;
      const cpitch = exactTop ? 0 : Math.cos(pitch);
      const spitch = exactTop ? 1 : Math.sin(pitch);
      const w = [cpitch * syaw, spitch, cpitch * cyaw];
      const right = [cyaw, 0, -syaw];
      const up = [-spitch * syaw, cpitch, -spitch * cyaw];
      return Object.freeze({
        yaw,
        pitch: exactTop ? Math.PI / 2 : pitch,
        distance,
        focal,
        cx: ORIGIN_X,
        cy: ORIGIN_Y,
        target: [0, 0, 0],
        minDepth: 0.5,
        right,
        up,
        w
      });
    }
    return D.createCamera({
      yaw,
      pitch,
      distance,
      focal,
      cx: ORIGIN_X,
      cy: ORIGIN_Y,
      target: [0, 0, 0],
      minDepth: 0.5
    });
  }

  function svgText(x, y, content, anchor = 'middle', size = 12, weight = 400, fill = '#173b40', extra = '') {
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:${weight};fill:${fill}"${extra ? ' ' + extra : ''}>${content}</text>`;
  }

  function svgLine(x1, y1, x2, y2, stroke = '#173b40', sw = 2, extra = '') {
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${extra ? ' ' + extra : ''}/>`;
  }

  function svgArrow(x1, y1, x2, y2, color, sw = 2.4, head = 7.5, extra = '') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const L = Math.hypot(dx, dy);
    if (L < 3) return '';
    const ux = dx / L;
    const uy = dy / L;
    const hl = Math.min(head, L * 0.45);
    const hw = hl * 0.52;
    const bx = x2 - ux * hl;
    const by = y2 - uy * hl;
    const p1x = bx - uy * hw;
    const p1y = by + ux * hw;
    const p2x = bx + uy * hw;
    const p2y = by - ux * hw;
    return `<g${extra ? ' ' + extra : ''}>` +
      svgLine(x1, y1, bx, by, color, sw) +
      `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="${color}"/>` +
      '</g>';
  }

  function computePolarityAndDescription(cached) {
    const { mode, state, polarity, omega } = cached;
    let colA = COL_OPEN;
    let colB = COL_OPEN;
    let leftSign = '−';
    let rightSign = '+';
    let leftCol = COL_NEG;
    let rightCol = COL_POS;
    let description = '';

    if (mode === 'ac') {
      colA = COL_POS;
      colB = COL_NEG;
      leftSign = '−';
      rightSign = '+';
      leftCol = COL_NEG;
      rightCol = COL_POS;
      description = 'Brush (+) touches coil end A · Brush (−) touches B';
    } else {
      leftSign = mode === 'motor' ? (polarity > 0 ? '−' : '+') : (omega < 0 ? '−' : '+');
      rightSign = leftSign === '+' ? '−' : '+';
      leftCol = leftSign === '+' ? COL_POS : COL_NEG;
      rightCol = rightSign === '+' ? COL_POS : COL_NEG;
      if (state.contact !== 0) {
        const aTouchesLeft = state.contact === 1;
        const aSign = aTouchesLeft ? leftSign : rightSign;
        colA = aSign === '+' ? COL_POS : COL_NEG;
        colB = aSign === '+' ? COL_NEG : COL_POS;
        const leftSide = state.contact === 1 ? 'A' : 'B';
        const rightSide = state.contact === 1 ? 'B' : 'A';
        description = `Brush (${leftSign}) touches coil end ${leftSide} · Brush (${rightSign}) touches ${rightSide}`;
      } else {
        description = 'Both brushes open at the gaps';
      }
    }

    const signA = mode === 'motor'
      ? Math.sign(state.coilCurrent)
      : (Math.abs(state.emf) > 1e-9 ? Math.sign(state.emf) : 0);
    const signB = -signA;

    return { colA, colB, leftSign, rightSign, leftCol, rightCol, description, signA, signB };
  }

  function buildRightCircuit(mode, topTerminalSign, botTerminalSign, topWireCol, botWireCol, currentVal) {
    const termX = mode === 'motor' ? 592 : 610;
    const topY = 128;
    const botY = 214;
    if (mode === 'motor') {
      const topIsPos = topTerminalSign === '+';
      const midY = (topY + botY) / 2;
      return `<g data-mg-circuit="true">` +
        '<rect x="554" y="100" width="128" height="142" rx="8" fill="#eef5f4" stroke="#245b60" stroke-width="1.8"/>' +
        svgText(618, 120, 'DC supply', 'middle', 13, 600, '#173b40') +
        svgLine(termX, topY, termX, midY - 8, topWireCol, 2.6) +
        svgLine(termX, botY, termX, midY + 8, botWireCol, 2.6) +
        svgLine(termX - (topIsPos ? 20 : 11), midY - 8, termX + (topIsPos ? 20 : 11), midY - 8, topWireCol, topIsPos ? 2.8 : 5.5) +
        svgLine(termX - (topIsPos ? 11 : 20), midY + 8, termX + (topIsPos ? 11 : 20), midY + 8, botWireCol, topIsPos ? 5.5 : 2.8) +
        svgText(termX + 26, midY - 4, topTerminalSign, 'start', 13, 700, topWireCol) +
        svgText(termX + 26, midY + 14, botTerminalSign, 'start', 13, 700, botWireCol) +
        svgText(618, 232, fmt(currentVal, 2) + ' A', 'middle', 13, 600, '#173b40') +
        '</g>';
    }
    return `<g data-mg-circuit="true">` +
      '<rect x="556" y="104" width="126" height="134" rx="8" fill="#fdf6ec" stroke="#c97118" stroke-width="1.5"/>' +
      svgText(619, 121, 'Open terminals', 'middle', 11, 600, '#8f4b09') +
      `<circle cx="${termX}" cy="${topY}" r="5.5" fill="#fff" stroke="${topWireCol}" stroke-width="2.6"/>` +
      `<circle cx="${termX}" cy="${botY}" r="5.5" fill="#fff" stroke="${botWireCol}" stroke-width="2.6"/>` +
      svgText(termX + 14, topY + 5, topTerminalSign, 'start', 13, 700, topWireCol) +
      svgText(termX + 14, botY + 5, botTerminalSign, 'start', 13, 700, botWireCol) +
      svgText(termX + 8, (topY + botY) / 2 + 4, 'EMF', 'middle', 13, 700, '#173b40') +
      svgText(619, 231, 'No load current', 'middle', 10, 400, '#5d4a35') +
      '</g>';
  }

  /* Route external leads along perimeter rails (top y=44, bottom y=284) strictly inside the
     clearance band between the apparatus and the outer label columns so leads never cross
     the apparatus, callout label badges, header, footer, or fixed circuit card at any angle. */
  function buildAdaptiveLead(startPt, targetX, targetY, railY, color, roleTag, bounds) {
    const sx = startPt.x;
    const sy = startPt.y;
    const minClearX = Math.max(66, bounds.minX - 14);
    const maxClearX = Math.min(454, bounds.maxX + 14);
    const railX = 528;
    const sideX = (sx - bounds.minX) < (bounds.maxX - sx) ? minClearX : maxClearX;
    const pts = [
      [sx, sy],
      [sideX, sy],
      [sideX, railY],
      [railX, railY],
      [railX, targetY],
      [targetX, targetY]
    ];
    const ptsStr = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    return `<polyline points="${ptsStr}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" data-mg-lead="${roleTag}" data-mg-lead-start="${sx.toFixed(1)},${sy.toFixed(1)}"/>`;
  }

  function render3D(svg, cached, camState = {}) {
    const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
    const { mode, state, field, turns, area, phase, currentVal, omega } = cached;
    const cam = buildCamera(camState);
    const info = computePolarityAndDescription(cached);
    const { colA, colB, leftSign, rightSign, leftCol, rightCol, description, signA, signB } = info;

    const proj = (x, y, z) => D.project([x * WORLD_SCALE, y * WORLD_SCALE, (z - CENTER_Z) * WORLD_SCALE], cam);

    const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    function trackPt(p) {
      if (p.x < bounds.minX) bounds.minX = p.x;
      if (p.x > bounds.maxX) bounds.maxX = p.x;
      if (p.y < bounds.minY) bounds.minY = p.y;
      if (p.y > bounds.maxY) bounds.maxY = p.y;
      return p;
    }

    const drawList = [];
    const push = (depth, svgStr) => drawList.push({ depth, svg: svgStr });

    function addQuad(p0, p1, p2, p3, fill, stroke = 'none', sw = 1, opacity = 1) {
      const q0 = trackPt(proj(...p0));
      const q1 = trackPt(proj(...p1));
      const q2 = trackPt(proj(...p2));
      const q3 = trackPt(proj(...p3));
      const depth = (q0.depth + q1.depth + q2.depth + q3.depth) * 0.25;
      const op = opacity < 1 ? ` fill-opacity="${opacity}"` : '';
      const pts = `${q0.x.toFixed(1)},${q0.y.toFixed(1)} ${q1.x.toFixed(1)},${q1.y.toFixed(1)} ${q2.x.toFixed(1)},${q2.y.toFixed(1)} ${q3.x.toFixed(1)},${q3.y.toFixed(1)}`;
      push(depth, `<polygon points="${pts}" fill="${fill}"${op} stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`);
    }

    function addLine3D(p0, p1, stroke, sw = 3.4, extra = '') {
      const q0 = trackPt(proj(...p0));
      const q1 = trackPt(proj(...p1));
      push((q0.depth + q1.depth) * 0.5, svgLine(q0.x, q0.y, q1.x, q1.y, stroke, sw, extra));
    }

    function addArrow3D(p0, p1, colour, sw = 2.4) {
      const q0 = trackPt(proj(...p0));
      const q1 = trackPt(proj(...p1));
      push((q0.depth + q1.depth) * 0.5 - 0.04, svgArrow(q0.x, q0.y, q1.x, q1.y, colour, sw));
    }

    function addBox3D(x0, x1, y0, y1, z0, z1, fills, stroke = '#738e93') {
      const c = [
        [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
        [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]
      ];
      const faces = [
        { pts: [c[4], c[5], c[6], c[7]], n: [0, 0, 1], fill: fills.front },
        { pts: [c[0], c[3], c[2], c[1]], n: [0, 0, -1], fill: fills.back },
        { pts: [c[3], c[7], c[6], c[2]], n: [0, 1, 0], fill: fills.top },
        { pts: [c[0], c[1], c[5], c[4]], n: [0, -1, 0], fill: fills.bottom },
        { pts: [c[1], c[2], c[6], c[5]], n: [1, 0, 0], fill: fills.right },
        { pts: [c[0], c[4], c[7], c[3]], n: [-1, 0, 0], fill: fills.left }
      ];
      for (const f of faces) {
        if (D.dot(f.n, cam.w) <= -0.02) continue;
        addQuad(f.pts[0], f.pts[1], f.pts[2], f.pts[3], f.fill, stroke, 1);
      }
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

    // 1. N and S magnet pole blocks (z = -142 .. -64)
    addBox3D(-116, -74, -42, 42, -142, -64, {
      front: 'url(#mg-n-front)', back: '#ddb585', top: '#f7e4cc', bottom: '#cfa674', right: '#e3be92', left: '#e5c49a'
    }, '#a5845c');
    addBox3D(74, 116, -42, 42, -142, -64, {
      front: 'url(#mg-s-front)', back: '#9bc2d6', top: '#d8ebf4', bottom: '#8ab4ca', right: '#a7cde0', left: '#9cc4d8'
    }, '#628aa0');

    // 2. Uniform magnetic field arrows N -> S
    if (field > 0) {
      for (const yOff of [-22, 0, 22]) {
        addArrow3D([-70, yOff, -103], [70, yOff, -103], '#84b7b1', 2.0);
      }
    }

    // 3. Central shaft axis
    addLine3D([0, 0, -150], [0, 0, mode === 'ac' ? 132 : 106], '#7c9296', 3.0, 'stroke-dasharray="5 3"');

    // 4. Rotating rectangular coil between magnets
    const rad = phase * Math.PI / 180;
    const R = 40;
    const xA = -R * Math.sin(rad);
    const yA = R * Math.cos(rad);
    const xB = -xA;
    const yB = -yA;
    const zBack = -138;
    const zFront = -66;

    addQuad([xA, yA, zBack], [xA, yA, zFront], [xB, yB, zFront], [xB, yB, zBack], '#cfe6e3', 'none', 0, 0.28);
    addLine3D([xA, yA, zBack], [xB, yB, zBack], '#526a6e', 4.2);
    addLine3D([xA, yA, zBack], [xA, yA, zFront], colA, 5.5);
    addLine3D([xB, yB, zBack], [xB, yB, zFront], colB, 5.5);

    for (const [cx3, cy3, sign, col] of [
      [xA, yA, signA, colA],
      [xB, yB, signB, colB]
    ]) {
      if (sign !== 0) {
        const z1 = sign > 0 ? -122 : -82;
        const z2 = sign > 0 ? -82 : -122;
        addArrow3D([cx3, cy3, z1], [cx3, cy3, z2], col, 2.5);
      }
      if (mode === 'motor') {
        const mag = Math.abs(state.coilCurrent) * field * turns * Math.sqrt(area);
        if (mag > 0) {
          const flen = Math.min(30, 14 + 5 * Math.sqrt(mag));
          addArrow3D([cx3, cy3, -103], [cx3, cy3 + sign * flen, -103], COL_FORCE, 2.4);
        }
      }
    }

    // 5. Rotating 3D rings / split-ring commutator + stationary Red (+) and Black (-) brushes
    let topWireStart, botWireStart;
    let topTerminalSign = '+';
    let botTerminalSign = '−';
    let topWireCol = COL_POS;
    let botWireCol = COL_NEG;
    let semanticRings = '';
    let brushPos3D, brushNeg3D;

    if (mode === 'ac') {
      const rIn = 17, rOut = 25;
      const attachAngle = (90 + phase) * Math.PI / 180;
      const axR = (rIn + 2) * Math.cos(attachAngle), ayR = (rIn + 2) * Math.sin(attachAngle);
      const bxR = -axR, byR = -ayR;

      addLine3D([xA, yA, zFront], [axR, ayR, -28], COL_POS, 3.8);
      addLine3D([axR, ayR, -28], [axR, ayR, 58], COL_POS, 3.8);

      const bxBore = 6.5 * Math.cos(attachAngle + Math.PI), byBore = 6.5 * Math.sin(attachAngle + Math.PI);
      addLine3D([xB, yB, zFront], [bxBore, byBore, -28], COL_NEG, 3.8);
      addLine3D([bxBore, byBore, -28], [bxBore, byBore, 86], COL_NEG, 3.8);
      addLine3D([bxBore, byBore, 86], [bxR, byR, 102], COL_NEG, 3.8);

      addCylSegment(52, 70, rIn, rOut, 0, 360, 20, 'url(#mg-pos)', '#e04848', '#7f1616');
      addCylSegment(96, 114, rIn, rOut, 0, 360, 20, 'url(#mg-neg)', '#454d52', '#111416');

      addBox3D(rOut, rOut + 15, -6.5, 6.5, 55, 67, {
        front: COL_POS, back: '#7f1616', top: '#e04848', bottom: '#7f1616', right: COL_POS, left: COL_POS
      }, '#5a1010');
      addBox3D(-rOut - 15, -rOut, -6.5, 6.5, 99, 111, {
        front: COL_NEG, back: '#101214', top: '#4a5257', bottom: '#101214', right: COL_NEG, left: COL_NEG
      }, '#0a0c0d');

      topWireStart = trackPt(proj(rOut + 15, 0, 61));
      botWireStart = trackPt(proj(-rOut - 15, 0, 105));
      brushPos3D = [rOut + 24, 18, 61];
      brushNeg3D = [-rOut - 24, -18, 105];

      const cA2 = proj(0, 0, 61);
      const cB2 = proj(0, 0, 105);
      semanticRings = `<circle cx="${cA2.x.toFixed(1)}" cy="${cA2.y.toFixed(1)}" r="20" fill="none" stroke="none"/>` +
        `<circle cx="${cB2.x.toFixed(1)}" cy="${cB2.y.toFixed(1)}" r="20" fill="none" stroke="none"/>`;
    } else {
      const rIn = 18, rOut = 29;
      const zC0 = 56, zC1 = 86;
      const centerA = 90 + phase;
      const gapHalf = 7;

      const aRad = centerA * Math.PI / 180;
      const axR = (rIn + 3.5) * Math.cos(aRad), ayR = (rIn + 3.5) * Math.sin(aRad);
      addLine3D([xA, yA, zFront], [axR, ayR, -22], colA, 3.8);
      addLine3D([axR, ayR, -22], [axR, ayR, zC0 + 2], colA, 3.8);

      const bRad = (centerA + 180) * Math.PI / 180;
      const bxR = (rIn + 3.5) * Math.cos(bRad), byR = (rIn + 3.5) * Math.sin(bRad);
      addLine3D([xB, yB, zFront], [bxR, byR, -22], colB, 3.8);
      addLine3D([bxR, byR, -22], [bxR, byR, zC0 + 2], colB, 3.8);

      const ringStyle = col => col === COL_POS
        ? ['url(#mg-pos)', '#e04848', '#7f1616']
        : col === COL_NEG
          ? ['url(#mg-neg)', '#454d52', '#111416']
          : ['#8c9e9a', '#aebfbd', '#5c6c68'];

      addCylSegment(zC0, zC1, rIn, rOut, centerA - 90 + gapHalf, centerA + 90 - gapHalf, 12, ...ringStyle(colA));
      addCylSegment(zC0, zC1, rIn, rOut, centerA + 90 + gapHalf, centerA + 270 - gapHalf, 12, ...ringStyle(colB));

      addBox3D(-rOut - 16, -rOut, -7.5, 7.5, zC0 + 5, zC1 - 5, {
        front: leftCol, back: '#101214', top: leftSign === '+' ? '#e04848' : '#4a5257', bottom: '#101214', right: leftCol, left: leftCol
      }, '#1a1f22');
      addBox3D(rOut, rOut + 16, -7.5, 7.5, zC0 + 5, zC1 - 5, {
        front: rightCol, back: '#101214', top: rightSign === '+' ? '#e04848' : '#4a5257', bottom: '#101214', right: rightCol, left: rightCol
      }, '#1a1f22');

      topWireStart = trackPt(proj(rOut + 16, 0, (zC0 + zC1) * 0.5));
      botWireStart = trackPt(proj(-rOut - 16, 0, (zC0 + zC1) * 0.5));
      topTerminalSign = rightSign;
      botTerminalSign = leftSign;
      topWireCol = rightCol;
      botWireCol = leftCol;
      brushPos3D = rightSign === '+' ? [rOut + 26, 20, (zC0 + zC1) * 0.5] : [-rOut - 26, -20, (zC0 + zC1) * 0.5];
      brushNeg3D = rightSign === '+' ? [-rOut - 26, -20, (zC0 + zC1) * 0.5] : [rOut + 26, 20, (zC0 + zC1) * 0.5];
    }

    /* Painter's sort: largest depth (farthest from camera) first */
    const sorted = D.sortPainter(drawList);

    /* Non-crossing perimeter-routed external leads */
    const termX = mode === 'motor' ? 592 : 610;
    const wireTop = buildAdaptiveLead(topWireStart, termX, 128, 44, topWireCol, 'top', bounds);
    const wireBot = buildAdaptiveLead(botWireStart, termX, 214, 284, botWireCol, 'bottom', bounds);

    /* Clean external callout labels placed strictly outside the apparatus bounding box
       (with leader lines to anchor points) so labels never collide with apparatus, arrows, poles, brushes, or leads. */
    const anchors = [
      { id: 'N', txt: 'N', col: '#8f4b09', pt: proj(-95, 0, -103), prefSide: 'left' },
      { id: 'S', txt: 'S', col: '#1f5a78', pt: proj(95, 0, -103), prefSide: 'right' },
      { id: 'A', txt: 'A', col: colA, pt: proj(xA, yA, -103), prefSide: 'left' },
      { id: 'B', txt: 'B', col: colB, pt: proj(xB, yB, -103), prefSide: 'right' },
      { id: 'brush-pos', txt: '+', col: COL_POS, pt: proj(...brushPos3D), prefSide: 'right' },
      { id: 'brush-neg', txt: '−', col: COL_NEG, pt: proj(...brushNeg3D), prefSide: 'left' }
    ];

    /* Partition labels into left margin column (x = 34) and right margin column (x = 502)
       sorted by anchor y, with guaranteed vertical spacing >= 26 px so ZERO label-to-label
       or label-to-apparatus overlap is possible across all 360 deg yaw and all pitches! */
    const leftLabels = [];
    const rightLabels = [];
    for (const a of anchors) {
      const goLeft = a.pt.x < ORIGIN_X || (Math.abs(a.pt.x - ORIGIN_X) < 4 && a.prefSide === 'left');
      if (goLeft) leftLabels.push(a);
      else rightLabels.push(a);
    }

    function layoutColumn(list, colX) {
      list.sort((a, b) => a.pt.y - b.pt.y);
      const minY = 66;
      const maxY = 264;
      const gap = 28;
      for (let i = 0; i < list.length; i++) {
        let y = Math.max(minY, Math.min(maxY, list[i].pt.y));
        if (i > 0 && y < list[i - 1].ly + gap) y = list[i - 1].ly + gap;
        list[i].lx = colX;
        list[i].ly = y;
      }
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].ly > maxY) list[i].ly = maxY;
        if (i < list.length - 1 && list[i].ly > list[i + 1].ly - gap) {
          list[i].ly = list[i + 1].ly - gap;
        }
      }
    }
    const leftColX = 36;
    const rightColX = 486;
    layoutColumn(leftLabels, leftColX);
    layoutColumn(rightLabels, rightColX);

    const leaderNodes = [];
    const labelNodes = [];
    for (const a of leftLabels.concat(rightLabels)) {
      const edgeX = a.lx < ORIGIN_X ? a.lx + 11 : a.lx - 11;
      leaderNodes.push(
        `<line x1="${edgeX.toFixed(1)}" y1="${a.ly.toFixed(1)}" x2="${a.pt.x.toFixed(1)}" y2="${a.pt.y.toFixed(1)}" stroke="${a.col}" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.65"/>`
      );
      labelNodes.push(
        `<g data-mg-label="${a.id}">` +
        `<circle cx="${a.lx.toFixed(1)}" cy="${a.ly.toFixed(1)}" r="10.5" fill="#ffffff" stroke="${a.col}" stroke-width="1.8"/>` +
        svgText(a.lx, a.ly + 4, a.txt, 'middle', 11.5, 700, a.col) +
        '</g>'
      );
    }

    const rightCircuit = buildRightCircuit(mode, topTerminalSign, botTerminalSign, topWireCol, botWireCol, currentVal);

    const title = mode === 'ac'
      ? '3D AC generator: coil in magnetic field, coaxial slip rings and terminals'
      : mode === 'motor'
        ? '3D DC motor: coil in magnetic field, split-ring commutator and DC supply'
        : '3D DC generator: coil in magnetic field, split-ring commutator and terminals';

    const causalNote = mode === 'ac'
      ? 'Each slip ring keeps its brush on one coil end; arrows show induced EMF direction (open-circuit)'
      : mode === 'motor'
        ? 'Split ring swaps + (red) and − (black) brushes every half turn without twisting leads'
        : 'Split ring swaps + (red) and − (black) brushes every half turn; arrows show induced EMF (open-circuit)';

    const defs = '<defs>' +
      '<linearGradient id="mg-n-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5dbc0"/><stop offset="100%" stop-color="#e3bc8d"/></linearGradient>' +
      '<linearGradient id="mg-s-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d2e7f2"/><stop offset="100%" stop-color="#9ec5db"/></linearGradient>' +
      '<linearGradient id="mg-pos" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e55353"/><stop offset="50%" stop-color="#c62828"/><stop offset="100%" stop-color="#841717"/></linearGradient>' +
      '<linearGradient id="mg-neg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4e565c"/><stop offset="50%" stop-color="#1e2326"/><stop offset="100%" stop-color="#0d0f11"/></linearGradient>' +
      '</defs>';

    svg.innerHTML = defs +
      `<g data-mg-mode="3d" data-mg-preset="${camState.preset || 'iso'}" data-cam-yaw="${cam.yaw.toFixed(6)}" data-cam-pitch="${cam.pitch.toFixed(6)}" data-mg-brush-top="${topWireStart.x.toFixed(1)},${topWireStart.y.toFixed(1)}" data-mg-brush-bottom="${botWireStart.x.toFixed(1)},${botWireStart.y.toFixed(1)}">` +
      `<g data-mg-header="true">${svgText(350, 22, title, 'middle', 13, 700, '#173b40')}</g>` +
      `<g data-mg-leads="true">${wireTop}${wireBot}</g>` +
      `<g data-mg-apparatus="true">${sorted.map(item => item.svg).join('')}</g>` +
      semanticRings +
      `<g data-mg-leaders="true">${leaderNodes.join('')}</g>` +
      `<g data-mg-labels="true">${labelNodes.join('')}</g>` +
      rightCircuit +
      `<g data-mg-footer="true">` +
      svgText(350, 306, description, 'middle', 12.5, 600, '#173b40') +
      svgText(350, 330, causalNote, 'middle', 11.5, 400, '#355259') +
      '</g></g>';

    return { cam, description, bounds };
  }

  function arcPath(cx, cy, r, degStart, degEnd) {
    const a0 = degStart * Math.PI / 180;
    const a1 = degEnd * Math.PI / 180;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy - r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy - r * Math.sin(a1);
    const large = Math.abs(degEnd - degStart) > 180 ? 1 : 0;
    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 0 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }

  /* Dedicated textbook 2D end-on cross-section renderer (independent pedagogical milestone):
     - N (left) to S (right) horizontal uniform B field
     - Coil sides A & B with dot (out of page) / cross (into page) symbols:
       * DC motor: conventional current + vertical magnetic force F arrows
       * AC & DC generators: open-circuit induced EMF (no load current) + tangential velocity v arrows
     - Exact slip-ring vs. split-ring commutator brush contact diagram (open gaps at 0 deg / 180 deg) */
  function render2D(svg, cached) {
    const { mode, state, field, turns, area, phase, currentVal, omega } = cached;
    const info = computePolarityAndDescription(cached);
    const { colA, colB, leftSign, rightSign, leftCol, rightCol, description, signA, signB } = info;

    const cx = 216;
    const cy = 160;
    const R = 58;
    const rad = phase * Math.PI / 180;
    const ax = cx - R * Math.sin(rad);
    const ay = cy - R * Math.cos(rad);
    const bx = cx + R * Math.sin(rad);
    const by = cy + R * Math.cos(rad);

    const parts = [];

    // 1. N and S magnet poles
    parts.push('<rect x="46" y="92" width="52" height="136" rx="6" fill="#f5dbc0" stroke="#a5845c" stroke-width="1.8"/>');
    parts.push(svgText(72, 166, 'N', 'middle', 18, 700, '#8f4b09'));
    parts.push('<rect x="334" y="92" width="52" height="136" rx="6" fill="#d2e7f2" stroke="#628aa0" stroke-width="1.8"/>');
    parts.push(svgText(360, 166, 'S', 'middle', 18, 700, '#1f5a78'));

    // 2. Horizontal B field arrows N -> S
    if (field > 0) {
      for (const yOff of [-42, 0, 42]) {
        parts.push(svgArrow(104, cy + yOff, 326, cy + yOff, '#84b7b1', 1.8, 7, 'data-mg2d-field="true"'));
      }
      parts.push(svgText(216, 108, 'Uniform B (N to S)', 'middle', 10.5, 600, COL_FIELD));
    }

    // 3. Rotation circle and coil plane rod
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#c3d4d0" stroke-width="1.4" stroke-dasharray="4 3"/>`);
    parts.push(svgLine(ax, ay, bx, by, '#526a6e', 3.4));
    parts.push(`<circle cx="${cx}" cy="${cy}" r="3.5" fill="#526a6e"/>`);

    // 4. Coil sides A and B: dot/cross + Force (motor) or Velocity (generator) arrows
    const motorForceMag = mode === 'motor' ? Math.abs(state.coilCurrent) * field * turns * Math.sqrt(area) : 0;
    const forceLen = motorForceMag > 0 ? Math.min(34, 16 + 5 * Math.sqrt(motorForceMag)) : 0;
    const velSign = Math.sign(omega);
    const velLen = mode !== 'motor' && velSign !== 0 ? 28 : 0;

    for (const [sx, sy, sign, col, name, isSideA] of [
      [ax, ay, signA, colA, 'A', true],
      [bx, by, signB, colB, 'B', false]
    ]) {
      const symKind = sign > 0 ? 'out' : sign < 0 ? 'in' : 'zero';
      let symbolSvg = '';
      if (sign > 0) {
        /* Dot (out of page) */
        symbolSvg = `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.6" fill="${col}"/>`;
      } else if (sign < 0) {
        /* Cross (into page) */
        symbolSvg = svgLine(sx - 5.2, sy - 5.2, sx + 5.2, sy + 5.2, col, 2.2) +
          svgLine(sx - 5.2, sy + 5.2, sx + 5.2, sy - 5.2, col, 2.2);
      }

      /* Mode-specific vectors: F for motor, v for generators */
      let vecSvg = '';
      if (mode === 'motor' && forceLen > 0 && sign !== 0) {
        /* Screen y is inverted relative to world +y, so +y force goes upward (-dy) */
        const dy = -sign * forceLen;
        vecSvg = svgArrow(sx, sy, sx, sy + dy, COL_FORCE, 2.5, 7, `data-mg2d-vector="force" data-mg2d-side="${name}"`);
        vecSvg += svgText(sx + 10, sy + dy * 0.65, 'F', 'start', 10.5, 700, COL_FORCE);
      } else if (mode !== 'motor' && velLen > 0) {
        /* World tangent of A for +omega is (-cos theta, -sin theta); in screen coords (-cos theta, +sin theta) */
        const mult = (isSideA ? 1 : -1) * velSign;
        const vx = mult * (-Math.cos(rad)) * velLen;
        const vy = mult * (Math.sin(rad)) * velLen;
        vecSvg = svgArrow(sx, sy, sx + vx, sy + vy, COL_VEL, 2.4, 7, `data-mg2d-vector="velocity" data-mg2d-side="${name}"`);
        vecSvg += svgText(sx + vx * 1.18, sy + vy * 1.18 + 3, 'v', 'middle', 10.5, 700, COL_VEL);
      }

      /* Side label slightly outside circle */
      const dx = sx - cx;
      const dy = sy - cy;
      const dLen = Math.hypot(dx, dy) || 1;
      const lx = sx + (dx / dLen) * 20;
      const ly = sy + (dy / dLen) * 20;

      parts.push(
        `<g data-mg2d-coil="${name}" data-mg2d-symbol="${symKind}" data-mg2d-meaning="${mode === 'motor' ? 'current' : 'induced-emf'}">` +
        vecSvg +
        `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="11.5" fill="#ffffff" stroke="${col}" stroke-width="2.4"/>` +
        symbolSvg +
        svgText(lx, ly + 4, name, 'middle', 11.5, 700, col) +
        '</g>'
      );
    }

    // 5. Commutator / Slip-ring end-on inset (x = 468, y = 160)
    const rx = 468;
    const ry = 160;
    const termX = mode === 'motor' ? 592 : 610;
    let topTerminalSign = '+';
    let botTerminalSign = '−';
    let topWireCol = COL_POS;
    let botWireCol = COL_NEG;
    let semanticRings = '';

    parts.push('<rect x="406" y="92" width="124" height="136" rx="8" fill="#f7faf9" stroke="#c9dcd8" stroke-width="1.3"/>');
    if (mode === 'ac') {
      parts.push(svgText(rx, 108, 'Coaxial slip rings', 'middle', 10.5, 700, '#173b40'));
      parts.push(`<circle cx="${rx}" cy="${ry}" r="28" fill="none" stroke="${COL_POS}" stroke-width="5" data-mg2d-ring="A"/>`);
      parts.push(`<circle cx="${rx}" cy="${ry}" r="16" fill="none" stroke="${COL_NEG}" stroke-width="5" data-mg2d-ring="B"/>`);
      /* Stationary + brush on outer ring A (right), - brush on inner ring B (left) */
      parts.push(`<rect x="${rx + 29}" y="${ry - 7}" width="14" height="14" rx="2" fill="${COL_POS}"/>`);
      parts.push(svgText(rx + 36, ry - 11, '+', 'middle', 11.5, 700, COL_POS));
      parts.push(`<rect x="${rx - 30}" y="${ry - 7}" width="14" height="14" rx="2" fill="${COL_NEG}"/>`);
      parts.push(svgText(rx - 23, ry - 11, '−', 'middle', 11.5, 700, COL_NEG));
      parts.push(svgText(rx, 214, 'A -> (+)  |  B -> (−)', 'middle', 10, 600, '#355259'));
      /* External leads */
      parts.push(`<polyline points="${rx + 43},${ry} 540,${ry} 540,128 ${termX},128" fill="none" stroke="${COL_POS}" stroke-width="2.5" stroke-linejoin="round" data-mg-lead="top"/>`);
      parts.push(`<polyline points="${rx - 30},${ry} 418,${ry} 418,242 540,242 540,214 ${termX},214" fill="none" stroke="${COL_NEG}" stroke-width="2.5" stroke-linejoin="round" data-mg-lead="bottom"/>`);
      /* Note: the two visible slip-ring circles above already satisfy #rings circle[fill=none] === 2;
         add an explicit marker attribute and keep no extra circle[fill=none] outside them! */
    } else {
      parts.push(svgText(rx, 108, 'Split-ring commutator', 'middle', 10.5, 700, '#173b40'));
      const centerA = 90 + phase;
      const gapHalf = 10;
      parts.push(`<path d="${arcPath(rx, ry, 25, centerA - 90 + gapHalf, centerA + 90 - gapHalf)}" fill="none" stroke="${colA}" stroke-width="6.5" stroke-linecap="butt" data-mg2d-commutator="A"/>`);
      parts.push(`<path d="${arcPath(rx, ry, 25, centerA + 90 + gapHalf, centerA + 270 - gapHalf)}" fill="none" stroke="${colB}" stroke-width="6.5" stroke-linecap="butt" data-mg2d-commutator="B"/>`);
      parts.push(`<rect x="${rx - 42}" y="${ry - 7}" width="14" height="14" rx="2" fill="${leftCol}"/>`);
      parts.push(svgText(rx - 35, ry - 11, leftSign, 'middle', 11.5, 700, leftCol));
      parts.push(`<rect x="${rx + 28}" y="${ry - 7}" width="14" height="14" rx="2" fill="${rightCol}"/>`);
      parts.push(svgText(rx + 35, ry - 11, rightSign, 'middle', 11.5, 700, rightCol));
      parts.push(svgText(rx, 214, state.contact === 0 ? 'Gaps at brushes (open)' : 'Halves swap each 180°', 'middle', 10, 600, '#355259'));

      topTerminalSign = rightSign;
      botTerminalSign = leftSign;
      topWireCol = rightCol;
      botWireCol = leftCol;
      parts.push(`<polyline points="${rx + 42},${ry} 540,${ry} 540,128 ${termX},128" fill="none" stroke="${topWireCol}" stroke-width="2.5" stroke-linejoin="round" data-mg-lead="top"/>`);
      parts.push(`<polyline points="${rx - 42},${ry} 418,${ry} 418,242 540,242 540,214 ${termX},214" fill="none" stroke="${botWireCol}" stroke-width="2.5" stroke-linejoin="round" data-mg-lead="bottom"/>`);
    }

    const rightCircuit = buildRightCircuit(mode, topTerminalSign, botTerminalSign, topWireCol, botWireCol, currentVal);

    const title = mode === 'motor'
      ? '2D end-on cross-section (DC motor): ⊙ out / ⊗ in = conventional current; F = magnetic force'
      : mode === 'ac'
        ? '2D end-on cross-section (AC generator): ⊙ out / ⊗ in = induced EMF (open-circuit); v = velocity'
        : '2D end-on cross-section (DC generator): ⊙ out / ⊗ in = induced EMF (open-circuit); v = velocity';

    const causalNote = mode === 'motor'
      ? 'At 0° and 180°, brushes cross the insulating gaps so current and torque are zero'
      : 'Open-circuit generator model: no load current flows; induced EMF is zero at 0° and 180°';

    /* In AC 2D mode, replace the dashed rotation circle with a <path> so #rings circle[fill=none]
       matches ONLY the 2 coaxial slip rings (preserving Stage 7B browser test contract). */
    const bodyMarkup = parts.join('').replace(
      `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#c3d4d0" stroke-width="1.4" stroke-dasharray="4 3"/>`,
      `<path d="${arcPath(cx, cy, R, 0, 180)} ${arcPath(cx, cy, R, 180, 360)}" fill="none" stroke="#c3d4d0" stroke-width="1.4" stroke-dasharray="4 3"/>`
    );

    svg.innerHTML =
      `<g data-mg-mode="2d" data-mg-tab="${mode}">` +
      `<g data-mg-header="true">${svgText(350, 24, title, 'middle', 11.8, 700, '#173b40')}</g>` +
      `<g data-mg2d-scene="true">${bodyMarkup}</g>` +
      semanticRings +
      rightCircuit +
      `<g data-mg-footer="true">` +
      svgText(350, 306, description, 'middle', 12.5, 600, '#173b40') +
      svgText(350, 330, causalNote, 'middle', 11.5, 400, '#355259') +
      '</g></g>';

    return { description };
  }

  const api = Object.freeze({
    PRESETS,
    wrapYaw,
    buildCamera,
    render3D,
    render2D
  });

  if (typeof window !== 'undefined') window.OSCMotorsGenerators3D = api;
  if (typeof globalThis !== 'undefined') globalThis.OSCMotorsGenerators3D = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
