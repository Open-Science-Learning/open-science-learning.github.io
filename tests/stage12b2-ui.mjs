import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);

let checks = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}
function eq(a, b, msg) {
  assert.deepStrictEqual(a, b, msg);
  checks++;
}

const EXPECTED_HELPERS = [
  '$', 'number', 'fmt', 'text', 'results', 'tabs',
  'updateRange', 'setMaximum', 'drag', 'line', 'label', 'arrow', 'marker',
];

// 1. Load lab-ui.js in a real-browser VM sandbox (window === globalThis) with mock DOM
const uiPath = path.join(ROOT, 'lab-ui.js');
ok(fs.existsSync(uiPath), 'lab-ui.js must exist');
const uiSrc = fs.readFileSync(uiPath, 'utf8');
ok(!uiSrc.includes('\u2014'), 'lab-ui.js must not contain em dashes');
ok(!uiSrc.includes('OSCStage7B'), 'lab-ui.js must not reference OSCStage7B');
ok(!uiSrc.includes('Object.freeze'), 'lab-ui.js must keep its API mutable');

function createMockDom() {
  const byId = new Map();
  let tabList = null;

  function makeEl(tag, id) {
    const attrs = new Map();
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      id: id || '',
      textContent: '',
      value: '',
      valueAsNumber: NaN,
      max: '',
      hidden: false,
      tabIndex: 0,
      focused: false,
      children: [],
      dataset: {},
      nextElementSibling: null,
      dispatched: [],
      capturedPointerId: null,
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = [...nodes]; },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      focus() { this.focused = true; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      dispatchEvent(ev) {
        this.dispatched.push(ev);
        for (const fn of listeners.get(ev.type) || []) fn(ev);
      },
      querySelector(sel) {
        if (sel === 'input[type=number]') return this._exactInput || null;
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'button') return this._buttons || [];
        return [];
      },
      setPointerCapture(pid) { this.capturedPointerId = pid; },
      hasPointerCapture(pid) { return this.capturedPointerId === pid; },
      createSVGPoint() {
        return {
          x: 0,
          y: 0,
          matrixTransform(m) { return { x: this.x * m.scale, y: this.y * m.scale }; },
        };
      },
      getScreenCTM() {
        return { inverse() { return { scale: 0.5 }; } };
      },
    };
    if (id) byId.set(id, el);
    return el;
  }

  const document = {
    activeElement: null,
    getElementById(id) { return byId.get(id) || null; },
    createElement(tag) { return makeEl(tag); },
    querySelector(sel) { return sel === '.s7-tabs' ? tabList : null; },
  };

  return {
    document,
    makeEl,
    setTabList(list) { tabList = list; },
  };
}

const dom = createMockDom();
class MockEvent {
  constructor(type, opts = {}) {
    this.type = type;
    this.bubbles = Boolean(opts.bubbles);
  }
}

