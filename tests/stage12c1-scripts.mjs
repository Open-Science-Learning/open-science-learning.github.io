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
    html: 'circuit-builder.html',
    js: 'circuit-builder.js',
    minBytes: 35000,
    orderedScripts: [
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'models/circuits.js', defer: false },
      { src: 'circuit-builder.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCCircuits',
      'F2.solveNetwork',
      'F2.particleSpeed',
      'F2.samplePolyline',
      'F2.stepFuseDose',
    ],
  },
  {
    html: 'stellar-life-cycle.html',
    js: 'stellar-life-cycle.js',
    minBytes: 18000,
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lab-format.js', defer: false },
      { src: 'models/astrophysics.js', defer: false },
      { src: 'stellar-life-cycle.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCAstrophysics',
      'getTrack',
      'sampleTrack',
    ],
  },
  {
    html: 'electric-field.html',
    js: 'electric-field.js',
    minBytes: 15000,
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lab-models.js', defer: false },
      { src: 'lab-format.js', defer: false },
      { src: 'lab-3d.js', defer: false },
      { src: 'electric-field-3d.js', defer: false },
      { src: 'electric-field.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCUtils',
      'window.OSCModels',
      'OSCElectricField3D',
      'K=8.9875517923e9;',
    ],
    forbiddenPatterns: [/requestAnimationFrame/],
  },
  {
    html: 'ac-rlc.html',
    js: 'ac-rlc.js',
    minBytes: 12000,
    orderedScripts: [
      { src: 'lab-utils.js', defer: false },
      { src: 'site-footer.js', defer: true },
      { src: 'site-analytics.js', defer: true },
      { src: 'lab-format.js', defer: false },
      { src: 'lab-svg.js', defer: false },
      { src: 'lab-models.js', defer: false },
      { src: 'ac-rlc.js', defer: false },
      { src: 'lab-common.js', defer: true },
    ],
    requiredTokens: [
      'window.OSCModels',
      'acRlcInstantaneous',
      'playbackRate',
      'moveCursors',
      'update()',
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
  for (const pat of spec.forbiddenPatterns || []) {
    ok(!pat.test(jsSrc), `${spec.js} must not match forbidden pattern ${pat}`);
  }

  // 2. HTML page has zero non-JSON-LD inline scripts and preserves exact script ordering + attributes
  const html = fs.readFileSync(htmlPath, 'utf8');
  const foundExternal = [];
  let inlineCount = 0;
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
      inlineCount++;
    }
  }

  ok(inlineCount === 0, `${spec.html} must have 0 non-JSON-LD inline <script> blocks (found ${inlineCount})`);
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

// 3. Batch 12C-2 boundary guard: Group 2 labs remain untouched with inline scripts
const GROUP_2 = [
  ['induction.html', 'induction.js'],
  ['polarization.html', 'polarization.js'],
  ['lenses.html', 'lenses.js'],
  ['bridge-rectifier.html', 'bridge-rectifier.js'],
];

for (const [htmlFile, futureJs] of GROUP_2) {
  ok(!fs.existsSync(path.join(ROOT, futureJs)), `${futureJs} must not exist yet (gated for Batch 12C-2)`);
  const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
  let inlineBytes = 0;
  for (const m of html.matchAll(SCRIPT_RE)) {
    const attrs = m[1] || '';
    if (/application\/ld\+json/i.test(attrs) || /\bsrc\s*=/i.test(attrs)) continue;
    inlineBytes += Buffer.byteLength(m[2] || '', 'utf8');
  }
  ok(inlineBytes > 10000, `${htmlFile} must retain its >10 KB inline script until Batch 12C-2 (got ${inlineBytes} B)`);
}

console.log(`stage12c1-scripts passed (${checks} assertions)`);
