

const $=window.OSCUtils.$,n=window.OSCUtils.number,NS='http://www.w3.org/2000/svg',s=$('fieldGraphs'),viz3d=$('viz3d'),K=8.9875517923e9;
const left=86,right=687,width=right-left,X=x=>left+(x+4)/8*width,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=v=>scientificDisplay(v,6);
let scene=s;
let mode3d=true,camPreset='iso',camYaw=window.OSCElectricField3D.PRESETS.iso.yaw,camPitch=window.OSCElectricField3D.PRESETS.iso.pitch,camDistance=window.OSCElectricField3D.PRESETS.iso.distance,camFocal=window.OSCElectricField3D.PRESETS.iso.focal;
let drag3d=null,lastVLim=100,lastELim=200;

function announce3d(msg){
  const elStatus=$('ef3dStatus');
  if(elStatus)elStatus.textContent=msg;
}
function el(tag,a,t,parent=scene){let e=document.createElementNS(NS,tag);for(let k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;parent.appendChild(e);return e}
function line(x,y,X,Y,color='#245b60',w=1.5,parent=scene,extra={}){return el('line',{x1:x,y1:y,x2:X,y2:Y,stroke:color,'stroke-width':w,...extra},undefined,parent)}
function text(x,y,t,anchor='start',size=14,extra={}){return el('text',{x,y,fill:'#173b40','font-size':size,'text-anchor':anchor,...extra},t)}
function charges(){let map=new Map();for(let [p,q] of [[n('a'),n('q1')],[n('b'),n('q2')]]){let key=Math.round(p*100)/100;map.set(key,(map.get(key)||0)+q)}return [...map].filter(([p,q])=>q!==0)}
function value(x,c,field){return window.OSCModels.electricValue(x,c,field,K)}
function nice(v){if(!(v>0)||!Number.isFinite(v))return 1;let p=10**Math.floor(Math.log10(v)),f=v/p;return p*(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)}
function limit(c,field){if($('scale').value==='fixed'){let v=n(field?'emax':'vmax');return Number.isFinite(v)&&v>0?Math.max(.001,Math.min(1e12,v)):1}if(!c.length)return 1;let vals=[];for(let i=0;i<=800;i++){let x=-4+i/100;if(c.some(([p])=>Math.abs(x-p)<.20))continue;let v=Math.abs(value(x,c,field));if(Number.isFinite(v))vals.push(v)}vals.sort((a,b)=>a-b);let mode=$('scale').value,q=mode==='wide'?.98:mode==='detail'?.65:.88;let v=vals[Math.floor((vals.length-1)*q)]||1,probe=Math.abs(value(n('p'),c,field));if(mode==='auto'&&Number.isFinite(probe))v=Math.max(v,probe);return nice(v*1.1)}
function plot(top,height,c,field){const lim=limit(c,field),Y=v=>top+height*(1-v/lim)/2,fn=x=>value(x,c,field),p=n('p'),pv=fn(p);
text(left,top-15,field?'Electric field, Eₓ (N/C)':'Electric potential, V (V)','start',18,{'font-weight':600,class:'plot-title'});
for(let j=-4;j<=4;j++){let px=X(j);line(px,top,px,top+height,'#cbded9',1);text(px,top+height+56,j,'middle',13,{class:'axis-tick'})}
for(let j=-4;j<=4;j++){let v=lim*j/4,y=Y(v);line(left,y,right,y,j===0?'#789b96':'#cbded9',j===0?1.5:1);text(left-9,y+4,fmt(v),'end',12,{class:'axis-tick'+(j%2?' axis-tick-minor':'')})}
line(left,top,left,top+height);line(left,top+height,right,top+height);text((left+right)/2,top+height+82,'Position (m)','middle',14,{class:'axis-label'});
let boundaries=[-4,...c.map(([x])=>x).sort((a,b)=>a-b),4];for(let [x] of c)line(X(x),top,X(x),top+height,'#b56b25',1,scene,{'stroke-dasharray':'5 5','opacity':.65});
// Draw only coordinates inside the physical plotting range. Locate crossings
// with the plot boundary by bisection in physical x, not by clamping y.
function point(x,v){return X(x).toFixed(5)+' '+Y(v).toFixed(5)}
function crossing(a,b,target){let fa=fn(a)-target;for(let i=0;i<50;i++){let m=(a+b)/2,fm=fn(m)-target;if((fa>=0)===(fm>=0)){a=m;fa=fm}else b=m}return (a+b)/2}
for(let i=0;i<boundaries.length-1;i++){let a=boundaries[i],b=boundaries[i+1],eps=Math.min(1e-7,(b-a)/10000),lo=i===0?a:a+eps,hi=i===boundaries.length-2?b:b-eps,count=Math.max(400,Math.ceil((hi-lo)*600));let xs=Array.from({length:count+1},(_,j)=>lo+(hi-lo)*j/count);if(p>lo&&p<hi)xs.push(p);xs.sort((a,b)=>a-b);let path='',prevX=xs[0],prevV=fn(prevX),pen=false;if(Math.abs(prevV)<=lim){path='M'+point(prevX,prevV);pen=true}
for(let x of xs.slice(1)){let v=fn(x),inside=Math.abs(v)<=lim,was=Math.abs(prevV)<=lim;if(was&&inside){path+=(pen?'L':'M')+point(x,v);pen=true}else if(was&&!inside){let t=Math.sign(v)*lim;path+='L'+point(crossing(prevX,x,t),t);pen=false}else if(!was&&inside){let t=Math.sign(prevV)*lim;path+='M'+point(crossing(prevX,x,t),t)+'L'+point(x,v);pen=true}else if(Math.sign(prevV)!==Math.sign(v)){let t1=Math.sign(prevV)*lim,t2=Math.sign(v)*lim;path+='M'+point(crossing(prevX,x,t1),t1)+'L'+point(crossing(prevX,x,t2),t2);pen=false}prevX=x;prevV=v}
if(path)el('path',{d:path,fill:'none',stroke:'#147d78','stroke-width':2.3,'stroke-linejoin':'round','data-quantity':field?'E':'V'})}
if($('showComponents')&&$('showComponents').checked){
  const parts=[[n('a'),n('q1'),'#9a4b12','Q1'],[n('b'),n('q2'),'#126664','Q2']];
  for(const [pos,qVal,col,tag] of parts){
    if(qVal===0)continue;
    const single=[[pos,qVal]],sfn=x=>value(x,single,field);
    function scross(a0,b0,target){let fa=sfn(a0)-target;for(let k=0;k<50;k++){let m=(a0+b0)/2,fm=sfn(m)-target;if((fa>=0)===(fm>=0)){a0=m;fa=fm}else b0=m}return (a0+b0)/2}
    const segs=[-4,pos,4].filter((v,idx,arr)=>idx===0||v>arr[idx-1]+1e-9);
    for(let i=0;i<segs.length-1;i++){
      let a0=segs[i],b0=segs[i+1],eps=Math.min(1e-7,(b0-a0)/10000),lo=i===0&&a0===-4?a0:a0+eps,hi=i===segs.length-2&&b0===4?b0:b0-eps,cnt=Math.max(240,Math.ceil((hi-lo)*300));
      let xs=Array.from({length:cnt+1},(_,j)=>lo+(hi-lo)*j/cnt);
      let sp='',px0=xs[0],pv0=sfn(px0),spen=false;
      if(Math.abs(pv0)<=lim){sp='M'+point(px0,pv0);spen=true}
      for(let x of xs.slice(1)){
        let v=sfn(x),ins=Math.abs(v)<=lim,was=Math.abs(pv0)<=lim;
        if(was&&ins){sp+=(spen?'L':'M')+point(x,v);spen=true}
        else if(was&&!ins){let t=Math.sign(v)*lim;sp+='L'+point(scross(px0,x,t),t);spen=false}
        else if(!was&&ins){let t=Math.sign(pv0)*lim;sp+='M'+point(scross(px0,x,t),t)+'L'+point(x,v);spen=true}
        else if(Math.sign(pv0)!==Math.sign(v)){let t1=Math.sign(pv0)*lim,t2=Math.sign(v)*lim;sp+='M'+point(scross(px0,x,t1),t1)+'L'+point(scross(px0,x,t2),t2);spen=false}
        px0=x;pv0=v;
      }
      if(sp)el('path',{d:sp,fill:'none',stroke:col,'stroke-width':1.6,'stroke-dasharray':'6 4','stroke-opacity':0.85,'data-component':(field?'E':'V')+'-'+tag});
    }
  }
  text(right,top-15,'Solid: Net · Dashed: Q₁ (brown), Q₂ (teal)','end',11.5,{fill:'#456269'});
}
line(X(p),top,X(p),top+height,'#b56b25',1.5,scene,{'stroke-dasharray':'3 3'});if(Number.isFinite(pv)&&Math.abs(pv)<=lim){let y=Y(pv);line(left,y,X(p),y,'#b56b25',1.2,scene,{'stroke-dasharray':'4 3'});el('circle',{
  cx:X(p),cy:y,r:6,fill:'#b56b25',stroke:'#fff','stroke-width':2,
  'pointer-events':'none','data-probe':field?'E':'V','data-value':pv
});}
// Dedicated readout lane below the plot avoids source markers, curves and titles.
text(left,top+height+27,'Probe: '+(Number.isFinite(pv)?fmt(pv)+' '+(field?'N/C':'V')+(Math.abs(pv)>lim?' (outside range)':''):'undefined'),'start',14,{'font-weight':700,class:'probe-label',fill:'#92521d'});
return lim;
}

function syncViewButtons(){
  $('view3d').setAttribute('aria-pressed',String(mode3d));
  $('view2d').setAttribute('aria-pressed',String(!mode3d));
  viz3d.toggleAttribute('hidden',!mode3d);
  viz3d.style.display=mode3d?'block':'none';
  $('viz3dHint').hidden=!mode3d;
  $('camGroup').hidden=!mode3d;
  $('efOverlayBar').hidden=!mode3d;
  for(const [id,key] of [['camIso','iso'],['camTop','top'],['camSide','side']]){
    $(id).setAttribute('aria-pressed',String(camPreset===key));
  }
}

function currentCamState(){
  return {
    preset:camPreset,
    yaw:camYaw,
    pitch:camPitch,
    distance:camDistance,
    focal:camFocal
  };
}

function draw3d(){
  if(!mode3d||!window.OSCElectricField3D)return;
  window.OSCElectricField3D.render(viz3d,{
    K,
    a:n('a'),
    b:n('b'),
    q1:n('q1'),
    q2:n('q2'),
    p:n('p'),
    vLim:lastVLim,
    eLim:lastELim,
    showSurface:$('showSurface3d').checked,
    showField:$('showField3d').checked,
    ...currentCamState()
  });
}

function applyPreset(key){
  const p=window.OSCElectricField3D.PRESETS[key]||window.OSCElectricField3D.PRESETS.iso;
  camPreset=key;camYaw=p.yaw;camPitch=p.pitch;camDistance=p.distance;camFocal=p.focal;
  syncViewButtons();draw3d();
  announce3d('3D camera set to '+p.label+'.');
}

function draw(){$('manualRange').hidden=$('scale').value!=='fixed';s.replaceChildren();scene=s;for(let e of document.querySelectorAll('input[type=range]'))$(e.id+'o').textContent=fmt(+e.value)+' '+e.dataset.unit;let c=charges(),p=n('p'),a=n('a'),b=n('b');$('separation').textContent='Charge separation: '+fmt(Math.abs(b-a))+' m';lastVLim=plot(164,245,c,false);
lastELim=plot(550,245,c,true);
for(const axis of [286.5,672.5]){
  for(const [id,pos,q,label,side] of [['a',a,n('q1'),'Q₁',-1],['b',b,n('q2'),'Q₂',1]]){
    const color=q>0?'#9a4b12':q<0?'#126664':'#52716f';
    const x=X(pos), y=axis+(Math.abs(X(a)-X(b))<44?side*22:0);
    // Distinct lanes keep both sources draggable when their positions coincide.
    const marker=el('g',{'data-drag':id,style:'cursor:ew-resize'});
    el('title',{},label+' at '+fmt(pos)+' m, '+fmt(q)+' nC',marker);
    el('rect',{x:x-30,y:y-22,width:60,height:44,fill:'transparent'},undefined,marker);
    el('circle',{cx:x,cy:y,r:21,fill:color,stroke:'#fff','stroke-width':1.5},undefined,marker);
    el('text',{x,y:y+7,fill:'#fff','font-size':20,'text-anchor':'middle','font-weight':700},label,marker);
  }
}
// Paint the probe above source badges without taking over their pointer targets.
for(const probe of s.querySelectorAll('[data-probe]')) s.append(probe);
let v=value(p,c,false),e=value(p,c,true);
$('calculationTitle').textContent='Calculated values at x = '+fmt(p)+' m';
let rows=document.createElement('table');rows.style.cssText='width:100%;border-collapse:collapse;text-align:right';let data=[['Source','Distance (m)','V (V)','Eₓ (N/C)'],...[[a,n('q1')],[b,n('q2')]].map(([pos,q],i)=>{let d=p-pos;return ['Q'+(i+1),fmt(Math.abs(d)),q===0?'0':Math.abs(d)<1e-10?'undefined':fmt(K*q*1e-9/Math.abs(d)),q===0?'0':Math.abs(d)<1e-10?'undefined':fmt(K*q*1e-9*Math.sign(d)/(d*d))]}),['Net','–',Number.isFinite(v)?fmt(v):'undefined',Number.isFinite(e)?fmt(e):'undefined']];for(let [i,row] of data.entries()){let tr=document.createElement('tr');for(let [j,val] of row.entries()){let td=document.createElement(i===0?'th':'td');td.textContent=val;td.style.cssText='padding:7px 4px;border-bottom:1px solid #d5e1df;'+(j===0?'text-align:left':'');tr.append(td)}rows.append(tr)}$('calculationTable').replaceChildren(rows);
$('calculationNote').hidden=!(a===b&&n('q1')+n('q2')===0);
syncCalculationOverflow();
$('result').textContent=Number.isFinite(v)&&Number.isFinite(e)?'Potential: '+fmt(v)+' V · Electric field: '+fmt(e)+' N/C':'Probe at a nonzero point charge: field and potential undefined';
draw3d();
}
function syncCalculationOverflow(){
  const table = $('calculationTable');
  const overflows = table.scrollWidth > table.clientWidth;
  $('calculationHint').hidden = !overflows;
  if(overflows){
    table.tabIndex = 0;
    table.setAttribute('aria-describedby','calculationHint');
  }else{
    table.removeAttribute('tabindex');
    table.removeAttribute('aria-describedby');
  }
}
new ResizeObserver(syncCalculationOverflow).observe($('calculationTable'));
let drag=null;
function local(svgEl,event){
  const point=svgEl.createSVGPoint();
  point.x=event.clientX;
  point.y=event.clientY;
  return point.matrixTransform(svgEl.getScreenCTM().inverse());
}
function move(event){
  if(drag?.pointer!==event.pointerId)return;
  const x=(local(s,event).x-left)/width*8-4;
  const input=$(drag.control);
  const previous=input.value;
  input.value=Math.round(clamp(x,+input.min,+input.max)*20)/20;
  if(input.value!==previous)input.dispatchEvent(new Event('input',{bubbles:true}));
}
s.addEventListener('pointerdown',event=>{
  if(drag||event.button!==0)return;
  const {x,y}=local(s,event);
  const marker=event.target.closest('[data-drag]');
  const inPlot=x>=left&&x<=right&&((y>=164&&y<=409)||(y>=550&&y<=795));
  if(!marker&&!inPlot)return;
  drag={pointer:event.pointerId,control:marker?.dataset.drag||'p'};
  s.setPointerCapture(event.pointerId);
  event.preventDefault();
  if(!marker)move(event);
});
s.addEventListener('pointermove',move);
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  s.addEventListener(type,event=>{
    if(drag?.pointer===event.pointerId)drag=null;
  });
}

