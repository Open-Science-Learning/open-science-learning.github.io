/* Shared presentation and input helpers for Open Science Learning laboratories. */
((root) => {
  'use strict';
  const $ = id => document.getElementById(id);
  const number = id => $(id).valueAsNumber;
  const fmt = (value, digits = 3) => (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value).toFixed(digits);
  const text = (id, value) => { $(id).textContent = value; };

  function results(id, entries) {
    $(id).replaceChildren(...entries.map(([label, value]) => {
      const item = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      item.append(term, description);
      return item;
    }));
  }

  function tabs(onChange) {
    const list = document.querySelector('.s7-tabs');
    const buttons = [...list.querySelectorAll('button')];
    function select(index, focus) {
      buttons.forEach((button, i) => {
        button.tabIndex = i === index ? 0 : -1;
        button.setAttribute('aria-selected', i === index);
        $(button.getAttribute('aria-controls')).hidden = i !== index;
      });
      if (focus) buttons[index].focus();
      onChange(buttons[index].dataset.tab);
    }
    buttons.forEach((button, index) => {
      button.onclick = () => select(index, false);
      button.onkeydown = event => {
        const next = {
          ArrowLeft: (index + buttons.length - 1) % buttons.length,
          ArrowRight: (index + 1) % buttons.length,
          Home: 0,
          End: buttons.length - 1
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next, true);
      };
    });
    select(0, false);
  }

  function updateRange(id, value) {
    const input = $(id);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function setMaximum(id, value) {
    const range = $(id);
    range.max = String(value);
    const exact = range.nextElementSibling?.querySelector('input[type=number]');
    if (exact) {
      exact.max = range.max;
      if (document.activeElement !== exact) exact.value = range.value;
    }
  }

  function drag(svg, onDrag) {
    function update(event) {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      onDrag(point.matrixTransform(svg.getScreenCTM().inverse()));
    }
    svg.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      svg.setPointerCapture(event.pointerId);
      update(event);
    });
    svg.addEventListener('pointermove', event => {
      if (svg.hasPointerCapture(event.pointerId)) update(event);
    });
  }

  function line(x, y, x2, y2, stroke = '#245b60', width = 1, extra = '') {
    return `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  }

  function label(x, y, value, anchor = 'start') {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  }

  function arrow(x, y, x2, y2, colour) {
    const angle = Math.atan2(y2 - y, x2 - x);
    return line(x, y, x2, y2, colour, 3) +
      [-0.48, 0.48].map(offset => line(x2, y2, x2 - 8 * Math.cos(angle + offset), y2 - 8 * Math.sin(angle + offset), colour, 3)).join('');
  }

  function marker(x, y, fill = '#a35617') {
    return `<circle cx="${x}" cy="${y}" r="4.5" fill="${fill}" stroke="white"/>`;
  }


  const api = { $, number, fmt, text, results, tabs, updateRange, setMaximum, drag, line, label, arrow, marker };
  root.OSCUI = api;
  root.OSC7UI = api;
  if (typeof window !== 'undefined' && window !== root) {
    window.OSCUI = api;
    window.OSC7UI = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
