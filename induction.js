

const $=window.OSCUtils.$,n=window.OSCUtils.number,NS='http://www.w3.org/2000/svg',svg=$('apparatus'),mag=$('magnet'),viz3d=$('viz3d');
const rates=[.0625,.125,.25,.5,1,2];let rate=0.5,simNow=0,frozen=false,startingX=-1;let x=-1,active=false,drag=false,grab=0,recording=false,origin=0,points=[],lastFrame=performance.now(),lastMotion=0,lastSample=0,velocity=0,emf=0,peak=0,manualSamples=[];
let mode3d=true,camPreset='iso',camYaw=window.OSCInduction3D.PRESETS.iso.yaw,camPitch=window.OSCInduction3D.PRESETS.iso.pitch,camDistance=window.OSCInduction3D.PRESETS.iso.distance,camFocal=window.OSCInduction3D.PRESETS.iso.focal;
let orbitDrag=false,orbitStartX=0,orbitStartY=0,orbitBaseYaw=0,orbitBasePitch=0;
let drag3dMagnet=false,drag3dLastX=0,render3dCount=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function make(parent,tag,a,t){let e=document.createElementNS(NS,tag);for(let k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;parent.appendChild(e);return e}
for(let j=0;j<9;j++)make($('coil'),'ellipse',{cx:328+j*8,cy:112,rx:11,ry:48});
function voltage(p,v){return window.OSCModels.inducedVoltage(n('turns'),n('strength'),p,v)}
function start(now){if(!recording){recording=true;origin=now;points=[];peak=0;lastSample=now;points.push([0,0]);}}
function sample(now,value,force=false){if(!recording)return;if(!force&&now-lastSample<30)return;let t=(now-origin)/1000;points.push([t,value]);lastSample=now;peak=Math.max(peak,Math.abs(value));if(points.length>12000)points=points.slice(-12000);}
function nice(v){let power=Math.pow(10,Math.floor(Math.log10(Math.max(v,0.001)))),a=v/power;return (a<=1?1:a<=2?2:a<=5?5:10)*power}
function drawGraph(){const a=$('axes');a.replaceChildren();let left=77,right=690,top=23,bottom=282,span=right-left,height=bottom-top;
let end=points.length?Math.max(5,Math.ceil(points[points.length-1][0]/5)*5):5;let begin=Math.max(0,end-30),Y=n('emfScale'),X=t=>left+(t-begin)/(end-begin)*span,py=v=>(top+bottom)/2-v/Y*height/2;
for(let j=-2;j<=2;j++){let v=j*Y/2,y=py(v);make(a,'line',{x1:left,y1:y,x2:right,y2:y,stroke:j===0?'#245b60':'#cbded9','stroke-width':j===0?1.5:1});make(a,'text',{x:left-9,y:y+5,'text-anchor':'end','font-size':14,fill:'#173b40'},scientificDisplay(v,4))}
for(let j=0;j<=5;j++){let t=begin+(end-begin)*j/5,px=X(t);make(a,'line',{x1:px,y1:top,x2:px,y2:bottom,stroke:'#cbded9'});make(a,'text',{x:px,y:303,'text-anchor':'middle','font-size':14,fill:'#173b40'},Number(t.toFixed(1)).toString())}
make(a,'path',{d:'M'+left+' '+top+'V'+bottom+'H'+right,fill:'none',stroke:'#245b60','stroke-width':2});make(a,'text',{x:12,y:14,class:'emf-axis-title','font-size':14,fill:'#173b40'},'EMF (V)');make(a,'text',{x:380,y:328,'text-anchor':'middle','font-size':15,fill:'#173b40'},'Elapsed time (s)');
let visible=points.filter(p=>p[0]>=begin&&p[0]<=end);let visPeak=visible.reduce((m,p)=>Math.max(m,Math.abs(p[1])),Math.abs(emf));let overY=visPeak>Y;$('trace').setAttribute('d',visible.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(2)+' '+py(p[1]).toFixed(2)).join(' '));if(overY){make(a,'rect',{x:365,y:28,width:318,height:24,fill:'#fff4e5',stroke:'#b56b25','stroke-width':1.5,rx:4});make(a,'text',{x:524,y:44,'text-anchor':'middle',fill:'#865117','font-size':12,'font-weight':700,'data-out-of-range':'true'},'Signal ('+visPeak.toFixed(3)+' V) exceeds ±'+Y+' V scale')}$('empty').style.display=recording?'none':'block';
}
function syncViewButtons(){
  $('view3d').setAttribute('aria-pressed',String(mode3d));
  $('view2d').setAttribute('aria-pressed',String(!mode3d));
  viz3d.hidden=!mode3d;
  viz3d.style.display=mode3d?'block':'none';
  $('viz3dHint').hidden=!mode3d;
  $('camGroup').hidden=!mode3d;
  $('overlayBar').hidden=!mode3d;
  svg.hidden=mode3d;
  svg.style.display=mode3d?'none':'block';
  for(const [id,key] of [['camIso','iso'],['camSide','side'],['camEnd','end']]){
    $(id).setAttribute('aria-pressed',String(camPreset===key));
  }
}
function draw3d(){
  if(!mode3d||!window.OSCInduction3D)return;
  render3dCount++;
  window.OSCInduction3D.render(viz3d,{
    turns:n('turns'),
    strength:n('strength'),
    x,
    velocity,
    showLenz:$('showLenz').checked,
    preset:camPreset,
    yaw:camYaw,
    pitch:camPitch,
    distance:camDistance,
    focal:camFocal
  });
}
function applyPreset(key){
  if(typeof indOrbit!=='undefined'&&indOrbit)indOrbit.cancel();
  const p=window.OSCInduction3D.PRESETS[key]||window.OSCInduction3D.PRESETS.iso;
  camPreset=key;camYaw=p.yaw;camPitch=p.pitch;camDistance=p.distance;camFocal=p.focal;
  syncViewButtons();draw3d();
}
function setText(id,val){const e=$(id);if(e.textContent!==val)e.textContent=val}
function draw(){ setText('rateLabel','Playback: '+rate+'×');$('slower').disabled=rate===rates[0];$('faster').disabled=rate===rates.at(-1);setText('freeze',frozen?'Resume playback':'Pause playback');mag.setAttribute('transform','translate('+(360+120*x)+' 0)');mag.setAttribute('aria-valuenow',x.toFixed(2));$('pos').value=x;setText('poso',x.toFixed(2)+' m');setText('turnso',String(n('turns')));setText('strengtho',n('strength').toFixed(1)+'×');setText('speedo',n('speed')+' m/s');setText('liveMeter','EMF: '+emf.toFixed(3)+' V');let yLim=n('emfScale'),peakOut=Math.max(peak,Math.abs(emf))>yLim;setText('result','Induced EMF: '+emf.toFixed(3)+' V · Actual velocity: '+velocity.toFixed(2)+' m/s'+(peakOut?' · Signal exceeds ±'+yLim+' V scale; increase EMF scale.':''));setText('run',active?'Pause magnet':'Move magnet');draw3d();drawGraph()}
function move(next,now,v){next=clamp(next,-2,2);if(Math.abs(next-x)<1e-7)return;start(now);x=next;velocity=v;emf=voltage(x,v);lastMotion=now;sample(now,emf);draw()}
function stop(now){velocity=0;emf=0;if(recording)sample(now,0,true);draw()}
function local(e){let p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse()).x}
function local3d(e){let p=viz3d.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(viz3d.getScreenCTM().inverse())}
let drag2dPid=null;
mag.addEventListener('pointerdown',e=>{
  if(mode3d||drag)return;
  if(e.isPrimary===false)return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  active=false;frozen=false;drag=true;drag2dPid=e.pointerId;grab=local(e)-(360+120*x);
  manualSamples=[[performance.now(),x]];
  if(mag.setPointerCapture){try{mag.setPointerCapture(e.pointerId)}catch(_){}}
  mag.style.cursor='grabbing';stop(simNow);e.preventDefault();
});
mag.addEventListener('pointermove',e=>{
  if(!drag||drag3dMagnet||e.pointerId!==drag2dPid)return;
  let now=performance.now(),next=clamp((local(e)-grab-360)/120,-2,2);
  manualSamples.push([now,next]);
  while(manualSamples.length>2&&now-manualSamples[0][0]>100)manualSamples.shift();
  let old=manualSamples[0],dt=Math.max(.008,(now-old[0])/1000);
  move(next,simNow,(next-old[1])/dt);
});
function release(e){
  if(!drag||drag3dMagnet)return;
  if(e&&e.pointerId!==undefined&&e.pointerId!==drag2dPid)return;
  const pid=drag2dPid;
  drag=false;drag2dPid=null;manualSamples=[];mag.style.cursor='grab';
  if(pid!==null&&mag.releasePointerCapture){try{mag.releasePointerCapture(pid)}catch(_){}}
  stop(simNow);
}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])mag.addEventListener(ev,release);
mag.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();active=false;let dx=e.key==='ArrowLeft'?-.05:.05,now=performance.now(),next=clamp(x+dx,-2,2);simNow+=100;move(next,simNow,(next-x)/.1);});

