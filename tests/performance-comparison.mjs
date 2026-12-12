import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const targets=[{name:'baseline',url:'http://127.0.0.1:8001/'},{name:'refactored',url:'http://127.0.0.1:8002/'}];
const views=[{name:'desktop',width:1280,height:900},{name:'mobile',width:390,height:844}];
const repeats=3;
const browser=await chromium.launch({headless:true});
const samples=[];
async function context(v,warm=false){
 const c=await browser.newContext({viewport:{width:v.width,height:v.height},hasTouch:v.name==='mobile'});
 if(!warm) await c.route('https://static.cloudflareinsights.com/**',r=>r.abort());
 return c;
}
async function catalogue(t){
 const c=await context(views[0]);try{
 const p=await c.newPage();await p.goto(t.url);
 return (await p.locator('a.tile').evaluateAll(a=>a.map(x=>x.getAttribute('href')))).sort();
 }finally{await c.close();}
}
async function measure(t,v,path,repeat,session=null){
 const c=session?.context??await context(v);try{
 const p=session?.page??await c.newPage(),errors=[];const onError=e=>errors.push(e.message);p.on('pageerror',onError);
 const cdp=await c.newCDPSession(p);
 await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:!session});
 if(session) await cdp.send('Network.setBlockedURLs',{urls:['https://static.cloudflareinsights.com/*']});
 await cdp.send('Performance.enable');
 if(!session||!session.layoutShiftObserver){
 await p.addInitScript(()=>{
  window.oscLoadLayoutShift=null;
  if(!PerformanceObserver.supportedEntryTypes.includes('layout-shift'))return;
  window.oscLoadLayoutShift=0;
  new PerformanceObserver(list=>{
   for(const entry of list.getEntries()){
    if(!entry.hadRecentInput)window.oscLoadLayoutShift+=entry.value;
   }
  }).observe({type:'layout-shift',buffered:true});
 });
 if(session)session.layoutShiftObserver=true;
 }
 const response=await p.goto(new URL(path,t.url).href,{waitUntil:'load',timeout:30000});
 assert.ok(response?.ok(),t.name+' '+path+' HTTP failure');
 await p.locator('.osc-nav').waitFor({timeout:10000});
 const timing=await p.evaluate(async()=>{
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const n=performance.getEntriesByType('navigation')[0];
 const paints=Object.fromEntries(performance.getEntriesByType('paint').map(p=>[p.name,p.startTime]));
 const resources=[n,...performance.getEntriesByType('resource')].map(r=>({url:r.name,initiator:r.initiatorType??'navigation',transferBytes:r.transferSize,encodedBytes:r.encodedBodySize,decodedBytes:r.decodedBodySize,overheadBytes:r.transferSize>0?r.transferSize-r.encodedBodySize:0}));
 return {resources,loadLayoutShift:window.oscLoadLayoutShift,domContentLoadedMs:n.domContentLoadedEventEnd,loadMs:n.loadEventEnd,readyTwoFramesMs:performance.now(),firstContentfulPaintMs:paints['first-contentful-paint']??null,transferBytes:n.transferSize+performance.getEntriesByType('resource').reduce((a,r)=>a+r.transferSize,0)};
 });
 assert.equal(timing.resources.reduce((sum,r)=>sum+r.transferBytes,0),timing.transferBytes);
 assert.ok(timing.resources.every(r=>[r.transferBytes,r.encodedBytes,r.decodedBytes].every(x=>Number.isFinite(x)&&x>=0)));
 const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 assert.deepEqual(errors,[],t.name+' '+path+' runtime errors');
 p.off('pageerror',onError);await cdp.detach();
 return {target:t.name,viewport:v.name,path,repeat,...timing,scriptMs:m.ScriptDuration*1000,taskMs:m.TaskDuration*1000,jsHeapBytes:m.JSHeapUsedSize,layoutCount:m.LayoutCount};
 }finally{if(!session)await c.close();}
}
function median(values){const a=values.filter(Number.isFinite).sort((a,b)=>a-b);return !a.length?null:a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;}
try{
 const paths=await catalogue(targets[0]),candidatePaths=await catalogue(targets[1]);
 const addedPaths=candidatePaths.filter(path=>!paths.includes(path));
 assert.equal(new Set(paths).size,paths.length);
 assert.equal(new Set(candidatePaths).size,candidatePaths.length);
 assert.deepEqual(candidatePaths.filter(path=>!addedPaths.includes(path)),paths,'Existing laboratory inventory must be preserved');
 if(process.env.OSC_BASELINE_SHA==='7fbdb63397a53354f5fa5296f090ccc46ec08623'){
  assert.equal(paths.length,43);assert.equal(candidatePaths.length,46);
  assert.deepEqual(addedPaths,['density-upthrust.html','motors-generators.html','uncertainties.html']);
 }
 for(const t of targets)await measure(t,views[0],paths[0],-1);
 for(const v of views)for(const [i,path] of paths.entries())for(let r=0;r<repeats;r++){
 const order=(i+r)%2?[...targets].reverse():targets;
 for(const t of order)samples.push(await measure(t,v,path,r));
 }
 assert.equal(samples.length,paths.length*views.length*targets.length*repeats);
 const metrics=['domContentLoadedMs','loadMs','readyTwoFramesMs','firstContentfulPaintMs','transferBytes','scriptMs','taskMs','jsHeapBytes','layoutCount','loadLayoutShift'];
 const summaries=[];
 for(const v of views)for(const path of paths){
 const row={viewport:v.name,path};
 for(const key of metrics){
 const pair=targets.map(t=>median(samples.filter(s=>s.viewport===v.name&&s.path===path&&s.target===t.name).map(s=>s[key])));
 row[key]={baseline:pair[0],refactored:pair[1],deltaPct:pair[0]>0&&pair[1]!==null?100*(pair[1]-pair[0])/pair[0]:null};
 }
 summaries.push(row);
 }
 const warmSamples=[],warmSessions=[];
 for(const v of views)for(let r=0;r<repeats;r++){
 const sequence=r===1?[...paths].reverse():r===2?[...paths.slice(21),...paths.slice(0,21)]:paths;
 const order=r%2?[...targets].reverse():targets;
 for(const t of order){
 const c=await context(v,true);try{
 const p=await c.newPage();const session={context:c,page:p};
 const rows=[];
 for(const [position,path] of sequence.entries()){
 const sample=await measure(t,v,path,r,session);
 const row={...sample,position};rows.push(row);warmSamples.push(row);
 }
 const local=rows.flatMap(x=>x.resources).filter(x=>x.url.startsWith(t.url)&&x.initiator!=='navigation');
 const reused=local.filter(x=>x.transferBytes===0&&x.encodedBytes>0);
 assert.ok(reused.length>0,'No observed cache reuse: '+t.name+' '+v.name);
 warmSessions.push({target:t.name,viewport:v.name,repeat:r,transferBytes:rows.reduce((a,x)=>a+x.transferBytes,0),cachedResources:reused.length,resourceCount:local.length});
 }finally{await c.close();}
 }
 }
 assert.equal(warmSamples.length,paths.length*views.length*targets.length*repeats);
 assert.equal(warmSessions.length,2*2*repeats);
 const outlierPaths=['collisions.html','rms-speed.html','wave-explorer.html','polarization.html','stellar-radius.html'];
 const outlierRepeats=15,outlierSamples=[],outlierSummaries=[];
 assert.ok(outlierPaths.every(p=>paths.includes(p)));
 for(const v of views)for(let r=0;r<outlierRepeats;r++)for(const [i,path] of outlierPaths.entries()){
 const order=(i+r)%2?[...targets].reverse():targets;
 for(const t of order)outlierSamples.push(await measure(t,v,path,r));
 }
 assert.equal(outlierSamples.length,5*2*2*outlierRepeats);
 assert.equal(new Set(outlierSamples.map(s=>[s.target,s.viewport,s.path,s.repeat].join('|'))).size,outlierSamples.length);
 const quantile=(a,q)=>{const b=[...a].sort((x,y)=>x-y),i=(b.length-1)*q,j=Math.floor(i);return b[j]+(b[Math.ceil(i)]-b[j])*(i-j);};
 for(const v of views)for(const path of outlierPaths)for(const metric of ['loadMs','readyTwoFramesMs','jsHeapBytes','taskMs','domContentLoadedMs','scriptMs']){
 const rows=targets.map(t=>outlierSamples.filter(s=>s.target===t.name&&s.viewport===v.name&&s.path===path).sort((a,b)=>a.repeat-b.repeat));
 assert.ok(rows.every(a=>a.length===outlierRepeats&&a.every(s=>Number.isFinite(s[metric]))));
 const values=rows.map(a=>a.map(s=>s[metric]));
 const deltas=values[1].map((x,i)=>x-values[0][i]);
 const describe=a=>({median:median(a),q1:quantile(a,.25),q3:quantile(a,.75),min:Math.min(...a),max:Math.max(...a)});
 outlierSummaries.push({viewport:v.name,path,metric,baseline:describe(values[0]),refactored:describe(values[1]),pairedDelta:describe(deltas),positivePairs:deltas.filter(x=>x>0).length,negativePairs:deltas.filter(x=>x<0).length});
 }
 const animationCases=[['pendulum.html',null,'pause'],['damping.html','run','pause'],['driven-resonance.html',null,'pause'],['standing-waves.html',null,'pause'],['wave-explorer.html',null,'pause'],['ac-rlc.html',null,'pause'],['capacitor-rc.html','charge','pause'],['rms-speed.html',null,'pause'],['induction.html','restart','freeze']];
 const animationSamples=[],animationRepeats=3,windowMs=1500;
 async function animationMeasure(t,v,entry,repeat){
 const [path,start,pause,options={}]=entry,c=await context(v);try{
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
 const original=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
 const counts={callbacks:0,canvasClears:0,canvasStrokes:0};
 window.__oscBench=counts;window.__oscBenchFrame=original;
 window.requestAnimationFrame=fn=>original(ts=>{counts.callbacks++;fn(ts)});
 for(const [name,key] of [['clearRect','canvasClears'],['stroke','canvasStrokes']]){
 const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){counts[key]++;return old.apply(this,args)};
 }
 });
 const response=await p.goto(new URL(path,t.url).href,{waitUntil:'load'});assert.ok(response?.ok());await p.locator('.osc-nav').waitFor();
 const cdp=await c.newCDPSession(p);await cdp.send('Performance.enable');
 if(options.slow)for(let i=0;i<options.slow;i++)await p.locator('#'+options.slowId).click();
 if(start)await p.locator('#'+start).click();
 else if(!/^Pause/i.test(await p.locator('#'+pause).innerText()))await p.locator('#'+pause).click();
 if(!options.fixedLabel)assert.match(await p.locator('#'+pause).innerText(),/pause/i);
 for(const state of ['active','paused']){
 if(state==='paused'){await p.locator('#'+pause).click();if(!options.fixedLabel)assert.match(await p.locator('#'+pause).innerText(),/play|resume|unfreeze|start/i);}
 await p.waitForTimeout(150);
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 const before=await metrics();
 const data=await p.evaluate(ms=>new Promise(resolve=>{
 const counts=window.__oscBench,initial={...counts},frames=[],longTasks=[];let mutations=0,added=0,removed=0;
 const roots=[...document.querySelectorAll('main svg')].filter(e=>!e.parentElement.closest('svg'));
 const observer=new MutationObserver(records=>{for(const r of records){mutations++;added+=r.addedNodes.length;removed+=r.removedNodes.length;}});
 for(const root of roots)observer.observe(root,{subtree:true,attributes:true,childList:true,characterData:true});
 const supported=PerformanceObserver.supportedEntryTypes.includes('longtask');
 const po=supported?new PerformanceObserver(list=>longTasks.push(...list.getEntries().map(e=>e.duration))):null;
 po?.observe({entryTypes:['longtask']});
 let previous=0;const begin=performance.now();
 function frame(now){if(previous)frames.push(now-previous);previous=now;if(performance.now()-begin<ms)window.__oscBenchFrame(frame);else{
 observer.disconnect();if(po){longTasks.push(...po.takeRecords().map(e=>e.duration));po.disconnect();}
 resolve({elapsedMs:performance.now()-begin,frames,longTasks,longTaskSupported:supported,svgMutations:mutations,svgAdded:added,svgRemoved:removed,rafCallbacks:counts.callbacks-initial.callbacks,canvasClears:counts.canvasClears-initial.canvasClears,canvasStrokes:counts.canvasStrokes-initial.canvasStrokes,svgNodes:roots.reduce((a,r)=>a+r.querySelectorAll('*').length,0)});
 }}
 window.__oscBenchFrame(frame);
 }),options.ms??windowMs);
 const after=await metrics();assert.ok(data.frames.length>0);
 if(options.verifyActivity){const activity=data.svgMutations+data.canvasClears+data.canvasStrokes;assert.ok(state==='active'?activity>0:activity===0,path+' '+state+' scene activity '+activity);}assert.deepEqual(errors,[]);
 animationSamples.push({target:t.name,viewport:v.name,path,repeat,state,...data,medianFrameMs:median(data.frames),p95FrameMs:quantile(data.frames,.95),taskMs:(after.TaskDuration-before.TaskDuration)*1000,scriptMs:(after.ScriptDuration-before.ScriptDuration)*1000,layoutMs:(after.LayoutDuration-before.LayoutDuration)*1000,heapBefore:before.JSHeapUsedSize,heapAfter:after.JSHeapUsedSize});
 }
 }finally{await c.close();}
 }
 for(const v of views)for(let r=0;r<animationRepeats;r++)for(const [i,entry] of animationCases.entries())for(const t of ((i+r)%2?[...targets].reverse():targets))await animationMeasure(t,v,entry,r);
 assert.equal(animationSamples.length,animationCases.length*2*2*animationRepeats*2);
 const animationSummaries=[];
 for(const v of views)for(const [path] of animationCases)for(const state of ['active','paused']){
 const row={viewport:v.name,path,state};
 for(const key of ['medianFrameMs','p95FrameMs','taskMs','scriptMs','layoutMs','heapAfter','rafCallbacks','canvasClears','canvasStrokes','svgMutations','svgAdded','svgRemoved']){
 const pair=targets.map(t=>median(animationSamples.filter(s=>s.target===t.name&&s.viewport===v.name&&s.path===path&&s.state===state).map(s=>s[key])));
 row[key]={baseline:pair[0],refactored:pair[1],delta:pair[1]-pair[0]};
 }animationSummaries.push(row);
 }
 const extendedCases=[
 ['bridge-rectifier.html','run','run'],['collisions.html','run','playPause'],['doppler.html',null,'playPause',{slow:2,slowId:'playSlower'}],['energy.html','run','run'],['gas-laws.html',null,'pauseGas'],['interference.html',null,'pause'],['momentum-2d.html','run','playPause',{slow:2,slowId:'playSlower'}],['motion-graphs.html','throw','pause',{slow:2,slowId:'slower'}],['pet-scanning.html','run','run',{ms:2500}],['photoelectric.html',null,'pause'],['polarization.html',null,'pause'],['radioactive-decay.html','run','pause',{fixedLabel:true}]];
 const initialAnimationCount=animationSamples.length;
 for(const v of views)for(let r=0;r<3;r++)for(const [i,entry] of extendedCases.entries())for(const t of ((i+r)%2?[...targets].reverse():targets)){
 const [path,start,pause,options={}]=entry;await animationMeasure(t,v,[path,start,pause,{...options,verifyActivity:true}],r);
 }
 const extendedAnimationSamples=animationSamples.splice(initialAnimationCount);
 assert.equal(extendedAnimationSamples.length,288);
 const mobileView=views.find(v=>/mobile/i.test(v.name));assert.ok(mobileView);
 for(let r=0;r<15;r++)for(const t of (r%2?[...targets].reverse():targets))await animationMeasure(t,mobileView,['pendulum.html',null,'pause',{verifyActivity:true}],r);
 const pendulumRepeatSamples=animationSamples.splice(initialAnimationCount);
 assert.equal(pendulumRepeatSamples.length,60);
 for(const rows of [extendedAnimationSamples,pendulumRepeatSamples])assert.equal(new Set(rows.map(s=>[s.target,s.viewport,s.path,s.repeat,s.state].join('|'))).size,rows.length);
 const animationCoverageExclusions=[{path:'hubble-law.html',reason:'unused animate helper; static event-driven diagram'},{path:'nuclear-decay.html',reason:'unused animate helper; immediate state change on trigger'},{path:'stellar-radius.html',reason:'static event-driven diagram; no sustained playback'}];
 const newLabSamples=[];
 for(const v of views)for(const path of addedPaths)for(let r=0;r<repeats;r++)newLabSamples.push(await measure(targets[1],v,path,r));
 if(addedPaths.includes('motors-generators.html')){
  for(const v of views)for(let r=0;r<animationRepeats;r++)
   await animationMeasure(targets[1],v,['motors-generators.html','play','play',{verifyActivity:true}],r);
 }
 const newAnimationSamples=animationSamples.splice(initialAnimationCount);
 const report={addedPaths,newLabSamples,newAnimationSamples,extendedAnimationSamples,pendulumRepeatSamples,animationCoverageExclusions,animationSamples,animationSummaries,animationRepeats,windowMs,outlierRepeats,outlierSamples,outlierSummaries,warmSamples,warmSessions,baselineCommit:process.env.OSC_BASELINE_SHA,refactoredCommit:process.env.OSC_REFACTORED_SHA,browser:browser.version(),node:process.version,platform:process.platform,arch:process.arch,repeats,samples,summaries};
 await writeFile('performance-comparison.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({sampleCount:samples.length,labCount:paths.length,baselineCommit:report.baselineCommit,refactoredCommit:report.refactoredCommit,browser:report.browser,aggregate:views.map(v=>({viewport:v.name,medianDeltaPct:Object.fromEntries(metrics.map(k=>[k,median(summaries.filter(s=>s.viewport===v.name).map(s=>s[k].deltaPct))]))}))},null,2));
}finally{await browser.close();}
