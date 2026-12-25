
const $=window.OSCUtils.$,n=window.OSCUtils.number,NS='http://www.w3.org/2000/svg',s=$('viz');
const {el,line,text,rect,graph}=window.OSCSvg.create(NS,()=>$('labScene'));
const result=window.OSCUtils.setResult;
function update(){$('labScene').replaceChildren();window.OSCUtils.updateRangeLabels();draw()}
document.querySelectorAll('input,select').forEach(e=>{e.addEventListener('input',update);e.addEventListener('change',update)});
const fmt=scientificDisplay3;
function path(d,color='#245b60',w=2){return el('path',{d,fill:'none',stroke:color,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'})}
function arrow(x,y,X,Y,color='#147d78',seg=''){
  const g=el('g',seg?{'data-arrow-seg':seg,'data-dir':Math.round(X-x)+','+Math.round(Y-y)}:{});
  const ln=(x1,y1,x2,y2)=>el('line',{x1,y1,x2,y2,stroke:color,'stroke-width':2.5,'stroke-linecap':'round'});
  g.append(ln(x,y,X,Y));
  const a=Math.atan2(Y-y,X-x);
  g.append(ln(X,Y,X-9*Math.cos(a-.45),Y-9*Math.sin(a-.45)));
  g.append(ln(X,Y,X-9*Math.cos(a+.45),Y-9*Math.sin(a+.45)));
  return g;
}
function diode(x,y,X,Y,on,label){
  const a=Math.atan2(Y-y,X-x),mx=(x+X)/2,my=(y+Y)/2;
  const color=on?'#d18a27':'#8ea8a3';
  const g=el('g',{'data-diode':label,'data-conducting':String(Boolean(on)),opacity:on?'1':'0.62'});
  const ln=(x1,y1,x2,y2,w)=>el('line',{x1,y1,x2,y2,stroke:color,'stroke-width':w,'stroke-linecap':'round'});
  g.append(ln(x,y,X,Y,on?4:2));
  const ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;
  g.append(el('polygon',{
    points:(mx-10*ux+10*vx)+','+(my-10*uy+10*vy)+' '+(mx-10*ux-10*vx)+','+(my-10*uy-10*vy)+' '+(mx+9*ux)+','+(my+9*uy),
    fill:on?'#fff5e4':'#eef5f4',stroke:color,'stroke-width':2.2
  }));
  g.append(ln(mx+10*ux-12*vx,my+10*uy-12*vy,mx+10*ux+12*vx,my+10*uy+12*vy,3));
  g.append(el('text',{x:mx+19*vx,y:my+19*vy+4,'text-anchor':'middle','font-size':13,'font-weight':on?700:600,fill:on?'#7a4608':'#5b767b'},label));
  return g;
}
function polarityBadge(x,y,label,sign,attr){
  const isPos=sign==='+',isNeg=sign==='−';
  const fill=isPos?'#e6f4f1':isNeg?'#eef3f4':'#fdf3e3';
  const stroke=isPos?'#147d78':isNeg?'#789b96':'#b56b25';
  const fg=isPos?'#0f5c58':isNeg?'#456269':'#9a4b12';
  const g=el('g',{'data-ac-polarity':attr,'data-sign':sign});
  g.append(el('rect',{x:x-34,y:y-13,width:68,height:20,rx:10,fill,stroke,'stroke-width':1.2}));
  g.append(el('text',{x,y:y+1,'text-anchor':'middle','font-size':11.5,'font-weight':700,fill:fg},label+' ('+sign+')'));
  return g;
}
function draw(){
  const ideal=$('diodeModel')&&$('diodeModel').value==='ideal',drop=ideal?0:1.4;
  const {v,out,pos,neg}=window.OSCModels.bridge(n('v'),n('p'),drop);
  // Base circuit wires
  path('M140 155H55V310H500V155','#53787d',2.2);
  path('M320 45H620V130M620 180V265H320','#53787d',2.2);
  // Always-visible closed conventional-current loop when conducting
  if(pos){
    path('M257 310H55V155H140L320 45H620V130M620 180V265H320L500 155V310H303','#147d78',4.5).setAttribute('data-active-path','pos');
    arrow(195,310,135,310,'#147d78','pos-source-out');
    arrow(55,255,55,205,'#147d78','pos-left');
    arrow(195,121,255,85,'#147d78','pos-d1');
    arrow(440,45,500,45,'#147d78','pos-top');
    arrow(654,115,654,195,'#147d78','pos-load');
    arrow(500,265,440,265,'#147d78','pos-bottom');
    arrow(385,225,445,189,'#147d78','pos-d4');
    arrow(500,205,500,255,'#147d78','pos-right');
    arrow(430,310,370,310,'#147d78','pos-return');
  }else if(neg){
    path('M303 310H500V155L320 45H620V130M620 180V265H320L140 155H55V310H257','#147d78',4.5).setAttribute('data-active-path','neg');
    arrow(370,310,430,310,'#147d78','neg-source-out');
    arrow(500,255,500,205,'#147d78','neg-right');
    arrow(445,121,385,85,'#147d78','neg-d2');
    arrow(440,45,500,45,'#147d78','neg-top');
    arrow(654,115,654,195,'#147d78','neg-load');
    arrow(500,265,440,265,'#147d78','neg-bottom');
    arrow(255,225,195,189,'#147d78','neg-d3');
    arrow(55,205,55,255,'#147d78','neg-left');
    arrow(130,310,190,310,'#147d78','neg-return');
  }
  // Diodes drawn above wires so conducting pair stands out cleanly
  diode(140,155,320,45,pos,'D1');
  diode(500,155,320,45,neg,'D2');
  diode(320,265,140,155,neg,'D3');
  diode(320,265,500,155,pos,'D4');
  // AC source
  el('circle',{cx:280,cy:310,r:23,fill:'white',stroke:out?'#147d78':'#245b60','stroke-width':2.2});
  path('M264 310q8 -15 16 0t16 0','#245b60',2);
  // Load resistor with explicit + / - polarity and downward I_load label
  el('rect',{x:610,y:130,width:20,height:50,fill:'#d4e9e5',stroke:out?'#147d78':'#245b60','stroke-width':2});
  el('text',{x:638,y:104,'text-anchor':'start','font-size':13,'font-weight':700,fill:'#173b40'},'Load');
  el('text',{x:603,y:124,'text-anchor':'end','font-size':14,'font-weight':700,fill:'#147d78','data-load-polarity':'pos'},'+');
  el('text',{x:603,y:195,'text-anchor':'end','font-size':15,'font-weight':700,fill:'#456269','data-load-polarity':'neg'},'−');
  if(out){
    el('text',{x:664,y:152,'font-size':12,'font-weight':700,fill:'#147d78','data-load-current':'down'},'I_load');
    el('text',{x:664,y:167,'font-size':10.5,'font-weight':600,fill:'#173b40'},'(down)');
  }else{
    el('text',{x:642,y:159,'font-size':11.5,'font-weight':700,fill:'#9a4b12','data-load-current':'zero'},'I_load = 0');
  }
  // Bridge DC output bus polarity
  el('text',{x:320,y:34,'text-anchor':'middle','font-size':14,'font-weight':700,fill:'#147d78'},'+');
  el('text',{x:320,y:283,'text-anchor':'middle','font-size':15,'font-weight':700,fill:'#456269'},'−');
  // Live AC A / AC B polarity markers
  const signA=v>0?'+':v<0?'−':'0 V';
  const signB=v>0?'−':v<0?'+':'0 V';
  polarityBadge(96,134,'AC A',signA,'A');
  polarityBadge(544,134,'AC B',signB,'B');
  // Always-visible conducting-pair & zero-crossing switching status banner
  if(pos){
    el('rect',{x:10,y:6,width:302,height:24,rx:6,fill:'#e6f4f1',stroke:'#147d78','stroke-width':1.3,'data-switching-state':'pos'});
    el('text',{x:161,y:22,'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#0f5c58'},'D1 + D4 on: AC A → D1 → Load → D4 → AC B');
  }else if(neg){
    el('rect',{x:10,y:6,width:302,height:24,rx:6,fill:'#e6f4f1',stroke:'#147d78','stroke-width':1.3,'data-switching-state':'neg'});
    el('text',{x:161,y:22,'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#0f5c58'},'D2 + D3 on: AC B → D2 → Load → D3 → AC A');
  }else if(ideal){
    el('rect',{x:10,y:6,width:302,height:24,rx:6,fill:'#fdf3e3',stroke:'#b56b25','stroke-width':1.3,'data-active-path':'zero','data-switching-state':'zero'});
    el('text',{x:161,y:22,'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#9a4b12'},'Zero crossing (0 V): switching D1+D4 ↔ D2+D3');
  }else{
    el('rect',{x:10,y:6,width:302,height:24,rx:6,fill:'#fdf3e3',stroke:'#b56b25','stroke-width':1.3,'data-active-path':'dead','data-switching-state':'dead'});
    el('text',{x:161,y:22,'text-anchor':'middle','font-size':10.8,'font-weight':700,fill:'#9a4b12'},'Dead zone (|v| ≤ 1.4 V): switching D1+D4 ↔ D2+D3');
  }
  el('text',{x:14,y:344,'font-size':11,'font-weight':600,fill:'#456269'},'Conventional current (+ to −)');
  el('text',{x:545,y:340,'font-size':13.5,'font-weight':700,fill:'#173b40'},'Vout = '+fmt(out)+' V');
  // Live graph
  graph(85,390,590,155,0,1440,-20,20,'Phase (°)','Voltage (V)',[[x=>n('v')*Math.sin(x*Math.PI/180),'#789b96'],[x=>Math.max(0,Math.abs(n('v')*Math.sin(x*Math.PI/180))-drop),'#d18a27']]);
  line(85+590*n('p')/1440,390,85+590*n('p')/1440,545,'#245b60');
  // Optional graph threshold & phase markers (#showPath)
  if($('showPath')&&$('showPath').checked){
    const yGraph=val=>390+155*(20-val)/40;
    const px=85+590*n('p')/1440;
    if(!ideal){
      const yPos=yGraph(1.4),yNeg=yGraph(-1.4);
      el('line',{x1:85,y1:yPos,x2:675,y2:yPos,stroke:'#9a4b12','stroke-width':1.2,'stroke-dasharray':'4 4','data-threshold':'pos'});
      el('line',{x1:85,y1:yNeg,x2:675,y2:yNeg,stroke:'#9a4b12','stroke-width':1.2,'stroke-dasharray':'4 4','data-threshold':'neg'});
      el('text',{x:672,y:yPos-4,'text-anchor':'end','font-size':10.5,fill:'#9a4b12'},'+1.4 V threshold');
    }
    el('circle',{cx:px,cy:yGraph(v),r:4.5,fill:'#789b96',stroke:'#ffffff','stroke-width':1.5,'data-phase-marker':'in'});
    el('circle',{cx:px,cy:yGraph(out),r:5,fill:'#d18a27',stroke:'#ffffff','stroke-width':1.5,'data-phase-marker':'out'});
  }
  result('Cycle '+Math.min(4,Math.floor(n('p')/360)+1)+' of 4 · Model: '+(ideal?'Ideal (0 V drop)':'Silicon (1.4 V drop)')+' · Input: '+fmt(v)+' V · Load: '+fmt(out)+' V · '+(pos?'D1 + D4 conducting (I_load down)':neg?'D2 + D3 conducting (I_load down)':ideal?'Zero crossing (off): switching pairs':'Dead zone (All diodes off): switching pairs'));
}
const periods=[2,4,8,16,32,64];
let speedIndex=2,acc=0,phase=n('p'),run=false,rafId=null,lastTime=0;
function tick(now){
  if(!run){rafId=null;return;}
  const dt=Math.min(.05,Math.max(0,(now-lastTime)/1000));
  lastTime=now;
  phase=(phase+dt*360/periods[speedIndex])%1440;
  acc+=dt;
  if(acc>=.025){acc=0;setPhase(Math.floor(phase));}
  if(run){rafId=window.requestAnimationFrame(tick);}
}
function startLoop(){
  if(rafId===null){
    lastTime=performance.now();
    rafId=window.requestAnimationFrame(tick);
  }
}
function stopLoop(){
  if(rafId!==null){
    window.cancelAnimationFrame(rafId);
    rafId=null;
  }
}
function sync(){
  const period=periods[speedIndex];
  $('run').textContent=run?'Pause':'Play';
  $('run').setAttribute('aria-pressed',String(run));
  $('slower').disabled=speedIndex===periods.length-1;
  $('faster').disabled=speedIndex===0;
  $('speed').textContent='Playback: '+period+' seconds per cycle ('+period*4+' seconds for four cycles)';
}
let advancingPhase=false;
function setPhase(value){
  advancingPhase=true;
  try{
    const control=$('p');
    control.value=value;
    control.dispatchEvent(new Event('input',{bubbles:true}));
  }finally{advancingPhase=false;}
}
function pause(){run=false;stopLoop();sync();}
$('run').onclick=()=>{run=!run;if(run)startLoop();else stopLoop();sync();};
$('slower').onclick=()=>{speedIndex=Math.min(periods.length-1,speedIndex+1);sync();};
$('faster').onclick=()=>{speedIndex=Math.max(0,speedIndex-1);sync();};
function step(d){pause();phase=(n('p')+d+1440)%1440;setPhase(phase);}
$('step').onclick=()=>step(5);
$('backstep').onclick=()=>step(-5);
$('p').addEventListener('input',()=>{if(!advancingPhase){phase=n('p');pause();}});
sync();update();
