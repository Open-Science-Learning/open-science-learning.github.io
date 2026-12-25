/* Event-driven zero-WebGL 3D SVG renderer for transformers.html.
   Consumes window.OSCElectromagnetism.transformer state supplied by transformers.js. */
(() => {
const NS = 'http://www.w3.org/2000/svg';

const PRESETS = Object.freeze({
  iso: Object.freeze({ yaw: -0.44, pitch: 0.34, distance: 10.6, focal: 760, target: [0, 0, 0], cx: 350, cy: 186, label: '3/4 view' }),
  front: Object.freeze({ yaw: 0, pitch: 0, distance: 10.6, focal: 760, target: [0, 0, 0], cx: 350, cy: 186, label: 'Front view' }),
  top: Object.freeze({ yaw: 0, pitch: Math.PI / 2, distance: 10.8, focal: 760, target: [0, 0, 0], cx: 350, cy: 186, label: 'Top view' })
});

/* Core and winding world-space geometry */
const X_OUT = 1.48;
const X_IN = 0.76;
const Y_OUT = 1.04;
const Y_IN = 0.44;
const Z_HALF = 0.44;
const N_LAMINATIONS = 6;
const LAM_GAP = 0.018;
const COIL_PAD = 0.085;
const COIL_Y_TOP = 0.46;
const COIL_Y_BOT = -0.46;

function visualTurns(turns) {
  return Math.max(3, Math.min(12, Math.round(2.5 + (turns / 1000) * 9.5)));
}

function fmt(value, digits) {
  if (!Number.isFinite(value)) return '0';
  return Number(value).toFixed(digits);
}

function el(parent, tag, attrs, textContent) {
  const node = document.createElementNS(NS, tag);
  const styles = [];
  for (const k in attrs) {
    const val = String(attrs[k]);
    node.setAttribute(k, val);
    if (tag === 'text') {
      if (k === 'font-size') styles.push(`font-size:${val}px`);
      else if (k === 'font-weight') styles.push(`font-weight:${val}`);
      else if (k === 'fill') styles.push(`fill:${val}`);
    }
  }
  if (styles.length) node.setAttribute('style', styles.join(';'));
  if (textContent !== undefined) node.textContent = textContent;
  parent.appendChild(node);
  return node;
}

/* Dedicated camera builder: leaves shared lab-3d.js [-1.25, 1.25] pitch clamp untouched,
   and uses a continuous local right-handed orthonormal spherical basis across (1.25, pi/2]
   so transitions between Top view (pitch = pi/2) and lower pitch angles have zero jump. */
function buildCamera(state = {}) {
  const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
  const presetKey = state.preset && PRESETS[state.preset] ? state.preset : 'iso';
  const base = PRESETS[presetKey];
  const rawPitch = state.preset === 'top' && !Number.isFinite(state.pitch)
    ? Math.PI / 2
    : (Number.isFinite(state.pitch) ? state.pitch : base.pitch);
  const pitch = D.clamp(rawPitch, -1.25, Math.PI / 2);
  const yaw = Number.isFinite(state.yaw) ? state.yaw : base.yaw;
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
      cx: base.cx,
      cy: base.cy,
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
    cx: base.cx,
    cy: base.cy,
    target: [0, 0, 0],
    minDepth: 0.5
  });
}

function shadeColor(baseRgb, normal, lightDir) {
  const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
  const ndl = Math.max(0, D.dot(normal, lightDir));
  const f = 0.62 + 0.38 * ndl;
  const r = Math.min(255, Math.round(baseRgb[0] * f));
  const g = Math.min(255, Math.round(baseRgb[1] * f));
  const b = Math.min(255, Math.round(baseRgb[2] * f));
  return `rgb(${r},${g},${b})`;
}

