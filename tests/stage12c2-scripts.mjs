import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let checks = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}

const EXTRACTED = [
  {
    html: 'induction.html',
    js: 'induction.js',
    minBytes: 13000,
    expectedInlineCount: 0,
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lab-models.js', defer: false },
      { src: 'lab-format.js', defer: false },
      { src: 'lab-3d.js', defer: false },
      { src: 'induction-3d.js', defer: false },
      { src: 'induction.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCUtils',
      'window.OSCModels',
      'OSCInduction3D',
      "Y=n('emfScale')",
    ],
  },
  {
    html: 'polarization.html',
    js: 'polarization.js',
    minBytes: 11000,
    expectedInlineCount: 0,
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lab-models.js', defer: false },
      { src: 'lab-3d.js', defer: false },
      { src: 'polarization-3d.js', defer: false },
      { src: 'polarization.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCUtils',
      'window.OSCModels',
      'OSCPolarization3D',
      'syncViewUI()',
    ],
  },
  {
    html: 'lenses.html',
    js: 'lenses.js',
    minBytes: 10000,
    expectedInlineCount: 1, // Option A: retain the 346 B canvas DPR setup IIFE inline
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'lab-canvas.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lenses.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCUtils',
      '#6957a5',
      'narrowBench',
      'bind()',
    ],
  },
  {
    html: 'bridge-rectifier.html',
    js: 'bridge-rectifier.js',
    minBytes: 10000,
    expectedInlineCount: 0,
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lab-format.js', defer: false },
      { src: 'lab-svg.js', defer: false },
      { src: 'lab-models.js', defer: false },
      { src: 'bridge-rectifier.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCUtils',
      'window.OSCModels',
      'advancingPhase',
      'update();',
    ],
  },
];

const SCRIPT_RE = /<script([^>]*)>([\s\S]*?)<\/script>/gi;

for (const spec of EXTRACTED) {
  const jsPath = path.join(ROOT, spec.js);
  const htmlPath = path.join(ROOT, spec.html);

  // 1. Extracted JS file exists, meets size floor, parses cleanly, and has zero em dashes
  ok(fs.existsSync(jsPath), `${spec.js} must exist`);
  const jsSrc = fs.readFileSync(jsPath, 'utf8');
  const jsBytes = Buffer.byteLength(jsSrc, 'utf8');
  ok(jsBytes >= spec.minBytes, `${spec.js} must be >= ${spec.minBytes} B (got ${jsBytes})`);
  ok(!jsSrc.includes('\u2014'), `${spec.js} must contain zero em dashes`);
  let parseOk = false;
  try {
    new vm.Script(jsSrc, { filename: spec.js });
    parseOk = true;
  } catch (err) {
    assert.fail(`${spec.js} failed JS syntax check: ${err.message}`);
  }
  ok(parseOk, `${spec.js} must parse as valid JavaScript`);

  for (const token of spec.requiredTokens) {
    ok(jsSrc.includes(token), `${spec.js} must include expected token ${token}`);
  }

  // 2. HTML page preserves expected inline count and exact external script ordering + attributes
  const html = fs.readFileSync(htmlPath, 'utf8');
  const foundExternal = [];
  const inlineBodies = [];
  for (const m of html.matchAll(SCRIPT_RE)) {
    const attrs = m[1] || '';
    if (/application\/ld\+json/i.test(attrs)) continue;
    const srcMatch = attrs.match(/\bsrc\s*=\s*"([^"]+)"/i);
    if (srcMatch) {
      foundExternal.push({
        src: srcMatch[1],
        defer: /\bdefer\b/i.test(attrs),
        async: /\basync\b/i.test(attrs),
        isModule: /\btype\s*=\s*['"]?module['"]?/i.test(attrs),
        body: m[2] || '',
      });
    } else {
      inlineBodies.push(m[2] || '');
    }
  }

  ok(
    inlineBodies.length === spec.expectedInlineCount,
    `${spec.html} must have ${spec.expectedInlineCount} non-JSON-LD inline <script> block(s) (found ${inlineBodies.length})`
  );

  if (spec.html === 'lenses.html') {
    const dprBody = inlineBodies[0] || '';
    ok(dprBody.includes('devicePixelRatio'), 'lenses.html retained inline block must be the canvas DPR setup IIFE');
    ok(Buffer.byteLength(dprBody, 'utf8') === 346, `lenses.html retained DPR IIFE must be 346 B (got ${Buffer.byteLength(dprBody, 'utf8')})`);
    const dprIdx = html.indexOf('window.devicePixelRatio');
    const lensesJsIdx = html.indexOf('<script src="lenses.js"></script>');
    ok(dprIdx >= 0 && lensesJsIdx > dprIdx, 'lenses.html must run the DPR IIFE before lenses.js');
  }

  ok(
    foundExternal.length === spec.orderedScripts.length,
    `${spec.html} must have exactly ${spec.orderedScripts.length} external scripts (found ${foundExternal.length})`
  );

  for (let i = 0; i < spec.orderedScripts.length; i++) {
    const expected = spec.orderedScripts[i];
    const actual = foundExternal[i];
    ok(actual && actual.src === expected.src, `${spec.html} script[${i}] must be ${expected.src} (got ${actual?.src})`);
    ok(actual && actual.defer === expected.defer, `${spec.html} script[${i}] (${expected.src}) defer must be ${expected.defer}`);
    ok(actual && actual.async === false, `${spec.html} script[${i}] (${expected.src}) must not use async`);
    ok(actual && actual.isModule === false, `${spec.html} script[${i}] (${expected.src}) must not use type="module"`);
    ok(actual && actual.body.trim() === '', `${spec.html} script[${i}] (${expected.src}) must have empty tag body`);
  }
}

// 3. Protected < 10 KB tier boundary guard: next-largest labs remain untouched
const SUB_10KB_LABS = [
  ['diffraction-grating.html', 'diffraction-grating.js'],
  ['potential-divider.html', 'potential-divider.js'],
  ['line-spectra.html', 'line-spectra.js'],
  ['photoelectric.html', 'photoelectric.js'],
];

for (const [htmlFile, absentJs] of SUB_10KB_LABS) {
  ok(!fs.existsSync(path.join(ROOT, absentJs)), `${absentJs} must not exist (outside >10 KB Batch 12C scope)`);
  const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
  let inlineBytes = 0;
  for (const m of html.matchAll(SCRIPT_RE)) {
    const attrs = m[1] || '';
    if (/application\/ld\+json/i.test(attrs) || /\bsrc\s*=/i.test(attrs)) continue;
    inlineBytes += Buffer.byteLength(m[2] || '', 'utf8');
  }
  ok(inlineBytes > 0 && inlineBytes < 10000, `${htmlFile} must retain its <10 KB inline script untouched (got ${inlineBytes} B)`);
}

console.log(`stage12c2-scripts passed (${checks} assertions)`);
