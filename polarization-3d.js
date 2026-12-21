/* 3D SVG optical bench renderer for Polarisation & Malus's Law Lab. */
(()=>{
const NS='http://www.w3.org/2000/svg';

const PRESETS=Object.freeze({
  iso:{yaw:-0.46,pitch:0.28},
  end:{yaw:-1.06,pitch:0.22},
  top:{yaw:0.0,pitch:1.16}
});

function createEl(parent,tag,attrs,text){
  const e=document.createElementNS(NS,tag);
  for(const k in attrs)e.setAttribute(k,attrs[k]);
  if(text!==undefined)e.textContent=text;
  parent.append(e);
  return e;
}

function fmt(n){return Number.isFinite(n)?n.toFixed(1):'0'}

function polyPoints(pts){
  return pts.map(p=>fmt(p.x)+','+fmt(p.y)).join(' ');
}

function addBox(items,cam,x0,x1,y0,y1,z0,z1,faces){
  const verts=[
    [x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
    [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]
  ];
  const defs=[
    {idx:[4,5,6,7],fill:faces.front||'#245b60',stroke:faces.stroke||'#173b40'},
    {idx:[1,0,3,2],fill:faces.back||'#1c474b',stroke:faces.stroke||'#173b40'},
    {idx:[5,1,2,6],fill:faces.right||'#2c6b70',stroke:faces.stroke||'#173b40'},
    {idx:[0,4,7,3],fill:faces.left||'#1c474b',stroke:faces.stroke||'#173b40'},
    {idx:[3,7,6,2],fill:faces.top||'#357b81',stroke:faces.stroke||'#173b40'},
    {idx:[0,1,5,4],fill:faces.bottom||'#16393d',stroke:faces.stroke||'#173b40'}
  ];
  for(const d of defs){
    const proj=d.idx.map(i=>window.OSC3D.project(verts[i],cam));
    const depth=proj.reduce((s,p)=>s+p.depth,0)/4;
    items.push({
      depth,
      draw(g){
        createEl(g,'polygon',{
          points:polyPoints(proj),
          fill:d.fill,
          stroke:d.stroke,
          'stroke-width':1.1,
          'stroke-linejoin':'round'
        });
      }
    });
  }
}

function addFilter(items,labels,cam,x,angDeg,label,id){
  const D=window.OSC3D;
  const R=0.98,Rin=0.88,steps=32;
  const center=D.project([x,0,0],cam);
  const ringPts=[];
  for(let i=0;i<steps;i++){
    const t=i*2*Math.PI/steps;
    ringPts.push(D.project([x,R*Math.cos(t),R*Math.sin(t)],cam));
  }
  const {eHat,bHat}=D.emFieldBasis(angDeg);
  const slats=[];
  for(let j=-2;j<=2;j++){
    const off=j*0.33;
    const half=Math.sqrt(Math.max(0,Rin*Rin-off*off));
    const p1=[x,off*bHat[1]-half*eHat[1],off*bHat[2]-half*eHat[2]];
    const p2=[x,off*bHat[1]+half*eHat[1],off*bHat[2]+half*eHat[2]];
    slats.push({p1:D.project(p1,cam),p2:D.project(p2,cam),main:j===0});
  }
  const postTop=D.project([x,-R,0],cam);
  const postBot=D.project([x,-1.35,0],cam);
  const footL=D.project([x-0.18,-1.35,-0.28],cam);
  const footR=D.project([x+0.18,-1.35,0.28],cam);
  const topAnchor=D.project([x,R+0.08,0],cam);
  const labelPt=D.project([x,1.26,0],cam);
  labels.push({
    x:labelPt.x,
    y:labelPt.y,
    ax:topAnchor.x,
    ay:topAnchor.y,
    text:label+' · '+angDeg+'°',
    depth:center.depth
  });

  items.push({
    depth:center.depth,
    draw(g){
      const fg=createEl(g,'g',{
        'data-pol-filter':id,
        'data-pol-cx':fmt(center.x),
        'data-pol-cy':fmt(center.y),
        'data-pol-depth':center.depth.toFixed(3)
      });
      createEl(fg,'line',{x1:fmt(postTop.x),y1:fmt(postTop.y),x2:fmt(postBot.x),y2:fmt(postBot.y),stroke:'#245b60','stroke-width':3.5,'stroke-linecap':'round'});
      createEl(fg,'line',{x1:fmt(footL.x),y1:fmt(footL.y),x2:fmt(footR.x),y2:fmt(footR.y),stroke:'#245b60','stroke-width':5,'stroke-linecap':'round'});
      createEl(fg,'polygon',{
        points:polyPoints(ringPts),
        fill:'rgba(177,214,208,0.44)',
        stroke:'#245b60',
        'stroke-width':2.8,
        'stroke-linejoin':'round'
      });
      for(const sl of slats){
        createEl(fg,'line',{
          x1:fmt(sl.p1.x),y1:fmt(sl.p1.y),
          x2:fmt(sl.p2.x),y2:fmt(sl.p2.y),
          stroke:sl.main?'#0f6d69':'#2b8a84',
          'stroke-width':sl.main?3.2:1.4,
          'stroke-linecap':'round',
          'stroke-opacity':sl.main?0.95:0.65
        });
      }
      const mainSlat=slats[2];
      createEl(fg,'circle',{cx:fmt(mainSlat.p1.x),cy:fmt(mainSlat.p1.y),r:2.8,fill:'#0f6d69'});
      createEl(fg,'circle',{cx:fmt(mainSlat.p2.x),cy:fmt(mainSlat.p2.y),r:2.8,fill:'#0f6d69'});
    }
  });
}

function addPolarisedWave(items,cam,xStart,xEnd,intensity,angDeg,phaseRad,segmentId){
  const D=window.OSC3D;
  if(intensity<1e-10)return;
  const amp=0.80*Math.sqrt(intensity);
  const k=2.75;
  const chunks=6;
  const samplesPerChunk=8;
  const dx=(xEnd-xStart)/chunks;
  for(let c=0;c<chunks;c++){
    const xa=xStart+c*dx;
    const xb=xa+dx;
    const xm=(xa+xb)/2;
    const midProj=D.project([xm,0,0],cam);
    const ePts=[],bPts=[],stems=[];
    for(let s=0;s<=samplesPerChunk;s++){
      const x=xa+(xb-xa)*s/samplesPerChunk;
      const v=D.emFieldVectors(angDeg,amp,k*x-phaseRad);
      const axisP=D.project([x,0,0],cam);
      const eP=D.project([x,v.E[1],v.E[2]],cam);
      const bP=D.project([x,v.B[1],v.B[2]],cam);
      ePts.push(eP);
      bPts.push(bP);
      if(s===2||s===6){
        stems.push({axisP,eP,bP});
      }
    }
    const axisA=D.project([xa,0,0],cam);
    const axisB=D.project([xb,0,0],cam);
    items.push({
      depth:midProj.depth,
      draw(g){
        const wg=createEl(g,'g',{
          'data-pol-wave':segmentId,
          'data-pol-amp':amp.toFixed(4),
          'data-pol-angle':String(angDeg)
        });
        createEl(wg,'line',{
          x1:fmt(axisA.x),y1:fmt(axisA.y),x2:fmt(axisB.x),y2:fmt(axisB.y),
          stroke:'#bd8a28','stroke-width':1.4,'stroke-opacity':(0.32+0.55*intensity).toFixed(2)
        });
        for(const st of stems){
          createEl(wg,'line',{
            x1:fmt(st.axisP.x),y1:fmt(st.axisP.y),x2:fmt(st.bP.x),y2:fmt(st.bP.y),
            stroke:'#2874a6','stroke-width':1.4,'stroke-opacity':0.65
          });
          createEl(wg,'line',{
            x1:fmt(st.axisP.x),y1:fmt(st.axisP.y),x2:fmt(st.eP.x),y2:fmt(st.eP.y),
            stroke:'#9a6510','stroke-width':1.7,'stroke-opacity':0.85
          });
        }
        createEl(wg,'polyline',{
          points:polyPoints(bPts),
          fill:'none',
          stroke:'#2874a6',
          'stroke-width':1.9,
          'stroke-linecap':'round',
          'stroke-linejoin':'round',
          'stroke-opacity':0.85
        });
        createEl(wg,'polyline',{
          points:polyPoints(ePts),
          fill:'none',
          stroke:'#9a6510',
          'stroke-width':2.4,
          'stroke-linecap':'round',
          'stroke-linejoin':'round'
        });
      }
    });
  }
}

function addUnpolarisedWave(items,cam,xStart,xEnd,phaseRad){
  const D=window.OSC3D;
  const planes=[0,45,90,135];
  const amp=0.72;
  const k=2.75;
  const stations=8;
  for(let i=0;i<stations;i++){
    const frac=(i+0.5)/stations;
    const x=xStart+(xEnd-xStart)*frac;
    const axisP=D.project([x,0,0],cam);
    const ang=planes[i%planes.length];
    const v=D.emFieldVectors(ang,amp,k*x-phaseRad+i*0.65);
    const ePos=D.project([x,v.E[1],v.E[2]],cam);
    const eNeg=D.project([x,-v.E[1],-v.E[2]],cam);
    const bPos=D.project([x,v.B[1],v.B[2]],cam);
    const bNeg=D.project([x,-v.B[1],-v.B[2]],cam);
    items.push({
      depth:axisP.depth,
      draw(g){
        const wg=createEl(g,'g',{'data-pol-wave':'inc','data-pol-amp':amp.toFixed(4),'data-pol-angle':'unpolarised'});
        createEl(wg,'line',{x1:fmt(bNeg.x),y1:fmt(bNeg.y),x2:fmt(bPos.x),y2:fmt(bPos.y),stroke:'#2874a6','stroke-width':1.6,'stroke-opacity':0.7,'stroke-linecap':'round'});
        createEl(wg,'line',{x1:fmt(eNeg.x),y1:fmt(eNeg.y),x2:fmt(ePos.x),y2:fmt(ePos.y),stroke:'#9a6510','stroke-width':2.2,'stroke-linecap':'round'});
        createEl(wg,'circle',{cx:fmt(ePos.x),cy:fmt(ePos.y),r:2.3,fill:'#9a6510'});
        createEl(wg,'circle',{cx:fmt(eNeg.x),cy:fmt(eNeg.y),r:2.3,fill:'#9a6510'});
      }
    });
  }
  const axisA=D.project([xStart,0,0],cam);
  const axisB=D.project([xEnd,0,0],cam);
  items.push({
    depth:(axisA.depth+axisB.depth)/2+0.02,
    draw(g){
      createEl(g,'line',{x1:fmt(axisA.x),y1:fmt(axisA.y),x2:fmt(axisB.x),y2:fmt(axisB.y),stroke:'#bd8a28','stroke-width':1.6,'stroke-opacity':0.7});
    }
  });
}

function drawLabels(parent,labels,hardObstacles,softObstacles){
  const D=window.OSC3D;
  const placed=D.resolveLabelCollisions(labels,{
    bounds:{minX:12,maxX:888,minY:14,maxY:354},
    padding:6,
    hardObstacles:hardObstacles||[],
    softObstacles:softObstacles||[],
    softPenalty:55,
    fontSize:12.5
  });
  return D.renderAnnotationLayer(parent,placed,{
    className:'pol3d-label',
    hardObstacles:hardObstacles||[],
    softObstacles:softObstacles||[],
    bounds:{minX:12,maxX:888,minY:14,maxY:354},
    leaderMode:'auto',
    layerAttr:'data-pol3d-annotations',
    leadersAttr:'data-pol3d-leaders',
    badgesAttr:'data-pol3d-badges',
    backingFill:'rgba(255,255,255,0.94)',
    borderColor:'#b8cdc9'
  });
}

function render(svg,state){
  const D=window.OSC3D;
  const cam=D.createCamera({
    yaw:state.yaw,
    pitch:state.pitch,
    distance:12.2,
    focal:920,
    cx:450,
    cy:210,
    target:[0,-0.08,0]
  });
  const pct=x=>(100*x).toFixed(2).replace(/\.?0+$/,'')+'%';
  const {a,b,m,third,linear,q,phase}=state;
  const phaseRad=phase*Math.PI*1.1;

  svg.replaceChildren();
  createEl(svg,'rect',{x:5,y:5,width:890,height:420,rx:6,fill:'#e8f2ee'});

  const root=createEl(svg,'g',{
    'data-pol-mode':'3d',
    'data-cam-yaw':cam.yaw.toFixed(4),
    'data-cam-pitch':cam.pitch.toFixed(4)
  });

  const items=[];
  const labels=[];

  /* Optical bench rail */
  const railA=D.project([-4.15,-1.35,0],cam);
  const railB=D.project([4.15,-1.35,0],cam);
  items.push({
    depth:(railA.depth+railB.depth)/2+0.2,
    draw(g){
      createEl(g,'line',{x1:fmt(railA.x),y1:fmt(railA.y),x2:fmt(railB.x),y2:fmt(railB.y),stroke:'#789b96','stroke-width':4.5,'stroke-linecap':'round'});
    }
  });

  /* Light source box and front aperture */
  addBox(items,cam,-4.55,-3.92,-0.58,0.58,-0.52,0.52,{
    front:'#245b60',back:'#1b4549',right:'#f7d76b',left:'#1b4549',top:'#317278',bottom:'#153538'
  });
  const srcTop=D.project([-4.22,0.62,0],cam);
  const srcLabel=D.project([-4.22,0.92,0],cam);
  labels.push({x:srcLabel.x,y:srcLabel.y,ax:srcTop.x,ay:srcTop.y,text:'Light source',depth:srcLabel.depth});

  /* Detector screen box and illuminated front face */
  const lum=Math.round(255*Math.pow(q.out,0.65));
  const screenColor='rgb('+lum+','+Math.round(lum*0.94)+','+Math.round(lum*0.65)+')';
  addBox(items,cam,3.95,4.28,-1.05,1.05,-0.98,0.98,{
    front:'#182a30',back:'#122025',right:'#122025',left:'#182a30',top:'#223a42',bottom:'#0f1b1f'
  });
  const scrVerts=[[3.94,-0.88,-0.82],[3.94,-0.88,0.82],[3.94,0.88,0.82],[3.94,0.88,-0.82]].map(p=>D.project(p,cam));
  const scrDepth=scrVerts.reduce((s,p)=>s+p.depth,0)/4-0.01;
  const scrTop=D.project([4.12,1.08,0],cam);
  const scrLabel=D.project([4.12,1.28,0],cam);
  const scrPct=D.project([4.12,-1.56,0],cam);
  labels.push({x:scrLabel.x,y:scrLabel.y,ax:scrTop.x,ay:scrTop.y,text:'Screen',depth:scrDepth});
  items.push({
    depth:scrDepth,
    draw(g){
      createEl(g,'polygon',{
        points:polyPoints(scrVerts),
        fill:screenColor,
        stroke:'#2c4a52',
        'stroke-width':1.2,
        'data-pol-screen-lum':String(lum)
      });
      const pctTxt=pct(q.out);
      const pctBox=D.estimateLabelBox(pctTxt,{fontSize:12.5,padX:6,padY:3});
      const pctX=D.clamp(scrPct.x,12+pctBox.width/2,888-pctBox.width/2);
      const pctY=D.clamp(scrPct.y,18+pctBox.height/2,354-pctBox.height/2);
      createEl(g,'rect',{x:fmt(pctX-pctBox.width/2),y:fmt(pctY-pctBox.height/2),width:fmt(pctBox.width),height:fmt(pctBox.height),rx:5,fill:'rgba(255,255,255,0.94)',stroke:'#b8cdc9','stroke-width':1});
      createEl(g,'text',{x:fmt(pctX),y:fmt(pctY+4.2),'text-anchor':'middle','font-size':12.5,'font-weight':700,fill:'#173b40',class:'pol3d-pct'},pctTxt);
    }
  });

  /* Polarising filters */
  const x1=-1.80,x2=0.0,x3=1.80;
  addFilter(items,labels,cam,x1,a,'Polariser 1','a');
  if(third)addFilter(items,labels,cam,x2,m,'Middle','m');
  addFilter(items,labels,cam,x3,b,'Analyser','b');

  /* Electromagnetic wave segments */
  if(linear){
    addPolarisedWave(items,cam,-3.88,x1-0.06,1,0,phaseRad,'inc');
  }else{
    addUnpolarisedWave(items,cam,-3.88,x1-0.06,phaseRad);
  }
  if(third){
    addPolarisedWave(items,cam,x1+0.06,x2-0.06,q.first,a,phaseRad,'first');
    addPolarisedWave(items,cam,x2+0.06,x3-0.06,q.mid,m,phaseRad,'mid');
  }else{
    addPolarisedWave(items,cam,x1+0.06,x3-0.06,q.first,a,phaseRad,'first');
  }
  addPolarisedWave(items,cam,x3+0.06,3.88,q.out,b,phaseRad,'out');

  /* Clip 3D scene above the bottom HUD band so extreme orbit angles never cross the legend */
  const defs=createEl(svg,'defs',{});
  const cp=createEl(defs,'clipPath',{id:'pol3dClip'});
  createEl(cp,'rect',{x:5,y:5,width:890,height:360,rx:6});
  const scene=createEl(root,'g',{'clip-path':'url(#pol3dClip)'});

  /* Painter's algorithm sort (farthest first) */
  const sorted=D.sortPainter(items);
  for(const item of sorted)item.draw(scene);

  /* Collision-aware backed 3D labels on top (screen pct hard obstacle, dark screen block soft obstacle) */
  const pctEst=D.estimateLabelBox(pct(q.out),{fontSize:12.5,padX:6,padY:3});
  const pctCx=D.clamp(scrPct.x,12+pctEst.width/2,888-pctEst.width/2);
  const pctCy=D.clamp(scrPct.y,18+pctEst.height/2,354-pctEst.height/2);
  const hardObstacles=[{id:'screen-pct',x:pctCx-pctEst.width/2-2,y:pctCy-pctEst.height/2-2,width:pctEst.width+4,height:pctEst.height+4}];
  const scrXs=scrVerts.map(v=>v.x),scrYs=scrVerts.map(v=>v.y);
  const softObstacles=[{
    id:'screen-block',
    x:Math.min(...scrXs)-6,
    y:Math.min(...scrYs)-6,
    width:Math.max(...scrXs)-Math.min(...scrXs)+12,
    height:Math.max(...scrYs)-Math.min(...scrYs)+12,
    weight:1.8
  }];
  drawLabels(scene,labels,hardObstacles,softObstacles);

  /* Evenly spaced HUD legend and propagation arrow at bottom */
  const hud=createEl(root,'g',{class:'pol3d-hud'});
  createEl(hud,'line',{x1:75,y1:380,x2:98,y2:380,stroke:'#9a6510','stroke-width':3,'stroke-linecap':'round'});
  createEl(hud,'text',{x:106,y:384,'font-size':13,fill:'#173b40',class:'pol3d-legend'},'Electric field (E)');
  createEl(hud,'line',{x1:345,y1:380,x2:368,y2:380,stroke:'#2874a6','stroke-width':3,'stroke-linecap':'round'});
  createEl(hud,'text',{x:376,y:384,'font-size':13,fill:'#173b40',class:'pol3d-legend'},'Magnetic field (B)');
  createEl(hud,'line',{x1:620,y1:380,x2:643,y2:380,stroke:'#0f6d69','stroke-width':3,'stroke-linecap':'round'});
  createEl(hud,'text',{x:651,y:384,'font-size':13,fill:'#173b40',class:'pol3d-legend'},'Transmission axis');
  createEl(hud,'line',{x1:145,y1:402,x2:755,y2:402,stroke:'#245b60','stroke-width':1.5});
  createEl(hud,'path',{d:'M755 402l-11 -5v10Z',fill:'#245b60'});
  createEl(hud,'text',{x:450,y:419,'text-anchor':'middle','font-size':13,fill:'#173b40',class:'pol3d-legend'},'Light propagation (+x, E x B = k)');
}

window.OSCPolarization3D=Object.freeze({PRESETS,render});
})();
