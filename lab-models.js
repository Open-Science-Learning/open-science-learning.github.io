/* Pure scientific models; units and formulas retained from laboratory pages. */
(()=>{
function resistance(kind,r,light,temp){return kind==='ldr'?10*(100/light)**.7:kind==='ntc'?10*Math.exp(3950*(1/(temp+273.15)-1/298.15)):r}
function model(f,R,L,C,V,kind){let omega=2*Math.PI*f,hasR=kind.includes('R'),Reff=hasR?R:0,XL=kind.includes('L')?omega*L:0,XC=kind.includes('C')?1/(omega*C):0,Z=Math.hypot(Reff,XL-XC),I=V/Z,phi=Math.atan2(XL-XC,Reff),pf=Reff/Z;return {omega,Reff,XL,XC,Z,I,phi,pf,VR:I*Reff,VL:I*XL,VC:I*XC,f0:1/(2*Math.PI*Math.sqrt(L*C)),P:I*I*Reff}}
function acRlcInstantaneous(m,tSec,V,kind){let hasR=kind.includes('R'),hasL=kind.includes('L'),hasC=kind.includes('C'),wt=m.omega*tSec,theta=wt-m.phi,vs=Math.SQRT2*V*Math.sin(wt),i=Math.SQRT2*m.I*Math.sin(theta),vR=hasR?Math.SQRT2*m.VR*Math.sin(theta):0,vL=hasL?Math.SQRT2*m.VL*Math.cos(theta):0,vC=hasC?-Math.SQRT2*m.VC*Math.cos(theta):0;return {tSec,vs,i,vR,vL,vC,kvlSum:vR+vL+vC}}
function slitIntensity(y,d,a,l,L){let q=Math.sin(Math.atan(y/1000/L)),b=Math.PI*a*q/l;return (Math.abs(b)<1e-9?1:Math.sin(b)/b)**2*Math.cos(Math.PI*d*q/l)**2}
function bridge(amplitude,phase,forwardDrop=1.4){let v=amplitude*Math.sin(phase*Math.PI/180);if(Math.abs(v)<1e-12)v=0;let d=Math.max(0,Number(forwardDrop)||0),out=Math.max(0,Math.abs(v)-d),pos=v>d,neg=v<-d;return {v,out,pos,neg}}
function collision1D(a,b,u,v,e){let p=a*u+b*v;return {a,b,u,v,x:(p-b*e*(u-v))/(a+b),y:(p+a*e*(u-v))/(a+b),p}}
function collision2D(m,M,u,a){let c=Math.cos(a),s=Math.sin(a),J=2*m*M/(m+M)*u*c;return {m,M,u,a,vx:u-J*c/m,vy:-J*s/m,wx:J*c/M,wy:J*s/M}}
function dragAcceleration(v,drag,g,k){return -g-(drag?k*v*Math.abs(v):0)}
function dragStep(h,v,dt,drag,g,k){let accel=v=>dragAcceleration(v,drag,g,k);let a1=accel(v),v2=v+a1*dt/2,a2=accel(v2),v3=v+a2*dt/2,a3=accel(v3),v4=v+a3*dt,a4=accel(v4);return [h+dt*(v+2*v2+2*v3+v4)/6,v+dt*(a1+2*a2+2*a3+a4)/6]}
function projectile(s,a){let t=a*Math.PI/180,g=9.81,T=2*s*Math.sin(t)/g,R=s*Math.cos(t)*T,H=(s*Math.sin(t))**2/(2*g);return {t,g,T,R,H}}
function mechanicalEnergy(m,H,s,g){let h=H*(1-s),E=m*g*H,U=m*g*h,K=E-U;return {h,E,U,K}}
function dampedDisplacement(t,z,f){let w=2*Math.PI*f;if(Math.abs(z-1)<1e-6)return Math.exp(-w*t)*(1+w*t);if(z<1){let a=w*Math.sqrt(1-z*z);return Math.exp(-z*w*t)*(Math.cos(a*t)+z*w/a*Math.sin(a*t))}let a=w*Math.sqrt(z*z-1),r1=-z*w+a,r2=-z*w-a;return (-r2*Math.exp(r1*t)+r1*Math.exp(r2*t))/(r1-r2)}
function drivenAmplitude(q,f0,z){return 1/Math.hypot(1-(q/f0)**2,2*z*q/f0)}
function drivenLag(f,f0,z){return Math.atan2(2*z*f/f0,1-(f/f0)**2)}
function pendulumPeriod(L,g){return 2*Math.PI*Math.sqrt(L/g)}
function standingSamples(L,v,w,leftFree,rightFree){let kr=w/v,ki=-.035*kr;function cs(x){return [Math.cos(kr*x)*Math.cosh(ki*x),-Math.sin(kr*x)*Math.sinh(ki*x)]}function sn(x){return [Math.sin(kr*x)*Math.cosh(ki*x),Math.cos(kr*x)*Math.sinh(ki*x)]}function div(a,b){let den=b[0]**2+b[1]**2;return [(a[0]*b[0]+a[1]*b[1])/den,(a[1]*b[0]-a[0]*b[1])/den]}function mul(a,b){return [a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]]}let den=leftFree?(rightFree?sn(L):cs(L)):(rightFree?cs(L):sn(L)),A=leftFree?.005:.006,C=div([A,0],den);if(leftFree)C=div(C,rightFree?[kr,ki]:[-kr,-ki]);return Array.from({length:321},(_,i)=>{let x=L*i/320,u=L-x,em=0.5*Math.exp(-ki*u),ep=0.5*Math.exp(ki*u),cu=Math.cos(kr*u),su=Math.sin(kr*u),fn=rightFree?[em*cu,em*su]:[em*su,-em*cu],bn=rightFree?[ep*cu,-ep*su]:[ep*su,ep*cu],fwd=mul(C,fn),bwd=mul(C,bn);return {x,re:fwd[0]+bwd[0],im:fwd[1]+bwd[1],fwdRe:fwd[0],fwdIm:fwd[1],bwdRe:bwd[0],bwdIm:bwd[1]}});}
function travelingWave(x,lambda,phase){return .5*Math.sin(2*Math.PI*(x/lambda-phase))}
function acousticCoefficients(z1,z2){let R=((z2-z1)/(z2+z1))**2,T=4*z1*z2/(z1+z2)**2;return {R,T}}
function diffractionOrders(d,l){let N=Math.floor(d/l+1e-10),out=[];for(let m=-N;m<=N;m++){let q=m*l/d,theta=Math.asin(Math.max(-1,Math.min(1,q)));out.push({m,theta,deg:theta*180/Math.PI})}return out}
function gratingEnvelope(a,theta,lambda){if(!(a>0)||!(lambda>0)||!Number.isFinite(theta))return NaN;const beta=Math.PI*a*Math.sin(theta)/lambda;if(Math.abs(beta)<1e-8)return 1-(beta*beta)/3;const s=Math.sin(beta)/beta;return s*s}
function rcTau(r,c){return r*c/1000}
function rcVoltage(vc,target,dt,tau){return target+(vc-target)*Math.exp(-dt/tau)}
function electricValue(x,c,field,K){let z=0;for(let [p,q] of c){let d=x-p;if(Math.abs(d)<1e-10)return NaN;z+=K*(q*1e-9)*(field?Math.sign(d)/(d*d):1/Math.abs(d))}return z}
function electricField3D(pos,charges,K=8.9875517923e9){const merged=[];for(const c of charges){const px=c[0],py=c[1],pz=c[2],q=c[3];let hit=null;for(const m of merged){if(m[0]===px&&m[1]===py&&m[2]===pz){hit=m;break}}if(hit)hit[3]+=q;else merged.push([px,py,pz,q])}const active=merged.filter(m=>m[3]!==0);if(!active.length)return {V:0,E:[0,0,0],Emag:0,singular:false,zeroSource:true};let V=0,Ex=0,Ey=0,Ez=0;for(const [px,py,pz,q] of active){const dx=pos[0]-px,dy=pos[1]-py,dz=pos[2]-pz,r2=dx*dx+dy*dy+dz*dz,r=Math.sqrt(r2);if(r<1e-10)return {V:NaN,E:[NaN,NaN,NaN],Emag:NaN,singular:true,zeroSource:false};const kq=K*(q*1e-9),invR3=kq/(r2*r);V+=kq/r;Ex+=invR3*dx;Ey+=invR3*dy;Ez+=invR3*dz}return {V,E:[Ex,Ey,Ez],Emag:Math.hypot(Ex,Ey,Ez),singular:false,zeroSource:false}}
function inducedVoltage(turns,strength,p,v){return turns*strength/1000*p/.25*Math.exp(-p*p/.5)*v}
function inductionValues(turns,strength,p,v){const phi0=1e-3,sigma=0.5,sigma2=sigma*sigma,flux=strength*phi0*Math.exp(-(p*p)/(2*sigma2)),totalFlux=turns*flux,zeroCause=v===0?'stationary':p===0?'flux-peak':null,dFluxDt=zeroCause?0:-(p*v/sigma2)*flux,emf=zeroCause?0:inducedVoltage(turns,strength,p,v),lenzDir=emf===0?0:(emf>0?-1:1);return {turns,strength,p,v,phi0,sigma,flux,totalFlux,dFluxDt,emf,lenzDir,zeroCause}}
function magneticValues(B,I,L,a){let F=B*I*L*Math.sin(a*Math.PI/180);if(Math.abs(F)<1e-12)F=0;return {B,I,L,a,F,mass:250+1000*F/9.81}}
function polarization(a,b,m,third,linear){const rad=a=>a*Math.PI/180,cos2=a=>Math.abs(Math.cos(rad(a)))<1e-12?0:Math.cos(rad(a))**2;let first=linear?cos2(a):.5,mid=third?first*cos2(m-a):first,out=mid*cos2(b-(third?m:a));return {first,mid,out}}
function rmsSpeed(T,M){return Math.sqrt(3*8.314*T/(M/1000))}
function potentiometer(v,e,x){let d=v*x/100-e,I=d*100;return {d,I}}
function adiabaticTemperature(T,V,next){return T*(V/next)**(2/3)}
function hubbleValues(H,d,peculiarVelocity=0){const c=299792.458,haRest=656.47,v=H*d,z=v/c,lambda=haRest*(1+z),vMeasured=v+peculiarVelocity,zMeasured=vMeasured/c,lambdaMeasured=haRest*(1+zMeasured);return {H,d,v,z,lambda,peculiarVelocity,vMeasured,zMeasured,lambdaMeasured,c,haRest}}
function hubbleOlsSlope(points){let sdv=0,sdd=0;for(const [di,vi] of points){sdv+=di*vi;sdd+=di*di}return sdd>0?sdv/sdd:0}
window.OSCModels=Object.freeze({resistance,acRlc:model,acRlcInstantaneous,slitIntensity,bridge,collision1D,collision2D,dragAcceleration,dragStep,projectile,mechanicalEnergy,dampedDisplacement,drivenAmplitude,drivenLag,pendulumPeriod,standingSamples,travelingWave,acousticCoefficients,diffractionOrders,gratingEnvelope,rcTau,rcVoltage,electricValue,electricField3D,inducedVoltage,inductionValues,magneticValues,polarization,rmsSpeed,potentiometer,adiabaticTemperature,hubbleValues,hubbleOlsSlope});
})();
