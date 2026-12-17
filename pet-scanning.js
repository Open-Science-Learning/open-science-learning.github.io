(function () {
  const M = window.Stage7EModels;
  const $ = window.OSCUtils.$;
  const n = window.OSCUtils.number;
  const clamp = window.OSCUtils.clamp;
  const setResult = window.OSCUtils.setResult;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = $('viz');
  const bpCanvas = $('bp-canvas');
  const bpCtx = bpCanvas.getContext('2d');
  const { el, line, text, dot } = window.OSCSvg.create(NS, () => svg);

  // Geometry constants compatible with existing detector-radius checks (r = 165)
  const CX = 215;
  const CY = 205;
  const RING_R = 155;
  const DET_R = 165;
  const MM_TO_PX = 1.4; // 60 mm -> 84 px, well inside 155 px ring
  const FOV_RADIUS_MM = 110;
  const FOV_RADIUS_PX = FOV_RADIUS_MM * MM_TO_PX;
  const MAX_DISPLAY_LINES = 160;

  // Exposed globals expected by existing browser regression tests
  window.playbackRate = 1;
  window.events = [];
  window.totalEvents = 0;

  const playbackRates = [0.0625, 0.125, 0.25, 0.5, 1, 2];
  let run = false;
  let acc = 0;
  let trueEvents = 0;
  let randomEvents = 0;
  let lastEventMeta = null;
  let eventKinds = []; // parallel to window.events ('true' | 'random')
  let gridSize = 64;
  let grid = M.createBackprojectionGrid(gridSize);
  let rng = M.createRng(2026);
  let offscreenCanvas = document.createElement('canvas');
  let offscreenCtx = offscreenCanvas.getContext('2d');
  let offscreenImage = null;

  function getParams() {
    const mode = $('hotspotMode').value === 'two' ? 'two' : 'single';
    const x1 = clamp(n('x'), -60, 60);
    const y1 = clamp(n('y'), -60, 60);
    const x2 = clamp(n('x2'), -60, 60);
    const y2 = clamp(n('y2'), -60, 60);
    let detectorCount = Math.round(n('detectors'));
    if (detectorCount % 2 !== 0) detectorCount += 1;
    detectorCount = clamp(detectorCount, 16, 128);
    const scatterFraction = clamp(n('scatter'), 0, 0.4);
    const seed = Math.floor(Number($('seed').value) || 2026);
    const batchCount = clamp(Math.round(Number($('batchCount').value) || 500), 10, 5000);
    return { mode, x1, y1, x2, y2, detectorCount, scatterFraction, seed, batchCount };
  }

  function resetRng() {
    const p = getParams();
    rng = M.createRng(p.seed);
  }

  function clearData() {
    window.events = [];
    window.totalEvents = 0;
    trueEvents = 0;
    randomEvents = 0;
    eventKinds = [];
    lastEventMeta = null;
    gridSize = clamp(parseInt($('gridSize').value, 10) || 64, 64, 128);
    grid = M.createBackprojectionGrid(gridSize);
    resetRng();
  }

  function changePlayback(delta) {
    let idx = playbackRates.indexOf(window.playbackRate);
    if (idx < 0) idx = 4;
    window.playbackRate = playbackRates[Math.max(0, Math.min(playbackRates.length - 1, idx + delta))];
    $('playRate').textContent = 'Playback: ' + window.playbackRate + '×';
    $('playSlower').disabled = window.playbackRate === playbackRates[0];
    $('playFaster').disabled = window.playbackRate === playbackRates[playbackRates.length - 1];
  }

  function syncHotspotVisibility() {
    const isTwo = $('hotspotMode').value === 'two';
    const h2Wrap = $('hotspot2Controls');
    if (h2Wrap) h2Wrap.hidden = !isTwo;
    const h1Title = $('hotspot1Title');
    if (h1Title) h1Title.textContent = isTwo ? 'Hotspot 1 position' : 'Hotspot position';
  }

  function recordSingleEvent() {
    const p = getParams();
    const ev = M.sampleEvent({
      mode: p.mode,
      hotspot1: [p.x1 * MM_TO_PX, -p.y1 * MM_TO_PX],
      hotspot2: [p.x2 * MM_TO_PX, -p.y2 * MM_TO_PX],
      detectorCount: p.detectorCount,
      ringRadius: RING_R,
      detectorRadius: DET_R,
      scatterFraction: p.scatterFraction,
    }, rng);

    window.totalEvents += 1;
    if (ev.kind === 'true') trueEvents += 1;
    else randomEvents += 1;

    window.events.push([ev.p1[0], ev.p1[1], ev.p2[0], ev.p2[1]]);
    eventKinds.push(ev.kind);
    if (window.events.length > MAX_DISPLAY_LINES) {
      window.events.shift();
      eventKinds.shift();
    }
    lastEventMeta = ev;
    M.accumulateLOR(grid, gridSize, FOV_RADIUS_PX, ev.p1[0], ev.p1[1], ev.p2[0], ev.p2[1], 1);
  }

  function event() {
    recordSingleEvent();
    update();
  }
  window.event = event;

  function collectBatch() {
    const p = getParams();
    for (let i = 0; i < p.batchCount; i++) {
      recordSingleEvent();
    }
    update();
  }

  // Perceptually clear dark-teal -> teal -> amber -> warm-white colormap for unfiltered backprojection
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

  function drawHeatmap(p) {
    const w = bpCanvas.width;
    const h = bpCanvas.height;
    if (offscreenCanvas.width !== gridSize || offscreenCanvas.height !== gridSize) {
      offscreenCanvas.width = gridSize;
      offscreenCanvas.height = gridSize;
      offscreenImage = offscreenCtx.createImageData(gridSize, gridSize);
    } else if (!offscreenImage) {
      offscreenImage = offscreenCtx.createImageData(gridSize, gridSize);
    }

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

    // Subtle circular body cross-section outline for spatial context
    const pxPerMm = w / (2 * FOV_RADIUS_MM);
    bpCtx.save();
    bpCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    bpCtx.lineWidth = 1.25;
    bpCtx.setLineDash([4, 4]);
    bpCtx.beginPath();
    bpCtx.ellipse(w / 2, h / 2, (115 / MM_TO_PX) * pxPerMm, (99 / MM_TO_PX) * pxPerMm, 0, 0, Math.PI * 2);
    bpCtx.stroke();
    bpCtx.restore();

    // Optional separate ground-truth overlay (never rendered as reconstructed data)
    if ($('showTruth').checked) {
      const drawMarker = (xMm, yMm, label) => {
        const mx = (xMm + FOV_RADIUS_MM) * pxPerMm;
        const my = (FOV_RADIUS_MM - yMm) * pxPerMm;
        bpCtx.save();
        bpCtx.strokeStyle = '#111c20';
        bpCtx.lineWidth = 3;
        bpCtx.beginPath();
        bpCtx.arc(mx, my, 6, 0, Math.PI * 2);
        bpCtx.stroke();
        bpCtx.strokeStyle = '#ffffff';
        bpCtx.lineWidth = 1.5;
        bpCtx.beginPath();
        bpCtx.moveTo(mx - 10, my);
        bpCtx.lineTo(mx + 10, my);
        bpCtx.moveTo(mx, my - 10);
        bpCtx.lineTo(mx, my + 10);
        bpCtx.stroke();
        bpCtx.font = 'bold 11px system-ui, sans-serif';
        bpCtx.fillStyle = '#ffffff';
        bpCtx.fillText(label, mx + 9, my - 7);
        bpCtx.restore();
      };
      drawMarker(p.x1, p.y1, p.mode === 'two' ? 'H1' : 'True');
      if (p.mode === 'two') drawMarker(p.x2, p.y2, 'H2');
    }

    $('bpMax').textContent = maxVal > 0 ? Math.round(maxVal) + ' LORs' : '0 LORs';
    $('bpGridInfo').textContent = gridSize + '×' + gridSize + ' px · FOV ±' + FOV_RADIUS_MM + ' mm';
  }

  function meter(x, y, label, val) {
    el('rect', { x, y, width: 132, height: 48, rx: 6, fill: '#245b60' });
    el('text', { x: x + 9, y: y + 16, fill: '#d4e9e5', 'font-size': 10.5 }, label);
    el('text', { x: x + 9, y: y + 36, fill: 'white', 'font-size': 16, 'font-weight': 600 }, val);
  }

  function drawRing(p) {
    svg.replaceChildren();
    el('circle', { cx: CX, cy: CY, r: RING_R, fill: '#d4e9e5', stroke: '#245b60', 'stroke-width': 8 });
    el('ellipse', { cx: CX, cy: CY, rx: 115, ry: 99, fill: '#aabfbb' });

    // Evenly spaced detectors around the ring
    const N = p.detectorCount;
    const detRadiusPx = N > 80 ? 2.6 : N > 48 ? 3.5 : 4.5;
    for (let j = 0; j < N; j++) {
      const a = (j * 2 * Math.PI) / N;
      const dx = CX + DET_R * Math.cos(a);
      const dy = CY + DET_R * Math.sin(a);
      dot(dx, dy, detRadiusPx, '#245b60');
    }

    // Accumulated lines of response (recent 160)
    for (let i = 0; i < window.events.length; i++) {
      const [a, b, c, d] = window.events[i];
      if (eventKinds[i] === 'random') {
        el('line', {
          x1: CX + a,
          y1: CY + b,
          x2: CX + c,
          y2: CY + d,
          stroke: '#6c4d8a',
          'stroke-width': 0.9,
          'stroke-dasharray': '4 3',
          opacity: 0.75,
        });
      } else {
        line(CX + a, CY + b, CX + c, CY + d, '#147d78', 0.85);
      }
    }

    // Highlight latest accepted coincidence pair
    const last = window.events.at(-1);
    if (last) {
      const [a, b, c, d] = last;
      const isRand = lastEventMeta && lastEventMeta.kind === 'random';
      const strokeColor = isRand ? '#7a44a6' : '#b56b25';
      el('line', {
        x1: CX + a,
        y1: CY + b,
        x2: CX + c,
        y2: CY + d,
        stroke: strokeColor,
        'stroke-width': 2.5,
        'stroke-dasharray': isRand ? '6 4' : null,
      });
      dot(CX + a, CY + b, 6.5, isRand ? '#7a44a6' : '#d18a27');
      dot(CX + c, CY + d, 6.5, isRand ? '#7a44a6' : '#d18a27');
    }

    // True hotspot overlay ONLY when explicitly toggled on
    if ($('showTruth').checked) {
      const drawTrue = (xMm, yMm, label) => {
        const px = CX + xMm * MM_TO_PX;
        const py = CY - yMm * MM_TO_PX;
        el('circle', { cx: px, cy: py, r: 8, fill: '#d18a27', stroke: '#111c20', 'stroke-width': 1.5 });
        el('text', { x: px + 11, y: py + 4, fill: '#111c20', 'font-size': 11, 'font-weight': 700 }, label);
      };
      drawTrue(p.x1, p.y1, p.mode === 'two' ? 'H1' : 'True');
      if (p.mode === 'two') drawTrue(p.x2, p.y2, 'H2');
    }

    // Right-side status meters inside the ring SVG
    meter(408, 38, 'COINCIDENCES', String(window.totalEvents));
    meter(408, 96, 'TRUE PAIRS', String(trueEvents));
    meter(408, 154, 'RANDOM / SCATTER', String(randomEvents));
    meter(408, 212, 'PHOTON ENERGY', '511 keV');

    text(408, 286, N + ' detectors');
    text(408, 306, 'Δθ ≈ ' + (360 / N).toFixed(1) + '° per bin');
    if (lastEventMeta) {
      text(408, 338, lastEventMeta.kind === 'random' ? 'Last: random pair' : 'Last: true pair');
      text(408, 356, 'Det ' + lastEventMeta.det1 + ' and ' + lastEventMeta.det2);
    } else {
      text(408, 338, 'Collect an event or');
      text(408, 356, 'a batch to begin');
    }

    text(30, 412, 'Detector ring · teal: true LORs · dashed violet: random/scatter LORs');
  }

  function update() {
    window.OSCUtils.updateRangeLabels();
    syncHotspotVisibility();
    const p = getParams();
    drawRing(p);
    drawHeatmap(p);
    const posText = p.mode === 'two'
      ? 'H1 (' + p.x1 + ', ' + p.y1 + ') mm · H2 (' + p.x2 + ', ' + p.y2 + ') mm'
      : 'Hotspot: (' + p.x1 + ', ' + p.y1 + ') mm';
    setResult(
      'Total coincidences: ' + window.totalEvents +
      ' · Displayed lines: ' + window.events.length +
      ' · True: ' + trueEvents +
      ' · Random/scatter: ' + randomEvents +
      ' · ' + posText
    );
  }

  // Event bindings
  $('playSlower').onclick = () => changePlayback(-1);
  $('playFaster').onclick = () => changePlayback(1);
  changePlayback(0);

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
  $('newSeed').onclick = () => {
    const next = Math.floor(Math.random() * 90000) + 1000;
    $('seed').value = String(next);
    clearData();
    update();
  };

  // Controls that invalidate accumulated detections when changed
  for (const id of ['x', 'y', 'x2', 'y2', 'hotspotMode', 'detectors', 'gridSize', 'scatter', 'seed']) {
    const elNode = $(id);
    if (elNode) {
      elNode.addEventListener('input', () => {
        clearData();
        update();
      });
      elNode.addEventListener('change', () => {
        clearData();
        update();
      });
    }
  }

  // Display-only controls
  $('activity').addEventListener('input', update);
  $('batchCount').addEventListener('input', () => window.OSCUtils.updateRangeLabels());
  $('showTruth').addEventListener('change', update);

  // Dragging works when truth overlay is visible
  let dragging = false;
  svg.style.touchAction = 'none';
  function pointerToSvg(e) {
    let pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  svg.onpointerdown = e => {
    if (!$('showTruth').checked) return;
    const pt = pointerToSvg(e);
    if (Math.hypot(pt.x - CX, pt.y - CY) < 125) {
      dragging = true;
      svg.setPointerCapture(e.pointerId);
      $('x').value = String(Math.round(clamp((pt.x - CX) / MM_TO_PX, -60, 60)));
      $('y').value = String(Math.round(clamp((CY - pt.y) / MM_TO_PX, -60, 60)));
      clearData();
      update();
    }
  };
  svg.onpointermove = e => {
    if (!dragging) return;
    const pt = pointerToSvg(e);
    $('x').value = String(Math.round(clamp((pt.x - CX) / MM_TO_PX, -60, 60)));
    $('y').value = String(Math.round(clamp((CY - pt.y) / MM_TO_PX, -60, 60)));
    clearData();
    update();
  };
  svg.onpointerup = svg.onpointercancel = () => { dragging = false; };

  // Animation loop honoring playbackRate
  let lastNow = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000)) * window.playbackRate;
    lastNow = now;
    if (run) {
      acc += dt * n('activity');
      if (acc > 0.8) {
        acc = 0;
        event();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  clearData();
  update();
})();