const sandbox = {
  document: dom.document,
  Event: MockEvent,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(uiSrc, sandbox, { filename: 'lab-ui.js' });

// 2. API contract: exports, alias identity, mutability, no obsolete model property
const ui = sandbox.window.OSCUI;
const legacyUi = sandbox.window.OSC7UI;
ok(ui && typeof ui === 'object', 'window.OSCUI must be defined');
ok(ui === legacyUi, 'window.OSC7UI must be a strict identity alias of window.OSCUI');
ok(ui === sandbox.globalThis.OSCUI, 'window.OSCUI must match globalThis.OSCUI');
ok(!Object.isFrozen(ui), 'window.OSCUI must remain mutable (not frozen)');
ok(!('model' in ui), 'window.OSCUI must not have a model property');
ok(!('model' in legacyUi), 'window.OSC7UI must not have a model property');
eq(Object.keys(ui).sort(), [...EXPECTED_HELPERS].sort(), 'window.OSCUI exports exact 13 helpers');
for (const name of EXPECTED_HELPERS) {
  eq(typeof ui[name], 'function', `OSCUI.${name} must be a function`);
}

// Verify mutability directly (add & delete a temporary property)
ui._tempCheck = 123;
eq(legacyUi._tempCheck, 123, 'Mutating OSCUI is visible via OSC7UI alias');
delete ui._tempCheck;
ok(!('_tempCheck' in ui), 'Temporary property cleanup works on mutable OSCUI');

// 3. Functional verification of all 13 helpers
// (a) $ and number and text
const numEl = dom.makeEl('input', 'n1');
numEl.valueAsNumber = 42.5;
ok(ui.$('n1') === numEl, '$ returns element by id');
eq(ui.number('n1'), 42.5, 'number returns element valueAsNumber');

const txtEl = dom.makeEl('span', 't1');
ui.text('t1', 'Hello');
eq(txtEl.textContent, 'Hello', 'text sets textContent');

// (b) fmt
eq(ui.fmt(3.14159, 3), '3.142', 'fmt rounds to 3 digits by default');
eq(ui.fmt(-0.0001, 3), '0.000', 'fmt avoids -0.000 near zero');
eq(ui.fmt(12.345, 1), '12.3', 'fmt honours custom digit count');

// (c) results
const dlEl = dom.makeEl('dl', 'res1');
ui.results('res1', [['Force', '9.81 N'], ['Mass', '1.00 kg']]);
eq(dlEl.children.length, 2, 'results renders one div per entry');
eq(dlEl.children[0].children[0].tagName, 'DT', 'results first child is dt');
eq(dlEl.children[0].children[0].textContent, 'Force', 'results dt text matches');
eq(dlEl.children[0].children[1].tagName, 'DD', 'results second child is dd');
eq(dlEl.children[0].children[1].textContent, '9.81 N', 'results dd text matches');

// (d) tabs (initial selection, click, and keyboard navigation)
const tabListEl = dom.makeEl('div', 'tablist');
const p0 = dom.makeEl('section', 'panel0');
const p1 = dom.makeEl('section', 'panel1');
const p2 = dom.makeEl('section', 'panel2');
const b0 = dom.makeEl('button', 'btn0');
const b1 = dom.makeEl('button', 'btn1');
const b2 = dom.makeEl('button', 'btn2');
b0.setAttribute('aria-controls', 'panel0'); b0.dataset.tab = 'first';
b1.setAttribute('aria-controls', 'panel1'); b1.dataset.tab = 'second';
b2.setAttribute('aria-controls', 'panel2'); b2.dataset.tab = 'third';
tabListEl._buttons = [b0, b1, b2];
dom.setTabList(tabListEl);

const tabChanges = [];
ui.tabs(name => tabChanges.push(name));
eq(tabChanges, ['first'], 'tabs selects first tab initially');
eq(b0.getAttribute('aria-selected'), 'true', 'first tab aria-selected is true');
eq(p0.hidden, false, 'first panel is visible');
eq(p1.hidden, true, 'second panel is hidden');

b1.onclick();
eq(tabChanges, ['first', 'second'], 'clicking second tab invokes onChange');
eq(p1.hidden, false, 'second panel becomes visible on click');

let prevented = false;
b1.onkeydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
ok(prevented, 'ArrowRight prevents default');
eq(tabChanges[tabChanges.length - 1], 'third', 'ArrowRight advances to third tab');
ok(b2.focused, 'ArrowRight moves focus to third tab');

b2.onkeydown({ key: 'Home', preventDefault() {} });
eq(tabChanges[tabChanges.length - 1], 'first', 'Home jumps to first tab');

b0.onkeydown({ key: 'End', preventDefault() {} });
eq(tabChanges[tabChanges.length - 1], 'third', 'End jumps to last tab');

// (e) updateRange & setMaximum
const rangeEl = dom.makeEl('input', 'r1');
const exactWrap = dom.makeEl('div');
const exactInput = dom.makeEl('input');
exactWrap._exactInput = exactInput;
rangeEl.nextElementSibling = exactWrap;

ui.updateRange('r1', '7.5');
eq(rangeEl.value, '7.5', 'updateRange sets input value');
eq(rangeEl.dispatched.length, 1, 'updateRange dispatches one input event');
eq(rangeEl.dispatched[0].type, 'input', 'updateRange event type is input');
eq(rangeEl.dispatched[0].bubbles, true, 'updateRange event bubbles');

ui.setMaximum('r1', 20);
eq(rangeEl.max, '20', 'setMaximum updates range max');
eq(exactInput.max, '20', 'setMaximum updates companion exact input max');
eq(exactInput.value, '7.5', 'setMaximum syncs companion exact input value when unfocused');

// (f) drag
const svgEl = dom.makeEl('svg', 'svg1');
const dragPoints = [];
ui.drag(svgEl, pt => dragPoints.push(pt));
svgEl.dispatchEvent({ type: 'pointerdown', isPrimary: true, button: 0, pointerId: 7, clientX: 20, clientY: 40 });
eq(svgEl.capturedPointerId, 7, 'drag captures primary pointer');
eq(dragPoints, [{ x: 10, y: 20 }], 'drag transforms pointerdown coordinates');
svgEl.dispatchEvent({ type: 'pointermove', pointerId: 7, clientX: 60, clientY: 80 });
eq(dragPoints, [{ x: 10, y: 20 }, { x: 30, y: 40 }], 'drag transforms captured pointermove coordinates');

// (g) SVG string helpers: line, label, arrow, marker
eq(ui.line(0, 1, 2, 3), '<line x1="0" y1="1" x2="2" y2="3" stroke="#245b60" stroke-width="1" />', 'line formats SVG line');
eq(ui.label(5, 6, 'V', 'middle'), '<text x="5" y="6" text-anchor="middle">V</text>', 'label formats SVG text');
const arrowSvg = ui.arrow(0, 0, 10, 0, '#165c59');
ok(arrowSvg.startsWith('<line x1="0" y1="0" x2="10" y2="0" stroke="#165c59" stroke-width="3" />'), 'arrow draws shaft');
eq((arrowSvg.match(/<line /g) || []).length, 3, 'arrow draws shaft plus two arrowhead lines');
eq(ui.marker(4, 8), '<circle cx="4" cy="8" r="4.5" fill="#a35617" stroke="white"/>', 'marker formats SVG circle');

// 4. lab-components.css integrity
const cssPath = path.join(ROOT, 'lab-components.css');
ok(fs.existsSync(cssPath), 'lab-components.css must exist');
const cssSrc = fs.readFileSync(cssPath, 'utf8');
ok(cssSrc.includes('.s7-grid{'), 'lab-components.css preserves .s7-grid selector');
ok(cssSrc.includes('.s7-tabs,.s7-actions{'), 'lab-components.css preserves .s7-tabs selector');
ok(cssSrc.includes('.s7-results{'), 'lab-components.css preserves .s7-results selector');
ok(cssSrc.includes('.s7-stopwatch-box{'), 'lab-components.css preserves .s7-stopwatch-box selector');
ok(cssSrc.includes('@media(max-width:750px){'), 'lab-components.css preserves responsive media query');

// 5. All 6 HTML pages preserve exact stylesheet/script order, defer/sync, and cache-busting query strings
const HTML_CONTRACTS = [
  {
    file: 'density-upthrust.html',
    cssTag: '<link rel="stylesheet" href="lab-components.css">',
    uiTag: '<script src="lab-ui.js" defer></script>',
    beforeScript: 'models/mechanics.js',
    afterScript: 'density-upthrust.js',
  },
  {
    file: 'motors-generators.html',
    cssTag: '<link rel="stylesheet" href="lab-components.css?v=10">',
    uiTag: '<script src="lab-ui.js" defer></script>',
    beforeScript: 'models/electromagnetism.js',
    afterScript: 'motors-generators.js',
  },
  {
    file: 'potentiometer.html',
    cssTag: '<link rel="stylesheet" href="lab-components.css?v=10">',
    uiTag: '<script src="lab-ui.js"></script>',
    beforeScript: 'models/circuits.js',
    afterScript: 'potentiometer.js',
  },
  {
    file: 'thermal-transfer.html',
    cssTag: '<link rel="stylesheet" href="lab-components.css?v=10">',
    uiTag: '<script src="lab-ui.js" defer></script>',
    beforeScript: 'lab-utils.js',
    afterScript: 'models/thermal.js',
  },
  {
    file: 'transformers.html',
    cssTag: '<link rel="stylesheet" href="lab-components.css?v=10">',
    uiTag: '<script src="lab-ui.js" defer></script>',
    beforeScript: 'models/electromagnetism.js',
    afterScript: 'transformers.js',
  },
  {
    file: 'uncertainties.html',
    cssTag: '<link rel="stylesheet" href="lab-components.css?v=6">',
    uiTag: '<script src="lab-ui.js" defer></script>',
    beforeScript: 'models/measurement.js',
    afterScript: 'uncertainties.js',
  },
];

for (const spec of HTML_CONTRACTS) {
  const html = fs.readFileSync(path.join(ROOT, spec.file), 'utf8');
  const baseCssIdx = html.indexOf('lab-base.css');
  const compCssIdx = html.indexOf(spec.cssTag);
  ok(baseCssIdx >= 0, `${spec.file} must load lab-base.css`);
  ok(compCssIdx > baseCssIdx, `${spec.file} must load ${spec.cssTag} after lab-base.css`);

  const beforeIdx = html.indexOf(spec.beforeScript);
  const uiIdx = html.indexOf(spec.uiTag);
  const afterIdx = html.indexOf(spec.afterScript);
  ok(beforeIdx >= 0, `${spec.file} must load ${spec.beforeScript}`);
  ok(uiIdx > beforeIdx, `${spec.file} must load ${spec.uiTag} after ${spec.beforeScript}`);
  ok(afterIdx > uiIdx, `${spec.file} must load ${spec.afterScript} after ${spec.uiTag}`);
}

// 6. Retired assets are absent and unreferenced in live code/tests (excluding historical docs and this test)
const RETIRED_UI = ['stage7b-ui.js', 'stage7b.css'];
for (const f of RETIRED_UI) {
  ok(!fs.existsSync(path.join(ROOT, f)), `${f} must be retired`);
}

function collectFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full));
    else out.push(full);
  }
  return out;
}

const scannedFiles = collectFiles(ROOT).filter(f => {
  const rel = path.relative(ROOT, f);
  if (rel.startsWith('.github/STAGE-') || rel === '.github/ROADMAP.md') return false;
  if (rel === 'tests/stage12b2-ui.mjs') return false;
  return /\.(html|js|mjs|css|py|yml)$/.test(rel);
});

for (const f of scannedFiles) {
  const rel = path.relative(ROOT, f);
  const src = fs.readFileSync(f, 'utf8');
  for (const retiredFile of RETIRED_UI) {
    ok(!src.includes(retiredFile), `${rel} must not reference retired ${retiredFile}`);
  }
  ok(!src.includes('OSCStage7B'), `${rel} must not reference retired OSCStage7B`);
}

console.log(`stage12b2-ui passed (${checks} assertions)`);
