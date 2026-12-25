
const $=id=>document.getElementById(id),svg=$('board'),NS='http://www.w3.org/2000/svg',F2=window.OSCCircuits;
let parts=[],wires=[],mode='edit',pending=null,gesture=null,selectedWire=null,selectedPart=null,undoStack=[],sliderDirty=false;
const bends=new WeakMap();
const types=['Battery','Resistor','Switch','Lamp','LED','Buzzer','Fuse','Ammeter','Voltmeter'];
let flowMode='off',flowPaused=false,flowRaf=null,lastFlowTs=0,wirePhases=[],partPhases=[],lastSolve=null,lastRoutes=[],flowLayer=null;
let fuseTimer=null,lastFuseTs=0,buzzerSoundEnabled=false,audioCtx=null,buzzerOsc=null,buzzerGain=null,editorPart=null,editorStateKey='',inlineDirty=false;

function snapshotState(){
  return {
    parts:parts.map(p=>({...p})),
    wires:wires.map(w=>[w[0],w[1]]),
    bends:wires.map(w=>{let b=bends.get(w);return b?[b[0],b[1]]:null}),
    defaultRes:$('resistance').value
  };
}
function updateUndoUi(){let u=$('undo');if(u)u.disabled=undoStack.length===0}
function pushUndo(snap){undoStack.push(snap||snapshotState());if(undoStack.length>50)undoStack.shift();updateUndoUi()}
function undo(){
  if(!undoStack.length)return;
  let snap=undoStack.pop();
  parts=snap.parts.map(p=>({...p}));
  wires=snap.wires.map((w,i)=>{let nw=[w[0],w[1]];if(snap.bends[i])bends.set(nw,[snap.bends[i][0],snap.bends[i][1]]);return nw});
  $('resistance').value=snap.defaultRes;
  pending=null;selectedWire=null;selectedPart=null;sliderDirty=false;
  wirePhases=[];partPhases=[];controlBatteries=[];controlResistors=[];controlExtraKey='';
  updateUndoUi();draw();
}
function removePart(p){
  if(!parts.includes(p))return;
  pushUndo();
  parts=parts.filter(q=>q!==p);
  let live=new Set(parts.flatMap(ends));
  let removed=new Set(ends(p).filter(k=>!live.has(k)));
  wires=wires.filter(w=>!w.some(k=>removed.has(k)));
  if(selectedPart===p)selectedPart=null;
  draw();
}
function removeWire(w){
  if(!wires.includes(w))return;
  pushUndo();
  wires=wires.filter(x=>x!==w);
  if(selectedWire===w)selectedWire=null;
  draw();
}
function removeSelected(){if(selectedPart)removePart(selectedPart);else if(selectedWire)removeWire(selectedWire)}
function isTextInput(el){
  if(!el)return false;
  if(el.isContentEditable)return true;
  let tag=el.tagName?el.tagName.toLowerCase():'';
  if(tag==='textarea')return true;
  if(tag==='input'){let t=(el.type||'text').toLowerCase();return !['range','button','checkbox','radio','submit','reset'].includes(t)}
  return false;
}
function isReducedMotion(){return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}
function el(tag,a,txt,parent=svg){let e=document.createElementNS(NS,tag);for(let k in a)e.setAttribute(k,a[k]);if(txt!==undefined)e.textContent=txt;parent.append(e);return e}
function key(x,y){return x+','+y}
function coords(k){return k.split(',').map(Number)}
function ends(p){return [key(p.x-1,p.y),key(p.x+1,p.y)]}
function point(e){let p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;p=p.matrixTransform(svg.getScreenCTM().inverse());return [Math.max(1,Math.min(11,Math.round((p.x-60)/50))),Math.max(0,Math.min(5,Math.round((p.y-55)/50)))]}
function xy(k){let [x,y]=coords(k);return [60+x*50,55+y*50]}
function updateModeButtons(){document.querySelectorAll('#palette button').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.type)));$('erase').setAttribute('aria-pressed',String(mode==='erase'))}
function setMode(m){mode=m;pending=null;updateModeButtons();draw()}
function defaultR(){return Number($('resistance').value)||10}
function defaultProps(t){
  if(t==='Battery')return {emf:6,polarity:1};
  if(t==='Resistor')return {r:defaultR()};
  if(t==='Switch')return {closed:true};
  if(t==='LED')return {polarity:-1};
  if(t==='Fuse')return {rating:1.0,blown:false,dose:0};
  return {};
}
function add(t,x,y){
  if(parts.some(p=>p.y===y&&Math.abs(p.x-x)<2))return;
  pushUndo();
  let p={t,x,y,...defaultProps(t)};
  parts.push(p);selectedPart=p;selectedWire=null;setMode('edit');
}
for(let t of types){
  let b=document.createElement('button');
  b.type='button';b.textContent=t;b.dataset.type=t;b.setAttribute('aria-pressed','false');
  b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',t);
  b.onclick=()=>setMode(mode===t?'edit':t);
  $('palette').append(b);
}
svg.ondragover=e=>e.preventDefault();
svg.ondrop=e=>{e.preventDefault();let t=e.dataTransfer.getData('text/plain');if(types.includes(t))add(t,...point(e))};
$('undo').onclick=()=>undo();
$('erase').onclick=()=>setMode(mode==='erase'?'edit':'erase');
$('reset').onclick=()=>{if(!parts.length&&!wires.length)return;pushUndo();parts=[];wires=[];selectedPart=null;selectedWire=null;wirePhases=[];partPhases=[];setMode('edit')};
$('example').onclick=()=>{pushUndo();let r=defaultR();parts=[{t:'Battery',x:6,y:4,emf:6,polarity:1},{t:'Resistor',x:6,y:1,r},{t:'Ammeter',x:3,y:1}];wires=[[key(5,4),key(2,1)],[key(4,1),key(5,1)],[key(7,1),key(7,4)]];selectedPart=null;selectedWire=null;setMode('edit')};
$('parallel').onclick=()=>{pushUndo();let r=defaultR();parts=[{t:'Battery',x:6,y:4,emf:6,polarity:1},{t:'Resistor',x:6,y:0,r},{t:'Resistor',x:6,y:2,r}];wires=[[key(5,4),key(5,2)],[key(5,2),key(5,0)],[key(7,4),key(7,2)],[key(7,2),key(7,0)]];selectedPart=null;selectedWire=null;setMode('edit')};
$('presetLamp').onclick=()=>{pushUndo();parts=[{t:'Battery',x:6,y:4,emf:6,polarity:1},{t:'Switch',x:3,y:1,closed:true},{t:'Lamp',x:6,y:1}];wires=[[key(5,4),key(2,1)],[key(4,1),key(5,1)],[key(7,1),key(7,4)]];selectedPart=null;selectedWire=null;setMode('edit')};
$('presetLedFuse').onclick=()=>{pushUndo();parts=[{t:'Battery',x:6,y:4,emf:6,polarity:1},{t:'Fuse',x:3,y:1,rating:0.2,blown:false,dose:0},{t:'Resistor',x:6,y:1,r:20},{t:'LED',x:9,y:1,polarity:-1}];wires=[[key(5,4),key(2,1)],[key(4,1),key(5,1)],[key(7,1),key(8,1)],[key(10,1),key(7,4)]];selectedPart=null;selectedWire=null;setMode('edit')};
svg.addEventListener('click',e=>{if(types.includes(mode)&&!e.target.closest('[data-terminal]'))add(mode,...point(e))});
function terminal(k){
  if(mode==='erase')return;
  if(types.includes(mode)){mode='edit';updateModeButtons()}
  if(pending===null)pending=k;
  else{
    if(pending!==k&&!wires.some(w=>w.includes(k)&&w.includes(pending))){pushUndo();wires.push([pending,k])}
    pending=null;
  }
  draw();
}
function solve(){let R=defaultR();$('ro').textContent=R+' Ω';return F2.solveNetwork(parts,wires,R)}
function setFlowMode(next){flowMode=next;if(flowMode==='off')flowPaused=false;updateFlowUi();renderFlowParticles();syncFlowLoop()}
function updateFlowUi(){
  $('flowOff').setAttribute('aria-pressed',String(flowMode==='off'));
  $('flowElectron').setAttribute('aria-pressed',String(flowMode==='electron'));
  $('flowConventional').setAttribute('aria-pressed',String(flowMode==='conventional'));
  $('flowPause').disabled=flowMode==='off';
  $('flowPause').textContent=flowPaused?'Resume flow':'Pause flow';
  let st=$('flowStatus');
  if(flowMode==='off'){st.textContent='Flow hidden';return}
  let base=flowMode==='electron'?'Blue − circles: electrons (− to + outside battery)':'Orange + circles: conventional current (+ to − outside battery)';
  if(isReducedMotion())base+=' · Reduced motion: static direction markers';
  else if(flowPaused)base+=' · Paused';
  if(lastSolve&&lastSolve.hasAmbiguousLoop)base+=' · Ideal wire loop: visual equal-resistance split shown (indeterminate for ideal wires)';
  st.textContent=base;
}
$('flowOff').onclick=()=>setFlowMode('off');
$('flowElectron').onclick=()=>setFlowMode('electron');
$('flowConventional').onclick=()=>setFlowMode('conventional');
$('flowPause').onclick=()=>{if(flowMode==='off')return;flowPaused=!flowPaused;updateFlowUi();syncFlowLoop()};