function makeBoxFaces(x0, x1, y0, y1, z0, z1, baseRgb, strokeColor, tagAttr, cam, lightDir) {
  const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
  const v = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]
  ];
  const defs = [
    { idx: [4, 5, 6, 7], n: [0, 0, 1] },
    { idx: [1, 0, 3, 2], n: [0, 0, -1] },
    { idx: [3, 7, 6, 2], n: [0, 1, 0] },
    { idx: [0, 1, 5, 4], n: [0, -1, 0] },
    { idx: [5, 1, 2, 6], n: [1, 0, 0] },
    { idx: [0, 4, 7, 3], n: [-1, 0, 0] }
  ];
  const out = [];
  for (const f of defs) {
    /* Cull strictly back-facing quads relative to camera outward vector w */
    if (D.dot(f.n, cam.w) <= -0.02) continue;
    const pts = f.idx.map(i => D.project(v[i], cam));
    const depth = (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) * 0.25;
    out.push({
      depth,
      kind: 'face',
      pts,
      fill: shadeColor(baseRgb, f.n, lightDir),
      stroke: strokeColor,
      tagAttr
    });
  }
  return out;
}

function buildLaminatedCoreItems(cam, lightDir) {
  const items = [];
  const totalSpan = 2 * Z_HALF;
  const totalGaps = (N_LAMINATIONS - 1) * LAM_GAP;
  const sheetThick = (totalSpan - totalGaps) / N_LAMINATIONS;

  /* Four solid rectangular prisms per lamination form a continuous closed magnetic loop
     with zero air gaps in the xy magnetic circuit: left limb, right limb, top yoke, bottom yoke. */
  const ironRgb = [174, 192, 200];
  const ironStroke = '#4f6670';
  const insulRgb = [68, 86, 94];

  for (let i = 0; i < N_LAMINATIONS; i++) {
    const z0 = -Z_HALF + i * (sheetThick + LAM_GAP);
    const z1 = z0 + sheetThick;
    /* Alternate subtle steel tone between adjacent laminations so sheets are clearly legible */
    const sheetRgb = i % 2 === 0 ? ironRgb : [158, 178, 187];
    const parts = [
      /* Left limb */
      { x0: -X_OUT, x1: -X_IN, y0: -Y_OUT, y1: Y_OUT, part: 'left-limb' },
      /* Right limb */
      { x0: X_IN, x1: X_OUT, y0: -Y_OUT, y1: Y_OUT, part: 'right-limb' },
      /* Top yoke spanning between limbs */
      { x0: -X_IN, x1: X_IN, y0: Y_IN, y1: Y_OUT, part: 'top-yoke' },
      /* Bottom yoke spanning between limbs */
      { x0: -X_IN, x1: X_IN, y0: -Y_OUT, y1: -Y_IN, part: 'bottom-yoke' }
    ];
    for (const p of parts) {
      const faces = makeBoxFaces(p.x0, p.x1, p.y0, p.y1, z0, z1, sheetRgb, ironStroke, `lam-${i}-${p.part}`, cam, lightDir);
      for (const f of faces) {
        f.corePart = p.part;
        f.lamIndex = i;
        items.push(f);
      }
    }
    /* Thin dark insulating varnish layer between sheet i and sheet i+1 (electrical insulation only;
       does not break the xy magnetic loop of any lamination). */
    if (i < N_LAMINATIONS - 1) {
      const iz0 = z1;
      const iz1 = z1 + LAM_GAP;
      const insParts = [
        { x0: -X_OUT + 0.005, x1: -X_IN - 0.005, y0: -Y_OUT + 0.005, y1: Y_OUT - 0.005, part: 'insul-left' },
        { x0: X_IN + 0.005, x1: X_OUT - 0.005, y0: -Y_OUT + 0.005, y1: Y_OUT - 0.005, part: 'insul-right' },
        { x0: -X_IN, x1: X_IN, y0: Y_IN + 0.005, y1: Y_OUT - 0.005, part: 'insul-top' },
        { x0: -X_IN, x1: X_IN, y0: -Y_OUT + 0.005, y1: -Y_IN - 0.005, part: 'insul-bottom' }
      ];
      for (const p of insParts) {
        const faces = makeBoxFaces(p.x0, p.x1, p.y0, p.y1, iz0, iz1, insulRgb, '#31444c', `insul-${i}`, cam, lightDir);
        for (const f of faces) {
          f.isInsulation = true;
          items.push(f);
        }
      }
    }
  }
  return items;
}

