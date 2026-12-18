window.addEventListener('DOMContentLoaded', () => {
  const { $, fmt, text, label } = window.OSC7UI;
  const model = window.OSCStage7CModels;

  function number(id) {
    return Number($(id).value);
  }

  function visualTurns(turns) {
    return Math.max(3, Math.min(12, Math.round(2.5 + (turns / 1000) * 9.5)));
  }

  function drawCoils(xLeft, xRight, yTop, yBot, count, colour, leadSide) {
    const out = [];
    const span = yBot - yTop;
    const step = span / count;
    const fromRight = leadSide === 'right';
    const xStart = fromRight ? xRight : xLeft;
    const xEnd = fromRight ? xLeft : xRight;
    const c1x = fromRight ? xRight + 9 : xLeft - 9;
    const c2x = fromRight ? xLeft - 9 : xRight + 9;
    for (let i = 0; i < count; i++) {
      const y0 = yTop + i * step;
      const yMid = y0 + step * 0.5;
      out.push(
        `<path d="M ${xStart.toFixed(1)} ${y0.toFixed(1)} C ${c1x.toFixed(1)} ${(y0 + step * 0.15).toFixed(1)}, ${c2x.toFixed(1)} ${(y0 + step * 0.35).toFixed(1)}, ${xEnd.toFixed(1)} ${yMid.toFixed(1)}" fill="none" stroke="${colour}" stroke-width="3.6" stroke-linecap="round"/>`
      );
    }
    // Bottom return half-turn connecting the final winding cleanly to the bottom lead at (xStart, yBot)
    const yLastMid = yBot - step * 0.5;
    out.push(
      `<path d="M ${xEnd.toFixed(1)} ${yLastMid.toFixed(1)} C ${c2x.toFixed(1)} ${(yLastMid + step * 0.35).toFixed(1)}, ${c1x.toFixed(1)} ${(yBot - step * 0.08).toFixed(1)}, ${xStart.toFixed(1)} ${yBot.toFixed(1)}" fill="none" stroke="${colour}" stroke-width="3.2" stroke-linecap="round" stroke-opacity="0.72"/>`
    );
    return out.join('');
  }

  function renderScene(state, np, ns, vp) {
    const isAc = state.mode === 'ac';
    const pTurns = visualTurns(np);
    const sTurns = visualTurns(ns);

    const parts = [
      '<defs>' +
        '<linearGradient id="tr-core" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#d4dee3"/><stop offset="100%" stop-color="#a8bac2"/>' +
        '</linearGradient>' +
      '</defs>',
      label(350, 24, isAc ? 'Ideal AC transformer: primary and secondary coils' : 'Steady DC input: output voltage is 0 V', 'middle'),
      // Laminated soft iron core
      '<path d="M 210 56 H 490 V 256 H 210 Z M 262 108 V 204 H 438 V 108 Z" fill="url(#tr-core)" fill-rule="evenodd" stroke="#4f6670" stroke-width="2.2" stroke-linejoin="round"/>',
      label(350, 158, 'Soft iron core', 'middle'),
      // Primary coil (left limb) and secondary coil (right limb)
      drawCoils(204, 268, 96, 214, pTurns, '#147d78', 'left'),
      drawCoils(432, 496, 96, 214, sTurns, '#c97118', 'right'),
      // Primary leads & input display
      '<polyline points="204,96 150,96 150,118" fill="none" stroke="#147d78" stroke-width="2.6"/>',
      '<polyline points="204,214 150,214 150,194" fill="none" stroke="#147d78" stroke-width="2.6"/>',
      '<rect x="34" y="106" width="124" height="100" rx="10" fill="#eef5f4" stroke="#147d78" stroke-width="2"/>',
      label(96, 128, isAc ? 'Input (AC)' : 'Input (DC)', 'middle'),
      `<text x="96" y="160" text-anchor="middle" font-size="22" font-weight="700" fill="#173b40">${fmt(vp, 1)} V</text>`,
      label(96, 184, `Np = ${np} turns`, 'middle'),
      // Secondary leads & output display
      '<polyline points="496,96 550,96 550,118" fill="none" stroke="#c97118" stroke-width="2.6"/>',
      '<polyline points="496,214 550,214 550,194" fill="none" stroke="#c97118" stroke-width="2.6"/>',
      '<rect x="542" y="106" width="124" height="100" rx="10" fill="#fdf6ec" stroke="#c97118" stroke-width="2"/>',
      label(604, 128, 'Output (Vs)', 'middle'),
      `<text x="604" y="160" text-anchor="middle" font-size="22" font-weight="700" fill="#8f4b09">${isAc ? fmt(state.vsRms, 2) : '0.00'} V</text>`,
      label(604, 184, `Ns = ${ns} turns`, 'middle')
    ];

    const badge = !isAc
      ? 'DC steady state: steady input induces 0 V across the secondary coil'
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

    const status = $('transformer-status');
    if (mode === 'dc') {
      status.textContent = `Steady DC input (${fmt(vp, 1)} V) produces no changing magnetic field in the core, so the induced output voltage is 0.00 V.`;
    } else if (vp === 0) {
      status.textContent = 'Input voltage is 0 V, so the output voltage is 0.00 V.';
    } else {
      const action = state.type === 'step-up' ? 'steps up' : state.type === 'step-down' ? 'steps down' : 'matches';
      status.textContent = `Turns ratio Ns / Np = ${fmt(state.turnsRatio, 2)} ${action} ${fmt(vp, 1)} V input to ${fmt(state.vsRms, 2)} V output.`;
    }
  }

  for (const id of ['vp', 'np', 'ns']) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  }
  $('supply-mode').addEventListener('change', render);
  $('reset-tr').onclick = () => {
    $('supply-mode').value = 'ac';
    $('vp').value = '6';
    $('np').value = '100';
    $('ns').value = '200';
    for (const id of ['vp', 'np', 'ns']) {
      $(id).dispatchEvent(new Event('input', { bubbles: true }));
    }
    render();
  };

  render();
});