function syncBuzzerAudio(){
  let anyOn=buzzerSoundEnabled&&lastSolve&&lastSolve.partStates&&lastSolve.partStates.some(s=>s.type==='Buzzer'&&s.active);
  if(!anyOn){
    if(buzzerGain&&audioCtx){try{buzzerGain.gain.setTargetAtTime(0,audioCtx.currentTime,0.02)}catch(_){}}
    return;
  }
  try{
    let Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)return;
    if(!audioCtx)audioCtx=new Ctx();
    if(audioCtx.state==='suspended')audioCtx.resume();
    if(!buzzerOsc){
      buzzerOsc=audioCtx.createOscillator();
      buzzerGain=audioCtx.createGain();
      buzzerOsc.type='triangle';
      buzzerOsc.frequency.value=880;
      buzzerGain.gain.value=0;
      buzzerOsc.connect(buzzerGain);
      buzzerGain.connect(audioCtx.destination);
      buzzerOsc.start();
    }
    buzzerGain.gain.setTargetAtTime(0.05,audioCtx.currentTime,0.02);
  }catch(_){}
}
function stopFuseTimer(){if(fuseTimer!==null){clearInterval(fuseTimer);fuseTimer=null}}
function hasOverloadedFuse(){
  return !!(lastSolve&&lastSolve.partStates&&lastSolve.partStates.some(s=>s.type==='Fuse'&&s.overloaded&&!s.blown));
}
function stepCircuitFuses(dtSec){
  if(!lastSolve||!Number.isFinite(dtSec)||dtSec<=0)return false;
  let changed=false;
  parts.forEach((p,i)=>{
    if(p.t!=='Fuse'||p.blown)return;
    let cur=lastSolve.partCurrents[i]||0;
    let next=F2.stepFuseDose(p,cur,dtSec);
    if(next.blown!==p.blown||Math.abs(next.dose-(p.dose||0))>1e-6){
      p.blown=next.blown;p.dose=next.dose;changed=true;
    }
  });
  if(changed)draw();
  return changed;
}
window.stepCircuitFuses=stepCircuitFuses;
function syncFuseTimer(){
  if(!hasOverloadedFuse()){stopFuseTimer();return}
  if(fuseTimer!==null)return;
  lastFuseTs=performance.now();
  fuseTimer=setInterval(()=>{
    let now=performance.now();
    let dt=Math.min(0.1,Math.max(0,(now-lastFuseTs)/1000));
    lastFuseTs=now;
    stepCircuitFuses(dt);
    if(!hasOverloadedFuse())stopFuseTimer();
  },50);
}

