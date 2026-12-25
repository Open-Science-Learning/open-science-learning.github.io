import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TESTS_DIR = path.join(ROOT, 'tests');
const WORKFLOW_PATH = path.join(ROOT, '.github', 'workflows', 'lab-checks.yml');

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}

const CI_PLAYWRIGHT_SUITES = [
  'accessibility-browser.mjs',
  'browser-checks.mjs',
  'science-browser.mjs',
  'science-explanations.mjs',
  'seo-browser.mjs',
  'stage10a-scaling.mjs',
  'stage10b-visual.mjs',
  'stage10c-visual.mjs',
  'stage11-visual.mjs',
  'stage14a-browser.mjs',
  'stage14b-browser.mjs',
  'stage14c-browser.mjs',
  'stage15g-browser.mjs',
  'stage15h-browser.mjs',
  'stage4a-audit.mjs',
  'stage4b-audit.mjs',
  'stage4c-audit.mjs',
  'stage4d-audit.mjs',
  'stage4e-audit.mjs',
  'stage4f-audit.mjs',
  'stage4g-audit.mjs',
  'stage4h-audit.mjs',
  'stage7b-browser.mjs',
  'stage7c-browser.mjs',
  'stage7d-browser.mjs',
  'stage7e-browser.mjs',
  'stage7f1-browser.mjs',
  'stage7f2-browser.mjs',
  'stage7g-browser.mjs',
  'webkit-reliability.mjs'
];

const NON_CI_PLAYWRIGHT_SUITES = [
  'motion-webkit-controlled.mjs',
  'motion-webkit-corrected.mjs',
  'motion-webkit-diagnostic.mjs',
  'performance-browser.mjs',
  'performance-comparison.mjs',
  'performance-stability.mjs',
  'production-verification.mjs'
];

const EXPECTED_HARNESS_EXPORTS = [
  'BROWSER_TYPES',
  'resolveBrowserName',
  'getBrowserType',
  'resolveBaseUrl',
  'launchBrowser',
  'createIsolatedContext',
  'createIsolatedPage',
  'setControlValue',
  'ensureDir',
  'createDiagnostics',
  'isolateThirdParty',
  'attachFailureDiagnostics'
];

// 1. Verify tests/test-harness.mjs exists, parses cleanly, has zero em dashes, and declares all exports.
const harnessPath = path.join(TESTS_DIR, 'test-harness.mjs');
check(fs.existsSync(harnessPath), 'tests/test-harness.mjs must exist');
const harnessSrc = fs.readFileSync(harnessPath, 'utf8');
check(!harnessSrc.includes('\u2014'), 'tests/test-harness.mjs must contain zero em dashes');
execFileSync(process.execPath, ['--check', harnessPath], { stdio: 'pipe' });
assertions++;
check(harnessSrc.includes("from './test-network.mjs'"), 'tests/test-harness.mjs must import from ./test-network.mjs');
check(harnessSrc.includes("from 'playwright'"), 'tests/test-harness.mjs must import from playwright');
for (const name of EXPECTED_HARNESS_EXPORTS) {
  const re = new RegExp(`export\\s+(?:async\\s+function|function|const)\\s+${name}\\b|export\\s*\\{[^}]*\\b${name}\\b`);
  check(re.test(harnessSrc), `tests/test-harness.mjs must export ${name}`);
}

// 2. Verify tests/test-network.mjs remains intact with all three legacy exports.
const netPath = path.join(TESTS_DIR, 'test-network.mjs');
check(fs.existsSync(netPath), 'tests/test-network.mjs must exist');
const netMod = await import('./test-network.mjs');
for (const fn of ['createDiagnostics', 'isolateThirdParty', 'attachFailureDiagnostics']) {
  check(typeof netMod[fn] === 'function', `tests/test-network.mjs must export function ${fn}`);
}

// 3. Verify all 30 CI-wired Playwright suites exist, parse, use ./test-harness.mjs, and do not import playwright directly.
const workflowSrc = fs.readFileSync(WORKFLOW_PATH, 'utf8');
check(workflowSrc.includes('node tests/stage12d-harness.mjs'), 'lab-checks.yml must invoke tests/stage12d-harness.mjs');

