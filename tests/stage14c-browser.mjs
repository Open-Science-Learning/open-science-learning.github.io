import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDiagnostics, isolateThirdParty, attachFailureDiagnostics } from './test-network.mjs';

const base = process.env.OSC_BASE || 'http://127.0.0.1:8000/';
const types = { chromium, firefox, webkit };
const browserName = process.env.PW_BROWSER || 'chromium';
if (!types[browserName]) throw new Error('PW_BROWSER must be chromium, firefox, or webkit');
const shotDir = process.env.STAGE14C_SHOT_DIR || '';
if (shotDir && browserName === 'chromium') fs.mkdirSync(shotDir, { recursive: true });

// Explicitly documented dense secondary toolbar / table-row button exceptions (40 px mobile height floor).
const SECONDARY_40PX_SELECTORS = [
  '.cb-part-editor button',
  '.ef-view-bar button',
  '.hl-toolbar button',
  '.hl-obs-bar button',
  '.ind-view-bar button',
  'td button',
  '.mf-toolbar button',
  '.mf-presets button',
  '.load-head button',
  '.pol-toolbar button',
  '.tr3d-btn-group button',
].join(', ');

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

const SLIDER_SWEEP_LABS = [
  'pendulum.html',
  'ohms-law.html',
  'ac-rlc.html',
  'bridge-rectifier.html',
  'electric-field.html',
  'magnetic-force.html',
  'first-law.html',
  'transformers.html',
];

const THREE_D_LABS = new Set([
  'polarization.html',
  'magnetic-force.html',
  'hubble-law.html',
  'induction.html',
  'electric-field.html',
  'transformers.html',
  'motors-generators.html',
]);

const SHOT_TARGETS = new Map([
  ['index.html', new Set([768, 390])],
  ['circuit-builder.html', new Set([768, 390])],
  ['electric-field.html', new Set([768, 390])],
  ['magnetic-force.html', new Set([768, 390])],
  ['line-spectra.html', new Set([768, 390])],
  ['moments.html', new Set([390])],
  ['damping.html', new Set([390])],
  ['stellar-life-cycle.html', new Set([390])],
  ['transformers.html', new Set([768, 390])],
  ['pendulum.html', new Set([768, 390])],
  ['uncertainties.html', new Set([768, 390])],
]);

const browser = await types[browserName].launch({
  headless: true,
  executablePath: browserName === 'chromium' ? process.env.CHROMIUM_PATH || undefined : undefined,
});

let assertions = 0;
const problems = [];