/* 3D stage pointer interactions (charge dragging along x-axis + background orbit) */
let efOrbitBaseYaw=camYaw,efOrbitBasePitch=camPitch;
function isEfChargeTarget(event){return !!(event&&event.target&&event.target.closest&&event.target.closest('[data-ef3d-drag]'));}
const efOrbit=window.OSC3D&&window.OSC3D.attachOrbitController?window.OSC3D.attachOrbitController(viz3d,{
  isEnabled:()=>mode3d,
  shouldIntercept:(event)=>!!drag3d||isEfChargeTarget(event),
  onOrbitStart:()=>{efOrbitBaseYaw=camYaw;efOrbitBasePitch=camPitch;},
  onOrbitMove:(_dx,_dy,_e,st)=>{
    camPreset='custom';
    camYaw=efOrbitBaseYaw-st.totalDx*0.008;
    camPitch=clamp(efOrbitBasePitch+st.totalDy*0.008,-1.25,Math.PI/2);
    syncViewButtons();
    draw3d();
  }
}):null;
viz3d.addEventListener('pointerdown',event=>{
  if(!mode3d||drag3d)return;
  if(event.isPrimary===false)return;
  if(event.pointerType==='mouse'&&event.button!==0)return;
  const handle=event.target&&event.target.closest?event.target.closest('[data-ef3d-drag]'):null;
  if(!handle)return;
  const pt=local(viz3d,event);
  const control=handle.getAttribute('data-ef3d-drag');
  drag3d={
    kind:'charge',
    pointer:event.pointerId,
    control,
    startSvgX:pt.x,
    startSvgY:pt.y,
    startVal:n(control),
    moved:false
  };
  if(viz3d.setPointerCapture){try{viz3d.setPointerCapture(event.pointerId)}catch(_){}}
  event.preventDefault();
});
viz3d.addEventListener('pointermove',event=>{
  if(!drag3d||drag3d.pointer!==event.pointerId)return;
  const pt=local(viz3d,event);
  const dx=window.OSCElectricField3D.screenDeltaToWorldDX(pt.x-drag3d.startSvgX,pt.y-drag3d.startSvgY,currentCamState());
  const input=$(drag3d.control);
  const nextVal=Math.round(clamp(drag3d.startVal+dx,+input.min,+input.max)*20)/20;
  if(Number(input.value)!==nextVal){
    input.value=nextVal;
    drag3d.moved=true;
    draw();
  }
});
function endEfCharge(event){
  if(!drag3d)return;
  if(event&&event.pointerId!==undefined&&drag3d.pointer!==event.pointerId)return;
  const finished=drag3d;
  drag3d=null;
  viz3d.style.cursor='grab';
  if(finished.pointer!==undefined&&viz3d.releasePointerCapture){try{viz3d.releasePointerCapture(finished.pointer)}catch(_){}}
  if(finished.kind==='charge'&&finished.moved){
    const lbl=finished.control==='a'?'Q1':'Q2';
    announce3d(`Moved ${lbl} to x = ${fmt(n(finished.control))} m. Charge separation: ${fmt(Math.abs(n('b')-n('a')))} m.`);
  }
}
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  viz3d.addEventListener(type,endEfCharge);
}