function buildCoilItems(side, count, color, cam) {
  const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
  const items = [];
  const xMin = side === 'primary' ? -X_OUT - COIL_PAD : X_IN - COIL_PAD;
  const xMax = side === 'primary' ? -X_IN + COIL_PAD : X_OUT + COIL_PAD;
  const zBack = -Z_HALF - COIL_PAD;
  const zFront = Z_HALF + COIL_PAD;
  const ySpan = COIL_Y_TOP - COIL_Y_BOT;
  const dy = ySpan / count;

  /* Split each turn into two depth-sorted half-loops around the rectangular limb cross-section:
     a back half-turn (z = zBack) and a front half-turn (z = zFront), so the painter's algorithm
     naturally interleaves the laminated iron core between front and back copper windings
     from any camera angle (including Top View and rotated 3/4 views). */
  for (let i = 0; i < count; i++) {
    const y0 = COIL_Y_TOP - i * dy;
    const yMid = y0 - dy * 0.5;
    const y1 = y0 - dy;

    const frontPts3 = [
      [xMin, y0, 0],
      [xMin, y0 - dy * 0.12, zFront],
      [xMax, yMid + dy * 0.12, zFront],
      [xMax, yMid, 0]
    ];
    const backPts3 = [
      [xMax, yMid, 0],
      [xMax, yMid - dy * 0.12, zBack],
      [xMin, y1 + dy * 0.12, zBack],
      [xMin, y1, 0]
    ];

    const frontProj = frontPts3.map(p => D.project(p, cam));
    const backProj = backPts3.map(p => D.project(p, cam));
    /* Use the mid-face zFront / zBack depth so front half-turns consistently sort in front of
       the core limb and back half-turns consistently sort behind it when viewed from +z. */
    const frontDepth = (frontProj[1].depth + frontProj[2].depth) * 0.5;
    const backDepth = (backProj[1].depth + backProj[2].depth) * 0.5;

    items.push({
      depth: frontDepth,
      kind: 'coil',
      side,
      half: 'front',
      turnIndex: i,
      pts: frontProj,
      color,
      opacity: 0.98
    });
    items.push({
      depth: backDepth,
      kind: 'coil',
      side,
      half: 'back',
      turnIndex: i,
      pts: backProj,
      color,
      opacity: 0.72
    });
  }
  return items;
}

function drawArrowHead(parent, x1, y1, x2, y2, color, size, attrs = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  if (L < 2) return;
  const ux = dx / L;
  const uy = dy / L;
  const px = -uy;
  const py = ux;
  const tipX = x2;
  const tipY = y2;
  const b1x = tipX - ux * size + px * (size * 0.52);
  const b1y = tipY - uy * size + py * (size * 0.52);
  const b2x = tipX - ux * size - px * (size * 0.52);
  const b2y = tipY - uy * size - py * (size * 0.52);
  el(parent, 'polygon', Object.assign({
    points: `${tipX.toFixed(1)},${tipY.toFixed(1)} ${b1x.toFixed(1)},${b1y.toFixed(1)} ${b2x.toFixed(1)},${b2y.toFixed(1)}`,
    fill: color
  }, attrs));
}

