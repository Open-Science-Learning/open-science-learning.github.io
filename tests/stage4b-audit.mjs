import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const engine=resolveBrowserName(), browser=await launchBrowser({browserName:engine});
const dir='stage4b-screenshots/'+engine;await mkdir(dir,{recursive:true});
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t, a+' != '+b);
try{for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce'});
for(const name of ['pendulum','damping','driven-resonance','standing-waves','wave-explorer','doppler','acoustic-impedance','interference']){
await page.goto('http://127.0.0.1:8000/'+name+'.html');await page.locator('main').waitFor();
await page.screenshot({path:dir+'/'+name+'-'+label+'.png',fullPage:true});
const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);
const read=async(id)=>page.locator('#'+id).innerText();
const shot=tag=>page.screenshot({path:dir+'/'+name+'-'+tag+'-'+label+'.png',fullPage:true});
if(name==='pendulum'){await set('length',1);await set('gravity',1);assert.match(await read('result'),/6\.283/);await shot('low-gravity');await set('length',2);await set('gravity',20);assert.match(await read('result'),/1\.987/);}
if(name==='damping'){await page.locator('#critical').click();assert.equal(await page.locator('#z + .osc-exact-row input').inputValue(),'1');await set('f',1);assert.match(await read('result'),/Critically damped/);await shot('critical');const a=await page.evaluate(()=>OSCModels.dampedDisplacement(1/(2*Math.PI),1,1));near(a,2/Math.E);await set('z',2);assert.match(await read('result'),/Overdamped/);}
if(name==='driven-resonance'){await set('f0',1);await set('f',1);await set('z',.05);const a=await page.evaluate(()=>[OSCModels.drivenAmplitude(1,1,.05),OSCModels.drivenLag(1,1,.05)]);near(a[0],10);near(a[1],Math.PI/2);await shot('at-resonance');await set('f',2);await shot('above-resonance');}
if(name==='standing-waves'){await set('tension',1.6);await set('frequency',1);assert.match(await read('waveSpeed'),/4\.00/);for(const left of ['fixed','free'])for(const right of ['fixed','free']){const a=await page.evaluate(([l,r])=>OSCModels.standingSamples(2,4,2*Math.PI,l==='free',r==='free'),[left,right]);assert.equal(a.length,321);assert.ok(a.every(s=>Number.isFinite(s.re)&&Number.isFinite(s.im)));if(right==='fixed')near(Math.hypot(a[320].re,a[320].im),0);}}
if(name==='standing-waves'){
 await set('tension',1.6);
 for(const left of ['fixed','free'])for(const right of ['fixed','free']){
   await set('leftEnd',left);await set('rightEnd',right);
   for(const f of [.25,left===right?1:.5,12]){
     await set('frequency',f);
     const a=await page.evaluate(([l,r,f])=>OSCModels.standingSamples(2,4,2*Math.PI*f,l==='free',r==='free'),[left,right,f]);
     if(left==='fixed'){near(a[0].re,.006);near(a[0].im,0);}
     else if(f<=1){const h=a[1].x-a[0].x;near((-3*a[0].re+4*a[1].re-a[2].re)/(2*h),.005,0.00002);near((-3*a[0].im+4*a[1].im-a[2].im)/(2*h),0,0.00002);}
     assert.ok(a.every(s=>Math.hypot(s.re,s.im)<.13),'Unclipped physical envelope');if(right==='fixed'){near(a[320].re,0);near(a[320].im,0);}
     for(const ph of [0,Math.PI/2]){
       const geometry=await page.evaluate(ph=>{phase=ph;draw();const points=document.getElementById('string').getAttribute('d').match(/[ML][\d.]+ [-\d.]+/g).map(s=>Number(s.split(' ')[1]));return {first:points[0],last:points.at(-1),min:Math.min(...points),max:Math.max(...points),tip:Number($('driveTip').getAttribute('cy')),left:$('leftRing')?Number($('leftRing').getAttribute('cy')):null,right:$('rightRing')?Number($('rightRing').getAttribute('cy')):null}},ph);
       assert.ok(geometry.min>=25&&geometry.max<=285);near(geometry.first,geometry.tip,.006);
       if(geometry.left!==null)near(geometry.first,geometry.left,.006);
       if(geometry.right!==null)near(geometry.last,geometry.right,.006);
     }
     if(f!==12){await page.evaluate(()=>{const peak=samples.reduce((a,b)=>Math.hypot(a.re,a.im)>Math.hypot(b.re,b.im)?a:b);phase=-Math.atan2(peak.im,peak.re);draw();});await page.screenshot({path:dir+'/standing-'+left+'-'+right+'-'+f+'-'+label+'.png',fullPage:true});}
   }
 }
}
if(name==='wave-explorer'){await set('freq',4);await set('velocity',1);assert.match(await read('lambda'),/0\.25 m/);assert.equal(await read('waveGridSpacing'),label==='mobile'?'0.125':'0.5');if(label==='mobile'){await page.setViewportSize({width:768,height:844});await page.waitForFunction(()=>document.getElementById('waveGridSpacing').textContent==='0.5');await page.setViewportSize(viewport);await page.waitForFunction(()=>document.getElementById('waveGridSpacing').textContent==='0.125');}const a=await page.evaluate(()=>OSCModels.travelingWave(.0625,.25,0));near(a,.5);}
if(name==='doppler'){await set('f',400);await set('u',0);await set('v',0);assert.match(await read('result'),/Left listener: 400 Hz.*Right listener: 400 Hz/);await shot('stationary');await set('u',60);assert.match(await read('result'),/Left listener: 340 Hz.*Right listener: 485 Hz/);await shot('approach-and-recession');await set('u',150);await set('v',-100);const a=await read('result');assert.ok(!/NaN|Infinity/.test(a));}
if(name==='interference'){
  await page.locator('#pause').click();
  await set('offset',0);
  assert.match(await read('result'),/Resultant amplitude: 1\.00 m/);
  await shot('constructive');
  await set('offset',180);
  assert.match(await read('result'),/Resultant amplitude: 0\.00 m/);
  await shot('destructive');
}
if(name==='acoustic-impedance'){await page.locator('#match').click();assert.match(await read('result'),/Reflected: 0 W\/m² \(0%\)/);const a=await page.evaluate(()=>OSCModels.acousticCoefficients(1,4));near(a.R,.36);near(a.T,.64);await set('z1',-4);await set('z2',1.7);}
await page.screenshot({path:dir+'/'+name+'-boundary-'+label+'.png',fullPage:true});
}await page.close();
}}finally{await browser.close()}
console.log('Stage 4B audit complete: '+engine);