function stopFlowLoop(){if(flowRaf!==null){cancelAnimationFrame(flowRaf);flowRaf=null}}
function hasActiveCurrent(){if(!lastSolve)return false;return lastSolve.wireCurrents.some(c=>Math.abs(c)>=1e-6)||lastSolve.partCurrents.some(c=>Math.abs(c)>=1e-6)}
function syncFlowLoop(){stopFlowLoop();if(flowMode==='off'||flowPaused||isReducedMotion()||!hasActiveCurrent())return;lastFlowTs=performance.now();flowRaf=requestAnimationFrame(stepFlow)}
function stepFlow(now){
  flowRaf=null;
  if(flowMode==='off'||flowPaused||isReducedMotion()||!hasActiveCurrent())return;
  let dt=Math.min(0.05,Math.max(0,(now-lastFlowTs)/1000));
  lastFlowTs=now;
  let dirSign=flowMode==='electron'?-1:1;
  for(let i=0;i<wires.length;i++){let c=(lastSolve.wireCurrents[i]||0)*dirSign;let v=F2.particleSpeed(c);if(v>0)wirePhases[i]=((wirePhases[i]||0)+Math.sign(c)*v*dt)%34}
  for(let i=0;i<parts.length;i++){let c=(lastSolve.partCurrents[i]||0)*dirSign;let v=F2.particleSpeed(c);if(v>0)partPhases[i]=((partPhases[i]||0)+Math.sign(c)*v*dt)%34}
  renderFlowParticles();
  flowRaf=requestAnimationFrame(stepFlow);
}
function drawFlowMarker(parent,x,y,ux,uy,sign,color,symbol,ambiguous){
  let dx=ux*sign,dy=uy*sign,px=-dy,py=dx,op=ambiguous?0.74:0.98;
  el('circle',{cx:x,cy:y,r:6.5,fill:color,stroke:'#fff','stroke-width':1.5,opacity:op,'data-flow-particle':'1'},undefined,parent);
  el('text',{x:x,y:y+3.8,'text-anchor':'middle',fill:'#fff','font-size':11,'font-weight':800,opacity:op,'pointer-events':'none'},symbol,parent);
  let tipX=x+dx*10.5,tipY=y+dy*10.5,baseX=x+dx*6.8,baseY=y+dy*6.8;
  el('path',{d:`M${(baseX+px*2.6).toFixed(1)} ${(baseY+py*2.6).toFixed(1)} L${tipX.toFixed(1)} ${tipY.toFixed(1)} L${(baseX-px*2.6).toFixed(1)} ${(baseY-py*2.6).toFixed(1)}`,fill:'none',stroke:color,'stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round',opacity:op},undefined,parent);
}
function renderFlowParticles(){
  if(!flowLayer)return;
  flowLayer.replaceChildren();
  if(flowMode==='off'||!lastSolve)return;
  let dirSign=flowMode==='electron'?-1:1;
  let color=flowMode==='electron'?'#1d5fd6':'#d95f0e';
  let symbol=flowMode==='electron'?'−':'+';
  let spacing=34;
  lastRoutes.forEach(r=>{
    let c=(lastSolve.wireCurrents[r.i]||0)*dirSign;
    if(Math.abs(c)<1e-6)return;
    let sign=Math.sign(c),amb=!!(lastSolve.ambiguousWires&&lastSolve.ambiguousWires[r.i]);
    let pts=F2.samplePolyline(r.pts,spacing,wirePhases[r.i]||0);
    for(let p of pts)drawFlowMarker(flowLayer,p.x,p.y,p.ux,p.uy,sign,color,symbol,amb);
  });
  parts.forEach((p,i)=>{
    if(p.t==='Voltmeter')return;
    let c=(lastSolve.partCurrents[i]||0)*dirSign;
    if(Math.abs(c)<1e-6)return;
    let [cx,cy]=xy(key(p.x,p.y)),sign=Math.sign(c),gap=p.t==='Battery'?24:p.t==='Switch'||p.t==='Lamp'||p.t==='LED'||p.t==='Buzzer'?22:p.t==='Fuse'?26:36;
    let samples=F2.samplePolyline([[cx-50,cy],[cx+50,cy]],spacing,partPhases[i]||0);
    for(let s of samples){if(Math.abs(s.x-cx)<gap)continue;drawFlowMarker(flowLayer,s.x,s.y,s.ux,s.uy,sign,color,symbol,false)}
  });
}

