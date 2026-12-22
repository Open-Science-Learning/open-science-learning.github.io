import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const root = process.cwd();
const engineName = (process.env.PW_BROWSER || 'chromium').toLowerCase();
const engine = { chromium, firefox, webkit }[engineName];
assert.ok(engine, `Unsupported browser engine: ${engineName}`);

const outDir = path.join(root, 'stage7g-screenshots');
fs.mkdirSync(outDir, { recursive: true });

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const filePath = path.join(root, reqPath === '/' ? 'index.html' : reqPath);
      if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

const { server, url } = await startServer();
const browser = await engine.launch();

try {
  // Desktop 1440px checks
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('cloudflareinsights') && !m.text().includes('Failed to load resource')) {
      errors.push(m.text());
    }
  });
  await page.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
  await page.goto(`${url}/stellar-life-cycle.html`, { waitUntil: 'networkidle' });

  // Pinch-to-zoom viewport preserved & zero visible em dashes
  assert.equal(await page.locator('meta[name="viewport"]').getAttribute('content'), 'width=device-width,initial-scale=1');
  assert.ok(!(await page.locator('main').innerText()).includes('\u2014'), 'No visible em dashes');

  // Verify duration wording consistency and approximate-timescale explanation
  assert.ok((await page.locator('#stageDuration').textContent()).startsWith('Typical duration: '), 'Stage duration uses Typical duration wording');
  assert.ok((await page.locator('#result').textContent()).includes('Typical duration: '), 'Result uses Typical duration wording');
  assert.ok((await page.locator('#stageSvg').textContent()).includes('typical duration: '), 'SVG bottom caption uses typical duration wording');
  assert.ok((await page.locator('#scrubber').getAttribute('aria-valuetext')).includes('typical duration: '), 'Scrubber aria-valuetext uses typical duration wording');
  assert.equal((await page.locator('main').innerText()).includes('Roughly lasts'), false, 'Legacy Roughly lasts wording removed');
  assert.ok((await page.locator('main').innerText()).includes('approximate stage durations'), 'Intro preserves approximate-timescale explanation');
  assert.ok((await page.locator('.science-explanation').textContent()).includes('typical physical durations'), 'Science explanation preserves timescale note');

  // Verify #stageSvg interactive contract and bidirectional sync with #playPause
  assert.equal(await page.locator('#stageSvg').getAttribute('role'), 'button');
  assert.equal(await page.locator('#stageSvg').getAttribute('tabindex'), '0');
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'false');
  assert.equal((await page.evaluate(() => window._slcTestState())).rafId, null, 'No idle rAF while paused initially');

  // Verify Play animation advances progress continuously via #playPause and syncs #stageSvg
  const before = parseFloat(await page.locator('#scrubber').getAttribute('aria-valuenow'));
  await page.locator('#playPause').click();
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'true');
  await page.waitForTimeout(700);
  const after = parseFloat(await page.locator('#scrubber').getAttribute('aria-valuenow'));
  assert.ok(after > before, `Animation should advance progress (${before} -> ${after})`);
  await page.locator('#playPause').click(); // pause
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'false');
  assert.equal((await page.evaluate(() => window._slcTestState())).rafId, null, 'No idle rAF after pausing via button');

  // Verify pointer click on #stageSvg toggles playback and syncs #playPause
  const beforeSvgClick = parseFloat(await page.locator('#scrubber').getAttribute('aria-valuenow'));
  await page.locator('#stageSvg').click();
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'true');
  await page.waitForTimeout(450);
  const afterSvgClick = parseFloat(await page.locator('#scrubber').getAttribute('aria-valuenow'));
  assert.ok(afterSvgClick > beforeSvgClick, 'Clicking #stageSvg advances playback');
  await page.locator('#stageSvg').click();
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'false');
  assert.equal((await page.evaluate(() => window._slcTestState())).rafId, null, 'No idle rAF after pausing via #stageSvg click');

  // Verify keyboard activation (Enter & Space) on #stageSvg and repeat-key guard
  await page.locator('#stageSvg').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'true');
  await page.evaluate(() => {
    const el = document.getElementById('stageSvg');
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true, cancelable: true }));
  });
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'true', 'Repeated keydown must not toggle playback');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#stageSvg').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#playPause').getAttribute('aria-pressed'), 'false');
  assert.equal((await page.evaluate(() => window._slcTestState())).rafId, null, 'No idle rAF after pausing via Space key');

  // Jump to Stable star and verify duration label
  await page.locator('#stageTicks button[data-stage-index="2"]').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Stable star'));
  assert.ok((await page.locator('#stageDuration').textContent()).includes('Typical duration:'));
  assert.ok((await page.locator('#stageDuration').textContent()).includes('10 billion years'));
  await page.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-1440-1msun-stable.png`), fullPage: true });

  // Switch to 15 M_sun -> pause -> check Supernova & duration
  await page.locator('#massSelect').selectOption('15');
  await page.locator('#stageTicks button[data-stage-index="4"]').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Supernova'));
  assert.ok((await page.locator('#stageDuration').textContent()).toLowerCase().includes('second'));
  await page.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-1440-15msun-sn.png`), fullPage: true });

  // Switch to 25 M_sun -> Black hole
  await page.locator('#massSelect').selectOption('25');
  await page.locator('#stageTicks button[data-stage-index="5"]').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Black hole'));

  const overflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflow1440, false, 'No horizontal overflow at 1440px');
  assert.deepEqual(errors, [], `Console/page errors on desktop: ${errors.join('; ')}`);
  await ctx.close();

  // Reduced motion check: play button disabled and #stageSvg interaction is a clean no-op
  const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rmPage = await rmCtx.newPage();
  await rmPage.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
  await rmPage.goto(`${url}/stellar-life-cycle.html`, { waitUntil: 'networkidle' });
  assert.equal(await rmPage.locator('#playPause').isDisabled(), true, 'Play disabled under prefers-reduced-motion: reduce');
  assert.equal(await rmPage.locator('#stageSvg').getAttribute('aria-disabled'), 'true', '#stageSvg marked aria-disabled under reduced motion');
  assert.equal(await rmPage.locator('#stageSvg').evaluate(el => getComputedStyle(el).cursor), 'default', '#stageSvg uses default cursor under reduced motion');
  await rmPage.locator('#stageSvg').click({ force: true });
  await rmPage.locator('#stageSvg').focus();
  await rmPage.keyboard.press('Enter');
  await rmPage.keyboard.press('Space');
  assert.equal(await rmPage.locator('#stageSvg').getAttribute('aria-pressed'), 'false', '#stageSvg remains unpressed under reduced motion');
  assert.equal((await rmPage.evaluate(() => window._slcTestState())).playing, false, 'Playback stays stopped under reduced motion');
  assert.equal((await rmPage.evaluate(() => window._slcTestState())).rafId, null, 'No rAF scheduled under reduced motion');
  await rmCtx.close();

  // Tablet 768px & Mobile 390px layout screenshots
  for (const [w, h] of [[768, 1024], [390, 844]]) {
    const mCtx = await browser.newContext({ viewport: { width: w, height: h } });
    const mPage = await mCtx.newPage();
    await mPage.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
    await mPage.goto(`${url}/stellar-life-cycle.html`, { waitUntil: 'networkidle' });
    await mPage.locator('#stageTicks button[data-stage-index="2"]').click();
    const ov = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(ov, false, `No horizontal overflow at ${w}px`);
    await mPage.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-${w}-1msun-stable.png`), fullPage: true });
    await mCtx.close();
  }

  console.log(`Stage 7G animated browser checks passed (${engineName})`);
} finally {
  await browser.close();
  server.close();
}
