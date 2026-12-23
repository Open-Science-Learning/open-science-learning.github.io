import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { attachFailureDiagnostics, createDiagnostics, isolateThirdParty } from './test-network.mjs';

const ROOT = process.cwd();
const BROWSER_NAME = (process.env.PW_BROWSER || 'chromium').toLowerCase();
const SHOT_DIR = process.env.STAGE14B_SHOT_DIR || '';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safe = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let fp = path.join(ROOT, safe === '/' ? 'index.html' : safe);
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
      if (!fs.existsSync(fp)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

let assertions = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  assertions++;
}

async function orbitSvg(page, selector, dx, dy) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box && box.width > 40 && box.height > 40, `Visible SVG box for ${selector}`);
  const sx = box.x + box.width * 0.52;
  const sy = box.y + box.height * 0.52;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + dx, sy + dy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(80);
}

async function measureBoxes(page, svgSel, badgeSel, hudSels = []) {
  return page.evaluate(({ svgSel, badgeSel, hudSels }) => {
    const svg = document.querySelector(svgSel);
    if (!svg) return { missing: true };
    const sr = svg.getBoundingClientRect();
    const badges = [...svg.querySelectorAll(badgeSel)].map((g) => {
      const r = g.getBoundingClientRect();
      const t = g.querySelector('text') || g;
      return {
        id: g.getAttribute('data-osc3d-label') || g.getAttribute('data-mg-label') || t.textContent?.trim() || '',
        text: (t.textContent || '').trim(),
        status: g.getAttribute('data-osc3d-label-status') || 'clear',
        left: r.left, right: r.right, top: r.top, bottom: r.bottom,
        width: r.width, height: r.height
      };
    });
    const huds = [];
    for (const hs of hudSels) {
      for (const el of svg.querySelectorAll(hs)) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          huds.push({ sel: hs, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        }
      }
    }
    const pairOverlaps = [];
    for (let i = 0; i < badges.length; i++) {
      for (let j = i + 1; j < badges.length; j++) {
        const a = badges[i], b = badges[j];
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix > 1.5 && iy > 1.5) pairOverlaps.push(`${a.id}<->${b.id}(${ix.toFixed(1)}x${iy.toFixed(1)})`);
      }
    }
    const hudOverlaps = [];
    for (const b of badges) {
      for (const h of huds) {
        const ix = Math.min(b.right, h.right) - Math.max(b.left, h.left);
        const iy = Math.min(b.bottom, h.bottom) - Math.max(b.top, h.top);
        if (ix > 1.5 && iy > 1.5) hudOverlaps.push(`${b.id}<->${h.sel}(${ix.toFixed(1)}x${iy.toFixed(1)})`);
      }
    }
    const clipped = badges.filter((b) =>
      b.left < sr.left - 2 || b.right > sr.right + 2 || b.top < sr.top - 2 || b.bottom > sr.bottom + 2
    ).map((b) => b.id);
    const annGroups = svg.querySelectorAll('[data-osc3d-annotations],[data-mf3d-annotations],[data-pol3d-annotations],[data-ind3d-annotations],[data-hl3d-annotations]').length;
    return { badges, pairOverlaps, hudOverlaps, clipped, annGroups };
  }, { svgSel, badgeSel, hudSels });
}

async function snap(page, svgSel, filename) {
  if (!SHOT_DIR || BROWSER_NAME !== 'chromium') return;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.locator(svgSel).screenshot({ path: path.join(SHOT_DIR, filename) });
}

