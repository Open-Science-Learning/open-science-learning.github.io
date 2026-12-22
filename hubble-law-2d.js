/* 2D dark-space animated expanding-universe, in-flight light-wave propagation,
   and galaxy-selection renderer for Hubble's Law (Stage 15 Batch 15B F15B-4).
   Consumes window.OSCModels.hubbleValues as the shared present-day reference.
   Uses a bounded local playback scheduler with zero idle animation frames when paused. */
(()=>{
const NS='http://www.w3.org/2000/svg';
const H0=70;
const C_KMS=299792.458;
const HA_REST_NM=656.47;
const F_EMIT_THZ=(C_KMS*1e3)/(HA_REST_NM*1e-9)/1e12;

/* Illustrative monotonic coasting expansion: a(t) = 1 + A_DOT * t from 1.00 to 1.55.
   H_anim(t) = A_DOT / a(t) decreases with time (never implies constant H(t)). */
const SCALE_START=1.00;
const SCALE_MAX=1.55;
const DURATION_S=16.0;
const A_DOT=(SCALE_MAX-SCALE_START)/DURATION_S;
const C_VIS_MPC_PER_S=28.0;
const BASE_CREST_PX=13.0;
const COMPACT_BASE_CREST_PX=10.2;
const GRID_STEP_MPC=50;

const DESKTOP_VW=1040,DESKTOP_VH=620;
const DESKTOP_SC={x:14,y:62,w:1012,h:496,scale:0.72,velScale:0.0013,hitR:24};
const COMPACT_VW=420,COMPACT_VH=560;
const COMPACT_SC={x:8,y:76,w:404,h:416,scale:0.52,velScale:0.0009,hitR:26};

/* 12 deterministic galaxies at the approved design-proposal distances (40 to 300 Mpc),
   arranged with >= 17 deg ray separation and >= 44 CSS px centre-to-centre separation
   at a = 1.00 across 1440/768/390 px while staying inside scene bounds through a = 1.55. */
const RAW_GALAXIES=[
  ['G1', 40,182],
  ['G2', 65,357],
  ['G3', 90, 81],
  ['G4',115,248],
  ['G5',140,130],
  ['G6',165,294],
  ['G7',190, 24],
  ['G8',215,339],
  ['G9',240,199],
  ['G10',265,148],
  ['G11',285,220],
  ['G12',300,320]
];

const GALAXIES=Object.freeze(RAW_GALAXIES.map(([id,d0,angleDeg])=>{
  const rad=angleDeg*Math.PI/180;
  const cx=d0*Math.cos(rad);
  const cy=d0*Math.sin(rad);
  return Object.freeze({
    id,
    label:id,
    d0,
    angleDeg,
    angleRad:rad,
    comoving:Object.freeze([cx,cy])
  });
}));

const BG_STARS=Object.freeze([
  [54,96,0.9],[128,142,1.0],[194,88,0.8],[276,118,1.0],[344,94,0.7],
  [512,86,1.0],[614,108,0.8],[728,86,1.0],[848,102,0.9],[962,94,1.0],
  [78,214,0.8],[166,288,1.0],[258,342,0.8],[374,392,1.0],[548,388,0.9],
  [684,364,0.8],[796,316,1.0],[914,354,0.9],[988,224,1.0],[876,178,0.8],
  [622,196,0.7],[484,154,0.9],[298,212,0.8],[94,398,1.0],[744,148,0.9]
]);

function getGalaxy(id){
  return GALAXIES.find(g=>g.id===id)||null;
}

function clampTime(t){
  if(!Number.isFinite(t)||t<=0)return 0;
  return Math.min(DURATION_S,t);
}

function scaleFactor(t=0){
  const tc=clampTime(t);
  return Math.min(SCALE_MAX,SCALE_START+A_DOT*tc);
}

function hubbleRateAnim(t=0){
  return A_DOT/scaleFactor(t);
}

function properDistance(d0,a=1){
  return a*d0;
}

/* Exact cosmological redshift in the illustrative coasting model (a dot = const):
   d0 = (c / H0) * ln(1 + z)  =>  z = exp(H0 * d0 / c) - 1. */
function coastingRedshift(d0){
  return Math.exp((H0*d0)/C_KMS)-1;
}

/* Present-day low-redshift approximation metrics (fixed H0 = 70 km/s/Mpc, H-alpha = 656.47 nm)
   plus exact coasting-model redshift for transparent distinction and current proper distance d(a). */
function galaxyMetrics(idOrD0,a=1){
  const g=typeof idOrD0==='string'?getGalaxy(idOrD0):null;
  const d0=g?g.d0:Number(idOrD0);
  const mv=(typeof window!=='undefined'&&window.OSCModels&&window.OSCModels.hubbleValues)
    ? window.OSCModels.hubbleValues(H0,d0,0)
    : {H:H0,d:d0,v:H0*d0,z:(H0*d0)/C_KMS,lambda:HA_REST_NM*(1+(H0*d0)/C_KMS),c:C_KMS,haRest:HA_REST_NM};
  const v0=mv.v;
  const z=mv.z;
  const zCoasting=coastingRedshift(d0);
  const lambdaEmit=HA_REST_NM;
  const lambdaObs=mv.lambda;
  const fEmitTHz=F_EMIT_THZ;
  const fObsTHz=fEmitTHz/(1+z);
  const deltaFTHz=fObsTHz-fEmitTHz;
  const zFromFreq=(fEmitTHz/fObsTHz)-1;
  const cCheckKms=(fObsTHz*1e12)*(lambdaObs*1e-9)/1e3;
  return {
    id:g?g.id:null,
    d0,
    chi:d0,
    dProper:properDistance(d0,a),
    H0,
    v0,
    z,
    zApprox:z,
    zCoasting,
    lambdaEmit,
    lambdaObs,
    fEmitTHz,
    fObsTHz,
    deltaFTHz,
    zFromFreq,
    cCheckKms,
    c:C_KMS
  };
}

/* Exact coasting-animation scale-factor stretch for a crest at comoving radius chiPos
   emitted by a galaxy at comoving radius d0:
   d(chi)/dt = -C_VIS / a(t)  =>  a(t)/a_emit = exp(A_DOT * (d0 - chiPos) / C_VIS).
   The illustrative animation exaggerates the cosmological expansion rate relative to the
   present-day low-z universe (~1.45x animated stretch vs ~1.07x real at 300 Mpc) while
   keeping local phase and group speed strictly invariant at C_VIS_MPC_PER_S everywhere. */
function waveCrestStretch(d0,chiPos,isCompact=false){
  const travelled=Math.max(0,d0-Math.max(0,Math.min(d0,chiPos)));
  const physicalRatio=Math.exp((A_DOT*travelled)/C_VIS_MPC_PER_S);
  const baseLam=isCompact?COMPACT_BASE_CREST_PX:BASE_CREST_PX;
  return {
    travelled,
    physicalRatio,
    displayStretch:physicalRatio,
    spacingPx:baseLam*physicalRatio
  };
}

/* Exact FLRW null-geodesic wave phase Phi(chi, t) = -2*pi*f_emit*t_emit(chi, t).
   Satisfies omega_local = -dPhi/dt = (2*pi*f_emit)/R(chi) and
   k_local = (-1/a(t))*dPhi/dchi = (2*pi*f_emit)/(C_VIS*R(chi)), so
   v_phase = omega_local / k_local === C_VIS_MPC_PER_S identically at every chi and t. */
function wavePhase(d0,chi,t,isCompact=false){
  const aNow=scaleFactor(t);
  const travelled=Math.max(0,d0-Math.max(0,Math.min(d0,chi)));
  const aEmit=aNow*Math.exp(-(A_DOT*travelled)/C_VIS_MPC_PER_S);
  const tEmit=(aEmit-SCALE_START)/A_DOT;
  const baseLam=isCompact?COMPACT_BASE_CREST_PX:BASE_CREST_PX;
  const scale=isCompact?COMPACT_SC.scale:DESKTOP_SC.scale;
  const lam0Mpc=baseLam/scale;
  const fEmitVis=C_VIS_MPC_PER_S/lam0Mpc;
  return -2*Math.PI*fEmitVis*tEmit;
}

/* Exact FLRW null geodesic for a tracked light packet launched from galaxy d0 at launchT.
   Local proper propagation speed relative to comoving space is identically C_VIS_MPC_PER_S. */
function signalState(d0,launchT,currentT,isCompact=false){
  const t0=clampTime(launchT);
  const tNow=Math.max(t0,clampTime(currentT));
  const aEmit=scaleFactor(t0);
  const aNow=scaleFactor(tNow);
  const rawChi=d0-(C_VIS_MPC_PER_S/A_DOT)*Math.log(aNow/aEmit);
  const chi=Math.max(0,rawChi);
  const arrived=rawChi<=1e-9;
  const aArrive=aEmit*Math.exp((A_DOT*d0)/C_VIS_MPC_PER_S);
  const tArrive=(aArrive-SCALE_START)/A_DOT;
  const aEffective=arrived?Math.min(aNow,aArrive):aNow;
  const progress=d0>0?Math.max(0,Math.min(1,(d0-chi)/d0)):1;
  const physicalRatio=aEffective/aEmit;
  const baseLam=isCompact?COMPACT_BASE_CREST_PX:BASE_CREST_PX;
  return {
    d0,
    launchT:t0,
    currentT:tNow,
    aEmit,
    aNow,
    aArrive,
    tArrive,
    chi,
    properRadius:aNow*chi,
    progress,
    arrived,
    physicalRatio,
    displayStretch:physicalRatio,
    spacingPx:baseLam*physicalRatio,
    localSpeedProper:C_VIS_MPC_PER_S
  };
}

function canCompleteBeforeEndpoint(d0,launchT){
  return signalState(d0,launchT,DURATION_S).arrived;
}

/* Local bounded RAF scheduler matching lab-playback.js pause-cancellation semantics:
   zero idle requestAnimationFrame callbacks when paused or at expansion endpoint. */
function createPlaybackLoop(active,step,clock,request,cancel){
  const clk=clock||(typeof performance!=='undefined'?performance:{now:()=>Date.now()});
  const req=request||(typeof requestAnimationFrame==='function'?requestAnimationFrame:cb=>setTimeout(()=>cb(clk.now()),16));
  const can=cancel||(typeof cancelAnimationFrame==='function'?cancelAnimationFrame:id=>clearTimeout(id));
  let pending=null,last=0;
  function tick(now){
    pending=null;
    if(!active())return;
    const prev=last;
    last=now;
    const dt=Math.min(Math.max(0,(now-prev)/1000),0.05);
    step(dt,now);
    if(active()&&pending===null)pending=req(tick);
  }
  function sync(){
    if(active()){
      if(pending===null){
        last=clk.now();
        pending=req(tick);
      }
    }else if(pending!==null){
      can(pending);
      pending=null;
    }
  }
  function isScheduled(){return pending!==null;}
  return {sync,isScheduled};
}

function createEl(parent,tag,attrs,text){
  const e=document.createElementNS(NS,tag);
  if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);
  if(text!==undefined)e.textContent=text;
  if(parent)parent.append(e);
  return e;
}

function fmt1(n){return Number.isFinite(n)?n.toFixed(1):'0.0';}
function fmtVal(x){
  if(typeof scientificDisplay==='function')return scientificDisplay(x,3);
  return Number(x.toPrecision(3)).toString();
}

function layoutCfg(compact){
  const vw=compact?COMPACT_VW:DESKTOP_VW;
  const vh=compact?COMPACT_VH:DESKTOP_VH;
  const sc=compact?COMPACT_SC:DESKTOP_SC;
  const cx=sc.x+sc.w/2;
  const cy=sc.y+sc.h/2;
  return {vw,vh,sc,cx,cy};
}

function toScreen(comovingXY,a,compact=false){
  const {sc,cx,cy}=layoutCfg(compact);
  return [cx+a*comovingXY[0]*sc.scale,cy-a*comovingXY[1]*sc.scale];
}

/* Build sinusoidal wave SVG path segments from galaxy (x0,y0) to observer (x1,y1)
   using exact FLRW null-geodesic phase wavePhase(d0, chi, t) so local wavelength widens
   as a(t)/a_emit while local phase velocity remains strictly invariant at C_VIS_MPC_PER_S. */
function buildWavePaths(x0,y0,x1,y1,d0,t,amp,isCompact){
  const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy);
  if(L<8)return ['','',''];
  const ux=dx/L,uy=dy/L;
  const nx=-uy,ny=ux;
  const steps=Math.max(40,Math.min(110,Math.round(L/(isCompact?2.4:2.8))));
  const pts=[];
  for(let i=0;i<=steps;i++){
    const frac=i/steps;
    const s=frac*L;
    const chi=d0*(1-frac);
    const phi=wavePhase(d0,chi,t,isCompact);
    const env=Math.min(1,frac*8)*Math.min(1,(1-frac)*8);
    const w=amp*env*Math.sin(phi);
    const px=x0+ux*s+nx*w;
    const py=y0+uy*s+ny*w;
    pts.push([px,py]);
  }
  const s1=Math.floor(steps/3),s2=Math.floor((2*steps)/3);
  function slicePath(aIdx,bIdx){
    let d=`M ${fmt1(pts[aIdx][0])} ${fmt1(pts[aIdx][1])}`;
    for(let k=aIdx+1;k<=bIdx;k++)d+=` L ${fmt1(pts[k][0])} ${fmt1(pts[k][1])}`;
    return d;
  }
  return [slicePath(0,s1),slicePath(s1,s2),slicePath(s2,steps)];
}

