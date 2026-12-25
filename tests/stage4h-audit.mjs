import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const engine=resolveBrowserName(),browser=await launchBrowser({browserName:engine}),dir='stage4h-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const evidence=[],near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' != '+b);
try{for(const [viewportName,viewport] of [['desktop',{width:1440,height:1000}],['tablet',{width:768,height:1024}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce'});
await page.addInitScript(()=>{let seed=12345;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
for(const lab of ['stellar-radius','hubble-law']){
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
if(lab==='stellar-radius'){
const radii=()=>page.evaluate(()=>{const star=document.querySelector('circle[clip-path="url(#starWindow)"]');const sun=[...document.querySelectorAll('#labScene circle')].find(e=>e.getAttribute('cx')==='415'&&e.getAttribute('cy')==='145');return [Number(star.getAttribute('r')),Number(sun.getAttribute('r'))]});
const reference=(T,L)=>Math.sqrt(L*3.828e26/(4*Math.PI*5.670374419e-8))/T**2/6.957e8;
let [a,b]=await radii();near(a/b,reference(5800,1));near(b,16);
assert.equal(await page.locator('#zoomScale').textContent(),'Display zoom: 1× (visual only)');
assert.doesNotMatch(await page.locator('main').innerText(),/diagram units/i);
const sceneTexts=await page.locator('#labScene text').allTextContents();
assert.ok(sceneTexts.includes('R / R☉ = 1'),'Sun reference must read exactly R / R☉ = 1');
assert.ok(sceneTexts.some(t=>t.startsWith('R / R☉ = ')&&t!=='R / R☉ = 1'),'Selected star displays dimensionless R / R☉');
assert.ok(sceneTexts.includes('RADIUS (R / R☉)'),'Meter heading uses RADIUS (R / R☉)');
assert.ok(sceneTexts.some(t=>/R \/ R☉$/.test(t)&&!t.startsWith('R / R☉')&&!t.startsWith('RADIUS')),'Scale bar labelled in R / R☉');
const resText=await page.locator('#result').textContent();
assert.match(resText,/Radius:\s*[\d.\s×⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺eE+-]+m\s*\(R \/ R☉ =/);
await set('t',2500);await set('l',100);[a,b]=await radii();near(a/b,reference(2500,100));near(b,16);assert.match(await page.locator('#labScene').textContent(),/Star extends beyond view/);await shot('cool-luminous-clipped');
for(let i=0;i<3;i++)await page.locator('#zoomOut').click();[a,b]=await radii();near(b,2);near(a/b,reference(2500,100));assert.ok(await page.locator('#zoomOut').isDisabled());assert.equal(await page.locator('#zoomScale').textContent(),'Display zoom: 0.125× (visual only)');await shot('zoomed-out');
await set('t',15000);await set('l',.1);[a,b]=await radii();near(a/b,reference(15000,.1));for(let i=0;i<6;i++)await page.locator('#zoomIn').click();[a,b]=await radii();near(b,100);near(a/b,reference(15000,.1));assert.ok(await page.locator('#zoomIn').isDisabled());assert.equal(await page.locator('#zoomScale').textContent(),'Display zoom: 6.25× (visual only)');await shot('hot-faint-zoomed');
}
if(lab==='hubble-law'){
assert.equal(await page.locator('#H').count(),0);
await shot('overview');
await page.locator('[data-hl-galaxy="G12"]').click();
assert.match(await page.locator('#mV0').innerText(),/21000|2\.100/);
assert.match(await page.locator('#mZ').innerText(),/0\.0700/);
await page.evaluate(()=>window._hubbleSetTimeForTest(10));
await shot('selected-expanded');
await page.locator('#reset').click();
assert.equal((await page.evaluate(()=>window._hubbleTestState())).selectedId,'G12');
assert.equal((await page.evaluate(()=>window._hubbleTestState())).a,1);
await page.locator('[data-hl-galaxy="G1"]').click();
assert.match(await page.locator('#mV0').innerText(),/2800/);
await shot('minimum-distance');
}
}await page.close();
}}finally{await browser.close()}
assert.equal(evidence.length,24);
await writeFile(dir+'/evidence.json',JSON.stringify({revision:process.env.GITHUB_SHA||null,engine,scientific:'passed',visualGeometry:'passed',semanticVisualReview:'pending',evidence},null,2));
