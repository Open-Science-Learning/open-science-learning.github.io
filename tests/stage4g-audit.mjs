import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const engine=resolveBrowserName(),browser=await launchBrowser({browserName:engine}),dir='stage4g-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const evidence=[],near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' != '+b);
try{for(const [viewportName,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce'});
await page.addInitScript(()=>{let seed=12345;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
for(const lab of ['photoelectric','line-spectra','xray','nuclear-decay','radioactive-decay','pet-scanning']){
await page.goto('http://127.0.0.1:8000/'+lab+'.html');await page.locator('#result').waitFor();
const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);
const shot=async(state)=>{
const geometry=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,svg:[...document.querySelectorAll('main svg')].map(e=>{let r=e.getBoundingClientRect();return {x:r.x,width:r.width,height:r.height}}),result:document.querySelector('#result').textContent}));
assert.ok(geometry.width<=geometry.viewport+2,'horizontal overflow');
assert.ok(geometry.svg.length>0);for(const r of geometry.svg){assert.ok(r.width>0&&r.height>0&&r.x>=-2&&r.x+r.width<=geometry.viewport+2,'SVG bounds')}
assert.ok(geometry.result.trim()&&!/NaN|Infinity/.test(geometry.result));
const file=lab+'-'+state+'-'+viewportName+'.png',png=await page.screenshot({path:dir+'/'+file,fullPage:true});
assert.equal(png.readUInt32BE(0),0x89504e47);assert.equal(png.readUInt32BE(16),viewport.width);assert.ok(png.readUInt32BE(20)>=viewport.height);
evidence.push({lab,state,viewport:viewportName,file,sha256:createHash('sha256').update(png).digest('hex'),geometry});
};
await shot('default');
if(lab==='photoelectric'){
await set('f',2);assert.match(await page.locator('#result').innerText(),/no emission/);await shot('below-threshold');
await set('f',10);await set('w',2);await set('v',0);near(await page.evaluate(()=>energy()),4.135667696-2);near(await page.evaluate(()=>current()),8);await set('v',-3);near(await page.evaluate(()=>current()),0);await shot('retarding');
await page.locator('#metal').selectOption('4.7');assert.equal(await page.locator('#w').inputValue(),'4.7');assert.equal(await page.locator('input[type=number]').nth(2).inputValue(),'4.7');await page.locator('#reset').click();assert.equal(await page.locator('#f').inputValue(),'8');await shot('reset');
}
if(lab==='line-spectra'){
await page.locator('#balmer').click();const rows=await page.locator('#measurements tr').allTextContents();assert.ok(rows.some(x=>x.includes('656.4')||x.includes('656.5')));await shot('balmer');
await page.locator('#lyman').click();assert.match(await page.locator('#result').innerText(),/0 visible/);await shot('lyman');
await page.locator('#all').click();assert.equal(await page.locator('#measurements tr').count(),45);await page.locator('#mode').selectOption('absorption');await shot('all-absorption');
}
if(lab==='xray'){
await set('d',0);assert.match(await page.locator('#result').innerText(),/Transmitted: 100%/);await shot('zero');
await set('mu',2);await set('d',1);assert.match(await page.locator('#result').innerText(),/13\.5%/);await shot('attenuation');
await set('mu',5);await set('d',5);assert.ok((await page.locator('#result').innerText()).includes('Attenuated: 100%'));await shot('extreme');
}
if(lab==='nuclear-decay'){
for(const [mode,expected] of [['alpha','²³⁴₉₀Th'],['minus','¹⁴₇N'],['plus','¹⁸₈O'],['gamma','⁹⁹₄₃Tc']]){await page.locator('#mode').selectOption(mode);await page.locator('#run').click();assert.ok((await page.locator('#result').innerText()).includes(expected));await shot(mode)}
}
if(lab==='radioactive-decay'){
await set('N',500);await set('half',5);assert.equal(await page.evaluate(()=>remaining),500);await shot('initial-500');
await page.evaluate(()=>{t=5;remaining=life.filter(x=>x>t).length;hist.push([t,remaining]);update()});assert.ok(Math.abs(await page.evaluate(()=>remaining)-250)<45);assert.match(await page.locator('#result').innerText(),/Expected: 250/);await shot('one-half-life');
await page.locator('#reset').click();assert.equal(await page.evaluate(()=>remaining),500);
}
if(lab==='pet-scanning'){
await page.locator('#event').click();assert.match(await page.locator('#result').innerText(),/Total coincidences: 1/);await shot('single');
await set('x',60);await set('y',-60);await page.evaluate(()=>{for(let i=0;i<170;i++)event()});assert.match(await page.locator('#result').innerText(),/Total coincidences: 170 · Displayed lines: 160/);assert.ok(await page.evaluate(()=>events.every(e=>Math.abs(Math.hypot(e[0],e[1])-165)<1e-8&&Math.abs(Math.hypot(e[2],e[3])-165)<1e-8)));await shot('edge');
await page.locator('#reset').click();assert.match(await page.locator('#result').innerText(),/Total coincidences: 0/);await shot('clear');
}
}await page.close();
}}finally{await browser.close()}
assert.equal(evidence.length,48);
await writeFile(dir+'/evidence.json',JSON.stringify({revision:process.env.GITHUB_SHA||null,engine,scientific:'passed',visualGeometry:'passed',semanticVisualReview:'pending',evidence},null,2));