let drag3dMagPid=null;
function isIndMagnetTarget(e){return !!(e&&e.target&&e.target.getAttribute&&e.target.getAttribute('data-ind-magnet')==='true');}
const indOrbit=window.OSC3D&&window.OSC3D.attachOrbitController?window.OSC3D.attachOrbitController(viz3d,{
  isEnabled:()=>mode3d,
  shouldIntercept:(e)=>drag3dMagnet||isIndMagnetTarget(e),
  onOrbitStart:()=>{orbitBaseYaw=camYaw;orbitBasePitch=camPitch;},
  onOrbitMove:(_dx,_dy,_e,st)=>{
    camPreset='custom';
    camYaw=orbitBaseYaw+st.totalDx*0.008;
    camPitch=clamp(orbitBasePitch+st.totalDy*0.008,-1.15,1.15);
    syncViewButtons();draw3d();
  }
}):null;
viz3d.addEventListener('pointerdown',e=>{
  if(!mode3d||drag3dMagnet)return;
  if(e.isPrimary===false)return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(!isIndMagnetTarget(e))return;
  const pt=local3d(e);
  active=false;frozen=false;drag=true;drag3dMagnet=true;drag3dMagPid=e.pointerId;drag3dLastX=pt.x;
  manualSamples=[[performance.now(),x]];
  if(viz3d.setPointerCapture){try{viz3d.setPointerCapture(e.pointerId)}catch(_){}}
  viz3d.style.cursor='grabbing';
  stop(simNow);e.preventDefault();
});
viz3d.addEventListener('pointermove',e=>{
  if(!drag3dMagnet||e.pointerId!==drag3dMagPid)return;
  const pt=local3d(e),dxPx=pt.x-drag3dLastX;drag3dLastX=pt.x;
  const dxM=window.OSCInduction3D.screenDeltaToMagnetX(dxPx,{yaw:camYaw,pitch:camPitch,distance:camDistance,focal:camFocal});
  const now=performance.now(),next=clamp(x+dxM,-2,2);
  manualSamples.push([now,next]);
  while(manualSamples.length>2&&now-manualSamples[0][0]>100)manualSamples.shift();
  const old=manualSamples[0],dt=Math.max(.008,(now-old[0])/1000);
  move(next,simNow,(next-old[1])/dt);
});
function release3d(e){
  if(!drag3dMagnet)return;
  if(e&&e.pointerId!==undefined&&e.pointerId!==drag3dMagPid)return;
  const pid=drag3dMagPid;
  drag3dMagnet=false;drag3dMagPid=null;drag=false;manualSamples=[];viz3d.style.cursor='grab';
  if(pid!==null&&viz3d.releasePointerCapture){try{viz3d.releasePointerCapture(pid)}catch(_){}}
  stop(simNow);
}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])viz3d.addEventListener(ev,release3d);

