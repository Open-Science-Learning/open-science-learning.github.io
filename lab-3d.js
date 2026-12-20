/* Reusable zero-dependency right-handed 3D math, orbit camera, EM wave, and opt-in orbit interaction helpers. */
(()=>{
const DEG=Math.PI/180;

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
    if(e&&e.pointerType==='touch'&&e.type!=='lostpointercapture'){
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
  attachOrbitController
});

if(typeof window!=='undefined')window.OSC3D=api;
if(typeof globalThis!=='undefined')globalThis.OSC3D=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
