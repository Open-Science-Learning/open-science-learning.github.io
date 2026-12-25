import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const labs = [
  'forces.html',
  'moments.html',
  'projectile-motion.html',
  'motion-graphs.html',
  'momentum-2d.html',
  'density-upthrust.html',
  'collisions.html',
  'damping.html',
  'driven-resonance.html',
  'wave-explorer.html',
  'interference.html',
  'standing-waves.html',
  'acoustic-impedance.html',
  'double-slit.html',
  'refraction.html',
  'lenses.html'
];

let assertions = 0;

for (const file of labs) {
  const html = fs.readFileSync(file, 'utf8');

  // 1. Pinch-to-zoom viewport preserved
  assert.match(html, /<meta name="viewport" content="width=device-width,initial-scale=1">/, `${file}: pinch-to-zoom viewport required`);
  assertions++;

  // 2. Zero visible em dashes (excluding meta og/twitter alt)
  const visible = html.replace(/<meta[^>]+>/g, '');
  assert.equal(visible.includes('—'), false, `${file}: must not contain visible em dashes`);
  assertions++;

  // 3. Inline JS parses cleanly
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)];
  if (file !== 'density-upthrust.html') assert.ok(scripts.length >= 1, `${file}: expected inline script`);
  scripts.forEach((m, i) => {
    new vm.Script(m[1], { filename: `${file}#script${i}` });
    assertions++;
  });
}

// Check density-upthrust.js syntax and zero em dashes
const duJs = fs.readFileSync('density-upthrust.js', 'utf8');
assert.equal(duJs.includes('—'), false, 'density-upthrust.js: must not contain em dashes');
new vm.Script(duJs, { filename: 'density-upthrust.js' });
assertions += 2;

// Contract assertions for each of the 16 Stage 10B visual cues
const checks = [
  ['forces.html', ['id="showResultant"', 'F_net', 'm/s²']],
  ['moments.html', ['id="showBrackets"', 'Math.tanh(net0/120)', 'data-lever-bracket']],
  ['projectile-motion.html', ['id="saveGhost"', 'id="clearGhost"', 'setLineDash']],
  ['motion-graphs.html', ['id="saveGhost"', 'id="clearGhost"', 'data-ghost-trace']],
  ['momentum-2d.html', ['id="showVectors"', 'data-momentum-vector', "['Total'"]],
  ['density-upthrust.html', ['id="show-weight-line"', 'density-upthrust.js?v=2']],
  ['density-upthrust.js', ['const dimensionStart = submergedTop', 'data-submerged-bracket', 'data-weight-line']],
  ['collisions.html', ['Math.abs(vx)>1e-6', 'Math.abs(vy)>1e-6', 'v₁ = 0', 'v₂ = 0']],
  ['damping.html', ['id="saveGhost"', 'id="clearGhost"', 'data-ghost-trace']],
  ['driven-resonance.html', ['id="saveGhost"', 'id="clearGhost"', 'data-ghost-trace']],
  ['wave-explorer.html', ['id="showParticle"', 'id="showCaliper"', 'λ = ']],
  ['interference.html', ['id="showProbe"', 'id="probeX"', 'y₁=', 'Math.abs(v)<1e-9?0:v']],
  ['standing-waves.html', ['id="showComponents"', 'id="waveForward"', 'id="waveBackward"', 's.fwdRe*a-s.fwdIm*b', 's.bwdRe*a-s.bwdIm*b']],
  ['acoustic-impedance.html', ['id="sendPulse"', 'id="gelLayer"', 'data-pulse-packet', 'Math.sqrt(z1*z2)', '1-c1.R*c2.R', 'primary pass only', 'data-graph-marker', "'base-'+key", "'gel-'+key"]],
  ['double-slit.html', ['id="showEnvelope"', 'data-diffraction-envelope']],
  ['refraction.html', ['devicePixelRatio', 'id="fresnelScale"', 'Fresnel: R =']],
  ['lenses.html', ['devicePixelRatio', 'id="showThirdRay"', 'src="lenses.js"']],
  ['lenses.js', ['#6957a5']]
];

// Batch 15H (F15H-1): confirm perceptualGamma control was removed from double-slit.html
{
  const dsSrc = fs.readFileSync('double-slit.html', 'utf8');
  assert.ok(!dsSrc.includes('id="perceptualGamma"'), 'double-slit.html: #perceptualGamma must be absent after Batch 15H');
  assertions++;
}

