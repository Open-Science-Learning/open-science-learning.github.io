import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const engine=process.env.PW_BROWSER||'chromium', browser=await ({chromium,firefox,webkit}[engine]).launch();
const dir='stage4b-screenshots/'+engine;await mkdir(dir,{recursive:true});
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t, a+' != '+b);
try{for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await browser.newPage({viewport,reducedMotion:'reduce'});
for(const name of ['pendulum','damping','driven-resonance','standing-waves','wave-explorer','doppler','acoustic-impedance']){
await page.goto('http://127.0.0.1:8000/'+name+'.html');await page.locator('main').waitFor();
await page.screenshot({path:dir+'/'+name+'-'+label+'.png',fullPage:true});
const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);
const read=async(id)=>page.locator('#'+id).innerText();
if(name==='pendulum'){await set('length',1);await set('gravity',1);assert.match(await read('result'),/6\.283/);await set('length',2);await set('gravity',20);assert.match(await read('result'),/1\.987/);}
if(name==='damping'){await set('z',1);await set('f',1);assert.match(await read('result'),/Critically damped/);const a=await page.evaluate(()=>OSCModels.dampedDisplacement(1/(2*Math.PI),1,1));near(a,2/Math.E);await set('z',2);assert.match(await read('result'),/Overdamped/);}
if(name==='driven-resonance'){await set('f0',1);await set('f',1);await set('z',.05);const a=await page.evaluate(()=>[OSCModels.drivenAmplitude(1,1,.05),OSCModels.drivenLag(1,1,.05)]);near(a[0],10);near(a[1],Math.PI/2);}
if(name==='standing-waves'){await set('tension',1.6);await set('frequency',1);assert.match(await read('waveSpeed'),/4\.00/);for(const left of ['fixed','free'])for(const right of ['fixed','free']){const a=await page.evaluate(([l,r])=>OSCModels.standingSamples(2,4,2*Math.PI,l==='free',r==='free'),[left,right]);assert.equal(a.length,321);assert.ok(a.every(s=>Number.isFinite(s.re)&&Number.isFinite(s.im)));if(right==='fixed')near(Math.hypot(a[320].re,a[320].im),0);}}
if(name==='wave-explorer'){await set('freq',4);await set('velocity',1);assert.match(await read('lambda'),/0\.25 m/);const a=await page.evaluate(()=>OSCModels.travelingWave(.0625,.25,0));near(a,.5);}
if(name==='doppler'){await set('f',400);await set('u',0);await set('v',0);assert.match(await read('result'),/Left listener: 400 Hz.*Right listener: 400 Hz/);await set('u',150);await set('v',-100);const a=await read('result');assert.ok(!/NaN|Infinity/.test(a));}
if(name==='acoustic-impedance'){await page.locator('#match').click();assert.match(await read('result'),/Reflected: 0 W\/m² \(0%\)/);const a=await page.evaluate(()=>OSCModels.acousticCoefficients(1,4));near(a.R,.36);near(a.T,.64);await set('z1',-4);await set('z2',1.7);}
await page.screenshot({path:dir+'/'+name+'-boundary-'+label+'.png',fullPage:true});
}await page.close();
}}finally{await browser.close()}
console.log('Stage 4B audit complete: '+engine);
