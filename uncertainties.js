(() => {
  'use strict';
  const { $, model, number, fmt, text, results, line, label, marker } = OSC7UI;

  const G_REF = 9.81;
  const DEFAULT_LENGTH = 1.00;
  const RELEASE_ANGLE_DEG = 8;
  const GRAPH_X_MAX = 2.2;
  const DEFAULT_GRAPH_Y_MAX = 10;
  const ZOOM_LEVELS = [1, 2, 4, 8];

  const INSTRUMENTS = {
    analogue: {
      name: 'Analogue stopwatch',
      display: 'analogue',
      leastCount: 0.02,
      decimals: 2,
      note: 'Fine 0.02 s dial resolution. Reduces rounding ties so genuine trial-to-trial spread from human reaction time remains visible.'
    },
    'digital-fine': {
      name: 'Digital stopwatch (fine)',
      display: 'digital',
      leastCount: 0.001,
      decimals: 3,
      note: '0.001 s display resolution. Finer increments do not make manual timing 10× more accurate when human reaction time (~0.1–0.2 s) dominates.'
    },
    'digital-coarse': {
      name: 'Digital stopwatch (coarse)',
      display: 'digital',
      leastCount: 0.05,
      decimals: 2,
      note: 'Coarser 0.05 s rounding step. Display resolution contributes noticeably to rounding alongside human reaction time.'
    }
  };

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    tab: 'basics', // 'basics' | 'advanced'
    oscillations: 1,
    swStatus: 'idle', // 'idle' | 'running' | 'stopped'
    swStartPerf: 0,
    swElapsed: 0,
    swRaf: 0,
    lastDisplayedText: '',
    swingPhase: 0,
    swingLastPerf: 0,
    swingRaf: 0,
    cycleFlashUntil: 0,
    trials: [], // { id, oscillations, length, totalTime, period, simulated }
    nextTrialId: 1,
    graphPoints: [], // { id, length, period, periodBound, simulated }
    nextGraphId: 1,
    graphYMax: DEFAULT_GRAPH_Y_MAX,
    graphZoomIndex: 0,
    graphCenterX: null,
    graphCenterY: null,
    graphDrag: null
  };

  function activeLength() {
    return state.tab === 'basics' ? DEFAULT_LENGTH : number('pendulum-length');
  }

  function activeInstrument() {
    return INSTRUMENTS[$('stopwatch-model').value] || INSTRUMENTS['digital-fine'];
  }

  function currentReading(elapsedSeconds) {
    const inst = activeInstrument();
    return model.pendulumStopwatchReading(Math.max(0, elapsedSeconds), inst.leastCount, 0);
  }

  function syncOutputs() {
    text('pendulum-length-value', fmt(number('pendulum-length'), 2) + ' m');
    text('length-bound-value', fmt(number('length-bound'), 3) + ' m');
  }

  function setTab(tab) {
    state.tab = tab === 'advanced' ? 'advanced' : 'basics';
    const isAdv = state.tab === 'advanced';
    $('tab-basics').setAttribute('aria-selected', String(!isAdv));
    $('tab-advanced').setAttribute('aria-selected', String(isAdv));
    $('panel-measure').setAttribute('aria-labelledby', isAdv ? 'tab-advanced' : 'tab-basics');
    $('basics-length-note').hidden = isAdv;
    $('advanced-length-controls').hidden = !isAdv;
    $('advanced-propagation').hidden = !isAdv;
    $('advanced-graph').hidden = !isAdv;
    const sciBody = $('science-explanation-body');
    const sciTpl = $(isAdv ? 'science-advanced-tpl' : 'science-basics-tpl');
    if (sciBody && sciTpl) {
      sciBody.replaceChildren(sciTpl.content.cloneNode(true));
    }
    drawPendulum(performance.now());
    renderTrialsAndAnalysis();
    if (isAdv) renderGraph();
  }

  function drawPendulum(now) {
    const L = activeLength();
    const pivotX = 210, pivotY = 30;
    const minPx = 70, maxPx = 172;
    const pxLen = minPx + ((L - 0.2) / 1.8) * (maxPx - minPx);
    const thetaMax = RELEASE_ANGLE_DEG * Math.PI / 180;
    const theta = thetaMax * Math.cos(state.swingPhase);
    const bobX = pivotX + pxLen * Math.sin(theta);
    const bobY = pivotY + pxLen * Math.cos(theta);
    const eqY = pivotY + pxLen;

    const leftX = pivotX - pxLen * Math.sin(thetaMax);
    const leftY = pivotY + pxLen * Math.cos(thetaMax);
    const rightX = pivotX + pxLen * Math.sin(thetaMax);
    const rightY = pivotY + pxLen * Math.cos(thetaMax);

    const dimX = 104;
    const cycleY = Math.min(246, eqY + 28);
    const cycleSpan = Math.max(46, pxLen * Math.sin(thetaMax) + 18);
    const flashActive = now && now < state.cycleFlashUntil;
    const gateColor = flashActive ? '#147d78' : '#a35617';

    let svg = '';
    svg += `<rect x="135" y="14" width="150" height="12" rx="3" fill="#245b60"/>`;
    svg += `<circle cx="${pivotX}" cy="${pivotY}" r="7.5" fill="none" stroke="#165c59" stroke-width="1.5"/>`;
    svg += `<circle cx="${pivotX}" cy="${pivotY}" r="4" fill="#a35617"/>`;
    svg += label(292, 24, '1. Fixed pivot');

    svg += line(pivotX, pivotY, pivotX, eqY + 18, '#7f9e9a', 1.5, 'stroke-dasharray="4 4"');
    if (flashActive) {
      svg += `<circle cx="${pivotX}" cy="${eqY + 16}" r="11" fill="none" stroke="#147d78" stroke-width="2" opacity="0.55"/>`;
    }
    svg += `<polygon points="${pivotX - 6},${eqY + 20} ${pivotX + 6},${eqY + 20} ${pivotX},${eqY + 12}" fill="${gateColor}"/>`;

    svg += `<circle cx="${leftX.toFixed(1)}" cy="${leftY.toFixed(1)}" r="3" fill="#b5d0cb"/>`;
    svg += `<circle cx="${rightX.toFixed(1)}" cy="${rightY.toFixed(1)}" r="3" fill="#b5d0cb"/>`;

    svg += line(pivotX, pivotY, bobX.toFixed(1), bobY.toFixed(1), '#173b40', 2.2);
    svg += `<circle cx="${bobX.toFixed(1)}" cy="${bobY.toFixed(1)}" r="13" fill="#b5d8d2" stroke="#165c59" stroke-width="2"/>`;
    svg += line((bobX - 6).toFixed(1), bobY.toFixed(1), (bobX + 6).toFixed(1), bobY.toFixed(1), '#a35617', 1.4);
    svg += line(bobX.toFixed(1), (bobY - 6).toFixed(1), bobX.toFixed(1), (bobY + 6).toFixed(1), '#a35617', 1.4);
    svg += `<circle cx="${bobX.toFixed(1)}" cy="${bobY.toFixed(1)}" r="2.2" fill="#a35617"/>`;

    svg += line(dimX, pivotY, pivotX - 8, pivotY, '#7f9e9a', 1, 'stroke-dasharray="3 3"');
    svg += line(dimX, eqY, 276, eqY, '#7f9e9a', 1, 'stroke-dasharray="3 3"');
    svg += line(dimX, pivotY, dimX, eqY, '#165c59', 2);
    svg += `<polygon points="${dimX},${pivotY} ${dimX - 4},${pivotY + 8} ${dimX + 4},${pivotY + 8}" fill="#165c59"/>`;
    svg += `<polygon points="${dimX},${eqY} ${dimX - 4},${eqY - 8} ${dimX + 4},${eqY - 8}" fill="#165c59"/>`;
    svg += label(dimX - 10, (pivotY + eqY) / 2 - 9, `L = ${fmt(L, 2)} m`, 'end');
    svg += label(dimX - 10, (pivotY + eqY) / 2 + 13, 'pivot → centre', 'end');
    svg += `<text x="282" y="${(eqY - 4).toFixed(1)}" font-size="11.5" font-weight="600" fill="#165c59">2. Bob centre</text>`;
    svg += `<text x="282" y="${(eqY + 13).toFixed(1)}" font-size="10.5" fill="#355259">(not top of bob)</text>`;

    svg += line(pivotX - cycleSpan, cycleY, pivotX + cycleSpan, cycleY, '#a35617', 1.6);
    svg += `<polygon points="${pivotX - cycleSpan},${cycleY} ${pivotX - cycleSpan + 7},${cycleY - 4} ${pivotX - cycleSpan + 7},${cycleY + 4}" fill="#a35617"/>`;
    svg += `<polygon points="${pivotX + cycleSpan},${cycleY} ${pivotX + cycleSpan - 7},${cycleY - 4} ${pivotX + cycleSpan - 7},${cycleY + 4}" fill="#a35617"/>`;
    svg += label(pivotX, 262, '1 oscillation: out and back to same side', 'middle');

    $('pendulum-view').innerHTML = svg;
  }

  function drawSpreadNumberLine(L, periods, meanP, minP, maxP, halfRange) {
    const left = 34, right = 386, axisY = 84;
    const expectedT = model.pendulumPeriod(L, G_REF);
    const center = periods.length > 0 ? meanP : expectedT;
    const baseHalfSpan = state.oscillations === 10 ? 0.05 : 0.35;
    let halfSpan = baseHalfSpan;
    if (periods.length > 0) {
      const maxDev = Math.max(Math.abs(maxP - center), Math.abs(center - minP));
      if (maxDev > baseHalfSpan * 0.72) {
        halfSpan = maxDev * 1.35;
      }
    }
    const minVal = Math.max(0, center - halfSpan);
    const maxVal = minVal + halfSpan * 2;
    const xFor = v => left + ((v - minVal) / (maxVal - minVal)) * (right - left);

    let svg = '';
    svg += label(left, 15, 'Measured period T (s)');

    svg += line(left, axisY, right, axisY, '#245b60', 1.8);
    const dec = halfSpan < 0.25 ? 2 : 1;
    for (let i = 0; i <= 4; i++) {
      const val = minVal + (maxVal - minVal) * (i / 4);
      const px = xFor(val);
      svg += line(px.toFixed(1), axisY - 4, px.toFixed(1), axisY + 5, '#245b60', 1.2);
      svg += label(px.toFixed(1), axisY + 19, fmt(val, dec), 'middle');
    }

    if (periods.length === 0) {
      svg += label(210, 54, 'Tap Start then Stop to plot your first timing', 'middle');
      $('spread-line').innerHTML = svg;
      return;
    }

    const meanX = xFor(meanP);
    if (periods.length >= 2) {
      const minX = xFor(minP);
      const maxX = xFor(maxP);
      const bandLeft = Math.max(left, minX);
      const bandRight = Math.min(right, maxX);

      svg += `<rect x="${bandLeft.toFixed(1)}" y="${axisY - 24}" width="${Math.max(2, bandRight - bandLeft).toFixed(1)}" height="24" fill="#f9ece0" opacity="0.9"/>`;
      svg += line(minX.toFixed(1), axisY - 28, minX.toFixed(1), axisY + 2, '#a35617', 1.4, 'stroke-dasharray="3 2"');
      svg += line(maxX.toFixed(1), axisY - 28, maxX.toFixed(1), axisY + 2, '#a35617', 1.4, 'stroke-dasharray="3 2"');

      const arrowY = 47;
      if (maxX - minX > 12) {
        if (meanX - minX > 8) {
          svg += line(meanX.toFixed(1), arrowY, minX.toFixed(1), arrowY, '#a35617', 1.8);
          svg += `<polygon points="${minX.toFixed(1)},${arrowY} ${(minX + 6).toFixed(1)},${arrowY - 3.5} ${(minX + 6).toFixed(1)},${arrowY + 3.5}" fill="#a35617"/>`;
        }
        if (maxX - meanX > 8) {
          svg += line(meanX.toFixed(1), arrowY, maxX.toFixed(1), arrowY, '#a35617', 1.8);
          svg += `<polygon points="${maxX.toFixed(1)},${arrowY} ${(maxX - 6).toFixed(1)},${arrowY - 3.5} ${(maxX - 6).toFixed(1)},${arrowY + 3.5}" fill="#a35617"/>`;
        }
      }
      const badgeX = Math.max(105, Math.min(315, meanX));
      svg += `<text x="${badgeX.toFixed(1)}" y="35" text-anchor="middle" font-size="12" font-weight="700" fill="#a35617">Mean ${fmt(meanP, 3)} s · spread ±${fmt(halfRange, 3)} s</text>`;
    } else {
      const badgeX = Math.max(105, Math.min(315, meanX));
      svg += `<text x="${badgeX.toFixed(1)}" y="38" text-anchor="middle" font-size="12" font-weight="600" fill="#165c59">1 timing: ${fmt(meanP, 3)} s (take 1 more to see spread)</text>`;
    }

    svg += line(meanX.toFixed(1), 52, meanX.toFixed(1), axisY + 4, '#165c59', 2.4);
    svg += `<polygon points="${meanX.toFixed(1)},${axisY + 4} ${(meanX - 4).toFixed(1)},${axisY + 11} ${(meanX + 4).toFixed(1)},${axisY + 11}" fill="#165c59"/>`;

    const placed = [];
    for (const p of periods) {
      const px = xFor(p);
      let stack = 0;
      for (const prev of placed) {
        if (Math.abs(prev - px) < 9) stack++;
      }
      placed.push(px);
      const py = axisY - 8 - Math.min(stack, 3) * 10;
      svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.2" fill="#173b40" stroke="#fff" stroke-width="1.2"/>`;
    }

    svg += `<text x="${left}" y="124" font-size="11" fill="#355259">● Each timing   │ Mean T̄   ↔ Spread (±ΔT)</text>`;
    $('spread-line').innerHTML = svg;
  }
  function drawAnalogueDial(displayedSeconds) {
    const cx = 60, cy = 60, r = 48;
    let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#245b60" stroke-width="2.5"/>`;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI - Math.PI / 2;
      const major = i % 5 === 0;
      const r1 = major ? r - 9 : r - 5;
      const x1 = cx + r1 * Math.cos(a), y1 = cy + r1 * Math.sin(a);
      const x2 = cx + (r - 1) * Math.cos(a), y2 = cy + (r - 1) * Math.sin(a);
      svg += line(x1.toFixed(1), y1.toFixed(1), x2.toFixed(1), y2.toFixed(1), major ? '#173b40' : '#7f9e9a', major ? 1.8 : 1);
    }
    const secAngle = ((displayedSeconds % 60) / 60) * 2 * Math.PI - Math.PI / 2;
    const handX = cx + (r - 12) * Math.cos(secAngle);
    const handY = cy + (r - 12) * Math.sin(secAngle);
    svg += line(cx, cy, handX.toFixed(1), handY.toFixed(1), '#a35617', 2.2);
    svg += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#173b40"/>`;
    svg += `<text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="11" fill="#173b40">${fmt(displayedSeconds, 2)} s</text>`;
    $('stopwatch-analogue').innerHTML = svg;
  }

  function renderStopwatchReadout(force) {
    const inst = activeInstrument();
    const reading = currentReading(state.swElapsed);
    const displayText = `${fmt(reading.displayed, inst.decimals)} s`;
    if (!force && displayText === state.lastDisplayedText) return;
    state.lastDisplayedText = displayText;
    text('stopwatch-display', displayText);
    if (inst.display === 'analogue') {
      drawAnalogueDial(reading.displayed);
    }
  }

  function renderStopwatch() {
    const inst = activeInstrument();
    const badge = $('stopwatch-state');
    const toggleBtn = $('sw-toggle');
    const isRunning = state.swStatus === 'running';

    badge.dataset.state = state.swStatus;
    badge.textContent = isRunning
      ? 'Running'
      : state.swStatus === 'stopped'
        ? 'Recorded'
        : 'Ready';

    const nextLabel = isRunning ? 'Stop' : 'Start';
    if (toggleBtn.textContent !== nextLabel) toggleBtn.textContent = nextLabel;
    toggleBtn.dataset.running = String(isRunning);
    toggleBtn.setAttribute('aria-pressed', String(isRunning));

    const showAnalogue = inst.display === 'analogue';
    $('analogue-wrap').hidden = !showAnalogue;
    renderStopwatchReadout(true);

    text('instrument-spec', `${inst.name} · ${fmt(inst.leastCount, inst.decimals)} s resolution`);
    text('instrument-note', inst.note);

    text(
      'timing-convention',
      state.oscillations === 10
        ? '10-oscillation mode: Stop logs t₁₀ and divides by 10 for T. Spacebar toggles Start/Stop.'
        : '1-oscillation mode: Stop logs T = t₁ straight onto the number line. Spacebar toggles Start/Stop.'
    );

    $('sw-undo').disabled = isRunning || state.trials.length === 0;
  }

  function stopStopwatchLoop() {
    if (state.swRaf) {
      cancelAnimationFrame(state.swRaf);
      state.swRaf = 0;
    }
  }

  function tickStopwatch(now) {
    if (state.swStatus !== 'running') return;
    state.swElapsed = Math.max(0, (now - state.swStartPerf) / 1000);
    renderStopwatchReadout(false);
    state.swRaf = requestAnimationFrame(tickStopwatch);
  }

  function startStopwatch() {
    if (state.swStatus === 'running') return;
    state.swElapsed = 0;
    state.swStatus = 'running';
    state.swStartPerf = performance.now();
    renderStopwatch();
    stopStopwatchLoop();
    state.swRaf = requestAnimationFrame(tickStopwatch);
  }

  function stopStopwatch() {
    if (state.swStatus !== 'running') return;
    state.swElapsed = Math.max(0, (performance.now() - state.swStartPerf) / 1000);
    stopStopwatchLoop();
    const reading = currentReading(state.swElapsed);
    if (reading.displayed > 0) {
      const period = model.pendulumTrialPeriod(reading.displayed, state.oscillations);
      state.trials.push({
        id: state.nextTrialId++,
        oscillations: state.oscillations,
        length: activeLength(),
        totalTime: reading.displayed,
        period,
        simulated: false
      });
      state.swStatus = 'stopped';
    } else {
      state.swStatus = 'idle';
    }
    renderStopwatch();
    renderTrialsAndAnalysis();
  }

  function toggleStopwatch() {
    if (state.swStatus === 'running') stopStopwatch();
    else startStopwatch();
  }

  function undoLastTrial() {
    if (state.swStatus === 'running' || state.trials.length === 0) return;
    state.trials.pop();
    state.swStatus = 'idle';
    state.swElapsed = 0;
    renderStopwatch();
    renderTrialsAndAnalysis();
  }

  function resetStopwatch() {
    stopStopwatchLoop();
    state.swStatus = 'idle';
    state.swElapsed = 0;
    renderStopwatch();
  }

  function setTimingMode(oscillations) {
    state.oscillations = oscillations === 10 ? 10 : 1;
    $('mode-1').setAttribute('aria-pressed', String(state.oscillations === 1));
    $('mode-10').setAttribute('aria-pressed', String(state.oscillations === 10));
    renderStopwatch();
    renderTrialsAndAnalysis();
  }

  function loadDemoTrials() {
    const L = activeLength();
    const osc = state.oscillations;
    const inst = activeInstrument();
    const trueT = model.pendulumPeriod(L, G_REF);
    // Same human start/stop reaction offsets applied to total timed duration (t_1 or t_10)
    const reactionOffsets = [-0.14, 0.11, -0.09, 0.16];
    const demo = reactionOffsets.map(delta => {
      const rawTotal = Math.max(inst.leastCount, trueT * osc + delta);
      const displayed = currentReading(rawTotal).displayed;
      const safeTotal = Math.max(inst.leastCount, displayed);
      return {
        id: state.nextTrialId++,
        oscillations: osc,
        length: L,
        totalTime: safeTotal,
        period: model.pendulumTrialPeriod(safeTotal, osc),
        simulated: true
      };
    });
    state.trials = state.trials.filter(t => !(Math.abs(t.length - L) < 1e-6 && t.oscillations === osc && t.simulated)).concat(demo);
    renderStopwatch();
    renderTrialsAndAnalysis();
  }

  function activeLengthTrials() {
    const L = activeLength();
    return state.trials.filter(t => Math.abs(t.length - L) < 1e-6 && t.oscillations === state.oscillations);
  }

  function renderTrialsAndAnalysis() {
    const L = activeLength();
    const dL = number('length-bound');
    const modeLabel = state.oscillations === 10 ? '10 oscillations' : '1 oscillation';
    $('clear-trials').disabled = state.trials.length === 0;
    $('sw-undo').disabled = state.swStatus === 'running' || state.trials.length === 0;

    const tbody = $('trials-body');
    if (state.trials.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">No trials yet. Tap Start, then Stop in the same spot to record a timing.</td></tr>';
    } else {
      tbody.innerHTML = state.trials.map((trial, idx) => {
        const simTag = trial.simulated ? '<span class="s7-tag-sim">Demo</span>' : '';
        return `<tr>
          <td>${idx + 1}${simTag}</td>
          <td>${trial.oscillations} osc</td>
          <td>${fmt(trial.length, 2)}</td>
          <td>${fmt(trial.totalTime, 2)}</td>
          <td>${fmt(trial.period, 3)}</td>
          <td><button type="button" class="s7-secondary s7-btn-small" data-delete-trial="${trial.id}" aria-label="Delete trial ${idx + 1}">Delete</button></td>
        </tr>`;
      }).join('');
    }

    const matching = activeLengthTrials();
    const hasSim = matching.some(t => t.simulated);
    text(
      'trials-status',
      `${matching.length} trial${matching.length === 1 ? '' : 's'} at L = ${fmt(L, 2)} m (${modeLabel}${hasSim ? '; includes demo data' : ''}).`
    );

    const otherOsc = state.oscillations === 10 ? 1 : 10;
    const otherMatching = state.trials.filter(t => Math.abs(t.length - L) < 1e-6 && t.oscillations === otherOsc);
    const updateModeComparison = () => {
      if (matching.length >= 2 && otherMatching.length >= 2) {
        const p1 = state.oscillations === 1 ? matching.map(t => t.period) : otherMatching.map(t => t.period);
        const p10 = state.oscillations === 10 ? matching.map(t => t.period) : otherMatching.map(t => t.period);
        const m1 = p1.reduce((a, b) => a + b, 0) / p1.length;
        const hr1 = (Math.max(...p1) - Math.min(...p1)) / 2;
        const m10 = p10.reduce((a, b) => a + b, 0) / p10.length;
        const hr10 = (Math.max(...p10) - Math.min(...p10)) / 2;
        text(
          'mode-comparison',
          `Comparison at L = ${fmt(L, 2)} m: 1-oscillation mean ${fmt(m1, 3)} ± ${fmt(hr1, 3)} s (n=${p1.length}) vs 10-oscillation mean ${fmt(m10, 3)} ± ${fmt(hr10, 3)} s (n=${p10.length}). Dividing t₁₀ by 10 reduces the relative contribution of start/stop reaction time, though individual samples can still differ.`
        );
      } else {
        text('mode-comparison', '');
      }
    };

    if (matching.length === 0) {
      drawSpreadNumberLine(L, [], 0, 0, 0, 0);
      results('trial-summary', [
        ['Trials', '0'],
        ['Mean period T̄', 'Awaiting trial'],
        ['Absolute uncertainty ΔT', 'Awaiting ≥ 2 trials']
      ]);
      text('basics-takeaway', '');
      text('mode-comparison', '');
      text('gravity-substitution', 'Record a trial to calculate g = 4π²L / T̄².');
      results('gravity-summary', [
        ['Measured length L', fmt(L, 2) + ' m'],
        ['Mean period T̄', 'Awaiting trial'],
        ['Estimated g', 'Awaiting trial'],
        ['Reference g', '9.81 m s⁻²']
      ]);
      text('intuition-takeaway', '');
      results('worst-case-results', [['Status', 'Record at least 2 trials to measure timing spread.']]);
      results('rss-results', [['Status', 'Record at least 2 trials to measure timing spread.']]);
      $('graph-add-current').disabled = true;
      return;
    }

    const periods = matching.map(t => t.period);
    const meanPeriod = periods.reduce((sum, p) => sum + p, 0) / periods.length;
    const minP = Math.min(...periods);
    const maxP = Math.max(...periods);
    const hasRange = periods.length >= 2;
    const halfRange = hasRange ? (maxP - minP) / 2 : 0;
    const variance = hasRange
      ? periods.reduce((sum, p) => sum + (p - meanPeriod) ** 2, 0) / (periods.length - 1)
      : 0;
    const sampleSd = hasRange ? Math.sqrt(variance) : 0;
    const sem = hasRange ? sampleSd / Math.sqrt(periods.length) : 0;

    drawSpreadNumberLine(L, periods, meanPeriod, minP, maxP, halfRange);

    results('trial-summary', [
      ['Trials', String(matching.length)],
      ['Mean period T̄', fmt(meanPeriod, 3) + ' s'],
      ['Min / Max period', hasRange ? `${fmt(minP, 3)} / ${fmt(maxP, 3)} s` : 'Need ≥ 2 trials'],
      ['Absolute uncertainty ΔT', hasRange ? `±${fmt(halfRange, 3)} s` : 'Need ≥ 2 trials']
    ]);

    text(
      'basics-takeaway',
      hasRange
        ? `Your period is ${fmt(meanPeriod, 3)} ± ${fmt(halfRange, 3)} s. The arrows on the number line show the half-range spread around the mean.`
        : 'Take at least one more timing to see your readings scatter around the mean on the number line.'
    );
    updateModeComparison();

    const gVal = model.pendulumGravity(L, meanPeriod);
    text(
      'gravity-substitution',
      `g = 4π² × ${fmt(L, 2)} m / (${fmt(meanPeriod, 3)} s)² = ${fmt(gVal, 2)} m s⁻²`
    );

    $('graph-add-current').disabled = false;

    if (!hasRange) {
      results('gravity-summary', [
        ['Measured length L', fmt(L, 2) + ' m'],
        ['Mean period T̄', fmt(meanPeriod, 3) + ' s'],
        ['Estimated g', fmt(gVal, 2) + ' m s⁻²'],
        ['Reference g', '9.81 m s⁻²']
      ]);
      text('intuition-takeaway', 'Record at least 2 trials at this length to propagate timing uncertainty into g.');
      results('worst-case-results', [
        ['Status', 'Need ≥ 2 trials for timing spread'],
        ['From length (ΔL / L)', fmt(100 * dL / L, 2) + '%']
      ]);
      results('rss-results', [
        ['Status', 'Need ≥ 2 trials for average timing error'],
        ['From length', fmt(100 * dL / L, 2) + '%']
      ]);
      return;
    }

    const worstProp = model.pendulumUncertainty(L, meanPeriod, dL, halfRange);
    const rssProp = model.pendulumUncertainty(L, meanPeriod, dL, sem);

    results('gravity-summary', [
      ['Measured length L', fmt(L, 2) + ' m'],
      ['Mean period T̄', `${fmt(meanPeriod, 3)} ± ${fmt(halfRange, 3)} s`],
      ['Estimated g', `${fmt(gVal, 2)} ± ${fmt(worstProp.worstCaseAbsolute, 2)} m s⁻²`],
      ['Reference g', '9.81 m s⁻²']
    ]);

    const diffFromRef = Math.abs(gVal - G_REF);
    let takeaway = '';
    if (state.oscillations === 10) {
      takeaway = `Timing 10 oscillations divides start/stop reaction delay across 10 swings (timing contributes ±${fmt(worstProp.relativePeriod * 100, 1)}% to g here), while length uncertainty and stopwatch resolution still apply.`;
    } else if (worstProp.relativePeriod > worstProp.relativeLength * 2) {
      takeaway = `Timing spread (±${fmt(worstProp.relativePeriod * 100, 1)}%) is the largest contributor to your g range. Trying 10 oscillations can reduce the relative effect of human reaction time.`;
    } else {
      takeaway = `Your range (${fmt(gVal - worstProp.worstCaseAbsolute, 2)} to ${fmt(gVal + worstProp.worstCaseAbsolute, 2)} m/s²) ${diffFromRef <= worstProp.worstCaseAbsolute ? 'includes' : 'sits outside'} the 9.81 m/s² reference value.`;
    }
    text('intuition-takeaway', takeaway);

    results('worst-case-results', [
      ['Length & timing spread', `±${fmt(dL, 3)} m, ±${fmt(halfRange, 3)} s`],
      ['From length (ΔL / L)', fmt(worstProp.relativeLength * 100, 2) + '%'],
      ['From period (2 × ΔT / T)', fmt(worstProp.relativePeriod * 100, 2) + '%'],
      ['Total percentage uncertainty', fmt(worstProp.worstCaseRelative * 100, 2) + '%'],
      ['Maximum uncertainty in g', '±' + fmt(worstProp.worstCaseAbsolute, 2) + ' m s⁻²']
    ]);

    results('rss-results', [
      ['Length & average timing error', `±${fmt(dL, 3)} m, ±${fmt(sem, 3)} s`],
      ['From length', fmt(rssProp.relativeLength * 100, 2) + '%'],
      ['From period (×2)', fmt(rssProp.relativePeriod * 100, 2) + '%'],
      ['Combined percentage uncertainty', fmt(rssProp.rssRelative * 100, 2) + '%'],
      ['Typical uncertainty in g', '±' + fmt(rssProp.rssAbsolute, 2) + ' m s⁻²']
    ]);
  }

  function addCurrentToGraph() {
    const matching = activeLengthTrials();
    if (matching.length === 0) return;
    const L = activeLength();
    const periods = matching.map(t => t.period);
    const meanP = periods.reduce((sum, p) => sum + p, 0) / periods.length;
    const bound = matching.length >= 2
      ? (Math.max(...periods) - Math.min(...periods)) / 2
      : activeInstrument().leastCount / (2 * state.oscillations);
    state.graphPoints.push({
      id: state.nextGraphId++,
      length: L,
      period: meanP,
      periodBound: bound,
      simulated: matching.some(t => t.simulated)
    });
    renderGraph();
  }

  function loadDemoGraph() {
    const lengths = [0.40, 0.80, 1.20, 1.60];
    const offsets = [-0.015, 0.018, -0.012, 0.020];
    state.graphPoints = lengths.map((length, i) => ({
      id: state.nextGraphId++,
      length,
      period: Number((model.pendulumPeriod(length, G_REF) + offsets[i]).toFixed(3)),
      periodBound: 0.030,
      simulated: true
    }));
    renderGraph();
  }

  function graphViewport(points) {
    const yMaxLimit = state.graphYMax || DEFAULT_GRAPH_Y_MAX;
    const zoom = ZOOM_LEVELS[state.graphZoomIndex] || 1;
    const xSpan = GRAPH_X_MAX / zoom;
    const ySpan = yMaxLimit / zoom;
    if (zoom === 1) {
      state.graphCenterX = null;
      state.graphCenterY = null;
      return { xMin: 0, xMax: GRAPH_X_MAX, yMin: 0, yMax: yMaxLimit, zoom };
    }
    let cx = state.graphCenterX;
    let cy = state.graphCenterY;
    if (cx === null || cy === null) {
      cx = GRAPH_X_MAX / 2;
      cy = yMaxLimit / 2;
      if (points.length > 0) {
        const xs = points.map(p => p.length);
        const ys = points.map(p => p.t2);
        cx = (Math.min(...xs) + Math.max(...xs)) / 2;
        cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      }
    }
    const xMin = Math.max(0, Math.min(GRAPH_X_MAX - xSpan, cx - xSpan / 2));
    const yMin = Math.max(0, Math.min(yMaxLimit - ySpan, cy - ySpan / 2));
    state.graphCenterX = xMin + xSpan / 2;
    state.graphCenterY = yMin + ySpan / 2;
    return { xMin, xMax: xMin + xSpan, yMin, yMax: yMin + ySpan, zoom };
  }

  function panGraphBy(dxFrac, dyFrac) {
    const zoom = ZOOM_LEVELS[state.graphZoomIndex] || 1;
    if (zoom <= 1) return;
    const fit = model.pendulumGraphFit(state.graphPoints);
    const vp = graphViewport(fit.points);
    const xSpan = vp.xMax - vp.xMin;
    const ySpan = vp.yMax - vp.yMin;
    state.graphCenterX = (vp.xMin + vp.xMax) / 2 + dxFrac * xSpan;
    state.graphCenterY = (vp.yMin + vp.yMax) / 2 + dyFrac * ySpan;
    renderGraph();
  }

  function renderGraph() {
    $('graph-clear').disabled = state.graphPoints.length === 0;
    const zoom = ZOOM_LEVELS[state.graphZoomIndex] || 1;
    const zoomed = zoom > 1;
    $('graph-zoom-in').disabled = state.graphZoomIndex >= ZOOM_LEVELS.length - 1;
    $('graph-zoom-out').disabled = !zoomed;
    $('graph-zoom-reset').disabled = !zoomed;
    $('graph-pan-left').disabled = !zoomed;
    $('graph-pan-right').disabled = !zoomed;
    $('graph-pan-up').disabled = !zoomed;
    $('graph-pan-down').disabled = !zoomed;
    $('pendulum-graph').classList.toggle('s7-pannable', zoomed);
    text('graph-zoom-level', `${zoom}×`);

    const tbody = $('graph-points-body');
    if (state.graphPoints.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">No graph points yet. Add measured points or load the demo set.</td></tr>';
    } else {
      tbody.innerHTML = state.graphPoints.map((pt, idx) => {
        const simTag = pt.simulated ? ' *' : '';
        return `<tr>
          <td>${fmt(pt.length, 2)}${simTag}</td>
          <td><input type="number" aria-label="Period T for point ${idx + 1}" data-graph-id="${pt.id}" data-key="period" min="0.1" max="20" step="0.01" value="${fmt(pt.period, 3)}"></td>
          <td><input type="number" aria-label="Uncertainty dT for point ${idx + 1}" data-graph-id="${pt.id}" data-key="periodBound" min="0" max="5" step="0.005" value="${fmt(pt.periodBound, 3)}"></td>
          <td>${fmt(pt.period ** 2, 2)}</td>
          <td><button type="button" class="s7-secondary s7-btn-small" data-delete-graph="${pt.id}" aria-label="Remove graph point ${idx + 1}">Remove</button></td>
        </tr>`;
      }).join('');
    }

    const fit = model.pendulumGraphFit(state.graphPoints);
    const hasSim = state.graphPoints.some(p => p.simulated);
    let statusMsg = fit.reason.replace(/ordinary least-squares/gi, 'best-fit').replace(/Geometric extreme/g, 'Steepest/shallowest').replace(/geometric extreme/g, 'steepest/shallowest');
    if (hasSim) statusMsg += ' (* indicates demo points.)';
    text('graph-status', statusMsg);

    const niceStep = (span, targetTicks) => {
      const raw = span / targetTicks;
      const exp = Math.floor(Math.log10(raw));
      const base = Math.pow(10, exp);
      const frac = raw / base;
      const mult = frac <= 1.5 ? 1 : frac <= 3.5 ? 2 : frac <= 7.5 ? 5 : 10;
      return mult * base;
    };
    const niceTicks = (minVal, maxVal, targetTicks) => {
      const step = niceStep(maxVal - minVal, targetTicks);
      const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
      const startIdx = Math.ceil((minVal - 1e-9) / step);
      const endIdx = Math.floor((maxVal + 1e-9) / step);
      const ticks = [];
      for (let i = startIdx; i <= endIdx; i++) {
        ticks.push({ value: Number((i * step).toFixed(decimals + 2)), label: fmt(i * step, decimals) });
      }
      return ticks;
    };

    const left = 72, right = 730, top = 32, bottom = 342;
    const vp = graphViewport(fit.points);
    const xFor = x => left + ((x - vp.xMin) / (vp.xMax - vp.xMin)) * (right - left);
    const yFor = y => bottom - ((y - vp.yMin) / (vp.yMax - vp.yMin)) * (bottom - top);

    let svg = `<defs><clipPath id="graph-plot-clip"><rect x="${left}" y="${top}" width="${right - left}" height="${bottom - top}"/></clipPath></defs>`;
    svg += line(left, top, left, bottom) + line(left, bottom, right, bottom) +
      label(12, 18, 'T² (s²)') + label((left + right) / 2, 386, 'Pendulum length L (m)', 'middle');

    for (const tick of niceTicks(vp.yMin, vp.yMax, 6)) {
      const py = yFor(tick.value);
      svg += line(left - 5, py.toFixed(1), right, py.toFixed(1), '#d5e1df', 1) +
        label(left - 10, (py + 4).toFixed(1), tick.label, 'end');
    }
    for (const tick of niceTicks(vp.xMin, vp.xMax, 8)) {
      const px = xFor(tick.value);
      svg += line(px.toFixed(1), top, px.toFixed(1), bottom, '#edf3f2', 1) +
        line(px.toFixed(1), bottom, px.toFixed(1), bottom + 5, '#245b60', 1) +
        label(px.toFixed(1), bottom + 21, tick.label, 'middle');
    }

    if (fit.points.length === 0) {
      svg += label((left + right) / 2, (top + bottom) / 2, 'Add ≥ 2 distinct lengths to plot T² vs L', 'middle');
      $('pendulum-graph').innerHTML = svg;
      results('graph-results', [['Graph status', statusMsg]]);
      return;
    }

    const linesToDraw = [];
    if (fit.nominal) linesToDraw.push({ ...fit.nominal, style: 'nominal' });
    if (fit.extremes) {
      linesToDraw.push({ ...fit.extremes[0], style: 'extreme' });
      linesToDraw.push({ ...fit.extremes[1], style: 'extreme' });
    }

    let plotContent = '';
    for (const ln of linesToDraw) {
      const y1 = ln.intercept + ln.slope * vp.xMin;
      const y2 = ln.intercept + ln.slope * vp.xMax;
      plotContent += line(
        xFor(vp.xMin).toFixed(1), yFor(y1).toFixed(1),
        xFor(vp.xMax).toFixed(1), yFor(y2).toFixed(1),
        ln.style === 'nominal' ? '#147d78' : '#a35617',
        2,
        ln.style === 'nominal' ? '' : 'stroke-dasharray="5 4"'
      );
    }

    for (const p of fit.points) {
      const px = xFor(p.length);
      const py = yFor(p.t2);
      const pTop = yFor(p.t2 + p.dt2);
      const pBot = yFor(p.t2 - p.dt2);
      if (p.dt2 > 0) {
        plotContent += line(px.toFixed(1), pTop.toFixed(1), px.toFixed(1), pBot.toFixed(1), '#173b40', 2);
        plotContent += line((px - 5).toFixed(1), pTop.toFixed(1), (px + 5).toFixed(1), pTop.toFixed(1), '#173b40', 1.5);
        plotContent += line((px - 5).toFixed(1), pBot.toFixed(1), (px + 5).toFixed(1), pBot.toFixed(1), '#173b40', 1.5);
      }
      plotContent += marker(px.toFixed(1), py.toFixed(1), '#173b40');
    }

    const yOut = fit.points.filter(p => (p.t2 + p.dt2) > vp.yMax || (p.t2 - p.dt2) < vp.yMin);
    const xOut = fit.points.filter(p => p.length > vp.xMax || p.length < vp.xMin);
    const yExceedsScale = fit.points.some(p => (p.t2 + p.dt2) > state.graphYMax);
    svg += `<g clip-path="url(#graph-plot-clip)">${plotContent}</g>`;
    if (yOut.length > 0 || xOut.length > 0) {
      let badgeText = '';
      let advice = '';
      if (yOut.length > 0 && xOut.length > 0) {
        badgeText = `Outside L (${fmt(vp.xMin, 2)}–${fmt(vp.xMax, 2)} m) & T² (${fmt(vp.yMin, 1)}–${fmt(vp.yMax, 1)} s²) view`;
        advice = yExceedsScale
          ? 'Choose a larger T² axis scale and adjust horizontal zoom/pan (or reset view).'
          : 'Adjust horizontal and vertical zoom/pan or reset view.';
      } else if (yOut.length > 0) {
        const yRangeStr = vp.zoom === 1 ? `0–${fmt(state.graphYMax, 0)} s² scale` : `${fmt(vp.yMin, 1)}–${fmt(vp.yMax, 1)} s² view`;
        badgeText = `${yOut.length} point${yOut.length === 1 ? '' : 's'} / error bar${yOut.length === 1 ? '' : 's'} outside ${yRangeStr}`;
        advice = yExceedsScale
          ? 'Choose a larger T² axis scale.'
          : 'Adjust vertical zoom/pan or reset view.';
      } else {
        badgeText = `${xOut.length} point${xOut.length === 1 ? '' : 's'} outside ${fmt(vp.xMin, 2)}–${fmt(vp.xMax, 2)} m horizontal view`;
        advice = 'Adjust horizontal zoom/pan or reset view.';
      }
      const boxW = Math.min(right - left - 12, Math.max(312, badgeText.length * 6.8 + 20));
      const boxX = right - boxW - 6;
      svg += `<g data-out-of-range="true"><rect x="${boxX.toFixed(1)}" y="${top + 6}" width="${boxW.toFixed(1)}" height="24" rx="4" fill="#fff4e5" stroke="#b56b25" stroke-width="1.5"/>` +
        `<text x="${(boxX + boxW / 2).toFixed(1)}" y="${top + 22}" text-anchor="middle" font-size="12" font-weight="700" fill="#865117">${badgeText}</text></g>`;
      text('graph-status', `${statusMsg} ${badgeText}. ${advice}`);
    }
    const cap = $('graph-caption');
    if (cap) {
      cap.innerHTML = `Manual-scale plot (0–${fmt(GRAPH_X_MAX, 1)} m, 0–${fmt(state.graphYMax, 0)} s²) so the axes stay steady. Choose a <em>T</em>² scale or zoom in to inspect any error bar closely.`;
    }
    $('pendulum-graph').innerHTML = svg;

    if (fit.status === 'insufficient') {
      results('graph-results', [['Graph status', statusMsg]]);
      return;
    }

    const theoSlope = (4 * Math.PI * Math.PI) / G_REF;
    const cSign = fit.nominal.intercept >= 0 ? '+' : '−';
    const eqText = `T² = ${fmt(fit.nominal.slope, 3)} L ${cSign} ${fmt(Math.abs(fit.nominal.intercept), 3)} s²`;
    const slopePctDiff = ((fit.nominal.slope - theoSlope) / theoSlope) * 100;
    const diffSign = slopePctDiff >= 0 ? '+' : '';
    const graphEntries = [
      ['Best-fit gradient m', `${fmt(fit.nominal.slope, 3)} s²/m`],
      ['Fitted line equation', eqText],
      ['Gravity from gradient', fit.gravity ? `g = 4π² / ${fmt(fit.nominal.slope, 3)} = ${fmt(fit.gravity, 2)} m/s²` : 'Undefined (m ≤ 0)'],
      ['Theoretical gradient (g = 9.81 m/s²)', `${fmt(theoSlope, 3)} s²/m (${diffSign}${fmt(slopePctDiff, 1)}% vs fit)`]
    ];
    if (fit.extremes) {
      graphEntries.push(
        ['Steepest / shallowest gradients', `${fmt(fit.extremes[0].slope, 3)} to ${fmt(fit.extremes[1].slope, 3)} s²/m`],
        ['g range from error bars', fit.gravityBounds ? `${fmt(fit.gravityBounds.min, 2)} to ${fmt(fit.gravityBounds.max, 2)} m/s²` : 'Undefined']
      );
    } else {
      graphEntries.push(['Steepest / shallowest gradients', 'No single straight line fits all error bars']);
    }
    results('graph-results', graphEntries);
  }

  function tickSwing(now) {
    if (state.swingLastPerf) {
      const dt = Math.min(0.05, Math.max(0, (now - state.swingLastPerf) / 1000));
      const period = model.pendulumPeriod(activeLength(), G_REF);
      const prevPhase = state.swingPhase;
      const nextPhase = (prevPhase + (2 * Math.PI * dt) / period) % (2 * Math.PI);
      const trigger = 1.5 * Math.PI;
      if (prevPhase < trigger && nextPhase >= trigger) {
        state.cycleFlashUntil = now + 180;
      }
      state.swingPhase = nextPhase;
    }
    state.swingLastPerf = now;
    drawPendulum(now);
    state.swingRaf = requestAnimationFrame(tickSwing);
  }

  // Event listeners
  $('tab-basics').addEventListener('click', () => setTab('basics'));
  $('tab-advanced').addEventListener('click', () => setTab('advanced'));

  $('pendulum-length').addEventListener('input', () => {
    syncOutputs();
    drawPendulum(performance.now());
    renderTrialsAndAnalysis();
  });
  $('length-bound').addEventListener('input', () => {
    syncOutputs();
    renderTrialsAndAnalysis();
  });
  $('stopwatch-model').addEventListener('change', renderStopwatch);

  $('mode-1').addEventListener('click', () => setTimingMode(1));
  $('mode-10').addEventListener('click', () => setTimingMode(10));
  $('sw-toggle').addEventListener('click', toggleStopwatch);
  $('sw-undo').addEventListener('click', undoLastTrial);
  $('sw-reset').addEventListener('click', resetStopwatch);

  document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.repeat) return;
    const tag = event.target && event.target.tagName ? event.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'A') return;
    event.preventDefault();
    toggleStopwatch();
  });

  $('load-demo-trials').addEventListener('click', loadDemoTrials);
  $('clear-trials').addEventListener('click', () => {
    state.trials = [];
    renderStopwatch();
    renderTrialsAndAnalysis();
  });

  $('trials-body').addEventListener('click', event => {
    const btn = event.target.closest('button[data-delete-trial]');
    if (!btn) return;
    const id = Number(btn.dataset.deleteTrial);
    state.trials = state.trials.filter(t => t.id !== id);
    renderStopwatch();
    renderTrialsAndAnalysis();
  });

  const yScaleSelect = $('graph-y-scale');
  if (yScaleSelect) {
    const syncYScale = () => {
      const next = Number(yScaleSelect.value);
      if (Number.isFinite(next) && next > 0) {
        state.graphYMax = next;
        state.graphCenterY = null;
        renderGraph();
      }
    };
    yScaleSelect.addEventListener('change', syncYScale);
    yScaleSelect.addEventListener('input', syncYScale);
  }
  $('graph-add-current').addEventListener('click', addCurrentToGraph);
  $('graph-load-demo').addEventListener('click', loadDemoGraph);
  $('graph-clear').addEventListener('click', () => {
    state.graphPoints = [];
    state.graphZoomIndex = 0;
    state.graphCenterX = null;
    state.graphCenterY = null;
    renderGraph();
  });
  $('graph-zoom-in').addEventListener('click', () => {
    if (state.graphZoomIndex < ZOOM_LEVELS.length - 1) {
      state.graphZoomIndex++;
      renderGraph();
    }
  });
  $('graph-zoom-out').addEventListener('click', () => {
    if (state.graphZoomIndex > 0) {
      state.graphZoomIndex--;
      renderGraph();
    }
  });
  $('graph-zoom-reset').addEventListener('click', () => {
    state.graphZoomIndex = 0;
    state.graphCenterX = null;
    state.graphCenterY = null;
    renderGraph();
  });
  $('graph-pan-left').addEventListener('click', () => panGraphBy(-0.25, 0));
  $('graph-pan-right').addEventListener('click', () => panGraphBy(0.25, 0));
  $('graph-pan-up').addEventListener('click', () => panGraphBy(0, 0.25));
  $('graph-pan-down').addEventListener('click', () => panGraphBy(0, -0.25));

  const graphSvg = $('pendulum-graph');
  graphSvg.addEventListener('keydown', event => {
    if ((ZOOM_LEVELS[state.graphZoomIndex] || 1) <= 1) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); panGraphBy(-0.2, 0); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); panGraphBy(0.2, 0); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); panGraphBy(0, 0.2); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); panGraphBy(0, -0.2); }
  });
  graphSvg.addEventListener('pointerdown', event => {
    const zoom = ZOOM_LEVELS[state.graphZoomIndex] || 1;
    if (zoom <= 1) return;
    const fit = model.pendulumGraphFit(state.graphPoints);
    const vp = graphViewport(fit.points);
    const rect = graphSvg.getBoundingClientRect();
    state.graphDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startCenterX: (vp.xMin + vp.xMax) / 2,
      startCenterY: (vp.yMin + vp.yMax) / 2,
      xSpan: vp.xMax - vp.xMin,
      ySpan: vp.yMax - vp.yMin,
      plotWidthPx: Math.max(1, rect.width * (658 / 760)),
      plotHeightPx: Math.max(1, rect.height * (310 / 400))
    };
    graphSvg.classList.add('s7-panning');
    if (graphSvg.setPointerCapture) graphSvg.setPointerCapture(event.pointerId);
  });
  graphSvg.addEventListener('pointermove', event => {
    if (!state.graphDrag || state.graphDrag.pointerId !== event.pointerId) return;
    const d = state.graphDrag;
    const dx = event.clientX - d.startX;
    const dy = event.clientY - d.startY;
    state.graphCenterX = d.startCenterX - (dx / d.plotWidthPx) * d.xSpan;
    state.graphCenterY = d.startCenterY + (dy / d.plotHeightPx) * d.ySpan;
    renderGraph();
  });
  const endGraphDrag = event => {
    if (!state.graphDrag || (event && state.graphDrag.pointerId !== event.pointerId)) return;
    state.graphDrag = null;
    graphSvg.classList.remove('s7-panning');
  };
  graphSvg.addEventListener('pointerup', endGraphDrag);
  graphSvg.addEventListener('pointercancel', endGraphDrag);

  $('graph-points-body').addEventListener('click', event => {
    const btn = event.target.closest('button[data-delete-graph]');
    if (!btn) return;
    const id = Number(btn.dataset.deleteGraph);
    state.graphPoints = state.graphPoints.filter(p => p.id !== id);
    renderGraph();
  });

  $('graph-points-body').addEventListener('change', event => {
    const input = event.target;
    const id = Number(input.dataset.graphId);
    const key = input.dataset.key;
    if (!id || !key) return;
    const pt = state.graphPoints.find(p => p.id === id);
    if (!pt) return;
    const val = input.valueAsNumber;
    if (Number.isFinite(val) && input.validity.valid && (key === 'periodBound' ? val >= 0 : val > 0)) {
      pt[key] = val;
    }
    input.value = fmt(pt[key], 3);
    renderGraph();
  });

  syncOutputs();
  setTab('basics');
  renderStopwatch();
  renderGraph();
  if (!reducedMotion) {
    state.swingRaf = requestAnimationFrame(tickSwing);
  }
})();
