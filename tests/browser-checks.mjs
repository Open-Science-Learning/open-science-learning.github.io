import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { attachFailureDiagnostics, createDiagnostics, isolateThirdParty, launchBrowser, resolveBaseUrl, resolveBrowserName } from './test-harness.mjs';
const base=resolveBaseUrl();
const browserName=resolveBrowserName();
const browser=await launchBrowser({browserName});
const errors=[];let count=0;const netDiag=createDiagnostics();
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 await isolateThirdParty(page,base,netDiag);
 await page.goto(base+'index.html');
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://open-science-learning.github.io/');
 assert.equal(await page.locator('script[src="site-analytics.js"]').count(),1);
 await page.waitForFunction(()=>document.querySelectorAll('script[data-website-id]').length===1);
 const homeAnalytics=await page.locator('script[data-website-id]').evaluate(e=>({id:e.dataset.websiteId,src:e.src,defer:e.defer}));
 assert.equal(homeAnalytics.id,'224b160e-d7a0-4689-8c38-46b9debd3e21');
 assert.equal(homeAnalytics.src,'https://cloud.umami.is/script.js');
 assert.equal(homeAnalytics.defer,true);
 assert.equal(await page.locator('script[data-website-id]').count(),1);
 assert.equal(await page.locator('script[data-cf-beacon]').count(),0);
 const generalFeedback=page.locator('#feedback a[href="https://forms.gle/FaLG2vVukPiekj9k7"]');
 assert.equal(await generalFeedback.count(),1);assert.equal(await generalFeedback.getAttribute('target'),'_blank');
 assert.equal(await generalFeedback.getAttribute('rel'),'noopener noreferrer');
 const footerFeedback=page.locator('footer a[href="https://forms.gle/FaLG2vVukPiekj9k7"]');
 assert.equal(await footerFeedback.count(),1);assert.equal(await footerFeedback.getAttribute('target'),'_blank');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await generalFeedback.isVisible(),'Homepage feedback link must be visible on mobile');
 assert.ok(await footerFeedback.isVisible(),'Footer feedback link must be visible on mobile');
 await page.setViewportSize({width:1280,height:900});
 const paths=[...new Set(await page.locator('a.tile').evaluateAll(a=>a.map(x=>x.getAttribute('href'))))];
 assert.equal(paths.length,49);
 const catalogueOrder=await page.locator('.domain').evaluateAll(ds=>ds.map(d=>({name:d.querySelector('.domain-name').textContent.trim(),titles:[...d.querySelectorAll('.tile h3')].map(t=>t.textContent.trim())})));
 const alphabetical=xs=>[...xs].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
 assert.equal(catalogueOrder.length,9);assert.deepEqual(catalogueOrder.map(d=>d.name),alphabetical(catalogueOrder.map(d=>d.name)));
 for(const d of catalogueOrder)assert.deepEqual(d.titles,alphabetical(d.titles),'Alphabetical tools in '+d.name);

 // Stage 5A: preserve catalogue browsing context across combined filters.
 const openGroups=()=>page.locator('.domain').evaluateAll(ds=>ds.map(d=>d.open));
 const visibleTiles=()=>page.locator('.tile:not([hidden])').evaluateAll(els=>new Set(els.map(x=>x.getAttribute('href'))).size);
 await mkdir('stage5a-screenshots',{recursive:true});
 const initialOpen=await openGroups();
 assert.deepEqual(initialOpen,Array(9).fill(false),'Every domain starts collapsed');
 const search=page.locator('#searchTools'),level=page.locator('#level'),status=page.locator('#searchStatus');
 for(const width of [1280,1100,1024,768,390]){
   await page.setViewportSize({width,height:900});
   const panel=await page.locator('.catalogue-controls').boundingBox(),results=await page.locator('#domains').boundingBox();
   assert.ok(width>=1100?results.x>=panel.x+panel.width:results.y>=panel.y+panel.height,'Responsive catalogue placement');
   assert.equal(await status.textContent(),'49 matching tools');
   await page.screenshot({path:'stage5a-screenshots/default-'+width+'.png',fullPage:true,animations:'disabled'});
   await level.selectOption('intro');
   await page.screenshot({path:'stage5a-screenshots/level-'+width+'.png',fullPage:true,animations:'disabled'});
   const introCount=await visibleTiles();
   assert.ok(introCount>0&&introCount<49);
   assert.equal(await status.textContent(),introCount+' matching tools');
   await search.fill('wave');
   assert.equal(await visibleTiles(),1);
   assert.equal(await status.textContent(),'1 matching tool');
   await search.fill('no-such-laboratory');
   assert.equal(await visibleTiles(),0);
   assert.equal(await status.textContent(),'0 matching tools');
   await page.screenshot({path:'stage5a-screenshots/empty-'+width+'.png',fullPage:true,animations:'disabled'});
   await search.fill('');
   assert.equal(await visibleTiles(),introCount);
   await level.selectOption('');
   assert.deepEqual(await openGroups(),initialOpen);
   assert.equal(await visibleTiles(),49);
   assert.equal(await status.textContent(),'49 matching tools');
   await search.fill('wave');
   await level.selectOption('intro');
   await level.selectOption('');
   await search.fill('');
   assert.deepEqual(await openGroups(),initialOpen);
   await page.locator('#expandAll').click();
   await page.screenshot({path:'stage5a-screenshots/expanded-'+width+'.png',fullPage:true,animations:'disabled'});
   const clipped=await page.locator('.domain .tile-copy').evaluateAll(es=>es.filter(e=>e.scrollHeight>e.clientHeight+2||e.lastElementChild.getBoundingClientRect().bottom>e.closest('.tile').getBoundingClientRect().bottom).map(e=>({title:e.querySelector('h3').textContent,height:e.clientHeight,scroll:e.scrollHeight}))); assert.deepEqual(clipped,[],'Catalogue tile text fits at '+width+'px');
   await page.locator('#collapseAll').click();
   await page.locator('.domain summary').nth(1).focus();
   await page.keyboard.press('Enter');
   assert.deepEqual(await openGroups(),initialOpen.map((_,i)=>i===1),'Enter opens only the focused summary');
   await page.keyboard.press('Enter');
   assert.deepEqual(await openGroups(),initialOpen,'Enter closes the focused summary again');
 }
 for(const [query,path,suggestedLevel] of [
   ['polarisation','polarization.html','senior'],
   ['polarization','polarization.html','senior'],
   ['potential divider','potential-divider.html','senior'],
   ['voltage divider','potential-divider.html','senior'],
   ['travelling wave','wave-explorer.html','intro'],
   ['traveling wave','wave-explorer.html','intro']
 ]){
   await search.fill(query);
   const tile=page.locator(`a.tile[href="${path}"]:not([data-cross-listed])`);
   assert.ok(await tile.isVisible(),query);
   const actualLevel=await tile.getAttribute('data-level');
   assert.equal(actualLevel,suggestedLevel,query);
   await level.selectOption(actualLevel);
   assert.ok(await tile.isVisible(),query+' with matching level');
   await level.selectOption(actualLevel==='intro'?'senior':'intro');
   assert.ok(!(await tile.isVisible()),query+' with different level');
   await level.selectOption('');
 }
 await search.fill('');
 assert.deepEqual(await openGroups(),initialOpen);
 await page.setViewportSize({width:1280,height:900});
 // Stage 5B: capture inquiry prompts and expanded explanations at each viewport.
 await mkdir('stage5b-screenshots',{recursive:true});
 for(const path of ['collisions.html','energy.html','forces.html','moments.html','motion-graphs.html','projectile-motion.html','momentum-2d.html']){
   await page.goto(base+path);
   if(path==='projectile-motion.html'){
     const results=[];
     for(const angle of [30,60]){
       await page.locator('#angle').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},angle);
       const match=(await page.locator('#range').textContent()).match(/Range: ([\d.]+) m · Peak: ([\d.]+) m · Flight time: ([\d.]+) s/);
       assert.ok(match,'Projectile comparison readouts');
       results.push(match.slice(1).map(Number));
     }
     assert.equal(results[0][0],results[1][0]);
     assert.ok(results[1][1]>results[0][1]&&results[1][2]>results[0][2]);
   }
   const explanation=page.locator('details').filter({hasText:'Explain the science'}).first();
   assert.equal(await explanation.getAttribute('open'),null);
   await explanation.locator('summary').click();
   for(const width of [1280,768,390]){
     await page.setViewportSize({width,height:900});
     assert.ok(await page.locator('.challenge').first().isVisible());
     assert.ok(await explanation.isVisible());
     await page.screenshot({path:'stage5b-screenshots/'+path.replace('.html','')+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await page.setViewportSize({width:1280,height:900});

 // Stage 5C: inspect Waves inquiry prompts and explanations.
 await mkdir('stage5c-screenshots',{recursive:true});
 for(const path of ['driven-resonance.html','damping.html','doppler.html','pendulum.html','standing-waves.html','acoustic-impedance.html','wave-explorer.html','interference.html']){
   await page.goto(base+path);
   const explanation=page.locator('details').filter({hasText:'Explain the science'}).first();
   assert.equal(await explanation.getAttribute('open'),null);
   await explanation.locator('summary').click();
   for(const width of [1280,768,390]){
     await page.setViewportSize({width,height:900});
     assert.ok(await page.locator('.challenge').first().isVisible(),path+' challenge visible');
     assert.ok(await explanation.isVisible(),path+' explanation visible');
     await page.screenshot({path:'stage5c-screenshots/'+path.replace('.html','')+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await page.setViewportSize({width:1280,height:900});
 // Supplementary playback defaults and existing controls.
 for(const [path,expected] of Object.entries({'collisions.html':.5,'energy.html':.5,'motion-graphs.html':.25,'momentum-2d.html':.5,'driven-resonance.html':.25,'damping.html':.5,'standing-waves.html':.25,'wave-explorer.html':.25,'interference.html':.5,'doppler.html':1,'pendulum.html':1})){
   await page.goto(base+path);
   const motion=path==='motion-graphs.html',label=page.locator(motion?'#rate':'#playRate');
   assert.ok((await label.textContent()).includes(expected+'×'),path+' default');
   await page.locator(motion?'#faster':'#playFaster').click();
   assert.ok(!(await label.textContent()).includes(expected+'×'),path+' faster');
   await page.locator(motion?'#slower':'#playSlower').click();
   assert.ok((await label.textContent()).includes(expected+'×'),path+' slower');
 }
 // Deterministic flight timing and graph/animation agreement at the slower default.
 await page.goto(base+'motion-graphs.html');
 const flight=await page.evaluate(()=>{
   launch(12);const start=last;frame(start+40);
   const p=history.at(-1),expectedH=2+12*t-.5*9.81*t*t;
   const result={t,h,v,a,p,expectedH,readout:$('result').textContent};
   $('pause').click();const paused=t;frame(last+40);result.pausedUnchanged=t===paused;
   $('pause').click();frame(last+40);result.resumed=t>paused;
   reset();result.reset=t===0&&history.length===0&&state==='ready';return result;
 });
 assert.ok(Math.abs(flight.t-.01)<1e-8,'Quarter speed simulated time');
 assert.ok(Math.abs(flight.h-flight.expectedH)<1e-8,'Ballistic height at simulated time');
 assert.ok(Math.abs(flight.v-(12-9.81*flight.t))<1e-8);
 assert.deepEqual(flight.p,[flight.t,flight.h,flight.v,flight.a]);
 assert.ok(flight.pausedUnchanged&&flight.resumed&&flight.reset);
 // Supplementary deterministic timing: isolate wall clock and RAF, exercise actual page callbacks.
 const timingContext=await browser.newContext({reducedMotion:'no-preference'});
 await timingContext.addInitScript(()=>{
   let clock=1000,id=0;const queue=new Map();
   Object.defineProperty(performance,'now',{value:()=>clock});
   window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};
   window.cancelAnimationFrame=i=>queue.delete(i);
   window.advanceFrame=ms=>{clock+=ms;const jobs=[...queue.values()];queue.clear();for(const fn of jobs)fn(clock)};
 });
 const tp=await timingContext.newPage();
 await isolateThirdParty(tp,base,netDiag);
 for(const name of ['collisions','energy','momentum-2d','driven-resonance','damping','standing-waves','wave-explorer','interference']){
   await tp.goto(base+name+'.html');
   const outcome=await tp.evaluate(name=>{
     const check=(ok,label)=>{if(!ok)throw Error(name+': '+label)};
     const near=(a,b,label,tol=1e-8)=>check(Math.abs(a-b)<tol,label+' '+a+' vs '+b);
     const click=id=>document.getElementById(id).click();
     const phaseLab=['driven-resonance','standing-waves','wave-explorer','interference'].includes(name);
     const pauseId=['collisions','momentum-2d'].includes(name)?'playPause':name==='energy'?'run':'pause';
     const state=()=>phaseLab?phase:name==='energy'?elapsed:t;
     const frequency=name==='driven-resonance'?n('f'):name==='standing-waves'?num('frequency'):name==='wave-explorer'?n('freq'):1;
     const factor=phaseLab?frequency*(name==='driven-resonance'||name==='standing-waves'?2*Math.PI:1):1;
     const expectedRate=['driven-resonance','standing-waves','wave-explorer'].includes(name)?.25:.5;
     if(!phaseLab)click('run');
     const before=state();advanceFrame(40);near(state()-before,.04*expectedRate*factor,'default time increment');
     if(name==='collisions'){const z=calc();near(z.a*z.u+z.b*z.v,z.a*z.x+z.b*z.y,'momentum');check(t<2,'pre-impact time');}
     if(name==='energy'){const m=n('mass'),H=n('height'),s=n('fraction')/100;const z=OSCModels.mechanicalEnergy(m,H,s,9.81);near(z.U+z.K,m*9.81*H,'energy');near(s,(elapsed/Math.sqrt(2*H/9.81))**2,'fall fraction',.001);}
     if(name==='momentum-2d'){const q=params(),p=positions(q,t);near(p[0][0],X+(t-1)*q.u*scale,'position');near(q.m*q.vx+q.M*q.wx,q.m*q.u,'x momentum');near(q.m*q.vy+q.M*q.wy,0,'y momentum');}
     if(name==='damping'){const d=displacement(t),dots=[...document.querySelectorAll('#labScene circle')];check(dots.some(e=>Math.abs(+e.getAttribute('cx')-(75+59*t))<.01&&Math.abs(+e.getAttribute('cy')-(195+85*(1-d)))<.01),'graph marker at physical time');}
     if(name==='standing-waves'){near(+document.getElementById('driveTip').getAttribute('cy'),Y(samples[0].re*Math.cos(phase)-samples[0].im*Math.sin(phase)),'driver phase');}
     if(name==='wave-explorer'){check(document.getElementById('lambda').textContent.includes((n('velocity')/n('freq')).toFixed(2)),'physical wavelength');}
     const prior=state();click(pauseId);advanceFrame(40);near(state(),prior,'pause');
     click(pauseId);advanceFrame(40);near(state()-prior,.04*expectedRate*factor,'resume');
     click('playFaster');const faster=state();advanceFrame(40);near(state()-faster,.04*expectedRate*2*factor,'faster time increment');
     if(['collisions','energy','momentum-2d'].includes(name)){click('reset');near(state(),0,'reset');}
     if(name==='damping'){click('run');near(state(),0,'restart');}
     return name;
   },name);
   assert.equal(outcome,name);
 }
 await timingContext.close();
 for(const path of paths){
   const initialValues={};
   for(const viewport of [{width:1280,height:900},{width:768,height:1024},{width:390,height:844}]){
     const context=await browser.newContext({viewport,hasTouch:viewport.width<=768,reducedMotion:'reduce'});
     const p=await context.newPage();
     await isolateThirdParty(p,base,netDiag);
     attachFailureDiagnostics(p,base,path+' '+viewport.width,netDiag);
     p.on('pageerror',e=>errors.push(path+' '+viewport.width+' runtime: '+e.message));
     try{
       await p.goto(base+path,{waitUntil:'domcontentloaded'});
       assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),'https://open-science-learning.github.io/'+path);
       assert.equal(await p.locator('script[src="site-analytics.js"]').count(),1);
       await p.waitForFunction(()=>document.querySelectorAll('script[data-website-id]').length===1);
       const analytics=await p.locator('script[data-website-id]').evaluate(e=>({id:e.dataset.websiteId,src:e.src,defer:e.defer}));
       assert.equal(analytics.id,'224b160e-d7a0-4689-8c38-46b9debd3e21');
       assert.equal(analytics.src,'https://cloud.umami.is/script.js');
       assert.equal(analytics.defer,true);
       assert.equal(await p.locator('script[data-website-id]').count(),1);
       assert.equal(await p.locator('script[data-cf-beacon]').count(),0);
       await p.locator('.osc-nav').waitFor({timeout:5000});
       const labTitle=(await p.locator('main .tool h1').first().textContent()).trim();
       const labFeedback=p.locator('.osc-lab-feedback');
       assert.equal(await labFeedback.count(),1);assert.equal(await labFeedback.getAttribute('target'),'_blank');
       assert.ok(await labFeedback.isVisible(),path+' feedback link must be visible');
       assert.equal(await labFeedback.getAttribute('rel'),'noopener noreferrer');
       const feedbackURL=new URL(await labFeedback.getAttribute('href'));
       assert.equal(feedbackURL.hostname,'docs.google.com');
       assert.equal(feedbackURL.searchParams.get('entry.2048646645'),labTitle,path+' prefills '+labTitle);
       const footerFeedback=p.locator('footer a[href="https://forms.gle/FaLG2vVukPiekj9k7"]');
       assert.equal(await footerFeedback.count(),1);assert.equal(await footerFeedback.getAttribute('target'),'_blank');
       assert.equal(await p.locator('.osc-reset').count(),1);
       const n=await p.locator('main input[type=range]').count();
       const controls=await p.locator('.osc-exact-row input').count();
       assert.equal(controls,n-(path==='acoustic-impedance.html'?2:0));
       const keys=await p.locator('main input[type=range]').evaluateAll(a=>a.map(x=>x.id));
       if(viewport.width===1280)Object.assign(initialValues,await p.locator('main input[type=range]').evaluateAll(a=>Object.fromEntries(a.map(x=>[x.id,x.value]))));
       for(const id of keys){
         const bounds=await p.evaluate(id=>{const e=document.getElementById(id);return e?{min:e.min,max:e.max,value:e.value,disabled:e.disabled}:null},id);
         if(!bounds||bounds.disabled)continue;
         for(const value of [bounds.min,bounds.max,bounds.value]){
           const synced=await p.evaluate(({id,value})=>{const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));return {range:e.value,exact:e.nextElementSibling?.querySelector('input[type=number]')?.value??null}}, {id,value});
           if(synced.exact!==null)assert.equal(Number(synced.exact),Number(synced.range),path+' '+id+' exact input follows range boundary');
         }
       }
       const edits=p.locator('.osc-exact-row input');
       for(let i=0;i<await edits.count();i++){
         const e=edits.nth(i);
         if(!await e.isVisible())continue;
         const bounds={min:await e.getAttribute('min')||'0',max:await e.getAttribute('max')||'100'};
         for(const value of [bounds.min,bounds.max]){
           await e.fill(value);await e.press('Tab');
           const synced=await e.evaluate(el=>({exact:el.value,range:el.parentElement.previousElementSibling?.value}));
           assert.equal(synced.exact,synced.range,path+' exact input updates its slider');
         }
       }
       await p.waitForTimeout(100);
       const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+8?{viewport:innerWidth,root:document.documentElement.scrollWidth,nodes:[...document.querySelectorAll('body *')].map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,className:typeof e.className==='string'?e.className:'',text:e.innerText?.trim().slice(0,35)||'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scrollWidth:e.scrollWidth}}).filter(e=>e.right>innerWidth+1||e.left< -1).sort((a,b)=>b.right-a.right).slice(0,8)}:null);
       if(overflow)errors.push(path+' '+viewport.width+' horizontal overflow '+JSON.stringify(overflow));
       const slower=p.locator('button').filter({hasText:/Slower/i}).first();
       if(await slower.count()&&await slower.isEnabled())await slower.click();
       const faster=p.locator('button').filter({hasText:/Faster/i}).first();
       if(await faster.count()&&await faster.isEnabled())await faster.click();
       const reset=p.locator('.osc-reset');
       await reset.scrollIntoViewIfNeeded();
       await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),reset.click()]);
       await p.locator('.osc-nav').waitFor({timeout:5000});
       const resetValues=await p.locator('main input[type=range]').evaluateAll(a=>Object.fromEntries(a.map(x=>[x.id,x.value])));
       assert.deepEqual(resetValues,initialValues,path+' reset restores default slider values');
       count++;console.log('PASS',path,viewport.width);
     }catch(e){errors.push(path+' '+viewport.width+' '+e.message)}
     await context.close();
   }
 }
 await mkdir('stage5d-screenshots',{recursive:true});
 const opticsContext=await browser.newContext({reducedMotion:'reduce'});
 await opticsContext.addInitScript(()=>{let now=0;let queue=[];Object.defineProperty(performance,'now',{value:()=>now});window.requestAnimationFrame=cb=>{queue.push(cb);return queue.length};window.advanceOpticsFrame=ms=>{now+=ms;const callbacks=queue;queue=[];callbacks.forEach(cb=>cb(now))}});
 const optics=await opticsContext.newPage();
 await isolateThirdParty(optics,base,netDiag);
 for(const [name,phrase] of [['diffraction-grating','Keep wavelength fixed'],['double-slit','vary slit width alone'],['lenses','20 cm, 10 cm and 5 cm'],['polarization','0°, 45° and 90°'],['refraction','Estimate the critical angle']]){
   for(const width of [1280,768,390]){
     await optics.setViewportSize({width,height:900});
     await optics.goto(base+name+'.html',{waitUntil:'domcontentloaded'});
     assert.ok((await optics.locator('.challenge').innerText()).includes(phrase));
     await optics.locator('.osc-nav').waitFor();
     if(name==='polarization'){
       assert.equal(await optics.locator('#rate').innerText(),'0.5×');
       assert.equal(await optics.locator('#pause').innerText(),'Resume');
       const result=await optics.evaluate(()=>{const click=id=>document.getElementById(id).click();click('three');const intensity=document.getElementById('result').textContent;const initial=phase;advanceOpticsFrame(40);const pausedPhase=phase;click('pause');advanceOpticsFrame(40);const running=phase;click('fast');advanceOpticsFrame(40);const faster=phase;click('pause');return {initial,pausedPhase,running,faster,intensity,after:document.getElementById('result').textContent}});
       assert.equal(result.initial,result.pausedPhase);assert.ok(Math.abs(result.running-result.initial-.04)<1e-9);assert.ok(Math.abs(result.faster-result.running-.08)<1e-9);assert.equal(result.intensity,result.after);
       await optics.locator('#slow').click();
     }
     await optics.screenshot({path:'stage5d-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await opticsContext.close();
 await mkdir('stage5e-screenshots',{recursive:true});
 const circuitsContext=await browser.newContext({reducedMotion:'reduce'});
 const circuits=await circuitsContext.newPage();
 await isolateThirdParty(circuits,base,netDiag);
 for(const [name,phrase] of [['circuit-builder','same battery EMF'],['ohms-law','double the current'],['resistivity','Restore the original length'],['internal-resistance','graph slope'],['potential-divider','LDR in the upper position'],['potentiometer','supply voltage of 6 V']]){
   for(const width of [1280,768,390]){
     await circuits.setViewportSize({width,height:900});
     await circuits.goto(base+name+'.html',{waitUntil:'domcontentloaded'});
     await circuits.locator('.osc-nav').waitFor();
     assert.ok((await circuits.locator('.challenge').innerText()).includes(phrase),name+' inquiry');
     assert.equal(await circuits.locator('button').filter({hasText:/Slower|Faster/}).count(),0,name+' static');
     if(name==='circuit-builder'){
       await circuits.locator('#example').click();
       const battery = circuits.locator('#battery-emf-1');
       const editor = circuits.locator('#battery-emf-1 + .osc-exact-row input');
       await editor.waitFor({state:'visible'});
       assert.equal(await editor.inputValue(),'6');
       assert.match(await circuits.locator('#result').innerText(),/0\.599 A/);
       await editor.fill('9.5');
       await editor.press('Enter');
       assert.equal(await battery.inputValue(),'9.5');
       assert.match(await circuits.locator('#board').textContent(),/B1: 9\.5 V/);
       assert.match(await circuits.locator('#result').innerText(),/0\.948 A/);
       await editor.fill('6');
       await editor.press('Enter');
       assert.equal(await battery.inputValue(),'6');
       assert.match(await circuits.locator('#result').innerText(),/0\.599 A/);
     }
     await circuits.screenshot({path:'stage5e-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await circuitsContext.close();
 await mkdir('stage5f-screenshots',{recursive:true});
 const fieldsContext=await browser.newContext({reducedMotion:'reduce'});
 await fieldsContext.addInitScript(()=>{let now=0,queue=[];Object.defineProperty(performance,'now',{value:()=>now});window.requestAnimationFrame=cb=>{queue.push(cb);return queue.length};window.advanceFieldFrame=ms=>{now+=ms;const callbacks=queue;queue=[];callbacks.forEach(cb=>cb(now))}});
 const fields=await fieldsContext.newPage();
 await isolateThirdParty(fields,base,netDiag);
 for(const [name,phrase] of [['ac-rlc','maximum RMS current'],['bridge-rectifier','90° and 270°'],['capacitor-rc','Double resistance'],['electric-field','equal positive charges'],['induction','same magnet position'],['magnetic-force','Tare with zero current']]){
   for(const width of [1280,768,390]){
     await fields.setViewportSize({width,height:900});
     await fields.goto(base+name+'.html',{waitUntil:'domcontentloaded'});
     await fields.locator('.osc-nav').waitFor();
     assert.ok((await fields.locator('.challenge').innerText()).includes(phrase),name+' inquiry');
     const verified=await fields.evaluate(name=>{
       const click=id=>document.getElementById(id).click(),near=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error(name+' timing '+a+' != '+b)};
       if(name==='ac-rlc'){near(playbackRate,.5);const before=document.getElementById('result').textContent;advanceFieldFrame(40);near(phase,.1);click('pause');advanceFieldFrame(40);near(phase,.1);click('pause');click('playFaster');advanceFieldFrame(40);near(phase,.3);if(before!==document.getElementById('result').textContent)throw Error('AC readout changed');click('pause');click('playSlower');}
       if(name==='capacitor-rc'){
         near(playbackRate,.25);
         click('charge');
         advanceFieldFrame(40);
         near(t,.01);
         near(vc,n('v')*(1-Math.exp(-t/tau())));
         click('pause');
         near(history.at(-1)[0],t);
         near(history.at(-1)[1],vc);
         advanceFieldFrame(40);
         near(t,.01);
         click('pause');
         click('playFaster');
         advanceFieldFrame(40);
         near(t,.03);
         near(vc,n('v')*(1-Math.exp(-t/tau())));
         const chargedVoltage=vc;
         click('discharge');
         near(vc,chargedVoltage);
         advanceFieldFrame(40);
         click('pause');
         near(t,.05);
         near(vc,chargedVoltage*Math.exp(-.02/tau()));
         near(i,-vc/n('r'));
         near(history.at(-1)[2],i);
         if(document.querySelectorAll('#labScene path[stroke="#147d78"]').length!==2)throw Error('Missing RC history trace');
         click('reset');
         near(t,0);
         near(vc,0);
         near(history.length,0);
         click('playSlower');
       }
       if(name==='induction'){
         near(rate,.5);
         click('restart');
         advanceFieldFrame(40);
         near(x,-1+n('speed')*.02);
         near(velocity,n('speed'));
         const old=x;
         click('freeze');
         advanceFieldFrame(40);
         near(x,old);
         click('freeze');
         click('faster');
         advanceFieldFrame(40);
         near(x,old+n('speed')*.04);
         near(velocity,n('speed'));
         for(let frame=0;frame<75;frame++)advanceFieldFrame(40);
         near(x,.53);
         near(emf,n('turns')*n('strength')/1000*x*velocity/.25*Math.exp(-(x*x)/.5));
         if(!points.some(([,value])=>value<0)||!points.some(([,value])=>value>0))throw Error('Missing signed EMF history');
         const trace=document.getElementById('trace');
         if(!trace.getAttribute('d')?.includes('L'))throw Error('Missing EMF trace');
         click('reset');
         near(x,-1);
         if(trace.getAttribute('d')!=='')throw Error('Reset left an EMF trace');
         click('slower');
       }
       if(name==='bridge-rectifier'){near(periods[speedIndex],8);if(run)throw Error('bridge starts running');const initial=phase;advanceFieldFrame(40);near(phase,initial);click('run');advanceFieldFrame(40);near(phase,initial+1.8);click('run');}
       return true;
     },name);assert.equal(verified,true);
     await fields.screenshot({path:'stage5f-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await fieldsContext.close();
 await mkdir('stage5g-screenshots',{recursive:true});
 const thermalContext=await browser.newContext({reducedMotion:'reduce'});
 await thermalContext.addInitScript(()=>{let now=0,queue=[];Object.defineProperty(performance,'now',{value:()=>now});window.requestAnimationFrame=cb=>{queue.push(cb);return queue.length};window.advanceThermalFrame=ms=>{now+=ms;const callbacks=queue;queue=[];callbacks.forEach(cb=>cb(now))}});
 const thermal=await thermalContext.newPage();
 await isolateThirdParty(thermal,base,netDiag);
 for(const [name,phrase] of [['first-law','transfer 50 J'],['gas-laws','Set 250 K and 5 L'],['rms-speed','Start at 300 K and 20 g/mol']]){
   for(const width of [1280,768,390]){
     await thermal.setViewportSize({width,height:900});
     await thermal.goto(base+name+'.html',{waitUntil:'domcontentloaded'});
     await thermal.locator('.osc-nav').waitFor();
     assert.ok((await thermal.locator('.challenge').innerText()).includes(phrase));
     await thermal.evaluate(name=>{
       const click=id=>document.getElementById(id).click(),set=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},near=(a,b)=>{if(Math.abs(a-b)>1e-7)throw Error(name+' '+a+' != '+b)};
       if(name==='first-law'){set('vol',2.5);near(Q,0);near(W,-C*(T-300));if(!(W<0&&T>300))throw Error('compression signs');click('reset');click('apply');near(Q,50);near(W,0);near(C*(T-300),50);}
       else {
         near(playbackRate,.5);const p=particles[0];p.x=100;p.y=100;
         const vx=name==='gas-laws'?p.vx:Math.cos(p.a)*p.q*80;
         const pauseId=name==='gas-laws'?'pauseGas':'pause';
         const before=document.getElementById('result').textContent;
         advanceThermalFrame(40);near(p.x,100);click(pauseId);advanceThermalFrame(40);near(p.x,100+vx*.02);click('playFaster');advanceThermalFrame(40);near(p.x,100+vx*.06);click(pauseId);advanceThermalFrame(40);near(p.x,100+vx*.06);click('playSlower');
         if(before!==document.getElementById('result').textContent)throw Error('physical readout changed');
         if(name==='gas-laws'){set('temp',250);set('volume',5);const pressure=()=>parseFloat(document.getElementById('pressureLabel').textContent);const p0=pressure();set('volume',2.5);if(Math.abs(pressure()/p0-2)>.01)throw Error('Boyle ratio');set('volume',5);set('temp',500);if(Math.abs(pressure()/p0-2)>.01)throw Error('temperature ratio');}
         else {set('m',20);set('t',300);const u=()=>rms(n('t'),n('m'));const u0=u();set('t',600);near(u()/u0,Math.SQRT2);set('t',300);set('m',40);near(u()/u0,Math.SQRT1_2);}
       }
     },name);
     await thermal.screenshot({path:'stage5g-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await thermalContext.close();
 await mkdir('stage5h-screenshots',{recursive:true});
 const modernContext=await browser.newContext({reducedMotion:'reduce'});
 await modernContext.addInitScript(()=>{let now=0,queue=[];Object.defineProperty(performance,'now',{value:()=>now});window.requestAnimationFrame=cb=>{queue.push(cb);return queue.length};window.advanceModernFrame=ms=>{now+=ms;const callbacks=queue;queue=[];callbacks.forEach(cb=>cb(now))}});
 const modern=await modernContext.newPage();
 await isolateThirdParty(modern,base,netDiag);
 for(const [name,phrase] of [['nuclear-decay','total charge conservation'],['pet-scanning','one line locate'],['radioactive-decay','5 s and 10 s'],['xray','same fraction'],['line-spectra','upper levels 3, 4 and 5'],['photoelectric','double intensity']]){
   for(const width of [1280,768,390]){
     await modern.setViewportSize({width,height:900});
     await modern.goto(base+name+'.html',{waitUntil:'domcontentloaded'});
     await modern.locator('.osc-nav').waitFor();
     assert.ok((await modern.locator('.challenge').innerText()).includes(phrase));
     await modern.evaluate(name=>{
       const click=id=>document.getElementById(id).click(),set=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},near=(a,b)=>{if(Math.abs(a-b)>1e-8)throw Error(name+' '+a+' != '+b)};
       if(name==='nuclear-decay'){for(const mode of ['alpha','minus','plus','gamma']){set('mode',mode);click('run');if(!done||!document.getElementById('result').textContent.includes(data[mode][1]))throw Error('daughter missing');}set('mode','minus');click('run');}
       if(name==='pet-scanning'){near(playbackRate,1);advanceModernFrame(40);near(totalEvents,0);click('event');near(totalEvents,1);for(let i=0;i<10;i++)click('event');near(totalEvents,11);set('x',-25);near(totalEvents,0);for(let i=0;i<11;i++)click('event');near(events.length,11);}
       if(name==='radioactive-decay'){near(playbackRate,.5);const original=life.slice();click('run');advanceModernFrame(40);near(t,.02);click('pause');advanceModernFrame(40);near(t,.02);click('run');click('playFaster');advanceModernFrame(40);near(t,.06);if(life.some((v,i)=>v!==original[i]))throw Error('decay lifetimes changed');click('playSlower');for(let i=0;i<247;i++)advanceModernFrame(40);near(t,5);click('pause');near(200*2**(-t/5),100);click('reset');near(t,0);near(remaining,200);}
       if(name==='xray'){set('mu',1);const transmission=()=>parseFloat(document.getElementById('result').textContent.split(':')[1])/100;set('d',0);near(transmission(),1);set('d',1);const first=transmission();set('d',2);const second=transmission();if(Math.abs(second-first*first)>.002)throw Error('attenuation ratio');set('mu',2);set('d',1);near(transmission(),second);}
       if(name==='line-spectra'){click('balmer');const before=data().map(d=>d.l);const lines=data().sort((a,b)=>a.b-b.b);if(!(lines[0].l>lines[1].l&&lines[1].l>lines[2].l))throw Error('Balmer order');set('mode','absorption');if(JSON.stringify(before)!==JSON.stringify(data().map(d=>d.l)))throw Error('wavelength changed');}
       if(name==='photoelectric'){near(playbackRate,.5);set('f',4);near(current(),0);set('f',8);set('i',2);const k=energy(),I=current();set('i',4);near(current(),2*I);near(energy(),k);near(current(-k),0);click('single');advanceModernFrame(40);near(photons[0].t,.034);click('pause');advanceModernFrame(40);near(photons[0].t,.034);click('pause');click('playFaster');advanceModernFrame(40);near(photons[0].t,.102);near(energy(),k);click('playSlower');click('reset');near(photons.length,0);near(n('f'),8);}
     },name);
     await modern.screenshot({path:'stage5h-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
   }
 }
 await modernContext.close();
 await mkdir('stage5i-screenshots',{recursive:true});
 const astroContext=await browser.newContext({reducedMotion:'reduce'});
 const astro=await astroContext.newPage();
 await isolateThirdParty(astro,base,netDiag);
 for(const name of ['hubble-law','stellar-radius']){
  for(const width of [1280,768,390]){
   await astro.setViewportSize({width,height:900});
   await astro.goto(base+name+'.html',{waitUntil:'domcontentloaded'});
   await astro.locator('.osc-nav').waitFor();
   assert.ok((await astro.locator('.challenge').innerText()).includes(name==='hubble-law'?'Follow light signal':'quadruple luminosity'));
   await astro.evaluate(name=>{
    const set=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},click=id=>document.getElementById(id).click(),near=(a,b,tol=1e-8)=>{if(Math.abs(a-b)>tol)throw Error(name+' '+a+' != '+b)};
    if(name==='hubble-law'){
     if(document.getElementById('noise')||document.getElementById('H'))throw Error('hubble-law #noise and #H sliders must be removed');
     document.querySelector('[data-hl-galaxy="G1"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
     if(!document.getElementById('mV0').textContent.includes('2800'))throw Error('hubble-law G1 v0 mismatch');
     document.querySelector('[data-hl-galaxy="G12"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
     if(!document.getElementById('mV0').textContent.includes('21000')&&!document.getElementById('mV0').textContent.includes('2.100'))throw Error('hubble-law G12 v0 mismatch');
     click('reset');
     const st=window._hubbleTestState();near(st.a,1,1e-9);if(st.selectedId!=='G12')throw Error('reset must preserve selection');
    }else{
     const disks=()=>{const star=document.querySelector('#labScene circle[clip-path="url(#starWindow)"]');const sun=[...document.querySelectorAll('#labScene circle')].find(e=>Number(e.getAttribute('cx'))===415);if(!star||!sun)throw Error('missing disks');return [Number(star.getAttribute('r')),Number(sun.getAttribute('r'))]};
     set('t',5000);set('l',1);const [r0,s0]=disks();
     const expected=Math.sqrt(3.828e26/(4*Math.PI*5.670374419e-8*5000**4))/6.957e8;near(r0/s0,expected,1e-6);
     set('t',10000);const [r1,s1]=disks();near(r1/r0,.25,1e-6);near(s1,s0);
     set('t',5000);set('l',4);const [r2,s2]=disks();near(r2/r0,2,1e-6);near(s2,s0);
     click('zoomIn');const [r3,s3]=disks();near(r3/s3,r2/s2,1e-6);click('zoomOut');near(disks()[0],r2,1e-6);
    }
   },name);
   await astro.screenshot({path:'stage5i-screenshots/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
  }
 }
 await astroContext.close();

 // Verify physical simulation controls and important numerical readouts in the browser.
 await page.goto(base+'circuit-builder.html');await page.locator('#parallel').click();assert.match(await page.locator('#result').innerText(),/1\.198 A/);
 await page.locator('#example').click();assert.match(await page.locator('#result').innerText(),/0\.599 A/);
 await page.waitForFunction(()=>document.querySelectorAll('#batteryControls .osc-exact-row input').length===1);
 assert.equal(await page.locator('#batteryControls input[type=number]').count(),1,'One exact EMF field per battery');
 const emf=page.locator('#batteryControls .osc-exact-row input');
 await emf.fill('3.456');await emf.press('Tab');
 assert.equal(Number(await page.locator('#battery-emf-1').inputValue()),3.456);
 assert.equal(Number(await emf.inputValue()),3.456);
 assert.equal(await page.evaluate(()=>parts.find(p=>p.t==='Battery').emf),3.456);
 assert.match(await page.locator('#result').innerText(),/0\.345 A/);
 await emf.fill('6');await emf.press('Tab');assert.match(await page.locator('#result').innerText(),/0\.599 A/);

 let part=page.locator('[data-part="1"]').first(),r=await part.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width/2,r.y+r.height/2+60,{steps:8});await page.mouse.up();assert.match(await page.locator('#result').innerText(),/0\.599 A/);
 await page.goto(base+'induction.html');await page.locator('#restart').click();await page.locator('#slower').click();assert.match(await page.locator('#rateLabel').innerText(),/0\.25/);await page.locator('#freeze').focus();await page.locator('#freeze').press('Space');assert.equal(await page.locator('#freeze').innerText(),'Resume playback','Induction pause control must acknowledge activation');const before=await page.evaluate(()=>({transform:document.getElementById('magnet').getAttribute('transform'),x,simNow,frozen}));assert.equal(before.frozen,true);await page.waitForTimeout(300);const after=await page.evaluate(()=>({transform:document.getElementById('magnet').getAttribute('transform'),x,simNow,frozen}));assert.deepEqual(after,before,'Induction pause must freeze rendered position and simulation clock');
// Independently exercise real pointer activation and resume at each layout.
for(const width of [1280,768,390]){
 const pc=await browser.newContext({viewport:{width,height:900}});
 const pp=await pc.newPage();
 await isolateThirdParty(pp,base,netDiag);
 attachFailureDiagnostics(pp,base,'induction-pause '+width,netDiag);
 await pp.goto(base+'induction.html');
 await pp.evaluate(()=>{window.__pauseTrace=[];const btn=document.getElementById('freeze');for(const ev of ['pointerdown','pointerup','click'])btn.addEventListener(ev,()=>window.__pauseTrace.push({ev,label:btn.textContent,frozen}));});
 await pp.locator('#restart').click();
 const freeze=pp.locator('#freeze');
 await freeze.scrollIntoViewIfNeeded();
 await freeze.click();
 const snap=()=>pp.evaluate(()=>({x,simNow,frozen,active,label:document.getElementById('freeze').textContent,transform:document.getElementById('magnet').getAttribute('transform'),trace:window.__pauseTrace.slice()}));
 const paused=await snap();
 assert.equal(await freeze.innerText(),'Resume playback','Pointer pause acknowledgement at '+width+' '+JSON.stringify(paused));
 assert.equal(paused.frozen,true,'Pointer pause simulation state at '+width+' '+JSON.stringify(paused));
 await pp.waitForTimeout(300);
 const pausedAfter=await snap();
 assert.deepEqual({x:pausedAfter.x,simNow:pausedAfter.simNow,frozen:pausedAfter.frozen,transform:pausedAfter.transform},{x:paused.x,simNow:paused.simNow,frozen:paused.frozen,transform:paused.transform},'Pointer pause stability at '+width);
 await freeze.click();
 const resumed=await snap();
 assert.equal(await freeze.innerText(),'Pause playback','Pointer resume acknowledgement at '+width+' '+JSON.stringify(resumed));
 assert.equal(resumed.frozen,false,'Pointer resume simulation state at '+width+' '+JSON.stringify(resumed));
 await pp.waitForFunction(old=>simNow>old.simNow&&x>old.x,paused);
 await pc.close();
}

 await page.goto(base+'lenses.html');await page.locator('#zoomOut').click();assert.match(await page.locator('#rangeLabel').innerText(),/80/);await page.locator('#zoomIn').click();assert.match(await page.locator('#rangeLabel').innerText(),/40/);
 const touchContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 const touchPage=await touchContext.newPage();
 await isolateThirdParty(touchPage,base,netDiag);
 await touchPage.goto(base+'circuit-builder.html');await touchPage.locator('#parallel').click();
 const originalX=await touchPage.evaluate(()=>parts[1].x);
 const board=touchPage.locator('#board'),component=touchPage.locator('[data-part="1"]'),box=await component.boundingBox(),boardBox=await board.boundingBox();
 await board.evaluate(svg=>{svg.setPointerCapture=()=>{}});
 const x=box.x+box.width/2,y=box.y+box.height/2,pointer={pointerId:41,pointerType:'touch',isPrimary:true,button:0,buttons:1,bubbles:true,clientX:x,clientY:y};
 await component.dispatchEvent('pointerdown',pointer);
 await board.dispatchEvent('pointermove',{...pointer,clientX:x+boardBox.width*50/720});
 await board.dispatchEvent('pointerup',{...pointer,buttons:0});
 assert.equal(await touchPage.evaluate(()=>parts[1].x),originalX+1,'Touch pointer drag moves circuit component by one grid cell');
 if(browserName==='chromium'){
   await touchPage.goto(base+'ohms-law.html');
   await touchPage.evaluate(()=>{const e=document.getElementById('r');e.value=e.max;e.dispatchEvent(new Event('input',{bubbles:true}))});
   const touchReset=touchPage.locator('.osc-reset');await touchReset.scrollIntoViewIfNeeded();const touchBox=await touchReset.boundingBox();
   await Promise.all([touchPage.waitForNavigation({waitUntil:'domcontentloaded'}),touchPage.touchscreen.tap(touchBox.x+touchBox.width/2,touchBox.y+touchBox.height/2)]);
   assert.equal(await touchPage.locator('#r').inputValue(),'10','Touchscreen tap resets a laboratory on mobile');
 }
 await touchContext.close();
 await page.close();
}catch(e){errors.push('Targeted browser checks: '+e.message)}
finally{await browser.close()}
console.log(JSON.stringify({pageViewportChecks:count,errors},null,2));if(errors.length)process.exitCode=1;
