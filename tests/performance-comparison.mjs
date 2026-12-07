import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const targets=[{name:'baseline',url:'http://127.0.0.1:8001/'},{name:'refactored',url:'http://127.0.0.1:8002/'}];
const views=[{name:'desktop',width:1280,height:900},{name:'mobile',width:390,height:844}];
const repeats=3;
const browser=await chromium.launch({headless:true});
const samples=[];
async function context(v){
 const c=await browser.newContext({viewport:{width:v.width,height:v.height},hasTouch:v.name==='mobile'});
 await c.route('https://static.cloudflareinsights.com/**',r=>r.abort());
 return c;
}
async function catalogue(t){
 const c=await context(views[0]);try{
 const p=await c.newPage();await p.goto(t.url);
 return (await p.locator('a.tile').evaluateAll(a=>a.map(x=>x.getAttribute('href')))).sort();
 }finally{await c.close();}
}
async function measure(t,v,path,repeat){
 const c=await context(v);try{
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const cdp=await c.newCDPSession(p);
 await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp.send('Performance.enable');
 const response=await p.goto(new URL(path,t.url).href,{waitUntil:'load',timeout:30000});
 assert.ok(response?.ok(),t.name+' '+path+' HTTP failure');
 await p.locator('.osc-nav').waitFor({timeout:10000});
 const timing=await p.evaluate(async()=>{
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const n=performance.getEntriesByType('navigation')[0];
 const paints=Object.fromEntries(performance.getEntriesByType('paint').map(p=>[p.name,p.startTime]));
 const resources=[n,...performance.getEntriesByType('resource')].map(r=>({url:r.name,initiator:r.initiatorType??'navigation',transferBytes:r.transferSize,encodedBytes:r.encodedBodySize,decodedBytes:r.decodedBodySize,overheadBytes:r.transferSize>0?r.transferSize-r.encodedBodySize:0}));
 return {resources,domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,readyTwoFramesMs:performance.now(),firstContentfulPaintMs:paints['first-contentful-paint']??null,transferBytes:n.transferSize+performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0)};
 });
 assert.equal(timing.resources.reduce((sum,r)=>sum+r.transferBytes,0),timing.transferBytes);
 assert.ok(timing.resources.every(r=>[r.transferBytes,r.encodedBytes,r.decodedBytes].every(x=>Number.isFinite(x)&&x>=0)));
 const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 assert.deepEqual(errors,[],t.name+' '+path+' runtime errors');
 return {target:t.name,viewport:v.name,path,repeat,...timing,scriptMs:m.ScriptDuration*1000,taskMs:m.TaskDuration*1000,jsHeapBytes:m.JSHeapUsedSize,layoutCount:m.LayoutCount};
 }finally{await c.close();}
}
function median(values){const a=values.filter(Number.isFinite).sort((a,b)=>a-b);return !a.length?null:a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;}
try{
 const paths=await catalogue(targets[0]);assert.equal(paths.length,43);assert.equal(new Set(paths).size,43);assert.deepEqual(await catalogue(targets[1]),paths);
 for(const t of targets)await measure(t,views[0],paths[0],-1);
 for(const v of views)for(const [i,path] of paths.entries())for(let r=0;r<repeats;r++){
 const order=(i+r)%2?[...targets].reverse():targets;
 for(const t of order)samples.push(await measure(t,v,path,r));
 }
 assert.equal(samples.length,43*2*2*repeats);
 const metrics=['domContentLoadedMs','loadMs','readyTwoFramesMs','firstContentfulPaintMs','transferBytes','scriptMs','taskMs','jsHeapBytes','layoutCount'];
 const summaries=[];
 for(const v of views)for(const path of paths){
 const row={viewport:v.name,path};
 for(const key of metrics){
 const pair=targets.map(t=>median(samples.filter(s=>s.viewport===v.name&&s.path===path&&s.target===t.name).map(s=>s[key])));
 row[key]={baseline:pair[0],refactored:pair[1],deltaPct:pair[0]>0&&pair[1]!==null?100*(pair[1]-pair[0])/pair[0]:null};
 }
 summaries.push(row);
 }
 const report={baselineCommit:process.env.OSC_BASELINE_SHA,refactoredCommit:process.env.OSC_REFACTORED_SHA,browser:browser.version(),node:process.version,platform:process.platform,arch:process.arch,repeats,samples,summaries};
 await writeFile('performance-comparison.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({sampleCount:samples.length,labCount:paths.length,baselineCommit:report.baselineCommit,refactoredCommit:report.refactoredCommit,browser:report.browser,aggregate:views.map(v=>({viewport:v.name,medianDeltaPct:Object.fromEntries(metrics.map(k=>[k,median(summaries.filter(s=>s.viewport===v.name).map(s=>s[k].deltaPct))]))}))},null,2));
}finally{await browser.close();}