function renderFluxOverlay(parent, state, showFlux, cam) {
  const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
  const g = el(parent, 'g', {
    'data-tr3d-flux-layer': 'true',
    'data-tr3d-flux-state': state.fluxState
  });
  if (!showFlux || state.fluxState === 'zero') {
    return { fluxArrowCount: 0 };
  }

  /* Closed magnetic flux path along the core centreline on the visible front/top surface */
  const xMid = (X_OUT + X_IN) * 0.5;
  const yMid = (Y_OUT + Y_IN) * 0.5;
  const zPath = cam.pitch > 1.25 ? 0 : (Z_HALF + 0.035);
  const yPathTop = cam.pitch > 1.25 ? (Y_OUT + 0.04) : yMid;
  const corners = [
    [-xMid, -yMid, zPath],
    [-xMid, yMid, zPath],
    [xMid, yMid, zPath],
    [xMid, -yMid, zPath]
  ];
  const projCorners = corners.map(c => D.project(c, cam));

  const isAc = state.fluxState === 'alternating';
  const strokeColor = isAc ? '#1458a6' : '#7a4d12';
  const pathD = `M ${projCorners[0].x.toFixed(1)} ${projCorners[0].y.toFixed(1)} ` +
    `L ${projCorners[1].x.toFixed(1)} ${projCorners[1].y.toFixed(1)} ` +
    `L ${projCorners[2].x.toFixed(1)} ${projCorners[2].y.toFixed(1)} ` +
    `L ${projCorners[3].x.toFixed(1)} ${projCorners[3].y.toFixed(1)} Z`;

  el(g, 'path', {
    d: pathD,
    fill: 'none',
    stroke: strokeColor,
    'stroke-width': isAc ? '2.4' : '2.1',
    'stroke-dasharray': isAc ? '7 4' : '5 5',
    'stroke-linejoin': 'round',
    opacity: '0.92',
    'data-tr3d-flux-loop': state.fluxState
  });

  /* Segment arrows along top yoke, bottom yoke, left limb, right limb */
  const segments = [
    { a: [-0.52, yMid, zPath], b: [0.52, yMid, zPath], seg: 'top' },
    { a: [0.52, -yMid, zPath], b: [-0.52, -yMid, zPath], seg: 'bottom' },
    { a: [-xMid, -0.34, zPath], b: [-xMid, 0.34, zPath], seg: 'left' },
    { a: [xMid, 0.34, zPath], b: [xMid, -0.34, zPath], seg: 'right' }
  ];

  let arrowCount = 0;
  for (const s of segments) {
    const pA = D.project(s.a, cam);
    const pB = D.project(s.b, cam);
    const segLen = Math.hypot(pB.x - pA.x, pB.y - pA.y);
    if (segLen < 14) continue;
    const ag = el(g, 'g', {
      'data-tr3d-flux-arrow': s.seg,
      'data-tr3d-flux-kind': isAc ? 'alternating' : 'steady-dc'
    });
    el(ag, 'line', {
      x1: pA.x.toFixed(1),
      y1: pA.y.toFixed(1),
      x2: pB.x.toFixed(1),
      y2: pB.y.toFixed(1),
      stroke: strokeColor,
      'stroke-width': '2.4',
      'stroke-linecap': 'round'
    });
    /* Forward arrowhead */
    drawArrowHead(ag, pA.x, pA.y, pB.x, pB.y, strokeColor, 7.5);
    /* For AC alternating flux, also draw opposing arrowhead to indicate bidirectional alternating flux */
    if (isAc) {
      drawArrowHead(ag, pB.x, pB.y, pA.x, pA.y, strokeColor, 7.5);
    }
    arrowCount++;
  }

  /* Compact flux badge centred inside the core window when space permits */
  const centerProj = D.project([0, 0, zPath], cam);
  if (cam.pitch <= 1.25) {
    el(g, 'rect', {
      x: (centerProj.x - 46).toFixed(1),
      y: (centerProj.y - 13).toFixed(1),
      width: '92',
      height: '26',
      rx: '6',
      fill: '#ffffff',
      'fill-opacity': '0.92',
      stroke: strokeColor,
      'stroke-width': '1.2'
    });
    el(g, 'text', {
      x: centerProj.x.toFixed(1),
      y: (centerProj.y + 4).toFixed(1),
      'text-anchor': 'middle',
      'font-size': '11',
      'font-weight': '700',
      fill: strokeColor
    }, isAc ? 'AC flux (alt.)' : 'DC steady flux');
  } else {
    /* Top-view backed flux badge above top yoke (Stage 14B) */
    const topBadge = D.project([0, yPathTop, -Z_HALF - 0.36], cam);
    const badgeTxt = isAc ? 'Alternating flux in laminated core' : 'Steady-state DC flux in core';
    const est = D.estimateLabelBox(badgeTxt, { fontSize: 11, fontWeight: 700, padX: 8, padY: 4, rx: 6 });
    const bx = D.clamp(topBadge.x, 12 + est.width / 2, 688 - est.width / 2);
    const by = Math.max(66, topBadge.y);
    el(g, 'rect', {
      x: (bx - est.width / 2).toFixed(1),
      y: (by - est.height / 2).toFixed(1),
      width: est.width.toFixed(1),
      height: est.height.toFixed(1),
      rx: '6',
      fill: '#ffffff',
      'fill-opacity': '0.94',
      stroke: strokeColor,
      'stroke-width': '1.2',
      'data-tr3d-top-flux-pill': 'true'
    });
    el(g, 'text', {
      x: bx.toFixed(1),
      y: (by + 3.8).toFixed(1),
      'text-anchor': 'middle',
      'font-size': '11',
      'font-weight': '700',
      fill: strokeColor,
      'data-tr3d-top-flux-label': 'true'
    }, badgeTxt);
  }

  return { fluxArrowCount: arrowCount };
}