/* Persistent SVG DOM builder: creates galaxy buttons once per layout mode so
   mouse clicks, touch taps, and keyboard focus never break during animation. */
function ensureScene(svg,compact,onSelect,onBackgroundClick){
  const mode=compact?'compact':'desktop';
  if(svg._hlScene&&svg._hlScene.mode===mode)return svg._hlScene;

  const {vw,vh,sc,cx,cy}=layoutCfg(compact);
  svg.setAttribute('viewBox',`0 0 ${vw} ${vh}`);
  svg.replaceChildren();

  const defs=createEl(svg,'defs',{});
  const grad=createEl(defs,'radialGradient',{id:'hlSpaceBg',cx:'50%',cy:'50%',r:'68%'});
  createEl(grad,'stop',{offset:'0%','stop-color':'#111d33'});
  createEl(grad,'stop',{offset:'65%','stop-color':'#09101d'});
  createEl(grad,'stop',{offset:'100%','stop-color':'#050912'});
  const clip=createEl(defs,'clipPath',{id:'hlSpaceClip'});
  createEl(clip,'rect',{x:sc.x,y:sc.y,width:sc.w,height:sc.h,rx:8});

  const bgRect=createEl(svg,'rect',{x:0,y:0,width:vw,height:vh,rx:10,fill:'url(#hlSpaceBg)'});
  bgRect.addEventListener('click',()=>{if(onBackgroundClick)onBackgroundClick();});

  const root=createEl(svg,'g',{
    'data-hl-mode':'2d-animated-expanding',
    'data-hl-layout':mode,
    'data-hl-h0':String(H0)
  });

  const scene=createEl(root,'g',{'clip-path':'url(#hlSpaceClip)'});
  const sceneBg=createEl(scene,'rect',{x:sc.x,y:sc.y,width:sc.w,height:sc.h,fill:'transparent'});
  sceneBg.addEventListener('click',()=>{if(onBackgroundClick)onBackgroundClick();});

  for(const [sx,sy,sr] of BG_STARS){
    const bx=compact?sc.x+(sx/DESKTOP_VW)*sc.w:sx;
    const by=compact?sc.y+((sy-DESKTOP_SC.y)/DESKTOP_SC.h)*sc.h:sy;
    if(by>=sc.y&&by<=sc.y+sc.h){
      createEl(scene,'circle',{cx:fmt1(bx),cy:fmt1(by),r:sr,fill:'#cbd5e1','fill-opacity':'0.26','pointer-events':'none'});
    }
  }

  const gridG=createEl(scene,'g',{'data-hl-comoving-grid':'true','pointer-events':'none'});
  const wavesG=createEl(scene,'g',{'data-hl-waves':'true','pointer-events':'none'});
  const arrowsG=createEl(scene,'g',{'data-hl-arrows':'true','pointer-events':'none'});
  const signalG=createEl(scene,'g',{'data-hl-signal-layer':'true','pointer-events':'none'});

  /* Central fixed observer */
  const obsG=createEl(scene,'g',{'data-hl-observer':'true','pointer-events':'none'});
  const rRing=compact?10:12,rDot=compact?4:4.8,rTick=compact?14:16,rIn=compact?6.5:8;
  createEl(obsG,'circle',{cx:fmt1(cx),cy:fmt1(cy),r:rRing,fill:'rgba(45,212,191,0.18)',stroke:'#2dd4bf','stroke-width':2});
  createEl(obsG,'circle',{cx:fmt1(cx),cy:fmt1(cy),r:rDot,fill:'#2dd4bf'});
  createEl(obsG,'line',{x1:fmt1(cx-rTick),y1:fmt1(cy),x2:fmt1(cx-rIn),y2:fmt1(cy),stroke:'#2dd4bf','stroke-width':1.5});
  createEl(obsG,'line',{x1:fmt1(cx+rIn),y1:fmt1(cy),x2:fmt1(cx+rTick),y2:fmt1(cy),stroke:'#2dd4bf','stroke-width':1.5});
  createEl(obsG,'line',{x1:fmt1(cx),y1:fmt1(cy-rTick),x2:fmt1(cx),y2:fmt1(cy-rIn),stroke:'#2dd4bf','stroke-width':1.5});
  createEl(obsG,'line',{x1:fmt1(cx),y1:fmt1(cy+rIn),x2:fmt1(cx),y2:fmt1(cy+rTick),stroke:'#2dd4bf','stroke-width':1.5});
  const obsPillW=compact?62:68,obsPillH=compact?18:19;
  const obsLblG=createEl(obsG,'g',{'data-hl-label':'observer'});
  createEl(obsLblG,'rect',{x:fmt1(cx-obsPillW/2),y:fmt1(cy+14),width:obsPillW,height:obsPillH,rx:5,fill:'rgba(15,23,42,0.92)',stroke:'#2dd4bf','stroke-width':1});
  createEl(obsLblG,'text',{x:fmt1(cx),y:fmt1(cy+14+obsPillH*0.72),'text-anchor':'middle','font-size':compact?10.5:11,'font-weight':700,fill:'#5eead4'},'Observer');

  /* Persistent wave + arrow + galaxy node pools */
  const waveNodes={};
  const arrowNodes={};
  const galaxyNodes={};
  const galaxiesG=createEl(scene,'g',{'data-hl-galaxies':'true'});

  for(const g of GALAXIES){
    const wg=createEl(wavesG,'g',{'data-hl-wave':g.id});
    const wGlow=createEl(wg,'path',{fill:'none',stroke:'rgba(251,191,36,0.22)','stroke-width':6,'stroke-linecap':'round',visibility:'hidden'});
    const wSeg0=createEl(wg,'path',{fill:'none',stroke:'#38bdf8','stroke-width':1.5,'stroke-linecap':'round'});
    const wSeg1=createEl(wg,'path',{fill:'none',stroke:'#fbbf24','stroke-width':1.5,'stroke-linecap':'round'});
    const wSeg2=createEl(wg,'path',{fill:'none',stroke:'#fb7185','stroke-width':1.5,'stroke-linecap':'round'});
    waveNodes[g.id]={group:wg,glow:wGlow,segs:[wSeg0,wSeg1,wSeg2]};

    const ag=createEl(arrowsG,'g',{'data-hl-vel-galaxy':g.id});
    const aLine=createEl(ag,'line',{stroke:'#93c5fd','stroke-width':1.6,'stroke-linecap':'round'});
    const aHead=createEl(ag,'polygon',{fill:'#93c5fd'});
    arrowNodes[g.id]={group:ag,line:aLine,head:aHead};

    const gg=createEl(galaxiesG,'g',{
      class:'hl-galaxy-node',
      'data-hl-galaxy':g.id,
      'data-hl-d0':String(g.d0),
      'data-hl-comoving':`${g.comoving[0].toFixed(2)},${g.comoving[1].toFixed(2)}`,
      role:'button',
      tabindex:'0',
      'aria-pressed':'false',
      'aria-label':`Galaxy ${g.id}, present-day distance ${g.d0} Mpc, click to inspect`,
      style:'cursor:pointer'
    });
    const hit=createEl(gg,'circle',{class:'hl-hit',cx:0,cy:0,r:sc.hitR,fill:'transparent','data-hl-hit':g.id});
    const selRing=createEl(gg,'circle',{cx:0,cy:0,r:compact?11.5:13.5,fill:'rgba(251,191,36,0.20)',stroke:'#fbbf24','stroke-width':2.2,visibility:'hidden'});
    const halo=createEl(gg,'circle',{cx:0,cy:0,r:compact?7.2:8.5,fill:'rgba(147,197,253,0.18)'});
    const core=createEl(gg,'circle',{cx:0,cy:0,r:compact?4.0:4.8,fill:'#e0f2fe',stroke:'#0f172a','stroke-width':1});
    const lblBg=createEl(gg,'rect',{x:-15,y:-(compact?23:25),width:30,height:compact?15:16,rx:4,fill:'rgba(15,23,42,0.88)',stroke:'#475569','stroke-width':0.9,'pointer-events':'none'});
    const lblTxt=createEl(gg,'text',{x:0,y:-(compact?12.2:13.5),'text-anchor':'middle','font-size':compact?10:10.5,'font-weight':700,fill:'#e2e8f0','pointer-events':'none'},g.id);

    gg.addEventListener('click',ev=>{
      ev.stopPropagation();
      if(onSelect)onSelect(g.id);
    });
    gg.addEventListener('keydown',ev=>{
      if(ev.key==='Enter'||ev.key===' '){
        ev.preventDefault();
        ev.stopPropagation();
        if(onSelect)onSelect(g.id);
      }
    });
    galaxyNodes[g.id]={group:gg,hit,selRing,halo,core,lblBg,lblTxt};
  }

  /* Persistent HUD & Legend */
  let hudL1,hudL2,hudR1,hudR2,legTxt;
  if(compact){
    const hL=createEl(root,'g',{'data-hl-frame-hud':'true'});
    createEl(hL,'rect',{x:8,y:6,width:404,height:32,rx:7,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1});
    hudL1=createEl(hL,'text',{x:16,y:26,'font-size':12,'font-weight':700,fill:'#5eead4'},'');

    const hR=createEl(root,'g',{'data-hl-status-hud':'true'});
    createEl(hR,'rect',{x:8,y:41,width:404,height:30,rx:7,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1});
    hudR1=createEl(hR,'text',{x:16,y:60,'font-size':11.5,'font-weight':600,fill:'#fde68a'},'');
    hudL2=null;hudR2=null;

    const leg=createEl(root,'g',{'data-hl-legend':'true'});
    createEl(leg,'rect',{x:8,y:498,width:404,height:54,rx:7,fill:'rgba(15,23,42,0.92)',stroke:'#1e293b','stroke-width':1});
    legTxt=createEl(leg,'text',{x:16,y:518,'font-size':11,'font-weight':600,fill:'#cbd5e1'},'Illustrative expansion rate · Local light speed c invariant');
    createEl(leg,'text',{x:16,y:538,'font-size':10.5,fill:'#94a3b8'},'Not to physical scale · Tap any galaxy to inspect');
  }else{
    const hL=createEl(root,'g',{'data-hl-frame-hud':'true'});
    createEl(hL,'rect',{x:14,y:10,width:460,height:44,rx:8,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1});
    hudL1=createEl(hL,'text',{x:26,y:28,'font-size':12.5,'font-weight':700,fill:'#5eead4'},'');
    hudL2=createEl(hL,'text',{x:26,y:45,'font-size':11,fill:'#cbd5e1'},'');

    const hR=createEl(root,'g',{'data-hl-status-hud':'true'});
    createEl(hR,'rect',{x:490,y:10,width:536,height:44,rx:8,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1});
    hudR1=createEl(hR,'text',{x:502,y:28,'font-size':12.5,'font-weight':700,fill:'#fde68a'},'');
    hudR2=createEl(hR,'text',{x:502,y:45,'font-size':11,fill:'#cbd5e1'},'');

    const leg=createEl(root,'g',{'data-hl-legend':'true'});
    createEl(leg,'rect',{x:14,y:566,width:1012,height:42,rx:8,fill:'rgba(15,23,42,0.92)',stroke:'#1e293b','stroke-width':1});
    createEl(leg,'circle',{cx:30,cy:587,r:5,fill:'rgba(45,212,191,0.2)',stroke:'#2dd4bf','stroke-width':1.6});
    createEl(leg,'circle',{cx:30,cy:587,r:2,fill:'#2dd4bf'});
    createEl(leg,'text',{x:41,y:591,'font-size':11.5,'font-weight':600,fill:'#e2e8f0'},'Observer');
    createEl(leg,'circle',{cx:114,cy:587,r:5,fill:'#fbbf24',stroke:'#fef3c7','stroke-width':1});
    createEl(leg,'text',{x:125,y:591,'font-size':11.5,'font-weight':600,fill:'#fde68a'},'Selected galaxy');
    createEl(leg,'circle',{cx:236,cy:587,r:4.5,fill:'#e0f2fe','fill-opacity':'0.5'});
    createEl(leg,'text',{x:246,y:591,'font-size':11.5,fill:'#cbd5e1'},'Unselected');
    legTxt=createEl(leg,'text',{x:1014,y:591,'text-anchor':'end','font-size':11.2,fill:'#cbd5e1'},
      'Illustrative expansion rate · Local light speed c invariant · Not to physical scale');
  }

  svg._hlScene={mode,root,scene,gridG,wavesG,arrowsG,signalG,waveNodes,arrowNodes,galaxyNodes,hudL1,hudL2,hudR1,hudR2,legTxt,lastGridA:-1};
  return svg._hlScene;
}