function routeWires(parts,wires,bends){
 const W=71,H=34,dirs=[[1,0],[-1,0],[0,1],[0,-1]],bits=[1,2,4,8];
 const id=(x,y)=>y*W+x,pos=n=>[10+n%W*10,15+Math.floor(n/W)*10],node=(x,y)=>id(Math.max(0,Math.min(W-1,Math.round((x-10)/10))),Math.max(0,Math.min(H-1,Math.round((y-15)/10))));
 const terminals=new Set(parts.flatMap(ends).concat(wires.flat()).map(k=>node(...xy(k)))),blocked=new Set(),used=new Map();
 for(let n=0;n<W*H;n++){let [x,y]=pos(n);if(parts.some(p=>{let [cx,cy]=xy(key(p.x,p.y));return (Math.abs(x-cx)<=40&&y>=cy-34&&y<=cy+20)||(y===cy&&Math.abs(x-cx)<50)}))blocked.add(n)}
 function reserve(path,map){for(let j=1;j<path.length;j++){let u=path[j-1],v=path[j],d=v-u===1?0:v-u===-1?1:v-u===W?2:3;map.set(u,(map.get(u)||0)|bits[d]);map.set(v,(map.get(v)||0)|bits[d^1])}}
 function find(start,end,map,avoid=new Set()){
 if(start===end)return [start];let dist=new Float64Array(W*H*5).fill(Infinity),prev=new Int32Array(W*H*5).fill(-1),heap=[],target=pos(end),heur=n=>{let [x,y]=pos(n);return (Math.abs(x-target[0])+Math.abs(y-target[1]))/10};
 function push(s,f){let i=heap.length;heap.push([s,f]);while(i){let p=(i-1)>>1;if(heap[p][1]<=f)break;heap[i]=heap[p];i=p;heap[i]=[s,f]}}
 function pop(){let top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let l=i*2+1,r=l+1;if(l>=heap.length)break;let c=r<heap.length&&heap[r][1]<heap[l][1]?r:l;if(heap[i][1]<=heap[c][1])break;[heap[i],heap[c]]=[heap[c],heap[i]];i=c}}return top}
 let initial=start*5+4,final=-1;dist[initial]=0;push(initial,heur(start));
 while(heap.length){let [s,f]=pop(),u=Math.floor(s/5),incoming=s%5;if(f>dist[s]+heur(u)+1e-8)continue;if(u===end){final=s;break}let mask=map.get(u)||0;
 for(let d=0;d<4;d++){if(incoming<4&&d===(incoming^1)||mask&bits[d])continue;
 if(mask&&u!==start&&!(((mask===3&&d>=2)||(mask===12&&d<2))&&d===incoming))continue;
 let x=u%W+dirs[d][0],y=Math.floor(u/W)+dirs[d][1];if(x<0||x>=W||y<0||y>=H)continue;let v=id(x,y),m=map.get(v)||0;
 if(v!==end&&(blocked.has(v)||terminals.has(v)||avoid.has(v)))continue;
 if(m&bits[d^1])continue;if(m&&v!==end&&!((m===3&&d>=2)||(m===12&&d<2)))continue;
 let next=v*5+d,cost=dist[s]+1+(incoming<4&&incoming!==d?2.2:0)+(m&&v!==end?24:0);
 if(cost<dist[next]){dist[next]=cost;prev[next]=s;push(next,cost+heur(v))}
 }}
 if(final<0)return null;let path=[];for(let s=final;s>=0;s=prev[s])path.push(Math.floor(s/5));return path.reverse()
 }
 function compress(path){let p=path.map(pos);return p.filter((a,i)=>i===0||i===p.length-1||!((p[i-1][0]===a[0]&&a[0]===p[i+1][0])||(p[i-1][1]===a[1]&&a[1]===p[i+1][1])))}
 return wires.map((w,i)=>{let a=node(...xy(w[0])),b=node(...xy(w[1])),path=null,mid=bends.get(w);
 if(mid){let m=node(...mid);if(m!==a&&m!==b&&!blocked.has(m)&&!terminals.has(m)&&!used.has(m)){let first=find(a,m,used,new Set([b]));if(first){let temp=new Map(used);reserve(first,temp);let second=find(m,b,temp,new Set(first.slice(0,-1)));if(second)path=first.concat(second.slice(1))}}}
 if(!path)path=find(a,b,used);
 if(path){reserve(path,used);return {w,i,pts:compress(path),fallback:false}}
 let [x,y]=xy(w[0]),[X,Y]=xy(w[1]);return {w,i,pts:[[x,y],[x,Y],[X,Y]],fallback:true}
 })
}

let controlBatteries=[],controlResistors=[],controlExtraKey='';
function batteryControls(){
  let list=parts.filter(p=>p.t==='Battery');
  if(list.length===controlBatteries.length&&list.every((p,i)=>p===controlBatteries[i])){
    list.forEach((p,i)=>{let bEl=$('battery-emf-'+(i+1));if(bEl&&Number(bEl.value)!==p.emf){bEl.value=p.emf;let out=bEl.previousElementSibling?.querySelector('output');if(out)out.textContent=p.emf+' V'}});
    return;
  }
  controlBatteries=list;
  let box=$('batteryControls');box.replaceChildren();
  list.forEach((p,i)=>{
    p.emf??=6;p.polarity??=1;
    let row=document.createElement('div'),label=document.createElement('label'),range=document.createElement('input'),value=document.createElement('output'),flip=document.createElement('button');
    range.id='battery-emf-'+(i+1);label.htmlFor=range.id;label.textContent='Battery '+(i+1)+' EMF (V) ';value.textContent=p.emf+' V';label.append(value);
    range.type='range';range.min='0';range.max='24';range.step='any';range.value=p.emf;range.setAttribute('aria-label','Battery '+(i+1)+' EMF (V)');
    flip.type='button';flip.textContent='Reverse polarity';
    range.addEventListener('input',()=>{if(!sliderDirty){pushUndo();sliderDirty=true}p.emf=Number(range.value);value.textContent=p.emf+' V';draw()});
    range.addEventListener('change',()=>{sliderDirty=false});
    flip.onclick=()=>{pushUndo();p.polarity*=-1;draw()};
    row.append(label,range,flip);box.append(row);
  });
}
function resistorControls(){
  let list=parts.filter(p=>p.t==='Resistor');
  if(list.length===controlResistors.length&&list.every((p,i)=>p===controlResistors[i])){
    list.forEach((p,i)=>{let rEl=$('resistor-r-'+(i+1));if(rEl&&Number(rEl.value)!==p.r){rEl.value=p.r;let out=rEl.previousElementSibling?.querySelector('output');if(out)out.textContent=p.r+' Ω'}});
    return;
  }
  controlResistors=list;
  let box=$('resistorControls');box.replaceChildren();
  list.forEach((p,i)=>{
    p.r??=defaultR();
    let row=document.createElement('div'),label=document.createElement('label'),range=document.createElement('input'),value=document.createElement('output');
    range.id='resistor-r-'+(i+1);label.htmlFor=range.id;label.textContent='Resistor R'+(i+1)+' (Ω) ';value.textContent=p.r+' Ω';label.append(value);
    range.type='range';range.min='2';range.max='30';range.step='any';range.value=p.r;range.setAttribute('aria-label','Resistor R'+(i+1)+' (Ω)');
    range.addEventListener('input',()=>{if(!sliderDirty){pushUndo();sliderDirty=true}p.r=Number(range.value);value.textContent=p.r+' Ω';draw()});
    range.addEventListener('change',()=>{sliderDirty=false});
    row.append(label,range);box.append(row);
  });
}
function extraControls(){
  let switches=parts.filter(p=>p.t==='Switch');
  let leds=parts.filter(p=>p.t==='LED');
  let buzzers=parts.filter(p=>p.t==='Buzzer');
  let fuses=parts.filter(p=>p.t==='Fuse');
  let sig=[
    switches.map(p=>p.closed!==false?'1':'0').join(''),
    leds.map(p=>p.polarity===-1?'-':'+').join(''),
    String(buzzers.length),
    fuses.map(p=>(p.blown?'B':'I')+':'+(p.rating??1)).join(','),
    buzzerSoundEnabled?'S1':'S0'
  ].join('|');
  if(sig===controlExtraKey)return;
  controlExtraKey=sig;
  let box=$('extraControls');box.replaceChildren();
  switches.forEach((p,i)=>{
    let row=document.createElement('div'),btn=document.createElement('button');
    btn.type='button';btn.id='switch-toggle-'+(i+1);
    let closed=p.closed!==false;
    btn.textContent='Switch '+(i+1)+': '+(closed?'Open switch':'Close switch');
    btn.onclick=()=>{pushUndo();p.closed=!(p.closed!==false);draw()};
    row.append(btn);box.append(row);
  });
  leds.forEach((p,i)=>{
    let row=document.createElement('div'),btn=document.createElement('button');
    btn.type='button';btn.id='led-flip-'+(i+1);
    btn.textContent='LED '+(i+1)+': Reverse polarity';
    btn.onclick=()=>{pushUndo();p.polarity=(p.polarity===-1?1:-1);draw()};
    row.append(btn);box.append(row);
  });
  if(buzzers.length){
    let row=document.createElement('div'),btn=document.createElement('button');
    btn.type='button';btn.id='buzzerAudioToggle';
    btn.setAttribute('aria-pressed',String(buzzerSoundEnabled));
    btn.textContent=buzzerSoundEnabled?'Buzzer sound: On (mute)':'Buzzer sound: Muted (enable)';
    btn.onclick=()=>{buzzerSoundEnabled=!buzzerSoundEnabled;controlExtraKey='';extraControls();syncBuzzerAudio()};
    row.append(btn);box.append(row);
  }
  fuses.forEach((p,i)=>{
    p.rating??=1.0;
    let row=document.createElement('div'),label=document.createElement('label'),range=document.createElement('input'),value=document.createElement('output'),rep=document.createElement('button');
    range.id='fuse-rating-'+(i+1);label.htmlFor=range.id;label.textContent='Fuse F'+(i+1)+' rating (A) ';value.textContent=Number(p.rating).toFixed(1)+' A';label.append(value);
    range.type='range';range.min='0.1';range.max='5';range.step='0.1';range.value=p.rating;range.setAttribute('aria-label','Fuse F'+(i+1)+' rating (A)');
    range.addEventListener('input',()=>{if(!sliderDirty){pushUndo();sliderDirty=true}p.rating=Number(range.value);value.textContent=p.rating.toFixed(1)+' A';draw()});
    range.addEventListener('change',()=>{sliderDirty=false});
    rep.type='button';rep.id='fuse-replace-'+(i+1);
    rep.textContent=p.blown?'Replace blown fuse F'+(i+1):'Reset fuse F'+(i+1);
    rep.disabled=!p.blown&&!(p.dose>0);
    rep.onclick=()=>{pushUndo();p.blown=false;p.dose=0;draw()};
    row.append(label,range,rep);box.append(row);
  });
}

