window.addEventListener('DOMContentLoaded', () => {
  const { $, fmt, text, label } = window.OSC7UI;
  const model = window.OSCStage7CModels;
  const renderer3d = window.OSCTransformers3D || null;
  const D = window.OSC3D || null;

  let viewMode = renderer3d ? '3d' : '2d';
  let showFlux = true;
  const defaultPreset = renderer3d ? renderer3d.PRESETS.iso : { yaw: -0.44, pitch: 0.34 };
  let camPreset = 'iso';
  let camYaw = defaultPreset.yaw;
  let camPitch = defaultPreset.pitch;
  let drag = null;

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
      label(350, 24, isAc ? 'Ideal AC transformer: primary and secondary coils (open-circuit)' : 'Steady-state DC (after switching transient): output is 0.00 V', 'middle'),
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
      label(96, 128, isAc ? 'Input (AC RMS)' : 'Input (DC)', 'middle'),
      `<text x="96" y="160" text-anchor="middle" font-size="22" font-weight="700" fill="#173b40">${fmt(vp, 1)} V</text>`,
      label(96, 184, `Np = ${np} turns`, 'middle'),
      // Secondary leads & output display
      '<polyline points="496,96 550,96 550,118" fill="none" stroke="#c97118" stroke-width="2.6"/>',
      '<polyline points="496,214 550,214 550,194" fill="none" stroke="#c97118" stroke-width="2.6"/>',
      '<rect x="542" y="106" width="124" height="100" rx="10" fill="#fdf6ec" stroke="#c97118" stroke-width="2"/>',
      label(604, 128, 'Output (open)', 'middle'),
      `<text x="604" y="160" text-anchor="middle" font-size="22" font-weight="700" fill="#8f4b09">${isAc ? fmt(state.vsRms, 2) : '0.00'} V</text>`,
      label(604, 184, `Ns = ${ns} turns`, 'middle')
    ];

    const badge = !isAc
      ? 'Steady-state DC (after switching transient): 0.00 V open-circuit output'
      : state.type === 'step-up'
        ? `Step-up transformer (Ns / Np = ${fmt(state.turnsRatio, 2)}, 50 Hz, open circuit)`
        : state.type === 'step-down'
          ? `Step-down transformer (Ns / Np = ${fmt(state.turnsRatio, 2)}, 50 Hz, open circuit)`
          : 'Isolation transformer (equal turns, Ns / Np = 1.00, 50 Hz, open circuit)';

    parts.push(label(350, 294, badge, 'middle'));

    const svg = $('transformer-scene');
    svg.setAttribute('viewBox', '0 0 700 320');
    svg.dataset.vsRms = fmt(state.vsRms, 4);
    svg.dataset.turnsRatio = fmt(state.turnsRatio, 4);
    svg.innerHTML = `<g data-tr2d-mode="2d">${parts.join('')}</g>`;
  }

  function updateMobileHud(state, np, ns, vp) {
    const hud = $('tr3dMobileHud');
    if (!hud) return;
    const is3d = viewMode === '3d' && !!renderer3d;
    hud.setAttribute('data-active', is3d ? 'true' : 'false');
    if (!is3d) {
      hud.innerHTML = '';
      return;
    }
    const isAc = state.mode === 'ac';
    const pTurns = visualTurns(np);
    const sTurns = visualTurns(ns);
    hud.innerHTML =
      `<div class="tr3d-mobile-card" data-side="primary">` +
        `<span>${isAc ? 'Input: Vp,rms (AC)' : 'Input: Vp (DC)'}</span>` +
        `<strong>${fmt(vp, 1)} V</strong>` +
        (isAc ? `<small>Np = ${np} turns (schematic: ${pTurns} shown) | AC model frequency: fixed at 50 Hz</small>` : `<small>Np = ${np} turns (schematic: ${pTurns} shown) | Steady-state DC</small>`) +
      `</div>` +
      `<div class="tr3d-mobile-card" data-side="secondary">` +
        `<span>${isAc ? 'Output: Vs,rms (open-circuit)' : 'Output: Vs (open-circuit)'}</span>` +
        `<strong>${isAc ? fmt(state.vsRms, 2) : '0.00'} V</strong>` +
        `<small>Ns = ${ns} turns (schematic: ${sTurns} shown) | Secondary: open circuit; no load current (Ns/Np = ${fmt(state.turnsRatio, 2)})</small>` +
      `</div>`;
  }

  function syncToolbarState() {
    const is3d = viewMode === '3d' && !!renderer3d;
    const v3 = $('view3d');
    const v2 = $('view2d');
    const camGroup = $('tr3dCamGroup');
    const overlayBar = $('tr3dOverlayBar');
    const svg = $('transformer-scene');

    if (v3) v3.setAttribute('aria-pressed', String(is3d));
    if (v2) v2.setAttribute('aria-pressed', String(!is3d));
    if (camGroup) camGroup.hidden = !is3d;
    if (overlayBar) overlayBar.hidden = !is3d;

    svg.classList.toggle('tr-3d-active', is3d);
    if (!is3d) svg.classList.remove('tr-3d-orbiting');

    const presets = { camIso: 'iso', camFront: 'front', camTop: 'top' };
    for (const [id, key] of Object.entries(presets)) {
      const btn = $(id);
      if (btn) btn.setAttribute('aria-pressed', String(is3d && camPreset === key));
    }
  }

  function readInputs() {
    return {
      mode: $('supply-mode').value,
      vp: number('vp'),
      np: number('np'),
      ns: number('ns')
    };
  }

  function renderVisual(state, np, ns, vp) {
    const svg = $('transformer-scene');
    svg.dataset.vsRms = fmt(state.vsRms, 4);
    svg.dataset.turnsRatio = fmt(state.turnsRatio, 4);

    if (viewMode === '3d' && renderer3d) {
      renderer3d.render(svg, state, {
        np,
        ns,
        vp,
        showFlux,
        cam: { preset: camPreset, yaw: camYaw, pitch: camPitch }
      });
    } else {
      renderScene(state, np, ns, vp);
    }
    updateMobileHud(state, np, ns, vp);
    syncToolbarState();
  }

  function renderVisualOnly() {
    const { mode, vp, np, ns } = readInputs();
    const state = model.transformer(mode, np, ns, vp, 50, null);
    renderVisual(state, np, ns, vp);
  }

  function render() {
    const { mode, vp, np, ns } = readInputs();
    const state = model.transformer(mode, np, ns, vp, 50, null);

    text('vp-value', fmt(vp, 1));
    if ($('vp-label')) text('vp-label', mode === 'ac' ? 'Input voltage Vp,rms (V)' : 'Input voltage Vp (V)');
    text('np-value', String(np));
    text('ns-value', String(ns));

    renderVisual(state, np, ns, vp);

    const status = $('transformer-status');
    if (mode === 'dc') {
      if (vp === 0) {
        status.textContent = 'DC input voltage is 0.0 V, so there is no core magnetic flux and the open-circuit secondary output is 0.00 V.';
      } else {
        status.textContent = `Steady-state DC input (${fmt(vp, 1)} V, after the switching transient) produces constant core magnetic flux, so the open-circuit secondary output is 0.00 V. Switching transient, primary DC current, winding resistance and core saturation are not modelled.`;
      }
    } else if (vp === 0) {
      status.textContent = 'Input voltage is 0.0 V, so there is no core magnetic flux and the open-circuit secondary output is 0.00 V.';
    } else {
      const action = state.type === 'step-up' ? 'steps up' : state.type === 'step-down' ? 'steps down' : 'matches';
      status.textContent = `Turns ratio Ns / Np = ${fmt(state.turnsRatio, 2)} ${action} ${fmt(vp, 1)} V RMS input (50 Hz) to ${fmt(state.vsRms, 2)} V RMS open-circuit secondary output (no load current).`;
    }
  }

  function setPreset(key) {
    if (!renderer3d || !renderer3d.PRESETS[key]) return;
    const p = renderer3d.PRESETS[key];
    camPreset = key;
    camYaw = p.yaw;
    camPitch = p.pitch;
    renderVisualOnly();
  }

  /* Controls owned strictly by transformers.js */
  for (const id of ['vp', 'np', 'ns']) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  }
  $('supply-mode').addEventListener('change', render);

  if ($('view3d')) {
    $('view3d').addEventListener('click', () => {
      viewMode = '3d';
      renderVisualOnly();
    });
  }
  if ($('view2d')) {
    $('view2d').addEventListener('click', () => {
      viewMode = '2d';
      drag = null;
      renderVisualOnly();
    });
  }
  if ($('camIso')) $('camIso').addEventListener('click', () => setPreset('iso'));
  if ($('camFront')) $('camFront').addEventListener('click', () => setPreset('front'));
  if ($('camTop')) $('camTop').addEventListener('click', () => setPreset('top'));
  if ($('camReset')) $('camReset').addEventListener('click', () => setPreset('iso'));
  if ($('showFlux3d')) {
    $('showFlux3d').addEventListener('change', (e) => {
      showFlux = Boolean(e.target.checked);
      renderVisualOnly();
    });
  }

  /* Scoped pointer camera orbit on #transformer-scene in 3D mode */
  const svg = $('transformer-scene');
  function endDrag(e) {
    if (!drag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
    const pid = drag.pointerId;
    drag = null;
    svg.classList.remove('tr-3d-orbiting');
    if (pid !== undefined && typeof svg.releasePointerCapture === 'function') {
      try { svg.releasePointerCapture(pid); } catch (_) { /* ignore */ }
    }
  }

  svg.addEventListener('pointerdown', (e) => {
    if (viewMode !== '3d' || !renderer3d) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseYaw: camYaw,
      basePitch: camPitch
    };
    svg.classList.add('tr-3d-orbiting');
    if (typeof svg.setPointerCapture === 'function') {
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    }
  });

  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    camYaw = drag.baseYaw + dx * 0.0085;
    const clampFn = D ? D.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    camPitch = clampFn(drag.basePitch + dy * 0.008, -1.25, Math.PI / 2);
    camPreset = 'custom';
    renderVisualOnly();
  });

  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('lostpointercapture', endDrag);

  /* Keyboard orbit on #transformer-scene (Tab is never intercepted) */
  svg.addEventListener('keydown', (e) => {
    if (viewMode !== '3d' || !renderer3d) return;
    const clampFn = D ? D.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      camYaw -= 0.12;
      camPreset = 'custom';
      renderVisualOnly();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      camYaw += 0.12;
      camPreset = 'custom';
      renderVisualOnly();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      camPitch = clampFn(camPitch + 0.10, -1.25, Math.PI / 2);
      camPreset = 'custom';
      renderVisualOnly();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      camPitch = clampFn(camPitch - 0.10, -1.25, Math.PI / 2);
      camPreset = 'custom';
      renderVisualOnly();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPreset('iso');
    }
  });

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
