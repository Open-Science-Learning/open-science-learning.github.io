import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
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

const MODULES = [
  {
    file: 'models/mechanics.js',
    globalName: 'OSCMechanics',
    exports: ['buoyancy'],
  },
  {
    file: 'models/measurement.js',
    globalName: 'OSCMeasurement',
    exports: [
      'quantise', 'measurements', 'statistics', 'propagation', 'gradients',
      'pendulumPeriod', 'pendulumGravity', 'pendulumTrialPeriod', 'pendulumSummary',
      'pendulumUncertainty', 'pendulumStopwatchReading', 'pendulumGraphFit',
    ],
  },
  {
    file: 'models/thermal.js',
    globalName: 'OSCThermal',
    exports: ['STEFAN_BOLTZMANN', 'celsiusToKelvin', 'kelvinToCelsius', 'conduction', 'convection', 'radiation'],
  },
  {
    file: 'models/electromagnetism.js',
    globalName: 'OSCElectromagnetism',
    exports: ['machine', 'motorStep', 'generatorLoad', 'transformer', 'transformerWave'],
  },
  {
    file: 'models/circuits.js',
    globalName: 'OSCCircuits',
    exports: [
      'potentiometerState', 'metreBridge', 'wheatstoneBridge',
      'evalBranch', 'stepFuseDose', 'lampBrightness', 'ledBrightness',
      'solveNetwork', 'particleSpeed', 'samplePolyline', 'findCycleWires',
    ],
  },
  {
    file: 'models/medical-nuclear.js',
    globalName: 'OSCMedicalNuclear',
    exports: [
      'createRng', 'intersectRing', 'binToDetector', 'detectorPoint',
      'pointToLineDistance', 'sampleEvent', 'createBackprojectionGrid',
      'accumulateLOR', 'gridStats', 'findTopPeaks',
      'requireEvenDetectors', 'requireGridSize', 'requireBatchCount',
    ],
  },
  {
    file: 'models/astrophysics.js',
    globalName: 'OSCAstrophysics',
    exports: ['TRACKS', 'getTrack', 'getStage', 'sampleTrack', 'planckianRgb', 'limbDarkeningFactor', 'limbDarkeningStops'],
  },
  {
    file: 'models/modern-physics.js',
    globalName: 'OSCModernPhysics',
    exports: ['HC_KEV_PM', 'XRAY_TARGETS', 'xrayCutoffPm', 'xrayHalfValueLayer', 'xrayCharacteristicLines', 'xraySpectrumIntensity'],
  },
];

// 1. CommonJS + real-browser VM global contract across all 8 domain modules
for (const mod of MODULES) {
  const fullPath = path.join(ROOT, mod.file);
  ok(fs.existsSync(fullPath), `${mod.file} must exist`);
  const src = fs.readFileSync(fullPath, 'utf8');
  ok(!src.includes('\u2014'), `${mod.file} must not contain em dashes`);

  // CommonJS require()
  const cjsApi = require(fullPath);
  ok(cjsApi && typeof cjsApi === 'object', `${mod.file} CommonJS export must be an object`);
  ok(Object.isFrozen(cjsApi), `${mod.file} CommonJS export must be frozen`);
  eq(Object.keys(cjsApi).sort(), [...mod.exports].sort(), `${mod.file} CommonJS export keys match contract`);

  // Real-browser VM simulation (window === globalThis)
  const sandbox = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(src, sandbox, { filename: mod.file });
  const winApi = sandbox.window[mod.globalName];
  ok(winApi && typeof winApi === 'object', `${mod.file} must attach window.${mod.globalName}`);
  ok(winApi === sandbox.globalThis[mod.globalName], `window.${mod.globalName} must match globalThis.${mod.globalName}`);
  ok(Object.isFrozen(winApi), `window.${mod.globalName} must be frozen`);
  eq(Object.keys(winApi).sort(), [...mod.exports].sort(), `window.${mod.globalName} keys match contract`);

  for (const key of mod.exports) {
    eq(typeof winApi[key], typeof cjsApi[key], `${mod.file}:${key} typeof matches between browser and CommonJS`);
  }
}

