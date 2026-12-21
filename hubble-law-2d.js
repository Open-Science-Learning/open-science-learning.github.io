/* 2D dark-space expanding-universe & observer-frame invariance renderer for Hubble's Law.
   Consumes window.OSCModels.hubbleValues / hubbleOlsSlope as the single source of truth.
   Strictly event-driven: zero idle animation loops, zero WebGL dependency. */
(()=>{
const NS='http://www.w3.org/2000/svg';
const C_KMS=299792.458;
const HA_REST_NM=656.47;
const SCALE_MIN=0.70;
const SCALE_MAX=1.40;
const SCALE_EMIT=0.70;
const GRID_STEP_MPC=50;
const MPC_TO_PX=1.15;
const VEL_PX_PER_KMS=0.0040;
const ORIGIN_X=400;
const ORIGIN_Y=230;
const COMPACT_MPC_TO_PX=0.45;
const COMPACT_VEL_PX_PER_KMS=0.0018;
const COMPACT_ORIGIN_X=148;
const COMPACT_ORIGIN_Y=236;

/* Fixed, deterministic 2D galaxy population in comoving Mpc inside [-145, +145] x [-105, +105].
   Observer A sits at (0, 0); Observer B sits off-centre at (80, 64).
   Comoving coordinates NEVER move when switching observers or changing scale factor a. */
const GALAXIES=Object.freeze([
  {id:'A',label:'Obs A',comoving:Object.freeze([0,0])},
  {id:'B',label:'Obs B',comoving:Object.freeze([80,64])},
  {id:'G1',comoving:Object.freeze([-132,-76])},
  {id:'G2',comoving:Object.freeze([-118,62])},
  {id:'G3',comoving:Object.freeze([-104,-24])},
  {id:'G4',comoving:Object.freeze([-86,88])},
  {id:'G5',comoving:Object.freeze([-74,-92])},
  {id:'G6',comoving:Object.freeze([-58,34])},
  {id:'G7',comoving:Object.freeze([-46,-46])},
  {id:'G8',comoving:Object.freeze([-32,96])},
  {id:'G9',comoving:Object.freeze([-18,-84])},
  {id:'G10',comoving:Object.freeze([14,72])},
  {id:'G11',comoving:Object.freeze([28,-66])},
  {id:'G12',comoving:Object.freeze([48,46])},
  {id:'G13',comoving:Object.freeze([62,-92])},
  {id:'G14',comoving:Object.freeze([118,84])},
  {id:'G15',comoving:Object.freeze([108,38])},
  {id:'G16',comoving:Object.freeze([122,-84])},
  {id:'G17',comoving:Object.freeze([136,88])},
  {id:'G18',comoving:Object.freeze([140,-24])},
  {id:'G19',comoving:Object.freeze([-140,18])},
  {id:'G20',comoving:Object.freeze([-92,16])},
  {id:'G21',comoving:Object.freeze([-26,42])},
  {id:'G22',comoving:Object.freeze([42,-30])}
]);

/* Subtle decorative background stars (fixed in screen pixels, visually distinct from comoving galaxies) */
const BG_STARS=Object.freeze([
  [44,96,0.9],[112,142,1.1],[184,88,0.8],[266,118,1.0],[334,94,0.7],
  [512,92,1.0],[604,108,0.8],[718,86,1.1],[842,102,0.9],[958,94,1.0],
  [68,214,0.8],[156,288,1.0],[248,342,0.8],[364,366,1.1],[548,358,0.9],
  [684,334,0.8],[796,296,1.0],[914,344,0.9],[988,224,1.1],[876,178,0.8],
  [622,196,0.7],[484,154,0.9],[298,212,0.8],[94,358,1.0],[744,148,0.9]
]);

function getGalaxy(id){
  return GALAXIES.find(g=>g.id===id)||GALAXIES[0];
}

function properDistance(chi,a=1){
  return a*chi;
}

function illustrativePhotonStretch(a=1,aEmit=SCALE_EMIT){
  const ratio=a/aEmit;
  return {aEmit,a,ratio,illustrativeZ:ratio-1};
}

function olsSlope(pairs){
  if(typeof window!=='undefined'&&window.OSCModels&&window.OSCModels.hubbleOlsSlope){
    return window.OSCModels.hubbleOlsSlope(pairs);
  }
  let sdv=0,sdd=0;
  for(const [di,vi] of pairs){sdv+=di*vi;sdd+=di*di;}
  return sdd>0?sdv/sdd:0;
}

/* Observer-relative quantities for the selected target galaxy at fixed comoving coordinate (targetX, 0).
   The target never moves in comoving space when switching observers; its relative separation,
   recession velocity vector v = H0 * (r_T - r_O), low-z redshift, and H-alpha shift update to the active frame. */
function targetRelative(H,targetX,observerId='A',a=1){
  const obs=getGalaxy(observerId);
  const [ox,oy]=obs.comoving;
  const comoving=[targetX,0];
  const proper=[a*targetX,0];
  const observerProper=[a*ox,a*oy];
  const dx=targetX-ox,dy=-oy;
  const d0=Math.hypot(dx,dy);
  const dProper=properDistance(d0,a);
  const vel0=[H*dx,H*dy];
  const mv=(typeof window!=='undefined'&&window.OSCModels&&window.OSCModels.hubbleValues)
    ? window.OSCModels.hubbleValues(H,d0,0)
    : {v:H*d0,z:(H*d0)/C_KMS,lambda:HA_REST_NM*(1+(H*d0)/C_KMS)};
  return {
    observerId:obs.id,
    comoving,
    proper,
    observerComoving:obs.comoving,
    observerProper,
    dr0:[dx,dy],
    d0,
    dProper,
    vel0,
    speed0:mv.v,
    z0:mv.z,
    lambda:mv.lambda
  };
}

/* Pure observer-frame transformation for present-day Hubble flow:
   v_{iO} = H0 * (r_{i,0} - r_{O,0}), while comoving coordinates remain fixed
   and proper positions scale as r_i(a) = a * chi_i. */
function observerFrame(H,observerId='A',a=1){
  const obs=getGalaxy(observerId);
  const [ox,oy]=obs.comoving;
  const entries=[];
  const pairs=[];
  for(const g of GALAXIES){
    const [gx,gy]=g.comoving;
    const dx=gx-ox,dy=gy-oy;
    const d0=Math.hypot(dx,dy);
    const dProper=properDistance(d0,a);
    const vx=H*dx,vy=H*dy;
    const speed0=H*d0;
    const z0=speed0/C_KMS;
    const isObserver=g.id===obs.id;
    entries.push({
      id:g.id,
      label:g.label||'',
      comoving:g.comoving,
      proper:[a*gx,a*gy],
      dr0:[dx,dy],
      d0,
      dProper,
      vel0:[vx,vy],
      speed0,
      z0,
      isObserver
    });
    if(d0>1e-12)pairs.push([d0,speed0]);
  }
  return {
    observerId:obs.id,
    observerComoving:obs.comoving,
    observerProper:[a*ox,a*oy],
    H,
    a,
    entries,
    recoveredH:olsSlope(pairs)
  };
}

function createEl(parent,tag,attrs,text){
  const e=document.createElementNS(NS,tag);
  for(const k in attrs)e.setAttribute(k,attrs[k]);
  if(text!==undefined)e.textContent=text;
  parent.append(e);
  return e;
}

function fmt(n){return Number.isFinite(n)?n.toFixed(1):'0';}
function fmtVal(x){
  if(typeof scientificDisplay==='function')return scientificDisplay(x,3);
  return Number(x.toPrecision(3)).toString();
}

function speedColor(speed){
  if(speed<6500)return '#38bdf8';
  if(speed<13000)return '#fbbf24';
  return '#fb7185';
}

function drawArrow2D(parent,x1,y1,x2,y2,opts){
  const c=opts.color||'#38bdf8';
  const w=opts.width||2.0;
  const head=opts.head||7.5;
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(len<1.5)return;
  if(opts.halo){
    createEl(parent,'line',{
      x1:fmt(x1),y1:fmt(y1),x2:fmt(x2),y2:fmt(y2),
      stroke:'rgba(7,12,20,0.82)','stroke-width':w+2.4,'stroke-linecap':'round'
    });
  }
  const attrs={x1:fmt(x1),y1:fmt(y1),x2:fmt(x2),y2:fmt(y2),stroke:c,'stroke-width':w,'stroke-linecap':'round'};
  if(opts.opacity!==undefined)attrs['stroke-opacity']=opts.opacity;
  createEl(parent,'line',attrs);
  if(len<5)return;
  const ang=Math.atan2(dy,dx);
  const a1=ang-0.44,a2=ang+0.44;
  const p1x=x2-head*Math.cos(a1),p1y=y2-head*Math.sin(a1);
  const p2x=x2-head*Math.cos(a2),p2y=y2-head*Math.sin(a2);
  createEl(parent,'polygon',{
    points:`${fmt(x2)},${fmt(y2)} ${fmt(p1x)},${fmt(p1y)} ${fmt(p2x)},${fmt(p2y)}`,
    fill:c
  });
}

function drawPill(parent,cx,cy,text,opts,bounds){
  const fontSize=opts.fontSize||11.5;
  const padX=opts.padX||8,h=opts.h||20;
  const estW=Math.max(46,text.length*(fontSize*0.58)+padX*2);
  const minX=bounds?bounds.minX:22,maxX=bounds?bounds.maxX:1018;
  const minY=bounds?bounds.minY:76,maxY=bounds?bounds.maxY:368;
  const x=Math.max(minX,Math.min(maxX-estW,cx-estW/2));
  const y=Math.max(minY,Math.min(maxY-h,cy-h/2));
  const g=createEl(parent,'g',{'data-hl-label':opts.id||''});
  createEl(g,'rect',{
    x:fmt(x),y:fmt(y),width:fmt(estW),height:h,rx:6,
    fill:opts.bg||'rgba(15,23,42,0.92)',
    stroke:opts.border||'#475569','stroke-width':1.1
  });
  createEl(g,'text',{
    x:fmt(x+estW/2),y:fmt(y+h*0.7),'text-anchor':'middle',
    'font-size':fontSize,'font-weight':700,fill:opts.fill||'#f8fafc'
  },text);
}

function toScreen(properXY,compact=false){
  const ox=compact?COMPACT_ORIGIN_X:ORIGIN_X;
  const oy=compact?COMPACT_ORIGIN_Y:ORIGIN_Y;
  const scale=compact?COMPACT_MPC_TO_PX:MPC_TO_PX;
  return [ox+properXY[0]*scale,oy-properXY[1]*scale];
}

function render(svg,state){
  const {H,d,a=1,observerId='A',showVelField=true,compact=false}=state;
  const frame=observerFrame(H,observerId,a);
  const targ=targetRelative(H,d,observerId,a);
  const stretch=illustrativePhotonStretch(a,SCALE_EMIT);

  const vw=compact?420:1040;
  const vh=compact?488:500;
  const scX=compact?8:14,scY=compact?112:72,scW=compact?404:1012,scH=compact?248:316;
  const ox=compact?COMPACT_ORIGIN_X:ORIGIN_X;
  const oy=compact?COMPACT_ORIGIN_Y:ORIGIN_Y;
  const mpcPx=compact?COMPACT_MPC_TO_PX:MPC_TO_PX;
  const velScale=compact?COMPACT_VEL_PX_PER_KMS:VEL_PX_PER_KMS;
  const pillBounds={minX:scX+6,maxX:scX+scW-6,minY:scY+4,maxY:scY+scH-4};

  svg.setAttribute('viewBox',`0 0 ${vw} ${vh}`);
  svg.replaceChildren();

  /* Deep-space background */
  const defs=createEl(svg,'defs',{});
  const grad=createEl(defs,'radialGradient',{id:'hlSpaceBg',cx:'42%',cy:'50%',r:'68%'});
  createEl(grad,'stop',{offset:'0%','stop-color':'#101b2e'});
  createEl(grad,'stop',{offset:'65%','stop-color':'#09101d'});
  createEl(grad,'stop',{offset:'100%','stop-color':'#050912'});
  const clip=createEl(defs,'clipPath',{id:'hlSpaceClip'});
  createEl(clip,'rect',{x:scX,y:scY,width:scW,height:scH,rx:8});

  createEl(svg,'rect',{x:0,y:0,width:vw,height:vh,rx:10,fill:'url(#hlSpaceBg)'});

  const root=createEl(svg,'g',{
    'data-hl-mode':'2d-expanding',
    'data-hl-layout':compact?'compact':'desktop',
    'data-hl-observer':frame.observerId,
    'data-hl-h0':String(H),
    'data-hl-target-chi-a':String(d),
    'data-hl-d0':targ.d0.toFixed(4),
    'data-hl-d-proper':targ.dProper.toFixed(4),
    'data-hl-scale-a':a.toFixed(2),
    'data-hl-photon-ratio':stretch.ratio.toFixed(4),
    'data-hl-recovered-h':frame.recoveredH.toFixed(6),
    'data-hl-vel-field':String(Boolean(showVelField)),
    'data-hl-vel-scale':String(velScale)
  });

  const scene=createEl(root,'g',{'clip-path':'url(#hlSpaceClip)'});

  /* Subtle background stars */
  for(const [sx,sy,sr] of BG_STARS){
    const bx=compact?scX+((sx/1040)*scW):sx;
    const by=compact?scY+(((sy-72)/316)*scH):sy;
    if(by>=scY&&by<=scY+scH){
      createEl(scene,'circle',{cx:fmt(bx),cy:fmt(by),r:sr,fill:'#cbd5e1','fill-opacity':'0.28'});
    }
  }

  /* 1. Expanding comoving coordinate grid (fixed 50 Mpc comoving spacing; visual spacing = 50 * a Mpc) */
  const gridG=createEl(scene,'g',{'data-hl-comoving-grid':'true','data-hl-grid-proper-step':(GRID_STEP_MPC*a).toFixed(2)});
  for(let k=-8;k<=12;k++){
    const px=ox+k*GRID_STEP_MPC*a*mpcPx;
    if(px>=scX&&px<=scX+scW){
      createEl(gridG,'line',{
        x1:fmt(px),y1:scY,x2:fmt(px),y2:scY+scH,
        stroke:k===0?'rgba(148,163,184,0.34)':'rgba(148,163,184,0.16)',
        'stroke-width':k===0?1.2:0.9,
        'stroke-dasharray':k===0?'':'4 4'
      });
    }
  }
  for(let k=-5;k<=5;k++){
    const py=oy-k*GRID_STEP_MPC*a*mpcPx;
    if(py>=scY&&py<=scY+scH){
      createEl(gridG,'line',{
        x1:scX,y1:fmt(py),x2:scX+scW,y2:fmt(py),
        stroke:k===0?'rgba(148,163,184,0.34)':'rgba(148,163,184,0.16)',
        'stroke-width':k===0?1.2:0.9,
        'stroke-dasharray':k===0?'':'4 4'
      });
    }
  }

  /* 2. Comoving galaxies + consistent-scale present-day recession velocity arrows v0 = H0 * (r_i0 - r_O0) */
  const labelQueue=[];
  for(const entry of frame.entries){
    const [sx,sy]=toScreen(entry.proper,compact);
    if(showVelField&&!entry.isObserver&&entry.d0>1e-9){
      const vxPx=entry.vel0[0]*velScale;
      const vyPx=-entry.vel0[1]*velScale;
      const tx=sx+vxPx,ty=sy+vyPx;
      const isRef=(entry.id==='A'||entry.id==='B');
      const vg=createEl(scene,'g',{
        'data-hl-vel-galaxy':entry.id,
        'data-hl-vel-observer':frame.observerId,
        'data-hl-vel-speed':entry.speed0.toFixed(3),
        'data-hl-vel-px':Math.hypot(vxPx,vyPx).toFixed(3)
      });
      drawArrow2D(vg,sx,sy,tx,ty,{
        color:speedColor(entry.speed0),
        width:isRef?(compact?2.2:2.6):(compact?1.5:1.9),
        head:isRef?(compact?6.5:8):(compact?5.2:6.5),
        halo:true,
        opacity:0.92
      });
    }

    const gg=createEl(scene,'g',{
      'data-hl-galaxy':entry.id,
      'data-hl-comoving':`${entry.comoving[0]},${entry.comoving[1]}`,
      'data-hl-proper':`${entry.proper[0].toFixed(2)},${entry.proper[1].toFixed(2)}`
    });
    if(entry.isObserver){
      gg.setAttribute('data-hl-observer-active',entry.id);
      const rRing=compact?10:12,rDot=compact?4.2:4.8,rTick=compact?13.5:16,rIn=compact?6.5:8;
      createEl(gg,'circle',{cx:fmt(sx),cy:fmt(sy),r:rRing,fill:'rgba(45,212,191,0.18)',stroke:'#2dd4bf','stroke-width':2.0});
      createEl(gg,'circle',{cx:fmt(sx),cy:fmt(sy),r:rDot,fill:'#2dd4bf'});
      createEl(gg,'line',{x1:fmt(sx-rTick),y1:fmt(sy),x2:fmt(sx-rIn),y2:fmt(sy),stroke:'#2dd4bf','stroke-width':1.5});
      createEl(gg,'line',{x1:fmt(sx+rIn),y1:fmt(sy),x2:fmt(sx+rTick),y2:fmt(sy),stroke:'#2dd4bf','stroke-width':1.5});
      createEl(gg,'line',{x1:fmt(sx),y1:fmt(sy-rTick),x2:fmt(sx),y2:fmt(sy-rIn),stroke:'#2dd4bf','stroke-width':1.5});
      createEl(gg,'line',{x1:fmt(sx),y1:fmt(sy+rIn),x2:fmt(sx),y2:fmt(sy+rTick),stroke:'#2dd4bf','stroke-width':1.5});
      labelQueue.push({
        id:'obs-'+entry.id,
        cx:sx,
        cy:compact?(entry.id==='B'?sy-28:sy-24):sy-26,
        text:compact?entry.label:entry.label+' (observer)',
        fontSize:compact?12.5:11.5,
        h:compact?22:20,
        fill:'#5eead4',border:'#2dd4bf'
      });
    }else if(entry.id==='A'||entry.id==='B'){
      gg.setAttribute('data-hl-observer-ref',entry.id);
      createEl(gg,'circle',{cx:fmt(sx),cy:fmt(sy),r:compact?7.8:9.2,fill:'rgba(148,163,184,0.16)',stroke:'#cbd5e1','stroke-width':1.4,'stroke-dasharray':'3 2'});
      createEl(gg,'circle',{cx:fmt(sx),cy:fmt(sy),r:compact?3.8:4.4,fill:'#e2e8f0'});
      labelQueue.push({
        id:'ref-'+entry.id,
        cx:sx,
        cy:compact?(entry.id==='B'?sy-28:sy-22):sy-22,
        text:entry.label,
        fontSize:compact?12.5:11.5,
        h:compact?22:20,
        fill:'#e2e8f0',border:'#64748b'
      });
    }else{
      createEl(gg,'circle',{cx:fmt(sx),cy:fmt(sy),r:compact?5.8:7.5,fill:'rgba(147,197,253,0.14)'});
      createEl(gg,'circle',{cx:fmt(sx),cy:fmt(sy),r:compact?3.4:4.4,fill:'#dbeafe',stroke:'#0f172a','stroke-width':0.9});
    }
  }

  /* 3. Selected nearby target galaxy at fixed comoving coordinate (d, 0), evaluated in the active observer frame */
  const [obsX,obsY]=toScreen(targ.observerProper,compact);
  const [targX,targY]=toScreen(targ.proper,compact);
  const targVxPx=targ.vel0[0]*velScale;
  const targVyPx=-targ.vel0[1]*velScale;
  const targVelLenPx=Math.hypot(targVxPx,targVyPx);
  const tg=createEl(scene,'g',{
    'data-hl-target':'true',
    'data-hl-target-observer':frame.observerId,
    'data-hl-target-comoving':`${targ.comoving[0]},${targ.comoving[1]}`,
    'data-hl-target-d0':targ.d0.toFixed(4),
    'data-hl-target-d-proper':targ.dProper.toFixed(4),
    'data-hl-target-v0':targ.speed0.toFixed(3),
    'data-hl-target-z':targ.z0.toFixed(6),
    'data-hl-target-ha':targ.lambda.toFixed(4),
    'data-hl-target-vel-px':targVelLenPx.toFixed(3)
  });
  createEl(tg,'line',{
    x1:fmt(obsX),y1:fmt(obsY),x2:fmt(targX),y2:fmt(targY),
    stroke:'#f59e0b','stroke-width':compact?1.9:2.1,'stroke-dasharray':'6 4',
    'data-hl-target-ray':'true'
  });
  const tagArrow=createEl(tg,'g',{'data-hl-target-arrow':'true'});
  drawArrow2D(tagArrow,targX,targY,targX+targVxPx,targY+targVyPx,{
    color:'#fbbf24',width:compact?2.4:2.8,head:compact?7:8.5,halo:true
  });
  createEl(tg,'circle',{cx:fmt(targX),cy:fmt(targY),r:compact?8.5:10,fill:'rgba(245,158,11,0.22)',stroke:'#fbbf24','stroke-width':2});
  const dr=compact?4.8:5.5;
  createEl(tg,'polygon',{
    points:`${fmt(targX)},${fmt(targY-dr)} ${fmt(targX+dr)},${fmt(targY)} ${fmt(targX)},${fmt(targY+dr)} ${fmt(targX-dr)},${fmt(targY)}`,
    fill:'#f59e0b',stroke:'#fef3c7','stroke-width':1
  });
  labelQueue.push({
    id:'target',
    cx:targX,
    cy:targY+(compact?26:28),
    text:compact?`Target (${fmtVal(targ.d0)} Mpc)`:`Target: d₀ = ${fmtVal(targ.d0)} Mpc · d(a) = ${fmtVal(targ.dProper)} Mpc`,
    fontSize:compact?12.5:11.5,
    h:compact?22:20,
    fill:'#fde68a',border:'#d97706'
  });

  for(const lbl of labelQueue){
    drawPill(scene,lbl.cx,lbl.cy,lbl.text,lbl,pillBounds);
  }

  /* 4. HUD Cards + 5. Illustrative Photon Band + 6. Bottom Legend */
  const obsShort=frame.observerId==='A'?'Obs A':'Obs B';
  if(compact){
    const hudL=createEl(root,'g',{'data-hl-frame-hud':'true'});
    createEl(hudL,'rect',{x:8,y:8,width:404,height:46,rx:8,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1.1});
    createEl(hudL,'text',{x:18,y:26,'font-size':13.5,'font-weight':700,fill:'#5eead4'},
      (frame.observerId==='A'?'Observer A (Home)':'Observer B (Shifted)')+' · H₀ = '+fmtVal(frame.recoveredH)+' km/s/Mpc');
    createEl(hudL,'text',{x:18,y:45,'font-size':12,fill:'#e2e8f0'},
      'Recovered present-day slope is invariant');

    const hudR=createEl(root,'g',{'data-hl-target-hud':'true'});
    createEl(hudR,'rect',{x:8,y:60,width:404,height:46,rx:8,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1.1});
    createEl(hudR,'text',{x:18,y:78,'font-size':13,'font-weight':700,fill:'#fde68a'},
      'Target ('+obsShort+'): d₀ = '+fmtVal(targ.d0)+' · d(a) = '+fmtVal(targ.dProper)+' Mpc');
    createEl(hudR,'text',{x:18,y:97,'font-size':12,fill:'#e2e8f0'},
      'v₀ = '+fmtVal(targ.speed0)+' km/s · z ≈ '+fmtVal(targ.z0)+' · Hα = '+fmtVal(targ.lambda)+' nm');

    const phG=createEl(root,'g',{'data-hl-photon-demo':'true','data-hl-photon-ratio':stretch.ratio.toFixed(4)});
    createEl(phG,'rect',{x:8,y:366,width:404,height:74,rx:8,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1.1});
    createEl(phG,'text',{x:18,y:384,'font-size':13,'font-weight':700,fill:'#93c5fd'},
      'Photon stretch ('+SCALE_EMIT.toFixed(2)+' -> '+a.toFixed(2)+'): λ/λ_emit = '+stretch.ratio.toFixed(2)+'×');
    createEl(phG,'text',{x:18,y:401,'font-size':11.5,fill:'#cbd5e1'},
      'Separate from target (z ≈ '+fmtVal(targ.z0)+'); local c invariant');

    const waveX0=20,waveW=380,waveY=423,baseLamPx=24;
    const curLamPx=baseLamPx*stretch.ratio;
    let refPath=`M ${waveX0} ${waveY}`;
    for(let px=0;px<=waveW;px+=3){
      const y=waveY-8*Math.sin((2*Math.PI*px)/baseLamPx);
      refPath+=` L ${(waveX0+px).toFixed(1)} ${y.toFixed(1)}`;
    }
    createEl(phG,'path',{d:refPath,fill:'none',stroke:'#64748b','stroke-width':1.2,'stroke-dasharray':'3 3','data-hl-photon-ref':'true'});
    let curPath=`M ${waveX0} ${waveY}`;
    for(let px=0;px<=waveW;px+=3){
      const y=waveY-9.5*Math.sin((2*Math.PI*px)/curLamPx);
      curPath+=` L ${(waveX0+px).toFixed(1)} ${y.toFixed(1)}`;
    }
    const waveCol=stretch.ratio>1.15?'#fb7185':stretch.ratio>1.02?'#fbbf24':'#38bdf8';
    createEl(phG,'path',{d:curPath,fill:'none',stroke:waveCol,'stroke-width':2.4,'data-hl-photon-wave':'true','data-hl-wave-px':curLamPx.toFixed(3)});

    const leg=createEl(root,'g',{'data-hl-legend':'true'});
    createEl(leg,'rect',{x:8,y:446,width:404,height:34,rx:7,fill:'rgba(15,23,42,0.88)',stroke:'#1e293b','stroke-width':1});
    createEl(leg,'circle',{cx:22,cy:463,r:5,fill:'rgba(45,212,191,0.2)',stroke:'#2dd4bf','stroke-width':1.6});
    createEl(leg,'circle',{cx:22,cy:463,r:2,fill:'#2dd4bf'});
    createEl(leg,'text',{x:32,y:467,'font-size':11.5,'font-weight':600,fill:'#e2e8f0'},'Observer');
    createEl(leg,'polygon',{points:'102,458 107,463 102,468 97,463',fill:'#f59e0b',stroke:'#fef3c7','stroke-width':0.9});
    createEl(leg,'text',{x:112,y:467,'font-size':11.5,'font-weight':600,fill:'#fde68a'},'Target');
    drawArrow2D(leg,164,463,186,463,{color:'#38bdf8',width:1.8,head:5.5});
    createEl(leg,'text',{x:192,y:467,'font-size':11.5,'font-weight':600,fill:'#e2e8f0'},'v₀ = H₀Δr₀');
    createEl(leg,'text',{x:402,y:467,'text-anchor':'end','font-size':11.5,fill:'#cbd5e1'},
      'Grid: '+GRID_STEP_MPC+'->'+(GRID_STEP_MPC*a).toFixed(0)+' Mpc');
  }else{
    const hudL=createEl(root,'g',{'data-hl-frame-hud':'true'});
    createEl(hudL,'rect',{x:16,y:12,width:376,height:52,rx:8,fill:'rgba(15,23,42,0.92)',stroke:'#334155','stroke-width':1.1});
    const frameTitle=frame.observerId==='A'?'Reference frame: Observer A (Home)':'Reference frame: Observer B (Shifted)';
    createEl(hudL,'text',{x:28,y:32,'font-size':12.5,'font-weight':700,fill:'#5eead4'},frameTitle);
    createEl(hudL,'text',{x:28,y:51,'font-size':11.5,fill:'#e2e8f0'},'Recovered present-day slope: H₀ = '+fmtVal(frame.recoveredH)+' km/s/Mpc (invariant)');

    const hudR=createEl(root,'g',{'data-hl-target-hud':'true'});
    createEl(hudR,'rect',{x:546,y:12,width:478,height:52,rx:8,fill:'rgba(15,23,42,0.92)',stroke:'#334155','stroke-width':1.1});
    createEl(hudR,'text',{x:558,y:32,'font-size':12,'font-weight':700,fill:'#fde68a'},
      'Target from '+obsShort+': d₀ = '+fmtVal(targ.d0)+' Mpc · d(a) = '+fmtVal(targ.dProper)+' Mpc (a = '+a.toFixed(2)+')');
    createEl(hudR,'text',{x:558,y:51,'font-size':11.5,fill:'#e2e8f0'},
      'Present-day v₀ = '+fmtVal(targ.speed0)+' km/s · Low-z approx: z ≈ '+fmtVal(targ.z0)+' · Hα = '+fmtVal(targ.lambda)+' nm');

    const phG=createEl(root,'g',{'data-hl-photon-demo':'true','data-hl-photon-ratio':stretch.ratio.toFixed(4)});
    createEl(phG,'rect',{x:16,y:394,width:1008,height:54,rx:8,fill:'rgba(15,23,42,0.94)',stroke:'#334155','stroke-width':1.1});
    createEl(phG,'text',{x:28,y:413,'font-size':11.5,'font-weight':700,fill:'#93c5fd'},
      'Illustrative photon stretch (a_emit = '+SCALE_EMIT.toFixed(2)+' -> a = '+a.toFixed(2)+'): λ / λ_emit = '+stretch.ratio.toFixed(2)+'×');
    createEl(phG,'text',{x:28,y:433,'font-size':11,fill:'#cbd5e1'},
      'Separate from selected target in '+obsShort+' (z ≈ '+fmtVal(targ.z0)+'); local light speed c is invariant.');

    const waveX0=644,waveW=364,waveY=421,baseLamPx=26;
    const curLamPx=baseLamPx*stretch.ratio;
    let refPath=`M ${waveX0} ${waveY}`;
    for(let px=0;px<=waveW;px+=3){
      const y=waveY-10*Math.sin((2*Math.PI*px)/baseLamPx);
      refPath+=` L ${(waveX0+px).toFixed(1)} ${y.toFixed(1)}`;
    }
    createEl(phG,'path',{d:refPath,fill:'none',stroke:'#64748b','stroke-width':1.2,'stroke-dasharray':'3 3','data-hl-photon-ref':'true'});
    let curPath=`M ${waveX0} ${waveY}`;
    for(let px=0;px<=waveW;px+=3){
      const y=waveY-12*Math.sin((2*Math.PI*px)/curLamPx);
      curPath+=` L ${(waveX0+px).toFixed(1)} ${y.toFixed(1)}`;
    }
    const waveCol=stretch.ratio>1.15?'#fb7185':stretch.ratio>1.02?'#fbbf24':'#38bdf8';
    createEl(phG,'path',{d:curPath,fill:'none',stroke:waveCol,'stroke-width':2.4,'data-hl-photon-wave':'true','data-hl-wave-px':curLamPx.toFixed(3)});

    const leg=createEl(root,'g',{'data-hl-legend':'true'});
    createEl(leg,'rect',{x:16,y:456,width:1008,height:34,rx:7,fill:'rgba(15,23,42,0.88)',stroke:'#1e293b','stroke-width':1});
    createEl(leg,'circle',{cx:32,cy:473,r:5.5,fill:'rgba(45,212,191,0.2)',stroke:'#2dd4bf','stroke-width':1.8});
    createEl(leg,'circle',{cx:32,cy:473,r:2.3,fill:'#2dd4bf'});
    createEl(leg,'text',{x:44,y:477,'font-size':11,'font-weight':600,fill:'#e2e8f0'},'Active observer');

    createEl(leg,'polygon',{points:'162,468 167,473 162,478 157,473',fill:'#f59e0b',stroke:'#fef3c7','stroke-width':0.9});
    createEl(leg,'text',{x:174,y:477,'font-size':11,'font-weight':600,fill:'#fde68a'},'Selected target');

    drawArrow2D(leg,286,473,314,473,{color:'#38bdf8',width:2,head:6});
    createEl(leg,'text',{x:322,y:477,'font-size':11,'font-weight':600,fill:'#e2e8f0'},'Present-day v₀ = H₀ Δr₀ (uniform scale)');

    createEl(leg,'text',{x:1012,y:477,'text-anchor':'end','font-size':11,fill:'#cbd5e1'},
      'Grid: '+GRID_STEP_MPC+' Mpc comoving = '+(GRID_STEP_MPC*a).toFixed(1)+' Mpc proper · No special centre');
  }
}

window.OSCHubble2D=Object.freeze({
  GALAXIES,
  SCALE_MIN,
  SCALE_MAX,
  SCALE_EMIT,
  GRID_STEP_MPC,
  MPC_TO_PX,
  VEL_PX_PER_KMS,
  ORIGIN_X,
  ORIGIN_Y,
  COMPACT_MPC_TO_PX,
  COMPACT_VEL_PX_PER_KMS,
  COMPACT_ORIGIN_X,
  COMPACT_ORIGIN_Y,
  properDistance,
  illustrativePhotonStretch,
  targetRelative,
  observerFrame,
  toScreen,
  render
});
})();
