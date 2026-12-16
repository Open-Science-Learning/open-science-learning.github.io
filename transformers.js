window.addEventListener('DOMContentLoaded', () => {
  const { $, fmt, text, line, label, arrow } = window.OSC7UI;
  const model = window.OSCStage7CModels;

  function bindPair(id, onChange) {
    const range = $(id);
    const exact = $(id + '-exact');
    range.addEventListener('input', () => {
      if (exact && document.activeElement !== exact) exact.value = range.value;
      onChange();
    });
    if (exact) {
      const sync = () => {
        const v = Number(exact.value);
        if (!Number.isFinite(v)) return;
        const clamped = Math.max(Number(range.min), Math.min(Number(range.max), v));
        range.value = String(clamped);
        onChange();
      };
      exact.addEventListener('input', sync);
      exact.addEventListener('change', () => {
        sync();
        exact.value = range.value;
      });
    }
  }

  function path(points, stroke, width = 2.2) {
    return '<path d="M' + points.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + `" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
  }

  function plotAxes(x0, yTop, x1, yBot, yTopLbl, titleLbl, xTicks) {
    const midY = (yTop + yBot) / 2;
    const w = x1 - x0;
    const ticks = xTicks.map((t, i) => {
      const tx = x0 + (w * i) / (xTicks.length - 1);
      return label(tx, yBot + 18, t, 'middle');
    }).join('');
    return (
      `<rect x="${x0}" y="${yTop}" width="${w}" height="${yBot - yTop}" fill="#fbfdfd" stroke="#d5e1df"/>` +
      line(x0, yTop, x0, yBot, '#5c7a7e', 1.4) +
      line(x0, yBot, x1, yBot, '#5c7a7e', 1.4) +
      `<text x="${x0 - 6}" y="${yTop + 8}" text-anchor="end" font-size="11" fill="#456269">${yTopLbl}</text>` +
      `<text x="${x0 - 6}" y="${midY + 4}" text-anchor="end" font-size="11" fill="#456269">0</text>` +
      `<text x="${x0 - 6}" y="${yBot}" text-anchor="end" font-size="11" fill="#456269">-${yTopLbl.replace('+', '')}</text>` +
      `<text x="${(x0 + x1) / 2}" y="${yTop - 8}" text-anchor="middle" font-size="12" font-weight="700" fill="#173b40">${titleLbl}</text>` +
      ticks
    );
  }
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let phase = 0;
  let frame = 0;
  let lastTime = 0;

  function number(id) {
    return Number($(id).value);
  }

  function visualTurns(turns) {
    return Math.max(3, Math.min(12, Math.round(2.5 + (turns / 1000) * 9.5)));
  }

  function drawCoils(xLeft, xRight, yTop, yBot, count, colour) {
    const out = [];
    const span = yBot - yTop;
    const step = span / count;
    for (let i = 0; i < count; i++) {
      const y0 = yTop + i * step;
      const yMid = y0 + step * 0.5;
      out.push(
        `<path d="M ${xLeft.toFixed(1)} ${y0.toFixed(1)} C ${(xLeft - 9).toFixed(1)} ${(y0 + step * 0.15).toFixed(1)}, ${(xRight + 9).toFixed(1)} ${(y0 + step * 0.35).toFixed(1)}, ${xRight.toFixed(1)} ${yMid.toFixed(1)}" fill="none" stroke="${colour}" stroke-width="3.6" stroke-linecap="round"/>`
      );
    }
    return out.join('');
  }

  function renderScene(state, np, ns, vp) {
    const mode = state.mode;
    const isAc = mode === 'ac';
    const fluxSin = isAc ? Math.sin(phase) : (vp > 0 ? 1 : 0);
    const fluxMag = Math.abs(fluxSin);
    const fluxDir = isAc ? (fluxSin >= 0 ? 1 : -1) : 1;

    const pTurns = visualTurns(np);
    const sTurns = visualTurns(ns);

    const parts = [
      '<defs>' +
        '<linearGradient id="tr-core" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#d4dee3"/><stop offset="100%" stop-color="#a8bac2"/>' +
        '</linearGradient>' +
      '</defs>',
      label(350, 22, isAc ? 'Ideal AC transformer: laminated iron core and windings' : 'Steady DC input: constant core flux induces 0 V', 'middle')
    ];

    // Laminated soft iron core frame
    parts.push(
      '<path d="M 210 56 H 490 V 256 H 210 Z M 262 108 V 204 H 438 V 108 Z" fill="url(#tr-core)" fill-rule="evenodd" stroke="#4f6670" stroke-width="2.2" stroke-linejoin="round"/>',
      '<rect x="216" y="62" width="268" height="188" fill="none" stroke="#859aa3" stroke-width="0.9" stroke-dasharray="4 4"/>',
      label(350, 158, 'Soft iron core', 'middle')
    );

    // Magnetic flux loop inside the core
    if (vp > 0) {
      const fluxCol = isAc ? '#147d78' : '#7a8f96';
      const op = isAc ? (0.25 + 0.7 * fluxMag) : 0.45;
      parts.push(
        `<rect x="236" y="82" width="228" height="148" rx="6" fill="none" stroke="${fluxCol}" stroke-width="${isAc ? (1.8 + 1.8 * fluxMag).toFixed(1) : '2'}" stroke-dasharray="7 5" stroke-opacity="${op.toFixed(2)}"/>`
      );
      if (isAc && fluxMag > 0.12) {
        const topX1 = fluxDir > 0 ? 324 : 376;
        const topX2 = fluxDir > 0 ? 376 : 324;
        const botX1 = fluxDir > 0 ? 376 : 324;
        const botX2 = fluxDir > 0 ? 324 : 376;
        parts.push(
          arrow(topX1, 82, topX2, 82, fluxCol),
          arrow(botX1, 230, botX2, 230, fluxCol),
          label(350, 74, 'Changing magnetic flux', 'middle')
        );
      } else if (!isAc) {
        parts.push(
          arrow(324, 82, 376, 82, fluxCol),
          label(350, 74, 'Steady (unchanging) flux', 'middle')
        );
      }
    }

    // Primary coil (left limb) and secondary coil (right limb)
    parts.push(
      drawCoils(204, 268, 96, 218, pTurns, '#147d78'),
      drawCoils(432, 496, 96, 218, sTurns, '#c97118')
    );

    // External primary leads & input box
    parts.push(
      '<polyline points="204,96 150,96 150,118" fill="none" stroke="#147d78" stroke-width="2.6"/>',
      '<polyline points="204,214 150,214 150,194" fill="none" stroke="#147d78" stroke-width="2.6"/>',
      '<rect x="34" y="106" width="124" height="100" rx="10" fill="#eef5f4" stroke="#147d78" stroke-width="2"/>',
      label(96, 128, isAc ? 'Input (AC)' : 'Input (DC)', 'middle'),
      `<text x="96" y="160" text-anchor="middle" font-size="22" font-weight="700" fill="#173b40">${fmt(vp, 1)} V</text>`,
      label(96, 184, `Np = ${np} turns`, 'middle')
    );

    // External secondary leads & output box
    const vsText = isAc ? `${fmt(state.vsRms, 2)} V` : '0.00 V';
    parts.push(
      '<polyline points="496,96 550,96 550,118" fill="none" stroke="#c97118" stroke-width="2.6"/>',
      '<polyline points="496,214 550,214 550,194" fill="none" stroke="#c97118" stroke-width="2.6"/>',
      '<rect x="542" y="106" width="124" height="100" rx="10" fill="#fdf6ec" stroke="#c97118" stroke-width="2"/>',
      label(604, 128, 'Output (Vs)', 'middle'),
      `<text x="604" y="160" text-anchor="middle" font-size="22" font-weight="700" fill="#8f4b09">${vsText}</text>`,
      label(604, 184, `Ns = ${ns} turns`, 'middle')
    );

    // Bottom summary strip
    const badge = !isAc
      ? 'DC steady state: no changing flux, so output voltage is 0 V'
      : state.type === 'step-up'
        ? `Step-up transformer (turns ratio Ns / Np = ${fmt(state.turnsRatio, 2)})`
        : state.type === 'step-down'
          ? `Step-down transformer (turns ratio Ns / Np = ${fmt(state.turnsRatio, 2)})`
          : 'Isolation transformer (equal turns, Ns / Np = 1.00)';

    parts.push(label(350, 294, badge, 'middle'));

    const svg = $('transformer-scene');
    svg.dataset.vsRms = fmt(state.vsRms, 4);
    svg.dataset.turnsRatio = fmt(state.turnsRatio, 4);
    svg.innerHTML = parts.join('');
  }

  function renderWave(state) {
    const x0 = 56, x1 = 398, yTop = 26, yBot = 178, yMid = (yTop + yBot) / 2;
    const maxV = Math.max(6, state.vpPeak, state.vsPeak) * 1.12;
    const ptsP = [];
    const ptsS = [];
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      const x = x0 + (x1 - x0) * (i / steps);
      const phi = (i / steps) * Math.PI * 2;
      const w = model.transformerWave(phi, state);
      const yp = yMid - (w.vp / maxV) * ((yBot - yTop) / 2);
      const ys = yMid - (w.vs / maxV) * ((yBot - yTop) / 2);
      ptsP.push([x, yp]);
      ptsS.push([x, ys]);
    }
    const cursorX = x0 + (x1 - x0) * (((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
    const curW = model.transformerWave(phase, state);
    const curYp = yMid - (curW.vp / maxV) * ((yBot - yTop) / 2);
    const curYs = yMid - (curW.vs / maxV) * ((yBot - yTop) / 2);

    $('transformer-wave').innerHTML =
      plotAxes(x0, yTop, x1, yBot, `+${fmt(maxV, 0)} V`, 'Voltage (V)', ['0', 'T/2', 'T']) +
      line(x0, yMid, x1, yMid, '#aac2be', 1.2) +
      path(ptsP, '#147d78', 2.4) +
      path(ptsS, '#c97118', 2.6) +
      line(cursorX, yTop, cursorX, yBot, '#93a8a5', 1.2, 'stroke-dasharray="4 3"') +
      `<circle cx="${cursorX.toFixed(1)}" cy="${curYp.toFixed(1)}" r="4.2" fill="#147d78"/>` +
      `<circle cx="${cursorX.toFixed(1)}" cy="${curYs.toFixed(1)}" r="4.2" fill="#c97118"/>` +
      `<text x="${x0 + 18}" y="${yTop + 15}" font-size="11.5" font-weight="700" fill="#147d78">Input Vp</text>` +
      `<text x="${x0 + 92}" y="${yTop + 15}" font-size="11.5" font-weight="700" fill="#c97118">Output Vs</text>`;
  }

  function render() {
    const mode = $('supply-mode').value;
    const vp = number('vp');
    const np = number('np');
    const ns = number('ns');
    const state = model.transformer(mode, np, ns, vp, 50, null);

    text('vp-value', fmt(vp, 1));
    text('np-value', String(np));
    text('ns-value', String(ns));

    renderScene(state, np, ns, vp);
    renderWave(state);

    const status = $('transformer-status');
    if (mode === 'dc') {
      status.textContent = `Steady DC input (${fmt(vp, 1)} V) produces constant magnetic flux in the core, so the induced output voltage is 0.00 V.`;
    } else if (vp === 0) {
      status.textContent = 'Input voltage is 0 V, so there is no magnetic flux in the core and output voltage is 0.00 V.';
    } else {
      const action = state.type === 'step-up' ? 'steps up' : state.type === 'step-down' ? 'steps down' : 'matches';
      status.textContent = `Turns ratio Ns / Np = ${fmt(state.turnsRatio, 2)} ${action} ${fmt(vp, 1)} V input to ${fmt(state.vsRms, 2)} V output.`;
    }
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    text('play', 'Play');
    $('play').setAttribute('aria-pressed', 'false');
  }

  function animate(now) {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    const speed = Number($('playback').value) || 0.5;
    phase = (phase + dt * speed * Math.PI * 2) % (Math.PI * 2);
    render();
    frame = requestAnimationFrame(animate);
  }

  function play() {
    if (frame) return;
    text('play', 'Pause');
    $('play').setAttribute('aria-pressed', 'true');
    lastTime = 0;
    frame = requestAnimationFrame(animate);
  }

  bindPair('vp', render);
  bindPair('np', render);
  bindPair('ns', render);
  $('supply-mode').addEventListener('change', render);
  $('play').onclick = () => (frame ? pause() : play());
  $('reset-tr').onclick = () => {
    $('supply-mode').value = 'ac';
    for (const [id, val] of [['vp', '6'], ['np', '100'], ['ns', '200']]) {
      $(id).value = val;
      $(id).dispatchEvent(new Event('input', { bubbles: true }));
    }
    phase = 0;
    render();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  render();
  if (!reducedMotion) play();
});