function fmtCurrent(a){return Math.abs(a)<0.1&&Math.abs(a)>=1e-4?(Math.abs(a)*1000).toFixed(1)+' mA':Math.abs(a).toFixed(3)+' A'}

function draw(){
  batteryControls();resistorControls();
  if(!wires.includes(selectedWire))selectedWire=null;
  if(!parts.includes(selectedPart))selectedPart=null;
  svg.innerHTML='';
  lastSolve=solve();
  extraControls();
  let {msg,read,partStates}=lastSolve;
  for(let y=0;y<=5;y++)for(let x=0;x<=12;x++){let [a,b]=xy(key(x,y));el('circle',{cx:a,cy:b,r:2,fill:'#b2cbc7'})}
  let routes=routeWires(parts,wires,bends);
  lastRoutes=routes;
  let segments=routes.flatMap(({w,i,pts,fallback})=>pts.slice(1).map((p,j)=>({x:pts[j][0],y:pts[j][1],X:p[0],Y:p[1],i,w,fallback})).filter(q=>q.x!==q.X||q.y!==q.Y));
  for(let q of segments){
    el('line',{x1:q.x,y1:q.y,x2:q.X,y2:q.Y,stroke:q.fallback?'#a52c68':'#147d78','stroke-width':4,'stroke-dasharray':q.fallback?'5 4':'none','pointer-events':'none'});
    let hit=el('line',{x1:q.x,y1:q.y,x2:q.X,y2:q.Y,stroke:'transparent','stroke-width':18,'data-wire':q.i,cursor:mode==='erase'?'pointer':'move'});
    hit.onclick=e=>{e.stopPropagation();if(mode==='erase'){removeWire(q.w);return}selectedWire=q.w;selectedPart=null;draw()};
  }
  for(let v of segments.filter(q=>q.x===q.X))for(let h of segments.filter(q=>q.y===q.Y)){
    let x=v.x,y=h.y;
    if(v.fallback||h.fallback||v.i===h.i||x<=Math.min(h.x,h.X)||x>=Math.max(h.x,h.X)||y<=Math.min(v.y,v.Y)||y>=Math.max(v.y,v.Y))continue;
    el('line',{x1:x,y1:y-8,x2:x,y2:y+8,stroke:'#eef5f4','stroke-width':8,'pointer-events':'none'});
    el('path',{d:'M'+x+' '+(y-8)+' Q'+(x+14)+' '+y+' '+x+' '+(y+8),fill:'none',stroke:'#147d78','stroke-width':3,'pointer-events':'none'});
  }
  if(selectedWire){
    for(let q of segments.filter(q=>q.w===selectedWire)){
      el('line',{x1:q.x,y1:q.y,x2:q.X,y2:q.Y,stroke:'#fff','stroke-width':9,'pointer-events':'none'});
      el('line',{x1:q.x,y1:q.y,x2:q.X,y2:q.Y,stroke:'#c05b13','stroke-width':5,'stroke-dasharray':'9 4','pointer-events':'none'});
    }
  }
  let counts={Battery:0,Resistor:0,Switch:0,Lamp:0,LED:0,Buzzer:0,Fuse:0,Ammeter:0,Voltmeter:0};
  parts.forEach((p,i)=>{
    let [x,y]=xy(key(p.x,p.y));
    let st=partStates[i]||{};
    counts[p.t]=(counts[p.t]||0)+1;
    let num=counts[p.t];
    let g=el('g',{'data-part':i,'data-type':p.t,'data-selected':p===selectedPart?'true':'false',cursor:mode==='erase'?'pointer':'move'});
    function child(tag,a,t){return el(tag,a,t,g)}
    if(p.t==='Battery'){
      child('rect',{x:x-40,y:y-22,width:80,height:44,fill:'transparent','pointer-events':'all'});
      child('line',{x1:x-50,y1:y,x2:x-21,y2:y,stroke:'#245b60','stroke-width':3});
      child('line',{x1:x+21,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      for(let j=0;j<4;j++){let xx=x-21+j*14,long=(j%2===1)===(p.polarity!==-1),half=long?17:9;child('line',{x1:xx,y1:y-half,x2:xx,y2:y+half,stroke:'#245b60','stroke-width':long?2.5:4,'stroke-linecap':'square'})}
      child('text',{x,y:y-23,'text-anchor':'middle',fill:'#173b40','font-size':12},'B'+num+': '+(p.emf??6)+' V');
    }else if(p.t==='Switch'){
      let closed=p.closed!==false;
      child('rect',{x:x-36,y:y-22,width:72,height:44,fill:'transparent','pointer-events':'all'});
      child('line',{x1:x-50,y1:y,x2:x-18,y2:y,stroke:'#245b60','stroke-width':3});
      child('line',{x1:x+18,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      child('circle',{cx:x-18,cy:y,r:4,fill:'#fff',stroke:'#245b60','stroke-width':2.2});
      child('circle',{cx:x+18,cy:y,r:4,fill:'#fff',stroke:'#245b60','stroke-width':2.2});
      child('line',{x1:x-16,y1:y,x2:closed?x+16:x+14,y2:closed?y:y-16,stroke:closed?'#147d78':'#b45309','stroke-width':3.2,'stroke-linecap':'round'});
      child('text',{x,y:y-23,'text-anchor':'middle',fill:'#173b40','font-size':12},'S'+num+': '+(closed?'Closed':'Open'));
    }else if(p.t==='Lamp'){
      let br=st.brightness||0;
      child('rect',{x:x-38,y:y-22,width:76,height:44,fill:'transparent','pointer-events':'all'});
      if(br>0.01){
        child('circle',{cx:x,cy:y,r:20+13*br,fill:'#f59e0b',opacity:(0.14+0.46*br).toFixed(2),'pointer-events':'none'});
      }
      child('line',{x1:x-50,y1:y,x2:x-18,y2:y,stroke:'#245b60','stroke-width':3});
      child('line',{x1:x+18,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      child('circle',{cx:x,cy:y,r:18,fill:br>0.01?'#fef08a':'#fff',stroke:'#245b60','stroke-width':2.2});
      child('line',{x1:x-12,y1:y-12,x2:x+12,y2:y+12,stroke:br>0.01?'#b45309':'#245b60','stroke-width':2});
      child('line',{x1:x-12,y1:y+12,x2:x+12,y2:y-12,stroke:br>0.01?'#b45309':'#245b60','stroke-width':2});
      let pw=st.powerW||0;
      child('text',{x,y:y-23,'text-anchor':'middle',fill:'#173b40','font-size':12},'L'+num+': '+(pw>1e-3?pw.toFixed(2)+' W':'Off'));
    }else if(p.t==='LED'){
      let pol=p.polarity===-1?-1:1;
      let br=st.brightness||0;
      child('rect',{x:x-38,y:y-22,width:76,height:44,fill:'transparent','pointer-events':'all'});
      if(br>0.01){
        child('circle',{cx:x,cy:y,r:18+12*br,fill:'#ef4444',opacity:(0.15+0.48*br).toFixed(2),'pointer-events':'none'});
      }
      child('line',{x1:x-50,y1:y,x2:x-14,y2:y,stroke:'#245b60','stroke-width':3});
      child('line',{x1:x+14,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      let tri=pol===1?`${x-13},${y-12} ${x-13},${y+12} ${x+12},${y}`:`${x+13},${y-12} ${x+13},${y+12} ${x-12},${y}`;
      child('polygon',{points:tri,fill:br>0.01?'#ef4444':'#fff',stroke:'#245b60','stroke-width':2});
      let barX=pol===1?x+13:x-13;
      child('line',{x1:barX,y1:y-13,x2:barX,y2:y+13,stroke:'#245b60','stroke-width':2.5});
      child('text',{x:pol===1?x-24:x+24,y:y-7,'text-anchor':'middle',fill:'#35565a','font-size':10,'font-weight':700},'+');
      if(br>0.01){
        child('line',{x1:x+4,y1:y-15,x2:x+12,y2:y-22,stroke:'#dc2626','stroke-width':2,'stroke-linecap':'round'});
        child('line',{x1:x+11,y1:y-12,x2:x+19,y2:y-19,stroke:'#dc2626','stroke-width':2,'stroke-linecap':'round'});
      }
      let txt=st.active?fmtCurrent(st.forwardCurrentA||0):st.reverseBiased?'Blocked':'Off';
      child('text',{x,y:y-23,'text-anchor':'middle',fill:'#173b40','font-size':12},'LED'+num+': '+txt);
    }else if(p.t==='Buzzer'){
      let on=!!st.active;
      child('rect',{x:x-38,y:y-22,width:76,height:44,fill:'transparent','pointer-events':'all'});
      child('line',{x1:x-50,y1:y,x2:x-18,y2:y,stroke:'#245b60','stroke-width':3});
      child('line',{x1:x+18,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      child('path',{d:`M${x-18} ${y+6} L${x+18} ${y+6} A18 18 0 0 0 ${x-18} ${y+6} Z`,fill:on?'#fde68a':'#fff',stroke:'#245b60','stroke-width':2.2});
      if(on){
        child('path',{d:`M${x-10} ${y-15} Q${x} ${y-22} ${x+10} ${y-15}`,fill:'none',stroke:'#c05b13','stroke-width':2,'stroke-linecap':'round'});
        child('path',{d:`M${x-15} ${y-19} Q${x} ${y-28} ${x+15} ${y-19}`,fill:'none',stroke:'#c05b13','stroke-width':1.8,'stroke-linecap':'round'});
      }
      child('text',{x,y:y-27,'text-anchor':'middle',fill:'#173b40','font-size':12},'BZ'+num+': '+(on?'ON':'Off'));
    }else if(p.t==='Fuse'){
      let blown=!!p.blown,dose=Math.min(1,Math.max(0,p.dose||0));
      child('rect',{x:x-38,y:y-22,width:76,height:44,fill:'transparent','pointer-events':'all'});
      child('line',{x1:x-50,y1:y,x2:x-24,y2:y,stroke:'#245b60','stroke-width':3});
      child('line',{x1:x+24,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      child('rect',{x:x-24,y:y-11,width:48,height:22,rx:4,fill:blown?'#fee2e2':'#fff',stroke:blown?'#b91c1c':'#245b60','stroke-width':2});
      if(blown){
        child('line',{x1:x-24,y1:y,x2:x-7,y2:y-3,stroke:'#b91c1c','stroke-width':2.2});
        child('line',{x1:x+7,y1:y+3,x2:x+24,y2:y,stroke:'#b91c1c','stroke-width':2.2});
      }else{
        child('line',{x1:x-24,y1:y,x2:x+24,y2:y,stroke:'#245b60','stroke-width':2.2});
        if(dose>0.01){
          child('rect',{x:x-22,y:y+7,width:44*dose,height:3,fill:'#dc2626'});
        }
      }
      child('text',{x,y:y-23,'text-anchor':'middle',fill:blown?'#b91c1c':'#173b40','font-size':12},'F'+num+': '+(blown?'BLOWN':Number(p.rating??1).toFixed(1)+' A'));
    }else{
      let label=p.t==='Resistor'?('R'+num+' '+(p.r??defaultR())+'Ω'):({Ammeter:'A',Voltmeter:'V'})[p.t];
      child('line',{x1:x-50,y1:y,x2:x+50,y2:y,stroke:'#245b60','stroke-width':3});
      child('rect',{x:x-34,y:y-17,width:68,height:34,rx:5,fill:'#fff',stroke:'#245b60','stroke-width':2});
      child('text',{x,y:y+5,'text-anchor':'middle',fill:'#173b40','font-size':12},label);
      if(read[i]!==undefined)child('text',{x,y:y-23,'text-anchor':'middle',fill:'#173b40','font-size':12},Math.abs(read[i]).toFixed(3)+(p.t==='Voltmeter'?' V':' A'));
    }
    if(p===selectedPart){
      let box=p.t==='Battery'?{x:x-42,y:y-22,width:84,height:44,rx:6}:{x:x-38,y:y-21,width:76,height:42,rx:7};
      child('rect',{...box,fill:'none',stroke:'#c05b13','stroke-width':2.5,'stroke-dasharray':'6 3','pointer-events':'none'});
    }
    g.onclick=e=>{e.stopPropagation();if(mode==='erase'){removePart(p);return}selectedPart=p;selectedWire=null;draw()};
  });
  flowLayer=el('g',{id:'flowLayer','pointer-events':'none'});
  for(let k of new Set(parts.flatMap(ends).concat(wires.flat()))){
    let [x,y]=xy(k),e=el('circle',{cx:x,cy:y,r:8,fill:pending===k?'#d18a27':wires.filter(w=>w.includes(k)).length>0?'#147d78':'white',stroke:'#147d78','stroke-width':3,style:'cursor:pointer'});
    if(selectedWire?.includes(k)){el('circle',{cx:x,cy:y,r:13,fill:'none',stroke:'#c05b13','stroke-width':3,'pointer-events':'none'})}
    e.setAttribute('tabindex','0');e.setAttribute('data-terminal',k);e.setAttribute('role','button');e.setAttribute('aria-label','Terminal '+k);
    e.onclick=ev=>{if(mode!=='erase'){ev.stopPropagation();terminal(k)}};
    e.onkeydown=ev=>{if(mode!=='erase'&&['Enter',' '].includes(ev.key)){ev.preventDefault();terminal(k)}};
  }
  $('hint').textContent=mode==='erase'?'Click any component or wire to remove it. Click Remove item again to finish.':types.includes(mode)?'Click a grid point to place '+mode+', or drag it directly from Components.':pending?'Select a second terminal to connect the wire.':(selectedPart||selectedWire)?'Item selected. Edit its value above, press Delete or Backspace to remove, drag to move, or press Ctrl+Z to undo.':'Click two terminals to connect a wire, click a switch to open or close it, click a component to edit its value, or drag to move.';
  $('result').textContent=msg+(routes.some(r=>r.fallback)?' · Dashed purple route: crowded layout. Move components to clear the route.':'');
  updateFlowUi();renderFlowParticles();syncFlowLoop();syncFuseTimer();syncBuzzerAudio();updatePartEditor();
}

function updatePartEditor(){
  let box=$('partEditor');
  if(!box)return;
  let p=selectedPart;
  if(!p||mode==='erase'||!['Battery','Resistor','Fuse','LED'].includes(p.t)){
    box.hidden=true;editorPart=null;editorStateKey='';inlineDirty=false;return;
  }
  let [cx,cy]=xy(key(p.x,p.y));
  let leftPct=Math.max(15,Math.min(85,(cx/720)*100));
  let flipBelow=cy<=80;
  let topPct=flipBelow?((cy+30)/360)*100:((cy-36)/360)*100;
  box.style.left=leftPct.toFixed(2)+'%';
  box.style.top=topPct.toFixed(2)+'%';
  box.style.transform=flipBelow?'translate(-50%, 0)':'translate(-50%, -100%)';
  box.hidden=false;

  let sameList=parts.filter(q=>q.t===p.t);
  let num=sameList.indexOf(p)+1;
  let curStateKey=p.t+':'+num+':'+(p.t==='Fuse'?String(!!p.blown):'');
  let activeInput=$('inlinePartValue');
  if(p===editorPart&&curStateKey===editorStateKey){
    if(activeInput&&document.activeElement!==activeInput){
      let val=p.t==='Battery'?(p.emf??6):p.t==='Resistor'?(p.r??defaultR()):p.t==='Fuse'?Number(p.rating??1):'';
      if(String(activeInput.value)!==String(val))activeInput.value=val;
    }
    return;
  }
  editorPart=p;editorStateKey=curStateKey;inlineDirty=false;
  box.replaceChildren();

  if(p.t==='Battery'||p.t==='Resistor'||p.t==='Fuse'){
    let lbl=document.createElement('label');
    let inp=document.createElement('input');
    inp.id='inlinePartValue';inp.type='number';
    let unit='';
    if(p.t==='Battery'){
      lbl.textContent='B'+num+' ';unit='V';
      inp.min='0';inp.max='24';inp.step='0.5';inp.value=p.emf??6;
      inp.setAttribute('aria-label','Battery '+num+' voltage (V)');
    }else if(p.t==='Resistor'){
      lbl.textContent='R'+num+' ';unit='Ω';
      inp.min='2';inp.max='30';inp.step='1';inp.value=p.r??defaultR();
      inp.setAttribute('aria-label','Resistor R'+num+' resistance (ohms)');
    }else{
      lbl.textContent='F'+num+' ';unit='A';
      inp.min='0.1';inp.max='5';inp.step='0.1';inp.value=Number(p.rating??1);
      inp.setAttribute('aria-label','Fuse F'+num+' rating (A)');
    }
    inp.addEventListener('input',()=>{
      let v=Number(inp.value);
      if(!Number.isFinite(v))return;
      let lo=Number(inp.min),hi=Number(inp.max);
      if(v<lo||v>hi)return;
      if(!inlineDirty){pushUndo();inlineDirty=true}
      if(p.t==='Battery')p.emf=v;
      else if(p.t==='Resistor')p.r=v;
      else p.rating=v;
      draw();
    });
    inp.addEventListener('change',()=>{inlineDirty=false});
    inp.addEventListener('keydown',ev=>{if(ev.key==='Escape'){selectedPart=null;draw()}});
    lbl.append(inp,document.createTextNode(' '+unit));
    box.append(lbl);
  }
  if(p.t==='Battery'||p.t==='LED'){
    let flip=document.createElement('button');
    flip.type='button';flip.id='inlinePartFlip';flip.textContent='Flip ±';
    flip.onclick=e=>{e.stopPropagation();pushUndo();p.polarity=(p.polarity===-1?1:-1);draw()};
    box.append(flip);
  }
  if(p.t==='Fuse'&&p.blown){
    let rep=document.createElement('button');
    rep.type='button';rep.id='inlineFuseReplace';rep.textContent='Replace';
    rep.onclick=e=>{e.stopPropagation();pushUndo();p.blown=false;p.dose=0;draw()};
    box.append(rep);
  }
}

function raw(e){let p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
svg.addEventListener('pointerdown',e=>{
  if(mode==='erase'||types.includes(mode)||e.button!==0||e.target.closest('[data-terminal]'))return;
  let part=e.target.closest('[data-part]'),wire=e.target.closest('[data-wire]');
  if(part){let p=parts[+part.dataset.part];selectedPart=p;selectedWire=null;gesture={p,old:ends(p),start:raw(e),x:p.x,y:p.y,before:snapshotState(),changed:false,moved:false};draw()}
  else if(wire){let w=wires[+wire.dataset.wire];selectedWire=w;selectedPart=null;gesture={w,start:raw(e),mid:[raw(e).x,raw(e).y],before:snapshotState(),changed:false,moved:false};draw()}
  else{if(selectedPart||selectedWire){selectedPart=null;selectedWire=null;draw()}return}
  svg.setPointerCapture(e.pointerId);e.preventDefault();
});
svg.addEventListener('pointermove',e=>{
  if(!gesture)return;
  let g=gesture,pos=raw(e);
  if(Math.hypot(pos.x-g.start.x,pos.y-g.start.y)>5)g.moved=true;
  if(g.p){
    let x=Math.max(1,Math.min(11,g.x+Math.round((pos.x-g.start.x)/50))),y=Math.max(0,Math.min(5,g.y+Math.round((pos.y-g.start.y)/50)));
    if(parts.some(p=>p!==g.p&&p.y===y&&Math.abs(p.x-x)<=2))return;
    let old=ends(g.p);if(g.p.x===x&&g.p.y===y)return;
    let shared=old.map(k=>parts.some(p=>p!==g.p&&ends(p).includes(k)));
    let next=ends({x,y});
    let occupied=new Set(parts.filter(p=>p!==g.p).flatMap(ends).concat(wires.flat().filter(k=>!old.includes(k))));
    if(next.some(k=>occupied.has(k)))return;
    if(!g.changed){pushUndo(g.before);g.changed=true}
    g.moved=true;
    g.p.x=x;g.p.y=y;
    for(let w of wires)for(let j=0;j<2;j++){let i=old.indexOf(w[j]);if(i>=0&&!shared[i])w[j]=next[i]}
    for(let i=0;i<2;i++)if(shared[i]&&old[i]!==next[i])wires.push([old[i],next[i]]);
  }else{
    if(!g.changed){pushUndo(g.before);g.changed=true}
    g.moved=true;
    bends.set(g.w,[Math.max(10,Math.min(710,g.mid[0]+pos.x-g.start.x)),Math.max(15,Math.min(345,g.mid[1]+pos.y-g.start.y))]);
  }
  draw();
});
svg.addEventListener('pointerup',()=>{
  let g=gesture;gesture=null;
  if(g&&g.p&&g.p.t==='Switch'&&!g.moved&&!g.changed&&mode!=='erase'){
    pushUndo();g.p.closed=!(g.p.closed!==false);draw();
  }
});
for(let ev of ['pointercancel','lostpointercapture'])svg.addEventListener(ev,()=>gesture=null);
$('resistance').addEventListener('input',()=>{if(!sliderDirty){pushUndo();sliderDirty=true}let r=defaultR();parts.forEach(p=>{if(p.t==='Resistor')p.r=r});draw()});
$('resistance').addEventListener('change',()=>{sliderDirty=false});
document.addEventListener('keydown',e=>{
  if(isTextInput(e.target))return;
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='z'){if(undoStack.length){e.preventDefault();undo()}}
  else if((e.key==='Backspace'||e.key==='Delete')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){if(selectedPart||selectedWire){e.preventDefault();removeSelected()}}
});
updateUndoUi();
draw();