viz3d.addEventListener('keydown',e=>{
  if(e.key==='Home'){e.preventDefault();applyPreset('iso');return;}
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.shiftKey){
    e.preventDefault();active=false;
    const dx=e.key==='ArrowLeft'?-.05:.05,next=clamp(x+dx,-2,2);
    simNow+=100;move(next,simNow,(next-x)/.1);return;
  }
  const step=0.14;
  if((e.shiftKey&&e.key==='ArrowLeft')||e.key==='a'||e.key==='A'){e.preventDefault();camPreset='custom';camYaw-=step;syncViewButtons();draw3d();return;}
  if((e.shiftKey&&e.key==='ArrowRight')||e.key==='d'||e.key==='D'){e.preventDefault();camPreset='custom';camYaw+=step;syncViewButtons();draw3d();return;}
  if((e.shiftKey&&e.key==='ArrowUp')||e.key==='w'||e.key==='W'){e.preventDefault();camPreset='custom';camPitch=clamp(camPitch+step,-1.15,1.15);syncViewButtons();draw3d();return;}
  if((e.shiftKey&&e.key==='ArrowDown')||e.key==='s'||e.key==='S'){e.preventDefault();camPreset='custom';camPitch=clamp(camPitch-step,-1.15,1.15);syncViewButtons();draw3d();return;}
});

