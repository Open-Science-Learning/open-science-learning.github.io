/* Event-driven zero-WebGL 3D SVG renderer for electric-field.html.
   Consumes window.OSCModels.electricField3D as the single physical source of truth. */
(()=>{
const NS='http://www.w3.org/2000/svg';
const K_DEFAULT=8.9875517923e9;
const Y_BASE=-1.75;
const H_SURF=1.25;
const R_EXCL_SURF=0.28;
const R_EXCL_FIELD=0.36;

const PRESETS=Object.freeze({
  iso:Object.freeze({yaw:-0.34,pitch:0.42,distance:12.4,focal:760,target:[0,-0.35,0],cx:360,cy:188,label:'3/4 view'}),
  top:Object.freeze({yaw:0,pitch:Math.PI/2,distance:12.6,focal:780,target:[0,-0.35,0],cx:360,cy:188,label:'Top view'}),
  side:Object.freeze({yaw:0,pitch:0.0,distance:12.4,focal:780,target:[0,-0.35,0],cx:360,cy:188,label:'Side view'})
});

function el(parent,tag,attrs,text){
  const node=document.createElementNS(NS,tag);
  for(const k in attrs)node.setAttribute(k,String(attrs[k]));
  if(text!==undefined)node.textContent=text;
  parent.appendChild(node);
  return node;
}

function fmtNum(v){
  if(typeof window!=='undefined'&&typeof window.scientificDisplay==='function'){
    return window.scientificDisplay(v,4);
  }
  if(!Number.isFinite(v))return 'undefined';
  return Number(v.toPrecision(4)).toString();
}

/* Dedicated camera builder: preserves lab-3d.js [-1.25, 1.25] pitch clamp untouched,
   and uses a continuous local right-handed orthonormal spherical basis across (1.25, pi/2]
   so transitions between Top view (pitch = pi/2) and lower pitch angles have zero jump. */
function buildCamera(state){
  const D=window.OSC3D;
  const rawPitch=state.preset==='top'?Math.PI/2:(Number.isFinite(state.pitch)?state.pitch:PRESETS.iso.pitch);
  const pitch=D.clamp(rawPitch,-1.25,Math.PI/2);
  const yaw=Number.isFinite(state.yaw)?state.yaw:(state.preset==='top'?0:PRESETS.iso.yaw);
  const distance=state.distance??(state.preset==='top'?PRESETS.top.distance:PRESETS.iso.distance);
  const focal=state.focal??(state.preset==='top'?PRESETS.top.focal:PRESETS.iso.focal);
  if(pitch>1.25){
    const cyaw=Math.cos(yaw),syaw=Math.sin(yaw);
    const exactTop=Math.abs(pitch-Math.PI/2)<1e-12;
    const cpitch=exactTop?0:Math.cos(pitch);
    const spitch=exactTop?1:Math.sin(pitch);
    const w=[cpitch*syaw,spitch,cpitch*cyaw];
    const right=[cyaw,0,-syaw];
    const up=[-spitch*syaw,cpitch,-spitch*cyaw];
    return Object.freeze({
      yaw,
      pitch:exactTop?Math.PI/2:pitch,
      distance,
      focal,
      cx:360,
      cy:188,
      target:[0,-0.35,0],
      minDepth:0.5,
      right,
      up,
      w
    });
  }
  return D.createCamera({
    yaw,
    pitch,
    distance,
    focal,
    cx:360,
    cy:188,
    target:[0,-0.35,0],
    minDepth:0.5
  });
}

function mergeActiveCharges(rawCharges){
  const merged=[];
  for(const c of rawCharges){
    const px=c[0],py=c[1],pz=c[2],q=c[3];
    let hit=null;
    for(const m of merged){if(m[0]===px&&m[1]===py&&m[2]===pz){hit=m;break}}
    if(hit)hit[3]+=q;else merged.push([px,py,pz,q]);
  }
  return merged.filter(m=>m[3]!==0);
}

function minDistXZ(x,z,active){
  let dMin=Infinity;
  for(const c of active){
    const d=Math.hypot(x-c[0],z-c[2]);
    if(d<dMin)dMin=d;
  }
  return dMin;
}

function lerp(a,b,t){return a+(b-a)*t}
function colorForV(normV){
  const t=Math.max(-1,Math.min(1,normV));
  let r,g,b;
  if(t>=0){
    r=Math.round(lerp(220,188,t));
    g=Math.round(lerp(233,104,t));
    b=Math.round(lerp(231,42,t));
  }else{
    const u=-t;
    r=Math.round(lerp(220,20,u));
    g=Math.round(lerp(233,125,u));
    b=Math.round(lerp(231,120,u));
  }
  return `rgb(${r},${g},${b})`;
}

function drawArrow2D(parent,x1,y1,x2,y2,color,width,headLen,attrs={}){
  if(![x1,y1,x2,y2].every(Number.isFinite))return null;
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);
  if(L<2.5)return null;
  const ux=dx/L,uy=dy/L;
  const hl=Math.min(headLen,L*0.48);
  const hw=hl*0.58;
  const sx=x2-ux*hl,sy=y2-uy*hl;
  const g=el(parent,'g',attrs);
  el(g,'line',{
    x1:x1.toFixed(2),y1:y1.toFixed(2),
    x2:sx.toFixed(2),y2:sy.toFixed(2),
    stroke:color,'stroke-width':width,'stroke-linecap':'round'
  });
  const p1=`${x2.toFixed(2)},${y2.toFixed(2)}`;
  const p2=`${(sx-uy*hw).toFixed(2)},${(sy+ux*hw).toFixed(2)}`;
  const p3=`${(sx+uy*hw).toFixed(2)},${(sy-ux*hw).toFixed(2)}`;
  el(g,'polygon',{points:`${p1} ${p2} ${p3}`,fill:color});
  return g;
}

function screenDeltaToWorldDX(deltaSvgX,deltaSvgY,state){
  const D=window.OSC3D;
  const cam=buildCamera(state);
  const p0=D.project([0,Y_BASE,0],cam);
  const p1=D.project([1,Y_BASE,0],cam);
  const vx=p1.x-p0.x,vy=p1.y-p0.y;
  const v2=vx*vx+vy*vy;
  if(v2<1e-6)return 0;
  return (deltaSvgX*vx+deltaSvgY*vy)/v2;
}

/* Compute combined-potential clipping contour polylines where sgn * V(x, 0, z) = vLim
   around each nonzero charge using radial ray-marching + bisection on OSCModels.electricField3D. */
function clipContourSegments(rawCharges,vLim,K=K_DEFAULT){
  const M=window.OSCModels;
  if(!M||!M.electricField3D)return [];
  const active=mergeActiveCharges(rawCharges);
  const out=[];
  const segs=40;
  for(const [cx,cy,cz,cq] of active){
    const sgn=Math.sign(cq);
    const radialPts=[];
    for(let k=0;k<segs;k++){
      const th=2*Math.PI*k/segs;
      const ux=Math.cos(th),uz=Math.sin(th);
      const rStart=0.04;
      const v0=M.electricField3D([cx+rStart*ux,0,cz+rStart*uz],rawCharges,K).V;
      if(!Number.isFinite(v0)||sgn*v0<=vLim){radialPts.push(null);continue;}
      let rLo=rStart,rHi=null;
      const maxSteps=90,step=0.05;
      for(let st=1;st<=maxSteps;st++){
        const rTry=rStart+st*step;
        const tx=cx+rTry*ux,tz=cz+rTry*uz;
        if(tx<-4||tx>4||tz<-2||tz>2)break;
        const vr=M.electricField3D([tx,0,tz],rawCharges,K).V;
        if(!Number.isFinite(vr))break;
        if(sgn*vr<=vLim){rHi=rTry;break;}
        rLo=rTry;
      }
      if(rHi===null){radialPts.push(null);continue;}
      for(let it=0;it<26;it++){
        const rm=(rLo+rHi)/2;
        const vm=M.electricField3D([cx+rm*ux,0,cz+rm*uz],rawCharges,K).V;
        if(Number.isFinite(vm)&&sgn*vm>vLim)rLo=rm;else rHi=rm;
      }
      const rSol=(rLo+rHi)/2;
      const sx=cx+rSol*ux,sz=cz+rSol*uz;
      if(sx>=-4&&sx<=4&&sz>=-2&&sz<=2){
        radialPts.push([sx,sz]);
      }else{
        radialPts.push(null);
      }
    }
    /* Split into contiguous open/closed runs so no chord crosses out-of-domain gaps */
    let run=[];
    const runs=[];
    for(const pt of radialPts){
      if(pt){run.push(pt);}else if(run.length){runs.push(run);run=[];}
    }
    if(run.length)runs.push(run);
    if(runs.length===1&&radialPts.every(Boolean)){
      runs[0].push(runs[0][0]);
    }else if(runs.length>1&&radialPts[0]&&radialPts[radialPts.length-1]){
      const last=runs.pop();
      runs[0]=last.concat(runs[0]);
    }
    for(const r of runs){
      if(r.length>=3)out.push({sgn,points:r});
    }
  }
  return out;
}

function render(svg,state){
  const D=window.OSC3D;
  const M=window.OSCModels;
  if(!svg||!D||!M||!M.electricField3D)return;

  const K=state.K??K_DEFAULT;
  const a=Number(state.a),b=Number(state.b);
  const q1=Number(state.q1),q2=Number(state.q2);
  const p=Number(state.p);
  const vLim=Math.max(1e-6,Number(state.vLim)||100);
  const eLim=Math.max(1e-6,Number(state.eLim)||200);
  const showSurface=state.showSurface!==false;
  const showField=state.showField!==false;
  const preset=state.preset||'iso';

  const rawCharges=[[a,0,0,q1],[b,0,0,q2]];
  const activeCharges=mergeActiveCharges(rawCharges);
  const cam=buildCamera(state);
  const P=pt=>D.project(pt,cam);

  const probeRes=M.electricField3D([p,0,0],rawCharges,K);

  svg.replaceChildren();
  const root=el(svg,'g',{
    'data-ef3d-mode':'3d',
    'data-ef3d-preset':preset,
    'data-cam-yaw':cam.yaw.toFixed(4),
    'data-cam-pitch':cam.pitch.toFixed(4),
    'data-ef3d-vlim':vLim,
    'data-ef3d-elim':eLim
  });

  /* Subtle background gradient & charge sphere gradients */
  const defs=el(root,'defs',{});
  const bgGrad=el(defs,'linearGradient',{id:'ef3dBg',x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
  el(bgGrad,'stop',{offset:'0%','stop-color':'#f4faf9'});
  el(bgGrad,'stop',{offset:'100%','stop-color':'#e4f0ee'});

  const posGrad=el(defs,'radialGradient',{id:'ef3dPos',cx:'35%',cy:'30%',r:'65%'});
  el(posGrad,'stop',{offset:'0%','stop-color':'#d9874c'});
  el(posGrad,'stop',{offset:'100%','stop-color':'#8c420e'});

  const negGrad=el(defs,'radialGradient',{id:'ef3dNeg',cx:'35%',cy:'30%',r:'65%'});
  el(negGrad,'stop',{offset:'0%','stop-color':'#3ba8a2'});
  el(negGrad,'stop',{offset:'100%','stop-color':'#0f5654'});

  const neuGrad=el(defs,'radialGradient',{id:'ef3dNeu',cx:'35%',cy:'30%',r:'65%'});
  el(neuGrad,'stop',{offset:'0%','stop-color':'#849e9c'});
  el(neuGrad,'stop',{offset:'100%','stop-color':'#48615f'});

  el(root,'rect',{x:0,y:0,width:720,height:390,rx:10,fill:'url(#ef3dBg)'});

  /* 1. Base plane (y = Y_BASE): physical xz-plane for E-field vectors */
  const baseGroup=el(root,'g',{'data-ef3d-base-plane':'true'});
  const bCorners=[[-4,Y_BASE,-2],[4,Y_BASE,-2],[4,Y_BASE,2],[-4,Y_BASE,2]].map(P);
  el(baseGroup,'polygon',{
    points:bCorners.map(c=>`${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(' '),
    fill:'#dcebe8','fill-opacity':'0.72',stroke:'#9cbab5','stroke-width':'1.2'
  });

  /* Base-plane grid lines */
  for(let gx=-4;gx<=4;gx++){
    const pA=P([gx,Y_BASE,-2]),pB=P([gx,Y_BASE,2]);
    el(baseGroup,'line',{
      x1:pA.x.toFixed(2),y1:pA.y.toFixed(2),x2:pB.x.toFixed(2),y2:pB.y.toFixed(2),
      stroke:gx===0?'#89aba6':'#bfd6d2','stroke-width':gx===0?'1.3':'0.8'
    });
  }
  for(let gz=-2;gz<=2;gz++){
    const pA=P([-4,Y_BASE,gz]),pB=P([4,Y_BASE,gz]);
    el(baseGroup,'line',{
      x1:pA.x.toFixed(2),y1:pA.y.toFixed(2),x2:pB.x.toFixed(2),y2:pB.y.toFixed(2),
      stroke:gz===0?'#245b60':'#bfd6d2','stroke-width':gz===0?'1.9':'0.8'
    });
  }

  /* Base-plane x-axis ticks */
  for(const tx of [-4,-2,0,2,4]){
    const pt=P([tx,Y_BASE,2.24]);
    if(Number.isFinite(pt.x)&&Number.isFinite(pt.y)){
      el(baseGroup,'text',{
        x:pt.x.toFixed(1),y:(pt.y+4).toFixed(1),
        fill:'#3b5b60','font-size':'11','text-anchor':'middle'
      },tx===4?'4 m':String(tx));
    }
  }


  /* 2. Physical E-field vectors on the base plane (y = Y_BASE) */
  const fieldGroup=el(root,'g',{'data-ef3d-field-layer':'true'});
  let fieldArrowCount=0;
  if(showField&&activeCharges.length>0){
    const gxList=[-3.6,-2.8,-2.0,-1.2,-0.4,0.4,1.2,2.0,2.8,3.6];
    const gzList=[-1.6,-0.8,0,0.8,1.6];
    const fieldItems=[];
    for(const gx of gxList){
      for(const gz of gzList){
        if(minDistXZ(gx,gz,activeCharges)<R_EXCL_FIELD)continue;
        const res=M.electricField3D([gx,0,gz],rawCharges,K);
        if(res.singular||res.zeroSource||!Number.isFinite(res.Emag)||res.Emag===0)continue;
        const ux=res.E[0]/res.Emag,uz=res.E[2]/res.Emag;
        const ratio=res.Emag/eLim;
        const lenWorld=0.26+0.34*Math.min(1,Math.log1p(ratio*4)/Math.log(5));
        const pTail=P([gx-0.38*lenWorld*ux,Y_BASE,gz-0.38*lenWorld*uz]);
        const pHead=P([gx+0.62*lenWorld*ux,Y_BASE,gz+0.62*lenWorld*uz]);
        const pMid=P([gx,Y_BASE,gz]);
        if(![pTail.x,pTail.y,pHead.x,pHead.y].every(Number.isFinite))continue;
        const strengthT=Math.min(1,ratio);
        const strokeCol=strengthT>0.65?'#104f4d':'#1b6e6a';
        fieldItems.push({
          depth:pMid.depth,gx,gz,ex:res.E[0],ez:res.E[2],emag:res.Emag,
          pTail,pHead,strokeCol
        });
      }
    }
    for(const item of D.sortPainter(fieldItems)){
      const arr=drawArrow2D(fieldGroup,item.pTail.x,item.pTail.y,item.pHead.x,item.pHead.y,item.strokeCol,1.6,6.5,{
        'data-ef3d-field-arrow':'true',
        'data-ef3d-gx':item.gx.toFixed(2),
        'data-ef3d-gz':item.gz.toFixed(2),
        'data-ef3d-ex':item.ex.toPrecision(6),
        'data-ef3d-ez':item.ez.toPrecision(6),
        opacity:'0.88'
      });
      if(arr)fieldArrowCount++;
    }
  }

  /* 3. V = 0 reference plane outline (y = 0) & vertical stems from charges */
  const refGroup=el(root,'g',{'data-ef3d-v0-plane':'true'});
  if(showSurface){
    const rCorners=[[-4,0,-2],[4,0,-2],[4,0,2],[-4,0,2]].map(P);
    el(refGroup,'polygon',{
      points:rCorners.map(c=>`${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(' '),
      fill:'none',stroke:'#7ea19c','stroke-width':'1','stroke-dasharray':'4 4',opacity:'0.75'
    });
    const v0Lbl=P([4.15,0,0]);
    if(Number.isFinite(v0Lbl.x)&&Number.isFinite(v0Lbl.y)){
      el(refGroup,'text',{
        x:Math.min(706,v0Lbl.x).toFixed(1),y:(v0Lbl.y+4).toFixed(1),
        fill:'#3f6266','font-size':'11','font-weight':'600','text-anchor':'start'
      },'V = 0');
    }
    /* Vertical V-axis scale bar at left edge (-4, y, 0) - omitted in Top view where y is along line of sight */
    if(cam.pitch<Math.PI/2-0.08){
      const vTop=P([-4,H_SURF,0]),vBot=P([-4,-H_SURF,0]);
      el(refGroup,'line',{
        x1:vTop.x.toFixed(2),y1:vTop.y.toFixed(2),x2:vBot.x.toFixed(2),y2:vBot.y.toFixed(2),
        stroke:'#5c7f82','stroke-width':'1.2'
      });
      el(refGroup,'text',{
        x:(vTop.x-6).toFixed(1),y:(vTop.y+4).toFixed(1),
        fill:'#34555a','font-size':'10.5','text-anchor':'end'
      },'+'+fmtNum(vLim)+' V');
      el(refGroup,'text',{
        x:(vBot.x-6).toFixed(1),y:(vBot.y+4).toFixed(1),
        fill:'#34555a','font-size':'10.5','text-anchor':'end'
      },'−'+fmtNum(vLim)+' V');
    }
  }

  /* 4. 3D Potential surface y = h(V(x, z)) with finite exclusion & no flat plateau */
  const surfGroup=el(root,'g',{'data-ef3d-surface-layer':'true'});
  let clippedAny=false;
  let surfaceQuadCount=0;
  if(showSurface){
    const NX=32,NZ=16;
    const grid=[];
    for(let iz=0;iz<=NZ;iz++){
      const gz=-2+4*iz/NZ;
      const row=[];
      for(let ix=0;ix<=NX;ix++){
        const gx=-4+8*ix/NX;
        const nearCharge=minDistXZ(gx,gz,activeCharges)<R_EXCL_SURF;
        const res=M.electricField3D([gx,0,gz],rawCharges,K);
        const outRange=res.singular||!Number.isFinite(res.V)||Math.abs(res.V)>vLim;
        if(nearCharge||outRange){
          clippedAny=true;
          row.push({valid:false,gx,gz});
        }else{
          const wy=(res.V/vLim)*H_SURF;
          const proj=P([gx,wy,gz]);
          row.push({valid:Number.isFinite(proj.x)&&Number.isFinite(proj.y),gx,gz,V:res.V,wy,proj});
        }
      }
      grid.push(row);
    }
    const quads=[];
    for(let iz=0;iz<NZ;iz++){
      for(let ix=0;ix<NX;ix++){
        const a0=grid[iz][ix],a1=grid[iz][ix+1],a2=grid[iz+1][ix+1],a3=grid[iz+1][ix];
        if(!a0.valid||!a1.valid||!a2.valid||!a3.valid)continue;
        const avgDepth=(a0.proj.depth+a1.proj.depth+a2.proj.depth+a3.proj.depth)/4;
        const avgV=(a0.V+a1.V+a2.V+a3.V)/4;
        quads.push({
          depth:avgDepth,
          avgV,
          pts:`${a0.proj.x.toFixed(2)},${a0.proj.y.toFixed(2)} ${a1.proj.x.toFixed(2)},${a1.proj.y.toFixed(2)} ${a2.proj.x.toFixed(2)},${a2.proj.y.toFixed(2)} ${a3.proj.x.toFixed(2)},${a3.proj.y.toFixed(2)}`
        });
      }
    }
    for(const q of D.sortPainter(quads)){
      el(surfGroup,'polygon',{
        points:q.pts,
        fill:colorForV(q.avgV/vLim),
        'fill-opacity':'0.70',
        stroke:'#5b7e80',
        'stroke-width':'0.45',
        'stroke-opacity':'0.52',
        'data-ef3d-surface-quad':'true'
      });
      surfaceQuadCount++;
    }

    /* Combined-potential clipping contours where |V(x, z)| = vLim via radial bisection */
    const contourPolys=clipContourSegments(rawCharges,vLim,K);
    for(const poly of contourPolys){
      const ringPts=[];
      const ringY=poly.sgn>0?H_SURF:-H_SURF;
      for(const [rx,rz] of poly.points){
        const rp=P([rx,ringY,rz]);
        if(Number.isFinite(rp.x)&&Number.isFinite(rp.y))ringPts.push(`${rp.x.toFixed(2)},${rp.y.toFixed(2)}`);
      }
      if(ringPts.length>=3){
        el(surfGroup,'polyline',{
          points:ringPts.join(' '),
          fill:'none',
          stroke:poly.sgn>0?'#9a4b12':'#0e5c59',
          'stroke-width':'1.6',
          'stroke-dasharray':'4 3',
          'data-ef3d-excl-ring':'true'
        });
      }
    }

    /* Highlighted z = 0 axial potential slice matching 1D potential graph range & bisection */
    const axialGroup=el(surfGroup,'g',{'data-ef3d-axial-slice':'true'});
    const fnV=x=>M.electricField3D([x,0,0],rawCharges,K).V;
    function bisectX(xA,xB,target){
      let fa=fnV(xA)-target;
      for(let iter=0;iter<40;iter++){
        const m=(xA+xB)/2,fm=fnV(m)-target;
        if((fa>=0)===(fm>=0)){xA=m;fa=fm}else xB=m;
      }
      return (xA+xB)/2;
    }
    const bounds=[-4,...activeCharges.map(c=>c[0]).filter(x=>x>-4&&x<4).sort((u,v)=>u-v),4];
    for(let i=0;i<bounds.length-1;i++){
      const xStart=bounds[i],xEnd=bounds[i+1];
      if(xEnd-xStart<1e-6)continue;
      const eps=Math.min(1e-6,(xEnd-xStart)/1000);
      const lo=i===0?xStart:xStart+eps;
      const hi=i===bounds.length-2?xEnd:xEnd-eps;
      const steps=Math.max(48,Math.ceil((hi-lo)*36));
      let dStr='',prevX=lo,prevV=fnV(prevX),pen=false;
      const ptStr=(xv,vv)=>{
        const pr=P([xv,(vv/vLim)*H_SURF,0]);
        return `${pr.x.toFixed(2)} ${pr.y.toFixed(2)}`;
      };
      if(Number.isFinite(prevV)&&Math.abs(prevV)<=vLim){
        dStr='M'+ptStr(prevX,prevV);
        pen=true;
      }
      for(let k=1;k<=steps;k++){
        const xv=lo+(hi-lo)*k/steps;
        const vv=fnV(xv);
        const inside=Number.isFinite(vv)&&Math.abs(vv)<=vLim;
        const was=Number.isFinite(prevV)&&Math.abs(prevV)<=vLim;
        if(was&&inside){
          dStr+=(pen?'L':'M')+ptStr(xv,vv);
          pen=true;
        }else if(was&&!inside&&Number.isFinite(vv)){
          const t=Math.sign(vv)*vLim;
          dStr+='L'+ptStr(bisectX(prevX,xv,t),t);
          pen=false;
        }else if(!was&&inside&&Number.isFinite(prevV)){
          const t=Math.sign(prevV)*vLim;
          dStr+='M'+ptStr(bisectX(prevX,xv,t),t)+'L'+ptStr(xv,vv);
          pen=true;
        }else if(!was&&!inside&&Number.isFinite(prevV)&&Number.isFinite(vv)&&Math.sign(prevV)!==Math.sign(vv)){
          const t1=Math.sign(prevV)*vLim,t2=Math.sign(vv)*vLim;
          dStr+='M'+ptStr(bisectX(prevX,xv,t1),t1)+'L'+ptStr(bisectX(prevX,xv,t2),t2);
          pen=false;
        }
        prevX=xv;prevV=vv;
      }
      if(dStr){
        el(axialGroup,'path',{
          d:dStr,fill:'none',stroke:'#0e635f','stroke-width':'2.4','stroke-linejoin':'round'
        });
      }
    }
  }

  /* 5. Vertical charge stems, draggable 3D charge spheres, and 3D probe */
  const actorItems=[];
  const nearTogether=Math.abs(a-b)<0.35;
  for(const [id,posX,qVal,lbl,side] of [['a',a,q1,'Q₁',-1],['b',b,q2,'Q₂',1]]){
    const zVisual=nearTogether?side*0.26:0;
    const pBase=P([posX,Y_BASE,zVisual]);
    const pV0=P([posX,0,0]);
    actorItems.push({kind:'charge',depth:pBase.depth,id,posX,qVal,lbl,pBase,pV0});
  }
  const pProbeBase=P([p,Y_BASE,0]);
  const pProbeV0=P([p,0,0]);
  const probeInVRange=!probeRes.singular&&Number.isFinite(probeRes.V)&&Math.abs(probeRes.V)<=vLim;
  const pProbeSurf=probeInVRange?P([p,(probeRes.V/vLim)*H_SURF,0]):null;
  actorItems.push({kind:'probe',depth:pProbeBase.depth-0.05,pBase:pProbeBase,pV0:pProbeV0,pSurf:pProbeSurf});

  const actorGroup=el(root,'g',{'data-ef3d-actors':'true'});
  for(const item of D.sortPainter(actorItems)){
    if(item.kind==='charge'){
      if(showSurface&&Number.isFinite(item.pV0.x)&&Number.isFinite(item.pV0.y)){
        el(actorGroup,'line',{
          x1:item.pBase.x.toFixed(2),y1:item.pBase.y.toFixed(2),
          x2:item.pV0.x.toFixed(2),y2:item.pV0.y.toFixed(2),
          stroke:item.qVal>0?'#9a4b12':item.qVal<0?'#126664':'#52716f',
          'stroke-width':'1.4','stroke-dasharray':'3 3',opacity:'0.75',
          'pointer-events':'none'
        });
      }
      const g=el(actorGroup,'g',{
        'data-ef3d-charge':item.id,
        'data-ef3d-drag':item.id,
        'data-ef3d-x':item.posX.toFixed(2),
        style:'cursor:ew-resize'
      });
      el(g,'title',{},`${item.lbl} at x = ${fmtNum(item.posX)} m, q = ${fmtNum(item.qVal)} nC (drag along axis)`);
      el(g,'circle',{
        cx:item.pBase.x.toFixed(2),cy:item.pBase.y.toFixed(2),r:22,fill:'transparent'
      });
      const fillUrl=item.qVal>0?'url(#ef3dPos)':item.qVal<0?'url(#ef3dNeg)':'url(#ef3dNeu)';
      el(g,'circle',{
        cx:item.pBase.x.toFixed(2),cy:item.pBase.y.toFixed(2),r:14.5,
        fill:fillUrl,stroke:'#fff','stroke-width':'1.8'
      });
      el(g,'text',{
        x:item.pBase.x.toFixed(2),y:(item.pBase.y+5).toFixed(2),
        fill:'#fff','font-size':'12.5','font-weight':'700','text-anchor':'middle',
        'pointer-events':'none'
      },item.lbl);
    }else{
      const pg=el(actorGroup,'g',{
        'data-ef3d-probe':'true',
        'data-ef3d-x':p.toFixed(2)
      });
      if(showSurface&&item.pSurf){
        el(pg,'line',{
          x1:item.pBase.x.toFixed(2),y1:item.pBase.y.toFixed(2),
          x2:item.pSurf.x.toFixed(2),y2:item.pSurf.y.toFixed(2),
          stroke:'#b56b25','stroke-width':'1.7','stroke-dasharray':'4 3'
        });
        el(pg,'circle',{
          cx:item.pSurf.x.toFixed(2),cy:item.pSurf.y.toFixed(2),r:5.2,
          fill:'#b56b25',stroke:'#fff','stroke-width':'1.6',
          'data-ef3d-probe-v':'true'
        });
      }else if(showSurface){
        el(pg,'line',{
          x1:item.pBase.x.toFixed(2),y1:item.pBase.y.toFixed(2),
          x2:item.pV0.x.toFixed(2),y2:item.pV0.y.toFixed(2),
          stroke:'#b56b25','stroke-width':'1.3','stroke-dasharray':'3 3',opacity:'0.65'
        });
      }

      /* Probe physical E arrow on base plane - omitted strictly at zero / singularity */
      if(!probeRes.singular&&!probeRes.zeroSource&&Number.isFinite(probeRes.Emag)&&probeRes.Emag>0){
        const ux=probeRes.E[0]/probeRes.Emag;
        const uz=probeRes.E[2]/probeRes.Emag;
        const ratio=probeRes.Emag/eLim;
        const arrowLen=0.55+0.65*Math.min(1,Math.log1p(ratio*3)/Math.log(4));
        const pTip=P([p+arrowLen*ux,Y_BASE,arrowLen*uz]);
        drawArrow2D(pg,item.pBase.x,item.pBase.y,pTip.x,pTip.y,'#b56b25',3.2,10,{
          'data-ef3d-probe-e':'true',
          'data-ef3d-ex':probeRes.E[0].toPrecision(6),
          'data-ef3d-ez':probeRes.E[2].toPrecision(6)
        });
      }

      el(pg,'circle',{
        cx:item.pBase.x.toFixed(2),cy:item.pBase.y.toFixed(2),r:6.2,
        fill:'#b56b25',stroke:'#fff','stroke-width':'2'
      });
    }
  }

  /* 6. Coordinated HUD chips (Stage 14B: never overlap or truncate complete scientific readouts) */
  const presetLabel=PRESETS[preset]?.label||'Custom orbit';
  const leftText=`${presetLabel} · V range: ±${fmtNum(vLim)} V`+(showSurface&&clippedAny?' (clipped near charge)':'');
  let rightText;
  let rightTone='#173b40';
  if(probeRes.zeroSource){
    rightText='No net source charge: V = 0 V, E = 0 N/C';
    rightTone='#3d5b60';
  }else if(probeRes.singular){
    rightText='Probe at nonzero charge: V and E undefined';
    rightTone='#92521d';
  }else if(probeRes.Emag===0){
    rightText=`Probe: V = ${fmtNum(probeRes.V)} V · E = 0 N/C (fields cancel)`;
    rightTone='#126664';
  }else{
    rightText=`Probe: V = ${fmtNum(probeRes.V)} V · Eₓ = ${fmtNum(probeRes.E[0])} N/C`;
    rightTone='#173b40';
  }
  const leftEst=D.estimateLabelBox(leftText,{fontSize:11.5,fontWeight:600,padX:10,padY:4});
  const rightEst=D.estimateLabelBox(rightText,{fontSize:11.5,fontWeight:600,padX:10,padY:4});
  const lw=Math.min(696,Math.max(210,leftEst.width));
  const rw=Math.min(696,Math.max(210,rightEst.width));
  const stackRight=(lw+rw+12)>696;
  const rightY=stackRight?38:10;
  el(root,'rect',{x:12,y:10,width:lw.toFixed(1),height:24,rx:6,fill:'#ffffff','fill-opacity':'0.92',stroke:'#bfd4d0','data-ef3d-hud-left-box':'true'});
  el(root,'text',{x:22,y:26,fill:'#173b40','font-size':'11.5','font-weight':'600','data-ef3d-hud-left':'true'},leftText);
  el(root,'rect',{x:(708-rw).toFixed(1),y:rightY,width:rw.toFixed(1),height:24,rx:6,fill:'#ffffff','fill-opacity':'0.92',stroke:'#bfd4d0','data-ef3d-hud-right-box':'true'});
  el(root,'text',{x:698,y:rightY+16,fill:rightTone,'font-size':'11.5','font-weight':'600','text-anchor':'end','data-ef3d-hud-right':'true'},rightText);

  el(root,'text',{x:14,y:380,fill:'#3b5b60','font-size':'11'},'Surface above: V(x, z) · Base plane below: physical E vectors · Orange: probe');

  root.setAttribute('data-ef3d-surface-quads',String(surfaceQuadCount));
  root.setAttribute('data-ef3d-field-arrows',String(fieldArrowCount));
  root.setAttribute('data-ef3d-clipped',String(clippedAny));
  root.setAttribute('data-ef3d-hud-stacked',String(stackRight));
}

const api=Object.freeze({
  PRESETS,
  Y_BASE,
  H_SURF,
  R_EXCL_SURF,
  R_EXCL_FIELD,
  buildCamera,
  clipContourSegments,
  screenDeltaToWorldDX,
  render
});

if(typeof window!=='undefined')window.OSCElectricField3D=api;
if(typeof globalThis!=='undefined')globalThis.OSCElectricField3D=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
