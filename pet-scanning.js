(function () {
  const M = window.OSCMedicalNuclear;
  const $ = window.OSCUtils.$;
  const n = window.OSCUtils.number;
  const clamp = window.OSCUtils.clamp;
  const setResult = window.OSCUtils.setResult;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = $('viz');
  const bpCanvas = $('bp-canvas');
  const bpCtx = bpCanvas.getContext('2d');
  const { el, line, text, dot } = window.OSCSvg.create(NS, () => svg);

  // Geometry constants (preserves detector radius 165 and 48 detectors; RING_R aligned with DET_R)
  const CX = 215;
  const CY = 205;
  const RING_R = 165;
  const DET_R = 165;
  const DETECTOR_COUNT = 48;
  const MM_TO_PX = 1.4;
  const BODY_RX_PX = 115;
  const BODY_RY_PX = 99;
  const BODY_RX_MM = (BODY_RX_PX - 10) / MM_TO_PX;
  const BODY_RY_MM = (BODY_RY_PX - 10) / MM_TO_PX;
  const FOV_RADIUS_MM = 110;
  const FOV_RADIUS_PX = FOV_RADIUS_MM * MM_TO_PX;
  const GRID_SIZE = 64;
  const MAX_DISPLAY_LINES = 160;
  const C_MM_PER_PS = 0.299792458; // speed of light in mm/ps
  const FLIGHT_SPEED_PX = 210; // visual speed so students can clearly watch both photons fly

  // Exposed globals expected by existing browser regression tests
  window.playbackRate = 1;
  window.events = [];
  window.totalEvents = 0;

  let run = false;
  let acc = 0;
  let grid = M.createBackprojectionGrid(GRID_SIZE);
  let rng = M.createRng(2026);
  let lastEvent = null;
  let activeFlight = null; // { sx, sy, nearP, farP, nearDet, farDet, dNear, dFar, dtPs, distPx }

  const offscreenCanvas = document.createElement('canvas');
  offscreenCanvas.width = GRID_SIZE;
  offscreenCanvas.height = GRID_SIZE;
  const offscreenCtx = offscreenCanvas.getContext('2d');
  const offscreenImage = offscreenCtx.createImageData(GRID_SIZE, GRID_SIZE);

  function clampToBodyEllipse(xMm, yMm) {
    let x = clamp(xMm, -60, 60);
    let y = clamp(yMm, -60, 60);
    const norm = Math.hypot(x / BODY_RX_MM, y / BODY_RY_MM);
    if (norm > 1) {
      x /= norm;
      y /= norm;
    }
    return { xMm: Math.round(x), yMm: Math.round(y) };
  }

  function getPos() {
    return clampToBodyEllipse(n('x'), n('y'));
  }

  function clearData() {
    window.events = [];
    window.totalEvents = 0;
    lastEvent = null;
    activeFlight = null;
    grid = M.createBackprojectionGrid(GRID_SIZE);
    rng = M.createRng(2026);
  }

  function buildEventRecord() {
    const { xMm, yMm } = getPos();
    const sx = xMm * MM_TO_PX;
    const sy = -yMm * MM_TO_PX;
    const ev = M.sampleEvent({
      mode: 'single',
      hotspot1: [sx, sy],
      detectorCount: DETECTOR_COUNT,
      ringRadius: RING_R,
      detectorRadius: DET_R,
      scatterFraction: 0,
    }, rng);

    const d1Px = Math.hypot(ev.rawP1[0] - sx, ev.rawP1[1] - sy);
    const d2Px = Math.hypot(ev.rawP2[0] - sx, ev.rawP2[1] - sy);
    const firstIs1 = d1Px <= d2Px;
    const dNearPx = firstIs1 ? d1Px : d2Px;
    const dFarPx = firstIs1 ? d2Px : d1Px;
    const nearP = firstIs1 ? ev.p1 : ev.p2;
    const farP = firstIs1 ? ev.p2 : ev.p1;
    const nearRaw = firstIs1 ? ev.rawP1 : ev.rawP2;
    const farRaw = firstIs1 ? ev.rawP2 : ev.rawP1;
    const dtPs = ((dFarPx - dNearPx) / MM_TO_PX) / C_MM_PER_PS;

    window.totalEvents += 1;
    window.events.push([ev.p1[0], ev.p1[1], ev.p2[0], ev.p2[1]]);
    if (window.events.length > MAX_DISPLAY_LINES) {
      window.events.shift();
    }
    M.accumulateLOR(grid, GRID_SIZE, FOV_RADIUS_PX, ev.p1[0], ev.p1[1], ev.p2[0], ev.p2[1], 1);

    lastEvent = {
      sx,
      sy,
      nearP,
      farP,
      nearRaw,
      farRaw,
      dNearPx,
      dFarPx,
      dtPs,
    };
    return lastEvent;
  }

  function startFlight(rec) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    activeFlight = {
      ...rec,
      distPx: reduced ? rec.dFarPx + 10 : 0,
    };
  }

  function event() {
    const rec = buildEventRecord();
    startFlight(rec);
    update();
  }
  window.event = event;

  function collectBatch() {
    let rec = null;
    for (let i = 0; i < 200; i++) {
      rec = buildEventRecord();
    }
    if (rec) startFlight(rec);
    update();
  }

  function colorMap(t) {
    const v = clamp(t, 0, 1);
    if (v <= 0) return [17, 45, 50];
    if (v < 0.35) {
      const u = v / 0.35;
      return [
        Math.round(17 + u * (20 - 17)),
        Math.round(45 + u * (125 - 45)),
        Math.round(50 + u * (120 - 50)),
      ];
    }
    if (v < 0.7) {
      const u = (v - 0.35) / 0.35;
      return [
        Math.round(20 + u * (209 - 20)),
        Math.round(125 + u * (138 - 125)),
        Math.round(120 + u * (39 - 120)),
      ];
    }
    const u = (v - 0.7) / 0.3;
    return [
      Math.round(209 + u * (255 - 209)),
      Math.round(138 + u * (247 - 138)),
      Math.round(39 + u * (214 - 39)),
    ];
  }

  function drawHeatmap() {
    const w = bpCanvas.width;
    const h = bpCanvas.height;
    const stats = M.gridStats(grid);
    const maxVal = stats.maxVal;
    const data = offscreenImage.data;

    for (let i = 0; i < grid.length; i++) {
      const norm = maxVal > 0 ? grid[i] / maxVal : 0;
      const [r, g, b] = colorMap(norm);
      const o = i * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = 255;
    }

    offscreenCtx.putImageData(offscreenImage, 0, 0);
    bpCtx.clearRect(0, 0, w, h);
    bpCtx.imageSmoothingEnabled = false;
    bpCtx.drawImage(offscreenCanvas, 0, 0, w, h);

    // Subtle body cross-section outline for spatial reference
    const pxPerMm = w / (2 * FOV_RADIUS_MM);
    bpCtx.save();
    bpCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    bpCtx.lineWidth = 1.25;
    bpCtx.setLineDash([4, 4]);
    bpCtx.beginPath();
    bpCtx.ellipse(w / 2, h / 2, (115 / MM_TO_PX) * pxPerMm, (99 / MM_TO_PX) * pxPerMm, 0, 0, Math.PI * 2);
    bpCtx.stroke();
    bpCtx.restore();

    $('bpMax').textContent = maxVal > 0 ? Math.round(maxVal) + ' crossings' : '0 crossings';
  }

  function meter(x, y, label, val) {
    el('rect', { x, y, width: 132, height: 50, rx: 6, fill: '#245b60' });
    el('text', { x: x + 9, y: y + 17, fill: '#d4e9e5', 'font-size': 10.5 }, label);
    el('text', { x: x + 9, y: y + 38, fill: 'white', 'font-size': 16.5, 'font-weight': 600 }, val);
  }

  function drawRing() {
    const { xMm, yMm } = getPos();
    const hx = CX + xMm * MM_TO_PX;
    const hy = CY - yMm * MM_TO_PX;

    svg.replaceChildren();
    el('circle', { cx: CX, cy: CY, r: RING_R, fill: '#d4e9e5', stroke: '#245b60', 'stroke-width': 8 });
    el('ellipse', { cx: CX, cy: CY, rx: 115, ry: 99, fill: '#aabfbb' });

    // 48 evenly spaced gamma detectors
    for (let j = 0; j < DETECTOR_COUNT; j++) {
      const a = (j * 2 * Math.PI) / DETECTOR_COUNT;
      dot(CX + DET_R * Math.cos(a), CY + DET_R * Math.sin(a), 4.5, '#245b60');
    }

    // Past lines of response (skip the very last one while its photons are still in flight)
    const inFlight = activeFlight && activeFlight.distPx < activeFlight.dFarPx;
    const pastCount = inFlight ? Math.max(0, window.events.length - 1) : window.events.length;
    for (let i = 0; i < pastCount; i++) {
      const [a, b, c, d] = window.events[i];
      line(CX + a, CY + b, CX + c, CY + d, '#147d78', 0.85);
    }

    // Draggable tracer hotspot with soft glow
    el('circle', { cx: hx, cy: hy, r: 14, fill: 'rgba(209, 138, 39, 0.28)' });
    el('circle', { cx: hx, cy: hy, r: 8, fill: '#d18a27', stroke: '#173d41', 'stroke-width': 1.5, style: 'cursor:grab' });

    // Latest event: either animating two opposite 511 keV gamma photons or showing completed LOR
    if (activeFlight) {
      const f = activeFlight;
      const ox = CX + f.sx;
      const oy = CY + f.sy;
      const ux1 = (f.nearRaw[0] - f.sx) / f.dNearPx;
      const uy1 = (f.nearRaw[1] - f.sy) / f.dNearPx;
      const ux2 = (f.farRaw[0] - f.sx) / f.dFarPx;
      const uy2 = (f.farRaw[1] - f.sy) / f.dFarPx;

      const nearArrived = f.distPx >= f.dNearPx;
      const farArrived = f.distPx >= f.dFarPx;

      // Brief annihilation flash near start
      if (f.distPx < 28) {
        el('circle', {
          cx: ox,
          cy: oy,
          r: 8 + f.distPx * 0.45,
          fill: 'none',
          stroke: '#fff7d6',
          'stroke-width': 2.5,
          opacity: Math.max(0, 1 - f.distPx / 28),
        });
      }

      if (!farArrived) {
        // Photon 1 (towards nearer detector)
        const d1 = Math.min(f.distPx, f.dNearPx);
        const p1x = ox + ux1 * d1;
        const p1y = oy + uy1 * d1;
        line(ox, oy, p1x, p1y, '#d18a27', 2);
        if (!nearArrived) {
          dot(p1x, p1y, 5, '#fff7d6');
          el('circle', { cx: p1x, cy: p1y, r: 5, fill: 'none', stroke: '#b56b25', 'stroke-width': 2 });
        }

        // Photon 2 (towards farther detector)
        const d2 = Math.min(f.distPx, f.dFarPx);
        const p2x = ox + ux2 * d2;
        const p2y = oy + uy2 * d2;
        line(ox, oy, p2x, p2y, '#d18a27', 2);
        dot(p2x, p2y, 5, '#fff7d6');
        el('circle', { cx: p2x, cy: p2y, r: 5, fill: 'none', stroke: '#b56b25', 'stroke-width': 2 });

        if (nearArrived) {
          dot(CX + f.nearP[0], CY + f.nearP[1], 7.5, '#d18a27');
          el('text', {
            x: CX + f.nearP[0] * 1.12,
            y: CY + f.nearP[1] * 1.12 + 4,
            fill: '#173d41',
            'font-size': 11,
            'font-weight': 700,
            'text-anchor': 'middle',
          }, '1st');
        }
      } else {
        // Both photons arrived: highlight line of response and both detectors
        line(CX + f.nearP[0], CY + f.nearP[1], CX + f.farP[0], CY + f.farP[1], '#b56b25', 2.5);
        dot(CX + f.nearP[0], CY + f.nearP[1], 7, '#d18a27');
        dot(CX + f.farP[0], CY + f.farP[1], 7, '#d18a27');
      }
    }

    // Status readouts on right side of ring
    meter(408, 42, 'COINCIDENCES', String(window.totalEvents));
    meter(408, 104, 'PHOTON ENERGY', '511 keV');
    const dtLabel = lastEvent ? Math.round(lastEvent.dtPs) + ' ps' : '0 ps';
    meter(408, 166, 'ARRIVAL GAP Δt', dtLabel);

    text(408, 250, 'Two opposite gamma');
    text(408, 270, 'photons travel at c.');
    text(408, 304, 'Closer detector fires');
    text(408, 324, 'first, giving Δt.');
    text(408, 358, 'Drag orange hotspot');

    text(36, 412, 'Detector ring · body cross-section · line of response');
  }

  function update() {
    window.OSCUtils.updateRangeLabels();
    const { xMm, yMm } = getPos();
    drawRing();
    drawHeatmap();
    const dtNote = lastEvent ? ' · Last Δt: ' + Math.round(lastEvent.dtPs) + ' ps' : '';
    setResult(
      'Total coincidences: ' + window.totalEvents +
      ' · Displayed lines: ' + window.events.length +
      ' · Hotspot: (' + xMm + ', ' + yMm + ') mm' + dtNote
    );
  }

  $('run').onclick = () => {
    run = !run;
    $('run').textContent = run ? 'Pause scan' : 'Resume scan';
  };
  $('event').onclick = event;
  $('collectBatch').onclick = collectBatch;
  $('reset').onclick = () => {
    clearData();
    run = false;
    $('run').textContent = 'Start scan';
    update();
  };

  for (const id of ['x', 'y']) {
    $(id).addEventListener('input', () => {
      const clamped = clampToBodyEllipse(n('x'), n('y'));
      if (Number($('x').value) !== clamped.xMm) $('x').value = String(clamped.xMm);
      if (Number($('y').value) !== clamped.yMm) $('y').value = String(clamped.yMm);
      clearData();
      update();
    });
  }

  // Always allow dragging the tracer hotspot inside the body cross-section
  let dragging = false;
  svg.style.touchAction = 'none';
  function pointerToSvg(e) {
    let pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  svg.onpointerdown = e => {
    const pt = pointerToSvg(e);
    if (Math.hypot((pt.x - CX) / BODY_RX_PX, (pt.y - CY) / BODY_RY_PX) <= 1.08) {
      dragging = true;
      svg.setPointerCapture(e.pointerId);
      const clamped = clampToBodyEllipse((pt.x - CX) / MM_TO_PX, (CY - pt.y) / MM_TO_PX);
      $('x').value = String(clamped.xMm);
      $('y').value = String(clamped.yMm);
      clearData();
      update();
    }
  };
  svg.onpointermove = e => {
    if (!dragging) return;
    const pt = pointerToSvg(e);
    const clamped = clampToBodyEllipse((pt.x - CX) / MM_TO_PX, (CY - pt.y) / MM_TO_PX);
    $('x').value = String(clamped.xMm);
    $('y').value = String(clamped.yMm);
    clearData();
    update();
  };
  svg.onpointerup = svg.onpointercancel = () => { dragging = false; };

  let lastNow = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000)) * window.playbackRate;
    lastNow = now;

    let needRedraw = false;
    if (activeFlight && activeFlight.distPx < activeFlight.dFarPx) {
      activeFlight.distPx += dt * FLIGHT_SPEED_PX;
      needRedraw = true;
    }

    if (run) {
      acc += dt;
      if (acc > 0.65) {
        acc = 0;
        const rec = buildEventRecord();
        startFlight(rec);
        update();
        needRedraw = false;
      }
    }

    if (needRedraw) {
      drawRing();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  clearData();
  update();
})();