async function run() {
  const { server, port } = await startServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  const launcher = BROWSER_NAME === 'firefox' ? firefox : BROWSER_NAME === 'webkit' ? webkit : chromium;
  const browser = await launcher.launch();

  try {
    const viewports = [
      { width: 1440, height: 900, tag: '1440' },
      { width: 768, height: 1024, tag: '768' },
      { width: 390, height: 844, tag: '390' }
    ];

    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const diag = createDiagnostics();
      await isolateThirdParty(ctx, baseUrl, diag);
      const page = await ctx.newPage();
      attachFailureDiagnostics(page, baseUrl, `stage14b-${vp.tag}`, diag);

      /* 1. Magnetic Force: default + electrons + stressed extreme orbit + zero-force banner */
      await page.goto(`${baseUrl}/magnetic-force.html`, { waitUntil: 'networkidle' });
      await page.check('#showElectrons');
      await page.waitForTimeout(80);
      let m = await measureBoxes(page, '#viz3d', '[data-mf3d-badges] > g', ['[data-mf-rhr]', '.mf3d-hud']);
      check(m.badges.length >= 5, `magnetic-force ${vp.tag} default+electrons has >=5 backed labels (got ${m.badges.length})`);
      check(m.pairOverlaps.length === 0, `magnetic-force ${vp.tag} default zero badge overlap: ${m.pairOverlaps.join(',')}`);
      check(m.hudOverlaps.length === 0, `magnetic-force ${vp.tag} default zero HUD overlap: ${m.hudOverlaps.join(',')}`);
      check(m.clipped.length === 0, `magnetic-force ${vp.tag} default zero clipped: ${m.clipped.join(',')}`);
      check(m.annGroups === 1, `magnetic-force ${vp.tag} single annotation group`);
      if (vp.tag === '1440') await snap(page, '#viz3d', 'magnetic-force-1440-default.png');

      /* Extreme custom orbit (dx=+180, dy=-80) */
      await orbitSvg(page, '#viz3d', 180, -80);
      await orbitSvg(page, '#viz3d', -60, 40);
      m = await measureBoxes(page, '#viz3d', '[data-mf3d-badges] > g', ['[data-mf-rhr]', '.mf3d-hud']);
      check(m.badges.length >= 5, `magnetic-force ${vp.tag} extreme orbit keeps all labels`);
      check(m.pairOverlaps.length === 0, `magnetic-force ${vp.tag} extreme orbit zero badge overlap: ${m.pairOverlaps.join(',')}`);
      check(m.hudOverlaps.length === 0, `magnetic-force ${vp.tag} extreme orbit zero HUD overlap: ${m.hudOverlaps.join(',')}`);
      check(m.clipped.length === 0, `magnetic-force ${vp.tag} extreme orbit zero clipped: ${m.clipped.join(',')}`);
      check(m.annGroups === 1, `magnetic-force ${vp.tag} no node accumulation after repeated orbits`);
      const mfLeaders = await page.evaluate(() => {
        const g = document.querySelector('#viz3d [data-mf3d-leaders]');
        return {
          crossings: Number(g?.getAttribute('data-osc3d-leader-crossings') ?? -1),
          obstructed: Number(g?.getAttribute('data-osc3d-obstructed-leaders') ?? -1)
        };
      });
      check(mfLeaders.crossings === 0, `magnetic-force ${vp.tag} extreme orbit zero leader crossings (got ${mfLeaders.crossings})`);
      if (vp.tag === '1440' || vp.tag === '390') await snap(page, '#viz3d', `magnetic-force-${vp.tag}-stressed.png`);

      /* Zero-force banner state (angle=0) */
      await page.evaluate(() => {
        const el = document.getElementById('a');
        el.value = '0';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(80);
      m = await measureBoxes(page, '#viz3d', '[data-mf3d-badges] > g', ['[data-mf-rhr]', '[data-mf-zero-status]', '.mf3d-hud']);
      check(m.hudOverlaps.length === 0, `magnetic-force ${vp.tag} zero-force state zero HUD overlap: ${m.hudOverlaps.join(',')}`);

      /* 2. Polarization: 3 filters + extreme far-right orbit (Stage 14A Screen contrast case) */
      await page.goto(`${baseUrl}/polarization.html`, { waitUntil: 'networkidle' });
      await page.check('#third');
      await page.waitForTimeout(80);
      await orbitSvg(page, '#viz', 200, -45);
      m = await measureBoxes(page, '#viz', '[data-pol3d-badges] > g', ['.pol3d-pct', '.pol3d-hud']);
      check(m.badges.length === 5, `polarization ${vp.tag} 3-filter keeps all 5 apparatus labels (got ${m.badges.length})`);
      check(m.pairOverlaps.length === 0, `polarization ${vp.tag} far-right orbit zero badge overlap: ${m.pairOverlaps.join(',')}`);
      check(m.hudOverlaps.length === 0, `polarization ${vp.tag} far-right orbit zero pct/HUD overlap: ${m.hudOverlaps.join(',')}`);
      check(m.clipped.length === 0, `polarization ${vp.tag} far-right orbit zero clipped: ${m.clipped.join(',')}`);
      check(m.annGroups === 1, `polarization ${vp.tag} single annotation group`);
      const polLeaders = await page.evaluate(() => {
        const g = document.querySelector('#viz [data-pol3d-leaders]');
        return {
          crossings: Number(g?.getAttribute('data-osc3d-leader-crossings') ?? -1)
        };
      });
      check(polLeaders.crossings === 0, `polarization ${vp.tag} far-right orbit zero leader crossings (got ${polLeaders.crossings})`);
      if (vp.tag === '1440' || vp.tag === '390') await snap(page, '#viz', `polarization-${vp.tag}-stressed.png`);

      /* 3. Motors & Generators: motor + AC modes + extreme orbit + leader crossing & overflow check */
      await page.goto(`${baseUrl}/motors-generators.html`, { waitUntil: 'networkidle' });
      await orbitSvg(page, '#rings', 140, -60);
      const mgCheck = await page.evaluate(() => {
        const leaders = document.querySelector('#rings [data-mg-leaders]');
        const labels = [...document.querySelectorAll('#rings [data-mg-label]')];
        return {
          hasLeaders: Boolean(leaders),
          crossings: Number(leaders?.getAttribute('data-mg-leader-crossings') ?? -1),
          overflow: leaders?.getAttribute('data-mg-col-overflow'),
          labelIds: labels.map((l) => l.getAttribute('data-mg-label')),
          haloPaths: leaders ? leaders.querySelectorAll('path[stroke="#ffffff"]').length : 0
        };
      });
      check(mgCheck.hasLeaders && mgCheck.labelIds.length === 6, `motors-generators ${vp.tag} preserves all 6 data-mg-label badges`);
      check(mgCheck.crossings === 0, `motors-generators ${vp.tag} extreme orbit zero leader crossings (got ${mgCheck.crossings})`);
      check(mgCheck.overflow === 'false', `motors-generators ${vp.tag} zero column overflow`);
      check(mgCheck.haloPaths === 6, `motors-generators ${vp.tag} all 6 leaders have white contrast halos`);
      if (vp.tag === '1440' || vp.tag === '390') await snap(page, '#rings', `motors-generators-${vp.tag}-stressed.png`);

      /* Batch 15E: multi-angle (0°, 90°, 180°) extreme-orbit label checks */
      for (const deg of ['0', '90', '180']) {
        await page.locator('#angle').fill(deg);
        await page.locator('#angle').dispatchEvent('input');
        const angRes = await page.evaluate(() => {
          const leaders = document.querySelector('#rings [data-mg-leaders]');
          const labels = document.querySelectorAll('#rings [data-mg-label]').length;
          return {
            crossings: Number(leaders?.getAttribute('data-mg-leader-crossings') ?? -1),
            overflow: leaders?.getAttribute('data-mg-col-overflow'),
            labels
          };
        });
        check(angRes.labels === 6 && angRes.crossings === 0 && angRes.overflow === 'false',
          `motors-generators ${vp.tag} angle=${deg}° extreme orbit preserves 6 labels, 0 crossings (got ${angRes.crossings}), no overflow`);
      }
      await page.locator('#angle').fill('45');
      await page.locator('#angle').dispatchEvent('input');

      /* Second distinct extreme orbit + AC and DC generator modes */
      await orbitSvg(page, '#rings', -220, 75);
      for (const tabSel of ['#tab-ac', '#tab-dc']) {
        await page.click(tabSel);
        await page.waitForTimeout(60);
        const mgMode = await page.evaluate(() => {
          const leaders = document.querySelector('#rings [data-mg-leaders]');
          const labels = document.querySelectorAll('#rings [data-mg-label]').length;
          return {
            crossings: Number(leaders?.getAttribute('data-mg-leader-crossings') ?? -1),
            overflow: leaders?.getAttribute('data-mg-col-overflow'),
            labels
          };
        });
        check(mgMode.labels === 6 && mgMode.crossings === 0 && mgMode.overflow === 'false',
          `motors-generators ${vp.tag} ${tabSel} second orbit preserves 6 labels, 0 crossings (got ${mgMode.crossings}), no overflow`);
      }

      /* 4. Induction: active Lenz overlay + positive-pitch orbit */
      await page.goto(`${baseUrl}/induction.html`, { waitUntil: 'networkidle' });
      await page.click('#restart');
      await page.waitForTimeout(160);
      await orbitSvg(page, '#viz3d', 80, -75);
      m = await measureBoxes(page, '#viz3d', '[data-ind3d-annotations] [data-osc3d-badges] > g', ['[data-ind-hud-flux]', '[data-ind-hud-emf]', '[data-ind-status]']);
      const hasBind = await page.locator('#viz3d [data-ind-bind-label]').count();
      if (hasBind > 0) {
        check(m.hudOverlaps.length === 0, `induction ${vp.tag} B_ind label zero HUD overlap: ${m.hudOverlaps.join(',')}`);
        check(m.clipped.length === 0, `induction ${vp.tag} B_ind label zero clipped`);
      }
      if (vp.tag === '1440') await snap(page, '#viz3d', 'induction-1440-stressed.png');

      /* 5. Hubble's Law (Batch 15B F15B-4 animated 2D view): selected G6 + expanded scale around HUD & legend */
      await page.goto(`${baseUrl}/hubble-law.html`, { waitUntil: 'networkidle' });
      await page.locator('[data-hl-galaxy="G6"]').click();
      await page.evaluate(() => window._hubbleSetTimeForTest(12));
      await page.waitForTimeout(40);
      m = await measureBoxes(page, '#spaceViz', '[data-hl-label]', ['[data-hl-frame-hud]', '[data-hl-status-hud]', '[data-hl-legend]']);
      check(m.badges.length === 1, `hubble-law ${vp.tag} preserves Observer label (got ${m.badges.length})`);
      check(m.pairOverlaps.length === 0, `hubble-law ${vp.tag} zero label overlap: ${m.pairOverlaps.join(',')}`);
      check(m.hudOverlaps.length === 0, `hubble-law ${vp.tag} zero HUD overlap: ${m.hudOverlaps.join(',')}`);
      check(m.clipped.length === 0, `hubble-law ${vp.tag} zero clipped`);
      if (vp.tag === '1440') await snap(page, '#spaceViz', 'hubble-law-1440-stressed.png');

      /* 6. Transformers: Top view backed flux pill */
      await page.goto(`${baseUrl}/transformers.html`, { waitUntil: 'networkidle' });
      await page.click('#camTop');
      await page.waitForTimeout(80);
      const trTop = await page.evaluate(() => ({
        pill: document.querySelectorAll('#transformer-scene [data-tr3d-top-flux-pill]').length,
        label: document.querySelector('#transformer-scene [data-tr3d-top-flux-label]')?.textContent || ''
      }));
      check(trTop.pill === 1 && trTop.label.includes('flux'), `transformers ${vp.tag} top view renders backed flux pill`);
      if (vp.tag === '1440') await snap(page, '#transformer-scene', 'transformers-1440-top.png');

      /* 7. Electric Field: default + maximum-length simultaneous HUD readouts (fields cancel & singular) */
      await page.goto(`${baseUrl}/electric-field.html`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(80);
      const measureEfHud = () => page.evaluate(() => {
        const root = document.querySelector('#viz3d g[data-ef3d-hud-stacked]');
        const lBoxEl = document.querySelector('#viz3d [data-ef3d-hud-left-box]');
        const rBoxEl = document.querySelector('#viz3d [data-ef3d-hud-right-box]');
        const lTxtEl = document.querySelector('#viz3d [data-ef3d-hud-left]');
        const rTxtEl = document.querySelector('#viz3d [data-ef3d-hud-right]');
        const lBox = lBoxEl?.getBoundingClientRect();
        const rBox = rBoxEl?.getBoundingClientRect();
        const lTxtBox = lTxtEl?.getBoundingClientRect();
        const rTxtBox = rTxtEl?.getBoundingClientRect();
        const ix = lBox && rBox ? Math.min(lBox.right, rBox.right) - Math.max(lBox.left, rBox.left) : 0;
        const iy = lBox && rBox ? Math.min(lBox.bottom, rBox.bottom) - Math.max(lBox.top, rBox.top) : 0;
        const lFits = Boolean(lBox && lTxtBox && lTxtBox.left >= lBox.left - 1 && lTxtBox.right <= lBox.right + 1);
        const rFits = Boolean(rBox && rTxtBox && rTxtBox.left >= rBox.left - 1 && rTxtBox.right <= rBox.right + 1);
        const stackedGeom = Boolean(lBox && rBox && rBox.top >= lBox.bottom - 1);
        return {
          stackedAttr: root?.getAttribute('data-ef3d-hud-stacked') || '',
          stackedGeom,
          overlap: ix > 1 && iy > 1,
          lFits,
          rFits,
          lTxt: lTxtEl?.textContent || '',
          rTxt: rTxtEl?.textContent || ''
        };
      });
      let efHud = await measureEfHud();
      check(!efHud.overlap && efHud.lFits && efHud.rFits, `electric-field ${vp.tag} default HUD chips do not overlap and fit complete text`);
      check(efHud.lTxt.includes('V range:') && efHud.rTxt.includes('Probe'), `electric-field ${vp.tag} preserves full default HUD readouts`);
      if (vp.tag === '1440') await snap(page, '#viz3d', 'electric-field-1440-hud.png');

      /* Construct longest simultaneous readout #1: Custom orbit + (clipped near charge) + (fields cancel) */
      await orbitSvg(page, '#viz3d', 90, -30);
      await page.evaluate(() => {
        const setVal = (id, v) => {
          const el = document.getElementById(id);
          el.value = String(v);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        setVal('q1', 5);
        setVal('q2', 5);
        setVal('a', -1.5);
        setVal('b', 1.5);
        setVal('vmax', 100);
        setVal('p', 0);
      });
      await page.waitForTimeout(80);
      efHud = await measureEfHud();
      check(efHud.lTxt.includes('Custom orbit') && efHud.lTxt.includes('(clipped near charge)'), `electric-field ${vp.tag} enters max-length left readout (got "${efHud.lTxt}")`);
      check(efHud.rTxt.includes('(fields cancel)'), `electric-field ${vp.tag} enters max-length fields-cancel right readout (got "${efHud.rTxt}")`);
      check(efHud.stackedAttr === 'true' && efHud.stackedGeom, `electric-field ${vp.tag} enters stackRight branch cleanly under max simultaneous readouts`);
      check(!efHud.overlap && efHud.lFits && efHud.rFits, `electric-field ${vp.tag} stacked fields-cancel chips have zero overlap and full text fits backing rects`);
      if (vp.tag === '1440' || vp.tag === '390') await snap(page, '#viz3d', `electric-field-${vp.tag}-stacked-hud.png`);

      /* Construct longest simultaneous readout #2: Custom orbit + (clipped near charge) + singular (V and E undefined) */
      await page.evaluate(() => {
        const el = document.getElementById('p');
        el.value = '-1.5';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(80);
      efHud = await measureEfHud();
      check(efHud.rTxt.includes('V and E undefined'), `electric-field ${vp.tag} enters singular right readout (got "${efHud.rTxt}")`);
      check(efHud.stackedAttr === 'true' && efHud.stackedGeom && !efHud.overlap && efHud.lFits && efHud.rFits,
        `electric-field ${vp.tag} stacked singular HUD chips have zero overlap and full text fits backing rects`);

      check(diag.pageErrors.length === 0, `Stage 14B ${BROWSER_NAME} ${vp.tag} zero runtime pageErrors: ${JSON.stringify(diag.pageErrors)}`);
      check(diag.failedRequests.length === 0, `Stage 14B ${BROWSER_NAME} ${vp.tag} zero failed requests: ${JSON.stringify(diag.failedRequests)}`);
      await ctx.close();
    }

    console.log(JSON.stringify({ suite: 'stage14b-browser', engine: BROWSER_NAME, assertions }));
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
