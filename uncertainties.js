(() => {
  'use strict';
  const { $, model, number, fmt, text, results, tabs, updateRange, setMaximum, drag, line, label, marker } = OSC7UI;
  const instruments = {
    ruler: { max: 300, specimens: [123.4, 203.5, 78.49, 152.5] },
    caliper: { max: 150, specimens: [12.34, 78.45, 104.74, 31.86] },
    micrometer: { max: 25, specimens: [12.344, 18.725, 7.541, 22.096] }
  };
  let specimen = 0, recorded = null, taken = 0;
  const initialPoints = [1, 3.15, 4.85, 7.2, 9, 11, 13.15, 15, 16.9, 19];
  const points = initialPoints.map((y, x) => ({ x, y, dy: 0.5 }));

  function controls() {
    for (const input of document.querySelectorAll('.s7-controls input[type=range]')) {
      text(input.id + '-value', input.value);
    }
  }

  function instrument(shouldRecord = false) {
    const kind = $('instrument').value;
    const { max, specimens } = instruments[kind];
    const increment = kind === 'ruler' ? Number($('resolution').value) : kind === 'caliper' ? 0.1 : 0.01;
    const decimals = kind === 'ruler' ? 0 : kind === 'caliper' ? 1 : 2;
    const truth = specimens[specimen % specimens.length];
    $('resolution').disabled = kind !== 'ruler';
    setMaximum('cursor', max);
    const cursor = number('cursor');
    const offset = number('offset');
    const indicated = model.quantise(cursor + offset, increment);
    const map = length => 30 + 360 * length / max;
    const scaleStep = kind === 'caliper' ? 1 : kind === 'micrometer' ? 0.5 : increment;
    const main = Math.floor((indicated + 1e-9) / scaleStep) * scaleStep;
    const mainX = 140;
    const gap = { ruler: 46, caliper: 25, micrometer: 36 }[kind];
    const graduationX = value => mainX + (value - main) * gap / scaleStep;
    let picture = label(30, 23, 'Specimen and measuring cursor') +
      `<rect x="30" y="43" width="${map(truth) - 30}" height="29" rx="4" fill="#b5d8d2" stroke="#245b60"/>` +
      line(30, 84, 390, 84) + label(30, 103, '0', 'middle') + label(390, 103, max + ' mm', 'end') +
      line(map(cursor), 30, map(cursor), 92, '#a35617', 3);
    if (kind !== 'ruler') picture += line(30, 35, 30, 76, '#245b60', 4);
    picture += label(30, 127, 'Instrument scale (mm)') + line(30, 164, 390, 164);
    const tickCount = { ruler: 5, caliper: 9, micrometer: 6 }[kind];
    for (let i = -2; i <= tickCount; i++) {
      const value = main + i * scaleStep;
      if (value < Math.min(0, indicated) || value > Math.max(max, indicated)) continue;
      const x = graduationX(value);
      picture += line(x, 151, x, 164) + label(x, 146, String(value), 'middle');
    }

    const index = Math.round((indicated - main) / increment);
    if (kind === 'ruler') {
      picture += line(graduationX(indicated), 150, graduationX(indicated), 188, '#a35617', 3);
    } else if (kind === 'caliper') {
      const zero = graduationX(indicated);
      picture += line(zero, 181, zero + 9 * gap * 0.9, 181, '#a35617', 2);
      for (let i = 0; i <= 9; i++) {
        const x = zero + i * gap * 0.9;
        picture += line(x, i === index ? 164 : 174, x, 190, '#a35617', i === index ? 3 : 1) +
          label(x, 206, i, 'middle');
      }
    } else {
      picture += line(mainX, 164, mainX + 35, 177, '#a35617', 2) +
        label(183, 183, 'Thimble (hundredths of a mm)');
      for (let i = -2; i <= 2; i++) {
        const x = 183 + (i + 2) * 39;
        picture += line(x, 187, x, i === 0 ? 199 : 195, '#a35617', i === 0 ? 3 : 1) +
          label(x, 213, (index + i + 50) % 50, 'middle');
      }
    }
    $('instrument-view').innerHTML = picture;
    if (shouldRecord) recorded = indicated;
    const entries = [
      ['Resolution', fmt(increment, decimals) + ' mm'],
      ['Ideal rounding bound', '±' + fmt(increment / 2, decimals + 1) + ' mm'],
      ['Recorded reading', recorded === null ? 'Awaiting measurement' : fmt(recorded, decimals) + ' mm']
    ];
    if ($('instrument-truth').checked) {
      entries.push(['True length', fmt(truth, 3) + ' mm']);
      if (recorded !== null) entries.push(['Signed measurement error', fmt(recorded - truth, 3) + ' mm']);
    }
    results('instrument-results', entries);
    controls();
  }

  function repeat(reset = false) {
    if (reset) taken = 0;
    $('reference-length-controls').hidden = !$('repeat-truth').checked;
    const limit = number('trial-limit');
    const truth = number('repeat-length');
    const values = model.measurements(taken, truth, number('bias'), number('scatter'), number('seed'), Number($('repeat-resolution').value));
    $('readings').innerHTML = values.map((value, index) => `<tr><td>${index + 1}</td><td>${fmt(value, 4)}</td></tr>`).join('');
    text('trial-count', taken + ' of ' + limit + ' readings taken');
    $('sample').disabled = $('sample-all').disabled = taken >= limit;
    const entries = [];
    if (taken === 1) entries.push(['Mean', fmt(values[0], 4) + ' mm']);
    if (taken >= 2) {
      const { mean, sd, sem } = model.statistics(values);
      entries.push(['Mean', fmt(mean, 4) + ' mm'], ['Sample SD', fmt(sd, 4) + ' mm'], ['Standard error', fmt(sem, 4) + ' mm']);
      if ($('repeat-truth').checked) entries.push(['Signed mean error', fmt(mean - truth, 4) + ' mm']);
    }
    if ($('repeat-truth').checked) entries.push(['Reference length', fmt(truth, 3) + ' mm']);
    results('repeat-results', entries);
    controls();
  }

  function propagation() {
    const operation = $('operation').value;
    $('b-controls').hidden = operation === 'power';
    $('exponent-controls').hidden = operation !== 'power';
    const a = number('a'), b = number('b');
    const out = model.propagation(operation, a, b, a * number('da') / 100, b * number('db') / 100, number('exponent'));
    if (!out) {
      results('prop-results', [['Result undefined', 'The denominator interval includes zero.']]);
      return;
    }
    function relative(amount, scale, suffix) {
      return out.value === 0 ? 'Undefined at zero' : fmt(scale * amount / Math.abs(out.value), 4) + suffix;
    }
    results('prop-results', [
      ['Calculated value', fmt(out.value, 4)], ['First-order worst case', '±' + fmt(out.worst, 4)],
      ['Fractional worst case', relative(out.worst, 1, '')], ['Percentage worst case', relative(out.worst, 100, '%')],
      ['First-order standard uncertainty', fmt(out.standard, 4)], ['Fractional standard uncertainty', relative(out.standard, 1, '')],
      ['Percentage standard uncertainty', relative(out.standard, 100, '%')],
      ['Exact interval', '[' + fmt(out.lower, 4) + ', ' + fmt(out.upper, 4) + ']']
    ]);
    controls();
  }

  function graph(rebuild = false) {
    const visible = points.slice(0, number('points'));
    if (rebuild) {
      $('points-table').innerHTML = visible.map(({ x, y, dy }) =>
        `<tr><th scope="row">${x}</th><td><input type="number" aria-label="y at x = ${x}" data-x="${x}" data-key="y" min="-100" max="100" step="any" value="${y}"></td><td><input type="number" aria-label="Uncertainty at x = ${x}" data-x="${x}" data-key="dy" min="0" max="50" step="any" value="${dy}"></td></tr>`
      ).join('');
    }
    const { nominal, extremes } = model.gradients(visible);
    const maxX = visible.length - 1;
    const lines = [nominal, ...(extremes ?? [])];
    const limits = visible.flatMap(p => [p.y - p.dy, p.y + p.dy]).concat(lines.flatMap(fit => [fit.intercept, fit.intercept + fit.slope * maxX]));
    const low = Math.min(...limits), high = Math.max(...limits);
    const padding = Math.max(0.25, (high - low) * 0.1);
    const xFor = x => 64 + x / maxX * 332;
    const yFor = y => 218 - (y - low + padding) / (high - low + 2 * padding) * 197;
    let picture = line(64, 21, 64, 218) + line(64, 218, 396, 218) +
      label(19, 21, 'y') + label(405, 246, 'x');
    for (let i = 0; i <= 4; i++) {
      const y = low + (high - low) * i / 4;
      picture += line(60, yFor(y), 396, yFor(y), '#d5e1df') + label(55, yFor(y) + 4, fmt(y, 2), 'end');
    }
    lines.forEach(({ slope, intercept }, i) => {
      picture += line(xFor(0), yFor(intercept), xFor(maxX), yFor(intercept + slope * maxX),
        i === 0 ? '#147d78' : '#a35617', 2, i === 0 ? '' : 'stroke-dasharray="5 4"');
    });
    for (const { x, y, dy } of visible) {
      const px = xFor(x), top = yFor(y + dy), bottom = yFor(y - dy);
      picture += line(px, top, px, bottom, '#173b40', 2) + line(px - 5, top, px + 5, top) +
        line(px - 5, bottom, px + 5, bottom) + marker(px, yFor(y), '#173b40') + label(px, 244, x, 'middle');
    }
    $('gradient-plot').innerHTML = picture;
    results('graph-results', [
      ['Least-squares gradient', fmt(nominal.slope, 5)],
      ...(extremes ? [['Minimum gradient', fmt(extremes[0].slope, 5)], ['Maximum gradient', fmt(extremes[1].slope, 5)]]
        : [['Feasible gradient range', 'No common straight line fits all intervals.']])
    ]);
    controls();
  }

  $('instrument').onchange = () => { specimen = 0; recorded = null; instrument(); };
  $('resolution').onchange = () => { recorded = null; instrument(); };
  $('new-specimen').onclick = () => { specimen++; recorded = null; instrument(); };
  $('record').onclick = () => instrument(true);
  $('offset').oninput = () => { recorded = null; instrument(); };
  $('cursor').oninput = $('instrument-truth').onchange = () => instrument();
  drag($('instrument-view'), ({ x }) => {
    updateRange('cursor', (x - 30) * Number($('cursor').max) / 360);
  });

  for (const id of ['trial-limit', 'repeat-length', 'bias', 'scatter', 'seed', 'repeat-resolution']) {
    $(id).oninput = () => repeat(true);
  }
  $('repeat-truth').onchange = () => repeat();
  $('sample').onclick = () => { taken++; repeat(); };
  $('sample-all').onclick = () => { taken = number('trial-limit'); repeat(); };
  $('clear-readings').onclick = () => repeat(true);
  $('new-seed').onclick = () => updateRange('seed', (number('seed') + 1) % 2147483648);
  for (const id of ['operation', 'a', 'b', 'da', 'db', 'exponent']) $(id).oninput = propagation;
  $('points').oninput = () => graph(true);
  $('points-table').onchange = ({ target }) => {
    const { x, key } = target.dataset;
    if (x === undefined) return;
    if (Number.isFinite(target.valueAsNumber) && target.validity.valid) points[x][key] = target.valueAsNumber;
    target.value = points[x][key];
    graph();
  };
  tabs(mode => ({ instrument, repeats: repeat, propagation, graph })[mode]());
  graph(true);
  repeat();
  propagation();
})();
