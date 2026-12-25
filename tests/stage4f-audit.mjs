import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const engine=resolveBrowserName(),browser=await launchBrowser({browserName:engine}),dir='stage4f-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const evidence=[],near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),a+' != '+b);
try{for(const [viewportName,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce',hasTouch:viewportName==='mobile'});
await page.addInitScript(()=>{let seed=12345;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)});
for(const lab of ['first-law','rms-speed','gas-laws']){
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
if(lab==='first-law'){
await set('vol',2);let a=await page.evaluate(()=>({T,V,Q,W}));let expected=300*Math.pow(5/2,2/3);near(a.T,expected);near(a.W,.3*8.314*(300-expected));near(a.Q,0);await shot('compression');
await set('heat',100);await page.locator('#apply').click();a=await page.evaluate(()=>({T,Q,W}));near(a.T,expected+100/(.3*8.314));near(.3*8.314*(a.T-300),a.Q-a.W);await shot('heated');await page.locator('#reset').click();near(await page.evaluate(()=>T),300);
}
if(lab==='rms-speed'){
await set('t',1000);await set('m',2);const expected=Math.sqrt(3*8.314*1000/.002);near(await page.evaluate(()=>OSCModels.rmsSpeed(1000,2)),expected);assert.match(await page.locator('#result').innerText(),/outside selected axis range/);await shot('outside-range');await set('speedRange',9000);await shot('expanded-range');await set('t',100);await set('m',44);near(await page.evaluate(()=>OSCModels.rmsSpeed(100,44)),Math.sqrt(3*8.314*100/.044));
}
if(lab==='gas-laws'){
await set('volume',2);await set('temp',500);assert.match(await page.locator('#result').innerText(),/415\.7 kPa/);near(Number(await page.locator('#gauge').getAttribute('height')),(.2*8.314*500/2)/450*210);await shot('compressed-hot');await page.locator('#piston').press('End');await set('temp',200);assert.match(await page.locator('#result').innerText(),/33\.3 kPa/);assert.equal(await page.locator('#volume').inputValue(),'10');assert.equal(await page.locator('input[type=number]').first().inputValue(),'10');const bounds=await page.evaluate(()=>{const a=document.querySelector('#piston').getBoundingClientRect(),b=document.querySelector('#gauge').getBoundingClientRect();return a.right<=b.left});assert.ok(bounds,'piston clear of gauge');await shot('expanded-cold');
const piston=page.locator('#piston'),handle=piston.locator('rect').last();for(const volume of [2,5,10]){await set('volume',volume);await handle.scrollIntoViewIfNeeded();const hit=await handle.evaluate(e=>{const r=e.getBoundingClientRect(),g=e.parentElement.getBoundingClientRect();return {handle:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e,groupCenter:e.parentElement.contains(document.elementFromPoint(g.x+g.width/2,g.y+g.height/2))}});assert.ok(hit.handle,JSON.stringify({engine,viewportName,volume,hit}));console.log(JSON.stringify({engine,viewportName,volume,hit}));await piston.evaluate(e=>{e.dataset.testPointer='';e.addEventListener('pointerdown',ev=>{e.dataset.testPointer=ev.pointerType},{once:true})});if(viewportName==='mobile')await handle.tap();else await handle.click();assert.equal(await piston.getAttribute('data-test-pointer'),viewportName==='mobile'?'touch':'mouse');await piston.evaluate(e=>delete e.dataset.testPointer);assert.equal(await page.locator('#volume').inputValue(),String(volume));}
await set('volume',5);await handle.scrollIntoViewIfNeeded();const drag=await handle.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,dx:40*e.getScreenCTM().a}});await page.mouse.move(drag.x,drag.y);await page.mouse.down();await page.mouse.move(drag.x+drag.dx,drag.y,{steps:5});await page.mouse.up();assert.equal(await page.locator('#volume').inputValue(),'6');assert.equal(await page.locator('input[type=number]').first().inputValue(),'6');

}
}await page.close();
}}finally{await browser.close()}
assert.equal(evidence.length,18);
await writeFile(dir+'/evidence.json',JSON.stringify({revision:process.env.GITHUB_SHA||null,engine,scientific:'passed',visualGeometry:'passed',semanticVisualReview:'pending',evidence},null,2));
