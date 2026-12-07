import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync(new URL('../lab-svg.js',import.meta.url),'utf8'),{window});
const count=(()=>{const path=window.OSCSvg.clippedPath;let count=0;const check=(ok,label)=>{if(!ok)throw Error(label);count++};const parse=d=>Array.from(d.matchAll(/([ML])([-\d.e+]+) ([-\d.e+]+)/g),m=>[m[1],Number(m[2]),Number(m[3])]);const near=(a,b)=>Math.abs(a-b)<1e-8;
for(const steps of [4,160,1600]){let samples=[];const p=parse(path(85,290,590,205,0,20,-10,10,t=>{samples.push(t);return t-10},steps));check(p.length===steps+1,'sample count');check(p[0][0]==='M'&&near(p[0][1],85)&&near(p[0][2],495),'origin');check(near(p.at(-1)[1],675)&&near(p.at(-1)[2],290),'endpoint');check(near(p[steps/2][1],380)&&near(p[steps/2][2],392.5),'midpoint');check(samples[0]===0&&samples.at(-1)===20,'time endpoints');for(let i=0;i<p.length;i++){check(near(p[i][1],85+29.5*samples[i]),'time coordinate');check(p[i][1]>=85&&p[i][1]<=675,'horizontal bounds')}}
const clipped=parse(path(0,0,100,100,0,4,-1,1,t=>t===2?2:0,4));check(clipped.length===4&&clipped[2][0]==='M'&&clipped[2][1]===75,'clipped gap');const invalid=parse(path(0,0,100,100,0,4,-1,1,t=>t===2?NaN:0,4));check(invalid.length===4&&invalid[2][0]==='M','nonfinite gap');check(path(0,0,100,100,0,4,-1,1,()=>2,4)==='','fully clipped');return count;})();
console.log(JSON.stringify({suite:'graph coordinates',assertions:count}));
