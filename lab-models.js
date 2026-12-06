/* Pure scientific models; units and formulas retained from laboratory pages. */
(()=>{
function resistance(kind,r,light,temp){return kind==='ldr'?10*(100/light)**.7:kind==='ntc'?10*Math.exp(3950*(1/(temp+273.15)-1/298.15)):r}
function model(f,R,L,C,V,kind){let omega=2*Math.PI*f,XL=kind.includes('L')?omega*L:0,XC=kind.includes('C')?1/(omega*C):0,Z=Math.hypot(R,XL-XC),I=V/Z,phi=Math.atan2(XL-XC,R);return {omega,XL,XC,Z,I,phi,VR:I*R,VL:I*XL,VC:I*XC,f0:1/(2*Math.PI*Math.sqrt(L*C)),P:I*I*R}}
function slitIntensity(y,d,a,l,L){let q=Math.sin(Math.atan(y/1000/L)),b=Math.PI*a*q/l;return (Math.abs(b)<1e-9?1:Math.sin(b)/b)**2*Math.cos(Math.PI*d*q/l)**2}
function bridge(amplitude,phase){let v=amplitude*Math.sin(phase*Math.PI/180),out=Math.max(0,Math.abs(v)-1.4),pos=v>1.4,neg=v< -1.4;return {v,out,pos,neg}}
window.OSCModels=Object.freeze({resistance,acRlc:model,slitIntensity,bridge});
})();