for (const file of CI_PLAYWRIGHT_SUITES) {
  const fullPath = path.join(TESTS_DIR, file);
  check(fs.existsSync(fullPath), `CI suite tests/${file} must exist`);
  const src = fs.readFileSync(fullPath, 'utf8');
  execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
  assertions++;
  check(
    /from\s+['"]\.\/test-harness\.mjs['"]/.test(src),
    `tests/${file} must import from ./test-harness.mjs`
  );
  check(
    !/from\s+['"]playwright['"]/.test(src),
    `tests/${file} must not import directly from playwright`
  );
  check(
    !/\{\s*chromium\s*,\s*firefox\s*,\s*webkit\s*\}/.test(src),
    `tests/${file} must not duplicate raw { chromium, firefox, webkit } engine map`
  );
  check(
    workflowSrc.includes(`tests/${file}`),
    `lab-checks.yml must retain invocation of tests/${file}`
  );
}

// 4. Verify all 7 non-CI Playwright suites remain present and parse cleanly.
for (const file of NON_CI_PLAYWRIGHT_SUITES) {
  const fullPath = path.join(TESTS_DIR, file);
  check(fs.existsSync(fullPath), `Non-CI suite tests/${file} must remain present`);
  execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
  assertions++;
}

// 5. Verify runtime behaviour of tests/test-harness.mjs when Playwright is available (CI and local Playwright envs).
let harnessMod = null;
try {
  harnessMod = await import('./test-harness.mjs');
} catch (err) {
  if (!err || err.code !== 'ERR_MODULE_NOT_FOUND') throw err;
}

if (harnessMod) {
  for (const name of EXPECTED_HARNESS_EXPORTS) {
    check(name in harnessMod, `Runtime module tests/test-harness.mjs must expose ${name}`);
  }
  check(Object.isFrozen(harnessMod.BROWSER_TYPES), 'BROWSER_TYPES must be frozen');
  check(harnessMod.createDiagnostics === netMod.createDiagnostics, 'createDiagnostics re-export must preserve identity');
  check(harnessMod.isolateThirdParty === netMod.isolateThirdParty, 'isolateThirdParty re-export must preserve identity');
  check(harnessMod.attachFailureDiagnostics === netMod.attachFailureDiagnostics, 'attachFailureDiagnostics re-export must preserve identity');

  const prevPw = process.env.PW_BROWSER;
  const prevBe = process.env.BROWSER_ENGINE;
  const prevOsc = process.env.OSC_BASE;
  const prevBase = process.env.BASE_URL;
  try {
    delete process.env.PW_BROWSER;
    delete process.env.BROWSER_ENGINE;
    check(harnessMod.resolveBrowserName() === 'chromium', 'resolveBrowserName defaults to chromium');
    process.env.PW_BROWSER = 'FIREFOX';
    check(harnessMod.resolveBrowserName() === 'firefox', 'resolveBrowserName normalises case');
    process.env.PW_BROWSER = 'invalid-engine';
    let threw = false;
    try {
      harnessMod.resolveBrowserName();
    } catch {
      threw = true;
    }
    check(threw, 'resolveBrowserName rejects unsupported browser names');

    delete process.env.OSC_BASE;
    delete process.env.BASE_URL;
    check(harnessMod.resolveBaseUrl() === 'http://127.0.0.1:8000/', 'resolveBaseUrl defaults with trailing slash');
    check(harnessMod.resolveBaseUrl({ trailingSlash: false }) === 'http://127.0.0.1:8000', 'resolveBaseUrl strips trailing slash when requested');
    process.env.BASE_URL = 'http://127.0.0.1:9000';
    check(harnessMod.resolveBaseUrl() === 'http://127.0.0.1:9000/', 'resolveBaseUrl honours BASE_URL and appends slash');
    process.env.OSC_BASE = 'http://127.0.0.1:9100/';
    check(harnessMod.resolveBaseUrl({ trailingSlash: false }) === 'http://127.0.0.1:9100', 'resolveBaseUrl prefers OSC_BASE over BASE_URL');
  } finally {
    if (prevPw === undefined) delete process.env.PW_BROWSER; else process.env.PW_BROWSER = prevPw;
    if (prevBe === undefined) delete process.env.BROWSER_ENGINE; else process.env.BROWSER_ENGINE = prevBe;
    if (prevOsc === undefined) delete process.env.OSC_BASE; else process.env.OSC_BASE = prevOsc;
    if (prevBase === undefined) delete process.env.BASE_URL; else process.env.BASE_URL = prevBase;
  }
}

// 6. Verify this test file itself contains zero em dashes.
const selfSrc = fs.readFileSync(path.join(TESTS_DIR, 'stage12d-harness.mjs'), 'utf8');
check(!selfSrc.includes('\u2014'), 'tests/stage12d-harness.mjs must contain zero em dashes');

console.log(`Stage 12D harness contract checks passed: ${assertions} assertions (${harnessMod ? 'static + runtime' : 'static; runtime verified in Playwright CI'})`);
