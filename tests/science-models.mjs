import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {performance} from 'node:perf_hooks';
const window={};
runInNewContext(readFileSync(new URL('../lab-models.js',import.meta.url),'utf8'),{window},{filename:'lab-models.js'});
function checkModels(window){
const q=window.OSCModels;let count=0;
const near=(x,y,label)=>{if(!Number.isFinite(x)||Math.abs(x-y)>1e-9*Math.max(1,Math.abs(y)))throw Error(label+': '+x+' expected '+y);count++};
for(let i=1;i<=20;i++){
 const a=i,b=i+2,u=3,v=-2,e=i/20,z=q.collision1D(a,b,u,v,e);
 near(a*z.x+b*z.y,a*u+b*v,'1D momentum');near(z.y-z.x,e*(u-v),'restitution');
 const p=q.collision2D(a,b,u,i/30);
 near(a*p.vx+b*p.wx,a*u,'2D x momentum');near(a*p.vy+b*p.wy,0,'2D y momentum');near(a*(p.vx**2+p.vy**2)+b*(p.wx**2+p.wy**2),a*u*u,'elastic energy');
 const [h,vv]=q.dragStep(10,i,.1,false,9.81,.2);near(h,10+i*.1-.5*9.81*.01,'ballistic height');near(vv,i-.981,'ballistic velocity');near(q.dragAcceleration(-i,true,9.81,.2),-9.81+.2*i*i,'drag sign');
 const x=q.projectile(i,45);near(x.R,i*i/9.81,'range');near(x.H,i*i/(4*9.81),'peak');
 const y=q.mechanicalEnergy(a,10,e,9.81);near(y.U+y.K,a*9.81*10,'total energy');near(y.K,a*9.81*10*e,'kinetic energy');
}
if(count!==240)throw Error('Mechanics count');
for(let i=1;i<=20;i++){
 const f=i/10,z=i/20,t=i/20;
 near(q.dampedDisplacement(t,0,f),Math.cos(2*Math.PI*f*t),'undamped');near(q.dampedDisplacement(0,z,f),1,'initial displacement');near(q.dampedDisplacement(0,2+z,f),1,'overdamped initial');
 near(q.drivenAmplitude(f,f,z),1/(2*z),'resonance amplitude');near(q.drivenLag(f,f,z),Math.PI/2,'resonance lag');near(q.pendulumPeriod(4*i,9.81)/q.pendulumPeriod(i,9.81),2,'pendulum scaling');near(q.travelingWave(i+2,2,.3),q.travelingWave(i,2,.3),'periodicity');
 const a=q.acousticCoefficients(i,2*i);near(a.R,1/9,'reflection');near(a.T,8/9,'transmission');near(a.R+a.T,1,'acoustic conservation');
 const o=q.diffractionOrders(2*i,i);near(o.length,5,'order count');near(o[0].theta,-Math.PI/2,'negative grazing');near(o[4].theta,Math.PI/2,'positive grazing');
 for(const left of [false,true]){const s=q.standingSamples(2,10,2*Math.PI*f,left,false);near(s[320].re,0,'fixed real');near(s[320].im,0,'fixed imaginary');if(!left){near(s[0].re,.006,'driven real');near(s[0].im,0,'driven imaginary')}}
}
if(count!==620)throw Error('Original coverage count');
near(q.collision1D(1,1,2,0,0).x,1,'inelastic equal masses');
near(q.collision1D(1,1,2,0,1).y,2,'elastic transfer');
near(q.dragAcceleration(-Math.sqrt(9.81/.2),true,9.81,.2),0,'terminal velocity');
near(q.projectile(0,45).R,0,'zero launch');
near(q.projectile(20,90).R,0,'vertical launch');
near(q.mechanicalEnergy(2,10,0,9.81).K,0,'top energy');
near(q.mechanicalEnergy(2,10,1,9.81).U,0,'bottom energy');
near(q.dampedDisplacement(1/(2*Math.PI),1,1),2/Math.E,'critical damping');
near(q.drivenAmplitude(0,1,.2),1,'static response');
near(q.pendulumPeriod(1,Math.PI**2),2,'pendulum reference');
near(q.acousticCoefficients(1,1).R,0,'matched reflection');
near(q.acousticCoefficients(1,1).T,1,'matched transmission');
near(Object.values(q.acousticCoefficients(1,1e12)).reduce((a,b)=>a+b,0),1,'extreme impedance');
near(q.diffractionOrders(1,2).length,1,'subwavelength grating');
if(count!==634)throw Error('Prior coverage count');
for(let i=1;i<=20;i++){
 const tau=q.rcTau(i,1000);near(tau,i,'RC units');
 near(q.rcVoltage(0,10,tau,tau),10*(1-1/Math.E),'RC charging one tau');
 near(q.rcVoltage(10,0,tau,tau),10/Math.E,'RC discharging one tau');
 near(q.rcVoltage(3,10,0,tau),3,'RC initial');
 const K=8.9875517923e9,c=[[0,i]];
 near(q.electricValue(2,c,true,K),q.electricValue(1,c,true,K)/4,'inverse square');
 near(q.electricValue(-1,c,true,K),-q.electricValue(1,c,true,K),'field direction');
 near(q.electricValue(2,c,false,K),q.electricValue(1,c,false,K)/2,'inverse distance');
 near(q.electricValue(0,[[-1,i],[1,i]],true,K),0,'field symmetry');
 near(q.electricValue(0,[[-1,i],[1,-i]],false,K),0,'potential cancellation');
 near(q.inducedVoltage(i,1,.5,0),0,'stationary induction');
 near(q.inducedVoltage(i,1,-.5,2),-q.inducedVoltage(i,1,.5,2),'induction symmetry');
 near(q.inducedVoltage(i,1,.5,-2),-q.inducedVoltage(i,1,.5,2),'velocity reversal');
 near(q.magneticValues(.5,i,.2,90).F,.1*i,'perpendicular force');
 near(q.magneticValues(.5,i,.2,180).F,0,'parallel force');
 near(q.magneticValues(.5,-i,.2,90).F,-.1*i,'current reversal');
 near(q.rmsSpeed(4*i,28)/q.rmsSpeed(i,28),2,'RMS temperature scaling');
 near(q.rmsSpeed(300,4*i)/q.rmsSpeed(300,i),.5,'RMS mass scaling');
 near(q.potentiometer(i,i/2,50).I,0,'potentiometer null');
 near(q.potentiometer(i,0,100).d,i,'wire full drop');
 near(q.adiabaticTemperature(300,i,8*i),75,'adiabatic expansion');
 near(q.adiabaticTemperature(300,8*i,i),1200,'adiabatic compression');
}
near(q.polarization(0,90,45,false,false).out,0,'crossed polarizers');
near(q.polarization(0,90,45,true,false).out,.125,'middle polarizer');
near(q.polarization(0,0,0,false,true).out,1,'parallel linear');
near(q.polarization(0,0,0,false,false).out,.5,'unpolarized half');
if(!Number.isNaN(q.electricValue(0,[[0,1]],true,8.9875517923e9)))throw Error('singular field');count++;
if(count!==1059)throw Error('New coverage count');
return count;
}
const start=performance.now();
const assertions=checkModels(window);
console.log(JSON.stringify({suite:'direct scientific models',assertions,elapsedMs:performance.now()-start}));

