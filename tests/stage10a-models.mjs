import assert from 'node:assert/strict';
import fs from 'node:fs';

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

// 1. radioactive-decay.html: manual X (#window) and Y (#countScale), zero X auto-expansion
const decay = read('radioactive-decay.html');
assert.match(decay, /<select id="window">/, 'radioactive-decay must have #window scale select');
assert.match(decay, /<select id="countScale">/, 'radioactive-decay must have #countScale select');
assert.match(decay, /0 to 250 nuclei/, 'radioactive-decay default scale must show physical units');
assert.doesNotMatch(decay, /Math\.ceil\(t\/n\('window'\)\)\*n\('window'\)/, 'radioactive-decay must not dynamically autoscale X axis');
assert.match(decay, /data-out-of-range/, 'radioactive-decay must render visual out-of-range badge');

// 2. rms-speed.html: manual X (#speedRange) and Y (#densityScale), clipped curve, visual + text indicator
const rms = read('rms-speed.html');
assert.match(rms, /<select id="speedRange">/, 'rms-speed must have #speedRange select');
assert.match(rms, /<select id="densityScale">/, 'rms-speed must have #densityScale select');
assert.match(rms, /0 to 0\.0025 s\/m/, 'rms-speed density scale must show physical units');
assert.match(rms, /clippedPath/, 'rms-speed must clip Maxwell-Boltzmann curve inside axes');
assert.match(rms, /data-out-of-range/, 'rms-speed must render visual out-of-range badge');

// 3. energy.html: manual #energyScale (zero autoscaling by E)
const energy = read('energy.html');
assert.match(energy, /<select id="energyScale">/, 'energy must have #energyScale select');
assert.match(energy, /0 to 500 J/, 'energy scale options must show physical units');
assert.doesNotMatch(energy, /230\*vals\[j\]\/E/, 'energy bars must not autoscale by total energy E');
assert.match(energy, /Exceeds '\+eMax\+' J bar scale/, 'energy must display out-of-range indicator');

// 4. induction.html + induction.js: manual #emfScale replacing dynamic nice(Math.max(...)) Y-autoscaling
const ind = read('induction.html');
const indCtrlJs = read('induction.js');
assert.match(ind, /<select id="emfScale">/, 'induction must have #emfScale select');
assert.match(ind, /±0\.5 V/, 'induction EMF scale must show physical units');
assert.match(ind, /<script src="induction\.js"><\/script>/, 'induction.html must load induction.js');
assert.match(indCtrlJs, /Y=n\('emfScale'\)/, 'induction.js must set Y strictly from #emfScale');
assert.doesNotMatch(indCtrlJs, /Y=nice\(/, 'induction.js must not dynamically autoscale Y axis');
assert.match(ind, /id="emfClip"/, 'induction must clip trace within plot bounds');
assert.match(indCtrlJs, /data-out-of-range/, 'induction.js must render visual out-of-range badge');
assert.doesNotMatch(indCtrlJs, /\u2014/, 'induction.js must contain zero visible em dashes');

// 5. internal-resistance.html: tuned 10 A default + visual out-of-range indicator
const ir = read('internal-resistance.html');
assert.match(ir, /<option value="10" selected>0 to 10 A<\/option>/, 'internal-resistance default must be tuned to 10 A');
assert.match(ir, /data-out-of-range/, 'internal-resistance must render visual out-of-range badge');
assert.match(ir, /outside graph range/, 'internal-resistance must retain text out-of-range notice');

// 6. uncertainties.html + uncertainties.js: manual #graph-y-scale + out-of-range indicator
const uncHtml = read('uncertainties.html');
const uncJs = read('uncertainties.js');
assert.match(uncHtml, /<select id="graph-y-scale"/, 'uncertainties must have #graph-y-scale select');
assert.match(uncHtml, /0 to 10 s²/, 'uncertainties T^2 scale must show physical units');
assert.match(uncHtml, /uncertainties\.js\?v=9/, 'uncertainties.html must load versioned uncertainties.js?v=9');
assert.match(uncJs, /state\.graphYMax/, 'uncertainties.js must use state.graphYMax');
assert.match(uncJs, /data-out-of-range="true"/, 'uncertainties.js must render visual out-of-range indicator');
assert.match(uncJs, /Adjust horizontal zoom\/pan or reset view/, 'uncertainties.js must distinguish horizontal-only clipping from vertical scale clipping');

// 7. Zero visible em dashes across all 6 modified HTML files
for (const file of ['radioactive-decay.html', 'rms-speed.html', 'energy.html', 'induction.html', 'internal-resistance.html', 'uncertainties.html']) {
  const cleaned = read(file)
    .replace(/<meta[^>]*og:image:alt[^>]*>/g, '')
    .replace(/<meta[^>]*twitter:image:alt[^>]*>/g, '');
  assert.doesNotMatch(cleaned, /\u2014/, `${file} must contain zero visible em dashes`);
}

console.log('Stage 10A manual scaling static & contract assertions passed.');
