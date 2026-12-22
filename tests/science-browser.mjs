import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { createDiagnostics, isolateThirdParty, attachFailureDiagnostics } from './test-network.mjs';
const base=process.env.OSC_BASE||'http://127.0.0.1:8000/';
const browserTypes={chromium,firefox,webkit};
const browserName=process.env.PW_BROWSER||'chromium';
if(!browserTypes[browserName])throw new Error('PW_BROWSER must be chromium, firefox, or webkit');
const browser=await browserTypes[browserName].launch({headless:true,executablePath:browserName==='chromium'?process.env.CHROMIUM_PATH||undefined:undefined});
const page=await browser.newPage({reducedMotion:'reduce'});
// Isolate laboratory calculations from all third-party network dependencies (analytics, video embeds).
const diag=createDiagnostics();
await isolateThirdParty(page,base,diag);
attachFailureDiagnostics(page,base,'science-browser',diag);
let count=0, failures=[], coverage=new Set();
const pageErrors=[];
page.on('pageerror',e=>pageErrors.push(page.url()+': '+e.message));
async function lab(name,fn){
 try{
 await page.goto(base+name+'.html',{waitUntil:'load'});
 await page.locator('.osc-nav').waitFor();
 await fn();coverage.add(name);console.log('SCIENCE PASS',name);
 }catch(e){failures.push(name+': '+e.message);console.error('SCIENCE FAIL',name,e.message)}
}
async function set(values){await page.evaluate(values=>{for(const [id,v] of Object.entries(values)){const e=document.getElementById(id);if(!e)throw Error('Missing '+id);e.value=String(v);if(e.type==='range'&&Math.abs(Number(e.value)-Number(v))>1e-8)throw Error('Input rounded '+id+' '+v+' to '+e.value);e.dispatchEvent(new Event('input',{bubbles:true}));}},values)}
async function read(id='result'){return page.locator('#'+id).textContent()}
async function click(id){await page.locator('#'+id).click()}
function nums(t){return [...t.replace(/([−])/g,'-').replace(/(\d+(?:\.\d+)?)\s*×\s*10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,a,b)=>String(Number(a)*10**Number([...b].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.includes(c)?'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c):'-').join('')))).matchAll(/[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi)].map(m=>Number(m[0]))}
function near(a,b,t=.005,abs=.005){assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=Math.max(abs,t*Math.abs(b)),a+' expected '+b);count++}
async function val(label,expected,id='result',tol=.005,abs=.005){const t=await read(id),i=t.indexOf(label);assert.ok(i>=0,'Missing '+label+' in '+t);near(nums(t.slice(i+label.length))[0],expected,tol,abs)}
function check(ok,msg){assert.ok(ok,msg);count++}
await lab('ohms-law',async()=>{for(const r of [2,10,30])for(const v of [0,6,12]){await set({r,v});near(nums(await read('meter'))[0],v/r,0,.0051)}});
await lab('potential-divider',async()=>{for(const r1 of [1,10,100])for(const r2 of [1,10,100]){await set({v:6,r1,r2});await val('V₁:',6*r1/(r1+r2));await val('V₂ (Vout):',6*r2/(r1+r2));await val('Vs = V₁ + V₂:',6);await val('Current:',6/(r1+r2))}});
await lab('resistivity',async()=>{for(const L of [.5,5,10])for(const A of [.1,1,5]){await set({L,A});let t=await read(),rho=nums(t.split('Resistivity:')[1])[0];await val('Resistance:',rho*1e-3*L/A,'result',.005,1e-7)}});
await lab('internal-resistance',async()=>{for(const r of [.1,1,5])for(const R of [.5,5,30]){await set({e:6,r,R});await val('Current:',6/(r+R));await val('Terminal voltage:',6*R/(R+r));await val('Internal drop:',6*r/(R+r))}});
await lab('potentiometer',async()=>{for(const x of [0,25,50,100]){await set({v:8,e:2,x});await val('Wire drop:',8*x/100);await val('Galvanometer:',100*(8*x/100-2))}});
await lab('magnetic-force',async()=>{for(const i of [-5,0,5])for(const a of [0,30,90,180]){await set({b:.5,i,l:.1,a});let F=.5*i*.1*Math.sin(a*Math.PI/180);await val('Wire force:',F);await val('Reaction on magnets:',-F);await val('Balance:',250+1000*F/9.81)}});
await lab('bridge-rectifier',async()=>{for(const model of ['silicon','ideal']){const drop=model==='ideal'?0:1.4;await set({diodeModel:model});for(const p of [0,90,180,270,360]){await set({v:8,p});let v=8*Math.sin(p*Math.PI/180);if(Math.abs(v)<1e-12)v=0;let out=Math.max(0,Math.abs(v)-drop);await val('Input:',v);await val('Load:',out);check(!(await read()).includes('Current:'),'no load current readout')}}});
await lab('forces',async()=>{for(const mass of [1,5,20])for(const push of [0,25,50]){await set({mass,push,opp:25});await val('Net force:',push-25,'acc');await val('Acceleration:',(push-25)/mass,'acc',.005,.0051)}});
await lab('energy',async()=>{for(const height of [5,20,30])for(const fraction of [0,50,100]){await set({mass:2,height,fraction});await val('Height:',height*(1-fraction/100));await val('Speed:',Math.sqrt(2*9.81*height*fraction/100), 'result',.005,.011);await val('Total energy:',2*9.81*height)}});
await lab('projectile-motion',async()=>{for(const speed of [5,18,25])for(const angle of [5,45,85]){await set({speed,angle});let a=angle*Math.PI/180;await val('Range:',speed**2*Math.sin(2*a)/9.81,'range',.005,.051);await val('Peak:',(speed*Math.sin(a))**2/19.62,'range',.005,.051)}});
await lab('pendulum',async()=>{for(const length of [.25,1,2])for(const gravity of [1,9.8,20]){await set({length,gravity});await val('Period:',2*Math.PI*Math.sqrt(length/gravity),'result',.001,.00051)}});
await lab('doppler',async()=>{for(const u of [-150,0,150])for(const v of [-100,0,100]){await set({f:400,u,v});await val('Left listener:',400*(343+v)/(343+u));await val('Right listener:',400*(343-v)/(343-u))}});
await lab('wave-explorer',async()=>{for(const freq of [.5,1,4])for(const velocity of [1,2,4]){await set({freq,velocity});await val('Wavelength:',velocity/freq,'lambda',.005,.0051)}});
await lab('interference',async()=>{for(const a1 of [0,.5,1])for(const a2 of [0,.5,1])for(const offset of [0,90,180]){await set({a1,a2,offset});await val('Resultant amplitude:',Math.hypot(a1+a2*Math.cos(offset*Math.PI/180),a2*Math.sin(offset*Math.PI/180)),'result',.005,.0051)}});
await lab('standing-waves',async()=>{for(const tension of [.4,1.6,6.4])for(const frequency of [.25,2,12]){await set({tension,frequency});await val('Wave speed:',Math.sqrt(tension/.1),'waveSpeed',.005,.0051);await val('Driving wavelength:',Math.sqrt(tension/.1)/frequency,'result',.005,.0051)}});
await lab('driven-resonance',async()=>{for(const f of [.5,1,2])for(const z of [.05,.15,1]){await set({f,f0:1,z});await val('Relative amplitude:',1/Math.hypot(1-f*f,2*z*f));await val('Phase lag:',Math.atan2(2*z*f,1-f*f)*180/Math.PI)}});
await lab('double-slit',async()=>{for(const d of [.1,.3,1])for(const l of [400,550,700]){await set({d,l,L:1.5});await val('spacing ≈',l*1e-9*1.5/(d*1e-3)*1000)}});
await lab('refraction',async()=>{await set({angle:30,n1:1,n2:1.5});await val('Angle of refraction:',Math.asin(1/3)*180/Math.PI,'result',.005,.051);await set({angle:60,n1:1.5,n2:1});check((await read()).includes('Total internal reflection'),'TIR');await val('Critical angle:',Math.asin(2/3)*180/Math.PI,'result',.005,.051)});
await lab('lenses',async()=>{for(const kind of [1,-1])for(const d of [5,10,20,35]){await set({kind,f:10,d});if(kind===1&&d===10){check((await read()).includes('infinity'),'parallel rays');continue}let f=10*kind,v=f*d/(d-f);await val('Image distance:',v);await val('Magnification:',-v/d);await val('Image height:',-5*v/d)}});
await lab('gas-laws',async()=>{for(const volume of [2,5,10])for(const temp of [200,300,500]){await set({volume,temp});await val('Pressure:',.2*8.314*temp/volume,'result',.005,.051)}});
await lab('nuclear-decay',async()=>{for(const [mode,daughter] of [['alpha','²³⁴₉₀Th'],['minus','¹⁴₇N'],['plus','¹⁸₈O'],['gamma','⁹⁹₄₃Tc']]){await set({mode});await click('run');check((await read()).includes(daughter),'daughter '+mode)}});
await lab('radioactive-decay',async()=>{await set({N:200,half:5});await click('reset');await val('Remaining:',200);await val('Expected:',200);await page.evaluate(()=>{t=5;remaining=life.filter(x=>x>t).length;update()});await val('Expected:',100);await page.evaluate(()=>{t=10;remaining=life.filter(x=>x>t).length;update()});await val('Expected:',50)});
await lab('pet-scanning',async()=>{await click('reset');await page.evaluate(()=>{for(let i=0;i<200;i++)event()});await val('Total coincidences:',200);await val('Displayed lines:',160);check(await page.evaluate(()=>events.every(q=>Math.abs(Math.hypot(q[0],q[1])-165)<1e-8&&Math.abs(Math.hypot(q[2],q[3])-165)<1e-8)),'detector radius')});
await lab('stellar-radius',async()=>{for(const t of [2500,5800,15000])for(const l of [.1,1,100]){await set({t,l});await val('Temperature:',t);await val('Luminosity:',l*3.828e26);await val('Radius:',Math.sqrt(l*3.828e26/(4*Math.PI*5.670374419e-8*t**4)))}});
await lab('hubble-law',async()=>{for(const [gid,d] of [['G1',40],['G6',165],['G12',300]]){await page.locator(`[data-hl-galaxy="${gid}"]`).click();const v=70*d,z=v/299792.458;await val('Present-day velocity:',v);await val('Redshift (low-z approx):',z,'result',.005,1e-6);await val('Observed Hα:',656.47*(1+z),'result',.005,1e-3)}});
await lab('line-spectra',async()=>{await click('all');check(await page.locator('#measurements tr').count()===45,'45 transitions');await click('balmer');check(await page.locator('#measurements tr').count()===8,'8 Balmer transitions');let rows=await page.locator('#measurements tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells,c=>c.textContent)));for(let n=3;n<=10;n++){let row=rows.find(r=>r[0]===n+' → 2');assert.ok(row,'Missing Balmer transition '+n);near(Number(row[2]),1239.841984/(13.598287*(1/4-1/n**2)),.005)}});
await lab('xray',async()=>{for(const mu of [.1,1,5])for(const d of [0,1,5]){await set({mu,d});await val('Transmitted:',100*Math.exp(-mu*d));await val('Attenuated:',100*(1-Math.exp(-mu*d)))}});
await lab('moments',async()=>{await click('reset');await val('Net:',0);await set({p:1});await val('Net:',-60);await set({p:3});await val('Net:',60)});
await lab('ac-rlc',async()=>{for(const kind of ['R','RL','RC','RLC']){const m=await page.evaluate(kind=>model(60,50,.15,100e-6,12,kind),kind),w=2*Math.PI*60,xl=kind.includes('L')?w*.15:0,xc=kind.includes('C')?1/(w*100e-6):0,z=Math.hypot(50,xl-xc),i=12/z;near(m.Z,z,.001);near(m.I,i,.001);near(m.P,i*i*50,.001);near(m.f0,1/(2*Math.PI*Math.sqrt(.15*100e-6)),.001)}});
await lab('acoustic-impedance',async()=>{for(const [a,b] of [[-3,1],[-1,1],[0,0]]){await set({z1:a,z2:b,i0:100});const z1=1e6*10**a,z2=1e6*10**b,R=((z2-z1)/(z2+z1))**2,T=4*z1*z2/(z1+z2)**2;await val('Reflected:',100*R);await val('Transmitted:',100*T);near(R+T,1,1e-10,1e-10)}});
await lab('capacitor-rc',async()=>{const q=await page.evaluate(()=>({tau:tau(),r:n('r'),c:n('c')}));near(q.tau,q.r*q.c*1e-3,1e-10,1e-10);await click('reset');await val('Time:',0)});
await lab('circuit-builder',async()=>{await click('parallel');check((await read()).includes('1.198 A'),'parallel circuit current');await click('example');check((await read()).includes('0.599 A'),'example circuit current')});
await lab('collisions',async()=>{for(const [m1,m2,u1,u2,e] of [[1,1,2,0,1],[2,3,4,-1,.5],[5,2,2,-3,0]]){await set({m1,m2,u1,u2,e});let q=nums(await read()),p=m1*u1+m2*u2,x=(p-m2*e*(u1-u2))/(m1+m2),y=(p+m1*e*(u1-u2))/(m1+m2);near(q[0],x,.005,.006);near(q[1],y,.005,.006);near(q[2],p,.005,.006);near(m1*q[0]+m2*q[1],p,.005,.006)}});
await lab('damping',async()=>{for(const z of [.2,1,1.5]){await set({z,f:1});near(await page.evaluate(()=>displacement(0)),1,1e-10,1e-10);const actual=await page.evaluate(()=>displacement(.5));let expected;if(z===1){const w=2*Math.PI;expected=Math.exp(-w*.5)*(1+w*.5)}else if(z<1){const w=2*Math.PI,a=w*Math.sqrt(1-z*z);expected=Math.exp(-z*w*.5)*(Math.cos(a*.5)+z*w/a*Math.sin(a*.5))}else{const w=2*Math.PI,a=w*Math.sqrt(z*z-1),r1=-z*w+a,r2=-z*w-a;expected=(-r2*Math.exp(r1*.5)+r1*Math.exp(r2*.5))/(r1-r2)}near(actual,expected,1e-9,1e-9)}});
await lab('diffraction-grating',async()=>{for(const [d,l] of [[1000,500],[1200,600],[500,700]]){const orders=await page.evaluate(([d,l])=>orders(d,l),[d,l]),N=Math.floor(d/l+1e-10);check(orders.length===2*N+1,'symmetric diffraction orders');for(const o of orders){near(Math.sin(o.theta),o.m*l/d,1e-10,1e-10);near(o.deg,o.theta*180/Math.PI,1e-10,1e-10)}}});
await lab('electric-field',async()=>{for(const [x,q] of [[2,1],[-2,-3],[.5,2]]){const c=[[0,q]],v=await page.evaluate(([x,c])=>value(x,c,false),[x,c]),e=await page.evaluate(([x,c])=>value(x,c,true),[x,c]);near(v,8.9875517923e9*q*1e-9/Math.abs(x),1e-10,1e-10);near(e,8.9875517923e9*q*1e-9*Math.sign(x)/(x*x),1e-10,1e-10)}check(Number.isNaN(await page.evaluate(()=>value(0,[[0,1]],false))),'point-charge singularity')});
await lab('first-law',async()=>{await click('reset');await set({heat:100});await click('apply');await val('Q:',100);await val('ΔU:',100);const C=.3*8.314,T=300+100/C,V=5,V2=10,T2=T*(V/V2)**(2/3),W=C*(T-T2);await set({vol:10});await val('Work done on gas:',-W,'result',.005,.01);await val('ΔU:',100-W,'result',.005,.01)});
await lab('induction',async()=>{for(const p of [-.5,0,.5]){const value=await page.evaluate(p=>voltage(p,1),p),expected=200/1000*p/.25*Math.exp(-p*p/.5);near(value,expected,1e-10,1e-10)}near(await page.evaluate(()=>voltage(.5,-2)),-2*await page.evaluate(()=>voltage(.5,1)),1e-10,1e-10)});
await lab('momentum-2d',async()=>{for(const [m,M,u,a] of [[1,1,5,30],[2,3,8,45],[5,1,3,70]]){const q=await page.evaluate(([m,M,u,a])=>model(m,M,u,a*Math.PI/180),[m,M,u,a]),J=2*m*M/(m+M)*u*Math.cos(a*Math.PI/180);near(q.vx,u-J*Math.cos(a*Math.PI/180)/m,1e-10,1e-10);near(q.vy,-J*Math.sin(a*Math.PI/180)/m,1e-10,1e-10);near(m*q.vx+M*q.wx,m*u,1e-10,1e-10);near(m*q.vy+M*q.wy,0,1e-10,1e-10);near(m*(q.vx**2+q.vy**2)+M*(q.wx**2+q.wy**2),m*u*u,1e-10,1e-10)}});
await lab('motion-graphs',async()=>{for(const [h,v,dt] of [[0,0,.1],[10,5,.25],[20,-3,.5]]){const q=await page.evaluate(([h,v,dt])=>step(h,v,dt,false),[h,v,dt]);near(q[0],h+v*dt-.5*9.81*dt*dt,1e-10,1e-10);near(q[1],v-9.81*dt,1e-10,1e-10)}near(await page.evaluate(()=>accel(0,false)),-9.81,1e-10,1e-10)});
await lab('photoelectric',async()=>{for(const [f,w,v,i] of [[8,2,0,1],[10,3,1,2],[4,2,0,1]]){await set({f,w,v,i});const photon=.4135667696*f,ke=photon-w,current=ke>0?2*i*(8/f)*Math.max(0,Math.min(1,1+v/ke)):0;near(await page.evaluate(f=>energy(f),f),ke,1e-10,1e-10);near(await page.evaluate(([v,f,i])=>current(v,f,i),[v,f,i]),current,1e-10,1e-10)}});
await lab('polarization',async()=>{for(const [a,b,m,third,linear] of [[0,90,45,false,false],[0,90,45,true,false],[20,65,40,true,true]]){const q=await page.evaluate(args=>model(...args),[a,b,m,third,linear]),c=x=>Math.cos(x*Math.PI/180)**2,first=linear?c(a):.5,mid=third?first*c(m-a):first,out=mid*c(b-(third?m:a));near(q.first,first,1e-10,1e-10);near(q.mid,mid,1e-10,1e-10);near(q.out,out,1e-10,1e-10)}});
await lab('rms-speed',async()=>{for(const [T,M] of [[100,2],[300,28],[1200,40]]){const actual=await page.evaluate(([T,M])=>rms(T,M),[T,M]);near(actual,Math.sqrt(3*8.314*T/(M/1000)),1e-10,1e-10)}});
await lab('uncertainties',async()=>{
 await click('tab-advanced');
 await click('mode-10');
 await set({'pendulum-length':1.0,'length-bound':0.005});
 await click('load-demo-trials');
 assert.match(await read('gravity-summary'),/Estimated g[0-9.]+ ± [0-9.]+ m s⁻²/);
 assert.match(await read('worst-case-results'),/Maximum uncertainty in g±[0-9.]+ m s⁻²/);
 assert.match(await read('rss-results'),/Typical uncertainty in g±[0-9.]+ m s⁻²/);
 await click('graph-load-demo');
 assert.match(await read('graph-results'),/Best-fit gradient m[0-9.]+ s²\/m/);
});
await lab('density-upthrust',async()=>{
 assert.match(await read('buoyancy-results'),/ConditionFloats/);
 await set({'object-density':1200});
 assert.match(await read('buoyancy-results'),/Bottom support1\.962 N/);
 await set({'buoyancy-mode':'held',depth:0.05});
 assert.match(await read('buoyancy-results'),/Upthrust4\.905 N up/);
});
await lab('motors-generators',async()=>{
 const metric=attr=>page.locator('#rings').getAttribute(attr);
 await set({angle:90});
 assert.equal(await metric('data-torque'),'0.2000');
 await click('tab-ac'); await set({angle:270});
 assert.equal(await metric('data-terminal-emf'),'-1.0000');
 await click('tab-dc');
 assert.equal(await metric('data-terminal-emf'),'1.0000');
 await set({omega:-10});
 assert.equal(await metric('data-terminal-emf'),'-1.0000');
});
await lab('thermal-transfer',async()=>{
 assert.equal(await page.locator('math').count(),0);
 await click('tab-convection');
 await click('tab-radiation');
});
await lab('transformers',async()=>{
 assert.equal(await page.locator('#transformer-scene').getAttribute('data-vs-rms'),'12.0000');
 await set({np:400,ns:100,vp:12});
 assert.equal(await page.locator('#transformer-scene').getAttribute('data-vs-rms'),'3.0000');
});
await lab('stellar-life-cycle',async()=>{
 assert.match(await page.locator('#stageTitle').textContent(),/Interstellar cloud/);
 await page.locator('#stageTicks button[data-stage-index="3"]').click();
 assert.match(await page.locator('#stageTitle').textContent(),/Red giant/);
 await page.locator('#massSelect').selectOption('25');
 await page.locator('#stageTicks button[data-stage-index="5"]').click();
 assert.match(await page.locator('#stageTitle').textContent(),/Black hole/);
});
check(coverage.size===49,'Scientific test coverage includes all 49 laboratories');
// Boundary and seeded random stress are separate from the formula references above.
let seed=0x0c1a55;
function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/0x100000000}
for(const name of [...coverage].sort()){
 await page.goto(base+name+'.html',{waitUntil:'load'});await page.locator('.osc-nav').waitFor();
 const controls=await page.locator('main input[type=range]').evaluateAll(es=>es.filter(e=>!e.disabled).map(e=>({id:e.id,min:Number(e.min),max:Number(e.max),step:Number(e.step)||1,value:Number(e.value)})));
 for(const c of controls){
   for(const value of [c.min,c.max,c.value]){
     const result=await page.evaluate(({id,value})=>{const e=document.getElementById(id);e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));const exact=e.nextElementSibling?.querySelector('input[type=number]');return {value:Number(e.value),exact:exact?.value??null,text:document.querySelector('main .tool')?.innerText||'',invalidSvg:[...document.querySelectorAll('main .tool svg [d],main .tool svg [points],main .tool svg [cx],main .tool svg [cy]')].some(n=>Array.from(n.attributes).some(a=>/NaN/.test(a.value)))}},{id:c.id,value});
     assert.equal(result.value,value,name+' '+c.id+' boundary value accepted');
     if(result.exact!==null)assert.equal(Number(result.exact),result.value,name+' '+c.id+' exact control sync');
     assert.ok(!/\bNaN\b/.test(result.text),name+' '+c.id+' boundary produced NaN');
     assert.equal(result.invalidSvg,false,name+' '+c.id+' boundary produced invalid graph geometry');
     count++;
   }
   const value=c.min+(c.max-c.min)*random(),steps=Math.round((value-c.min)/c.step),randomValue=Math.min(c.max,c.min+steps*c.step);
   const result=await page.evaluate(({id,value})=>{const e=document.getElementById(id);e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));return {value:Number(e.value),text:document.querySelector('main .tool')?.innerText||''}},{id:c.id,value:randomValue});
   assert.ok(Number.isFinite(result.value),name+' '+c.id+' seeded random input finite');
   assert.ok(!/\bNaN\b/.test(result.text),name+' '+c.id+' seeded random input produced NaN');
   await page.evaluate(({id,value})=>{const e=document.getElementById(id);e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));},{id:c.id,value:c.value});
   count++;
 }
}
assert.equal(pageErrors.length,0,'No browser runtime exceptions across scientific and boundary checks: '+pageErrors.join(' | '));
assert.equal(diag.failedRequests.length,0,'No failed same-origin requests across scientific and boundary checks: '+JSON.stringify(diag.failedRequests));
await browser.close();console.log(JSON.stringify({browser:browserName,assertions:count,covered:[...coverage].sort(),rangeBoundaryAndSeededChecks:true,blockedThirdPartyCount:diag.blockedThirdParty.length,failures},null,2));if(failures.length)process.exitCode=1;
