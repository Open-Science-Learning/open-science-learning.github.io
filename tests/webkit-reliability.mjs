import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { createDiagnostics, isolateThirdParty, attachFailureDiagnostics } from './test-network.mjs';

const BASE = process.env.OSC_BASE || process.env.BASE_URL || 'http://127.0.0.1:8000/';
const ENGINE = (process.env.PW_BROWSER || process.env.BROWSER_ENGINE || 'chromium').toLowerCase();
const SHOT_DIR = process.env.WEBKIT_REL_SHOT_DIR || '';
const browserType = ENGINE === 'firefox' ? firefox : ENGINE === 'webkit' ? webkit : chromium;

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}

async function run() {
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const browser = await browserType.launch({
    headless: true,
    executablePath: ENGINE === 'chromium' ? process.env.CHROMIUM_PATH || undefined : undefined
  });

  try {
    /* Part A: first-law.html third-party isolation & YouTube embed integrity across 1280, 768, 390 px */
    for (const width of [1280, 768, 390]) {
      const diag = createDiagnostics();
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await isolateThirdParty(page, BASE, diag);
      attachFailureDiagnostics(page, BASE, `first-law-${width}`, diag);

      await page.goto(BASE + 'first-law.html', { waitUntil: 'load' });
      const section = page.locator('.video-walkthrough');
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(150);

      const embed = await page.evaluate(() => {
        const iframe = document.querySelector('.video-walkthrough iframe');
        const link = document.querySelector('.video-walkthrough a[href*="youtube.com/watch"]');
        const rect = iframe ? iframe.getBoundingClientRect() : null;
        return {
          hasIframe: !!iframe,
          src: iframe ? iframe.getAttribute('src') : null,
          title: iframe ? iframe.getAttribute('title') : null,
          allowfullscreen: iframe ? iframe.hasAttribute('allowfullscreen') : false,
          width: rect ? rect.width : 0,
          height: rect ? rect.height : 0,
          linkHref: link ? link.getAttribute('href') : null,
          linkTarget: link ? link.getAttribute('target') : null,
          linkRel: link ? link.getAttribute('rel') : null
        };
      });

      check(embed.hasIframe, `first-law @ ${width}px: video walkthrough iframe exists`);
      check(
        embed.src === 'https://www.youtube-nocookie.com/embed/aHeB1KC0OcA?start=1',
        `first-law @ ${width}px: iframe src preserved (got ${embed.src})`
      );
      check(Boolean(embed.title && embed.title.trim().length > 5), `first-law @ ${width}px: iframe has accessible title`);
      check(embed.allowfullscreen, `first-law @ ${width}px: iframe preserves allowfullscreen`);
      check(embed.width >= 200 && embed.height >= 120, `first-law @ ${width}px: iframe has valid dimensions (${embed.width}x${embed.height})`);
      check(embed.linkHref === 'https://www.youtube.com/watch?v=aHeB1KC0OcA&t=1s', `first-law @ ${width}px: external YouTube link preserved`);
      check(embed.linkTarget === '_blank' && embed.linkRel === 'noopener noreferrer', `first-law @ ${width}px: external link attributes preserved`);
      check(
        diag.blockedThirdParty.some((r) => r.url.includes('youtube-nocookie.com')),
        `first-law @ ${width}px: third-party YouTube iframe request isolated (${JSON.stringify(diag.blockedThirdParty)})`
      );
      check(diag.pageErrors.length === 0, `first-law @ ${width}px: zero page errors (${JSON.stringify(diag.pageErrors)})`);
      check(diag.failedRequests.length === 0, `first-law @ ${width}px: zero same-origin failed requests (${JSON.stringify(diag.failedRequests)})`);

      if (SHOT_DIR && ENGINE === 'webkit') {
        await page.screenshot({ path: path.join(SHOT_DIR, `first-law-webkit-${width}.png`), fullPage: false });
      }
      await ctx.close();
    }

    /* Part B: induction.html pointer pause/resume reliability stress test
       - WebKit: 30 consecutive runs at 390 px + 3 at 1280 px + 3 at 768 px (36 total)
       - Chromium/Firefox: 3 runs each at 1280, 768, 390 px (9 total) */
    const schedule =
      ENGINE === 'webkit'
        ? [...Array(3).fill(1280), ...Array(3).fill(768), ...Array(30).fill(390)]
        : [...Array(3).fill(1280), ...Array(3).fill(768), ...Array(3).fill(390)];

    let runsCompleted = 0;
    for (let i = 0; i < schedule.length; i++) {
      const width = schedule[i];
      const diag = createDiagnostics();
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await ctx.newPage();
      await isolateThirdParty(page, BASE, diag);
      attachFailureDiagnostics(page, BASE, `induction-run-${i + 1}-${width}`, diag);

      await page.goto(BASE + 'induction.html', { waitUntil: 'load' });
      await page.evaluate(() => {
        const btn = document.getElementById('freeze');
        window.__freezeTextNode = btn.firstChild;
        window.__pauseEvents = [];
        for (const ev of ['pointerdown', 'pointerup', 'click']) {
          btn.addEventListener(ev, () => window.__pauseEvents.push({ ev, label: btn.textContent, frozen }));
        }
      });

      await page.locator('#restart').click();
      // Let active requestAnimationFrame frames run before clicking Pause playback
      await page.waitForTimeout(50);

      const textNodeStable = await page.evaluate(() => document.getElementById('freeze').firstChild === window.__freezeTextNode);
      check(textNodeStable, `induction run ${i + 1} @ ${width}px: #freeze Text node must not be replaced per animation frame`);

      const freeze = page.locator('#freeze');
      await freeze.scrollIntoViewIfNeeded();
      await freeze.click();

      const paused = await page.evaluate(() => ({
        x,
        simNow,
        frozen,
        active,
        label: document.getElementById('freeze').textContent,
        events: window.__pauseEvents.slice()
      }));
      check(paused.label === 'Resume playback', `induction run ${i + 1} @ ${width}px: pause label (${JSON.stringify(paused)})`);
      check(paused.frozen === true, `induction run ${i + 1} @ ${width}px: frozen state true (${JSON.stringify(paused)})`);
      check(
        paused.events.some((e) => e.ev === 'pointerdown') &&
          paused.events.some((e) => e.ev === 'pointerup') &&
          paused.events.some((e) => e.ev === 'click'),
        `induction run ${i + 1} @ ${width}px: full pointerdown/pointerup/click sequence fired (${JSON.stringify(paused.events)})`
      );

      await page.waitForTimeout(120);
      const stillPaused = await page.evaluate(() => ({ x, simNow, frozen }));
      check(
        stillPaused.x === paused.x && stillPaused.simNow === paused.simNow && stillPaused.frozen === true,
        `induction run ${i + 1} @ ${width}px: simulation stayed frozen`
      );

      await freeze.click();
      const resumed = await page.evaluate(() => ({
        frozen,
        label: document.getElementById('freeze').textContent
      }));
      check(resumed.label === 'Pause playback' && resumed.frozen === false, `induction run ${i + 1} @ ${width}px: resume acknowledged`);
      await page.waitForFunction((old) => simNow > old.simNow && x > old.x, paused);
      check(diag.pageErrors.length === 0, `induction run ${i + 1} @ ${width}px: zero page errors (${JSON.stringify(diag.pageErrors)})`);
      check(diag.failedRequests.length === 0, `induction run ${i + 1} @ ${width}px: zero same-origin failed requests`);

      if (SHOT_DIR && ENGINE === 'webkit' && (i === 0 || i === 3 || i === 6)) {
        await page.screenshot({ path: path.join(SHOT_DIR, `induction-webkit-${width}.png`), fullPage: false });
      }
      await ctx.close();
      runsCompleted++;
    }

    console.log(
      JSON.stringify({
        suite: 'webkit-reliability',
        engine: ENGINE,
        inductionRuns: runsCompleted,
        assertions
      })
    );
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