try {
  // Discover all 49 laboratory URLs from index.html.
  const indexCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const indexPage = await indexCtx.newPage();
  await isolateThirdParty(indexPage, base);
  await indexPage.goto(base + 'index.html', { waitUntil: 'domcontentloaded' });
  const labPaths = await indexPage.locator('a.tile').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  assert.equal(labPaths.length, 49, 'Stage 14C suite must cover all 49 laboratories');
  assertions++;
  await indexCtx.close();

  const pages = ['index.html', ...labPaths];

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await ctx.newPage();
    const diag = createDiagnostics();
    await isolateThirdParty(page, base, diag);
    attachFailureDiagnostics(page, base, `stage14c-${vp.name}`, diag);

    for (const relPath of pages) {
      await page.goto(base + relPath, { waitUntil: 'domcontentloaded' });
      if (relPath !== 'index.html') {
        await page.locator('.osc-nav').waitFor({ timeout: 10000 });
      }
      await page.waitForTimeout(40);

      // 1. Viewport, overflow, clipping, skip-link existence, touch targets, tabular-nums, and focus contrast.
      const audit = await page.evaluate(({ secondarySelector, vpWidth, isHome, is3D }) => {
        const rgb = (value) => {
          const m = value && value.match(/rgba?\(([^)]+)\)/);
          if (!m) return null;
          const p = m[1].split(',').map((x) => parseFloat(x));
          return [p[0], p[1], p[2], p[3] ?? 1];
        };
        const composite = (fg, bg) => {
          const a = fg[3];
          return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1);
        };
        const lum = (c) => {
          const v = c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
          return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
        };
        const contrast = (c1, c2) => {
          const l1 = lum(c1);
          const l2 = lum(c2);
          return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        };
        const adjacentBgForOutline = (el) => {
          // Outline with positive outline-offset renders against the parent container's background.
          const start = el.parentElement || document.body;
          const chain = [];
          for (let n = start; n && n !== document.documentElement; n = n.parentElement) {
            const c = rgb(getComputedStyle(n).backgroundColor);
            if (c) chain.push(c);
          }
          let col = [255, 255, 255, 1];
          for (let i = chain.length - 1; i >= 0; i--) col = composite(chain[i], col);
          return col;
        };
        const visible = (e) => {
          const s = getComputedStyle(e);
          const r = e.getBoundingClientRect();
          if (e.closest('[aria-hidden="true"],[hidden]') || s.display === 'none' || s.visibility === 'hidden' || r.width <= 0 || r.height <= 0) {
            return false;
          }
          for (let p = e.parentElement; p; p = p.parentElement) {
            if (p.tagName === 'DETAILS' && !p.open && !p.querySelector(':scope > summary')?.contains(e)) {
              return false;
            }
          }
          return true;
        };

        const vpMeta = document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '';
        const pinchPreserved = /width=device-width/i.test(vpMeta) && !/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(vpMeta);
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;

        const skip = document.querySelector('a.skip-link');
        const main = document.querySelector('main');
        const skipRect = skip ? skip.getBoundingClientRect() : null;
        const skipValid = Boolean(
          skip &&
          main &&
          main.id &&
          skip.getAttribute('href') === '#' + main.id &&
          skipRect.left >= -1 &&
          skipRect.width <= 2 &&
          skipRect.height <= 2
        );

        // Touch targets: universal >= 24x24 px; mobile 390px primary >= 44px height, documented secondary >= 40px height.
        const targetSelectors = [
          'button',
          'a.cta',
          'header nav a',
          '.related-labs a',
          '.osc-nav a',
          '.osc-nav select',
          '.osc-lab-feedback',
          'summary',
          'input[type="range"]',
          'select',
        ].join(', ');

        const smallTargets = [];
        for (const el of document.querySelectorAll(targetSelectors)) {
          if (!visible(el)) continue;
          const r = el.getBoundingClientRect();
          const label = (el.id || el.className || el.tagName).toString().slice(0, 40);
          if (r.width + 0.5 < 24 || r.height + 0.5 < 24) {
            smallTargets.push(`${label} (${r.width.toFixed(1)}x${r.height.toFixed(1)} < 24x24)`);
            continue;
          }
          if (vpWidth <= 390) {
            const isSecondary = el.matches(secondarySelector);
            const minH = isSecondary ? 40 : 44;
            if (r.height + 0.5 < minH) {
              smallTargets.push(`${label} (h=${r.height.toFixed(1)} < ${minH})`);
            }
          }
        }

        // Clipped controls.
        const clipped = [];
        for (const el of document.querySelectorAll('input, select, button, a')) {
          if (!visible(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.left < -1 || r.right > window.innerWidth + 1) {
            clipped.push((el.id || el.textContent.trim()).slice(0, 30));
          }
        }

        // Live readouts tabular-nums check.
        const nonTabular = [];
        for (const el of document.querySelectorAll('output, .result')) {
          if (!visible(el)) continue;
          const fvn = getComputedStyle(el).fontVariantNumeric || '';
          if (!fvn.includes('tabular-nums')) {
            nonTabular.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''));
          }
        }

        // Focus-indicator contrast check helper for specific elements (using programmatic focus + :focus-visible simulation via keyboard in outer loop).
        // Here we check adjacent bg + declared outline style on key controls when focused.
        const summaryCount = document.querySelectorAll('details > summary').length;
        const oscNavLinks = isHome ? 0 : document.querySelectorAll('.osc-nav a').length;
        const has3DFocusable = is3D ? Boolean(document.querySelector('svg[tabindex="0"]')) : true;
        const clippedBtnText = [...document.querySelectorAll('.damping-types button')]
          .filter(visible)
          .filter((b) => b.scrollWidth > b.clientWidth + 1)
          .map((b) => b.id || b.textContent.trim().slice(0, 24));

        return {
          pinchPreserved,
          overflow,
          skipValid,
          smallTargets: smallTargets.slice(0, 10),
          clipped: clipped.slice(0, 10),
          nonTabular: nonTabular.slice(0, 10),
          summaryCount,
          oscNavLinks,
          has3DFocusable,
          clippedBtnText,
          heroContrastBg: isHome ? adjacentBgForOutline(document.querySelector('.hero a.cta')) : null,
        };
      }, {
        secondarySelector: SECONDARY_40PX_SELECTORS,
        vpWidth: vp.width,
        isHome: relPath === 'index.html',
        is3D: THREE_D_LABS.has(relPath),
      });

      if (!audit.pinchPreserved) problems.push(`${relPath}@${vp.width}: pinch-to-zoom viewport altered`);
      if (audit.overflow) problems.push(`${relPath}@${vp.width}: horizontal document overflow`);
      if (!audit.skipValid) problems.push(`${relPath}@${vp.width}: skip-to-main link missing, invalid target, or shifted`);
      if (audit.smallTargets.length) problems.push(`${relPath}@${vp.width}: undersized touch targets: ${audit.smallTargets.join('; ')}`);
      if (audit.clipped.length) problems.push(`${relPath}@${vp.width}: clipped controls: ${audit.clipped.join(', ')}`);
      if (audit.nonTabular.length) problems.push(`${relPath}@${vp.width}: live readouts missing tabular-nums: ${audit.nonTabular.join(', ')}`);
      if (!audit.has3DFocusable) problems.push(`${relPath}@${vp.width}: 3D SVG missing tabindex="0"`);
      if (audit.clippedBtnText.length) problems.push(`${relPath}@${vp.width}: clipped button text: ${audit.clippedBtnText.join(', ')}`);
      assertions += 6;

      // 2. Skip-to-main keyboard traversal + actual focus movement on desktop (all 50 pages).
      if (vp.width === 1440) {
        await page.keyboard.press('Tab');
        const skipFocused = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || !el.classList.contains('skip-link')) return { ok: false, tag: el?.tagName || 'NONE' };
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          const rgb = (v) => {
            const m = v && v.match(/rgba?\(([^)]+)\)/);
            if (!m) return null;
            const p = m[1].split(',').map(Number);
            return [p[0], p[1], p[2], p[3] ?? 1];
          };
          const lum = (c) => {
            const v = c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
            return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
          };
          const cr = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
          const outlineCol = rgb(s.outlineColor);
          const pageBg = rgb(getComputedStyle(document.body).backgroundColor) || [243, 246, 245, 1];
          return {
            ok: r.width >= 100 && r.height >= 40 && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2,
            ratio: outlineCol ? cr(outlineCol, pageBg) : 0,
            w: r.width,
            h: r.height,
          };
        });
        if (!skipFocused.ok || skipFocused.ratio < 3.0) {
          problems.push(`${relPath}@1440: skip-link focus visibility/contrast failed (${JSON.stringify(skipFocused)})`);
        }

        // Capture homepage skip-link visible-on-focus screenshot.
        if (relPath === 'index.html' && shotDir && browserName === 'chromium') {
          await page.screenshot({ path: path.join(shotDir, 'index-1440-skip-focus.png'), fullPage: false });
        }

        await page.keyboard.press('Enter');
        const mainFocused = await page.evaluate(() => document.activeElement?.tagName === 'MAIN');
        if (!mainFocused) {
          problems.push(`${relPath}@1440: activating skip-link did not move keyboard focus to <main>`);
        }
        assertions += 2;
      }

      // 3. Representative screenshots at 768 / 390 px (Chromium only).
      if (shotDir && browserName === 'chromium' && SHOT_TARGETS.get(relPath)?.has(vp.width)) {
        const stem = relPath.replace('.html', '');
        await page.screenshot({ path: path.join(shotDir, `${stem}-${vp.width}.png`), fullPage: false });
      }
    }

    // 4. Focus indicator contrast verification on actual rendered controls (hero CTA, summary, button, .osc-nav a, 3D SVG).
    if (vp.width === 1440) {
      const focusCases = [
        { path: 'index.html', selector: '.hero a.cta', label: 'hero CTA on dark background' },
        { path: 'index.html', selector: 'details.domain > summary', label: 'homepage domain summary' },
        { path: 'pendulum.html', selector: 'details > summary', label: 'lab explain-the-science summary' },
        { path: 'pendulum.html', selector: 'button#pause', label: 'ordinary button on light surface' },
        { path: 'pendulum.html', selector: '.osc-nav a', label: 'dynamic .osc-nav link' },
        { path: 'magnetic-force.html', selector: 'svg[tabindex="0"]', label: '3D interactive SVG' },
      ];
      for (const fc of focusCases) {
        await page.goto(base + fc.path, { waitUntil: 'domcontentloaded' });
        if (fc.path !== 'index.html') await page.locator('.osc-nav').waitFor({ timeout: 10000 });
        // Use keyboard focus by focusing target and checking :focus-visible outline or verifying Tab lands on it.
        const loc = page.locator(fc.selector).first();
        await loc.scrollIntoViewIfNeeded();
        // Trigger keyboard modality first so :focus-visible activates on programmatic focus in all engines.
        await page.keyboard.press('Tab');
        const res = await loc.evaluate((el) => {
          el.focus();
          const s = getComputedStyle(el);
          const rgb = (v) => {
            const m = v && v.match(/rgba?\(([^)]+)\)/);
            if (!m) return null;
            const p = m[1].split(',').map(Number);
            return [p[0], p[1], p[2], p[3] ?? 1];
          };
          const composite = (fg, bg) => {
            const a = fg[3];
            return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1);
          };
          const lum = (c) => {
            const v = c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
            return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
          };
          const cr = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
          const chain = [];
          for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
            const c = rgb(getComputedStyle(n).backgroundColor);
            if (c) chain.push(c);
          }
          let bg = [255, 255, 255, 1];
          for (let i = chain.length - 1; i >= 0; i--) bg = composite(chain[i], bg);
          const oc = rgb(s.outlineColor);
          return {
            style: s.outlineStyle,
            width: parseFloat(s.outlineWidth),
            color: s.outlineColor,
            ratio: oc ? +cr(oc, bg).toFixed(2) : 0,
          };
        });
        if (res.style === 'none' || res.width < 2 || res.ratio < 3.0) {
          problems.push(`Focus indicator failed on ${fc.path} (${fc.label}): ${JSON.stringify(res)}`);
        }
        assertions++;
      }
    }

    // 5. Dynamic readout & card height stability across representative slider sweeps (1440 & 390 px).
    if (vp.width === 1440 || vp.width === 390) {
      for (const lab of SLIDER_SWEEP_LABS) {
        await page.goto(base + lab, { waitUntil: 'domcontentloaded' });
        await page.locator('.osc-nav').waitFor({ timeout: 10000 });
        const sweep = await page.evaluate(() => {
          const slider = document.querySelector('main input[type="range"]');
          const resultEl = document.querySelector('main .result');
          if (!slider) return { ok: true, skipped: true };
          const min = parseFloat(slider.min || '0');
          const max = parseFloat(slider.max || '100');
          const heights = [];
          let clipped = false;
          let overflowed = false;
          for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
            slider.value = String(min + (max - min) * frac);
            slider.dispatchEvent(new Event('input', { bubbles: true }));
            slider.dispatchEvent(new Event('change', { bubbles: true }));
            if (resultEl) {
              const r = resultEl.getBoundingClientRect();
              heights.push(r.height);
              if (resultEl.scrollHeight > resultEl.clientHeight + 2) clipped = true;
            }
            if (document.documentElement.scrollWidth > window.innerWidth + 1) overflowed = true;
          }
          const delta = heights.length ? Math.max(...heights) - Math.min(...heights) : 0;
          // Allow up to 2 lines (~48 px) of legitimate content expansion when scientific wording changes, zero clipping, zero overflow.
          return { ok: !clipped && !overflowed && delta <= 48, delta: +delta.toFixed(1), clipped, overflowed };
        });
        if (!sweep.ok) {
          problems.push(`Slider sweep stability failed on ${lab}@${vp.width}: ${JSON.stringify(sweep)}`);
        }
        assertions++;
      }
    }

    // 6. Explicit regression checks on deliberate design boundaries (desktop).
    if (vp.width === 1440) {
      await page.goto(base + 'first-law.html', { waitUntil: 'domcontentloaded' });
      const flText = await page.locator('main').textContent();
      assert.ok(/Work done on gas/i.test(flText), 'first-law.html sign convention label preserved');
      assertions++;

      await page.goto(base + 'transformers.html', { waitUntil: 'domcontentloaded' });
      const trText = await page.locator('main').textContent();
      assert.ok(!/load resistance/i.test(trText), 'transformers.html boundary preserved (no load resistance UI)');
      assertions++;
    }

    if (diag.failedRequests.length || diag.pageErrors.length) {
      problems.push(`Runtime/network errors on ${vp.name}: ${JSON.stringify({ failedRequests: diag.failedRequests, pageErrors: diag.pageErrors })}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ browser: browserName, assertions, problemsCount: problems.length, problems: problems.slice(0, 20) }, null, 2));
assert.equal(problems.length, 0, `Stage 14C responsive & accessibility failures:\n${problems.slice(0, 15).join('\n')}`);