// 2. HTML consumer script ordering: each domain module loads before its controller
const HTML_CONSUMERS = [
  ['density-upthrust.html', 'models/mechanics.js', 'density-upthrust.js'],
  ['motors-generators.html', 'models/electromagnetism.js', 'motors-generators.js'],
  ['uncertainties.html', 'models/measurement.js', 'uncertainties.js'],
  ['thermal-transfer.html', 'models/thermal.js', 'thermal-transfer.js'],
  ['transformers.html', 'models/electromagnetism.js', 'transformers.js'],
  ['potentiometer.html', 'models/circuits.js', 'potentiometer.js'],
  ['pet-scanning.html', 'models/medical-nuclear.js', 'pet-scanning.js'],
  ['circuit-builder.html', 'models/circuits.js', 'circuit-builder.js'],
  ['stellar-life-cycle.html', 'models/astrophysics.js', 'stellar-life-cycle.js'],
  ['stellar-radius.html', 'models/astrophysics.js', 'window.OSCAstrophysics'],
  ['xray.html', 'models/modern-physics.js', 'window.OSCModernPhysics'],
];

for (const [htmlFile, modelScript, controllerToken] of HTML_CONSUMERS) {
  const html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
  const modelIdx = html.indexOf(modelScript);
  const ctrlIdx = html.indexOf(controllerToken);
  ok(modelIdx >= 0, `${htmlFile} must load ${modelScript}`);
  ok(ctrlIdx >= 0, `${htmlFile} must reference ${controllerToken}`);
  ok(modelIdx < ctrlIdx, `${htmlFile} must load ${modelScript} before ${controllerToken}`);
}

for (const [jsFile, globalToken] of [
  ['circuit-builder.js', 'window.OSCCircuits'],
  ['stellar-life-cycle.js', 'window.OSCAstrophysics'],
]) {
  const src = fs.readFileSync(path.join(ROOT, jsFile), 'utf8');
  ok(src.includes(globalToken), `${jsFile} must reference ${globalToken}`);
}

// 3. lab-ui.js exposes OSCUI/OSC7UI without legacy model property, and no consumer reads OSC7UI.model
{
  const uiSrc = fs.readFileSync(path.join(ROOT, 'lab-ui.js'), 'utf8');
  const sandbox = { document: { getElementById: () => null, querySelector: () => null } };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(uiSrc, sandbox, { filename: 'lab-ui.js' });
  ok(sandbox.window.OSC7UI && typeof sandbox.window.OSC7UI.$ === 'function', 'lab-ui.js loads cleanly and exposes OSC7UI alias');
  ok(sandbox.window.OSC7UI === sandbox.window.OSCUI && !('model' in sandbox.window.OSC7UI), 'OSC7UI aliases OSCUI with no obsolete model property');

  const uiConsumers = [
    'density-upthrust.js', 'motors-generators.js', 'potentiometer.js',
    'thermal-transfer.js', 'transformers.js', 'uncertainties.js',
  ];
  for (const jsFile of uiConsumers) {
    const src = fs.readFileSync(path.join(ROOT, jsFile), 'utf8');
    ok(!src.includes('OSC7UI.model'), `${jsFile} must not access OSC7UI.model`);
    ok(!/\{\s*[^}]*\bmodel\b[^}]*\}\s*=\s*(?:window\.)?OSC7UI/.test(src), `${jsFile} must not destructure model from OSC7UI`);
  }
}

// 4. All 7 retired stage*-models.js files are absent and unreferenced across live code & tests
const RETIRED = [
  'stage7b-models.js', 'stage7c-models.js', 'stage7d-models.js',
  'stage7e-models.js', 'stage7f2-models.js', 'stage7g-models.js', 'stage8b-models.js',
];
for (const retiredFile of RETIRED) {
  ok(!fs.existsSync(path.join(ROOT, retiredFile)), `${retiredFile} must be retired`);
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
  if (rel === 'tests/stage12b1-models.mjs') return false;
  return /\.(html|js|mjs|css|py|yml)$/.test(rel);
});

for (const f of scannedFiles) {
  const rel = path.relative(ROOT, f);
  const src = fs.readFileSync(f, 'utf8');
  for (const retiredFile of RETIRED) {
    ok(!src.includes(retiredFile), `${rel} must not reference retired ${retiredFile}`);
  }
}

// 5. lab-models.js remains intact with all 25 HTML consumers
const labModelsHtmlConsumers = fs.readdirSync(ROOT)
  .filter(f => f.endsWith('.html'))
  .filter(f => fs.readFileSync(path.join(ROOT, f), 'utf8').includes('lab-models.js'));
eq(labModelsHtmlConsumers.length, 25, 'lab-models.js must retain all 25 HTML consumers untouched');

console.log(`stage12b1-models passed (${checks} assertions)`);
