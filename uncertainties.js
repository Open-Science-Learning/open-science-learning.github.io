(() => {
  'use strict';
  const { $, model, number, fmt, text, results, line, label, marker } = OSC7UI;

  const G_REF = 9.81;
  const INSTRUMENTS = {
    analogue: {
      name: 'Analogue stopwatch',
      display: 'analogue',
      leastCount: 0.1,
      decimals: 1,
      note: 'Analogue dial with 0.1 s graduations. Same least count as the fine digital stopwatch; accuracy still depends on calibration and reaction time.'
    },
    'digital-fine': {
      name: 'Digital stopwatch (fine)',
      display: 'digital',
      leastCount: 0.1,
      decimals: 1,
      note: 'Digital display with 0.1 s least count (same resolution as the analogue dial). Extra digits or a digital readout do not guarantee accuracy.'
    },
    'digital-coarse': {
      name: 'Digital stopwatch (coarse)',
      display: 'digital',
      leastCount: 0.5,
      decimals: 1,
      note: 'Digital display quantised to 0.5 s increments. Coarser resolution increases rounding uncertainty, even when calibrated.'
    }
  };

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    oscillations: 1,
    swStatus: 'idle', // 'idle' | 'running' | 'stopped'
    swStartPerf: 0,
    swElapsed: 0,
    swRaf: 0,
    swingPlaying: !reducedMotion,
    swingPhase: 0,
    swingLastPerf: 0,
    swingRaf: 0,
    trials: [], // { id, oscillations, length, totalTime, period, simulated }
    nextTrialId: 1,
    graphPoints: [], // { id, length, period, periodBound, simulated }
    nextGraphId: 1
  };

  function activeInstrument() {
    return INSTRUMENTS[$('stopwatch-model').value] || INSTRUMENTS['digital-fine'];
  }

  function currentReading(elapsedSeconds) {
    const inst = activeInstrument();
    const offset = number('calibration-offset');
    return model.pendulumStopwatchReading(Math.max(0, elapsedSeconds), inst.leastCount, offset);
  }

  function syncOutputs() {
    text('pendulum-length-value', fmt(number('pendulum-length'), 2) + ' m');
    text('length-bound-value', fmt(number('length-bound'), 3) + ' m');
    text('release-angle-value', fmt(number('release-angle'), 0) + '°');
    const offset = number('calibration-offset');
    text('calibration-offset-value', (offset >= 0 ? '+' : '') + fmt(offset, 2) + ' s');
  }

  function drawPendulum() {
    const L = number('pendulum-length');
    const deg = number('release-angle');
    const pivotX = 210, pivotY = 34;
    const minPx = 72, maxPx = 176;
    const pxLen = minPx + ((L - 0.2) / 1.8) * (maxPx - minPx);
    const thetaMax = deg * Math.PI / 180;
    const theta = thetaMax * Math.cos(state.swingPhase);
    const bobX = pivotX + pxLen * Math.sin(theta);
    const bobY = pivotY + pxLen * Math.cos(theta);
    const eqY = pivotY + pxLen;

    const leftX = pivotX - pxLen * Math.sin(thetaMax);
    const leftY = pivotY + pxLen * Math.cos(thetaMax);
    const rightX = pivotX + pxLen * Math.sin(thetaMax);
    const rightY = pivotY + pxLen * Math.cos(thetaMax);

    const arcR = Math.min(54, pxLen * 0.45);
    const arcX = pivotX + arcR * Math.sin(thetaMax);
    const arcY = pivotY + arcR * Math.cos(thetaMax);

    const dimX = 104;
    const cycleY = Math.min(252, eqY + 30);
    const cycleSpan = Math.max(46, pxLen * Math.sin(thetaMax) + 18);

    let svg = '';
    // Fixed support and pivot
    svg += `<rect x="135" y="18" width="150" height="12" rx="3" fill="#245b60"/>`;
    svg += `<circle cx="${pivotX}" cy="${pivotY}" r="4.5" fill="#173b40"/>`;
    svg += label(292, 28, 'Fixed pivot');

    // Equilibrium dashed line and reference gate
    svg += line(pivotX, pivotY, pivotX, eqY + 18, '#7f9e9a', 1.5, 'stroke-dasharray="4 4"');
    svg += `<polygon points="${pivotX - 5},${eqY + 20} ${pivotX + 5},${eqY + 20} ${pivotX},${eqY + 13}" fill="#a35617"/>`;

    // Small-angle arc
    svg += `<path d="M ${pivotX} ${pivotY + arcR} A ${arcR} ${arcR} 0 0 0 ${arcX.toFixed(1)} ${arcY.toFixed(1)}" fill="none" stroke="#a35617" stroke-width="1.8"/>`;
    svg += label(pivotX + arcR * Math.sin(thetaMax) + 10, pivotY + arcR * 0.92, `θ₀ = ${fmt(deg, 0)}°`);

    // Extreme swing guide dots
    svg += `<circle cx="${leftX.toFixed(1)}" cy="${leftY.toFixed(1)}" r="3" fill="#b5d0cb"/>`;
    svg += `<circle cx="${rightX.toFixed(1)}" cy="${rightY.toFixed(1)}" r="3" fill="#b5d0cb"/>`;

    // String and bob with centre-of-mass crosshair
    svg += line(pivotX, pivotY, bobX.toFixed(1), bobY.toFixed(1), '#173b40', 2.2);
    svg += `<circle cx="${bobX.toFixed(1)}" cy="${bobY.toFixed(1)}" r="13" fill="#b5d8d2" stroke="#165c59" stroke-width="2"/>`;
    svg += line((bobX - 5).toFixed(1), bobY.toFixed(1), (bobX + 5).toFixed(1), bobY.toFixed(1), '#173b40', 1.2);
    svg += line(bobX.toFixed(1), (bobY - 5).toFixed(1), bobX.toFixed(1), (bobY + 5).toFixed(1), '#173b40', 1.2);
    svg += `<circle cx="${bobX.toFixed(1)}" cy="${bobY.toFixed(1)}" r="2" fill="#a35617"/>`;

    // Dimension line for L (pivot to bob centre of mass)
    svg += line(dimX, pivotY, pivotX - 8, pivotY, '#7f9e9a', 1, 'stroke-dasharray="3 3"');
    svg += line(dimX, eqY, pivotX - 18, eqY, '#7f9e9a', 1, 'stroke-dasharray="3 3"');
    svg += line(dimX, pivotY, dimX, eqY, '#165c59', 2);
    svg += `<polygon points="${dimX},${pivotY} ${dimX - 4},${pivotY + 8} ${dimX + 4},${pivotY + 8}" fill="#165c59"/>`;
    svg += `<polygon points="${dimX},${eqY} ${dimX - 4},${eqY - 8} ${dimX + 4},${eqY - 8}" fill="#165c59"/>`;
    svg += label(dimX - 10, (pivotY + eqY) / 2 - 9, `L = ${fmt(L, 2)} m`, 'end');
    svg += label(dimX - 10, (pivotY + eqY) / 2 + 13, 'to bob centre', 'end');

    // One complete oscillation indicator
    svg += line(pivotX - cycleSpan, cycleY, pivotX + cycleSpan, cycleY, '#a35617', 1.6);
    svg += `<polygon points="${pivotX - cycleSpan},${cycleY} ${pivotX - cycleSpan + 7},${cycleY - 4} ${pivotX - cycleSpan + 7},${cycleY + 4}" fill="#a35617"/>`;
    svg += `<polygon points="${pivotX + cycleSpan},${cycleY} ${pivotX + cycleSpan - 7},${cycleY - 4} ${pivotX + cycleSpan - 7},${cycleY + 4}" fill="#a35617"/>`;
    svg += label(pivotX, 265, '1 oscillation: out and back to same side', 'middle');

    $('pendulum-view').innerHTML = svg;
  }

  function drawAnalogueDial(displayedSeconds) {
    const cx = 60, cy = 60, r = 50;
    const secMod = displayedSeconds % 60;
    const angle = (secMod / 60) * 2 * Math.PI - Math.PI / 2;
    const hx = cx + 38 * Math.cos(angle);
    const hy = cy + 38 * Math.sin(angle);
    let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#165c59" stroke-width="2.5"/>`;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI - Math.PI / 2;
      const major = i % 5 === 0;
      const r1 = major ? r - 9 : r - 4;
      svg += line(
        (cx + r1 * Math.cos(a)).toFixed(1),
        (cy + r1 * Math.sin(a)).toFixed(1),
        (cx + (r - 1) * Math.cos(a)).toFixed(1),
        (cy + (r - 1) * Math.sin(a)).toFixed(1),
        major ? '#173b40' : '#7f9e9a',
        major ? 1.8 : 1
      );
    }
    svg += label(60, 23, '60', 'middle') + label(98, 64, '15', 'middle') +
      label(60, 104, '30', 'middle') + label(22, 64, '45', 'middle');
    svg += line(cx, cy, hx.toFixed(1), hy.toFixed(1), '#a35617', 2.4);
    svg += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#173b40"/>`;
    $('stopwatch-analogue').innerHTML = svg;
  }

  function renderStopwatch() {
    const inst = activeInstrument();
    const reading = currentReading(state.swElapsed);
    text('stopwatch-display', fmt(reading.displayed, inst.decimals) + ' s');
    const offsetStr = (reading.offset >= 0 ? '+' : '') + fmt(reading.offset, 2) + ' s';
    text('instrument-spec', `${inst.name} · least count ${fmt(inst.leastCount, 1)} s · calibration offset ${offsetStr}`);
    text('instrument-note', inst.note);

    $('analogue-wrap').hidden = inst.display !== 'analogue';
    if (inst.display === 'analogue') drawAnalogueDial(reading.displayed);

    const badge = $('stopwatch-state');
    badge.dataset.state = state.swStatus;
    badge.textContent = state.swStatus === 'running'
      ? 'Running'
      : state.swStatus === 'stopped'
        ? 'Stopped — ready to record'
        : 'Idle';

    $('sw-start').disabled = state.swStatus === 'running';
    $('sw-stop').disabled = state.swStatus !== 'running';
    $('sw-record').disabled = state.swStatus !== 'stopped' || reading.displayed <= 0;

    text(
      'timing-convention',
      state.oscillations === 1
        ? 'Active mode: 1 oscillation (T = t₁). Start as the bob crosses the marker, stop after 1 complete return.'
        : 'Active mode: 10 oscillations (T = t₁₀ / 10). Count 0 on start, then stop on the 10th complete return.'
    );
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
    renderStopwatch();
    state.swRaf = requestAnimationFrame(tickStopwatch);
  }

  function startStopwatch() {
    if (state.swStatus === 'running') return;
    state.swStatus = 'running';
    state.swStartPerf = performance.now() - state.swElapsed * 1000;
    renderStopwatch();
    stopStopwatchLoop();
    state.swRaf = requestAnimationFrame(tickStopwatch);
  }

  function stopStopwatch() {
    if (state.swStatus !== 'running') return;
    state.swElapsed = Math.max(0, (performance.now() - state.swStartPerf) / 1000);
    state.swStatus = 'stopped';
    stopStopwatchLoop();
    renderStopwatch();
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

  function recordTrial() {
    if (state.swStatus !== 'stopped') return;
    const reading = currentReading(state.swElapsed);
    if (!(reading.displayed > 0)) return;
    const period = model.pendulumTrialPeriod(reading.displayed, state.oscillations);
    state.trials.push({
      id: state.nextTrialId++,
      oscillations: state.oscillations,
      length: number('pendulum-length'),
      totalTime: reading.displayed,
      period,
      simulated: false
    });
    resetStopwatch();
    renderTrialsAndAnalysis();
  }

  function loadDemoTrials() {
    const L = number('pendulum-length');
    const osc = state.oscillations;
    const inst = activeInstrument();
    const trueT = model.pendulumPeriod(L, G_REF);
    const reactionOffsets = osc === 1 ? [-0.04, 0.03, -0.02, 0.05] : [-0.08, 0.06, -0.05, 0.09];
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
    state.trials = demo;
    renderTrialsAndAnalysis();
  }

  function activeLengthTrials() {
    const L = number('pendulum-length');
    return state.trials.filter(t => Math.abs(t.length - L) < 1e-6);
  }

  function renderTrialsAndAnalysis() {
    const L = number('pendulum-length');
    const dL = number('length-bound');
    const modeLabel = state.oscillations === 1 ? '1 oscillation' : '10 oscillations';
    $('clear-trials').disabled = state.trials.length === 0;

    const tbody = $('trials-body');
    if (state.trials.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">No trials recorded yet. Start and stop the stopwatch, then press Record trial.</td></tr>';
    } else {
      tbody.innerHTML = state.trials.map((trial, idx) => {
        const simTag = trial.simulated ? '<span class="s7-tag-sim">Simulated</span>' : '';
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
      `${matching.length} trial${matching.length === 1 ? '' : 's'} at L = ${fmt(L, 2)} m (active timing mode: ${modeLabel}${hasSim ? '; includes simulated demonstration data' : ''}).`
    );

    if (matching.length === 0) {
      results('trial-summary', [
        ['Trials at current L', '0'],
        ['Active timing mode', modeLabel],
        ['Mean period T̄', 'Awaiting trial'],
        ['Min / Max period', 'Awaiting ≥ 2 trials'],
        ['Half-range ΔT', 'Awaiting ≥ 2 trials']
      ]);
      text('gravity-substitution', 'Record at least one trial at the current length to calculate g = 4π²L / T̄².');
      results('gravity-summary', [
        ['Measured length L', fmt(L, 2) + ' m'],
        ['Mean period T̄', 'Awaiting trial'],
        ['Calculated g', 'Awaiting trial'],
        ['Reference value', '9.81 m s⁻²']
      ]);
      results('worst-case-results', [['Status', 'Record at least 2 trials for half-range ΔT.']]);
      results('rss-results', [['Status', 'Record at least 2 trials for repeated-trial spread.']]);
      $('graph-add-current').disabled = true;
      return;
    }

    const periods = matching.map(t => t.period);
    const meanPeriod = periods.reduce((sum, p) => sum + p, 0) / periods.length;
    const minP = Math.min(...periods);
    const maxP = Math.max(...periods);
    const hasRange = matching.length >= 2;
    const halfRange = hasRange ? (maxP - minP) / 2 : null;
    const sampleSd = hasRange ? model.statistics(periods).sd : null;
    const sem = hasRange ? model.statistics(periods).sem : null;

    const trialEntries = [
      ['Trials at current L', String(matching.length)],
      ['Active timing mode', modeLabel],
      ['Mean period T̄', fmt(meanPeriod, 3) + ' s'],
      ['Min / Max period', hasRange ? `${fmt(minP, 3)} s / ${fmt(maxP, 3)} s` : 'Need ≥ 2 trials'],
      ['Half-range ΔT', hasRange ? '±' + fmt(halfRange, 3) + ' s' : 'Need ≥ 2 trials']
    ];
    if (hasRange) {
      trialEntries.push(['Sample SD / Std error (distinct from half-range)', `${fmt(sampleSd, 3)} s / ${fmt(sem, 3)} s`]);
    }
    results('trial-summary', trialEntries);

    const gVal = model.pendulumGravity(L, meanPeriod);
    text(
      'gravity-substitution',
      `g = 4π² × ${fmt(L, 2)} m / (${fmt(meanPeriod, 3)} s)² = ${fmt(gVal, 2)} m s⁻²`
    );
    results('gravity-summary', [
      ['Measured length L', fmt(L, 2) + ' m'],
      ['Mean period T̄', fmt(meanPeriod, 3) + ' s'],
      ['Calculated g', fmt(gVal, 2) + ' m s⁻²'],
      ['Reference g (comparison only)', '9.81 m s⁻²']
    ]);

    $('graph-add-current').disabled = false;

    if (!hasRange) {
      results('worst-case-results', [
        ['Status', 'Need ≥ 2 trials to form half-range ΔT'],
        ['Length term ΔL / L', fmt(100 * dL / L, 2) + '%']
      ]);
      results('rss-results', [
        ['Status', 'Need ≥ 2 trials to form standard uncertainty u_T'],
        ['Length term u_L / L', fmt(100 * dL / L, 2) + '%']
      ]);
      return;
    }

    const worstProp = model.pendulumUncertainty(L, meanPeriod, dL, halfRange);
    results('worst-case-results', [
      ['Inputs (ΔL, ΔT half-range)', `±${fmt(dL, 3)} m, ±${fmt(halfRange, 3)} s`],
      ['Length contribution ΔL / L', fmt(worstProp.relativeLength * 100, 2) + '%'],
      ['Period contribution 2ΔT / T', fmt(worstProp.relativePeriod * 100, 2) + '%'],
      ['Combined worst-case %', fmt(worstProp.worstCaseRelative * 100, 2) + '%'],
      ['Worst-case bound Δg', '±' + fmt(worstProp.worstCaseAbsolute, 2) + ' m s⁻²']
    ]);

    const rssProp = model.pendulumUncertainty(L, meanPeriod, dL, sem);
    results('rss-results', [
      ['Inputs (u_L, u_T = std error)', `${fmt(dL, 3)} m, ${fmt(sem, 3)} s`],
      ['Length term u_L / L', fmt(rssProp.relativeLength * 100, 2) + '%'],
      ['Period term 2u_T / T', fmt(rssProp.relativePeriod * 100, 2) + '%'],
      ['Combined RSS %', fmt(rssProp.rssRelative * 100, 2) + '%'],
      ['RSS standard uncertainty u_g', fmt(rssProp.rssAbsolute, 2) + ' m s⁻²']
    ]);
  }

  function addCurrentToGraph() {
    const matching = activeLengthTrials();
    if (matching.length === 0) return;
    const L = number('pendulum-length');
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

  function renderGraph() {
    $('graph-clear').disabled = state.graphPoints.length === 0;
    const tbody = $('graph-points-body');
    if (state.graphPoints.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">No graph points yet. Add measured points or load the simulated multi-length set.</td></tr>';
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
    text('graph-status', fit.reason + (hasSim ? ' (* indicates simulated demonstration points.)' : ''));

    // Draw SVG plot
    const left = 64, right = 398, top = 36, bottom = 218;
    let svg = line(left, top, left, bottom) + line(left, bottom, right, bottom) +
      label(10, 18, 'T² (s²)') + label(230, 260, 'Pendulum length L (m)', 'middle');

    if (fit.points.length === 0) {
      svg += label(230, 125, 'Add ≥ 2 distinct lengths to plot T² vs L', 'middle');
      $('pendulum-graph').innerHTML = svg;
      results('graph-results', [['Graph status', fit.reason]]);
      return;
    }

    const xs = fit.points.map(p => p.length);
    const xMin = 0;
    const xMax = Math.max(2.0, Math.max(...xs) * 1.1);
    const linesToDraw = [];
    if (fit.nominal) linesToDraw.push({ ...fit.nominal, style: 'nominal' });
    if (fit.extremes) {
      linesToDraw.push({ ...fit.extremes[0], style: 'extreme' });
      linesToDraw.push({ ...fit.extremes[1], style: 'extreme' });
    }
    const yVals = fit.points.flatMap(p => [Math.max(0, p.t2 - p.dt2), p.t2 + p.dt2]);
    for (const ln of linesToDraw) {
      yVals.push(ln.intercept, ln.intercept + ln.slope * xMax);
    }
    const yMin = Math.min(0, Math.min(...yVals));
    const yMax = Math.max(1, Math.max(...yVals) * 1.08);
    const xFor = x => left + ((x - xMin) / (xMax - xMin)) * (right - left);
    const yFor = y => bottom - ((y - yMin) / (yMax - yMin)) * (bottom - top);

    for (let i = 0; i <= 4; i++) {
      const yTick = yMin + (yMax - yMin) * (i / 4);
      const py = yFor(yTick);
      svg += line(left - 4, py.toFixed(1), right, py.toFixed(1), '#d5e1df', 1) +
        label(left - 8, (py + 4).toFixed(1), fmt(yTick, 1), 'end');
    }
    for (let i = 0; i <= 4; i++) {
      const xTick = xMin + (xMax - xMin) * (i / 4);
      const px = xFor(xTick);
      svg += line(px.toFixed(1), bottom, px.toFixed(1), bottom + 4, '#245b60', 1) +
        label(px.toFixed(1), bottom + 19, fmt(xTick, 1), 'middle');
    }

    for (const ln of linesToDraw) {
      const y1 = ln.intercept + ln.slope * xMin;
      const y2 = ln.intercept + ln.slope * xMax;
      svg += line(
        xFor(xMin).toFixed(1), yFor(y1).toFixed(1),
        xFor(xMax).toFixed(1), yFor(y2).toFixed(1),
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
      svg += line(px.toFixed(1), pTop.toFixed(1), px.toFixed(1), pBot.toFixed(1), '#173b40', 2);
      svg += line((px - 5).toFixed(1), pTop.toFixed(1), (px + 5).toFixed(1), pTop.toFixed(1), '#173b40', 1.5);
      svg += line((px - 5).toFixed(1), pBot.toFixed(1), (px + 5).toFixed(1), pBot.toFixed(1), '#173b40', 1.5);
      svg += marker(px.toFixed(1), py.toFixed(1), '#173b40');
    }

    $('pendulum-graph').innerHTML = svg;

    if (fit.status === 'insufficient') {
      results('graph-results', [['Graph status', fit.reason]]);
      return;
    }

    const graphEntries = [
      ['OLS gradient m', fmt(fit.nominal.slope, 3) + ' s² m⁻¹'],
      ['g from OLS gradient (4π²/m)', fit.gravity ? fmt(fit.gravity, 2) + ' m s⁻²' : 'Undefined (m ≤ 0)']
    ];
    if (fit.extremes) {
      graphEntries.push(
        ['Geometric extreme gradients', `${fmt(fit.extremes[0].slope, 3)} to ${fmt(fit.extremes[1].slope, 3)} s² m⁻¹`],
        ['Geometric g range (not CI)', fit.gravityBounds ? `${fmt(fit.gravityBounds.min, 2)} to ${fmt(fit.gravityBounds.max, 2)} m s⁻²` : 'Undefined (non-positive slope)']
      );
    } else {
      graphEntries.push(['Geometric extreme gradients', 'No common straight line fits all error bars']);
    }
    results('graph-results', graphEntries);
  }

  function stopSwingLoop() {
    if (state.swingRaf) {
      cancelAnimationFrame(state.swingRaf);
      state.swingRaf = 0;
    }
  }

  function tickSwing(now) {
    if (!state.swingPlaying) return;
    if (state.swingLastPerf) {
      const dt = Math.min(0.05, Math.max(0, (now - state.swingLastPerf) / 1000));
      const period = model.pendulumPeriod(number('pendulum-length'), G_REF);
      state.swingPhase = (state.swingPhase + (2 * Math.PI * dt) / period) % (2 * Math.PI);
    }
    state.swingLastPerf = now;
    drawPendulum();
    state.swingRaf = requestAnimationFrame(tickSwing);
  }

  function setSwingPlaying(playing) {
    state.swingPlaying = playing;
    const btn = $('toggle-swing');
    btn.setAttribute('aria-pressed', String(playing));
    btn.textContent = playing ? 'Pause swing' : 'Resume swing';
    if (playing) {
      state.swingLastPerf = 0;
      stopSwingLoop();
      state.swingRaf = requestAnimationFrame(tickSwing);
    } else {
      stopSwingLoop();
      drawPendulum();
    }
  }

  // Event listeners
  $('pendulum-length').addEventListener('input', () => {
    syncOutputs();
    drawPendulum();
    renderTrialsAndAnalysis();
  });
  $('length-bound').addEventListener('input', () => {
    syncOutputs();
    renderTrialsAndAnalysis();
  });
  $('release-angle').addEventListener('input', () => {
    syncOutputs();
    drawPendulum();
  });
  $('stopwatch-model').addEventListener('change', renderStopwatch);
  $('calibration-offset').addEventListener('input', () => {
    syncOutputs();
    renderStopwatch();
  });

  $('mode-1').addEventListener('click', () => setTimingMode(1));
  $('mode-10').addEventListener('click', () => setTimingMode(10));
  $('sw-start').addEventListener('click', startStopwatch);
  $('sw-stop').addEventListener('click', stopStopwatch);
  $('sw-reset').addEventListener('click', resetStopwatch);
  $('sw-record').addEventListener('click', recordTrial);
  $('toggle-swing').addEventListener('click', () => setSwingPlaying(!state.swingPlaying));

  $('load-demo-trials').addEventListener('click', loadDemoTrials);
  $('clear-trials').addEventListener('click', () => {
    state.trials = [];
    renderTrialsAndAnalysis();
  });

  $('trials-body').addEventListener('click', event => {
    const btn = event.target.closest('button[data-delete-trial]');
    if (!btn) return;
    const id = Number(btn.dataset.deleteTrial);
    state.trials = state.trials.filter(t => t.id !== id);
    renderTrialsAndAnalysis();
  });

  $('graph-add-current').addEventListener('click', addCurrentToGraph);
  $('graph-load-demo').addEventListener('click', loadDemoGraph);
  $('graph-clear').addEventListener('click', () => {
    state.graphPoints = [];
    renderGraph();
  });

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

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopSwingLoop();
    } else if (state.swingPlaying) {
      state.swingLastPerf = 0;
      state.swingRaf = requestAnimationFrame(tickSwing);
    }
  });

  // Initial render
  syncOutputs();
  drawPendulum();
  renderStopwatch();
  renderTrialsAndAnalysis();
  renderGraph();
  setSwingPlaying(!reducedMotion);
})();
