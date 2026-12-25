import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const engine=resolveBrowserName();
const browser=await launchBrowser({browserName:engine});
const names=['motion-graphs','projectile-motion','forces','moments','collisions','momentum-2d','energy'];
const dir='stage4a-screenshots/'+engine;
await mkdir(dir,{recursive:true});
try {
for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
 const page=await createIsolatedPage(browser,{viewport,deviceScaleFactor:1});
 for(const name of names){
 await page.goto('http://127.0.0.1:8000/'+name+'.html');
 await page.locator('main').waitFor();
 await page.screenshot({path:dir+'/'+name+'-'+label+'.png',fullPage:true});
 const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},String(v));
 if(name==='motion-graphs'){
 const a=await page.evaluate(()=>({a:OSCModels.dragAcceleration(-15,true,9.81,.06),terminal:Math.sqrt(9.81/.06),labels:document.getElementById('graphs').textContent}));
 assert.ok(Math.abs(a.a-3.69)<1e-10);assert.ok(a.terminal<15);assert.ok(a.labels.includes('5'));
 await page.locator('#drag').check(); const initial=await page.evaluate(()=>{h=8;launch(-15);const point=document.querySelector('#graphs circle[fill="#b56b25"]');const y=Number(point.getAttribute('cy'));state='paused';draw();return {a,v,y};}); assert.ok(Math.abs(initial.a-3.69)<1e-9);assert.equal(initial.v,-15);assert.ok(Math.abs(initial.y-(422+(5-3.69)/30*132))<1e-6); await page.screenshot({path:dir+'/motion-graphs-flight-'+label+'.png',fullPage:true});
 await page.locator('#reset').click();
 await page.locator('#drag').uncheck();
 await page.locator('#drop').click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Ground contact'));
 // Free fall from 2 m with g = 9.81 m/s² reaches the ground
 // after sqrt(4/g) seconds at a velocity of -sqrt(4*g) m/s.
 assert.match(await page.locator('#result').innerText(),
  /Time: 0\.64 s.*Height: 0 m.*Velocity: -6\.26 m\/s.*Acceleration: -9\.81 m\/s²/);
 assert.equal(await page.locator('#graphs path').count(),3);
 await page.screenshot({path:dir+'/motion-graphs-drop-'+label+'.png',fullPage:true});
 await page.locator('#reset').click();
 assert.equal(await page.locator('#graphs path').count(),0);
 assert.match(await page.locator('#result').innerText(),/Time: 0 s.*Height: 2\.00 m.*Velocity: 0 m\/s/);

 }
 if(name==='moments'){
 await set('p',0);await set('w1',100);await set('x1',4);await set('w2',100);await set('x2',4);
 for(let i=3;i<=5;i++){await page.locator('#add').click();await set('w'+i,100);await set('x'+i,4);}
 assert.match(await page.locator('#result').innerText(),/2000/);
 const transform=await page.locator('#viz g[transform]').getAttribute('transform');
 const angle=Number(transform.match(/rotate\(([-\d.]+)/)[1]);assert.ok(angle>0&&angle<=30);
 await page.screenshot({path:dir+'/moments-extreme-'+label+'.png',fullPage:true});
 }
 if(name==='projectile-motion'){await set('speed',25);await set('angle',45);assert.match(await page.locator('#range').innerText(),/63\.7 m/);
 await set('speed',18);
 for(const [angle,peak,time] of [[30,'4.1','1.83'],[60,'12.4','3.18']]){
  await set('angle',angle);
  assert.equal(await page.locator('#range').innerText(),`Range: 28.6 m · Peak: ${peak} m · Flight time: ${time} s`);
  await page.screenshot({path:dir+`/projectile-motion-${angle}-${label}.png`,fullPage:true});
 }
 }
 if(name==='forces'){await set('mass',2);await set('push',10);await set('opp',10);assert.match(await page.locator('#acc').innerText(),/0\.00 m\/s/);}
 if(name==='collisions'){
 await set('m1',1);await set('m2',10);await set('u1',5);await set('u2',-5);await set('e',1);
 const bounds=await page.evaluate(()=>{
 const {u,v,x,y}=OSCModels.collision1D(1,10,5,-5,1);
 const scale=Math.min(22,250/(2*Math.max(1,Math.abs(u),Math.abs(v),Math.abs(x),Math.abs(y))));
 return [320-2*u*scale,360-2*v*scale,320+2*x*scale,360+2*y*scale];
 });
 assert.ok(bounds.every(x=>x>=50&&x<=670));
 const arrows=await page.evaluate(()=>{const {u,v,x,y}=OSCModels.collision1D(1,10,5,-5,1);const scale=Math.min(22,250/(2*Math.max(1,Math.abs(u),Math.abs(v),Math.abs(x),Math.abs(y))));const room=(p,v)=>v>0?(680-p)/v:v<0?(p-40)/(-v):Infinity;return [0,1,2,3,4].every(t=>{const a=t<2?u:x,b=t<2?v:y,p=320+a*scale*(t-2),q=360+b*scale*(t-2),k=Math.min(14,room(p,a),room(q,b));return k>0&&[p+a*k,q+b*k].every(z=>z>=39.999&&z<=680.001);});});assert.ok(arrows);
 await page.locator('#run').click();
 await page.waitForFunction(()=>document.getElementById('playPause').textContent==='Replay',{},{timeout:20000});
 await page.screenshot({path:dir+'/collisions-extreme-'+label+'.png',fullPage:true});
 await set('m1',2);await set('m2',2);await set('u1',3);await set('u2',-1);await set('e',1);assert.match(await page.locator('#result').innerText(),/-1\.00, 3\.00/);}
 if(name==='momentum-2d'){await set('m1',.2);await set('m2',.2);await set('u',2);await set('a',0);const z=await page.evaluate(()=>OSCModels.collision2D(.2,.2,2,0));assert.ok(Math.abs(z.vx)<1e-10&&Math.abs(z.wx-2)<1e-10);}
 if(name==='energy'){await set('mass',2);await set('height',20);await set('fraction',100);assert.match(await page.locator('#result').innerText(),/392\.40 J/);}
 }
 await page.close();
}
}finally{await browser.close();}
console.log('Stage 4A reference checks and screenshots completed: '+engine);
