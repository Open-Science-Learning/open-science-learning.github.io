import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const targets=[{name:'baseline',url:'http://127.0.0.1:8001/'},{name:'refactored',url:'http://127.0.0.1:8002/'}];
const views=[{name:'desktop',width:1280,height:900},{name:'mobile',width:390,height:844}];
const engine=process.env.OSC_ENGINE||'chromium',type={chromium,firefox,webkit}[engine];assert.ok(type);
const browser=await type.launch({headless:true}),samples=[];
const seed=20261207,rounds=5,cycles=20;
const followup=[],shard=process.env.OSC_RETENTION_PATH||'';
const longCases={'wave-explorer.html':[null,'pause'],'rms-speed.html':[null,'pause'],'polarization.html':[null,'pause'],'ac-rlc.html':[null,'pause'],'stellar-radius.html':[null,null],'motors-generators.html':['play','play']};
async function context(v){const c=await browser.newContext({viewport:{width:v.width,height:v.height},hasTouch:v.name==='mobile'});await c.route('https://static.cloudflareinsights.com/**',r=>r.abort());return c}
async function catalogue(t){const c=await context(views[0]);try{const p=await c.newPage();await p.goto(t.url);return (await p.locator('a.tile').evaluateAll(a=>a.map(x=>x.getAttribute('href')))).sort()}finally{await c.close()}}
async function measure(t,v,path,repeat){
 const c=await context(v);try{
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const cdp=engine==='chromium'?await c.newCDPSession(p):null;
 if(cdp)await cdp.send('Performance.enable');
 const response=await p.goto(new URL(path,t.url).href,{waitUntil:'load'});assert.ok(response?.ok());await p.locator('.osc-nav').waitFor();
 const readiness=await p.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {readyMs:performance.now(),loadMs:performance.getEntriesByType('navigation')[0].loadEventEnd}});
 const controls=await p.locator('main input[type=range],main select').evaluateAll(es=>es.map(e=>({id:e.id,tag:e.tagName,value:e.value})).filter(e=>e.id));
 const reset=await p.locator('main button#reset').count();
 async function snapshot(label){
  const dom=await p.evaluate(()=>({nodes:document.querySelectorAll('*').length,svgNodes:document.querySelectorAll('main svg *').length,canvasCount:document.querySelectorAll('main canvas').length,canvasPixels:[...document.querySelectorAll('main canvas')].reduce((a,e)=>a+e.width*e.height,0),controls:[...document.querySelectorAll('main input,main select,main button')].length}));
  let heap=null,documents=null,listeners=null;
  if(cdp){await cdp.send('HeapProfiler.collectGarbage');const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));heap=m.JSHeapUsedSize;documents=m.Documents;listeners=m.JSEventListeners;assert.ok(Number.isFinite(heap)&&heap>0)}
  return {label,...dom,heap,documents,listeners};
 }
 const checkpoints=[await snapshot('initial')],timings=[];
 const explanation=p.locator('summary').filter({hasText:/^Explain the science$/});
 assert.equal(await explanation.count(),1);
 const explanationTiming=await explanation.evaluate(async summary=>{
  const panel=summary.parentElement;
  if(panel.open)throw new Error('Science explanation starts expanded');
  const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const timings=[];
  for(let i=0;i<10;i++){
   const start=performance.now();
   summary.click();
   if(!panel.open)throw new Error('Science explanation did not expand');
   await frames();
   const expandMs=performance.now()-start;
   const closeStart=performance.now();
   summary.click();
   if(panel.open)throw new Error('Science explanation did not collapse');
   await frames();
   timings.push({expandMs,collapseMs:performance.now()-closeStart});
  }
  return timings;
 });
 const explanationSettled=await snapshot('after-explanation-toggles');

 for(let round=0;round<rounds;round++){
  const start=Date.now();
  const operations=await p.evaluate(({controls,cycles,seed,round})=>{
   let state=(seed+round)>>>0,count=0;const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
   for(let i=0;i<cycles;i++)for(const item of controls){const e=document.getElementById(item.id);if(!e||e.disabled)continue;
    if(e.tagName==='SELECT'){const opts=[...e.options].filter(o=>!o.disabled);if(!opts.length)continue;e.value=opts[Math.floor(rand()*opts.length)].value}
    else{const lo=Number(e.min),hi=Number(e.max),step=Number(e.step)||1;if(!Number.isFinite(lo+hi)||hi<lo)continue;e.value=String(Math.min(hi,lo+Math.floor(rand()*(Math.floor((hi-lo)/step)+1))*step))}
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));count++;
   }
   for(const item of controls){const e=document.getElementById(item.id);if(e&&!e.disabled){e.value=item.value;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}}
   return count;
  },{controls,cycles,seed,round});
  if(reset)await p.locator('main button#reset').evaluate(e=>e.click());
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  timings.push({round,operations,elapsedMs:Date.now()-start});checkpoints.push(await snapshot('round-'+round));
 }
 const longRun=[];
 if(engine==='chromium'&&path in longCases){
  const [start,pause]=longCases[path];if(start)await p.locator('#'+start).click();
  if(pause&&!/^Pause/i.test(await p.locator('#'+pause).innerText()))await p.locator('#'+pause).click();
  for(let i=0;i<3;i++){await p.waitForTimeout(10000);longRun.push(await snapshot('long-'+(i+1)*10))}
  if(pause&&/^Pause/i.test(await p.locator('#'+pause).innerText()))await p.locator('#'+pause).click();
  longRun.push(await snapshot('settled'));
 }
 assert.deepEqual(errors,[],t.name+' '+path+' runtime errors');
 assert.ok(checkpoints.every(x=>x.nodes>0&&x.controls>0));
 return {target:t.name,viewport:v.name,path,repeat,readiness,explanationTiming,explanationSettled,controls:controls.map(x=>x.id),reset:!!reset,timings,checkpoints,longRun};
 }finally{await c.close()}
}
async function targeted(t,v,path,repeat){
 const c=await context(v);try{
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const response=await p.goto(new URL(path,t.url).href,{waitUntil:'load'});assert.ok(response?.ok());await p.locator('.osc-nav').waitFor();
 const cdp=engine==='chromium'?await c.newCDPSession(p):null;if(cdp)await cdp.send('Performance.enable');
 const actions=[],checkpoints=[];
 async function click(id){const el=p.locator('#'+id);assert.equal(await el.count(),1);assert.ok(await el.isEnabled(),path+' disabled '+id);if(v.name==='mobile')await el.tap();else await el.click();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));actions.push(id)}
 async function snap(label){const dom=await p.evaluate(()=>({nodes:document.querySelectorAll('*').length,svgNodes:document.querySelectorAll('main svg *').length,scene:[...document.querySelectorAll('main svg')].map(e=>e.innerHTML).join('|'),result:document.querySelector('#result')?.textContent??''}));let heap=null,documents=null,listeners=null;if(cdp){await cdp.send('HeapProfiler.collectGarbage');const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));heap=m.JSHeapUsedSize;documents=m.Documents;listeners=m.JSEventListeners;assert.ok(Number.isFinite(heap)&&heap>0)}const {scene,...rest}=dom;checkpoints.push({label,...rest,heap,documents,listeners});return scene}
 async function pause(){const el=p.locator('#pause');if(/^Pause/i.test(await el.innerText()))await click('pause')}
 if(path==='motion-graphs.html'){
  // Separate real touch gestures beyond the double-tap recognition window; use the public slower control to keep flight available.
  async function state(label,button,disabled){try{await p.waitForFunction(({label,button,disabled})=>document.getElementById('status').textContent.startsWith(label)&&document.getElementById('pause').textContent===button&&document.getElementById('pause').disabled===disabled,{label,button,disabled},{timeout:3000})}catch(e){throw new Error(JSON.stringify({engine,target:t.name,viewport:v.name,path,expected:label,actual:await p.locator('#status').innerText(),pause:await p.locator('#pause').innerText(),disabled:await p.locator('#pause').isDisabled(),result:await p.locator('#result').innerText()}),{cause:e})}}
  async function gesture(id){await click(id);await p.waitForTimeout(550)}
  const historicalBaseline='7a94e2e20ac79eda566d7e41d5927070946fff85';
  const initialRate=t.name==='baseline'&&process.env.OSC_BASELINE_SHA===historicalBaseline?1:0.25;
  assert.equal(await p.locator('#rate').innerText(),initialRate+'×');
  await gesture('slower');assert.equal(await p.locator('#rate').innerText(),(initialRate/2)+'×');
  for(let i=0;i<5;i++){await gesture('reset');await state('Ready','Pause',true);await gesture('throw');await state('Ball in free flight','Pause',false);await gesture('pause');await state('Flight paused','Resume',false);const a=await snap('paused-'+i);await p.waitForTimeout(150);assert.equal(await snap('paused-check-'+i),a);await gesture('pause');await state('Ball in free flight','Pause',false);assert.notEqual(await p.evaluate(()=>[...document.querySelectorAll('main svg')].map(e=>e.innerHTML).join('|')),a,'resumed scene must advance');await gesture('reset');await state('Ready','Pause',true);await snap('reset-'+i)}
  await gesture('faster');assert.equal(await p.locator('#rate').innerText(),initialRate+'×');
 }else if(path==='polarization.html'){
  await pause();for(let i=0;i<5;i++){await click('parallel');await click('crossed');await click('reset');const a=await snap('reset-'+i);await p.waitForTimeout(200);assert.equal(await snap('paused-check-'+i),a)}
 }else if(path==='pet-scanning.html'||path==='radioactive-decay.html'||path==='hubble-law.html'||path==='circuit-builder.html'||path==='photoelectric.html'){
  const sequences={'pet-scanning.html':['event','reset'],'radioactive-decay.html':['run','pause','reset'],'hubble-law.html':['measure','reset'],'circuit-builder.html':['reset'],'photoelectric.html':['single','reset']};
  for(let i=0;i<5;i++){for(const id of sequences[path])await click(id);await snap('reset-'+i)}
 }else if(path==='gas-laws.html'){
  const el=p.locator('#piston');await el.scrollIntoViewIfNeeded();const before=await p.locator('#volume').inputValue();await el.focus();await p.keyboard.press('Home');assert.notEqual(await p.locator('#volume').inputValue(),before);await p.keyboard.press('End');assert.equal(Number(await p.locator('#volume').inputValue()),10);actions.push('piston-keyboard');if(v.name==='mobile'){const handle=el.locator('rect').first();for(const key of ['Home','End']){await el.focus();await p.keyboard.press(key);await handle.scrollIntoViewIfNeeded();const hit=await handle.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return {x,y,hit:h?.outerHTML,stack:document.elementsFromPoint(x,y).slice(0,6).map(n=>({tag:n.tagName,id:n.id,markup:n.outerHTML.slice(0,240)})),valid:e.parentElement.contains(h)}});console.log(JSON.stringify({engine,target:t.name,key,hit}));assert.ok(hit.valid,JSON.stringify({engine,target:t.name,hit}));await el.evaluate(e=>{e.dataset.testPointer='';e.addEventListener('pointerdown',ev=>{e.dataset.testPointer=ev.pointerType},{once:true})});await p.touchscreen.tap(hit.x,hit.y);assert.equal(await el.getAttribute('data-test-pointer'),'touch');await el.evaluate(e=>delete e.dataset.testPointer);actions.push('piston-touch-tap')}}await snap('piston');
 }
 if(engine==='chromium'&&repeat>0&&['ac-rlc.html','standing-waves.html','wave-explorer.html','rms-speed.html','polarization.html','stellar-radius.html'].includes(path)){
  const control=p.locator('main input[type=range]').first();assert.ok(await control.count());const initial=await control.inputValue();
  if(path!=='stellar-radius.html'){const el=p.locator('#pause');if(!/^Pause/i.test(await el.innerText()))await click('pause')}
  await snap('retention-start');
  for(let i=0;i<4;i++){await control.evaluate((e,initial)=>{for(let j=0;j<20;j++){e.value=j%2?e.min:e.max;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}e.value=initial;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},initial);await p.waitForTimeout(30000);await snap('retention-'+(i+1)*30)}
  if(path!=='stellar-radius.html')await pause();await p.waitForTimeout(1000);await snap('settled');
 }
 assert.deepEqual(errors,[],path+' runtime errors');return {target:t.name,viewport:v.name,path,repeat,actions,checkpoints};
 }finally{await c.close()}
}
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
 if(!shard)for(const v of views)for(const [i,path] of paths.entries())for(const t of (i%2?[...targets].reverse():targets))samples.push(await measure(t,v,path,0));
 assert.equal(samples.length,shard?0:paths.length*views.length*targets.length);assert.equal(new Set(samples.map(s=>[s.target,s.viewport,s.path].join('|'))).size,shard?0:paths.length*views.length*targets.length);
 const summaries=[];if(!shard)for(const v of views)for(const path of paths){const pair=targets.map(t=>samples.find(s=>s.target===t.name&&s.viewport===v.name&&s.path===path));const row={viewport:v.name,path};for(const k of ['nodes','svgNodes','canvasPixels','heap','documents','listeners']){const delta=pair.map(s=>s.checkpoints[0][k]===null?null:s.checkpoints.at(-1)[k]-s.checkpoints[0][k]);row[k]={baseline:delta[0],refactored:delta[1],difference:delta.some(x=>x===null)?null:delta[1]-delta[0]}}summaries.push(row)}
 const interactionPaths=['motion-graphs.html','polarization.html','pet-scanning.html','radioactive-decay.html','hubble-law.html','circuit-builder.html','photoelectric.html','gas-laws.html'];
 const retentionPaths=['ac-rlc.html','standing-waves.html','wave-explorer.html','rms-speed.html','polarization.html','stellar-radius.html'];
 if(!shard)for(const v of views)for(const [i,path] of interactionPaths.entries())for(const t of (i%2?[...targets].reverse():targets))followup.push(await targeted(t,v,path,0));
 if(shard)for(let r=1;r<=2;r++)for(const v of views)for(const [i,path] of retentionPaths.entries())if(path===shard)for(const t of ((i+r)%2?[...targets].reverse():targets))followup.push(await targeted(t,v,path,r));
 assert.equal(followup.length,shard?8:32);
 assert.equal(new Set(followup.map(s=>[s.target,s.viewport,s.path,s.repeat].join('|'))).size,followup.length);
 const newLabSamples=[];
 if(!shard)for(const v of views)for(const path of addedPaths)newLabSamples.push(await measure(targets[1],v,path,0));
 await writeFile('stability-'+engine+(shard?'-'+shard.replace('.html',''):'')+'.json',JSON.stringify({engine,shard,browser:browser.version(),baselineCommit:process.env.OSC_BASELINE_SHA,refactoredCommit:process.env.OSC_REFACTORED_SHA,seed,rounds,cycles,samples,summaries,followup,addedPaths,newLabSamples},null,2));
 console.log(engine+' '+samples.length+' paired-revision sessions; '+summaries.length+' comparisons');
}finally{await browser.close()}
