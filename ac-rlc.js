let playbackRate=0.5;const playbackRates=[.0625,.125,.25,.5,1,2];function changePlayback(d){let j=playbackRates.indexOf(playbackRate);playbackRate=playbackRates[Math.max(0,Math.min(playbackRates.length-1,j+d))];document.getElementById('playRate').textContent='Playback: '+playbackRate+'×';document.getElementById('playSlower').disabled=playbackRate===playbackRates[0];document.getElementById('playFaster').disabled=playbackRate===playbackRates.at(-1)}document.getElementById('playSlower').onclick=()=>changePlayback(-1);document.getElementById('playFaster').onclick=()=>changePlayback(1);changePlayback(0);

const $=window.OSCUtils.$,n=window.OSCUtils.number,NS='http://www.w3.org/2000/svg',s=$('viz');const {el,line,text,rect}=window.OSCSvg.create(NS,()=>$('labScene'));function graph(x,y,w,h,xmin,xmax,ymin,ymax,xlabel,ylabel,series){for(let i=0;i<=4;i++){let a=x+i*w/4,b=y+i*h/4;line(a,y,a,y+h,'#cbded9',1);line(x,b,x+w,b,'#cbded9',1);text(a-12,y+h+18,scientificDisplay(xmin+i*(xmax-xmin)/4,3)).classList.add('graph-x-tick');text(x-47,b+4,scientificDisplay(ymax-i*(ymax-ymin)/4,3)).classList.add('graph-y-tick')}line(x,y,x,y+h);line(x,y+h,x+w,y+h);text(x+w/2-35,y+h+36,xlabel).classList.add('graph-x-title');text(x,y-9,ylabel);for(let [fn,color,traceName] of series){let d=window.OSCSvg.clippedPath(x,y,w,h,xmin,xmax,ymin,ymax,fn,1600);const attrs={d,fill:'none',stroke:color||'#147d78','stroke-width':2.5};if(traceName)attrs['data-trace']=traceName;el('path',attrs)}}const result=window.OSCUtils.setResult;function update(){$('labScene').replaceChildren();window.OSCUtils.updateRangeLabels();draw()}document.querySelectorAll('input,select').forEach(e=>{e.addEventListener('input',update);e.addEventListener('change',update)});const fmt=scientificDisplay3;function fmtSigned(val,unit){if(Math.abs(val)<1e-9)return '0 '+unit;return (val>0?'+':'−')+fmt(Math.abs(val))+' '+unit}function path(d,color='#245b60',w=2){return el('path',{d,fill:'none',stroke:color,'stroke-width':w})}function meter(x,y,label,v){rect(x,y,150,53,'#245b60');el('text',{x:x+10,y:y+17,fill:'#d4e9e5','font-size':12},label);el('text',{x:x+10,y:y+39,fill:'white','font-size':18,'font-weight':600},v)}function resistor(x,y,w=60){el('rect',{x,y:y-10,width:w,height:20,fill:'#d4e9e5',stroke:'#245b60','stroke-width':2})}function animate(fn){let last=performance.now();function tick(now){let dt=(Math.min(.05,Math.max(0,(now-last)/1000))*playbackRate);last=now;fn(dt);requestAnimationFrame(tick)}requestAnimationFrame(tick)}let phase=0,paused=false,cursors=[],lastState=null;const model=window.OSCModels.acRlc,instantModel=window.OSCModels.acRlcInstantaneous;
function cursorFraction(){return (((phase%(4*Math.PI))+4*Math.PI)%(4*Math.PI))/(4*Math.PI)}
function updateInstantReadout(){
  if(!lastState)return;
  const {m,V,kind,time,hasR,hasL,hasC}=lastState;
  const tMs=time*cursorFraction();
  const inst=instantModel(m,tMs/1000,V,kind);
  const setCell=(key,val,unit)=>{const cell=document.querySelector('[data-instant="'+key+'"]');if(cell){cell.textContent=fmtSigned(val,unit);cell.setAttribute('data-val',val.toFixed(6))}};
  setCell('Vs',inst.vs,'V');
  setCell('I',inst.i,'A');
  if(hasR)setCell('VR',inst.vR,'V');
  if(hasL)setCell('VL',inst.vL,'V');
  if(hasC)setCell('VC',inst.vC,'V');
  const kvlEl=$('instantKvl');
  if(kvlEl){
    const terms=[];
    if(hasR)terms.push('v_R ('+fmtSigned(inst.vR,'V')+')');
    if(hasL)terms.push('v_L ('+fmtSigned(inst.vL,'V')+')');
    if(hasC)terms.push('v_C ('+fmtSigned(inst.vC,'V')+')');
    kvlEl.textContent='At cursor t = '+fmt(tMs)+' ms: '+terms.join(' + ')+' = '+fmtSigned(inst.kvlSum,'V')+' (supply v_s = '+fmtSigned(inst.vs,'V')+')';
    kvlEl.setAttribute('data-instant-t',tMs.toFixed(6));
    kvlEl.setAttribute('data-instant-vs',inst.vs.toFixed(6));
    kvlEl.setAttribute('data-instant-kvl',inst.kvlSum.toFixed(6));
  }
}
function moveCursors(){let px=85+590*cursorFraction();for(const cursor of cursors){cursor.setAttribute('x1',px);cursor.setAttribute('x2',px)}updateInstantReadout()}
function draw(){let f=n('f'),R=n('r'),L=n('l'),C=n('c')*1e-6,V=n('v'),kind=$('kind').value,m=model(f,R,L,C,V,kind),{omega:w,Reff,XL,XC,Z,I,phi,pf,VR,VL,VC,f0,P}=m,vp=Math.SQRT2*V,ip=Math.SQRT2*I;let hasR=kind.includes('R'),hasL=kind.includes('L'),hasC=kind.includes('C');
$('showVR').disabled=!hasR;$('lblShowVR').classList.toggle('is-unavailable',!hasR);
$('showVL').disabled=!hasL;$('lblShowVL').classList.toggle('is-unavailable',!hasL);
$('showVC').disabled=!hasC;$('lblShowVC').classList.toggle('is-unavailable',!hasC);
line(70,70,175,70);if(hasR){resistor(175,70,65);text(180,42,R+' Ω')}else line(175,70,240,70);line(240,70,315,70);if(hasL){path('M315 70q9.5 -35 19 0q9.5 -35 19 0q9.5 -35 19 0q9.5 -35 19 0');text(320,37,L+' H')}else line(315,70,391,70);line(391,70,498,70);if(hasC){line(498,50,498,90);line(508,50,508,90);text(475,37,n('c')+' µF')}else line(498,70,508,70);line(508,70,650,70);line(650,70,650,160);line(650,160,70,160);line(70,160,70,137);line(70,93,70,70);el('circle',{cx:70,cy:115,r:22,fill:'white',stroke:'#245b60','stroke-width':2});path('M54 115q8 -15 16 0t16 0');text(105,120,V+' V RMS');meter(85,185,'RMS CURRENT',fmt(I)+' A');meter(285,185,'IMPEDANCE',fmt(Z)+' Ω');meter(485,185,'PHASE V − I',fmt(phi*180/Math.PI)+'°');
let time=n('scopeT'),voltageLimit=n('scopeV'),currentLimit=n('scopeI');
const showVs=$('showVs').checked,showVR=hasR&&$('showVR').checked,showVL=hasL&&$('showVL').checked,showVC=hasC&&$('showVC').checked;
const voltageSeries=[];const labels=[];
if(showVs){voltageSeries.push([x=>vp*Math.sin(w*x/1000),'#147d78','Vs']);labels.push(['Supply','#147d78'])}
if(showVR){voltageSeries.push([x=>Math.SQRT2*VR*Math.sin(w*x/1000-phi),'#456269','VR']);labels.push(['Resistor','#456269'])}
if(showVL){voltageSeries.push([x=>Math.SQRT2*VL*Math.cos(w*x/1000-phi),'#7654bf','VL']);labels.push(['Inductor','#7654bf'])}
if(showVC){voltageSeries.push([x=>-Math.SQRT2*VC*Math.cos(w*x/1000-phi),'#b56b25','VC']);labels.push(['Capacitor','#b56b25'])}
graph(85,290,590,205,0,time,-voltageLimit,voltageLimit,'Time (ms)','Voltage (V)',voltageSeries);
if(!voltageSeries.length){el('text',{x:380,y:396,'text-anchor':'middle','font-size':15,'font-weight':600,fill:'#456269','data-voltage-traces-hidden':'true'},'All voltage traces hidden (current trace active below)')}
graph(85,610,590,185,0,time,-currentLimit,currentLimit,'Time (ms)','Current (A)',[[x=>ip*Math.sin(w*x/1000-phi),'#b56b25','I']]);
let px=85+590*cursorFraction();cursors=[line(px,290,px,495,'#789b96'),line(px,610,px,795,'#789b96')];
labels.forEach(([label,color],i)=>{line(85+i*145,555,110+i*145,555,color,3).classList.add('waveform-legend');text(115+i*145,559,label).classList.add('waveform-legend')});
result('Inductive reactance: '+fmt(XL)+' Ω · Capacitive reactance: '+fmt(XC)+' Ω · RMS current: '+fmt(I)+' A'+(kind==='RLC'?' · Resonance: '+fmt(f0)+' Hz':''));
const rows=[['Supply voltage','Vs',V,'V'],['Current','I',I,'A'],...(hasR?[['Resistor voltage','VR',VR,'V']]:[]),...(hasL?[['Inductor voltage','VL',VL,'V']]:[]),...(hasC?[['Capacitor voltage','VC',VC,'V']]:[])];
$('calc').innerHTML='<table style="width:100%;border-collapse:collapse;text-align:right"><thead><tr><th style="text-align:left">Quantity</th><th>RMS</th><th>Peak</th><th>At cursor</th></tr></thead><tbody>'+rows.map(([name,key,val,unit])=>'<tr><td style="text-align:left;padding:5px;border-bottom:1px solid #d5e1df">'+name+'</td><td>'+fmt(val)+' '+unit+'</td><td>'+fmt(Math.SQRT2*val)+' '+unit+'</td><td data-instant="'+key+'"></td></tr>').join('')+'</tbody></table><p id="instantKvl" class="instant-kvl"></p><p>ω = '+fmt(w)+' rad/s · C = '+scientificDisplay(C,5,true)+' F · Power factor = '+fmt(pf)+' · Mean power = '+fmt(P)+' W</p>';
lastState={m,V,kind,time,hasR,hasL,hasC};
updateInstantReadout();
const rmsWarn=$('rmsWarning');
const isMultiComponent=(hasR&&hasL)||(hasR&&hasC)||(hasL&&hasC);
if(isMultiComponent){
  const activeNames=[];let arithSum=0;
  if(hasR){activeNames.push('V_R');arithSum+=VR}
  if(hasL){activeNames.push('V_L');arithSum+=VL}
  if(hasC){activeNames.push('V_C');arithSum+=VC}
  const phasorSum=Math.hypot(hasR?VR:0,(hasL?VL:0)-(hasC?VC:0));
  let msg='Non-arithmetic RMS sum: '+activeNames.join(' + ')+' = '+fmt(arithSum)+' V, whereas the phasor sum √(V_R² + (V_L − V_C)²) = '+fmt(phasorSum)+' V matches the supply V_s ('+fmt(V)+' V) because component peaks occur at different times. Signed instantaneous voltages always satisfy KVL at every instant.';
  if(kind==='RLC'&&(VL>V+1e-6||VC>V+1e-6)){
    msg+=' Near resonance, individual reactive RMS voltages (V_L = '+fmt(VL)+' V, V_C = '+fmt(VC)+' V) can exceed the supply RMS voltage because the inductor and capacitor voltage phasors oppose each other (180° out of phase).';
  }
  rmsWarn.textContent=msg;
  rmsWarn.hidden=false;
}else{
  rmsWarn.textContent='';
  rmsWarn.hidden=true;
}
const idealEl=$('idealNote');
if(kind==='L'||kind==='C'){
  const idealAngle=kind==='L'?'+90°':'−90°';
  idealEl.textContent='Idealised pure-component model: this configuration assumes zero series resistance (R_eff = 0 Ω) and an ideal sinusoidal AC source in steady state, giving an exact '+idealAngle+' phase shift, zero power factor (cos φ = 0), and zero mean power (0 W). Winding resistance and core losses affect real inductors, while equivalent series resistance (ESR) and leakage affect real capacitors; both can move the practical phase relationship away from the ideal ±90° limit.';
  idealEl.hidden=false;
}else{
  idealEl.textContent='';
  idealEl.hidden=true;
}
let sourcePhaseText='';
if(Math.abs(phi)<1e-6){sourcePhaseText=kind==='RLC'?'Source vs current: supply voltage and current are in phase (0°, resonance).':'Source vs current: supply voltage and current are in phase (0°).'}
else if(phi>0){sourcePhaseText='Source vs current: current lags supply voltage by '+fmt(phi*180/Math.PI)+'° (φ = +'+fmt(phi*180/Math.PI)+'°).'}
else{sourcePhaseText='Source vs current: current leads supply voltage by '+fmt(-phi*180/Math.PI)+'° (φ = −'+fmt(-phi*180/Math.PI)+'°).'}
const compRel=[];
if(hasR)compRel.push('V_R is in phase with I');
if(hasL)compRel.push('V_L leads I by 90°');
if(hasC)compRel.push('V_C lags I by 90°');
const oppNote=(hasL&&hasC)?' (V_L and V_C are 180° out of phase)':'';
$('phaseNote').textContent=sourcePhaseText+' Component voltages: '+compRel.join('; ')+oppNote+'.';
const pv=$('phasorViz'),showP=$('showPhasors')&&$('showPhasors').checked;
pv.hidden=!showP;pv.style.display=showP?"block":"none";
pv.replaceChildren();
if(showP){
  const pe=(tag,a,t)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;pv.append(e);return e};
  const pl=(x1,y1,x2,y2,c,w=2,ex={})=>pe('line',{x1,y1,x2,y2,stroke:c,'stroke-width':w,...ex});
  const pa=(x1,y1,x2,y2,c,w=2.6,ex={})=>{pl(x1,y1,x2,y2,c,w,ex);const ang=Math.atan2(y2-y1,x2-x1);if(Math.hypot(x2-x1,y2-y1)>6){pl(x2,y2,x2-8*Math.cos(ang-0.45),y2-8*Math.sin(ang-0.45),c,w);pl(x2,y2,x2-8*Math.cos(ang+0.45),y2-8*Math.sin(ang+0.45),c,w)}};
  // Left: Voltage phasors scaled strictly to manual #scopeV (peak voltage limit)
  const cx1=185,cy1=120,Rmax=74;
  pe('text',{x:cx1,y:22,'text-anchor':'middle','font-size':13,'font-weight':700,fill:'#173b40'},'Peak voltage phasors (scale: ±'+voltageLimit+' V)');
  pe('circle',{cx:cx1,cy:cy1,r:Rmax,fill:'#f7faf9',stroke:'#cbded9','stroke-width':1.5});
  pl(cx1-Rmax-8,cy1,cx1+Rmax+8,cy1,'#cbded9',1);pl(cx1,cy1-Rmax-8,cx1,cy1+Rmax+8,'#cbded9',1);
  const vScale=Rmax/voltageLimit;
  const pVR=Math.SQRT2*VR,pVL=Math.SQRT2*VL,pVC=Math.SQRT2*VC,pVs=vp;
  let clipped=false;
  function vec(dx,dy,c,name){
    const len=Math.hypot(dx,dy)*vScale;
    const clamped=len>Rmax;
    if(clamped)clipped=true;
    const f=clamped?Rmax/len:1;
    const x2=cx1+dx*vScale*f,y2=cy1-dy*vScale*f;
    pa(cx1,cy1,x2,y2,c,2.6,{'data-phasor':name,'data-clipped':String(clamped)});
    return [x2,y2];
  }
  if(hasR&&pVR>1e-6)vec(pVR,0,'#456269','VR');
  if(hasL&&pVL>1e-6)vec(0,pVL,'#7654bf','VL');
  if(hasC&&pVC>1e-6)vec(0,-pVC,'#b56b25','VC');
  vec(hasR?pVR:0,(hasL?pVL:0)-(hasC?pVC:0),'#147d78','Vs');
  pe('text',{x:cx1+Rmax+10,y:cy1+4,'font-size':11,fill:'#456269'},'I ref');
  if(clipped){
    pe('rect',{x:34,y:198,width:302,height:20,rx:5,fill:'#fdf3e3',stroke:'#b56b25','stroke-width':1});
    pe('text',{x:185,y:212,'text-anchor':'middle','font-size':11,'font-weight':600,fill:'#9a4b12','data-phasor-overflow':'true'},'Phasor exceeds ±'+voltageLimit+' V: increase Voltage range');
  }else{
    pe('text',{x:185,y:212,'text-anchor':'middle','font-size':11,fill:'#456269'},'Teal: Supply · Grey: VR · Purple: VL · Orange: VC');
  }
  // Right: Normalized impedance / phase-angle circle (|Z| = 1)
  const cx2=535,cy2=120,R2=74;
  pe('text',{x:cx2,y:22,'text-anchor':'middle','font-size':13,'font-weight':700,fill:'#173b40'},'Impedance angle (normalized ÷ Z)');
  pe('circle',{cx:cx2,cy:cy2,r:R2,fill:'#f7faf9',stroke:'#cbded9','stroke-width':1.5});
  pl(cx2-R2-8,cy2,cx2+R2+8,cy2,'#cbded9',1);pl(cx2,cy2-R2-8,cx2,cy2+R2+8,'#cbded9',1);
  const zx=pf,zy=(XL-XC)/Z;
  const rx=cx2+zx*R2,ry=cy2-zy*R2;
  if(hasR&&zx>1e-6)pl(cx2,cy2,rx,cy2,'#456269',2.6);
  pl(rx,cy2,rx,ry,zy>=0?'#7654bf':'#b56b25',2.6,{'stroke-dasharray':'4 3'});
  pa(cx2,cy2,rx,ry,'#147d78',3,{'data-impedance-angle':(phi*180/Math.PI).toFixed(4)});
  pe('text',{x:cx2,y:212,'text-anchor':'middle','font-size':11.5,fill:'#173b40'},'cos φ = '+fmt(pf)+' · φ = '+fmt(phi*180/Math.PI)+'° · Z = '+fmt(Z)+' Ω');
}}
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause oscilloscope'};let acc=0;animate(dt=>{if(!paused){phase+=dt*5;acc+=dt;if(acc>.08){acc=0;moveCursors()}}});update();