function cancelInteractions(){
  if(indOrbit)indOrbit.cancel();
  if(drag3dMagnet){
    const pid=drag3dMagPid;
    drag3dMagnet=false;drag3dMagPid=null;drag=false;manualSamples=[];viz3d.style.cursor='grab';
    if(pid!==null&&viz3d.releasePointerCapture){try{viz3d.releasePointerCapture(pid)}catch(_){}}
  }
  if(drag){
    const pid=drag2dPid;
    drag=false;drag2dPid=null;manualSamples=[];mag.style.cursor='grab';
    if(pid!==null&&mag.releasePointerCapture){try{mag.releasePointerCapture(pid)}catch(_){}}
  }
}
$('view3d').onclick=()=>{if(!mode3d){release();mode3d=true;syncViewButtons();draw3d();}};
$('view2d').onclick=()=>{if(mode3d){if(indOrbit)indOrbit.cancel();release3d();mode3d=false;syncViewButtons();}};
$('camIso').onclick=()=>applyPreset('iso');
$('camSide').onclick=()=>applyPreset('side');
$('camEnd').onclick=()=>applyPreset('end');
$('camReset').onclick=()=>applyPreset('iso');
$('showLenz').addEventListener('change',draw3d);

$('run').onclick=()=>{if(active){active=false;stop(simNow);return}if(!n('speed')){stop(simNow);return}active=true;frozen=false;lastFrame=performance.now();draw()};
$('pos').addEventListener('input',()=>{active=false;cancelInteractions();x=n('pos');startingX=x;stop(simNow)});
for(let id of ['turns','strength','speed'])$(id).addEventListener('input',()=>{if(active||drag){active=false;cancelInteractions();stop(simNow)}else draw()});
function clearGraph(){active=false;cancelInteractions();recording=false;points=[];peak=0;velocity=emf=0;draw()}
$('emfScale').addEventListener('change',draw);$('emfScale').addEventListener('input',draw);$('clearGraph').onclick=clearGraph;$('reset').onclick=()=>{x=startingX=-1;frozen=false;clearGraph()};$('restart').onclick=()=>{x=startingX;frozen=false;clearGraph();active=n('speed')!==0;lastFrame=performance.now();draw()};$('freeze').onclick=()=>{frozen=!frozen;lastFrame=performance.now();draw()};$('slower').onclick=()=>{rate=rates[Math.max(0,rates.indexOf(rate)-1)];draw()};$('faster').onclick=()=>{rate=rates[Math.min(rates.length-1,rates.indexOf(rate)+1)];draw()};
function frame(now){let wall=Math.min(.05,Math.max(0,(now-lastFrame)/1000));lastFrame=now;if(!frozen||drag){let dt=wall*(drag?1:rate);simNow+=dt*1000;if(active&&!drag){let target=clamp(x+n('speed')*dt,-2,2);if(dt>0)move(target,simNow,(target-x)/dt);if((x>=2&&n('speed')>0)||(x<=-2&&n('speed')<0)||!n('speed')){active=false;stop(simNow)}}else if(velocity!==0&&simNow-lastMotion>110){stop(simNow)}else if(recording&&velocity===0&&simNow-lastSample>=100){sample(simNow,0);drawGraph()}}requestAnimationFrame(frame)}
syncViewButtons();draw();requestAnimationFrame(frame);
