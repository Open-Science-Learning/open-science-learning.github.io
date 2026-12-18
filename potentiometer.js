window.addEventListener('DOMContentLoaded', () => {
  const $ = window.OSCUtils.$;
  const n = window.OSCUtils.number;
  const clamp = window.OSCUtils.clamp;
  const fmt = window.scientificDisplay3;
  const NS = 'http://www.w3.org/2000/svg';
  const s = $('viz');
  const { el, line, text, dot } = window.OSCSvg.create(NS, () => s);
  const result = window.OSCUtils.setResult;
  const m7d = window.OSCStage7DModels;

  let activeTab = 'potentiometer';
  let mbRevealed = false;
  let wbRevealed = false;

  const challenges = {
    potentiometer: 'Challenge: Keep test cell EMF fixed. Find the null point at a supply voltage of 6 V, then predict and measure its position at 12 V. Use the wire voltage gradient and balance length to infer the same test cell EMF.',
    metre: 'Challenge: With known resistor R = 30 Ω, drag the jockey along the 100 cm wire to find zero galvanometer current, calculate X from X / R = x / (100 - x), and click Reveal unknown X to check.',
    wheatstone: 'Challenge: Keep R1 = 10 Ω and R2 = 20 Ω fixed. Adjust variable arm R3 until the galvanometer reads 0 µA, calculate X = R2 × R3 / R1, and click Reveal unknown X to verify.'
  };

  function drawGalvanometer(cx, cy, currentMicroA) {
    const wire = '#245b60';
    el('circle', { cx, cy: cy - 30, r: 64, fill: 'white', stroke: wire, 'stroke-width': 2.5 });
    const rad = 52;
    const angle = i => (i / 1200) * (Math.PI / 3);
    const pt = (i, r) => {
      const a = angle(i);
      return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    };
    const a = pt(-1200, rad);
    const b = pt(1200, rad);
    el('path', {
      d: 'M' + a.join(' ') + ' A' + rad + ' ' + rad + ' 0 0 1 ' + b.join(' '),
      fill: 'none',
      stroke: wire,
      'stroke-width': 1.6
    });
    for (let j = -1200; j <= 1200; j += 200) {
      const major = j % 600 === 0;
      const u = pt(j, rad);
      const w = pt(j, rad - (major ? 8 : 4));
      line(...u, ...w, wire, major ? 1.5 : 1);
      if (major) {
        const z = pt(j, rad + 9);
        el('text', {
          x: z[0],
          y: z[1] + 3,
          'text-anchor': 'middle',
          'font-size': j === 0 ? 11 : 9,
          fill: wire
        }, j === 0 ? '0' : j > 0 ? '+' + j : String(j));
      }
    }
    const needle = pt(clamp(currentMicroA, -1200, 1200), rad - 9);
    line(cx, cy, ...needle, '#b56b25', 2.8);
    dot(cx, cy, 4, '#245b60');
    el('text', { x: cx, y: cy - 72, 'text-anchor': 'middle', 'font-size': 11, fill: wire }, 'G · µA');
    el('text', {
      x: cx,
      y: cy + 20,
      'text-anchor': 'middle',
      'font-size': 12,
      class: 'galvanometer-value',
      fill: wire
    }, fmt(currentMicroA) + ' µA');
  }

  function drawResistorBox(x, y, w, h, labelStr, subStr, strokeCol) {
    el('rect', {
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
      rx: 6,
      fill: '#ffffff',
      stroke: strokeCol,
      'stroke-width': 2.4
    });
    el('text', { x, y: y - 2, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: '#173b40' }, labelStr);
    if (subStr) {
      el('text', { x, y: y + 14, 'text-anchor': 'middle', 'font-size': 11, fill: '#355259' }, subStr);
    }
  }

  function drawPotentiometer() {
    const v = n('v');
    const e = n('e');
    const x = n('x');
    const p = 70 + 5.8 * x;
    const { d, I } = window.OSCModels.potentiometer(v, e, x);
    const wire = '#245b60';

    // Uniform 100 cm wire
    line(70, 115, 650, 115, '#b56b25', 5);
    for (let j = 0; j <= 10; j++) {
      line(70 + j * 58, 108, 70 + j * 58, 123);
      text(63 + j * 58, 140, j * 10);
    }
    text(70, 92, 'Uniform wire · ' + v + ' V across 100 cm');
    text(52, 102, 'A');
    text(655, 102, 'B');

    // Supply positive at B, negative at A
    line(70, 115, 70, 40);
    line(70, 40, 345, 40);
    line(375, 40, 650, 40);
    line(650, 40, 650, 115);
    line(345, 30, 345, 50);
    line(375, 22, 375, 58);
    text(332, 19, '−');
    text(383, 23, '+');
    text(395, 65, 'Supply: ' + v + ' V');

    // Moving jockey lead above galvanometer
    line(p, 115, p, 172, wire);
    line(p, 172, 415, 172, wire);
    line(415, 172, 415, 201, wire);
    dot(p, 115, 7, '#147d78');
    el('path', { d: 'M' + (p - 9) + ' 154L' + p + ' 121L' + (p + 9) + ' 154Z', fill: '#147d78' });
    text(clamp(p - 27, 12, 620), 165, x.toFixed(1) + ' cm');

    drawGalvanometer(415, 295, I);

    // Return to test cell
    line(415, 329, 415, 380);
    line(415, 380, 260, 380);
    line(260, 362, 260, 398);
    line(238, 370, 238, 390);
    line(238, 380, 70, 380);
    line(70, 380, 70, 115);
    text(267, 361, '+');
    text(221, 365, '−');
    text(175, 420, 'Test cell: ' + e + ' V');
    text(495, 255, 'Centre-zero');
    text(495, 275, 'galvanometer');
    text(495, 295, '±1200 µA');

    if ($('showNullCue') && $('showNullCue').checked) {
      const vWire = v * x / 100;
      line(70, 115, p, 115, '#147d78', 7);
      el('rect', { x: 16, y: 184, width: 280, height: 82, rx: 8, fill: '#ffffff', stroke: '#b5c9c5', 'stroke-width': 1.5 });
      el('text', { x: 28, y: 205, 'font-size': 12.5, 'font-weight': 700, fill: '#173b40' }, 'Potential comparison');
      el('text', { x: 28, y: 225, 'font-size': 12, fill: '#147d78', 'data-null-cue': 'potentiometer' }, 'V_wire(x) = ' + fmt(vWire) + ' V vs E = ' + fmt(e) + ' V');
      const hint = e > v
        ? 'No null on wire (E > Supply V)'
        : Math.abs(d) < 0.006
          ? 'Balanced: V_wire = E (I = 0 µA)'
          : d < 0
            ? 'V_wire < E: slide jockey right ->'
            : 'V_wire > E: slide jockey left <-';
      el('text', { x: 28, y: 247, 'font-size': 12, 'font-weight': 600, fill: Math.abs(d) < 0.006 ? '#147d78' : '#9a4b12', 'data-null-hint': hint }, hint);
    }
    const offWire = e > v ? ' (EMF exceeds supply; no null on wire)' : '';
    result('Wire drop: ' + fmt(v * x / 100) + ' V · Galvanometer: ' + fmt(I) + ' µA · ' + (Math.abs(d) < 0.006 ? 'Near null' : 'Adjust contact') + offWire);
    s.dataset.tab = 'potentiometer';
    s.dataset.currentUa = I.toFixed(4);
  }

  function currentMbUnknown() {
    const preset = $('mb-preset').value;
    return preset === 'custom' ? n('mb-custom-x') : Number(preset);
  }

  function drawMetreBridge() {
    const vs = n('mb-v');
    const rKnown = n('mb-r');
    const xCm = n('mb-x');
    const xUnknown = currentMbUnknown();
    const st = m7d.metreBridge(vs, rKnown, xUnknown, xCm);
    const p = 70 + 5.8 * xCm;
    const wire = '#245b60';

    // Top bridge rails with left gap (X) and right gap (R)
    line(70, 96, 175, 96, wire, 3);
    line(275, 96, 445, 96, wire, 3);
    line(545, 96, 650, 96, wire, 3);
    line(70, 96, 70, 200, wire, 2.4);
    line(650, 96, 650, 200, wire, 2.4);

    const xLabel = (mbRevealed || $('mb-preset').value === 'custom') ? ('X = ' + xUnknown + ' Ω') : 'X = ?';
    drawResistorBox(225, 96, 100, 40, xLabel, 'Left gap', '#b56b25');
    drawResistorBox(495, 96, 100, 40, 'R = ' + rKnown + ' Ω', 'Right gap', '#147d78');

    // Supply across A and B at top
    line(70, 96, 70, 36, wire, 2);
    line(70, 36, 345, 36, wire, 2);
    line(375, 36, 650, 36, wire, 2);
    line(650, 36, 650, 96, wire, 2);
    line(345, 26, 345, 46, wire, 2);
    line(375, 18, 375, 54, wire, 2);
    text(332, 18, '−');
    text(383, 21, '+');
    text(398, 56, 'Supply: ' + vs + ' V');

    // Uniform 100 cm slide wire at y = 200
    line(70, 200, 650, 200, '#b56b25', 5);
    for (let j = 0; j <= 10; j++) {
      line(70 + j * 58, 193, 70 + j * 58, 208);
      text(63 + j * 58, 226, j * 10);
    }
    text(52, 190, 'A');
    text(655, 190, 'B');
    text(70, 178, 'Uniform 100 cm slide wire (drag jockey)');

    // Galvanometer between top centre junction (360, 96) and jockey (p, 200)
    dot(360, 96, 5, wire);
    line(360, 96, 360, 276, wire, 2);
    drawGalvanometer(360, 370, st.currentMicroA);

    // Jockey contact and lead to bottom of galvanometer
    dot(p, 200, 7, '#147d78');
    el('path', { d: 'M' + (p - 9) + ' 238L' + p + ' 206L' + (p + 9) + ' 238Z', fill: '#147d78' });
    text(clamp(p - 26, 12, 620), 255, xCm.toFixed(1) + ' cm');
    line(p, 238, p, 424, wire, 2);
    line(p, 424, 360, 424, wire, 2);
    line(360, 424, 360, 404, wire, 2);

    text(445, 330, 'Centre-zero');
    text(445, 350, 'galvanometer');
    text(445, 370, '±1200 µA');

    if ($('showNullCue') && $('showNullCue').checked) {
      line(70, 200, p, 200, '#147d78', 7);
      el('rect', { x: 18, y: 274, width: 256, height: 86, rx: 8, fill: '#ffffff', stroke: '#b5c9c5', 'stroke-width': 1.5 });
      el('text', { x: 30, y: 294, 'font-size': 12.5, 'font-weight': 700, fill: '#173b40' }, 'Wire segments & potential');
      el('text', { x: 30, y: 313, 'font-size': 11.5, fill: '#147d78', 'data-null-cue': 'metre' }, 'l₁ = ' + xCm.toFixed(1) + ' cm · l₂ = ' + (100 - xCm).toFixed(1) + ' cm');
      el('text', { x: 30, y: 331, 'font-size': 11.5, fill: '#355259' }, 'V_wire = ' + fmt(st.vWire) + ' V vs V_top = ' + fmt(st.vTop) + ' V');
      const hint = st.nearNull
        ? 'Balanced: V_wire = V_top'
        : st.diffV < 0
          ? 'V_wire < V_top: slide jockey right ->'
          : 'V_wire > V_top: slide jockey left <-';
      el('text', { x: 30, y: 350, 'font-size': 11.5, 'font-weight': 600, fill: st.nearNull ? '#147d78' : '#9a4b12', 'data-null-hint': hint }, hint);
    }
    const ratioTxt = st.inferredX !== null ? (' · R·x/(100−x) = ' + fmt(st.inferredX) + ' Ω') : ' · Endpoint (move off 0 or 100 cm)';
    const revealTxt = (mbRevealed || $('mb-preset').value === 'custom') ? (' · True X = ' + xUnknown + ' Ω') : '';
    result('Position: ' + xCm.toFixed(1) + ' cm · Galvanometer: ' + fmt(st.currentMicroA) + ' µA · ' + (st.nearNull ? 'Near null' : 'Adjust jockey') + ratioTxt + revealTxt);
    $('mb-reveal-note').textContent = mbRevealed
      ? ('Revealed: X = ' + xUnknown + ' Ω (exact null point at x = ' + st.balanceCm.toFixed(1) + ' cm).')
      : 'Find the null point first, then reveal X to check your calculation.';
    s.dataset.tab = 'metre';
    s.dataset.currentUa = st.currentMicroA.toFixed(4);
  }

  function currentWbUnknown() {
    const preset = $('wb-preset').value;
    return preset === 'custom' ? n('wb-custom-x') : Number(preset);
  }

  function drawWheatstoneBridge() {
    const vs = n('wb-v');
    const r1 = n('wb-r1');
    const r2 = n('wb-r2');
    const r3 = n('wb-r3');
    const xUnknown = currentWbUnknown();
    const st = m7d.wheatstoneBridge(vs, r1, r2, r3, xUnknown);
    const wire = '#245b60';

    // Diamond bridge nodes: Top (360, 62), Left (170, 225), Right (550, 225), Bottom (360, 388)
    line(360, 62, 170, 225, wire, 2.6);
    line(170, 225, 360, 388, wire, 2.6);
    line(360, 62, 550, 225, wire, 2.6);
    line(550, 225, 360, 388, wire, 2.6);

    // Supply loop on the far left connecting Top (+Vs) and Bottom (0 V)
    line(360, 62, 70, 62, wire, 2.2);
    line(70, 62, 70, 210, wire, 2.2);
    line(70, 240, 70, 388, wire, 2.2);
    line(70, 388, 360, 388, wire, 2.2);
    line(52, 210, 88, 210, wire, 2.8);
    line(60, 240, 80, 240, wire, 2.8);
    text(94, 212, '+');
    text(94, 244, '−');
    text(26, 200, 'Vs');
    text(18, 265, vs + ' V');

    // Resistors on the four diamond arms
    drawResistorBox(265, 143, 94, 38, 'R1 = ' + r1 + ' Ω', 'Top-left', '#147d78');
    drawResistorBox(265, 307, 94, 38, 'R2 = ' + r2 + ' Ω', 'Bottom-left', '#147d78');
    drawResistorBox(455, 143, 94, 38, 'R3 = ' + r3 + ' Ω', 'Variable', '#245b60');
    const xLabel = (wbRevealed || $('wb-preset').value === 'custom') ? ('X = ' + xUnknown + ' Ω') : 'X = ?';
    drawResistorBox(455, 307, 94, 38, xLabel, 'Unknown', '#b56b25');

    // Horizontal bridge branch with centre-zero galvanometer
    line(170, 225, 296, 225, wire, 2.4);
    line(424, 225, 550, 225, wire, 2.4);
    dot(170, 225, 5.5, wire);
    dot(550, 225, 5.5, wire);
    dot(360, 62, 5, wire);
    dot(360, 388, 5, wire);
    text(142, 215, 'L');
    text(562, 215, 'R');
    el('text', { x: 360, y: 424, 'text-anchor': 'middle', 'font-size': 12.5, fill: '#355259' }, 'Balance condition: R1 / R2 = R3 / X (galvanometer reads 0 µA)');

    drawGalvanometer(360, 255, st.currentMicroA);

    if ($('showNullCue') && $('showNullCue').checked) {
      el('rect', { x: 96, y: 170, width: 88, height: 24, rx: 5, fill: '#ffffff', stroke: '#147d78', 'stroke-width': 1.4 });
      el('text', { x: 140, y: 186, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#147d78', 'data-null-cue': 'wheatstone-vl' }, 'V_L ' + fmt(st.vLeft) + ' V');
      el('rect', { x: 536, y: 170, width: 88, height: 24, rx: 5, fill: '#ffffff', stroke: '#b56b25', 'stroke-width': 1.4 });
      el('text', { x: 580, y: 186, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#9a4b12', 'data-null-cue': 'wheatstone-vr' }, 'V_R ' + fmt(st.vRight) + ' V');
      const dirHint = st.nearNull
        ? 'Balanced: V_L = V_R (0 µA)'
        : st.diffV > 0
          ? 'V_L > V_R: current flows L -> R'
          : 'V_R > V_L: current flows R -> L';
      el('text', { x: 360, y: 40, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: st.nearNull ? '#147d78' : '#9a4b12', 'data-null-hint': dirHint }, dirHint);
    }
    const calcX = fmt((r2 * r3) / r1);
    const revealTxt = (wbRevealed || $('wb-preset').value === 'custom') ? (' · True X = ' + xUnknown + ' Ω') : '';
    result('V_L = ' + fmt(st.vLeft) + ' V · V_R = ' + fmt(st.vRight) + ' V · Galvanometer: ' + fmt(st.currentMicroA) + ' µA · ' + (st.nearNull ? 'Near null (R2·R3/R1 = ' + calcX + ' Ω)' : 'Adjust R3') + revealTxt);
    $('wb-reveal-note').textContent = wbRevealed
      ? ('Revealed: X = ' + xUnknown + ' Ω (balanced when R3 = ' + fmt((r1 * xUnknown) / r2) + ' Ω).')
      : 'Adjust R3 until the galvanometer reads 0 µA, then reveal X to verify your answer.';
    s.dataset.tab = 'wheatstone';
    s.dataset.currentUa = st.currentMicroA.toFixed(4);
  }

  function updateExplanation() {
    const tpl = $('explain-' + activeTab);
    const body = $('science-body');
    if (tpl && body) body.replaceChildren(tpl.content.cloneNode(true));
  }

  function syncControlsVisibility() {
    $('ctrl-potentiometer').hidden = activeTab !== 'potentiometer';
    $('ctrl-metre').hidden = activeTab !== 'metre';
    $('ctrl-wheatstone').hidden = activeTab !== 'wheatstone';
    $('mb-custom-wrap').hidden = $('mb-preset').value !== 'custom';
    $('wb-custom-wrap').hidden = $('wb-preset').value !== 'custom';
    $('challenge-text').textContent = challenges[activeTab];
  }

  function update() {
    s.replaceChildren();
    window.OSCUtils.updateRangeLabels();
    syncControlsVisibility();
    if (activeTab === 'potentiometer') drawPotentiometer();
    else if (activeTab === 'metre') drawMetreBridge();
    else drawWheatstoneBridge();
  }

  function drag(fn) {
    s.style.touchAction = 'none';
    let active = false;
    function go(e) {
      let p = s.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      p = p.matrixTransform(s.getScreenCTM().inverse());
      fn(p.x, p.y, e);
    }
    s.onpointerdown = e => {
      active = true;
      s.setPointerCapture(e.pointerId);
      go(e);
    };
    s.onpointermove = e => {
      if (active) go(e);
    };
    s.onpointerup = s.onpointercancel = () => {
      active = false;
    };
  }

  function setVal(id, val) {
    const elInput = $(id);
    elInput.value = String(val);
    elInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drag((px, py) => {
    if (activeTab === 'potentiometer' && py > 90 && py < 180) {
      setVal('x', clamp((px - 70) / 5.8, 0, 100).toFixed(1));
    } else if (activeTab === 'metre' && py > 175 && py < 260) {
      setVal('mb-x', clamp((px - 70) / 5.8, 0, 100).toFixed(1));
    }
  });

  document.querySelectorAll('input, select').forEach(elInput => {
    elInput.addEventListener('input', update);
    elInput.addEventListener('change', () => {
      if (elInput.id === 'mb-preset') {
        mbRevealed = false;
        $('mb-reveal').setAttribute('aria-pressed', 'false');
        $('mb-reveal').textContent = 'Reveal unknown X';
      } else if (elInput.id === 'wb-preset') {
        wbRevealed = false;
        $('wb-reveal').setAttribute('aria-pressed', 'false');
        $('wb-reveal').textContent = 'Reveal unknown X';
      }
      update();
    });
  });

  $('mb-reveal').onclick = () => {
    mbRevealed = !mbRevealed;
    $('mb-reveal').setAttribute('aria-pressed', String(mbRevealed));
    $('mb-reveal').textContent = mbRevealed ? 'Hide unknown X' : 'Reveal unknown X';
    update();
  };

  $('wb-reveal').onclick = () => {
    wbRevealed = !wbRevealed;
    $('wb-reveal').setAttribute('aria-pressed', String(wbRevealed));
    $('wb-reveal').textContent = wbRevealed ? 'Hide unknown X' : 'Reveal unknown X';
    update();
  };

  $('reset-tab').onclick = () => {
    if (activeTab === 'potentiometer') {
      setVal('v', 6);
      setVal('e', 2);
      setVal('x', 33.3);
    } else if (activeTab === 'metre') {
      setVal('mb-v', 6);
      setVal('mb-r', 30);
      setVal('mb-x', 50);
      $('mb-preset').value = '20';
      setVal('mb-custom-x', 20);
      mbRevealed = false;
      $('mb-reveal').setAttribute('aria-pressed', 'false');
      $('mb-reveal').textContent = 'Reveal unknown X';
    } else {
      setVal('wb-v', 6);
      setVal('wb-r1', 10);
      setVal('wb-r2', 20);
      setVal('wb-r3', 50);
      $('wb-preset').value = '60';
      setVal('wb-custom-x', 60);
      wbRevealed = false;
      $('wb-reveal').setAttribute('aria-pressed', 'false');
      $('wb-reveal').textContent = 'Reveal unknown X';
    }
    update();
  };

  window.OSC7UI.tabs(nextTab => {
    activeTab = nextTab;
    updateExplanation();
    update();
  });

  updateExplanation();
  update();
});
