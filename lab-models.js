/* Pure scientific models; units and formulas retained from laboratory pages. */
(()=>{
function resistance(kind,r,light,temp){return kind==='ldr'?10*(100/light)**.7:kind==='ntc'?10*Math.exp(3950*(1/(temp+273.15)-1/298.15)):r}
function model(f,R,L,C,V,kind){let omega=2*Math.PI*f,XL=kind.includes('L')?omega*L:0,XC=kind.includes('C')?1/(omega*C):0,Z=Math.hypot(R,XL-XC),I=V/Z,phi=Math.atan2(XL-XC,R);return {omega,XL,XC,Z,I,phi,VR:I*R,VL:I*XL,VC:I*XC,f0:1/(2*Math.PI*Math.sqrt(L*C)),P:I*I*R}}
function slitIntensity(y,d,a,l,L){let q=Math.sin(Math.atan(y/1000/L)),b=Math.PI*a*q/l;return (Math.abs(b)<1e-9?1:Math.sin(b)/b)**2*Math.cos(Math.PI*d*q/l)**2}
function bridge(amplitude,phase){let v=amplitude*Math.sin(phase*Math.PI/180),out=Math.max(0,Math.abs(v)-1.4),pos=v>1.4,neg=v< -1.4;return {v,out,pos,neg}}
function collision1D(a,b,u,v,e){let p=a*u+b*v;return {a,b,u,v,x:(p-b*e*(u-v))/(a+b),y:(p+a*e*(u-v))/(a+b),p}}
function collision2D(m,M,u,a){let c=Math.cos(a),s=Math.sin(a),J=2*m*M/(m+M)*u*c;return {m,M,u,a,vx:u-J*c/m,vy:-J*s/m,wx:J*c/M,wy:J*s/M}}
function dragAcceleration(v,drag,g,k){return -g-(drag?k*v*Math.abs(v):0)}
function dragStep(h,v,dt,drag,g,k){let accel=v=>dragAcceleration(v,drag,g,k);let a1=accel(v),v2=v+a1*dt/2,a2=accel(v2),v3=v+a2*dt/2,a3=accel(v3),v4=v+a3*dt,a4=accel(v4);return [h+dt*(v+2*v2+2*v3+v4)/6,v+dt*(a1+2*a2+2*a3+a4)/6]}
function projectile(s,a){let t=a*Math.PI/180,g=9.81,T=2*s*Math.sin(t)/g,R=s*Math.cos(t)*T,H=(s*Math.sin(t))**2/(2*g);return {t,g,T,R,H}}
function mechanicalEnergy(m,H,s,g){let h=H*(1-s),E=m*g*H,U=m*g*h,K=E-U;return {h,E,U,K}}
window.OSCModels=Object.freeze({resistance,acRlc:model,slitIntensity,bridge,collision1D,collision2D,dragAcceleration,dragStep,projectile,mechanicalEnergy});
})();