// Exhaustive permitted slider grid, all phases bounded by complex envelope.
let standingCases=0;const maxima=[0,0,0,0];
for(let ti=4;ti<=64;ti++)for(let fi=5;fi<=240;fi++)for(const left of [false,true])for(const right of [false,true]){
 const samples=window.OSCModels.standingSamples(2,Math.sqrt(ti),2*Math.PI*fi/20,left,right);
 const peak=Math.max(...samples.map(s=>Math.hypot(s.re,s.im)));
 if(!(peak<.13))throw Error('Standing wave clipping '+[ti,fi,left,right,peak]);
 const i=2*Number(left)+Number(right);maxima[i]=Math.max(maxima[i],peak);standingCases++;
}
console.log(JSON.stringify({suite:'standing-wave unclipped envelope',standingCases,maxima}));

// Batch 15G: single-slit diffraction envelope I_rel(theta) = sinc^2(pi*a*sin(theta)/lambda)
// Explicit units: a and lambda in the same length unit, theta in radians.
let gratingEnvAssertions = 0;
const nearEnv = (x, y, label) => {
  if (!Number.isFinite(x) || Math.abs(x - y) > 1e-9 * Math.max(1, Math.abs(y))) {
    throw Error('gratingEnvelope ' + label + ': ' + x + ' expected ' + y);
  }
  gratingEnvAssertions++;
};
const qg = window.OSCModels;
nearEnv(qg.gratingEnvelope(400, 0, 550), 1, 'exact zero angle');
nearEnv(qg.gratingEnvelope(400, 1e-12, 550), 1, 'tiny angle continuity');
nearEnv(qg.gratingEnvelope(400, 1e-9, 550), 1 - ((Math.PI * 400 * Math.sin(1e-9) / 550) ** 2) / 3, 'Taylor limit');
nearEnv(qg.gratingEnvelope(500, Math.PI / 2, 500), 0, 'analytical zero at a=lambda, 90 deg');
nearEnv(qg.gratingEnvelope(1000, Math.PI / 6, 500), 0, 'analytical zero at sin(theta)=0.5');
nearEnv(qg.gratingEnvelope(400, -0.4, 550), qg.gratingEnvelope(400, 0.4, 550), 'even symmetry');
// Integer d/a = 3 (d = 1500 nm, a = 500 nm, lambda = 500 nm): m = +/-3 are exact missing orders; m = +/-1, +/-2 remain non-zero
const intOrders = qg.diffractionOrders(1500, 500);
for (const o of intOrders) {
  const I = qg.gratingEnvelope(500, o.theta, 500);
  if (Math.abs(o.m) === 3) nearEnv(I, 0, 'missing order m=' + o.m);
  else if (o.m === 0) nearEnv(I, 1, 'central order m=0');
  else {
    const beta = Math.PI * o.m / 3;
    nearEnv(I, (Math.sin(beta) / beta) ** 2, 'non-missing order m=' + o.m);
    if (!(I > 0.1)) throw Error('Unexpected suppression at m=' + o.m + ': ' + I);
    gratingEnvAssertions++;
  }
}
// Non-integer d/a = 3.75 (d = 1500 nm, a = 400 nm, lambda = 550 nm): no visible order is falsely suppressed
const nonIntOrders = qg.diffractionOrders(1500, 550);
for (const o of nonIntOrders) {
  const I = qg.gratingEnvelope(400, o.theta, 550);
  const beta = Math.PI * 400 * Math.sin(o.theta) / 550;
  const expected = Math.abs(beta) < 1e-8 ? 1 : (Math.sin(beta) / beta) ** 2;
  nearEnv(I, expected, 'non-integer d/a order m=' + o.m);
  if (!(I > 0.15)) throw Error('False suppression for non-integer d/a at m=' + o.m + ': ' + I);
  gratingEnvAssertions++;
}
// F15G-5: near-zero nonzero order (d = 2950 nm, a = 1000 nm, lambda = 400 nm, m = +/-3)
// sin(theta) = 1200 / 2950, beta = (60 / 59) * pi, I_rel ~= 0.0002775126 (weak but strictly nonzero)
{
  const weakOrders = qg.diffractionOrders(2950, 400);
  for (const mTarget of [-3, 3]) {
    const om = weakOrders.find(o => o.m === mTarget);
    if (!om) throw Error('Expected order m=' + mTarget + ' for d=2950, lambda=400');
    const I = qg.gratingEnvelope(1000, om.theta, 400);
    const beta = Math.PI * 1000 * Math.sin(om.theta) / 400;
    const expected = (Math.sin(beta) / beta) ** 2;
    nearEnv(I, expected, 'F15G-5 weak nonzero order m=' + mTarget);
    if (!(Math.abs(I - 0.0002775) < 1e-6 && I > 1e-9)) throw Error('F15G-5 weak order out of bounds: ' + I);
    gratingEnvAssertions++;
  }
}
console.log(JSON.stringify({suite:'grating single-slit envelope',gratingEnvAssertions}));
