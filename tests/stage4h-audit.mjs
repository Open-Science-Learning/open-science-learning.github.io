import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const engine=process.env.PW_BROWSER||'chromium',browser=await ({chromium,firefox,webkit}[engine]).launch(),dir='stage4h-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const evidence=[],near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' != '+b);
try{for(const [viewportName,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await browser.newPage({viewport,reducedMotion:'reduce'});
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
await set('t',2500);await set('l',100);[a,b]=await radii();near(a/b,reference(2500,100));near(b,16);assert.match(await page.locator('#labScene').textContent(),/Star extends beyond view/);await shot('cool-luminous-clipped');
for(let i=0;i<3;i++)await page.locator('#zoomOut').click();[a,b]=await radii();near(b,2);near(a/b,reference(2500,100));assert.ok(await page.locator('#zoomOut').isDisabled());await shot('zoomed-out');
await set('t',15000);await set('l',.1);[a,b]=await radii();near(a/b,reference(15000,.1));for(let i=0;i<6;i++)await page.locator('#zoomIn').click();[a,b]=await radii();near(b,100);near(a/b,reference(15000,.1));assert.ok(await page.locator('#zoomIn').isDisabled());await shot('hot-faint-zoomed');
}
if(lab==='hubble-law'){
await set('H',70);await set('scaleA',1);for(const d of [10,100,300]){await set('d',d);await page.locator('#measure').click()}assert.deepEqual(await page.evaluate(()=>points),[[10,700],[100,7000],[300,21000]]);await shot('present-day');
await set('scaleA',1.35);assert.deepEqual(await page.evaluate(()=>points),[[10,700],[100,7000],[300,21000]]);
await set('H',90);assert.equal(await page.evaluate(()=>points.length),0);await set('d',300);await page.locator('#measure').click();assert.deepEqual(await page.evaluate(()=>points),[[300,27000]]);assert.match(await page.locator('#result').innerText(),/Redshift: 0\.0901/);await shot('expanded-scale');
await page.locator('#reset').click();assert.equal(await page.evaluate(()=>points.length),0);await set('H',50);await set('d',10);await set('scaleA',1);await page.locator('#measure').click();assert.deepEqual(await page.evaluate(()=>points),[[10,500]]);await shot('minimum-distance');
}
}await page.close();
}}finally{await browser.close()}
assert.equal(evidence.length,16);
await writeFile(dir+'/evidence.json',JSON.stringify({revision:process.env.GITHUB_SHA||null,engine,scientific:'passed',visualGeometry:'passed',semanticVisualReview:'pending',evidence},null,2));
