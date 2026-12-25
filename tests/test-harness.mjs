/**
 * Shared Playwright browser-launch, URL-resolution, and third-party
 * network-isolation harness for Open Science Learning regression suites.
 *
 * Re-exports all helpers from ./test-network.mjs so existing consumers
 * continue working without modification.
 */

import { mkdir } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import {
  attachFailureDiagnostics,
  createDiagnostics,
  isolateThirdParty
} from './test-network.mjs';

export { attachFailureDiagnostics, createDiagnostics, isolateThirdParty };

export const BROWSER_TYPES = Object.freeze({ chromium, firefox, webkit });

export function resolveBrowserName(defaultBrowser = 'chromium') {
  const raw = process.env.PW_BROWSER || process.env.BROWSER_ENGINE || defaultBrowser;
  const name = String(raw).toLowerCase();
  if (!BROWSER_TYPES[name]) {
    throw new Error(`PW_BROWSER must be chromium, firefox, or webkit (got "${raw}")`);
  }
  return name;
}

export function getBrowserType(name = resolveBrowserName()) {
  const key = String(name).toLowerCase();
  const type = BROWSER_TYPES[key];
  if (!type) {
    throw new Error(`PW_BROWSER must be chromium, firefox, or webkit (got "${name}")`);
  }
  return type;
}

export function resolveBaseUrl({ trailingSlash = true } = {}) {
  const raw = process.env.OSC_BASE || process.env.BASE_URL || 'http://127.0.0.1:8000/';
  if (trailingSlash) {
    return raw.endsWith('/') ? raw : `${raw}/`;
  }
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

export async function launchBrowser(options = {}) {
  const { browserName = resolveBrowserName(), ...launchOptions } = options;
  const browserType = getBrowserType(browserName);
  const resolved = { headless: true, ...launchOptions };
  if (browserName === 'chromium' && resolved.executablePath === undefined && process.env.CHROMIUM_PATH) {
    resolved.executablePath = process.env.CHROMIUM_PATH;
  }
  return browserType.launch(resolved);
}

export async function createIsolatedContext(browser, options = {}) {
  const {
    baseUrl = resolveBaseUrl(),
    diagnostics = null,
    ...contextOptions
  } = options;
  const context = await browser.newContext(contextOptions);
  await isolateThirdParty(context, baseUrl, diagnostics);
  return context;
}

export async function createIsolatedPage(browser, options = {}) {
  const {
    baseUrl = resolveBaseUrl(),
    diagnostics = null,
    label = null,
    ...pageOptions
  } = options;
  const page = await browser.newPage(pageOptions);
  await isolateThirdParty(page, baseUrl, diagnostics);
  if (diagnostics && label) {
    attachFailureDiagnostics(page, baseUrl, label, diagnostics);
  }
  return page;
}

export async function setControlValue(page, id, value) {
  await page.locator(`#${id}`).evaluate((el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

export async function ensureDir(dirPath) {
  await mkdir(dirPath, { recursive: true });
}