function renderHudCards(parent, state, np, ns, vp, pTurns, sTurns) {
  const isAc = state.mode === 'ac';
  const hud = el(parent, 'g', { class: 'tr3d-svg-hud', 'data-tr3d-hud-group': 'true' });

  /* Top title bar */
  const titleG = el(hud, 'g', { 'data-tr3d-hud': 'title' });
  const topTitle = !isAc
    ? 'Steady-state DC (after the switching transient): secondary output is 0.00 V'
    : state.type === 'step-up'
      ? `Ideal AC step-up transformer (Ns / Np = ${fmt(state.turnsRatio, 2)})`
      : state.type === 'step-down'
        ? `Ideal AC step-down transformer (Ns / Np = ${fmt(state.turnsRatio, 2)})`
        : 'Ideal AC isolation transformer (equal turns, Ns / Np = 1.00)';
  el(titleG, 'text', {
    x: '350',
    y: '24',
    'text-anchor': 'middle',
    'font-size': '13.5',
    'font-weight': '700',
    fill: '#173b40'
  }, topTitle);
  el(titleG, 'text', {
    x: '350',
    y: '41',
    'text-anchor': 'middle',
    'font-size': '11',
    fill: '#355259'
  }, 'Insulated soft-iron laminations form a continuous magnetic path; coils are electrically isolated');

  /* Left HUD card: Primary input */
  const leftG = el(hud, 'g', { 'data-tr3d-hud': 'input' });
  el(leftG, 'rect', {
    x: '12',
    y: '74',
    width: '164',
    height: '168',
    rx: '10',
    fill: '#eef5f4',
    stroke: '#147d78',
    'stroke-width': '1.8'
  });
  el(leftG, 'text', { x: '94', y: '96', 'text-anchor': 'middle', 'font-size': '12', 'font-weight': '700', fill: '#147d78' },
    isAc ? 'Input: Vp,rms (AC)' : 'Input: Vp (DC)');
  el(leftG, 'text', { x: '94', y: '126', 'text-anchor': 'middle', 'font-size': '22', 'font-weight': '700', fill: '#173b40' },
    `${fmt(vp, 1)} V`);
  el(leftG, 'text', { x: '94', y: '148', 'text-anchor': 'middle', 'font-size': '11.5', 'font-weight': '600', fill: '#173b40' },
    `Np = ${np} turns`);
  el(leftG, 'text', { x: '94', y: '166', 'text-anchor': 'middle', 'font-size': '10.5', fill: '#355259' },
    `Schematic coils (${pTurns} shown)`);
  el(leftG, 'line', { x1: '24', y1: '178', x2: '164', y2: '178', stroke: '#c9dcd8', 'stroke-width': '1' });
  if (isAc) {
    el(leftG, 'text', { x: '94', y: '196', 'text-anchor': 'middle', 'font-size': '10.5', 'font-weight': '600', fill: '#173b40' },
      'AC model frequency:');
    el(leftG, 'text', { x: '94', y: '211', 'text-anchor': 'middle', 'font-size': '10.5', fill: '#355259' },
      'fixed at 50 Hz');
    el(leftG, 'text', { x: '94', y: '231', 'text-anchor': 'middle', 'font-size': '10', fill: '#355259' },
      `Turns ratio Ns/Np = ${fmt(state.turnsRatio, 2)}`);
  } else {
    el(leftG, 'text', { x: '94', y: '200', 'text-anchor': 'middle', 'font-size': '10.5', 'font-weight': '600', fill: '#173b40' },
      'Steady-state DC');
    el(leftG, 'text', { x: '94', y: '222', 'text-anchor': 'middle', 'font-size': '10', fill: '#355259' },
      `Turns ratio Ns/Np = ${fmt(state.turnsRatio, 2)}`);
  }

  /* Right HUD card: Secondary open-circuit output */
  const rightG = el(hud, 'g', { 'data-tr3d-hud': 'output' });
  el(rightG, 'rect', {
    x: '522',
    y: '74',
    width: '168',
    height: '168',
    rx: '10',
    fill: '#fdf6ec',
    stroke: '#c97118',
    'stroke-width': '1.8'
  });
  el(rightG, 'text', { x: '606', y: '92', 'text-anchor': 'middle', 'font-size': '11.5', 'font-weight': '700', fill: '#8f4b09' },
    isAc ? 'Output: Vs,rms' : 'Output: Vs');
  el(rightG, 'text', { x: '606', y: '105', 'text-anchor': 'middle', 'font-size': '10', 'font-weight': '600', fill: '#8f4b09' },
    '(open-circuit)');
  el(rightG, 'text', { x: '606', y: '130', 'text-anchor': 'middle', 'font-size': '21', 'font-weight': '700', fill: '#8f4b09' },
    `${isAc ? fmt(state.vsRms, 2) : '0.00'} V`);
  el(rightG, 'text', { x: '606', y: '148', 'text-anchor': 'middle', 'font-size': '11.5', 'font-weight': '600', fill: '#173b40' },
    `Ns = ${ns} turns`);
  el(rightG, 'text', { x: '606', y: '166', 'text-anchor': 'middle', 'font-size': '10.5', fill: '#5d4a35' },
    `Schematic coils (${sTurns} shown)`);
  el(rightG, 'line', { x1: '536', y1: '178', x2: '676', y2: '178', stroke: '#e8d2b5', 'stroke-width': '1' });
  el(rightG, 'text', { x: '606', y: '196', 'text-anchor': 'middle', 'font-size': '10.5', 'font-weight': '600', fill: '#8f4b09' },
    'Secondary: open circuit');
  el(rightG, 'text', { x: '606', y: '211', 'text-anchor': 'middle', 'font-size': '10.5', fill: '#5d4a35' },
    'no load current (Is = 0 A)');
  el(rightG, 'text', { x: '606', y: '231', 'text-anchor': 'middle', 'font-size': '10', fill: '#5d4a35' },
    isAc && vp > 0 ? `Vs,rms / Vp,rms = ${fmt(state.turnsRatio, 2)}` : 'No power delivered to load');

  /* Bottom flux-state banner */
  const bannerG = el(hud, 'g', { 'data-tr3d-hud': 'banner' });
  const bannerBg = state.fluxState === 'alternating' ? '#eef5fd' : state.fluxState === 'constant' ? '#fdf6ec' : '#f4f6f7';
  const bannerStroke = state.fluxState === 'alternating' ? '#9cbbe0' : state.fluxState === 'constant' ? '#d8a373' : '#c9d4d8';
  const bannerText = state.fluxState === 'alternating'
    ? 'Alternating core flux: its changing magnetic flux induces a secondary voltage.'
    : state.fluxState === 'constant'
      ? 'Steady-state DC (after the switching transient): constant core flux induces 0.00 V.'
      : 'Zero input voltage (Vp = 0.0 V): no core flux and 0.00 V secondary output.';
  const subText = !isAc
    ? 'Ideal steady-state model: does not model the switching transient, primary DC current, winding resistance or core saturation.'
    : 'Exact turns ratio in readout (Vs,rms / Vp,rms = Ns / Np); coil turns are drawn schematically for clarity.';

  el(bannerG, 'rect', {
    x: '16',
    y: '314',
    width: '668',
    height: '54',
    rx: '8',
    fill: bannerBg,
    stroke: bannerStroke,
    'stroke-width': '1.2'
  });
  el(bannerG, 'text', {
    x: '350',
    y: '335',
    'text-anchor': 'middle',
    'font-size': '12',
    'font-weight': '700',
    fill: '#173b40'
  }, bannerText);
  el(bannerG, 'text', {
    x: '350',
    y: '355',
    'text-anchor': 'middle',
    'font-size': '10.5',
    fill: '#355259'
  }, subText);
}

