/* Reusable zero-dependency right-handed 3D math, orbit camera, EM wave, opt-in orbit interaction (Stage 14A), and collision-aware 3D annotation primitives (Stage 14B). */
(()=>{
const DEG=Math.PI/180;
const SVG_NS='http://www.w3.org/2000/svg';

function add(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function scale(v,s){return [v[0]*s,v[1]*s,v[2]*s]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function len(v){return Math.hypot(v[0],v[1],v[2])}
function normalize(v){const l=len(v);return l>1e-12?[v[0]/l,v[1]/l,v[2]/l]:[0,0,0]}
function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v))}

function createCamera(opts={}){
  const yaw=Number.isFinite(opts.yaw)?opts.yaw:-0.46;
  const pitch=clamp(Number.isFinite(opts.pitch)?opts.pitch:0.28,-1.25,1.25);
  const distance=Math.max(2,Number.isFinite(opts.distance)?opts.distance:12.2);
  const focal=Math.max(100,Number.isFinite(opts.focal)?opts.focal:920);
  const cx=Number.isFinite(opts.cx)?opts.cx:450;
  const cy=Number.isFinite(opts.cy)?opts.cy:215;
  const target=Array.isArray(opts.target)&&opts.target.length===3?opts.target.slice():[0,0,0];
  const minDepth=Math.max(0.25,Number.isFinite(opts.minDepth)?opts.minDepth:0.5);
  const cyaw=Math.cos(yaw),syaw=Math.sin(yaw);
  const cpitch=Math.cos(pitch),spitch=Math.sin(pitch);
  /* Right-handed camera basis: right x up = w (camera outward axis). */
  const w=[cpitch*syaw,spitch,cpitch*cyaw];
  const right=[cyaw,0,-syaw];
  const up=[-spitch*syaw,cpitch,-spitch*cyaw];
  return Object.freeze({yaw,pitch,distance,focal,cx,cy,target,minDepth,right,up,w});
}

function project(point,cam){
  const qx=point[0]-cam.target[0];
  const qy=point[1]-cam.target[1];
  const qz=point[2]-cam.target[2];
  const xc=qx*cam.right[0]+qy*cam.right[1]+qz*cam.right[2];
  const yc=qx*cam.up[0]+qy*cam.up[1]+qz*cam.up[2];
  const zc=qx*cam.w[0]+qy*cam.w[1]+qz*cam.w[2];
  const depth=cam.distance-zc;
  const safeDepth=Math.max(cam.minDepth,depth);
  const s=cam.focal/safeDepth;
  return {x:cam.cx+xc*s,y:cam.cy-yc*s,depth,scale:s,visible:depth>cam.minDepth};
}

function sortPainter(items){
  return items.slice().sort((a,b)=>b.depth-a.depth);
}

/* Transverse EM wave basis for propagation along k = (+1, 0, 0).
   Filter angle theta (deg) is measured from vertical (+y) toward +z.
   eHat = (0, cos(theta), sin(theta)), bHat = k x eHat = (0, -sin(theta), cos(theta)),
   guaranteeing eHat x bHat = +kHat and mutual orthogonality for all angles. */
function emFieldBasis(angleDeg){
  const r=angleDeg*DEG;
  const c=Math.cos(r),s=Math.sin(r);
  const kHat=[1,0,0];
  const eHat=[0,c,s];
  const bHat=[0,-s,c];
  return {kHat,eHat,bHat};
}

function emFieldVectors(angleDeg,amplitude,phaseRad){
  const {kHat,eHat,bHat}=emFieldBasis(angleDeg);
  const w=amplitude*Math.sin(phaseRad);
  return {
    kHat,
    eHat,
    bHat,
    E:[0,eHat[1]*w,eHat[2]*w],
    B:[0,bHat[1]*w,bHat[2]*w]
  };
}

/* Opt-in, configurable pointer/touch orbit controller (Stage 14A).
   Preserves native pinch-to-zoom (via CSS touch-action: pinch-zoom on the active 3D surface),
   enforces one active gesture owner per pointer sequence (shouldIntercept evaluated before capture),
   tracks all active touches globally so a second finger inside or outside svgEl cancels orbit cleanly
   without disturbing independent laboratory drag interactions, and cleans up on pointerup,
   pointercancel, lostpointercapture, or explicit cancel(). */
function attachOrbitController(svgEl,options={}){
  if(!svgEl||typeof svgEl.addEventListener!=='function'){
    return {cancel(){},isOrbiting(){return false},getActiveTouchCount(){return 0},destroy(){}};
  }
  const isEnabled=typeof options.isEnabled==='function'?options.isEnabled:()=>true;
  const shouldIntercept=typeof options.shouldIntercept==='function'?options.shouldIntercept:()=>false;
  const onOrbitStart=typeof options.onOrbitStart==='function'?options.onOrbitStart:null;
  const onOrbitMove=typeof options.onOrbitMove==='function'?options.onOrbitMove:null;
  const onOrbitEnd=typeof options.onOrbitEnd==='function'?options.onOrbitEnd:null;
  const orbitingClass=typeof options.orbitingClass==='string'&&options.orbitingClass?options.orbitingClass:null;
  const grabCursor=options.grabCursor!==undefined?options.grabCursor:'grab';
  const grabbingCursor=options.grabbingCursor!==undefined?options.grabbingCursor:'grabbing';
  const disabledCursor=options.disabledCursor!==undefined?options.disabledCursor:'default';
  const globalTarget=options.globalTarget||(typeof window!=='undefined'&&typeof window.addEventListener==='function'?window:null);

  const activeTouchIds=new Set();
  let multiTouchBlocked=false;
  let orbiting=false;
  let activePointerId=null;
  let startX=0,startY=0,lastX=0,lastY=0;

  function endOrbit(reason){
    if(!orbiting)return;
    const pid=activePointerId;
    orbiting=false;
    activePointerId=null;
    if(orbitingClass){
      if(svgEl.classList)svgEl.classList.remove(orbitingClass);
    }else if(svgEl.style&&grabCursor!==null){
      svgEl.style.cursor=isEnabled()?grabCursor:disabledCursor;
    }
    if(pid!==null&&pid!==undefined&&typeof svgEl.releasePointerCapture==='function'){
      try{svgEl.releasePointerCapture(pid)}catch(_){}
    }
    if(onOrbitEnd)onOrbitEnd(reason);
  }

  function onGlobalPointerDown(e){
    if(!e||e.pointerType!=='touch')return;
    activeTouchIds.add(e.pointerId);
    if(activeTouchIds.size>1){
      multiTouchBlocked=true;
      endOrbit('multitouch');
    }
  }

  function onGlobalPointerEnd(e){
    if(!e||e.pointerType!=='touch')return;
    activeTouchIds.delete(e.pointerId);
    if(activeTouchIds.size===0){
      multiTouchBlocked=false;
    }
  }

  function onPointerDown(e){
    if(!e)return;
    if(e.pointerType==='touch'){
      activeTouchIds.add(e.pointerId);
      if(activeTouchIds.size>1){
        multiTouchBlocked=true;
        endOrbit('multitouch');
        return;
      }
    }
    if(multiTouchBlocked)return;
    if(!isEnabled())return;
    if(e.isPrimary===false&&(e.pointerType!=='touch'||e.isTrusted))return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(shouldIntercept(e))return;
    if(orbiting)return;

    orbiting=true;
    activePointerId=e.pointerId;
    startX=lastX=e.clientX;
    startY=lastY=e.clientY;
    if(orbitingClass){
      if(svgEl.classList)svgEl.classList.add(orbitingClass);
    }else if(svgEl.style&&grabbingCursor!==null){
      svgEl.style.cursor=grabbingCursor;
    }
    if(typeof svgEl.setPointerCapture==='function'){
      try{svgEl.setPointerCapture(e.pointerId)}catch(_){}
    }
    if(onOrbitStart)onOrbitStart(e);
  }

  function onPointerMove(e){
    if(!orbiting||!e)return;
    if(activeTouchIds.size>1||multiTouchBlocked){
      endOrbit('multitouch');
      return;
    }
    if(e.pointerId!==activePointerId)return;
    const dx=e.clientX-lastX;
    const dy=e.clientY-lastY;
    lastX=e.clientX;
    lastY=e.clientY;
    const totalDx=e.clientX-startX;
    const totalDy=e.clientY-startY;
    if(onOrbitMove)onOrbitMove(dx,dy,e,{totalDx,totalDy,startX,startY});
  }

  function onPointerEnd(e){
    if(e&&e.pointerType==='touch'){
      activeTouchIds.delete(e.pointerId);
      if(activeTouchIds.size===0)multiTouchBlocked=false;
    }
    if(!orbiting)return;
    if(e&&e.pointerId!==undefined&&e.pointerId!==activePointerId)return;
    endOrbit(e?e.type:'cancel');
  }

  if(globalTarget){
    globalTarget.addEventListener('pointerdown',onGlobalPointerDown,true);
    globalTarget.addEventListener('pointerup',onGlobalPointerEnd,true);
    globalTarget.addEventListener('pointercancel',onGlobalPointerEnd,true);
  }
  svgEl.addEventListener('pointerdown',onPointerDown);
  svgEl.addEventListener('pointermove',onPointerMove);
  svgEl.addEventListener('pointerup',onPointerEnd);
  svgEl.addEventListener('pointercancel',onPointerEnd);
  svgEl.addEventListener('lostpointercapture',onPointerEnd);

  return {
    cancel(){endOrbit('cancel')},
    isOrbiting(){return orbiting},
    getActiveTouchCount(){return activeTouchIds.size},
    destroy(){
      endOrbit('destroy');
      activeTouchIds.clear();
      multiTouchBlocked=false;
      if(globalTarget){
        globalTarget.removeEventListener('pointerdown',onGlobalPointerDown,true);
        globalTarget.removeEventListener('pointerup',onGlobalPointerEnd,true);
        globalTarget.removeEventListener('pointercancel',onGlobalPointerEnd,true);
      }
      svgEl.removeEventListener('pointerdown',onPointerDown);
      svgEl.removeEventListener('pointermove',onPointerMove);
      svgEl.removeEventListener('pointerup',onPointerEnd);
      svgEl.removeEventListener('pointercancel',onPointerEnd);
      svgEl.removeEventListener('lostpointercapture',onPointerEnd);
    }
  };
}

/* ============================================================================
   Stage 14B: Reusable collision-aware 3D label, leader, and contrast primitives
   Pure geometry functions have zero browser/DOM dependencies and share one
   canonical descriptor pipeline consumed by both DOM and string-SVG adapters.
   ============================================================================ */

const LABEL_FONT_DEFAULTS=Object.freeze({
  fontFamily:'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
  fontSize:12.5,
  fontWeight:700,
  padX:8,
  padY:4,
  rx:5,
  safetyMargin:1.18,
  minFontSize:10.5,
  maxFontSize:16,
  minResponsiveScale:0.85,
  maxResponsiveScale:1.15
});

function fmtNum(v){
  return Number.isFinite(v)?Number(v.toFixed(2)).toString():'0';
}

function escapeXml(str){
  return String(str==null?'':str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

function parseHexColor(hex){
  if(typeof hex!=='string')return null;
  const h=hex.trim().replace(/^#/,'');
  if(h.length===3){
    return [
      parseInt(h[0]+h[0],16),
      parseInt(h[1]+h[1],16),
      parseInt(h[2]+h[2],16)
    ];
  }
  if(h.length===6){
    return [
      parseInt(h.slice(0,2),16),
      parseInt(h.slice(2,4),16),
      parseInt(h.slice(4,6),16)
    ];
  }
  return null;
}

function relativeLuminance(hex){
  const rgb=parseHexColor(hex);
  if(!rgb)return 0;
  const lin=rgb.map(c=>{
    const s=c/255;
    return s<=0.03928?s/12.92:Math.pow((s+0.055)/1.055,2.4);
  });
  return 0.2126*lin[0]+0.7152*lin[1]+0.0722*lin[2];
}

function contrastRatio(fgHex,bgHex='#ffffff'){
  const l1=relativeLuminance(fgHex);
  const l2=relativeLuminance(bgHex);
  const hi=Math.max(l1,l2),lo=Math.min(l1,l2);
  return (hi+0.05)/(lo+0.05);
}

/* Glyph-class width estimator (em units) for scientific labels including
   Greek letters, subscripts, superscripts, operators, and punctuation. */
function glyphAdvanceEm(ch){
  if(ch===' ')return 0.30;
  if("iIl1|.,:;!'`".includes(ch))return 0.33;
  if("()[]{}frtj-/\\".includes(ch))return 0.41;
  if("MWmw@%".includes(ch))return 0.84;
  if(ch>='0'&&ch<='9')return 0.57;
  if(ch>='a'&&ch<='z')return 0.55;
  if(ch>='A'&&ch<='Z')return 0.69;
  const code=ch.codePointAt(0);
  /* Subscripts U+2080..2089 & superscripts U+00B0, U+00B2, U+00B3, U+2070..2079 */
  if((code>=0x2080&&code<=0x2089)||(code>=0x2070&&code<=0x2079)||code===0x00B0||code===0x00B2||code===0x00B3||code===0x00B9){
    return 0.48;
  }
  /* Greek letters U+0370..03FF */
  if(code>=0x0370&&code<=0x03FF)return 0.65;
  /* Arrows U+2190..21FF */
  if(code>=0x2190&&code<=0x21FF)return 0.82;
  /* Math operators & punctuation (+, =, ×, ·, ±, −) */
  if("+=×·±−_<>".includes(ch))return 0.64;
  return 0.62;
}

function estimateLabelBox(text,options={}){
  const raw=String(text==null?'':text);
  const scaleFactor=clamp(
    Number.isFinite(options.responsiveScale)?options.responsiveScale:1,
    LABEL_FONT_DEFAULTS.minResponsiveScale,
    LABEL_FONT_DEFAULTS.maxResponsiveScale
  );
  const baseFont=Number.isFinite(options.fontSize)?options.fontSize:LABEL_FONT_DEFAULTS.fontSize;
  const fontSize=clamp(baseFont*scaleFactor,LABEL_FONT_DEFAULTS.minFontSize,LABEL_FONT_DEFAULTS.maxFontSize);
  const fontWeight=Number.isFinite(options.fontWeight)?options.fontWeight:LABEL_FONT_DEFAULTS.fontWeight;
  const fontFamily=typeof options.fontFamily==='string'&&options.fontFamily?options.fontFamily:LABEL_FONT_DEFAULTS.fontFamily;
  const padX=Number.isFinite(options.padX)?options.padX:LABEL_FONT_DEFAULTS.padX;
  const padY=Number.isFinite(options.padY)?options.padY:LABEL_FONT_DEFAULTS.padY;
  const rx=Number.isFinite(options.rx)?options.rx:LABEL_FONT_DEFAULTS.rx;
  const safetyMargin=Number.isFinite(options.safetyMargin)?options.safetyMargin:LABEL_FONT_DEFAULTS.safetyMargin;

  let textW;
  if(Number.isFinite(options.measuredWidth)&&options.measuredWidth>0){
    textW=options.measuredWidth*1.04;
  }else{
    let emSum=0;
    for(const ch of raw)emSum+=glyphAdvanceEm(ch);
    const weightBoost=fontWeight>=600?1.08:1.0;
    textW=Math.max(fontSize*0.8,emSum*fontSize*weightBoost*safetyMargin);
  }
  const width=Math.ceil((textW+padX*2)*10)/10;
  const height=Math.ceil((fontSize*1.22+padY*2)*10)/10;
  return {width,height,padX,padY,fontSize,fontWeight,fontFamily,rx};
}

function normalizeRect(r){
  if(!r)return null;
  const x=Number.isFinite(r.x)?r.x:0;
  const y=Number.isFinite(r.y)?r.y:0;
  const width=Math.max(0,Number.isFinite(r.width)?r.width:(Number.isFinite(r.w)?r.w:0));
  const height=Math.max(0,Number.isFinite(r.height)?r.height:(Number.isFinite(r.h)?r.h:0));
  return {x,y,width,height,weight:Number.isFinite(r.weight)?r.weight:1,id:r.id||''};
}

function rectOverlapArea(a,b,pad=0){
  const ix=Math.min(a.x+a.width+pad,b.x+b.width)-Math.max(a.x-pad,b.x);
  if(ix<=0)return 0;
  const iy=Math.min(a.y+a.height+pad,b.y+b.height)-Math.max(a.y-pad,b.y);
  if(iy<=0)return 0;
  return ix*iy;
}

/* Resolve 2D collisions for free-floating 3D labels with explicit hard vs. soft
   obstacles, strict viewport bounds clamping, deterministic tie-breaking, zero
   dropped labels, and explicit per-label status ('clear' | 'constrained' | 'overlap'). */
function resolveLabelCollisions(labels,options={}){
  const list=Array.isArray(labels)?labels:[];
  const bounds=options.bounds||{minX:12,maxX:888,minY:14,maxY:360};
  const minX=Number.isFinite(bounds.minX)?bounds.minX:0;
  const maxX=Number.isFinite(bounds.maxX)?bounds.maxX:900;
  const minY=Number.isFinite(bounds.minY)?bounds.minY:0;
  const maxY=Number.isFinite(bounds.maxY)?bounds.maxY:420;
  const padding=Number.isFinite(options.padding)?options.padding:6;
  const softPenalty=Number.isFinite(options.softPenalty)?options.softPenalty:45;
  const constrainedThreshold=Number.isFinite(options.constrainedThreshold)?options.constrainedThreshold:44;
  const movedThreshold=Number.isFinite(options.movedThreshold)?options.movedThreshold:8;
  const rawHard=options.hardObstacles||options.obstacles||[];
  const rawSoft=options.softObstacles||[];
  const hardObstacles=rawHard.map(normalizeRect).filter(Boolean);
  const softObstacles=rawSoft.map(normalizeRect).filter(Boolean);

  const availW=Math.max(0,maxX-minX);
  const availH=Math.max(0,maxY-minY);
  const indexed=list.map((lb,index)=>{
    const baseOpts={
      fontSize:lb.fontSize??options.fontSize,
      fontWeight:lb.fontWeight??options.fontWeight,
      fontFamily:lb.fontFamily??options.fontFamily,
      padX:lb.padX??options.padX,
      padY:lb.padY??options.padY,
      rx:lb.rx??options.rx,
      measuredWidth:lb.measuredWidth,
      responsiveScale:options.responsiveScale
    };
    let est=estimateLabelBox(lb.text,baseOpts);
    let scaledDown=false;
    if(!(Number.isFinite(lb.width)&&lb.width>0)&&!(Number.isFinite(lb.height)&&lb.height>0)&&(est.width>availW||est.height>availH)){
      const curScale=Number.isFinite(options.responsiveScale)?options.responsiveScale:1;
      const ratioW=est.width>0&&availW>0?availW/est.width:1;
      const ratioH=est.height>0&&availH>0?availH/est.height:1;
      const targetScale=clamp(curScale*Math.min(ratioW,ratioH),LABEL_FONT_DEFAULTS.minResponsiveScale,curScale);
      if(targetScale<curScale-1e-4||est.fontSize>LABEL_FONT_DEFAULTS.minFontSize+1e-4){
        const fallback=estimateLabelBox(lb.text,{
          ...baseOpts,
          responsiveScale:targetScale,
          padX:Math.min(est.padX,5),
          padY:Math.min(est.padY,3)
        });
        if(fallback.width<est.width-1e-4||fallback.height<est.height-1e-4){
          est=fallback;
          scaledDown=true;
        }
      }
    }
    const width=Number.isFinite(lb.width)&&lb.width>0?lb.width:est.width;
    const height=Number.isFinite(lb.height)&&lb.height>0?lb.height:est.height;
    return {
      lb,
      index,
      priority:Number.isFinite(lb.priority)?lb.priority:0,
      x:Number.isFinite(lb.x)?lb.x:minX,
      y:Number.isFinite(lb.y)?lb.y:minY,
      width,
      height,
      est,
      scaledDown
    };
  });

  /* Deterministic ordering: priority desc -> x asc -> y asc -> id/text asc -> index asc */
  indexed.sort((a,b)=>{
    if(b.priority!==a.priority)return b.priority-a.priority;
    if(Math.abs(a.x-b.x)>1e-6)return a.x-b.x;
    if(Math.abs(a.y-b.y)>1e-6)return a.y-b.y;
    const ak=String(a.lb.id||a.lb.text||'');
    const bk=String(b.lb.id||b.lb.text||'');
    if(ak!==bk)return ak<bk?-1:1;
    return a.index-b.index;
  });

  const dirs=[
    [0,0],
    [0,-1],[0,1],[-1,0],[1,0],
    [-0.75,-0.75],[0.75,-0.75],[-0.75,0.75],[0.75,0.75],
    [-1,-0.4],[1,-0.4],[-1,0.4],[1,0.4],
    [-0.4,-1],[0.4,-1],[-0.4,1],[0.4,1]
  ];
  const rings=[0,20,38,58,82,110,145,185,230];

  const placed=[];
  for(const item of indexed){
    const w=item.width,h=item.height;
    const availW=Math.max(0,maxX-minX);
    const availH=Math.max(0,maxY-minY);
    const clampCx=cx=>availW<=w?(minX+maxX)/2:clamp(cx,minX+w/2,maxX-w/2);
    const clampCy=cy=>availH<=h?(minY+maxY)/2:clamp(cy,minY+h/2,maxY-h/2);

    const pref=Array.isArray(item.lb.preferDir)&&item.lb.preferDir.length===2?item.lb.preferDir:null;
    let best=null;

    for(let ri=0;ri<rings.length;ri++){
      const r=rings[ri];
      const stepDirs=r===0?[[0,0]]:dirs.slice(1);
      for(const [dxu,dyu] of stepDirs){
        const cx=clampCx(item.x+dxu*r);
        const cy=clampCy(item.y+dyu*r);
        const box={x:cx-w/2,y:cy-h/2,width:w,height:h};

        let hardArea=0;
        const overlapWith=[];
        for(const p of placed){
          const area=rectOverlapArea(box,p.box,padding);
          if(area>0){
            hardArea+=area;
            overlapWith.push(p.id||p.text);
          }
        }
        for(const obs of hardObstacles){
          const area=rectOverlapArea(box,obs,padding*0.5);
          if(area>0){
            hardArea+=area;
            overlapWith.push(obs.id||'hard-obstacle');
          }
        }

        let softArea=0;
        let softCost=0;
        for(const obs of softObstacles){
          const area=rectOverlapArea(box,obs,2);
          if(area>0){
            softArea+=area;
            softCost+=softPenalty*obs.weight*(1+area/120);
          }
        }

        const dx=cx-item.x;
        const dy=cy-item.y;
        const dist=Math.hypot(dx,dy);
        let dirBonus=0;
        if(pref&&dist>1){
          const align=(dx*pref[0]+dy*pref[1])/(dist*(Math.hypot(pref[0],pref[1])||1));
          dirBonus=-align*6;
        }
        const cost=(hardArea>0?1e6+hardArea*1000:0)+softCost+dist*0.65+dirBonus;
        if(!best||cost<best.cost-1e-6){
          best={cx,cy,box,dx,dy,dist,hardArea,softArea,overlapWith,cost,ringIndex:ri};
        }
      }
      if(best&&best.hardArea===0&&best.softArea===0&&ri>=2)break;
    }

    const overflowLeft=Math.max(0,minX-best.box.x);
    const overflowRight=Math.max(0,(best.box.x+best.box.width)-maxX);
    const overflowTop=Math.max(0,minY-best.box.y);
    const overflowBottom=Math.max(0,(best.box.y+best.box.height)-maxY);
    const overflowX=overflowLeft+overflowRight;
    const overflowY=overflowTop+overflowBottom;
    const boundsOverflow=overflowX>1e-4||overflowY>1e-4;
    const hardOverlap=best.hardArea>0;
    const softOverlap=best.softArea>0;
    const status=boundsOverflow
      ?'overflow'
      :(hardOverlap
        ?'overlap'
        :(softOverlap||best.dist>constrainedThreshold||best.ringIndex>=5||item.scaledDown?'constrained':'clear'));
    const ax=Number.isFinite(item.lb.ax)?item.lb.ax:item.x;
    const ay=Number.isFinite(item.lb.ay)?item.lb.ay:item.y;
    const anchorDist=Math.hypot(best.cx-ax,best.cy-ay);
    const moved=best.dist>=movedThreshold||anchorDist>=Math.max(w/2,h/2)+10;

    placed.push({
      ...item.lb,
      index:item.index,
      lx:best.cx,
      ly:best.cy,
      ax,
      ay,
      width:w,
      height:h,
      fontSize:item.est.fontSize,
      fontWeight:item.est.fontWeight,
      fontFamily:item.est.fontFamily,
      rx:item.est.rx,
      box:best.box,
      dx:best.dx,
      dy:best.dy,
      displacement:best.dist,
      moved,
      status,
      boundsOverflow,
      overflowX,
      overflowY,
      scaledDown:item.scaledDown,
      hardOverlap,
      softOverlap,
      overlapWith:best.overlapWith
    });
  }

  /* Restore original input order for deterministic downstream rendering */
  placed.sort((a,b)=>a.index-b.index);
  return placed;
}

/* External left/right margin column callout layout (generalized from motors-generators).
   Explicitly reports column capacity and overflow so saturation is never silent. */
function layoutMarginColumns(anchors,options={}){
  const list=Array.isArray(anchors)?anchors:[];
  const originX=Number.isFinite(options.originX)?options.originX:260;
  const leftColX=Number.isFinite(options.leftColX)?options.leftColX:36;
  const rightColX=Number.isFinite(options.rightColX)?options.rightColX:486;
  const minY=Number.isFinite(options.minY)?options.minY:66;
  const maxY=Number.isFinite(options.maxY)?options.maxY:264;
  const gap=Math.max(1,Number.isFinite(options.gap)?options.gap:28);
  const tieBand=Number.isFinite(options.tieBand)?options.tieBand:4;
  const capacity=maxY>=minY?Math.floor((maxY-minY)/gap)+1:0;

  const left=[];
  const right=[];
  list.forEach((a,index)=>{
    const pt=a.pt||{x:a.ax??a.x??originX,y:a.ay??a.y??minY};
    const item={...a,index,pt:{x:pt.x,y:pt.y}};
    const goLeft=pt.x<originX-tieBand||(Math.abs(pt.x-originX)<=tieBand&&a.prefSide==='left');
    if(goLeft)left.push(item);
    else right.push(item);
  });

  function placeCol(col,colX){
    col.sort((a,b)=>{
      if(Math.abs(a.pt.y-b.pt.y)>1e-6)return a.pt.y-b.pt.y;
      const ak=String(a.id||a.txt||a.text||'');
      const bk=String(b.id||b.txt||b.text||'');
      if(ak!==bk)return ak<bk?-1:1;
      return a.index-b.index;
    });
    const isOverflow=col.length>capacity;
    const effGap=isOverflow&&col.length>1?(maxY-minY)/(col.length-1):gap;
    for(let i=0;i<col.length;i++){
      let y=clamp(col[i].pt.y,minY,maxY);
      if(i>0&&y<col[i-1].ly+effGap)y=col[i-1].ly+effGap;
      col[i].lx=colX;
      col[i].ly=y;
    }
    for(let i=col.length-1;i>=0;i--){
      if(col[i].ly>maxY)col[i].ly=maxY;
      if(i<col.length-1&&col[i].ly>col[i+1].ly-effGap){
        col[i].ly=col[i+1].ly-effGap;
      }
      if(col[i].ly<minY)col[i].ly=minY;
      col[i].ax=col[i].pt.x;
      col[i].ay=col[i].pt.y;
      col[i].status=isOverflow?'overlap':'clear';
      col[i].side=colX<originX?'left':'right';
    }
    return isOverflow?col.length-capacity:0;
  }

  const leftOverflow=placeCol(left,leftColX);
  const rightOverflow=placeCol(right,rightColX);
  const items=left.concat(right);
  return {
    items,
    left,
    right,
    capacity,
    leftOverflow,
    rightOverflow,
    overflow:leftOverflow>0||rightOverflow>0
  };
}

/* Compute exact perimeter exit point on a rounded-pill or circular badge toward anchorPt. */
function computeLeaderEndpoints(badge,anchorPt,options={}){
  const cx=Number.isFinite(badge.lx)?badge.lx:(Number.isFinite(badge.cx)?badge.cx:0);
  const cy=Number.isFinite(badge.ly)?badge.ly:(Number.isFinite(badge.cy)?badge.cy:0);
  const ax=Number.isFinite(anchorPt.x)?anchorPt.x:cx;
  const ay=Number.isFinite(anchorPt.y)?anchorPt.y:cy;
  const dx=ax-cx;
  const dy=ay-cy;
  const dist=Math.hypot(dx,dy);
  const pad=Number.isFinite(options.pad)?options.pad:1;
  const anchorInset=Number.isFinite(options.anchorInset)?options.anchorInset:0;

  if(dist<1e-4){
    return {x1:cx,y1:cy,x2:ax,y2:ay,length:0,visible:false};
  }
  const ux=dx/dist,uy=dy/dist;
  let exitDist=0;
  const shape=options.shape||badge.shape||(Number.isFinite(badge.r)?'circle':'pill');
  if(shape==='circle'){
    const r=Math.max(1,Number.isFinite(badge.r)?badge.r:10.5);
    exitDist=r+pad;
  }else{
    const hw=Math.max(1,(Number.isFinite(badge.width)?badge.width:40)/2)+pad;
    const hh=Math.max(1,(Number.isFinite(badge.height)?badge.height:20)/2)+pad;
    const tx=Math.abs(ux)>1e-6?hw/Math.abs(ux):Infinity;
    const ty=Math.abs(uy)>1e-6?hh/Math.abs(uy):Infinity;
    exitDist=Math.min(tx,ty);
  }
  if(exitDist+anchorInset>=dist-1){
    return {x1:cx,y1:cy,x2:ax,y2:ay,length:0,visible:false};
  }
  const x1=cx+ux*exitDist;
  const y1=cy+uy*exitDist;
  const x2=ax-ux*anchorInset;
  const y2=ay-uy*anchorInset;
  return {x1,y1,x2,y2,length:Math.hypot(x2-x1,y2-y1),visible:true};
}

function orient2d(a,b,c){
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
}

function segmentsProperlyIntersect(a1,a2,b1,b2){
  const eps=1e-4;
  /* Ignore shared endpoints */
  if(Math.hypot(a1.x-b1.x,a1.y-b1.y)<eps||Math.hypot(a1.x-b2.x,a1.y-b2.y)<eps||
     Math.hypot(a2.x-b1.x,a2.y-b1.y)<eps||Math.hypot(a2.x-b2.x,a2.y-b2.y)<eps){
    return false;
  }
  const o1=orient2d(a1,a2,b1);
  const o2=orient2d(a1,a2,b2);
  const o3=orient2d(b1,b2,a1);
  const o4=orient2d(b1,b2,a2);
  return ((o1>eps&&o2<-eps)||(o1<-eps&&o2>eps))&&((o3>eps&&o4<-eps)||(o3<-eps&&o4>eps));
}

function segmentIntersectsRect(p1,p2,rect,pad=0){
  const r={
    x:rect.x-pad,
    y:rect.y-pad,
    x2:rect.x+rect.width+pad,
    y2:rect.y+rect.height+pad
  };
  /* Bounding box quick reject */
  if(Math.max(p1.x,p2.x)<r.x||Math.min(p1.x,p2.x)>r.x2||
     Math.max(p1.y,p2.y)<r.y||Math.min(p1.y,p2.y)>r.y2){
    return false;
  }
  /* Endpoint inside rect */
  const inside=p=>p.x>=r.x&&p.x<=r.x2&&p.y>=r.y&&p.y<=r.y2;
  if(inside(p1)||inside(p2))return true;
  /* Liang-Barsky clip test */
  const dx=p2.x-p1.x,dy=p2.y-p1.y;
  let t0=0,t1=1;
  const checks=[
    [-dx,p1.x-r.x],[dx,r.x2-p1.x],
    [-dy,p1.y-r.y],[dy,r.y2-p1.y]
  ];
  for(const [p,q] of checks){
    if(Math.abs(p)<1e-9){
      if(q<0)return false;
    }else{
      const t=q/p;
      if(p<0){if(t>t1)return false;if(t>t0)t0=t;}
      else{if(t<t0)return false;if(t<t1)t1=t;}
    }
  }
  return t0<=t1;
}

function polylineIntersectsAny(points,rects,pad=0){
  for(let i=0;i<points.length-1;i++){
    for(const rect of rects){
      if(segmentIntersectsRect(points[i],points[i+1],rect,pad))return true;
    }
  }
  return false;
}

function polylinePathD(points){
  if(!points||points.length<2)return '';
  let d=`M${fmtNum(points[0].x)} ${fmtNum(points[0].y)}`;
  for(let i=1;i<points.length;i++){
    d+=` L${fmtNum(points[i].x)} ${fmtNum(points[i].y)}`;
  }
  return d;
}

function polylinesCross(ptsA,ptsB){
  if(!ptsA||ptsA.length<2||!ptsB||ptsB.length<2)return false;
  for(let i=0;i<ptsA.length-1;i++){
    for(let j=0;j<ptsB.length-1;j++){
      if(segmentsProperlyIntersect(ptsA[i],ptsA[i+1],ptsB[j],ptsB[j+1]))return true;
    }
  }
  return false;
}

function countPolylineLeaderCrossings(pts,existingLeaders){
  if(!Array.isArray(existingLeaders)||existingLeaders.length===0)return 0;
  let hits=0;
  for(const ex of existingLeaders){
    const ep=ex&&ex.points;
    if(ep&&ep.length>=2&&polylinesCross(pts,ep))hits++;
  }
  return hits;
}

function clampPointToBounds(pt,bounds){
  if(!bounds)return pt;
  const minX=Number.isFinite(bounds.minX)?bounds.minX:-Infinity;
  const maxX=Number.isFinite(bounds.maxX)?bounds.maxX:Infinity;
  const minY=Number.isFinite(bounds.minY)?bounds.minY:-Infinity;
  const maxY=Number.isFinite(bounds.maxY)?bounds.maxY:Infinity;
  return {x:clamp(pt.x,minX,maxX),y:clamp(pt.y,minY,maxY)};
}

/* Leader-line routing & obstacle/crossing-avoidance stage.
   Evaluates straight, orthogonal elbow, and perpendicular detour candidates
   against already-placed leaders, hard obstacles, label boxes, and soft obstacles. */
function routeLeader(badge,anchorPt,options={}){
  const ep=computeLeaderEndpoints(badge,anchorPt,options);
  if(!ep.visible){
    return {
      mode:'none',
      points:[],
      pathD:'',
      crossesHardObstacle:false,
      crossesSoftObstacle:false,
      crossesLabel:false,
      leaderCrossings:0,
      status:'clear',
      length:0,
      visible:false
    };
  }
  const mode=options.mode||'auto';
  const hardObstacles=(options.hardObstacles||[]).map(normalizeRect).filter(Boolean);
  const softObstacles=(options.softObstacles||[]).map(normalizeRect).filter(Boolean);
  const labelBoxes=(options.labelBoxes||[]).map(normalizeRect).filter(Boolean);
  const existingLeaders=Array.isArray(options.existingLeaders)?options.existingLeaders:[];
  const bounds=options.bounds||null;
  const p1={x:ep.x1,y:ep.y1};
  const p2={x:ep.x2,y:ep.y2};

  function evaluate(pts,chosenMode){
    const crossesHard=polylineIntersectsAny(pts,hardObstacles,1);
    const crossesSoft=polylineIntersectsAny(pts,softObstacles,1);
    const crossesLbl=polylineIntersectsAny(pts,labelBoxes,1);
    const lCross=countPolylineLeaderCrossings(pts,existingLeaders);
    let totalLen=0;
    for(let i=0;i<pts.length-1;i++){
      totalLen+=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y);
    }
    const bendPenalty=pts.length>2?(pts.length-2)*4:0;
    const cost=(lCross*2e5)+(crossesHard?1e5:0)+(crossesLbl?5e4:0)+(crossesSoft?400:0)+totalLen+bendPenalty;
    const status=(lCross>0||crossesHard||crossesLbl)
      ?'obstructed'
      :(crossesSoft||chosenMode!=='straight'?'constrained':'clear');
    return {
      mode:chosenMode,
      points:pts,
      pathD:polylinePathD(pts),
      crossesHardObstacle:crossesHard,
      crossesSoftObstacle:crossesSoft,
      crossesLabel:crossesLbl,
      leaderCrossings:lCross,
      status,
      length:totalLen,
      visible:true,
      cost
    };
  }

  const straight=evaluate([p1,p2],'straight');
  if(mode==='straight'||(mode==='auto'&&straight.leaderCrossings===0&&!straight.crossesHardObstacle&&!straight.crossesLabel&&!straight.crossesSoftObstacle)){
    return straight;
  }

  const midX=(p1.x+p2.x)/2;
  const midY=(p1.y+p2.y)/2;
  const dx=p2.x-p1.x,dy=p2.y-p1.y;
  const dist=Math.hypot(dx,dy)||1;
  const nx=-dy/dist,ny=dx/dist;

  const candidates=[
    [p1,clampPointToBounds({x:p2.x,y:p1.y},bounds),p2],
    [p1,clampPointToBounds({x:p1.x,y:p2.y},bounds),p2],
    [p1,clampPointToBounds({x:midX,y:p1.y},bounds),clampPointToBounds({x:midX,y:p2.y},bounds),p2],
    [p1,clampPointToBounds({x:p1.x,y:midY},bounds),clampPointToBounds({x:p2.x,y:midY},bounds),p2]
  ];
  const minPx=Math.min(p1.x,p2.x),maxPx=Math.max(p1.x,p2.x);
  const minPy=Math.min(p1.y,p2.y),maxPy=Math.max(p1.y,p2.y);
  for(const margin of [36,68]){
    const topY=clampPointToBounds({x:midX,y:minPy-margin},bounds).y;
    const botY=clampPointToBounds({x:midX,y:maxPy+margin},bounds).y;
    const leftX=clampPointToBounds({x:minPx-margin,y:midY},bounds).x;
    const rightX=clampPointToBounds({x:maxPx+margin,y:midY},bounds).x;
    candidates.push([p1,clampPointToBounds({x:p1.x,y:topY},bounds),clampPointToBounds({x:p2.x,y:topY},bounds),p2]);
    candidates.push([p1,clampPointToBounds({x:p1.x,y:botY},bounds),clampPointToBounds({x:p2.x,y:botY},bounds),p2]);
    candidates.push([p1,clampPointToBounds({x:leftX,y:p1.y},bounds),clampPointToBounds({x:leftX,y:p2.y},bounds),p2]);
    candidates.push([p1,clampPointToBounds({x:rightX,y:p1.y},bounds),clampPointToBounds({x:rightX,y:p2.y},bounds),p2]);
    /* Outer wrap around anchor/badge for X-crossing resolution */
    candidates.push([
      p1,
      clampPointToBounds({x:p1.x,y:botY},bounds),
      clampPointToBounds({x:rightX,y:botY},bounds),
      clampPointToBounds({x:rightX,y:p2.y},bounds),
      p2
    ]);
    candidates.push([
      p1,
      clampPointToBounds({x:p1.x,y:topY},bounds),
      clampPointToBounds({x:rightX,y:topY},bounds),
      clampPointToBounds({x:rightX,y:p2.y},bounds),
      p2
    ]);
    candidates.push([
      p1,
      clampPointToBounds({x:leftX,y:p1.y},bounds),
      clampPointToBounds({x:leftX,y:topY},bounds),
      clampPointToBounds({x:p2.x,y:topY},bounds),
      p2
    ]);
    candidates.push([
      p1,
      clampPointToBounds({x:leftX,y:p1.y},bounds),
      clampPointToBounds({x:leftX,y:botY},bounds),
      clampPointToBounds({x:p2.x,y:botY},bounds),
      p2
    ]);
  }
  for(const off of [-28,28,-56,56,-92,92]){
    candidates.push([p1,clampPointToBounds({x:midX+nx*off,y:midY+ny*off},bounds),p2]);
    candidates.push([
      p1,
      clampPointToBounds({x:p1.x+nx*off*0.75,y:p1.y+ny*off*0.75},bounds),
      clampPointToBounds({x:p2.x+nx*off*0.75,y:p2.y+ny*off*0.75},bounds),
      p2
    ]);
  }
  /* Wrap-around detours around existing leaders (both crossed and nearby) */
  if(existingLeaders.length>0){
    let exMinX=Infinity,exMaxX=-Infinity,exMinY=Infinity,exMaxY=-Infinity;
    for(const ex of existingLeaders){
      if(!ex||!ex.points||ex.points.length<2)continue;
      for(const pt of ex.points){
        if(pt.x<exMinX)exMinX=pt.x;
        if(pt.x>exMaxX)exMaxX=pt.x;
        if(pt.y<exMinY)exMinY=pt.y;
        if(pt.y>exMaxY)exMaxY=pt.y;
      }
    }
    if(Number.isFinite(exMinX)){
      for(const pad of [14,32]){
        const wTop=clampPointToBounds({x:midX,y:exMinY-pad},bounds).y;
        const wBot=clampPointToBounds({x:midX,y:exMaxY+pad},bounds).y;
        const wLeft=clampPointToBounds({x:exMinX-pad,y:midY},bounds).x;
        const wRight=clampPointToBounds({x:exMaxX+pad,y:midY},bounds).x;
        candidates.push([p1,clampPointToBounds({x:p1.x,y:wBot},bounds),clampPointToBounds({x:p2.x,y:wBot},bounds),p2]);
        candidates.push([p1,clampPointToBounds({x:p1.x,y:wTop},bounds),clampPointToBounds({x:p2.x,y:wTop},bounds),p2]);
        candidates.push([p1,clampPointToBounds({x:wLeft,y:p1.y},bounds),clampPointToBounds({x:wLeft,y:p2.y},bounds),p2]);
        candidates.push([p1,clampPointToBounds({x:wRight,y:p1.y},bounds),clampPointToBounds({x:wRight,y:p2.y},bounds),p2]);
        candidates.push([
          p1,
          clampPointToBounds({x:p1.x,y:wBot},bounds),
          clampPointToBounds({x:wRight,y:wBot},bounds),
          clampPointToBounds({x:wRight,y:p2.y},bounds),
          p2
        ]);
        candidates.push([
          p1,
          clampPointToBounds({x:p1.x,y:wBot},bounds),
          clampPointToBounds({x:wLeft,y:wBot},bounds),
          clampPointToBounds({x:wLeft,y:p2.y},bounds),
          p2
        ]);
        candidates.push([
          p1,
          clampPointToBounds({x:p1.x,y:wTop},bounds),
          clampPointToBounds({x:wRight,y:wTop},bounds),
          clampPointToBounds({x:wRight,y:p2.y},bounds),
          p2
        ]);
        candidates.push([
          p1,
          clampPointToBounds({x:p1.x,y:wTop},bounds),
          clampPointToBounds({x:wLeft,y:wTop},bounds),
          clampPointToBounds({x:wLeft,y:p2.y},bounds),
          p2
        ]);
      }
    }
  }
  let best=mode==='elbow'?null:straight;
  for(const pts of candidates){
    const ev=evaluate(pts,'elbow');
    if(!best||ev.cost<best.cost-1e-6)best=ev;
  }
  return best;
}

function countLeaderCrossings(leaders){
  const list=Array.isArray(leaders)?leaders:[];
  const pairs=[];
  for(let i=0;i<list.length;i++){
    const pi=list[i]&&list[i].points;
    if(!pi||pi.length<2)continue;
    for(let j=i+1;j<list.length;j++){
      const pj=list[j]&&list[j].points;
      if(!pj||pj.length<2)continue;
      if(polylinesCross(pi,pj))pairs.push([i,j]);
    }
  }
  return {count:pairs.length,pairs};
}

/* Coordinated multi-leader routing pass: routes leaders sequentially against
   previously placed leaders + hard/soft obstacles + label boxes, then runs a
   refinement sweep on any obstructed leader and reconciles exact crossing counts. */
function routeLeaders(requests,options={}){
  const reqs=Array.isArray(requests)?requests:[];
  const hardObstacles=options.hardObstacles||[];
  const softObstacles=options.softObstacles||[];
  const bounds=options.bounds||null;

  const order=reqs.map((req,idx)=>{
    const dx=(req.anchorPt?.x??0)-(req.badge?.lx??0);
    const dy=(req.anchorPt?.y??0)-(req.badge?.ly??0);
    return {req,idx,dist:Math.hypot(dx,dy)};
  });
  order.sort((a,b)=>{
    if(Math.abs(a.dist-b.dist)>1e-6)return a.dist-b.dist;
    return a.idx-b.idx;
  });

  const routedByIdx=new Array(reqs.length).fill(null);
  const placedSoFar=[];
  for(const entry of order){
    const r=entry.req;
    const res=routeLeader(r.badge,r.anchorPt,{
      mode:r.mode||options.mode||'auto',
      hardObstacles,
      softObstacles,
      labelBoxes:r.labelBoxes||[],
      existingLeaders:placedSoFar,
      bounds,
      pad:r.pad??options.pad??1,
      anchorInset:r.anchorInset??options.anchorInset??0
    });
    routedByIdx[entry.idx]=res;
    if(res.visible)placedSoFar.push(res);
  }

  /* Refinement pass: if any visible leader is obstructed, re-route against all others */
  for(let sweep=0;sweep<2;sweep++){
    let improved=false;
    for(const entry of order){
      const cur=routedByIdx[entry.idx];
      if(!cur||!cur.visible||cur.status==='clear')continue;
      const others=routedByIdx.filter((o,j)=>j!==entry.idx&&o&&o.visible);
      const r=entry.req;
      const alt=routeLeader(r.badge,r.anchorPt,{
        mode:r.mode||options.mode||'auto',
        hardObstacles,
        softObstacles,
        labelBoxes:r.labelBoxes||[],
        existingLeaders:others,
        bounds,
        pad:r.pad??options.pad??1,
        anchorInset:r.anchorInset??options.anchorInset??0
      });
      if(alt.visible&&alt.cost<cur.cost-1e-6){
        routedByIdx[entry.idx]=alt;
        improved=true;
      }
    }
    if(!improved)break;
  }

  const visibleList=[];
  const visToOrig=[];
  routedByIdx.forEach((r,idx)=>{
    if(r&&r.visible){
      visToOrig.push(idx);
      visibleList.push(r);
    }
  });
  const crossings=countLeaderCrossings(visibleList);
  const perVisCross=new Array(visibleList.length).fill(0);
  for(const [a,b] of crossings.pairs){
    perVisCross[a]++;
    perVisCross[b]++;
  }
  let obstructedCount=0;
  visibleList.forEach((r,vi)=>{
    r.leaderCrossings=perVisCross[vi];
    r.status=(r.leaderCrossings>0||r.crossesHardObstacle||r.crossesLabel)
      ?'obstructed'
      :(r.crossesSoftObstacle||r.mode!=='straight'?'constrained':'clear');
    if(r.status==='obstructed')obstructedCount++;
  });
  return {routedByIdx,visibleList,crossings,obstructedCount};
}

/* Single canonical annotation descriptor pipeline shared by both
   renderAnnotationLayer (DOM) and annotationMarkup (string-SVG). */
function buildAnnotationDescriptors(placed,options={}){
  const items=Array.isArray(placed)?placed:[];
  const shapeDefault=options.shape||'pill';
  const alwaysLeader=Boolean(options.alwaysLeader);
  const leaderMode=options.leaderMode||'auto';
  const hardObstacles=options.hardObstacles||[];
  const softObstacles=options.softObstacles||[];
  const bounds=options.bounds||null;
  const backingFill=options.backingFill||'rgba(255,255,255,0.94)';
  const defaultBorder=options.borderColor||'#b8cdc9';
  const defaultText=options.textColor||'#173b40';
  const defaultLeader=options.leaderColor||'#5f817d';
  const leaderDash=options.leaderDash!==undefined?options.leaderDash:'3 2';
  const leaderWidth=Number.isFinite(options.leaderWidth)?options.leaderWidth:1.25;
  const leaderOpacity=Number.isFinite(options.leaderOpacity)?options.leaderOpacity:0.85;
  const haloColor=options.haloColor||'#ffffff';
  const haloWidth=Number.isFinite(options.haloWidth)?options.haloWidth:leaderWidth+2.4;
  const haloOpacity=Number.isFinite(options.haloOpacity)?options.haloOpacity:0.82;
  const className=typeof options.className==='string'?options.className:'';

  const allBoxes=items.map(it=>{
    const shp=it.shape||shapeDefault;
    if(shp==='circle'){
      const r=Number.isFinite(it.r)?it.r:10.5;
      return {x:it.lx-r,y:it.ly-r,width:r*2,height:r*2};
    }
    const w=Number.isFinite(it.width)?it.width:40;
    const h=Number.isFinite(it.height)?it.height:20;
    return {x:it.lx-w/2,y:it.ly-h/2,width:w,height:h};
  });

  const leaderReqs=[];
  const leaderReqItems=[];
  const badges=[];

  items.forEach((it,idx)=>{
    const shp=it.shape||shapeDefault;
    const text=String(it.text??it.txt??'');
    const textColor=it.fill||it.col||defaultText;
    const borderColor=it.borderColor||it.stroke||(shp==='circle'?textColor:defaultBorder);
    const fontSize=Number.isFinite(it.fontSize)?it.fontSize:LABEL_FONT_DEFAULTS.fontSize;
    const fontWeight=Number.isFinite(it.fontWeight)?it.fontWeight:LABEL_FONT_DEFAULTS.fontWeight;
    const fontFamily=it.fontFamily||LABEL_FONT_DEFAULTS.fontFamily;
    const rx=Number.isFinite(it.rx)?it.rx:LABEL_FONT_DEFAULTS.rx;
    const r=Number.isFinite(it.r)?it.r:10.5;
    const width=Number.isFinite(it.width)?it.width:allBoxes[idx].width;
    const height=Number.isFinite(it.height)?it.height:allBoxes[idx].height;

    const wantLeader=alwaysLeader||Boolean(it.alwaysLeader)||Boolean(it.moved);
    if(wantLeader&&Number.isFinite(it.ax)&&Number.isFinite(it.ay)){
      leaderReqs.push({
        badge:{shape:shp,lx:it.lx,ly:it.ly,width,height,r},
        anchorPt:{x:it.ax,y:it.ay},
        mode:it.leaderMode||leaderMode,
        labelBoxes:allBoxes.filter((_,j)=>j!==idx),
        pad:options.leaderPad??1,
        anchorInset:it.anchorInset??options.anchorInset??0
      });
      leaderReqItems.push(it);
    }

    badges.push({
      shape:shp,
      id:it.id||'',
      text,
      lx:it.lx,
      ly:it.ly,
      x:it.lx-width/2,
      y:it.ly-height/2,
      width,
      height,
      rx,
      r,
      fill:it.backingFill||backingFill,
      stroke:borderColor,
      strokeWidth:it.strokeWidth??(shp==='circle'?1.8:1.1),
      textColor,
      fontSize,
      fontWeight,
      fontFamily,
      textDy:shp==='circle'?4:fontSize*0.35,
      className:it.className!==undefined?it.className:className,
      groupAttrs:it.groupAttrs||null,
      textAttrs:it.textAttrs||null,
      status:it.status||'clear',
      boundsOverflow:Boolean(it.boundsOverflow)
    });
  });

  const coordinated=routeLeaders(leaderReqs,{
    mode:leaderMode,
    hardObstacles,
    softObstacles,
    bounds,
    pad:options.leaderPad??1,
    anchorInset:options.anchorInset??0
  });

  const leaders=[];
  coordinated.routedByIdx.forEach((routed,ri)=>{
    if(!routed||!routed.visible)return;
    const it=leaderReqItems[ri];
    leaders.push({
      id:it.id||'',
      mode:routed.mode,
      pathD:routed.pathD,
      points:routed.points,
      stroke:it.leaderColor||it.col||defaultLeader,
      strokeWidth:it.leaderWidth??leaderWidth,
      dash:it.leaderDash!==undefined?it.leaderDash:leaderDash,
      opacity:it.leaderOpacity??leaderOpacity,
      haloColor,
      haloWidth,
      haloOpacity,
      crossesHardObstacle:routed.crossesHardObstacle,
      crossesSoftObstacle:routed.crossesSoftObstacle,
      crossesLabel:routed.crossesLabel,
      leaderCrossings:routed.leaderCrossings,
      status:routed.status
    });
  });

  return {
    leaders,
    badges,
    crossings:coordinated.crossings,
    obstructedLeaders:coordinated.obstructedCount
  };
}

function renderAnnotationLayer(parent,placed,options={}){
  const desc=buildAnnotationDescriptors(placed,options);
  if(!parent||typeof document==='undefined')return desc;

  const mk=(tag,attrs,text)=>{
    const e=document.createElementNS(SVG_NS,tag);
    for(const [k,v] of Object.entries(attrs)){
      if(v!==undefined&&v!==null&&v!=='')e.setAttribute(k,String(v));
    }
    if(text!==undefined)e.textContent=text;
    return e;
  };

  /* Reuse/replace named layer if layerId is given so repeated renders never accumulate nodes */
  let rootG;
  if(options.layerAttr){
    const existing=parent.querySelector(`[${options.layerAttr}]`);
    if(existing)existing.remove();
    rootG=mk('g',{[options.layerAttr]:'true'});
  }else{
    rootG=mk('g',{'data-osc3d-annotations':'true'});
  }

  const leaderGAttrs=options.leadersAttr?{[options.leadersAttr]:'true'}:{'data-osc3d-leaders':'true'};
  leaderGAttrs['data-osc3d-leader-crossings']=String(desc.crossings.count);
  leaderGAttrs['data-osc3d-obstructed-leaders']=String(desc.obstructedLeaders);
  const leaderG=mk('g',leaderGAttrs);
  for(const l of desc.leaders){
    leaderG.appendChild(mk('path',{
      d:l.pathD,
      fill:'none',
      stroke:l.haloColor,
      'stroke-width':fmtNum(l.haloWidth),
      'stroke-linecap':'round',
      'stroke-linejoin':'round',
      opacity:fmtNum(l.haloOpacity),
      'pointer-events':'none'
    }));
    leaderG.appendChild(mk('path',{
      d:l.pathD,
      fill:'none',
      stroke:l.stroke,
      'stroke-width':fmtNum(l.strokeWidth),
      'stroke-dasharray':l.dash||undefined,
      'stroke-linecap':'round',
      'stroke-linejoin':'round',
      opacity:fmtNum(l.opacity),
      'pointer-events':'none'
    }));
  }
  rootG.appendChild(leaderG);

  const badgeG=mk('g',options.badgesAttr?{[options.badgesAttr]:'true'}:{'data-osc3d-badges':'true'});
  for(const b of desc.badges){
    const gAttrs={'data-osc3d-label-status':b.status,...(b.boundsOverflow?{'data-osc3d-bounds-overflow':'true'}:{}),...(b.groupAttrs||{})};
    if(b.id&&!gAttrs['data-osc3d-label'])gAttrs['data-osc3d-label']=b.id;
    const g=mk('g',gAttrs);
    if(b.shape==='circle'){
      g.appendChild(mk('circle',{
        cx:fmtNum(b.lx),
        cy:fmtNum(b.ly),
        r:fmtNum(b.r),
        fill:b.fill,
        stroke:b.stroke,
        'stroke-width':fmtNum(b.strokeWidth)
      }));
    }else{
      g.appendChild(mk('rect',{
        x:fmtNum(b.x),
        y:fmtNum(b.y),
        width:fmtNum(b.width),
        height:fmtNum(b.height),
        rx:fmtNum(b.rx),
        fill:b.fill,
        stroke:b.stroke,
        'stroke-width':fmtNum(b.strokeWidth)
      }));
    }
    const tAttrs={
      x:fmtNum(b.lx),
      y:fmtNum(b.ly+b.textDy),
      'text-anchor':'middle',
      'font-size':fmtNum(b.fontSize),
      'font-weight':String(b.fontWeight),
      fill:b.textColor,
      class:b.className||undefined,
      ...(b.textAttrs||{})
    };
    g.appendChild(mk('text',tAttrs,b.text));
    badgeG.appendChild(g);
  }
  rootG.appendChild(badgeG);
  parent.appendChild(rootG);
  return desc;
}

function attrsToString(attrs){
  let out='';
  for(const [k,v] of Object.entries(attrs)){
    if(v!==undefined&&v!==null&&v!==''){
      out+=` ${k}="${escapeXml(v)}"`;
    }
  }
  return out;
}

function annotationMarkup(placed,options={}){
  const desc=buildAnnotationDescriptors(placed,options);
  const leaderParts=[];
  for(const l of desc.leaders){
    leaderParts.push(
      `<path${attrsToString({
        d:l.pathD,
        fill:'none',
        stroke:l.haloColor,
        'stroke-width':fmtNum(l.haloWidth),
        'stroke-linecap':'round',
        'stroke-linejoin':'round',
        opacity:fmtNum(l.haloOpacity),
        'pointer-events':'none'
      })}/>`+
      `<path${attrsToString({
        d:l.pathD,
        fill:'none',
        stroke:l.stroke,
        'stroke-width':fmtNum(l.strokeWidth),
        'stroke-dasharray':l.dash||undefined,
        'stroke-linecap':'round',
        'stroke-linejoin':'round',
        opacity:fmtNum(l.opacity),
        'pointer-events':'none'
      })}/>`
    );
  }

  const badgeParts=[];
  for(const b of desc.badges){
    const gAttrs={'data-osc3d-label-status':b.status,...(b.boundsOverflow?{'data-osc3d-bounds-overflow':'true'}:{}),...(b.groupAttrs||{})};
    if(b.id&&!gAttrs['data-osc3d-label']&&!gAttrs['data-mg-label'])gAttrs['data-osc3d-label']=b.id;
    const shapeSvg=b.shape==='circle'
      ?`<circle${attrsToString({cx:fmtNum(b.lx),cy:fmtNum(b.ly),r:fmtNum(b.r),fill:b.fill,stroke:b.stroke,'stroke-width':fmtNum(b.strokeWidth)})}/>`
      :`<rect${attrsToString({x:fmtNum(b.x),y:fmtNum(b.y),width:fmtNum(b.width),height:fmtNum(b.height),rx:fmtNum(b.rx),fill:b.fill,stroke:b.stroke,'stroke-width':fmtNum(b.strokeWidth)})}/>`;
    const styleStr=`font-size:${fmtNum(b.fontSize)}px;font-weight:${b.fontWeight};fill:${b.textColor}`;
    const tAttrs={
      x:fmtNum(b.lx),
      y:fmtNum(b.ly+b.textDy),
      'text-anchor':'middle',
      style:styleStr,
      class:b.className||undefined,
      ...(b.textAttrs||{})
    };
    badgeParts.push(`<g${attrsToString(gAttrs)}>${shapeSvg}<text${attrsToString(tAttrs)}>${escapeXml(b.text)}</text></g>`);
  }

  return {
    leadersSvg:leaderParts.join(''),
    badgesSvg:badgeParts.join(''),
    descriptors:desc
  };
}

const api=Object.freeze({
  DEG,
  add,
  sub,
  scale,
  dot,
  cross,
  len,
  normalize,
  clamp,
  createCamera,
  project,
  sortPainter,
  emFieldBasis,
  emFieldVectors,
  attachOrbitController,
  LABEL_FONT_DEFAULTS,
  escapeXml,
  contrastRatio,
  estimateLabelBox,
  resolveLabelCollisions,
  layoutMarginColumns,
  computeLeaderEndpoints,
  routeLeader,
  routeLeaders,
  countLeaderCrossings,
  buildAnnotationDescriptors,
  renderAnnotationLayer,
  annotationMarkup
});

if(typeof window!=='undefined')window.OSC3D=api;
if(typeof globalThis!=='undefined')globalThis.OSC3D=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