for (const [file, tokens] of checks) {
  const src = fs.readFileSync(file, 'utf8');
  for (const tok of tokens) {
    assert.ok(src.includes(tok), `${file}: missing expected Stage 10B token "${tok}"`);
    assertions++;
  }
}
{
  const lensesJs = fs.readFileSync('lenses.js', 'utf8');
  assert.ok(!lensesJs.includes('\u2014'), 'lenses.js: zero em dashes');
  assertions++;
  new vm.Script(lensesJs, { filename: 'lenses.js' });
  assertions++;
}

// Mathematical sanity checks for Stage 10B physics cues
// 1. Fresnel reflectance at normal incidence air -> glass (1.0 -> 1.5) = ((1-1.5)/(1+1.5))^2 = 0.04
const rNorm = ((1.0 - 1.5) / (1.0 + 1.5)) ** 2;
assert.ok(Math.abs(rNorm - 0.04) < 1e-12, 'Fresnel normal reflectance air-glass should be 4%');
// 2. 3-layer matching gel Z_g = sqrt(Z1*Z2): full incoherent multiple-reflection model & energy conservation
const z1 = 1.5e6, z2 = 8.0e6, zg = Math.sqrt(z1 * z2);
const rDirect = ((z2 - z1) / (z2 + z1)) ** 2;
const tDirect = 1 - rDirect;
const r1 = ((zg - z1) / (zg + z1)) ** 2, t1 = 1 - r1;
const r2 = ((z2 - zg) / (z2 + zg)) ** 2, t2 = 1 - r2;
const tIncoh = (t1 * t2) / (1 - r1 * r2);
const rIncoh = (r1 + r2 - 2 * r1 * r2) / (1 - r1 * r2);
assert.ok(Math.abs((rIncoh + tIncoh) - 1) < 1e-12, '3-layer incoherent model must conserve energy (R + T = 1)');
assert.ok(Math.abs(rIncoh - (1 - tIncoh)) < 1e-12, '3-layer reflectance must equal 1 - T_total');
assert.ok(tIncoh > t1 * t2 && t1 * t2 > tDirect, 'Full incoherent multiple-reflection T must exceed single-pass product and direct T');
assert.ok(Math.abs(tIncoh - 0.72928455) < 1e-4, `Expected tissue-bone matching-gel T ≈ 0.72928455, got ${tIncoh}`);
// 3. Thin-lens 3rd principal ray intersects lens at y = 5 * m = 5 * (-v/u)
const f = 10, u = 20, v = f * u / (u - f), m = -v / u;
const yLens = 5 * (-f) / (u - f);
assert.ok(Math.abs(yLens - 5 * m) < 1e-12, '3rd principal ray must exit parallel at exact image height 5*m');
assertions += 6;

// 4. Standing-wave exact counter-propagating decomposition: fwd + bwd === string at every x and phase
const modelCtx = { window: {} };
vm.runInNewContext(fs.readFileSync('lab-models.js', 'utf8'), modelCtx);
for (const leftFree of [false, true]) {
  for (const rightFree of [false, true]) {
    for (const freq of [1.0, 2.0, 2.35]) {
      const samples = modelCtx.window.OSCModels.standingSamples(2, 4, 2 * Math.PI * freq, leftFree, rightFree);
      assert.equal(samples.length, 321);
      for (let idx = 0; idx < samples.length; idx++) {
        const s = samples[idx];
        assert.ok(Math.abs((s.fwdRe + s.bwdRe) - s.re) < 1e-12, `standingSamples[${idx}] fwdRe + bwdRe must equal re`);
        assert.ok(Math.abs((s.fwdIm + s.bwdIm) - s.im) < 1e-12, `standingSamples[${idx}] fwdIm + bwdIm must equal im`);
      }
      const end = samples[320];
      if (rightFree) {
        assert.ok(Math.abs(end.fwdRe - end.bwdRe) < 1e-12 && Math.abs(end.fwdIm - end.bwdIm) < 1e-12, 'free right end reflects without inversion');
      } else {
        assert.ok(Math.abs(end.fwdRe + end.bwdRe) < 1e-12 && Math.abs(end.fwdIm + end.bwdIm) < 1e-12, 'fixed right end reflects with inversion');
      }
      assertions += 2;
    }
  }
}
console.log(JSON.stringify({ suite: 'stage10b-models', labs: labs.length, assertions }));
