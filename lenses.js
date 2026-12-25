const $=window.OSCUtils.$,n=window.OSCUtils.number,c=$('plot').getContext('2d');const {line,circle,arrow}=window.OSCCanvas.create(c);
const narrowBench=matchMedia('(max-width: 500px)');
const PALETTE={ray1:'#c2410c',ray2:'#0b5fa5',ray3:'#6957a5',object:'#173b40',image:'#9d174d'};
function txt(x,y,value,color='#173b40',sizeOverride=null){c.fillStyle=color;c.font=(sizeOverride||(narrowBench.matches?26:14))+'px system-ui';c.fillText(value,x,y)}
function clipSegment(x1,y1,x2,y2,left,top,right,bottom){
  let t0=0,t1=1,dx=x2-x1,dy=y2-y1;
  const checks=[[-dx,x1-left],[dx,right-x1],[-dy,y1-top],[dy,bottom-y1]];
  for(const [p,q] of checks){
    if(Math.abs(p)<1e-12){if(q<0)return null;}
    else{
      const r=q/p;
      if(p<0){if(r>t1)return null;if(r>t0)t0=r;}
      else{if(r<t0)return null;if(r<t1)t1=r;}
    }
  }
  return {x1:x1+t0*dx,y1:y1+t0*dy,x2:x1+t1*dx,y2:y1+t1*dy,t0,t1};
}
function drawArrowHead(x,y,ang,color,len=11,halfW=4.8){
  c.save();
  c.fillStyle=color;
  c.beginPath();
  c.moveTo(x+Math.cos(ang)*(len*0.55),y+Math.sin(ang)*(len*0.55));
  c.lineTo(x-Math.cos(ang)*(len*0.45)-Math.sin(ang)*halfW,y-Math.sin(ang)*(len*0.45)+Math.cos(ang)*halfW);
  c.lineTo(x-Math.cos(ang)*(len*0.45)+Math.sin(ang)*halfW,y-Math.sin(ang)*(len*0.45)-Math.cos(ang)*halfW);
  c.closePath();
  c.fill();
  c.restore();
}
function drawDashedArrow(x1,y1,x2,y2,color){
  const ang=Math.atan2(y2-y1,x2-x1),len=Math.hypot(x2-x1,y2-y1);
  const headLen=Math.min(11,len*0.35);
  c.save();
  c.strokeStyle=color;c.lineWidth=2.6;c.setLineDash([6,4]);
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2-Math.cos(ang)*headLen*0.7,y2-Math.sin(ang)*headLen*0.7);c.stroke();
  c.setLineDash([]);
  c.fillStyle=color;
  c.beginPath();
  c.moveTo(x2,y2);
  c.lineTo(x2-Math.cos(ang-0.42)*headLen,y2-Math.sin(ang-0.42)*headLen);
  c.lineTo(x2-Math.cos(ang+0.42)*headLen,y2-Math.sin(ang+0.42)*headLen);
  c.closePath();c.fill();
  c.restore();
}
function drawRayBadge(x,y,num,color){
  const r=narrowBench.matches?13:10;
  c.save();
  c.fillStyle='#ffffff';
  c.strokeStyle=color;
  c.lineWidth=2;
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle=color;
  c.font='700 '+(narrowBench.matches?16:12)+'px system-ui';
  c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(num),x,y+0.5);
  c.restore();
  return {x,y,r,num,color};
}
function bind(){document.querySelectorAll('input,select').forEach(e=>{e.addEventListener('input',update);e.addEventListener('change',update)});update()}
function show(id,unit){$(id+'o').textContent=n(id)+' '+unit}
function update(){
  syncZoom();
  c.clearRect(0,0,1000,600);
  show('f','cm');show('d','cm');
  let f=n('f')*n('kind'),u=n('d'),v=u===f?Infinity:f*u/(u-f),m=-v/u,range=n('range'),step=range/8,scale=450/range,X=x=>500+x*scale,Y=y=>290-y*scale,left=50,right=950,top=40,bottom=540,ymax=(290-top)/scale;
  const dbg={f,u,v:Number.isFinite(v)?v:'Infinity',m:Number.isFinite(m)?m:'Infinity',palette:PALETTE,realRays:[],virtualExtensions:[],rayTags:[],imageDrawn:false,imageKind:null,imageLabel:null,infinityBanner:false};
  c.fillStyle='#eef5f4';c.fillRect(0,0,1000,600);c.font='14px system-ui';
  for(let i=-8;i<=8;i++){let x=i*step;line(X(x),top,X(x),bottom,'#cbded9',1);if(i!==0&&(!narrowBench.matches||i%2===0))txt(X(x)-(narrowBench.matches?26:14),565,String(x))}
  for(let j=-Math.floor(ymax/step);j<=Math.floor(ymax/step);j++){let y=j*step;line(left,Y(y),right,Y(y),'#cbded9',1);if(!narrowBench.matches||j%2===0)txt(8,Y(y)+4,String(y))}
  line(left,Y(0),right,Y(0),'#245b60',1.5);line(X(0),top,X(0),bottom,'#789b96',1.5);
  txt(485,565,'0');txt(narrowBench.matches?339:420,narrowBench.matches?594:589,'Horizontal position (cm)');txt(8,23,'Height (cm)');
  let lh=Math.min(100,Math.max(30,12*scale)),cx=X(0),cy=Y(0);
  c.strokeStyle='#147d78';c.fillStyle='#acd6d9';c.lineWidth=2.5;c.beginPath();
  if(f>0){c.moveTo(cx,cy-lh);c.quadraticCurveTo(cx+24,cy,cx,cy+lh);c.quadraticCurveTo(cx-24,cy,cx,cy-lh)}
  else{c.moveTo(cx-13,cy-lh);c.lineTo(cx+13,cy-lh);c.quadraticCurveTo(cx+2,cy,cx+13,cy+lh);c.lineTo(cx-13,cy+lh);c.quadraticCurveTo(cx-2,cy,cx-13,cy-lh)}
  c.closePath();c.fill();c.stroke();
  for(let a of [-Math.abs(f),Math.abs(f)]){circle(X(a),cy,4,'#173b40');txt(X(a)-5,cy+(narrowBench.matches?26:19),'F')}
  arrow(X(-u),cy,X(-u),Y(5),PALETTE.object);
  txt(narrowBench.matches?Math.max(8,X(-u)-24):X(-u)-20,Y(5)-(narrowBench.matches?14:10),'Object',PALETTE.object);

  c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
  const drawRealRay=(x1,y1,x2,y2,color,rayId,segKind,arrowFrac=0.48)=>{
    c.save();c.setLineDash([]);line(x1,y1,x2,y2,color,2.3);c.restore();
    const cl=clipSegment(x1,y1,x2,y2,left+8,top+8,right-8,bottom-8);
    let ax=null,ay=null,hasArrow=false;
    if(cl&&Math.hypot(cl.x2-cl.x1,cl.y2-cl.y1)>=16){
      ax=cl.x1+(cl.x2-cl.x1)*arrowFrac;
      ay=cl.y1+(cl.y2-cl.y1)*arrowFrac;
      drawArrowHead(ax,ay,Math.atan2(y2-y1,x2-x1),color,narrowBench.matches?13:11,narrowBench.matches?5.5:4.6);
      hasArrow=true;
    }
    dbg.realRays.push({rayId,segKind,color,x1,y1,x2,y2,dx:x2-x1,dy:y2-y1,arrowX:ax,arrowY:ay,hasArrow});
    return cl;
  };
  const drawVirtualExt=(x1,y1,x2,y2,color,rayId,extKind)=>{
    c.save();c.globalAlpha=0.82;c.setLineDash([6,5]);line(x1,y1,x2,y2,color,1.6);c.setLineDash([]);c.restore();
    dbg.virtualExtensions.push({rayId,extKind,color,x1,y1,x2,y2,hasArrow:false});
  };
  const placeTagOnClip=(cl,num,color,frac)=>{
    if(!cl||Math.hypot(cl.x2-cl.x1,cl.y2-cl.y1)<36)return;
    const tx=Math.max(left+18,Math.min(right-18,cl.x1+(cl.x2-cl.x1)*frac));
    const ty=Math.max(top+18,Math.min(bottom-18,cl.y1+(cl.y2-cl.y1)*frac));
    dbg.rayTags.push(drawRayBadge(tx,ty,num,color));
  };

  let objTop=Y(5),show3=$('showThirdRay')&&$('showThirdRay').checked;
  // Ray 1: parallel to axis, then through F (or diverging from F)
  drawRealRay(X(-u),objTop,cx,objTop,PALETTE.ray1,1,'incident',0.50);
  const r1Out=drawRealRay(cx,objTop,right,Y(5-5*range/f),PALETTE.ray1,1,'outgoing',0.42);
  // Ray 2: straight through optical centre (0,0)
  drawRealRay(X(-u),objTop,cx,cy,PALETTE.ray2,2,'incident',0.50);
  const r2Out=drawRealRay(cx,cy,right,Y(-5*range/u),PALETTE.ray2,2,'outgoing',0.45);
  // Ray 3: through focal point, then parallel to axis
  let r3Out=null;
  if(show3&&Number.isFinite(v)){
    let y3=Y(5*m);
    if(f>0){
      if(u>f){
        drawRealRay(X(-u),objTop,cx,y3,PALETTE.ray3,3,'incident',0.50);
        r3Out=drawRealRay(cx,y3,right,y3,PALETTE.ray3,3,'outgoing',0.42);
      }else{
        drawVirtualExt(X(-f),cy,X(-u),objTop,PALETTE.ray3,3,'focal-alignment');
        drawRealRay(X(-u),objTop,cx,y3,PALETTE.ray3,3,'incident',0.50);
        r3Out=drawRealRay(cx,y3,right,y3,PALETTE.ray3,3,'outgoing',0.42);
      }
    }else{
      drawRealRay(X(-u),objTop,cx,y3,PALETTE.ray3,3,'incident',0.50);
      drawVirtualExt(cx,y3,X(-f),cy,PALETTE.ray3,3,'focal-alignment');
      r3Out=drawRealRay(cx,y3,right,y3,PALETTE.ray3,3,'outgoing',0.42);
    }
  }
  // Virtual backward extensions (dashed, strictly NO arrowheads)
  if(Number.isFinite(v)&&v<0){
    if(f<0){
      drawVirtualExt(cx,objTop,X(f),cy,PALETTE.ray1,1,'back-extension');
    }else{
      drawVirtualExt(cx,objTop,X(v),Y(5*m),PALETTE.ray1,1,'back-extension');
    }
    drawVirtualExt(cx,cy,X(v),Y(5*m),PALETTE.ray2,2,'back-extension');
    if(show3){
      drawVirtualExt(cx,Y(5*m),X(v),Y(5*m),PALETTE.ray3,3,'back-extension');
    }
  }

  // Non-colour numeric ray identifiers placed on outgoing real segments (staggered to avoid collisions)
  placeTagOnClip(r1Out,1,PALETTE.ray1,0.72);
  placeTagOnClip(r2Out,2,PALETTE.ray2,0.84);
  if(r3Out)placeTagOnClip(r3Out,3,PALETTE.ray3,0.60);

  if(Number.isFinite(v)){
    if(Math.abs(v)<=range&&Math.abs(5*m)<=ymax){
      const isVirtual=v<0;
      if(isVirtual)drawDashedArrow(X(v),cy,X(v),Y(5*m),PALETTE.image);
      else arrow(X(v),cy,X(v),Y(5*m),PALETTE.image);
      const imgLabel=isVirtual?'Image (virtual)':'Image (real)';
      const fSize=narrowBench.matches?22:14;
      c.font='700 '+fSize+'px system-ui';
      const tw=c.measureText(imgLabel).width;
      const placeBelowAxis=isVirtual&&f<0;
      const lx=placeBelowAxis
        ?Math.max(left+8,Math.min(cx-tw-16,X(v)-tw/2))
        :Math.max(left+8,Math.min(right-tw-8,X(v)+(isVirtual?-tw-10:10)));
      const rawLy=placeBelowAxis
        ?cy+(narrowBench.matches?56:42)
        :Y(5*m)+(m<0?(narrowBench.matches?26:19):-10);
      const ly=Math.max(top+fSize+4,Math.min(bottom-8,rawLy));
      c.save();c.fillStyle='rgba(238,245,244,0.88)';c.fillRect(lx-3,ly-fSize+1,tw+6,fSize+4);c.restore();
      txt(lx,ly,imgLabel,PALETTE.image,fSize);
      dbg.imageDrawn=true;dbg.imageKind=isVirtual?'virtual':'real';dbg.imageLabel=imgLabel;
    }
  }else{
    // u === f: parallel outgoing rays, image at infinity (no finite image arrow)
    const msg='Parallel outgoing rays: image at infinity';
    const fSize=narrowBench.matches?19:14;
    c.save();
    c.font='700 '+fSize+'px system-ui';
    const tw=c.measureText(msg).width;
    const bx=Math.min(right-tw-24,cx+24),by=top+14,bw=tw+18,bh=fSize+14;
    c.fillStyle='rgba(255,255,255,0.94)';c.strokeStyle='#245b60';c.lineWidth=1.5;
    c.beginPath();c.roundRect(bx,by,bw,bh,6);c.fill();c.stroke();
    c.fillStyle='#173b40';c.fillText(msg,bx+9,by+fSize+4);
    c.restore();
    dbg.infinityBanner=true;
  }
  c.restore();
  window.__lensDebug=dbg;
  let off=Number.isFinite(v)&&(Math.abs(v)>range||Math.abs(5*m)>ymax);
  $('result').textContent=Number.isFinite(v)?'Image distance: '+v.toFixed(2)+' cm · Magnification: '+m.toFixed(2)+' · Image height: '+(5*m).toFixed(2)+' cm · '+(v>0?'Real':'Virtual')+(off?' · Image outside view; zoom out.':''):'Image at infinity (parallel outgoing rays)';
}
const zoomRanges=[40,80,160,400];function syncZoom(){let i=zoomRanges.indexOf(n('range'));$('rangeLabel').textContent='±'+n('range')+' cm';$('zoomIn').disabled=i<=0;$('zoomOut').disabled=i>=zoomRanges.length-1}function zoom(d){let i=zoomRanges.indexOf(n('range'));$('range').value=zoomRanges[Math.max(0,Math.min(zoomRanges.length-1,i+d))];update()}$('zoomIn').onclick=()=>zoom(-1);$('zoomOut').onclick=()=>zoom(1);narrowBench.addEventListener('change',update);bind()