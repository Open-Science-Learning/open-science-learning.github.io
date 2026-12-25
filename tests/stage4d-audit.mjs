import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const engine=resolveBrowserName(),browser=await launchBrowser({browserName:engine}),dir='stage4d-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,a+' != '+b);
try{for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce'});
for(const name of ['ohms-law','resistivity','internal-resistance','potential-divider','potentiometer','circuit-builder']){
await page.goto('http://127.0.0.1:8000/'+name+'.html');await page.locator('main').waitFor();
const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);
const read=id=>page.locator('#'+id).innerText();
const shot=tag=>page.screenshot({path:dir+'/'+name+'-'+tag+'-'+label+'.png',fullPage:true});
await shot('default');
if(name==='ohms-law'){if(label==='mobile'){const b=await page.evaluate(()=>{const s=document.querySelector('.circuit-stage'),[r,v]=s.querySelectorAll(':scope > div'),g=s.querySelector('svg'),a=r.getBoundingClientRect(),c=g.getBoundingClientRect(),d=v.getBoundingClientRect(),e=document.getElementById('current').getBoundingClientRect();return a.bottom<=c.top&&c.bottom<=d.top&&d.bottom<=e.top});assert.ok(b,'mobile controls must not overlap circuit or result');}await set('r',2);await set('v',12);assert.match(await read('current'),/6\.00 A/);await shot('maximum');await set('v',0);assert.match(await read('current'),/0\.00 A/);assert.equal(await page.locator('#direction').evaluate(e=>getComputedStyle(e).visibility),'hidden');}
if(name==='resistivity'){await set('metal',1);await set('L',10);await set('A',.1);const a=await page.evaluate(()=>{return document.getElementById('result').textContent});assert.match(a,/1\.68\s*Ω/);await shot('thin');await set('A',5);}
if(name==='internal-resistance'){await set('e',12);await set('r',.1);await set('R',.5);await set('currentRange',5);assert.match(await read('result'),/Current: 20 A/);assert.match(await read('result'),/outside graph range/);await shot('outside');await set('currentRange',50);assert.doesNotMatch(await read('result'),/outside graph range/);}
if(name==='potential-divider'){await set('a','fixed');await set('b','fixed');await set('v',12);await set('r1',3);await set('r2',9);assert.match(await read('result'),/V₁: 3\.00 V.*V₂ \(Vout\): 9\.00 V.*Vs = V₁ \+ V₂: 12\.00 V.*Current: 1 mA/);await set('v',6);await set('r1',10);await set('r2',20);assert.match(await read('result'),/V₁: 2\.00 V.*V₂ \(Vout\): 4\.00 V.*Vs = V₁ \+ V₂: 6\.00 V/);await set('a','ldr');await set('light',100);near(await page.evaluate(()=>OSCModels.resistance('ldr',1,100,25)),10);await set('b','ntc');await set('temp',25);near(await page.evaluate(()=>OSCModels.resistance('ntc',1,100,25)),10);}
if(name==='potentiometer'){await set('v',6);await set('e',3);await set('x',50);assert.match(await read('result'),/Near null/);near(await page.evaluate(()=>OSCModels.potentiometer(6,3,50).I),0);await shot('null');await set('x',0);near(await page.evaluate(()=>OSCModels.potentiometer(6,3,0).I),-300);await set('x',100);near(await page.evaluate(()=>OSCModels.potentiometer(6,3,100).I),300);}
if(name==='circuit-builder'){await set('resistance',10);await page.locator('#example').click();let a=await page.evaluate(()=>solve().read);near(Math.abs(a[0]),6/10.02,1e-6);near(Math.abs(a[1]),6/10.02,1e-6);await shot('series');await page.locator('#parallel').click();a=await page.evaluate(()=>solve().read);near(Math.abs(a[0]),6/5.01,1e-6);near(Math.abs(a[1]),3/5.01,1e-6);near(Math.abs(a[2]),3/5.01,1e-6);await shot('parallel');await page.locator('#reset').click();assert.match(await read('result'),/Add a battery/);}
await shot('boundary');
}await page.close();
}}finally{await browser.close()}
console.log('Stage 4D audit complete: '+engine);
