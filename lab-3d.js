/* Reusable zero-dependency right-handed 3D math, orbit camera, and EM wave helpers. */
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
  emFieldVectors
});

if(typeof window!=='undefined')window.OSC3D=api;
if(typeof globalThis!=='undefined')globalThis.OSC3D=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