/* Scoped keyboard navigation inside focused 3D viewport (never traps Tab) */
viz3d.addEventListener('keydown',event=>{
  if(!mode3d)return;
  const key=event.key;
  if(key==='ArrowLeft'||key==='ArrowRight'){
    if(event.shiftKey){
      camPreset='custom';
      camYaw+=key==='ArrowLeft'?0.14:-0.14;
      syncViewButtons();draw3d();
    }else{
      const pEl=$('p');
      const next=Math.round(clamp(n('p')+(key==='ArrowLeft'?-0.05:0.05),+pEl.min,+pEl.max)*20)/20;
      if(Number(pEl.value)!==next){
        pEl.value=next;
        draw();
        announce3d(`Probe moved to x = ${fmt(next)} m.`);
      }
    }
    event.preventDefault();
  }else if((key==='ArrowUp'||key==='ArrowDown')&&event.shiftKey){
    camPreset='custom';
    camPitch=clamp(camPitch+(key==='ArrowUp'?0.12:-0.12),-1.25,Math.PI/2);
    syncViewButtons();draw3d();
    event.preventDefault();
  }else if(key==='a'||key==='A'||key==='d'||key==='D'){
    camPreset='custom';
    camYaw+=(key==='a'||key==='A')?0.14:-0.14;
    syncViewButtons();draw3d();
    event.preventDefault();
  }else if(key==='w'||key==='W'||key==='s'||key==='S'){
    camPreset='custom';
    camPitch=clamp(camPitch+((key==='w'||key==='W')?0.12:-0.12),-1.25,Math.PI/2);
    syncViewButtons();draw3d();
    event.preventDefault();
  }else if(key==='Home'){
    applyPreset('iso');
    event.preventDefault();
  }
});