function updateArrow(node,x1,y1,x2,y2,color,width,opacity){
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(len<2){
    node.group.setAttribute('visibility','hidden');
    return;
  }
  node.group.setAttribute('visibility','visible');
  node.group.setAttribute('opacity',String(opacity));
  node.line.setAttribute('x1',fmt1(x1));
  node.line.setAttribute('y1',fmt1(y1));
  node.line.setAttribute('x2',fmt1(x2));
  node.line.setAttribute('y2',fmt1(y2));
  node.line.setAttribute('stroke',color);
  node.line.setAttribute('stroke-width',String(width));
  const ang=Math.atan2(dy,dx),head=width>2?7.5:5.5;
  const p1x=x2-head*Math.cos(ang-0.44),p1y=y2-head*Math.sin(ang-0.44);
  const p2x=x2-head*Math.cos(ang+0.44),p2y=y2-head*Math.sin(ang+0.44);
  node.head.setAttribute('points',`${fmt1(x2)},${fmt1(y2)} ${fmt1(p1x)},${fmt1(p1y)} ${fmt1(p2x)},${fmt1(p2y)}`);
  node.head.setAttribute('fill',color);
}

function render(svg,state){
  const {
    t=0,
    playing=false,
    endpointReached=false,
    selectedId=null,
    showWaves=true,
    signal=null,
    compact=false,
    onSelect=null,
    onBackgroundClick=null
  }=state;

  const a=scaleFactor(t);
  const {vw,sc,cx,cy}=layoutCfg(compact);
  const svgRect=svg.getBoundingClientRect?svg.getBoundingClientRect():null;
  const cssPerVb=(svgRect&&svgRect.width>0)?(svgRect.width/vw):1;
  const minPairVb=compact?54.5:75.5;
  const hitR=Math.min((minPairVb/2)-0.4,Math.max(sc.hitR,Math.ceil((22.5/cssPerVb)*10)/10));
  const s=ensureScene(svg,compact,onSelect,onBackgroundClick);

  s.root.setAttribute('data-hl-t',t.toFixed(4));
  s.root.setAttribute('data-hl-scale-a',a.toFixed(4));
  s.root.setAttribute('data-hl-playing',String(Boolean(playing)));
  s.root.setAttribute('data-hl-endpoint',String(Boolean(endpointReached)));
  s.root.setAttribute('data-hl-selected-id',selectedId||'');
  s.root.setAttribute('data-hl-show-waves',String(Boolean(showWaves)));
  s.root.setAttribute('data-hl-has-signal',String(Boolean(signal)));

  /* 1. Comoving grid (rebuilt only when a changes meaningfully) */
  if(Math.abs(s.lastGridA-a)>1e-4){
    s.lastGridA=a;
    s.gridG.replaceChildren();
    s.gridG.setAttribute('data-hl-grid-proper-step',(GRID_STEP_MPC*a).toFixed(2));
    const stepPx=GRID_STEP_MPC*a*sc.scale;
    const maxKx=Math.ceil((sc.w/2)/stepPx)+1;
    const maxKy=Math.ceil((sc.h/2)/stepPx)+1;
    for(let k=-maxKx;k<=maxKx;k++){
      const px=cx+k*stepPx;
      if(px>=sc.x&&px<=sc.x+sc.w){
        createEl(s.gridG,'line',{
          x1:fmt1(px),y1:sc.y,x2:fmt1(px),y2:sc.y+sc.h,
          stroke:k===0?'rgba(148,163,184,0.30)':'rgba(148,163,184,0.14)',
          'stroke-width':k===0?1.1:0.85,
          'stroke-dasharray':k===0?'':'4 4'
        });
      }
    }
    for(let k=-maxKy;k<=maxKy;k++){
      const py=cy-k*stepPx;
      if(py>=sc.y&&py<=sc.y+sc.h){
        createEl(s.gridG,'line',{
          x1:sc.x,y1:fmt1(py),x2:sc.x+sc.w,y2:fmt1(py),
          stroke:k===0?'rgba(148,163,184,0.30)':'rgba(148,163,184,0.14)',
          'stroke-width':k===0?1.1:0.85,
          'stroke-dasharray':k===0?'':'4 4'
        });
      }
    }
  }

  /* 2. Galaxies, velocity arrows, and in-flight stretching light waves */
  const hasSelection=Boolean(selectedId&&getGalaxy(selectedId));
  for(const g of GALAXIES){
    const isSel=g.id===selectedId;
    const [gx,gy]=toScreen(g.comoving,a,compact);
    const v0=H0*g.d0;
    const opacity=isSel?1.0:(hasSelection?0.34:0.54);

    /* Galaxy node */
    const gn=s.galaxyNodes[g.id];
    gn.group.setAttribute('transform',`translate(${fmt1(gx)},${fmt1(gy)})`);
    gn.hit.setAttribute('r',fmt1(hitR));
    gn.group.setAttribute('opacity',opacity.toFixed(2));
    gn.group.setAttribute('data-hl-selected',String(isSel));
    gn.group.setAttribute('data-hl-opacity',opacity.toFixed(2));
    gn.group.setAttribute('data-hl-proper',`${(a*g.comoving[0]).toFixed(2)},${(a*g.comoving[1]).toFixed(2)}`);
    gn.group.setAttribute('aria-pressed',String(isSel));
    gn.selRing.setAttribute('visibility',isSel?'visible':'hidden');
    gn.core.setAttribute('fill',isSel?'#fbbf24':'#e0f2fe');
    gn.lblBg.setAttribute('stroke',isSel?'#fbbf24':'#475569');
    gn.lblTxt.setAttribute('fill',isSel?'#fde68a':'#e2e8f0');

    /* Distance-proportional recession velocity arrow (radial outward) */
    const ux=Math.cos(g.angleRad),uy=-Math.sin(g.angleRad);
    const arrowLen=v0*sc.velScale;
    const startOff=isSel?(compact?12:14):(compact?7:8.5);
    const ax1=gx+ux*startOff,ay1=gy+uy*startOff;
    const ax2=ax1+ux*arrowLen,ay2=ay1+uy*arrowLen;
    updateArrow(
      s.arrowNodes[g.id],
      ax1,ay1,ax2,ay2,
      isSel?'#fbbf24':'#60a5fa',
      isSel?(compact?2.1:2.4):(compact?1.2:1.5),
      isSel?0.96:(hasSelection?0.24:0.44)
    );
    s.arrowNodes[g.id].group.setAttribute('data-hl-vel-speed',v0.toFixed(1));
    s.arrowNodes[g.id].group.setAttribute('data-hl-vel-px',arrowLen.toFixed(2));

    /* In-flight light wave propagating from galaxy toward observer */
    const wn=s.waveNodes[g.id];
    if(showWaves){
      wn.group.setAttribute('visibility','visible');
      const waveOp=isSel?0.96:(hasSelection?0.11:0.20);
      wn.group.setAttribute('opacity',waveOp.toFixed(2));
      const amp=isSel?(compact?5.2:6.4):(compact?2.4:3.2);
      const [p0,p1,p2]=buildWavePaths(gx,gy,cx,cy,g.d0,t,amp,compact);
      wn.segs[0].setAttribute('d',p0);
      wn.segs[1].setAttribute('d',p1);
      wn.segs[2].setAttribute('d',p2);
      const sw=isSel?(compact?2.0:2.3):(compact?1.0:1.25);
      for(const seg of wn.segs)seg.setAttribute('stroke-width',String(sw));
      if(isSel){
        wn.glow.setAttribute('visibility','visible');
        wn.glow.setAttribute('d',`${p0} ${p1} ${p2}`);
      }else{
        wn.glow.setAttribute('visibility','hidden');
      }
    }else{
      wn.group.setAttribute('visibility','hidden');
    }
  }

  /* 3. Tracked individual light signal packet */
  s.signalG.replaceChildren();
  let activeSig=null;
  if(signal&&getGalaxy(signal.galaxyId)){
    const sg=getGalaxy(signal.galaxyId);
    activeSig=signalState(sg.d0,signal.launchT,t,compact);
    const ux=Math.cos(sg.angleRad),uy=-Math.sin(sg.angleRad);
    const [gx,gy]=toScreen(sg.comoving,a,compact);
    const px=cx+activeSig.properRadius*sc.scale*ux;
    const py=cy+activeSig.properRadius*sc.scale*uy;

    const pktG=createEl(s.signalG,'g',{
      'data-hl-signal-packet':sg.id,
      'data-hl-signal-progress':activeSig.progress.toFixed(4),
      'data-hl-signal-stretch':activeSig.physicalRatio.toFixed(4),
      'data-hl-signal-arrived':String(activeSig.arrived)
    });
    if(activeSig.arrived){
      createEl(pktG,'circle',{cx:fmt1(cx),cy:fmt1(cy),r:compact?16:20,fill:'none',stroke:'#fb7185','stroke-width':2.5,'stroke-dasharray':'4 3'});
      createEl(pktG,'circle',{cx:fmt1(cx),cy:fmt1(cy),r:compact?6:7,fill:'rgba(251,113,133,0.45)'});
      const brG=createEl(pktG,'g',{
        'data-hl-crest-bracket':'true',
        'data-hl-bracket-px':activeSig.spacingPx.toFixed(2),
        'data-hl-bracket-ratio':activeSig.physicalRatio.toFixed(4)
      });
      const bx=cx,by=cy-(compact?30:34);
      createEl(brG,'rect',{x:fmt1(bx-56),y:fmt1(by-12),width:112,height:19,rx:5,fill:'rgba(15,23,42,0.94)',stroke:'#fbbf24','stroke-width':1.1});
      createEl(brG,'text',{x:fmt1(bx),y:fmt1(by+1),'text-anchor':'middle','font-size':compact?10:10.8,'font-weight':700,fill:'#fde68a'},
        `Arrived · λ = ${activeSig.physicalRatio.toFixed(2)}× λ₀`);
    }else{
      /* Render 3 stretched wave crests centred at packet position */
      const lamPx=activeSig.spacingPx;
      const halfSpan=Math.min(compact?26:34,lamPx*1.65);
      const nx=-uy,ny=ux;
      const inUx=-ux,inUy=-uy;
      let dStr='';
      const segs=36;
      for(let i=0;i<=segs;i++){
        const u=(i/segs)*2-1;
        const along=u*halfSpan;
        const env=Math.cos(u*Math.PI/2);
        const w=(compact?7.2:9.2)*env*Math.cos((2*Math.PI*along)/lamPx);
        const x=px+inUx*along+nx*w;
        const y=py+inUy*along+ny*w;
        dStr+=(i===0?'M ':' L ')+`${fmt1(x)} ${fmt1(y)}`;
      }
      createEl(pktG,'circle',{cx:fmt1(px),cy:fmt1(py),r:compact?11:13,fill:'rgba(251,113,133,0.22)',stroke:'#fda4af','stroke-width':1.4});
      createEl(pktG,'path',{d:dStr,fill:'none',stroke:'#ffffff','stroke-width':compact?2.4:2.8,'stroke-linecap':'round'});
      /* Guide line from emitting galaxy to packet */
      createEl(pktG,'line',{x1:fmt1(gx),y1:fmt1(gy),x2:fmt1(px),y2:fmt1(py),stroke:'rgba(253,164,175,0.45)','stroke-width':1.2,'stroke-dasharray':'3 3'});

      /* Live crest-spacing bracket spanning exactly one adjacent crest-to-crest wavelength lamPx */
      const side=(ny<0)?1:-1;
      const bOff=(compact?15:18)*side;
      const tick=compact?4.0:4.8;
      const bx1=px-inUx*(lamPx/2)+nx*bOff,by1=py-inUy*(lamPx/2)+ny*bOff;
      const bx2=px+inUx*(lamPx/2)+nx*bOff,by2=py+inUy*(lamPx/2)+ny*bOff;
      const brG=createEl(pktG,'g',{
        'data-hl-crest-bracket':'true',
        'data-hl-bracket-px':lamPx.toFixed(2),
        'data-hl-bracket-ratio':activeSig.physicalRatio.toFixed(4)
      });
      createEl(brG,'line',{x1:fmt1(bx1),y1:fmt1(by1),x2:fmt1(bx2),y2:fmt1(by2),stroke:'#fbbf24','stroke-width':1.8,'stroke-linecap':'round'});
      createEl(brG,'line',{x1:fmt1(bx1-nx*tick*side),y1:fmt1(by1-ny*tick*side),x2:fmt1(bx1+nx*tick*0.5*side),y2:fmt1(by1+ny*tick*0.5*side),stroke:'#fbbf24','stroke-width':1.8,'stroke-linecap':'round'});
      createEl(brG,'line',{x1:fmt1(bx2-nx*tick*side),y1:fmt1(by2-ny*tick*side),x2:fmt1(bx2+nx*tick*0.5*side),y2:fmt1(by2+ny*tick*0.5*side),stroke:'#fbbf24','stroke-width':1.8,'stroke-linecap':'round'});
      const lOff=(compact?29:33)*side;
      const lx=Math.max(sc.x+46,Math.min(sc.x+sc.w-46,px+nx*lOff));
      const ly=Math.max(sc.y+18,Math.min(sc.y+sc.h-14,py+ny*lOff));
      createEl(brG,'rect',{x:fmt1(lx-42),y:fmt1(ly-10),width:84,height:17,rx:4,fill:'rgba(15,23,42,0.92)',stroke:'#fbbf24','stroke-width':1});
      createEl(brG,'text',{x:fmt1(lx),y:fmt1(ly+2),'text-anchor':'middle','font-size':compact?9.8:10.5,'font-weight':700,fill:'#fde68a'},
        `λ = ${activeSig.physicalRatio.toFixed(2)}× λ₀`);
    }
  }

  /* 4. Update HUD text */
  const selG=selectedId?getGalaxy(selectedId):null;
  const statusTag=endpointReached?'Endpoint':(playing?'Expanding':'Paused');
  if(compact){
    s.hudL1.textContent=`H₀ = 70 km/s/Mpc · a = ${a.toFixed(2)} · ${statusTag}`;
    if(activeSig&&signal){
      s.hudR1.textContent=activeSig.arrived
        ? `Signal (${signal.galaxyId}) arrived · stretch ${activeSig.physicalRatio.toFixed(2)}× (c invariant)`
        : `Signal (${signal.galaxyId}): ${Math.round(activeSig.progress*100)}% · stretch ${activeSig.physicalRatio.toFixed(2)}×`;
    }else if(selG){
      s.hudR1.textContent=`Selected ${selG.id}: d₀ = ${selG.d0} Mpc · d(a) = ${fmtVal(a*selG.d0)} Mpc`;
    }else{
      s.hudR1.textContent='Overview: tap any galaxy to inspect measurements';
    }
  }else{
    s.hudL1.textContent=`H₀ = 70 km/s/Mpc (fixed) · Scale factor a = ${a.toFixed(2)} (${statusTag})`;
    s.hudL2.textContent=`Comoving grid: ${GRID_STEP_MPC} Mpc fixed · Proper grid: ${(GRID_STEP_MPC*a).toFixed(1)} Mpc · H(t) decreases as a grows`;
    if(activeSig&&signal){
      s.hudR1.textContent=activeSig.arrived
        ? `Tracked light signal from ${signal.galaxyId} arrived at Observer`
        : `Following light signal from ${signal.galaxyId}: ${Math.round(activeSig.progress*100)}% to Observer`;
      s.hudR2.textContent=(signal.restartedForSignal?'Restarted from a = 1.00 to complete transit · ':'')
        +`Stretch a/a_emit = ${activeSig.physicalRatio.toFixed(2)}× · Local speed c invariant`;
    }else if(selG){
      const m=galaxyMetrics(selG.id,a);
      s.hudR1.textContent=`Selected ${selG.id}: d₀ = ${m.d0} Mpc · Present-day v₀ = ${fmtVal(m.v0)} km/s`;
      s.hudR2.textContent=`Proper d(a) = ${fmtVal(m.dProper)} Mpc · Low-z approx: z ≈ ${fmtVal(m.z)} · Hα = ${fmtVal(m.lambdaObs)} nm`;
    }else{
      s.hudR1.textContent='Overview: all 12 galaxies visible (click or tap any galaxy)';
      s.hudR2.textContent='More distant galaxies recede faster; light crests stretch in expanding space';
    }
  }
}

window.OSCHubble2D=Object.freeze({
  H0,
  C_KMS,
  HA_REST_NM,
  F_EMIT_THZ,
  SCALE_START,
  SCALE_MAX,
  DURATION_S,
  A_DOT,
  C_VIS_MPC_PER_S,
  BASE_CREST_PX,
  COMPACT_BASE_CREST_PX,
  GRID_STEP_MPC,
  DESKTOP_VW,
  DESKTOP_VH,
  DESKTOP_SC,
  COMPACT_VW,
  COMPACT_VH,
  COMPACT_SC,
  GALAXIES,
  getGalaxy,
  scaleFactor,
  hubbleRateAnim,
  properDistance,
  coastingRedshift,
  galaxyMetrics,
  waveCrestStretch,
  wavePhase,
  signalState,
  canCompleteBeforeEndpoint,
  createPlaybackLoop,
  toScreen,
  render
});
})();
