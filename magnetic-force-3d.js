/* 3D SVG motor-effect apparatus renderer for Magnetic Force on a Current-Carrying Wire.
   Uses window.OSC3D for right-handed geometry/projection and consumes values from
   window.OSCModels.magneticValues() as the single source of truth. */
(()=>{
const NS='http://www.w3.org/2000/svg';

const PRESETS=Object.freeze({
  iso:{yaw:-0.52,pitch:0.34},
  front:{yaw:0.0,pitch:0.08},
  top:{yaw:0.0,pitch:1.22}
});

function createEl(parent,tag,attrs,text){
  const e=document.createElementNS(NS,tag);
  for(const k in attrs)e.setAttribute(k,attrs[k]);
  if(text!==undefined)e.textContent=text;
  parent.append(e);
  return e;
}

function fmt(n){return Number.isFinite(n)?n.toFixed(1):'0'}
function fmtVal(x){return Number(x.toPrecision(4)).toString()}

function polyPoints(pts){
  return pts.map(p=>fmt(p.x)+','+fmt(p.y)).join(' ');
}

function drawArrow2D(parent,x1,y1,x2,y2,opts){
  const c=opts.color||'#173b40';
  const w=opts.width||2.5;
  const head=opts.head||10;
  const attrs={x1:fmt(x1),y1:fmt(y1),x2:fmt(x2),y2:fmt(y2),stroke:c,'stroke-width':w,'stroke-linecap':'round'};
  if(opts.dash)attrs['stroke-dasharray']=opts.dash;
  if(opts.opacity!==undefined)attrs['stroke-opacity']=opts.opacity;
  createEl(parent,'line',attrs);
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(len<4)return;
  const ang=Math.atan2(dy,dx);
  const a1=ang-0.44,a2=ang+0.44;
  const p1x=x2-head*Math.cos(a1),p1y=y2-head*Math.sin(a1);
  const p2x=x2-head*Math.cos(a2),p2y=y2-head*Math.sin(a2);
  if(opts.openHead){
    createEl(parent,'polyline',{
      points:`${fmt(p1x)},${fmt(p1y)} ${fmt(x2)},${fmt(y2)} ${fmt(p2x)},${fmt(p2y)}`,
      fill:'none',stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'
    });
  }else{
    createEl(parent,'polygon',{
      points:`${fmt(x2)},${fmt(y2)} ${fmt(p1x)},${fmt(p1y)} ${fmt(p2x)},${fmt(p2y)}`,
      fill:c
    });
  }
}

function addBox(items,cam,x0,x1,y0,y1,z0,z1,faces,extra={}){
  const D=window.OSC3D;
  const verts=[
    [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
    [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]
  ];
  const defs=[
    {idx:[4,5,6,7],fill:faces.front||'#245b60'},
    {idx:[1,0,3,2],fill:faces.back||'#1c474b'},
    {idx:[5,1,2,6],fill:faces.right||'#2c6b70'},
    {idx:[0,4,7,3],fill:faces.left||'#1c474b'},
    {idx:[3,7,6,2],fill:faces.top||'#357b81'},
    {idx:[0,1,5,4],fill:faces.bottom||'#16393d'}
  ];
  for(const d of defs){
    const proj=d.idx.map(i=>D.project(verts[i],cam));
    const depth=proj.reduce((s,p)=>s+p.depth,0)/4+(extra.depthBias||0);
    items.push({
      depth,
      draw(g){
        const attrs={
          points:polyPoints(proj),
          fill:d.fill,
          stroke:faces.stroke||'#173b40',
          'stroke-width':1.1,
          'stroke-linejoin':'round'
        };
        if(extra.attr)Object.assign(attrs,extra.attr);
        createEl(g,'polygon',attrs);
      }
    });
  }
}

function drawLabels(parent,labels,hardObstacles,softObstacles){
  const D=window.OSC3D;
  const placed=D.resolveLabelCollisions(labels,{
    bounds:{minX:12,maxX:888,minY:14,maxY:358},
    padding:6,
    hardObstacles:hardObstacles||[],
    softObstacles:softObstacles||[],
    softPenalty:55,
    fontSize:12.5
  });
  return D.renderAnnotationLayer(parent,placed,{
    className:'mf3d-label',
    hardObstacles:hardObstacles||[],
    softObstacles:softObstacles||[],
    bounds:{minX:12,maxX:888,minY:14,maxY:358},
    leaderMode:'auto',
    layerAttr:'data-mf3d-annotations',
    leadersAttr:'data-mf3d-leaders',
    badgesAttr:'data-mf3d-badges',
    backingFill:'rgba(255,255,255,0.94)',
    borderColor:'#b8cdc9'
  });
}

function zeroForceReason(B,I,a){
  const reasons=[];
  if(B===0)reasons.push('zero magnetic field (B = 0 T)');
  if(I===0)reasons.push('zero current (I = 0 A)');
  if(a===0)reasons.push('wire parallel to B (θ = 0°)');
  else if(a===180)reasons.push('wire antiparallel to B (θ = 180°)');
  if(!reasons.length)return 'F = 0 N';
  return 'F = 0 N · '+reasons.join(' & ');
}

/* Camera-responsive actual-angle Right-Hand-Rule orientation indicator.
   Shows B along +x (when B > 0), conventional current I along sgn(I)*lHat
   (when I !== 0), the actual angle arc between B and I (sweeping from B to I),
   and F strictly normal to the xz-plane (+y or -y, omitted when F === 0).
   Zero vectors (B === 0 or I === 0) suppress their arrow and angle arc and
   display an explicit zero-magnitude label. */
function drawRhrIndicator(root,cam,B,I,a,F){
  const D=window.OSC3D;
  const cx=106,cy=78,r=36;
  const hasB=B>0;
  const hasI=I!==0;
  const effAngle=(hasB&&hasI)?(I<0?180-a:a):null;
  const ind=createEl(root,'g',{
    'data-mf-rhr-indicator':'true',
    'data-mf-rhr-angle':effAngle===null?'none':String(effAngle),
    'data-mf-rhr-wire-angle':String(a)
  });
  createEl(ind,'rect',{
    x:14,y:14,width:184,height:126,rx:8,
    fill:'rgba(255,255,255,0.9)',stroke:'#b8cdc9','stroke-width':1.2
  });

  let headerText;
  if(!hasB&&!hasI)headerText='Vector orientation (B = 0, I = 0)';
  else if(!hasB)headerText='Vector orientation (B = 0 T)';
  else if(!hasI)headerText='Vector orientation (I = 0 A)';
  else headerText='Vector orientation (∠I,B = '+effAngle+'°)';

  createEl(ind,'text',{
    x:106,y:30,'text-anchor':'middle','font-size':10.5,'font-weight':700,fill:'#173b40'
  },headerText);

  const projVec=v=>{
    const xc=D.dot(v,cam.right),yc=D.dot(v,cam.up);
    return {x:cx+xc*r,y:cy-yc*r};
  };

  const q=a*D.DEG;
  const ux=Math.cos(q),uz=Math.sin(q);

  /* Angle arc in xz-plane strictly between B (+x) and conventional current I */
  if(hasB&&hasI&&effAngle>0&&effAngle<180){
    const tEnd=I<0?(q-Math.PI):q;
    const arcPts=[];
    for(let k=0;k<=18;k++){
      const t=tEnd*k/18;
      const p=projVec([0.52*Math.cos(t),0,0.52*Math.sin(t)]);
      arcPts.push(`${fmt(p.x)},${fmt(p.y)}`);
    }
    createEl(ind,'polyline',{
      points:arcPts.join(' '),fill:'none',stroke:'#9a4d10','stroke-width':1.5,
      'data-mf-rhr-arc':'true'
    });
  }

  /* B vector (+x) - omitted when B === 0 (zero vector has no direction) */
  if(hasB){
    const bTip=projVec([1,0,0]);
    const bg=createEl(ind,'g',{'data-mf-rhr-vec':'B'});
    drawArrow2D(bg,cx,cy,bTip.x,bTip.y,{color:'#3b6965',width:2.2,head:7});
    createEl(bg,'text',{
      x:fmt(bTip.x+(bTip.x>=cx?8:-8)),y:fmt(bTip.y+4),
      'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#173b40'
    },'B');
  }

  /* Conventional current I vector - omitted when I === 0 (zero vector has no direction) */
  if(hasI){
    const iSign=I<0?-1:1;
    const iTip=projVec([iSign*ux,0,iSign*uz]);
    const ig=createEl(ind,'g',{'data-mf-rhr-vec':'I'});
    drawArrow2D(ig,cx,cy,iTip.x,iTip.y,{color:'#9a5510',width:2.4,head:7});
    createEl(ig,'text',{
      x:fmt(iTip.x+(iTip.x>=cx?9:-9)),y:fmt(iTip.y+(iTip.y>=cy?11:-6)),
      'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#7c4308'
    },'I');
  }

  /* F vector strictly normal to xz-plane - omitted when F === 0 */
  if(F!==0){
    const fSign=Math.sign(F);
    const fTip=projVec([0,fSign,0]);
    const fg=createEl(ind,'g',{'data-mf-rhr-vec':'F'});
    drawArrow2D(fg,cx,cy,fTip.x,fTip.y,{color:'#0f6d69',width:2.8,head:8});
    createEl(fg,'text',{
      x:fmt(fTip.x+10),y:fmt(fTip.y+(fSign>0?-4:12)),
      'text-anchor':'middle','font-size':11,'font-weight':700,fill:'#0f6d69'
    },'F');
  }

  createEl(ind,'circle',{cx,cy,r:2.4,fill:'#173b40','data-mf-rhr-origin':'true'});

  let footerText;
  const footerAttr={x:106,y:132,'text-anchor':'middle','font-size':10,fill:'#456269'};
  if(!hasB&&!hasI){
    footerText='B = 0 T, I = 0 A (no vectors)';
    footerAttr['data-mf-rhr-zero-label']='B,I';
  }else if(!hasB){
    footerText='B = 0 T (no field vector, F = 0)';
    footerAttr['data-mf-rhr-zero-label']='B';
  }else if(!hasI){
    footerText='I = 0 A (no current vector, F = 0)';
    footerAttr['data-mf-rhr-zero-label']='I';
  }else if(F===0){
    footerText='F = 0 (I and B collinear)';
  }else{
    footerText='F ⊥ plane of I and B';
  }
  createEl(ind,'text',footerAttr,footerText);
}

function render(svg,state){
  const D=window.OSC3D;
  const {B,I,L,a,F,mass,zero,showElectrons,yaw,pitch}=state;
  const cam=D.createCamera({
    yaw,
    pitch,
    distance:12.0,
    focal:860,
    cx:472,
    cy:204,
    target:[0,-0.42,0]
  });

  svg.replaceChildren();
  createEl(svg,'rect',{x:5,y:5,width:890,height:420,rx:6,fill:'#e8f2ee'});

  const defs=createEl(svg,'defs',{});
  const cp=createEl(defs,'clipPath',{id:'mf3dClip'});
  createEl(cp,'rect',{x:5,y:5,width:890,height:362,rx:6});

  const root=createEl(svg,'g',{
    'data-mf-mode':'3d',
    'data-cam-yaw':cam.yaw.toFixed(4),
    'data-cam-pitch':cam.pitch.toFixed(4),
    'data-mf-angle':String(a),
    'data-mf-force-value':F.toFixed(6),
    'data-mf-electrons':String(Boolean(showElectrons))
  });
  const scene=createEl(root,'g',{'clip-path':'url(#mf3dClip)'});

  const items=[];
  const labels=[];

  /* 1. Bench reference plane and digital balance (sitting beneath magnet assembly) */
  addBox(items,cam,-3.25,3.25,-2.48,-1.72,-1.35,1.35,{
    front:'#b5c6c5',back:'#99aeac',right:'#a4b7b6',left:'#9fb3b2',top:'#cfdcdc',bottom:'#839896',stroke:'#456269'
  },{attr:{'data-mf-balance':'body'}});
  /* Balance pan */
  addBox(items,cam,-3.05,3.05,-1.72,-1.56,-1.18,1.18,{
    front:'#456269',back:'#364e54',right:'#3d585e',left:'#3d585e',top:'#5c7a81',bottom:'#2e4348',stroke:'#173b40'
  },{attr:{'data-mf-balance':'pan'}});

  /* Digital balance readout screen on front face of balance */
  const dispPts=[
    [-1.25,-2.34,1.36],[1.25,-2.34,1.36],[1.25,-1.84,1.36],[-1.25,-1.84,1.36]
  ].map(p=>D.project(p,cam));
  const dispCenter=D.project([0,-2.06,1.37],cam);
  const dispDepth=dispPts.reduce((s,p)=>s+p.depth,0)/4-0.02;
  const dispXs=dispPts.map(p=>p.x),dispYs=dispPts.map(p=>p.y);
  const dispBox={
    x:Math.min(...dispXs)-4,
    y:Math.min(Math.min(...dispYs),dispCenter.y-9)-4,
    width:Math.max(...dispXs)-Math.min(...dispXs)+8,
    height:Math.max(Math.max(...dispYs),dispCenter.y+8)-Math.min(Math.min(...dispYs),dispCenter.y-9)+8
  };
  items.push({
    depth:dispDepth,
    draw(g){
      const dg=createEl(g,'g',{'data-mf-balance-display':'true'});
      createEl(dg,'polygon',{points:polyPoints(dispPts),fill:'#173b40',stroke:'#0e2529','stroke-width':1.1});
      createEl(dg,'text',{
        x:fmt(dispCenter.x),y:fmt(dispCenter.y+5),
        'text-anchor':'middle','font-size':14,'font-weight':700,fill:'#ffffff',
        'data-mf-balance-readout':fmtVal(mass-zero)+' g'
      },fmtVal(mass-zero)+' g');
    }
  });

  /* 2. Magnet assembly (yoke + N pole on left, S pole on right) resting directly on the balance pan */
  /* Lower steel yoke on balance pan */
  addBox(items,cam,-2.72,2.72,-1.56,-1.20,-0.88,0.88,{
    front:'#546b70',back:'#415458',right:'#4a6065',left:'#4a6065',top:'#688187',bottom:'#344548',stroke:'#173b40'
  },{attr:{'data-mf-magnets':'on-balance'}});
  /* N pole (left, x in [-2.72, -1.72]) */
  addBox(items,cam,-2.72,-1.72,-1.20,0.88,-0.88,0.88,{
    front:'#b56b25',back:'#8c5019',right:'#c7792f',left:'#99591c',top:'#cf853e',bottom:'#7d4615',stroke:'#5c330d'
  },{attr:{'data-mf-magnets':'on-balance','data-mf-pole':'N'}});
  /* S pole (right, x in [+1.72, +2.72]) */
  addBox(items,cam,1.72,2.72,-1.20,0.88,-0.88,0.88,{
    front:'#147d78',back:'#0e5c58',right:'#106964',left:'#1b918b',top:'#229e98',bottom:'#0a4a47',stroke:'#0b4240'
  },{attr:{'data-mf-magnets':'on-balance','data-mf-pole':'S'}});

  const nFace=D.project([-2.22,0.22,0.90],cam);
  const sFace=D.project([2.22,0.22,0.90],cam);
  items.push({
    depth:nFace.depth-0.02,
    draw(g){createEl(g,'text',{x:fmt(nFace.x),y:fmt(nFace.y+6),'text-anchor':'middle','font-size':18,'font-weight':700,fill:'#ffffff'},'N')}
  });
  items.push({
    depth:sFace.depth-0.02,
    draw(g){createEl(g,'text',{x:fmt(sFace.x),y:fmt(sFace.y+6),'text-anchor':'middle','font-size':18,'font-weight':700,fill:'#ffffff'},'S')}
  });

  /* 3. Subtle horizontal xz reference plane inside the pole gap (y = 0) */
  const planeVerts=[[-1.68,0,-0.82],[1.68,0,-0.82],[1.68,0,0.82],[-1.68,0,0.82]].map(p=>D.project(p,cam));
  const planeDepth=planeVerts.reduce((s,p)=>s+p.depth,0)/4+0.05;
  items.push({
    depth:planeDepth,
    draw(g){
      createEl(g,'polygon',{
        points:polyPoints(planeVerts),
        fill:'rgba(177,214,208,0.22)',
        stroke:'#89aba6',
        'stroke-width':1,
        'stroke-dasharray':'3 3'
      });
    }
  });

  /* 4. Uniform magnetic field lines strictly parallel to +x (N -> S) */
  if(B>0){
    const offsets=[[0,-0.55],[0,0],[0,0.55],[0.45,0],[-0.45,0]];
    const strokeW=1.2+1.6*B;
    for(const [fy,fz] of offsets){
      const pA=D.project([-1.66,fy,fz],cam);
      const pB=D.project([1.66,fy,fz],cam);
      const midDepth=(pA.depth+pB.depth)/2;
      items.push({
        depth:midDepth,
        draw(g){
          const fg=createEl(g,'g',{'data-mf-field-line':'true','data-mf-dir':'1,0,0'});
          drawArrow2D(fg,pA.x,pA.y,pB.x,pB.y,{color:'#4f7a76',width:strokeW,head:8,opacity:0.78});
        }
      });
    }
  }

  /* 5. Independently supported current-carrying wire in the horizontal xz-plane (y = 0) */
  const q=a*D.DEG;
  const ux=Math.cos(q),uz=Math.sin(q);
  const halfLen=0.58+0.96*(L/0.2);
  const wA=[-ux*halfLen,0,-uz*halfLen];
  const wB=[ux*halfLen,0,uz*halfLen];
  /* External insulating support stand anchored to bench at rear (z = -2.08), completely separate from the balance */
  const standBaseA=[-3.68,-2.48,-1.85],standTopA=[-3.68,0,-1.85];
  const standBaseB=[3.68,-2.48,-1.85],standTopB=[3.68,0,-1.85];
  const pStandBaseA=D.project(standBaseA,cam),pStandTopA=D.project(standTopA,cam);
  const pStandBaseB=D.project(standBaseB,cam),pStandTopB=D.project(standTopB,cam);
  const pWA=D.project(wA,cam),pWB=D.project(wB,cam),pOrigin=D.project([0,0,0],cam);

  /* Support posts and insulated lead arms */
  items.push({
    depth:pStandBaseA.depth+0.05,
    draw(g){
      const sg=createEl(g,'g',{'data-mf-support':'independent'});
      createEl(sg,'line',{x1:fmt(pStandBaseA.x),y1:fmt(pStandBaseA.y),x2:fmt(pStandTopA.x),y2:fmt(pStandTopA.y),stroke:'#5c6c70','stroke-width':4,'stroke-linecap':'round'});
      createEl(sg,'line',{x1:fmt(pStandTopA.x),y1:fmt(pStandTopA.y),x2:fmt(pWA.x),y2:fmt(pWA.y),stroke:'#7b8b8f','stroke-width':2,'stroke-dasharray':'4 3'});
    }
  });
  items.push({
    depth:pStandBaseB.depth+0.05,
    draw(g){
      const sg=createEl(g,'g',{'data-mf-support':'independent'});
      createEl(sg,'line',{x1:fmt(pStandBaseB.x),y1:fmt(pStandBaseB.y),x2:fmt(pStandTopB.x),y2:fmt(pStandTopB.y),stroke:'#5c6c70','stroke-width':4,'stroke-linecap':'round'});
      createEl(sg,'line',{x1:fmt(pStandTopB.x),y1:fmt(pStandTopB.y),x2:fmt(pWB.x),y2:fmt(pWB.y),stroke:'#7b8b8f','stroke-width':2,'stroke-dasharray':'4 3'});
    }
  });

  /* Angle arc in horizontal xz-plane between +x (B) and wire axis */
  if(a>0&&a<180){
    const arcPts=[];
    for(let k=0;k<=18;k++){
      const t=q*k/18;
      arcPts.push(D.project([0.78*Math.cos(t),0,0.78*Math.sin(t)],cam));
    }
    const arcMid=D.project([1.05*Math.cos(q/2),0,1.05*Math.sin(q/2)],cam);
    items.push({
      depth:arcMid.depth-0.01,
      draw(g){
        createEl(g,'polyline',{points:polyPoints(arcPts),fill:'none',stroke:'#9a4d10','stroke-width':2});
      }
    });
    labels.push({
      id:'theta',x:arcMid.x,y:arcMid.y+12,ax:arcMid.x,ay:arcMid.y,
      text:'θ = '+a+'°',fill:'#7c3b09',borderColor:'#d8b38c',fontSize:12,priority:1
    });
  }

  /* Active wire segment, conventional current arrow, and optional electron-drift arrows */
  items.push({
    depth:pOrigin.depth-0.02,
    draw(g){
      const wg=createEl(g,'g',{'data-mf-wire':'active'});
      createEl(wg,'line',{
        x1:fmt(pWA.x),y1:fmt(pWA.y),x2:fmt(pWB.x),y2:fmt(pWB.y),
        stroke:'#303a40','stroke-width':8,'stroke-linecap':'round'
      });
      if(I!==0){
        const sg=Math.sign(I);
        const cA=D.project([-ux*halfLen*0.72*sg,0,-uz*halfLen*0.72*sg],cam);
        const cB=D.project([ux*halfLen*0.72*sg,0,uz*halfLen*0.72*sg],cam);
        const cg=createEl(wg,'g',{
          'data-mf-current':'conventional',
          'data-mf-current-dir':`${(sg*ux).toFixed(4)},0,${(sg*uz).toFixed(4)}`
        });
        drawArrow2D(cg,cA.x,cA.y,cB.x,cB.y,{color:'#f2bd65',width:3.2,head:10});
        const lblPt=D.project([ux*halfLen*0.86*sg,0.22,uz*halfLen*0.86*sg],cam);
        labels.push({id:'current',x:lblPt.x,y:lblPt.y,ax:cB.x,ay:cB.y,text:'I ('+fmtVal(I)+' A)',fill:'#7c4308',borderColor:'#d9b282',priority:3});

        if(showElectrons){
          /* Electron drift velocity strictly opposite to conventional current: -sgn(I) * lHat */
          const offX=-uz*0.24,offZ=ux*0.24;
          const eStart=D.project([ux*halfLen*0.66*sg+offX,0.06,uz*halfLen*0.66*sg+offZ],cam);
          const eEnd=D.project([-ux*halfLen*0.66*sg+offX,0.06,-uz*halfLen*0.66*sg+offZ],cam);
          const eg=createEl(wg,'g',{
            'data-mf-electrons-arrow':'true',
            'data-mf-electron-dir':`${(-sg*ux).toFixed(4)},0,${(-sg*uz).toFixed(4)}`
          });
          drawArrow2D(eg,eStart.x,eStart.y,eEnd.x,eEnd.y,{
            color:'#1f5f8b',width:2.6,head:10,dash:'6 4',openHead:true
          });
          const eLbl=D.project([-ux*halfLen*0.78*sg+offX,0.34,-uz*halfLen*0.78*sg+offZ],cam);
          labels.push({id:'electrons',x:eLbl.x,y:eLbl.y,ax:eEnd.x,ay:eEnd.y,text:'e- drift (v_e)',fill:'#1f5f8b',borderColor:'#9bc2d9',priority:2});
        }
      }
    }
  });

  /* 6. Wire force & Reaction force vectors (STRICTLY OMITTED when F === 0) */
  if(F!==0){
    const sg=Math.sign(F);
    const fLen=0.72+1.05*Math.min(1,Math.abs(F));
    const fTip=D.project([0,sg*fLen,0],cam);
    /* Right-angle square marker between F_wire (y-axis) and horizontal xz-plane (+x) */
    const sq1=D.project([0.24,0,0],cam);
    const sq2=D.project([0.24,sg*0.24,0],cam);
    const sq3=D.project([0,sg*0.24,0],cam);
    items.push({
      depth:pOrigin.depth-0.06,
      draw(g){
        const fg=createEl(g,'g',{
          'data-mf-force':'wire',
          'data-mf-force-sign':String(sg),
          'data-mf-force-dir':`0,${sg},0`
        });
        createEl(fg,'polyline',{
          points:`${fmt(sq1.x)},${fmt(sq1.y)} ${fmt(sq2.x)},${fmt(sq2.y)} ${fmt(sq3.x)},${fmt(sq3.y)}`,
          fill:'none',stroke:'#0f6d69','stroke-width':1.5
        });
        drawArrow2D(fg,pOrigin.x,pOrigin.y,fTip.x,fTip.y,{color:'#0f6d69',width:4.2,head:12});
      }
    });
    labels.push({
      id:'f-wire',x:fTip.x+16,y:fTip.y+(sg>0?-18:22),ax:fTip.x,ay:fTip.y,
      text:'F_wire ('+fmtVal(F)+' N)',fill:'#0f6d69',borderColor:'#88c4be',priority:4
    });

    /* Equal and opposite reaction force on the magnet assembly */
    const rOrig=D.project([2.96,-0.25,0.45],cam);
    const rTip=D.project([2.96,-0.25-sg*fLen,0.45],cam);
    items.push({
      depth:rOrig.depth-0.06,
      draw(g){
        const rg=createEl(g,'g',{
          'data-mf-force':'reaction',
          'data-mf-force-sign':String(-sg),
          'data-mf-force-dir':`0,${-sg},0`
        });
        drawArrow2D(rg,rOrig.x,rOrig.y,rTip.x,rTip.y,{color:'#9a4d10',width:4.0,head:12,dash:'10 3'});
      }
    });
    labels.push({
      id:'reaction',x:rTip.x+48,y:rTip.y+(-sg>0?-18:22),ax:rTip.x,ay:rTip.y,
      text:'Reaction ('+fmtVal(-F)+' N)',fill:'#7c3b09',borderColor:'#d8b38c',priority:3
    });
  }

  /* Depth-sort and draw 3D scene */
  const sorted=D.sortPainter(items);
  for(const item of sorted)item.draw(scene);

  /* Collision-aware backed labels with hard HUD/inset obstacles and soft wire obstacle */
  const hardObstacles=[{id:'rhr-inset',x:14,y:10,width:186,height:136},{id:'balance-display',x:dispBox.x,y:dispBox.y,width:dispBox.width,height:dispBox.height}];
  if(F===0)hardObstacles.push({id:'zero-force-banner',x:236,y:14,width:438,height:34});
  const wireMinX=Math.min(pWA.x,pWB.x)-10,wireMaxX=Math.max(pWA.x,pWB.x)+10;
  const wireMinY=Math.min(pWA.y,pWB.y)-12,wireMaxY=Math.max(pWA.y,pWB.y)+12;
  const softObstacles=[{id:'active-wire',x:wireMinX,y:wireMinY,width:wireMaxX-wireMinX,height:wireMaxY-wireMinY,weight:1.6}];
  drawLabels(scene,labels,hardObstacles,softObstacles);

  /* Explicit zero-force callout when F === 0 */
  if(F===0){
    const reason=zeroForceReason(B,I,a);
    const zg=createEl(root,'g',{'data-mf-zero-status':reason});
    createEl(zg,'rect',{
      x:240,y:16,width:430,height:30,rx:8,
      fill:'#ffffff',stroke:'#9a4d10','stroke-width':1.5
    });
    createEl(zg,'text',{
      x:455,y:36,'text-anchor':'middle','font-size':13,'font-weight':700,fill:'#7c3b09'
    },reason);
  }

  /* Camera-responsive actual-angle RHR orientation indicator */
  drawRhrIndicator(root,cam,B,I,a,F);

  /* Bottom HUD legend (non-color-only encoding: line style + arrow + label) */
  const hud=createEl(root,'g',{class:'mf3d-hud'});
  drawArrow2D(hud,32,388,62,388,{color:'#4f7a76',width:2.4,head:7});
  createEl(hud,'text',{x:70,y:392,'font-size':12,fill:'#173b40',class:'mf3d-legend'},'B field (N → S)');

  drawArrow2D(hud,202,388,232,388,{color:'#b56b25',width:3.0,head:8});
  createEl(hud,'text',{x:240,y:392,'font-size':12,fill:'#173b40',class:'mf3d-legend'},'Current I');

  drawArrow2D(hud,336,388,366,388,{color:'#0f6d69',width:3.6,head:8});
  createEl(hud,'text',{x:374,y:392,'font-size':12,fill:'#173b40',class:'mf3d-legend'},'F_wire (I·L × B)');

  drawArrow2D(hud,514,388,544,388,{color:'#9a4d10',width:3.4,head:8,dash:'8 3'});
  createEl(hud,'text',{x:552,y:392,'font-size':12,fill:'#173b40',class:'mf3d-legend'},'Reaction (-F)');

  drawArrow2D(hud,674,388,704,388,{color:'#1f5f8b',width:2.4,head:8,dash:'5 3',openHead:true});
  createEl(hud,'text',{x:712,y:392,'font-size':12,fill:'#173b40',class:'mf3d-legend'},'e- drift (optional)');

  createEl(hud,'text',{
    x:450,y:416,'text-anchor':'middle','font-size':12,fill:'#173b40',class:'mf3d-legend'
  },showElectrons
    ?'Wire supported independently of balance · e- drift opposite to I, negative charge gives same F'
    :'Wire supported independently of balance · Balance measures equal and opposite reaction on magnets');
}

window.OSCMagneticForce3D=Object.freeze({PRESETS,render,zeroForceReason});
})();
