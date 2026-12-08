import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const document={getElementById:()=>({})};
const source=readFileSync(new URL('../lab-playback.js',import.meta.url),'utf8');
const count=runInNewContext(source+'\n(()=>{'+ "let time=0,id=0,queue=new Map(),active=false,steps=[],count=0;\nconst check=(ok,label)=>{if(!ok)throw Error(label);count++};\nconst loop=createPlaybackLoop(()=>active,(now,last)=>steps.push(now-last),{now:()=>time},fn=>{queue.set(++id,fn);return id},i=>queue.delete(i));\nfunction frame(dt){time+=dt;const jobs=[...queue.values()];queue.clear();for(const fn of jobs)fn(time)}\nloop.sync();check(queue.size===0,'initial paused');\nactive=true;loop.sync();loop.sync();check(queue.size===1,'single pending frame');\nframe(16);check(steps[0]===16,'first delta');check(queue.size===1,'active reschedule');\nactive=false;loop.sync();check(queue.size===0,'cancel on pause');frame(10000);check(steps.length===1,'no paused work');\nactive=true;loop.sync();frame(20);check(steps[1]===20,'resume excludes pause');check(queue.size===1,'resume single frame');\nactive=false;loop.sync();check(queue.size===0,'second pause');\nlet running=true;const stop=createPlaybackLoop(()=>running,()=>{running=false},{now:()=>time},fn=>{queue.set(++id,fn);return id},i=>queue.delete(i));stop.sync();frame(16);check(queue.size===0,'self stopping simulation');\nreturn count;" +'})()', {document});
console.log(JSON.stringify({suite:'playback scheduling',assertions:count}));

for(const rate of [.25,.5,1]){
 const elements=new Map();const doc={currentScript:{dataset:{defaultRate:String(rate)}},getElementById:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}};
 const actual=runInNewContext(source+'\n[playbackRate,playbackDelta(20,0),playbackDelta(100,0)]',{document:doc});
 if(actual[0]!==rate||Math.abs(actual[1]-.02*rate)>1e-12||Math.abs(actual[2]-.05*rate)>1e-12)throw Error('Playback timing '+rate);
}
