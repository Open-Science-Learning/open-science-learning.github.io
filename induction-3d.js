/* Event-driven, zero-WebGL 3D SVG renderer for Electromagnetic Induction (Stage 11.4).
   Coordinate system (right-handed, shared with lab-3d.js):
   - +x: right along coil axis; +y: up; +z: out of screen toward viewer.
   - Bar magnet polarity matches induction.html: N on left (-x), S on right (+x).
   - Axial B_ext through the coil points along -x; coil positive normal nHat = -x.
   - Coil turn in yz-plane: r(phi) = (x, R*cos(phi), R*sin(phi)), tangent tHat(phi) = (0, -sin(phi), cos(phi))
     so r x tHat = +R * xHat.
   - Therefore:
       lenzDir = +1 (B_ind along +x, emf < 0) => conventional current along +tHat(phi)
       lenzDir = -1 (B_ind along -x, emf > 0) => conventional current along -tHat(phi)
       lenzDir =  0 (v === 0 or x === 0)      => zero current and zero B_ind (omitted from DOM).
   - End-on preset views from +x looking toward -x (yaw = pi/2 - 0.15):
       B_ind toward viewer (+x, lenzDir = +1) => counterclockwise (CCW) on screen;
       B_ind away from viewer (-x, lenzDir = -1) => clockwise (CW) on screen. */
