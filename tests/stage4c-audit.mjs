import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const engine=resolveBrowserName(),browser=await launchBrowser({browserName:engine}),dir='stage4c-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t,a+' != '+b);
try{for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce'});
for(const name of ['interference','double-slit','polarization','diffraction-grating','refraction','lenses']){
await page.goto('http://127.0.0.1:8000/'+name+'.html');await page.locator('main').waitFor();
const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);
const result=()=>page.locator('#result').innerText();
const shot=tag=>page.screenshot({path:dir+'/'+name+'-'+tag+'-'+label+'.png',fullPage:true});
await shot('default');
if(name==='interference'){await set('a1',1);await set('a2',1);await set('offset',0);assert.match(await result(),/2\.00 m/);await shot('constructive');await set('offset',180);assert.match(await result(),/0\.00 m/);}
if(name==='double-slit'){const a=await page.evaluate(()=>{const d=.0003,l=550e-9,L=1.5;const q=l/(2*d),y=1000*L*q/Math.sqrt(1-q*q);return [OSCModels.slitIntensity(0,d,.00004,l,L),OSCModels.slitIntensity(y,d,.00004,l,L),OSCModels.slitIntensity(-y,d,.00004,l,L)]});near(a[0],1);near(a[1],0);near(a[2],0);await set('d',1);await set('a',.09);await set('l',400);await set('L',.5);}
if(name==='polarization'){await page.locator('#crossed').click();assert.match(await result(),/0%/);await shot('crossed');await page.locator('#three').click();assert.match(await result(),/12\.5%/);}
if(name==='diffraction-grating'){await set('d',1);await set('l',500);assert.match(await result(),/Maximum order: 2/);const a=await page.evaluate(()=>OSCModels.diffractionOrders(1000,500));assert.equal(a.length,5);near(a[3].deg,30);near(a[4].deg,90);await shot('grazing');await set('d',.5);await set('l',700);assert.match(await result(),/Maximum order: 0/);}
if(name==='refraction'){await set('n1',2);await set('n2',1);await set('angle',30);assert.match(await result(),/Angle of refraction: 90\.0°/);await shot('critical');await set('angle',31);assert.match(await result(),/Total internal reflection/);}
if(name==='lenses'){await set('f',10);await set('d',20);assert.match(await result(),/Image distance: 20\.00 cm.*Magnification: -1\.00/);await set('d',10);assert.match(await result(),/Image at infinity/);await shot('focal');await set('d',5);assert.match(await result(),/Image distance: -10\.00 cm.*Magnification: 2\.00/);}
await shot('boundary');
}await page.close();
}}finally{await browser.close()}
console.log('Stage 4C audit complete: '+engine);
