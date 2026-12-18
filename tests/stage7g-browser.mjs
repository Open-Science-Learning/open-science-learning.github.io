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
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('cloudflareinsights') && !m.text().includes('Failed to load resource')) errors.push(m.text()); });

  await page.route('**/*', r => r.request().url().startsWith(url) ? r.continue() : r.abort());
  await page.goto(`${url}/stellar-life-cycle.html`, { waitUntil: 'networkidle' });

  // Pinch-to-zoom viewport preserved
  const vp = await page.locator('meta[name="viewport"]').getAttribute('content');
  assert.equal(vp, 'width=device-width,initial-scale=1', 'Pinch-to-zoom viewport must remain unrestricted');

  // Zero visible em dashes
  const visibleText = await page.locator('main').innerText();
  assert.ok(!visibleText.includes('\u2014'), 'No visible em dashes allowed in main content');

  // Default 1 M_sun main sequence
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Main sequence'), 'Starts on 1 M_sun main sequence');
  assert.ok((await page.locator('#outRad').textContent()).includes('1.00'), 'Sun derived radius is 1.00 R_sun');
  await page.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-1440-1msun-ms.png`), fullPage: true });

  // Step forward to red giant via H-R node click (stage index 3)
  await page.locator('#hrSvg g[data-stage-index="3"] circle.slc-hit').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Red giant'), 'Clicking H-R node jumps to Red Giant');
  await page.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-1440-1msun-rgb.png`), fullPage: true });

  // Switch to 0.5 M_sun and verify projected-future badge
  await page.locator('button[data-mass="0.5"]').click();
  await page.locator('#hrSvg g[data-stage-index="3"] circle.slc-hit').click();
  const title05 = await page.locator('#stageTitle').textContent();
  assert.ok(title05.includes('Projected future'), '0.5 M_sun late remnant shows Projected future badge');

  // Switch to 25 M_sun supernova / black hole
  await page.locator('button[data-mass="25"]').click();
  await page.locator('#hrSvg g[data-stage-index="4"] circle.slc-hit').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Black hole'), '25 M_sun reaches Black hole stage');
  assert.ok((await page.locator('#stageQual').textContent()).toLowerCase().includes('no deterministic'), '25 M_sun qualifies no deterministic mass cutoff');
  await page.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-1440-25msun-bh.png`), fullPage: true });

  // Next / Prev / Reset controls
  await page.locator('#prevStage').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Supernova') || (await page.locator('#stageTitle').textContent()).includes('supernova'));
  await page.locator('#resetBtn').click();
  assert.ok((await page.locator('#stageTitle').textContent()).includes('Sun today'), 'Reset returns to 1 M_sun Sun today');

  // No horizontal overflow
  const overflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflow1440, false, 'No horizontal overflow at 1440px');
  assert.deepEqual(errors, [], `Console/page errors on desktop: ${errors.join('; ')}`);
  await ctx.close();

  // Reduced motion check: play button disabled
  const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rmPage = await rmCtx.newPage();
  await rmPage.goto(`${url}/stellar-life-cycle.html`, { waitUntil: 'networkidle' });
  assert.equal(await rmPage.locator('#playPause').isDisabled(), true, 'Auto-play disabled when prefers-reduced-motion: reduce');
  await rmCtx.close();

  // Tablet 768px & Mobile 390px layout screenshots
  for (const [w, h] of [[768, 1024], [390, 844]]) {
    const mCtx = await browser.newContext({ viewport: { width: w, height: h } });
    const mPage = await mCtx.newPage();
    await mPage.goto(`${url}/stellar-life-cycle.html`, { waitUntil: 'networkidle' });
    const ov = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(ov, false, `No horizontal overflow at ${w}px`);
    await mPage.screenshot({ path: path.join(outDir, `stellar7g-${engineName}-${w}-1msun-ms.png`), fullPage: true });
    await mCtx.close();
  }

  console.log(`Stage 7G browser checks passed (${engineName})`);
} finally {
  await browser.close();
  server.close();
}
