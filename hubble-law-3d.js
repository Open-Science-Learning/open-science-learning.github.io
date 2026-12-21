/* 3D SVG expanding-universe & observer-frame invariance renderer for Hubble's Law.
   Uses window.OSC3D for right-handed projection/depth sorting and consumes
   window.OSCModels.hubbleValues / hubbleOlsSlope as the single source of truth.
   Strictly event-driven: zero idle animation loops, zero WebGL dependency. */
(()=>{
const NS='http://www.w3.org/2000/svg';
const C_KMS=299792.458;
const HA_REST_NM=656.47;

const PRESETS=Object.freeze({
  iso:{yaw:-0.56,pitch:0.34},
  front:{yaw:0.0,pitch:0.06},
  top:{yaw:0.0,pitch:1.22}
});

/* Fixed, deterministic 3D galaxy population in Mpc inside [-150, +150]^3 Mpc.
   Observer A sits at (0, 0, 0); Observer B sits at a clearly identifiable off-center
   3D position (95, 55, 65) inside the same volume. Positions NEVER move when
   switching reference observers. */
const GALAXIES=Object.freeze([
  {id:'A',label:'Obs A',pos:Object.freeze([0,0,0])},
  {id:'B',label:'Obs B',pos:Object.freeze([95,55,65])},
  {id:'G1',pos:Object.freeze([-128,-88,-92])},
  {id:'G2',pos:Object.freeze([-115,74,-68])},
  {id:'G3',pos:Object.freeze([-96,-54,88])},
  {id:'G4',pos:Object.freeze([-84,96,76])},
  {id:'G5',pos:Object.freeze([-62,-112,-28])},
  {id:'G6',pos:Object.freeze([-48,38,-118])},
  {id:'G7',pos:Object.freeze([-42,126,-16])},
  {id:'G8',pos:Object.freeze([-34,-42,-64])},
  {id:'G9',pos:Object.freeze([-18,-86,112])},
  {id:'G10',pos:Object.freeze([-12,68,46])},
  {id:'G11',pos:Object.freeze([18,-122,-78])},
  {id:'G12',pos:Object.freeze([28,118,-84])},
  {id:'G13',pos:Object.freeze([42,-68,94])},
  {id:'G14',pos:Object.freeze([52,82,-36])},
  {id:'G15',pos:Object.freeze([64,-34,-114])},
  {id:'G16',pos:Object.freeze([78,-96,24])},
  {id:'G17',pos:Object.freeze([116,-58,-72])},
  {id:'G18',pos:Object.freeze([122,94,-48])},
  {id:'G19',pos:Object.freeze([132,-76,84])},
  {id:'G20',pos:Object.freeze([126,18,116])},
  {id:'G21',pos:Object.freeze([-134,14,22])},
  {id:'G22',pos:Object.freeze([24,112,118])}
]);

function getGalaxy(id){
  return GALAXIES.find(g=>g.id===id)||GALAXIES[0];
}

function olsSlope(pairs){
  if(typeof window!=='undefined'&&window.OSCModels&&window.OSCModels.hubbleOlsSlope){
    return window.OSCModels.hubbleOlsSlope(pairs);
  }
  let sdv=0,sdd=0;
  for(const [di,vi] of pairs){sdv+=di*vi;sdd+=di*di;}
  return sdd>0?sdv/sdd:0;
}

/* Pure observer-frame transformation:
   v_{iO} = H * (r_i - r_O), preserving fixed galaxy positions r_i. */
function observerFrame(H,observerId='A'){
  const obs=getGalaxy(observerId);
  const [ox,oy,oz]=obs.pos;
  const entries=[];
  const pairs=[];
  for(const g of GALAXIES){
    const dx=g.pos[0]-ox,dy=g.pos[1]-oy,dz=g.pos[2]-oz;
    const dist=Math.hypot(dx,dy,dz);
    const vx=H*dx,vy=H*dy,vz=H*dz;
    const speed=H*dist;
    const z=speed/C_KMS;
    const isObserver=g.id===obs.id;
    entries.push({
      id:g.id,
      label:g.label||'',
      pos:g.pos,
      dr:[dx,dy,dz],
      dist,
      vel:[vx,vy,vz],
      speed,
      z,
      isObserver
    });
    if(dist>1e-12)pairs.push([dist,speed]);
  }
  return {
    observerId:obs.id,
    observerPos:obs.pos,
    H,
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

function fmt(n){return Number.isFinite(n)?n.toFixed(1):'0'}
function fmtVal(x){
  if(typeof scientificDisplay==='function')return scientificDisplay(x,3);
  return Number(x.toPrecision(3)).toString();
}

function speedColor(speed){
  if(speed<6500)return '#147d78';
  if(speed<13000)return '#b56b25';
  return '#a63a2a';
}

function drawArrow2D(parent,x1,y1,x2,y2,opts){
  const c=opts.color||'#147d78';
  const w=opts.width||2.0;
  const head=opts.head||7.5;
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(len<1.5)return;
  if(opts.halo){
    createEl(parent,'line',{
      x1:fmt(x1),y1:fmt(y1),x2:fmt(x2),y2:fmt(y2),
      stroke:'rgba(238,245,244,0.86)','stroke-width':w+2.4,'stroke-linecap':'round'
    });
  }
  const attrs={x1:fmt(x1),y1:fmt(y1),x2:fmt(x2),y2:fmt(y2),stroke:c,'stroke-width':w,'stroke-linecap':'round'};
  if(opts.dash)attrs['stroke-dasharray']=opts.dash;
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

function render(svg,state){
  const D=window.OSC3D;
  const {H,d,v,z,lambda,observerId='A',showVelField=true,showRedshiftCue=false,yaw,pitch}=state;
  const hasCue=Boolean(showRedshiftCue);
  const vbH=hasCue?442:392;
  svg.setAttribute('viewBox',`0 0 720 ${vbH}`);

  const cam=D.createCamera({
    yaw,
    pitch,
    distance:10.6,
    focal:740,
    cx:360,
    cy:192,
    target:[0,0,0]
  });

  const WORLD_SCALE=1/92;
  const VEL_SCALE=0.00235;
  const toWorld=p=>[p[0]*WORLD_SCALE,p[1]*WORLD_SCALE,p[2]*WORLD_SCALE];

  const frame=observerFrame(H,observerId);

  svg.replaceChildren();
  createEl(svg,'rect',{x:4,y:4,width:712,height:vbH-8,rx:8,fill:'#e8f2ee'});

  const defs=createEl(svg,'defs',{});
  const cp=createEl(defs,'clipPath',{id:'hl3dClip'});
  createEl(cp,'rect',{x:6,y:6,width:708,height:338,rx:6});

  const root=createEl(svg,'g',{
    'data-hl-mode':'3d',
    'data-cam-yaw':cam.yaw.toFixed(4),
    'data-cam-pitch':cam.pitch.toFixed(4),
    'data-hl-observer':frame.observerId,
    'data-hl-h0':String(H),
    'data-hl-d':String(d),
    'data-hl-recovered-h':frame.recoveredH.toFixed(6),
    'data-hl-vel-field':String(Boolean(showVelField))
  });
  const scene=createEl(root,'g',{'clip-path':'url(#hl3dClip)'});
  const items=[];
  const hlLabels=[];

  /* 1. Subtle 3D cubic comoving reference volume [-160, +160]^3 Mpc */
  const C=160;
  const cubeVerts=[
    [-C,-C,-C],[C,-C,-C],[C,C,-C],[-C,C,-C],
    [-C,-C,C],[C,-C,C],[C,C,C],[-C,C,C]
  ].map(p=>D.project(toWorld(p),cam));
  const cubeEdges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  for(const [i0,i1] of cubeEdges){
    const a=cubeVerts[i0],b=cubeVerts[i1];
    items.push({
      depth:(a.depth+b.depth)/2+0.6,
      draw(g){
        createEl(g,'line',{
          x1:fmt(a.x),y1:fmt(a.y),x2:fmt(b.x),y2:fmt(b.y),
          stroke:'#9cb8b5','stroke-width':1,'stroke-dasharray':'4 4','stroke-opacity':0.75
        });
      }
    });
  }
  /* Subtle bottom reference grid (y = -160 Mpc) */
  for(const t of [-80,0,80]){
    const p1=D.project(toWorld([t,-C,-C]),cam),p2=D.project(toWorld([t,-C,C]),cam);
    const p3=D.project(toWorld([-C,-C,t]),cam),p4=D.project(toWorld([C,-C,t]),cam);
    items.push({
      depth:(p1.depth+p2.depth)/2+0.7,
      draw(g){
        createEl(g,'line',{x1:fmt(p1.x),y1:fmt(p1.y),x2:fmt(p2.x),y2:fmt(p2.y),stroke:'#b5ccc9','stroke-width':0.8,'stroke-opacity':0.6});
        createEl(g,'line',{x1:fmt(p3.x),y1:fmt(p3.y),x2:fmt(p4.x),y2:fmt(p4.y),stroke:'#b5ccc9','stroke-width':0.8,'stroke-opacity':0.6});
      }
    });
  }

  /* 2. Fixed background galaxy population + observer-relative recession velocity vectors.
        Dot radii stay uniform (r = 4.2) so perspective/depth shading does not imply
        an unsupported cosmological angular-size reduction. */
  const projObs=D.project(toWorld(frame.observerPos),cam);
  for(const entry of frame.entries){
    const p=D.project(toWorld(entry.pos),cam);
    const depthShade=Math.max(0.55,Math.min(1,1.35-(p.depth-7.0)/8.0));

    /* Recession velocity arrow for every galaxy except the active observer (zero-distance limit) */
    if(showVelField&&!entry.isObserver&&entry.dist>1e-9){
      const tipWorld=[
        (entry.pos[0]+entry.vel[0]*VEL_SCALE)*WORLD_SCALE,
        (entry.pos[1]+entry.vel[1]*VEL_SCALE)*WORLD_SCALE,
        (entry.pos[2]+entry.vel[2]*VEL_SCALE)*WORLD_SCALE
      ];
      const pTip=D.project(tipWorld,cam);
      const col=speedColor(entry.speed);
      const isRefObs=(entry.id==='A'||entry.id==='B');
      items.push({
        depth:(p.depth+pTip.depth)/2-0.02,
        draw(g){
          const vg=createEl(g,'g',{
            'data-hl-vel-galaxy':entry.id,
            'data-hl-vel-observer':frame.observerId,
            'data-hl-vel-speed':entry.speed.toFixed(3)
          });
          drawArrow2D(vg,p.x,p.y,pTip.x,pTip.y,{
            color:col,
            width:isRefObs?2.5:1.9,
            head:isRefObs?8:6.5,
            halo:true,
            opacity:Math.max(0.72,depthShade)
          });
        }
      });
    }

    /* Galaxy marker at FIXED 3D coordinate */
    items.push({
      depth:p.depth-(entry.isObserver?0.08:0.01),
      draw(g){
        const gg=createEl(g,'g',{
          'data-hl-galaxy':entry.id,
          'data-hl-pos':`${entry.pos[0]},${entry.pos[1]},${entry.pos[2]}`
        });
        if(entry.isObserver){
          gg.setAttribute('data-hl-observer-active',entry.id);
          createEl(gg,'circle',{cx:fmt(p.x),cy:fmt(p.y),r:10.5,fill:'rgba(20,125,120,0.16)',stroke:'#0f5c59','stroke-width':2.2});
          createEl(gg,'circle',{cx:fmt(p.x),cy:fmt(p.y),r:4.5,fill:'#0f5c59'});
          createEl(gg,'line',{x1:fmt(p.x-14),y1:fmt(p.y),x2:fmt(p.x-7),y2:fmt(p.y),stroke:'#0f5c59','stroke-width':1.5});
          createEl(gg,'line',{x1:fmt(p.x+7),y1:fmt(p.y),x2:fmt(p.x+14),y2:fmt(p.y),stroke:'#0f5c59','stroke-width':1.5});
          createEl(gg,'line',{x1:fmt(p.x),y1:fmt(p.y-14),x2:fmt(p.x),y2:fmt(p.y-7),stroke:'#0f5c59','stroke-width':1.5});
          createEl(gg,'line',{x1:fmt(p.x),y1:fmt(p.y+7),x2:fmt(p.x),y2:fmt(p.y+14),stroke:'#0f5c59','stroke-width':1.5});
          hlLabels.push({
            id:'obs-'+entry.id,x:p.x,y:p.y-20,ax:p.x,ay:p.y,
            text:entry.label+' (observer)',fill:'#0e3d40',borderColor:'#9bc2bd',
            leaderColor:'#0f5c59',fontSize:11.5,priority:3,anchorInset:10
          });
        }else if(entry.id==='A'||entry.id==='B'){
          gg.setAttribute('data-hl-observer-ref',entry.id);
          createEl(gg,'circle',{cx:fmt(p.x),cy:fmt(p.y),r:8.2,fill:'rgba(255,255,255,0.55)',stroke:'#245b60','stroke-width':1.5,'stroke-dasharray':'3 2'});
          createEl(gg,'circle',{cx:fmt(p.x),cy:fmt(p.y),r:4.2,fill:'#245b60'});
          hlLabels.push({
            id:'ref-'+entry.id,x:p.x,y:p.y-16,ax:p.x,ay:p.y,
            text:entry.label,fill:'#245b60',borderColor:'#b8cdc9',
            leaderColor:'#245b60',fontSize:11,priority:2,anchorInset:8
          });
        }else{
          createEl(gg,'circle',{
            cx:fmt(p.x),cy:fmt(p.y),r:4.2,
            fill:'#3b6965','fill-opacity':depthShade.toFixed(2),
            stroke:'#eef5f4','stroke-width':0.9
          });
        }
      }
    });
  }

  /* 3. Separated Measurement Target (governed strictly by #d from Home Observer A;
        never moved or altered by Observer A/B frame switching) */
  const homePt=D.project(toWorld([0,0,0]),cam);
  const targetX=(d/300)*150;
  const targetPos=[targetX,0,0];
  const pTarget=D.project(toWorld(targetPos),cam);
  const targetTip=D.project(toWorld([targetX+v*VEL_SCALE,0,0]),cam);

  items.push({
    depth:(homePt.depth+pTarget.depth)/2-0.05,
    draw(g){
      const tg=createEl(g,'g',{
        'data-hl-target':'true',
        'data-hl-target-d':String(d),
        'data-hl-target-v':v.toFixed(3)
      });
      /* Dashed distance measurement rail from Home A to target */
      createEl(tg,'line',{
        x1:fmt(homePt.x),y1:fmt(homePt.y),x2:fmt(pTarget.x),y2:fmt(pTarget.y),
        stroke:'#7c4308','stroke-width':2,'stroke-dasharray':'5 3'
      });
      /* Target recession velocity vector along +x */
      drawArrow2D(tg,pTarget.x,pTarget.y,targetTip.x,targetTip.y,{
        color:'#b56b25',width:2.8,head:8.5,halo:true
      });
      /* Distinct amber ring + diamond marker */
      createEl(tg,'circle',{cx:fmt(pTarget.x),cy:fmt(pTarget.y),r:8.2,fill:'rgba(209,138,39,0.22)',stroke:'#9a5510','stroke-width':2});
      const tx=pTarget.x,ty=pTarget.y,dr=5;
      createEl(tg,'polygon',{
        points:`${fmt(tx)},${fmt(ty-dr)} ${fmt(tx+dr)},${fmt(ty)} ${fmt(tx)},${fmt(ty+dr)} ${fmt(tx-dr)},${fmt(ty)}`,
        fill:'#d18a27',stroke:'#6e3a07','stroke-width':1
      });
      hlLabels.push({
        id:'target',x:pTarget.x,y:pTarget.y+22,ax:pTarget.x,ay:pTarget.y,
        text:'Target: '+d+' Mpc',fill:'#7c3b09',borderColor:'#d8b38c',
        leaderColor:'#9a5510',fontSize:11.5,priority:3,anchorInset:9
      });
    }
  });

  /* Painter's algorithm depth sort (back-to-front) */
  items.sort((a,b)=>b.depth-a.depth);
  for(const it of items)it.draw(scene);

  /* Stage 14B collision-aware backed labels for observers & target around HUD boxes */
  if(hlLabels.length){
    const hlHardObs=[
      {id:'frame-hud',x:12,y:12,width:262,height:58},
      {id:'target-hud',x:448,y:12,width:260,height:58},
      {id:'legend-bar',x:12,y:344,width:696,height:42}
    ];
    const placedHl=D.resolveLabelCollisions(hlLabels,{
      bounds:{minX:14,maxX:706,minY:72,maxY:340},
      padding:6,
      hardObstacles:hlHardObs,
      fontSize:11.5
    });
    D.renderAnnotationLayer(scene,placedHl,{
      hardObstacles:hlHardObs,
      bounds:{minX:14,maxX:706,minY:72,maxY:340},
      leaderMode:'auto',
      layerAttr:'data-hl3d-annotations',
      backingFill:'rgba(255,255,255,0.94)',
      borderColor:'#b8cdc9'
    });
  }

  /* 4. Top-left Frame-Invariance HUD badge */
  const hud=createEl(root,'g',{'data-hl-frame-hud':'true'});
  createEl(hud,'rect',{x:14,y:14,width:258,height:54,rx:7,fill:'rgba(255,255,255,0.92)',stroke:'#b8cdc9','stroke-width':1.1});
  const frameTitle=frame.observerId==='A'?'Frame: Observer A (Home)':'Frame: Observer B (Shifted)';
  createEl(hud,'text',{x:24,y:34,'font-size':12,'font-weight':700,fill:'#173b40'},frameTitle);
  createEl(hud,'text',{x:24,y:53,'font-size':11,fill:'#245b60'},'Recovered Hubble slope: H₀ = '+fmtVal(frame.recoveredH)+' km/s/Mpc');

  /* Top-right Target readout card (matches #result single source of truth) */
  const tHud=createEl(root,'g',{'data-hl-target-hud':'true'});
  createEl(tHud,'rect',{x:450,y:14,width:256,height:54,rx:7,fill:'rgba(255,255,255,0.92)',stroke:'#b8cdc9','stroke-width':1.1});
  createEl(tHud,'text',{x:460,y:34,'font-size':11,'font-weight':700,fill:'#7c3b09'},'Target ('+d+' Mpc): '+fmtVal(v)+' km/s');
  createEl(tHud,'text',{x:460,y:53,'font-size':11,fill:'#173b40'},'z = '+fmtVal(z)+' · Hα = '+fmtVal(lambda)+' nm');

  /* 5. Bottom Legend Bar (non-color differentiation, spacious non-overlapping layout) */
  const legY=358;
  const leg=createEl(root,'g',{'data-hl-legend':'true'});
  createEl(leg,'rect',{x:14,y:346,width:692,height:38,rx:6,fill:'rgba(255,255,255,0.85)',stroke:'#c8dad7','stroke-width':1});
  /* Observer double-ring */
  createEl(leg,'circle',{cx:28,cy:legY+7,r:6,fill:'rgba(20,125,120,0.16)',stroke:'#0f5c59','stroke-width':1.8});
  createEl(leg,'circle',{cx:28,cy:legY+7,r:2.5,fill:'#0f5c59'});
  createEl(leg,'text',{x:40,y:legY+11,'font-size':10.5,'font-weight':600,fill:'#173b40'},'Active observer');
  /* Target diamond */
  createEl(leg,'circle',{cx:146,cy:legY+7,r:5.8,fill:'rgba(209,138,39,0.22)',stroke:'#9a5510','stroke-width':1.6});
  createEl(leg,'polygon',{points:`146,${legY+3} 150,${legY+7} 146,${legY+11} 142,${legY+7}`,fill:'#d18a27'});
  createEl(leg,'text',{x:158,y:legY+11,'font-size':10.5,'font-weight':600,fill:'#7c3b09'},'Measurement target');
  /* Velocity arrow key */
  drawArrow2D(leg,286,legY+7,312,legY+7,{color:'#147d78',width:2,head:6});
  createEl(leg,'text',{x:318,y:legY+11,'font-size':10.5,'font-weight':600,fill:'#173b40'},'v = H₀·Δr (redshift)');
  /* Frame invariance note */
  createEl(leg,'text',{x:696,y:legY+11,'text-anchor':'end','font-size':10.5,fill:'#456269'},'Fixed 3D galaxies · same H₀ from A or B');

  /* 6. Optional H-alpha spectrum shift strip (ONLY rendered here in 3D mode to avoid DOM duplication) */
  if(hasCue){
    const sx=24,sy=406,sw=672,sh=24,lMin=640,lMax=740;
    const xLam=lam=>sx+sw*(lam-lMin)/(lMax-lMin);
    createEl(root,'rect',{x:sx,y:sy,width:sw,height:sh,rx:4,fill:'#1c2b30',stroke:'#245b60','stroke-width':1.2});
    const xRest=xLam(HA_REST_NM),xObs=xLam(Math.min(lMax,Math.max(lMin,lambda)));
    createEl(root,'line',{x1:xRest,y1:sy+2,x2:xRest,y2:sy+sh-2,stroke:'#8fd3ce','stroke-width':2,'stroke-dasharray':'3 2','data-ha-rest':xRest.toFixed(3)});
    createEl(root,'line',{x1:xObs,y1:sy+2,x2:xObs,y2:sy+sh-2,stroke:'#f08242','stroke-width':3,'data-ha-obs':xObs.toFixed(3),'data-ha-nm':lambda.toFixed(4)});
    createEl(root,'text',{x:sx,y:sy-5,'font-size':11,'font-weight':600,fill:'#173b40'},'Hα shift (640 to 740 nm): 656.5 nm (dashed) -> '+fmtVal(lambda)+' nm');
  }
}

window.OSCHubble3D=Object.freeze({PRESETS,GALAXIES,observerFrame,render});
})();