$('view3d').onclick=()=>{mode3d=true;syncViewButtons();draw3d();announce3d('Switched to 3D and 1D graphs view.');};
$('view2d').onclick=()=>{if(typeof efOrbit!=='undefined'&&efOrbit)efOrbit.cancel();endEfCharge();mode3d=false;syncViewButtons();announce3d('Switched to 2D graphs only view.');};
$('camIso').onclick=()=>applyPreset('iso');
$('camTop').onclick=()=>applyPreset('top');
$('camSide').onclick=()=>applyPreset('side');
$('camReset').onclick=()=>applyPreset('iso');
$('showSurface3d').addEventListener('change',()=>{draw3d();announce3d('Potential surface '+($('showSurface3d').checked?'shown.':'hidden.'));});
$('showField3d').addEventListener('change',()=>{draw3d();announce3d('Base-plane electric field vectors '+($('showField3d').checked?'shown.':'hidden.'));});

document.querySelectorAll('input,select').forEach(e=>{
  if(e.id==='showSurface3d'||e.id==='showField3d')return;
  e.addEventListener('input',draw);
  e.addEventListener('change',draw);
});
$('reference').onclick=()=>{for(let [id,v] of Object.entries({q1:1,q2:0,a:0,b:2,p:1,vmax:20,emax:40,scale:'fixed'})){const control=$(id);control.value=v;if(control.type==='range')control.dispatchEvent(new Event('input',{bubbles:true}));}draw();announce3d('Loaded reference configuration: +1 nC at x = 0 m.');};
syncViewButtons();
draw();