function render(svg, state, opts = {}) {
  const D = (typeof window !== 'undefined' && window.OSC3D) || globalThis.OSC3D;
  const np = opts.np;
  const ns = opts.ns;
  const vp = opts.vp;
  const showFlux = opts.showFlux !== false;
  const cam = buildCamera(opts.cam || {});
  const pTurns = visualTurns(np);
  const sTurns = visualTurns(ns);

  svg.setAttribute('viewBox', '0 0 700 380');
  svg.innerHTML = '';

  const root = el(svg, 'g', {
    'data-tr3d-mode': '3d',
    'data-tr3d-preset': opts.cam?.preset || 'iso',
    'data-cam-yaw': cam.yaw.toFixed(6),
    'data-cam-pitch': cam.pitch.toFixed(6),
    'data-tr3d-flux-state': state.fluxState,
    'data-tr3d-primary-turns': String(pTurns),
    'data-tr3d-secondary-turns': String(sTurns),
    'data-tr3d-laminations': String(N_LAMINATIONS)
  });

  /* Subtle background frame */
  el(root, 'rect', { x: '0', y: '0', width: '700', height: '380', fill: '#ffffff' });

  /* Painter-sorted 3D assembly: laminated core + depth-split primary and secondary windings */
  const lightDir = D.normalize([0.35, 0.72, 0.60]);
  const coreItems = buildLaminatedCoreItems(cam, lightDir);
  const primaryItems = buildCoilItems('primary', pTurns, '#147d78', cam);
  const secondaryItems = buildCoilItems('secondary', sTurns, '#c97118', cam);
  const sorted = D.sortPainter(coreItems.concat(primaryItems, secondaryItems));

  const assemblyG = el(root, 'g', { 'data-tr3d-assembly': 'true' });

  /* Connecting leads from outer coil ends to HUD card edges (desktop/tablet) */
  const leadsG = el(assemblyG, 'g', { class: 'tr3d-svg-leads', 'data-tr3d-leads': 'true' });
  const pTop = D.project([-X_OUT - COIL_PAD, COIL_Y_TOP, 0], cam);
  const pBot = D.project([-X_OUT - COIL_PAD, COIL_Y_BOT, 0], cam);
  const sTop = D.project([X_OUT + COIL_PAD, COIL_Y_TOP, 0], cam);
  const sBot = D.project([X_OUT + COIL_PAD, COIL_Y_BOT, 0], cam);
  el(leadsG, 'polyline', {
    points: `${pTop.x.toFixed(1)},${pTop.y.toFixed(1)} 192,${pTop.y.toFixed(1)} 176,126`,
    fill: 'none', stroke: '#147d78', 'stroke-width': '2.2', 'stroke-linejoin': 'round'
  });
  el(leadsG, 'polyline', {
    points: `${pBot.x.toFixed(1)},${pBot.y.toFixed(1)} 192,${pBot.y.toFixed(1)} 176,188`,
    fill: 'none', stroke: '#147d78', 'stroke-width': '2.2', 'stroke-linejoin': 'round'
  });
  el(leadsG, 'polyline', {
    points: `${sTop.x.toFixed(1)},${sTop.y.toFixed(1)} 508,${sTop.y.toFixed(1)} 524,126`,
    fill: 'none', stroke: '#c97118', 'stroke-width': '2.2', 'stroke-linejoin': 'round'
  });
  el(leadsG, 'polyline', {
    points: `${sBot.x.toFixed(1)},${sBot.y.toFixed(1)} 508,${sBot.y.toFixed(1)} 524,188`,
    fill: 'none', stroke: '#c97118', 'stroke-width': '2.2', 'stroke-linejoin': 'round'
  });

  const coreAndCoilsG = el(assemblyG, 'g', { 'data-tr3d-core-coils': 'true' });
  for (const item of sorted) {
    if (item.kind === 'face') {
      const ptsStr = item.pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const attrs = {
        points: ptsStr,
        fill: item.fill,
        stroke: item.stroke,
        'stroke-width': item.isInsulation ? '0.65' : '0.9',
        'stroke-linejoin': 'round',
        'data-tr3d-core': item.isInsulation ? 'insulation' : (item.corePart || 'iron'),
        'data-tr3d-depth': item.depth.toFixed(4)
      };
      if (item.lamIndex !== undefined) attrs['data-tr3d-lam'] = String(item.lamIndex);
      el(coreAndCoilsG, 'polygon', attrs);
    } else if (item.kind === 'coil') {
      const p = item.pts;
      const d = `M ${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)} ` +
        `L ${p[1].x.toFixed(1)} ${p[1].y.toFixed(1)} ` +
        `L ${p[2].x.toFixed(1)} ${p[2].y.toFixed(1)} ` +
        `L ${p[3].x.toFixed(1)} ${p[3].y.toFixed(1)}`;
      el(coreAndCoilsG, 'path', {
        d,
        fill: 'none',
        stroke: item.color,
        'stroke-width': item.half === 'front' ? '3.4' : '2.7',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-opacity': String(item.opacity),
        'data-tr3d-coil': item.side,
        'data-tr3d-coil-half': item.half,
        'data-tr3d-depth': item.depth.toFixed(4)
      });
    }
  }

  /* Magnetic flux overlay */
  const { fluxArrowCount } = renderFluxOverlay(assemblyG, state, showFlux, cam);
  root.setAttribute('data-tr3d-flux-arrows', String(fluxArrowCount));

  /* Compact non-overlapping HUD cards */
  renderHudCards(root, state, np, ns, vp, pTurns, sTurns);

  return { cam, pTurns, sTurns, fluxArrowCount };
}

const api = Object.freeze({
  PRESETS,
  N_LAMINATIONS,
  visualTurns,
  buildCamera,
  render
});

if (typeof window !== 'undefined') window.OSCTransformers3D = api;
if (typeof globalThis !== 'undefined') globalThis.OSCTransformers3D = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
