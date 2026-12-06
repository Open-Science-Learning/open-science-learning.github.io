import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { appendFile } from 'node:fs/promises';

const base=process.env.OSC_BASE||'http://127.0.0.1:8000/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
try{
 await page.goto(base+'first-law.html',{waitUntil:'domcontentloaded'});
 await page.locator('.osc-nav').waitFor();
 const redrawMs=await page.evaluate(()=>{
   const input=document.getElementById('vol'),lo=Number(input.min),hi=Number(input.max),times=[];
   for(let round=0;round<5;round++){
     const start=performance.now();
     for(let i=0;i<500;i++){input.value=String(lo+(hi-lo)*((i%101)/100));input.dispatchEvent(new Event('input',{bubbles:true}))}
     times.push(performance.now()-start);
   }
   const sorted=[...times].sort((a,b)=>a-b);
   return {rounds:times,median500RedrawMs:sorted[2],svgNodes:document.querySelectorAll('#labScene *').length,historyLength:history.length,heapBytes:performance.memory?.usedJSHeapSize??null};
 });
 assert.ok(Number.isFinite(redrawMs.median500RedrawMs)&&redrawMs.median500RedrawMs>0,'Redraw benchmark produces a timing');
 assert.equal(redrawMs.historyLength,500,'Long-running graph history remains capped at 500 states');
 const nodes=redrawMs.svgNodes;
 const resetButton=page.locator('#reset');
 const resetStart=performance.now();
 for(let i=0;i<100;i++)await resetButton.evaluate(el=>el.click());
 const repeatedResetMs=performance.now()-resetStart;
 const afterRepeatedResets=await page.evaluate(()=>({svgNodes:document.querySelectorAll('#labScene *').length,heapBytes:performance.memory?.usedJSHeapSize??null}));
 assert.equal(afterRepeatedResets.svgNodes,nodes,'Repeated laboratory resets keep SVG scene size stable');
 const resetTimes=[];
 for(let i=0;i<20;i++){
   const start=Date.now();await page.reload({waitUntil:'domcontentloaded'});await page.locator('.osc-nav').waitFor();
   resetTimes.push(Date.now()-start);
 }
 const resetDom=await page.evaluate(()=>({svgNodes:document.querySelectorAll('#labScene *').length,heapBytes:performance.memory?.usedJSHeapSize??null}));
 assert.equal(resetDom.svgNodes,nodes,'Repeated reset/reload keeps SVG scene size stable');
 await page.goto(base+'induction.html',{waitUntil:'domcontentloaded'});
 await page.locator('.osc-nav').waitFor();
 await page.locator('#restart').click();
 const animation=await page.evaluate(()=>new Promise(resolve=>{
   const samples=[];let start=0,previous=0;
   function frame(now){if(!start)start=now;if(previous)samples.push(now-previous);previous=now;if(now-start<1200)requestAnimationFrame(frame);else{const s=[...samples].sort((a,b)=>a-b);resolve({frames:samples.length,medianFrameMs:s.length?s[Math.floor(s.length/2)]:null,maxFrameMs:s.length?Math.max(...s):null,approxFps:s.length?1000/(s.reduce((a,b)=>a+b,0)/s.length):0})}}
   requestAnimationFrame(frame);
 }));
 assert.ok(animation.frames>0,'Animation frame benchmark recorded frames');
 const resetSorted=[...resetTimes].sort((a,b)=>a-b);
 const result={benchmark:'first-law 500 SVG redraws x 5; 100 laboratory resets; 20 page reloads; induction playback 1.2s',browser:'chromium',redrawMs,repeatedResetMs:{count:100,total:repeatedResetMs,mean:repeatedResetMs/100,dom:afterRepeatedResets},resetReloadMs:{samples:resetTimes,median:resetSorted[10]},postResetDom:resetDom,animation};
 const serialized=JSON.stringify(result,null,2);
 console.log(serialized);
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,['','## Open Science Learning performance baseline','',serialized,''].join(String.fromCharCode(10)));
}finally{await browser.close()}