(()=>{
const NS='http://www.w3.org/2000/svg';

const COIL_GEOMETRY=Object.freeze({
  halfLen:0.42,
  radius:0.72
});

const MAGNET_GEOMETRY=Object.freeze({
  halfLen:0.52,
  halfW:0.23,
  halfH:0.23,
  axisScale:1.15
});

const PRESETS=Object.freeze({
  iso:Object.freeze({yaw:-0.44,pitch:0.26,distance:9.1,focal:740,label:'3/4 view'}),
  side:Object.freeze({yaw:0,pitch:0.06,distance:9.1,focal:740,label:'Side view (+z to -z)'}),
  end:Object.freeze({yaw:Math.PI/2-0.15,pitch:0.07,distance:8.9,focal:740,label:'End-on (+x to -x)'})
});

function el(parent,tag,attrs,text){
  const node=document.createElementNS(NS,tag);
  for(const k in attrs)node.setAttribute(k,String(attrs[k]));
  if(text!==undefined)node.textContent=text;
  parent.appendChild(node);
  return node;
}

/* Visual-only winding count inside the fixed COIL_GEOMETRY envelope. */
function visibleTurnCount(turns){
  const clamped=Math.max(50,Math.min(500,Number(turns)||200));
  return Math.round(5+((clamped-50)/450)*9);
}

/* Visual-only field-line shell count responding to magnet strength. */
function fieldShellCount(strength){
  const s=Number(strength)||1;
  return s<0.7?1:s<1.4?2:3;
}

/* Unit tangent vector along a coil turn at angle phi (r x tHat = +R*xHat). */
function coilTangent(phi){
  return [0,-Math.sin(phi),Math.cos(phi)];
}

function drawArrow2D(parent,x1,y1,x2,y2,color,width,dash,headLen,attrs={}){
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);
  if(L<2)return null;
  const ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
  const hl=Math.min(headLen||9,L*0.55),hw=hl*0.52;
  const g=el(parent,'g',Object.assign({
    'data-x1':x1.toFixed(2),
    'data-y1':y1.toFixed(2),
    'data-x2':x2.toFixed(2),
    'data-y2':y2.toFixed(2)
  },attrs));
  el(g,'line',{
    x1:x1.toFixed(2),y1:y1.toFixed(2),
    x2:(x2-ux*hl*0.65).toFixed(2),y2:(y2-uy*hl*0.65).toFixed(2),
    stroke:'#eef5f4','stroke-width':width+2.4,'stroke-linecap':'round',
    'stroke-dasharray':dash||''
  });
  el(g,'line',{
    x1:x1.toFixed(2),y1:y1.toFixed(2),
    x2:(x2-ux*hl*0.65).toFixed(2),y2:(y2-uy*hl*0.65).toFixed(2),
    stroke:color,'stroke-width':width,'stroke-linecap':'round',
    'stroke-dasharray':dash||''
  });
  const bx=x2-ux*hl,by=y2-uy*hl;
  const pts=`${x2.toFixed(2)},${y2.toFixed(2)} ${(bx+nx*hw).toFixed(2)},${(by+ny*hw).toFixed(2)} ${(bx-nx*hw).toFixed(2)},${(by-ny*hw).toFixed(2)}`;
  el(g,'polygon',{points:pts,fill:color,stroke:'#eef5f4','stroke-width':0.9,'stroke-linejoin':'round'});
  return g;
}

function makeBoxFaces(x0,x1,y0,y1,z0,z1,fills){
  const v=[
    [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
    [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]
  ];
  return [
    {pts:[v[4],v[5],v[6],v[7]],normal:[0,0,1],fill:fills.front},
    {pts:[v[1],v[0],v[3],v[2]],normal:[0,0,-1],fill:fills.back},
    {pts:[v[3],v[2],v[6],v[7]],normal:[0,1,0],fill:fills.top},
    {pts:[v[0],v[1],v[5],v[4]],normal:[0,-1,0],fill:fills.bottom},
    {pts:[v[1],v[5],v[6],v[2]],normal:[1,0,0],fill:fills.right},
    {pts:[v[4],v[0],v[3],v[7]],normal:[-1,0,0],fill:fills.left}
  ];
}

function buildStatus(val,viewKey){
  if(val.zeroCause==='stationary'){
    return 'Stationary magnet (v = 0 m/s): flux constant, induced EMF = 0 V';
  }
  if(val.zeroCause==='flux-peak'){
    return 'At flux peak (x = 0 m): d\u03a6/dt = 0, induced EMF = 0 V';
  }
  const trend=val.dFluxDt>0?'Flux increasing':'Flux decreasing';
  const fieldDir=val.lenzDir>0?'B_ind along +x (opposes increasing -x flux)':'B_ind along -x (supports weakening -x flux)';
  if(viewKey==='end'){
    const circ=val.lenzDir>0?'CCW (toward viewer)':'CW (away from viewer)';
    return `${trend} | ${fieldDir} | End-on: ${circ}`;
  }
  return `${trend} | ${fieldDir}`;
}

function render(svg,state){
  const D3=window.OSC3D;
  const M=window.OSCModels;
  if(!svg||!D3||!M||typeof M.inductionValues!=='function')return null;

  const val=M.inductionValues(state.turns,state.strength,state.x,state.velocity);
  const viewKey=state.preset||'iso';
  const cam=D3.createCamera({
    yaw:state.yaw,
    pitch:state.pitch,
    distance:state.distance||PRESETS.iso.distance,
    focal:state.focal||PRESETS.iso.focal,
    cx:360,
    cy:180,
    target:[0,-0.08,0]
  });

  svg.replaceChildren();
  const mx=state.x*MAGNET_GEOMETRY.axisScale;
  const magnetCentreProj=D3.project([mx,0,0],cam);
  const coilCentreProj=D3.project([0,0,0],cam);

  /* Background card & subtle axis rail */
  el(svg,'rect',{x:0,y:0,width:720,height:340,rx:10,fill:'#eef5f4'});

  const railL=D3.project([-2.65,0,0],cam);
  const railR=D3.project([2.65,0,0],cam);
  el(svg,'line',{
    x1:railL.x.toFixed(2),y1:railL.y.toFixed(2),
    x2:railR.x.toFixed(2),y2:railR.y.toFixed(2),
    stroke:'#b8cfc9','stroke-width':2,'stroke-dasharray':'6 5',
    'data-ind-axis':'true'
  });
  const tickG=el(svg,'g',{'data-ind-ticks':'true'});
  for(const tx of [-2,-1,0,1,2]){
    const pTop=D3.project([tx*MAGNET_GEOMETRY.axisScale,-0.07,0],cam);
    const pBot=D3.project([tx*MAGNET_GEOMETRY.axisScale,-0.17,0],cam);
    el(tickG,'line',{
      x1:pTop.x.toFixed(2),y1:pTop.y.toFixed(2),
      x2:pBot.x.toFixed(2),y2:pBot.y.toFixed(2),
      stroke:'#7a9b98','stroke-width':1.3
    });
  }

  /* Collect depth-sorted 3D primitives */
  const items=[];

  /* 1. Closed-circuit load / galvanometer loop below coil (makes closed-circuit distinction explicit) */
  const R=COIL_GEOMETRY.radius;
  const Lh=COIL_GEOMETRY.halfLen;
  const leadPtsL=[[-Lh,-R,0],[-Lh,-1.18,0],[-0.22,-1.18,0]];
  const leadPtsR=[[Lh,-R,0],[Lh,-1.18,0],[0.22,-1.18,0]];
  for(const seg of [
    [leadPtsL[0],leadPtsL[1]],[leadPtsL[1],leadPtsL[2]],
    [leadPtsR[0],leadPtsR[1]],[leadPtsR[1],leadPtsR[2]]
  ]){
    const a=D3.project(seg[0],cam),b=D3.project(seg[1],cam);
    items.push({
      depth:(a.depth+b.depth)/2+0.15,
      draw(parent){
        el(parent,'line',{
          x1:a.x.toFixed(2),y1:a.y.toFixed(2),
          x2:b.x.toFixed(2),y2:b.y.toFixed(2),
          stroke:'#9a5a1d','stroke-width':2.5,'stroke-linecap':'round',
          'data-ind-circuit-lead':'true'
        });
      }
    });
  }
  const galvL=D3.project([-0.22,-1.18,0],cam);
  const galvR=D3.project([0.22,-1.18,0],cam);
  const galvC=D3.project([0,-1.18,0],cam);
  items.push({
    depth:galvC.depth+0.12,
    draw(parent){
      const g=el(parent,'g',{'data-ind-galvanometer':'true'});
      /* Explicit continuous conducting path through the galvanometer terminals */
      el(g,'line',{
        x1:galvL.x.toFixed(2),y1:galvL.y.toFixed(2),
        x2:galvR.x.toFixed(2),y2:galvR.y.toFixed(2),
        stroke:'#9a5a1d','stroke-width':2.2,'stroke-linecap':'round',
        'data-ind-circuit-bridge':'true'
      });
      /* Conventional circular galvanometer symbol */
      el(g,'circle',{
        cx:galvC.x.toFixed(2),cy:galvC.y.toFixed(2),r:16,
        fill:'#ffffff',stroke:'#245b60','stroke-width':1.8
      });
      /* Explicit left/right terminal posts where copper leads join the meter */
      el(g,'circle',{
        cx:galvL.x.toFixed(2),cy:galvL.y.toFixed(2),r:3.2,
        fill:'#9a5a1d',stroke:'#173b40','stroke-width':0.9,
        'data-ind-galv-terminal':'left'
      });
      el(g,'circle',{
        cx:galvR.x.toFixed(2),cy:galvR.y.toFixed(2),r:3.2,
        fill:'#9a5a1d',stroke:'#173b40','stroke-width':0.9,
        'data-ind-galv-terminal':'right'
      });
      const needleAng=Math.max(-35,Math.min(35,val.emf*45));
      const nr=needleAng*Math.PI/180;
      el(g,'line',{
        x1:galvC.x.toFixed(2),y1:(galvC.y+7).toFixed(2),
        x2:(galvC.x+Math.sin(nr)*12).toFixed(2),y2:(galvC.y+7-Math.cos(nr)*12).toFixed(2),
        stroke:val.emf===0?'#527175':(val.emf>0?'#0f6b66':'#b56b25'),
        'stroke-width':2,'stroke-linecap':'round'
      });
      el(g,'text',{
        x:galvC.x.toFixed(2),y:(galvC.y+12).toFixed(2),
        'text-anchor':'middle','font-size':9,'font-weight':700,fill:'#245b60'
      },'G');
      el(g,'text',{
        x:galvC.x.toFixed(2),y:(galvC.y+28).toFixed(2),
        'text-anchor':'middle','font-size':11,'font-weight':600,fill:'#173b40'
      },'Closed circuit (G)');
    }
  });

  /* 2. Visual-only 3D magnetic field lines around bar magnet (N left -> S right outside, S -> N inside along -x) */
  const shells=fieldShellCount(state.strength);
  const fieldOpacity=(0.28+0.26*Math.min(2,state.strength)/2).toFixed(2);
  const azPlanes=[0,Math.PI/2,Math.PI,3*Math.PI/2];
  const mHL=MAGNET_GEOMETRY.halfLen;
  for(let sh=1;sh<=shells;sh++){
    const rPeak=0.34+sh*0.26;
    const xLoop=mHL+0.18+sh*0.24;
    for(const az of azPlanes){
      const cy=Math.cos(az),cz=Math.sin(az);
      const pts=[];
      const steps=18;
      for(let k=0;k<=steps;k++){
        const u=k/steps; /* 0 at N (-x) -> 1 at S (+x) */
        const ang=u*Math.PI;
        const px=mx-xLoop*Math.cos(ang);
        const rad=rPeak*Math.sin(ang);
        pts.push([px,rad*cy,rad*cz]);
      }
      for(let k=0;k<steps;k++){
        const p0=D3.project(pts[k],cam),p1=D3.project(pts[k+1],cam);
        const isMid=k===Math.floor(steps/2);
        items.push({
          depth:(p0.depth+p1.depth)/2+0.04,
          draw(parent){
            el(parent,'line',{
              x1:p0.x.toFixed(2),y1:p0.y.toFixed(2),
              x2:p1.x.toFixed(2),y2:p1.y.toFixed(2),
              stroke:'#2a7a78','stroke-width':1.3,opacity:fieldOpacity,
              'data-ind-bfield':'true'
            });
            if(isMid){
              const dx=p1.x-p0.x,dy=p1.y-p0.y,L=Math.hypot(dx,dy);
              if(L>2){
                const ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
                const ax=p1.x,ay=p1.y,hl=5.5,hw=3.2;
                el(parent,'polygon',{
                  points:`${ax.toFixed(1)},${ay.toFixed(1)} ${(ax-ux*hl+nx*hw).toFixed(1)},${(ay-uy*hl+ny*hw).toFixed(1)} ${(ax-ux*hl-nx*hw).toFixed(1)},${(ay-uy*hl-ny*hw).toFixed(1)}`,
                  fill:'#2a7a78',opacity:fieldOpacity
                });
              }
            }
          }
        });
      }
    }
  }

  /* Axial B_ext indicator arrows through the coil (pointing along -x from S toward N) */
  const bExtA=D3.project([mx+mHL+0.42,0,0],cam);
  const bExtB=D3.project([mx+mHL+0.06,0,0],cam);
  items.push({
    depth:(bExtA.depth+bExtB.depth)/2+0.02,
    draw(parent){
      drawArrow2D(parent,bExtA.x,bExtA.y,bExtB.x,bExtB.y,'#1e6b68',1.9,'',6.5,{'data-ind-bext':'true'});
    }
  });
  const bExtC=D3.project([mx-mHL-0.06,0,0],cam);
  const bExtD=D3.project([mx-mHL-0.42,0,0],cam);
  items.push({
    depth:(bExtC.depth+bExtD.depth)/2+0.02,
    draw(parent){
      drawArrow2D(parent,bExtC.x,bExtC.y,bExtD.x,bExtD.y,'#1e6b68',1.9,'',6.5,{'data-ind-bext':'true'});
    }
  });

  /* 3. Depth-split 3D solenoid windings spanning FIXED COIL_GEOMETRY envelope [-Lh, +Lh] */
  const nVis=visibleTurnCount(state.turns);
  const segsPerTurn=16;
  let coilMinX=Infinity,coilMaxX=-Infinity,coilMinY=Infinity,coilMaxY=-Infinity;

  for(let t=0;t<nVis;t++){
    const xt=-Lh+(nVis>1?(t/(nVis-1))*(2*Lh):0);
    for(let k=0;k<segsPerTurn;k++){
      const phi0=(k/segsPerTurn)*2*Math.PI,phi1=((k+1)/segsPerTurn)*2*Math.PI;
      const p0=D3.project([xt,R*Math.cos(phi0),R*Math.sin(phi0)],cam);
      const p1=D3.project([xt,R*Math.cos(phi1),R*Math.sin(phi1)],cam);
      coilMinX=Math.min(coilMinX,p0.x,p1.x);
      coilMaxX=Math.max(coilMaxX,p0.x,p1.x);
      coilMinY=Math.min(coilMinY,p0.y,p1.y);
      coilMaxY=Math.max(coilMaxY,p0.y,p1.y);
      const midDepth=(p0.depth+p1.depth)/2;
      const halfTag=midDepth>coilCentreProj.depth?'back':'front';
      const strokeCol=halfTag==='back'?'#96561c':'#c47429';
      const strokeW=halfTag==='back'?2.8:3.6;
      items.push({
        depth:midDepth,
        draw(parent){
          el(parent,'line',{
            x1:p0.x.toFixed(2),y1:p0.y.toFixed(2),
            x2:p1.x.toFixed(2),y2:p1.y.toFixed(2),
            stroke:strokeCol,'stroke-width':strokeW,'stroke-linecap':'round',
            'data-ind-coil-seg':'true',
            'data-ind-coil-half':halfTag
          });
        }
      });
    }
  }

  /* 4. 3D Bar Magnet (N left [-mHL, 0], S right [0, +mHL]), split into N-half and S-half faces */
  const mHW=MAGNET_GEOMETRY.halfW,mHH=MAGNET_GEOMETRY.halfH;
  const nFaces=makeBoxFaces(mx-mHL,mx,-mHH,mHH,-mHW,mHW,{
    front:'#b56b25',back:'#8a4f17',top:'#cf8438',bottom:'#7a4514',right:'#9b5a1d',left:'#9b5a1d'
  });
  const sFaces=makeBoxFaces(mx,mx+mHL,-mHH,mHH,-mHW,mHW,{
    front:'#147d78',back:'#0e5c58',top:'#1d9a94',bottom:'#0b4d4a',right:'#116b67',left:'#116b67'
  });
  for(const [pole,faces] of [['N',nFaces],['S',sFaces]]){
    for(const f of faces){
      if(D3.dot(f.normal,cam.w)<=0)continue;
      const proj=f.pts.map(pt=>D3.project(pt,cam));
      const depth=proj.reduce((s,p)=>s+p.depth,0)/4;
      const ptsStr=proj.map(p=>`${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
      items.push({
        depth,
        draw(parent){
          el(parent,'polygon',{
            points:ptsStr,fill:f.fill,stroke:'#173b40','stroke-width':0.9,'stroke-linejoin':'round',
            'data-ind-magnet':'true','data-ind-pole':pole,'data-ind-magnet-x':state.x.toFixed(3),
            style:'cursor:grab'
          });
        }
      });
    }
  }
  /* Pole labels on front-facing magnet surface */
  const nLabelPos=D3.project([mx-mHL*0.5,0,mHW+0.02],cam);
  const sLabelPos=D3.project([mx+mHL*0.5,0,mHW+0.02],cam);
  if(cam.w[2]>0.30){
    items.push({
      depth:nLabelPos.depth-0.02,
      draw(parent){
        el(parent,'text',{
          x:nLabelPos.x.toFixed(2),y:(nLabelPos.y+5).toFixed(2),
          'text-anchor':'middle',fill:'#ffffff','font-size':14,'font-weight':700,
          'pointer-events':'none'
        },'N');
      }
    });
    items.push({
      depth:sLabelPos.depth-0.02,
      draw(parent){
        el(parent,'text',{
          x:sLabelPos.x.toFixed(2),y:(sLabelPos.y+5).toFixed(2),
          'text-anchor':'middle',fill:'#ffffff','font-size':14,'font-weight':700,
          'pointer-events':'none'
        },'S');
      }
    });
  }

  /* 5. Closed-circuit Lenz overlay: induced current arrows + dashed B_ind arrow (strictly omitted when emf === 0) */
  const floatingLabels=[];
  if(state.showLenz&&val.emf!==0){
    const arrowPhis=[
      {phi:0,side:'top'},
      {phi:Math.PI/2,side:'front'},
      {phi:Math.PI,side:'bottom'},
      {phi:3*Math.PI/2,side:'back'}
    ];
    for(const ap of arrowPhis){
      const basePt=[0,R*Math.cos(ap.phi),R*Math.sin(ap.phi)];
      const tHat=coilTangent(ap.phi);
      const dir=D3.scale(tHat,val.lenzDir);
      const pStart=D3.project(D3.add(basePt,D3.scale(dir,-0.22)),cam);
      const pEnd=D3.project(D3.add(basePt,D3.scale(dir,0.22)),cam);
      const midDepth=(pStart.depth+pEnd.depth)/2-0.06;
      items.push({
        depth:midDepth,
        draw(parent){
          drawArrow2D(parent,pStart.x,pStart.y,pEnd.x,pEnd.y,'#b91c1c',2.8,'',9,{
            'data-ind-current':'true',
            'data-ind-current-side':ap.side,
            'data-ind-lenz-dir':String(val.lenzDir)
          });
        }
      });
    }

    /* Axial induced Lenz field arrow B_ind along +x (lenzDir=+1) or -x (lenzDir=-1) */
    const bLen=0.55+0.42*Math.min(1,Math.abs(val.emf)/0.5);
    const bY=R+0.22;
    const bStart=D3.project([-val.lenzDir*bLen*0.45,bY,0],cam);
    const bEnd=D3.project([val.lenzDir*bLen*0.65,bY,0],cam);
    items.push({
      depth:Math.min(bStart.depth,bEnd.depth)-0.12,
      draw(parent){
        drawArrow2D(parent,bStart.x,bStart.y,bEnd.x,bEnd.y,'#6d28d9',3,'6 4',10,{
          'data-ind-bind':'true',
          'data-ind-lenz-dir':String(val.lenzDir)
        });
        floatingLabels.push({
          id:'b-ind',
          x:(bStart.x+bEnd.x)/2,
          y:Math.min(bStart.y,bEnd.y)-14,
          ax:(bStart.x+bEnd.x)/2,
          ay:(bStart.y+bEnd.y)/2,
          text:val.lenzDir>0?'B_ind (+x)':'B_ind (-x)',
          fill:'#5b21b6',
          borderColor:'#c4b5fd',
          leaderColor:'#6d28d9',
          fontSize:12,
          textAttrs:{'data-ind-bind-label':'true'}
        });
      }
    });
  }

  /* Execute painter's sort (far -> near) */
  const sorted=D3.sortPainter(items);
  const sceneG=el(svg,'g',{
    'data-ind-scene':'true',
    'data-ind-coil-cx':coilCentreProj.x.toFixed(2),
    'data-ind-coil-cy':coilCentreProj.y.toFixed(2),
    'data-ind-coil-min-x':coilMinX.toFixed(2),
    'data-ind-coil-max-x':coilMaxX.toFixed(2),
    'data-ind-coil-min-y':coilMinY.toFixed(2),
    'data-ind-coil-max-y':coilMaxY.toFixed(2),
    'data-ind-magnet-sx':magnetCentreProj.x.toFixed(2),
    'data-ind-visible-turns':String(nVis),
    'data-ind-view':viewKey
  });
  for(const item of sorted)item.draw(sceneG);

  /* Stage 14B collision-aware backed label for B_ind around HUD cards */
  if(floatingLabels.length){
    const indHardObs=[
      {id:'hud-flux',x:8,y:8,width:304,height:56},
      {id:'hud-emf',x:482,y:8,width:230,height:56},
      {id:'status-bar',x:8,y:302,width:704,height:32}
    ];
    const placedInd=D3.resolveLabelCollisions(floatingLabels,{
      bounds:{minX:12,maxX:708,minY:12,maxY:298},
      padding:6,
      hardObstacles:indHardObs,
      fontSize:12
    });
    D3.renderAnnotationLayer(svg,placedInd,{
      hardObstacles:indHardObs,
      bounds:{minX:12,maxX:708,minY:12,maxY:298},
      leaderMode:'auto',
      layerAttr:'data-ind3d-annotations',
      backingFill:'rgba(255,255,255,0.94)',
      borderColor:'#c4b5fd'
    });
  }

  /* Top-left HUD: single-turn flux, flux linkage N*Phi, and dPhi/dt */
  const hudL=el(svg,'g',{'data-ind-hud-flux':'true'});
  el(hudL,'rect',{x:10,y:10,width:300,height:52,rx:7,fill:'rgba(255,255,255,0.92)',stroke:'#c5dad6','stroke-width':1.2});
  el(hudL,'text',{x:20,y:28,'font-size':12,'font-weight':700,fill:'#173b40'},
    `\u03a6 (1 turn): ${(val.flux*1000).toFixed(3)} mWb | N\u03a6: ${(val.totalFlux*1000).toFixed(1)} mWb`);
  el(hudL,'text',{x:20,y:48,'font-size':12,fill:'#245b60'},
    `d\u03a6/dt: ${(val.dFluxDt*1000).toFixed(3)} mWb/s | N = ${val.turns} turns`);

  /* Top-right HUD: induced EMF & active view orientation */
  const hudR=el(svg,'g',{'data-ind-hud-emf':'true'});
  el(hudR,'rect',{x:484,y:10,width:226,height:52,rx:7,fill:'rgba(255,255,255,0.92)',stroke:'#c5dad6','stroke-width':1.2});
  el(hudR,'text',{x:597,y:28,'text-anchor':'middle','font-size':14,'font-weight':700,fill:'#173b40','data-ind-emf-readout':'true'},
    `EMF: ${val.emf.toFixed(3)} V`);
  const viewLabel=(PRESETS[viewKey]&&PRESETS[viewKey].label)||'Custom orbit';
  el(hudR,'text',{x:597,y:47,'text-anchor':'middle','font-size':11.5,fill:'#335358','data-ind-view-label':'true'},
    viewLabel);

  /* Bottom status & legend bar */
  const statusText=buildStatus(val,viewKey);
  const bar=el(svg,'g',{
    'data-ind-status':'true',
    'data-ind-zero-cause':val.zeroCause||'active'
  });
  el(bar,'rect',{x:10,y:304,width:700,height:28,rx:6,fill:'rgba(255,255,255,0.92)',stroke:'#c5dad6','stroke-width':1.1});
  el(bar,'text',{x:360,y:322,'text-anchor':'middle','font-size':12,'font-weight':600,fill:'#173b40','data-ind-status-text':'true'},statusText);

  /* Accessible SVG label */
  svg.setAttribute('aria-label',`3D electromagnetic induction apparatus: magnet at ${state.x.toFixed(2)} m, velocity ${state.velocity.toFixed(2)} m/s, ${statusText}`);
  return {val,cam,coilCentreProj,magnetCentreProj,nVis,statusText};
}

/* Project drag delta dxScreen onto 3D magnet x-axis (meters). */
function screenDeltaToMagnetX(dxScreen,state){
  const D3=window.OSC3D;
  if(!D3)return 0;
  const cam=D3.createCamera({
    yaw:state.yaw,
    pitch:state.pitch,
    distance:state.distance||PRESETS.iso.distance,
    focal:state.focal||PRESETS.iso.focal,
    cx:360,
    cy:180,
    target:[0,-0.08,0]
  });
  const p0=D3.project([0,0,0],cam);
  const p1=D3.project([MAGNET_GEOMETRY.axisScale,0,0],cam);
  const pxPerMeter=p1.x-p0.x;
  if(Math.abs(pxPerMeter)<12)return 0;
  return dxScreen/pxPerMeter;
}

const api=Object.freeze({
  COIL_GEOMETRY,
  MAGNET_GEOMETRY,
  PRESETS,
  visibleTurnCount,
  fieldShellCount,
  coilTangent,
  buildStatus,
  render,
  screenDeltaToMagnetX
});

if(typeof window!=='undefined')window.OSCInduction3D=api;
if(typeof globalThis!=='undefined')globalThis.OSCInduction3D=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
