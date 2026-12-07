import {webkit} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await webkit.launch(), results=[];
try {
for(const [target,port] of [['baseline',8001],['refactored',8002]]) for(const mobile of [false,true]) for(const method of ['pointer','keyboard']) {
 const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},hasTouch:mobile});
 try {
 const p=await c.newPage(); await p.goto('http://127.0.0.1:'+port+'/motion-graphs.html');
 await p.evaluate(()=>{window.trace=[];for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','touchstart','touchend','keydown','keyup'])document.addEventListener(type,e=>{const b=document.getElementById('pause'),r=b.getBoundingClientRect();window.trace.push({type,target:e.target.id||e.target.nodeName,trusted:e.isTrusted,x:e.clientX,y:e.clientY,rect:[r.x,r.y,r.width,r.height],status:document.getElementById('status').textContent,time:performance.now()})},true)});
 const act=async id=>{const b=p.locator('#'+id);if(method==='keyboard'&&id==='pause'){await b.focus();await b.press('Space')}else if(mobile)await b.tap();else await b.click();};
 for(let i=0;i<20;i++){
 await act('reset');if(i===0)await act('slower');await act('throw');await p.waitForTimeout(550);
 await p.evaluate(()=>window.trace=[]);
 const before=await p.locator('#status').innerText();let error=null;
 try{await act('pause');await p.waitForFunction(()=>document.getElementById('status').textContent==='Flight paused',null,{timeout:1000})}catch(e){error=e.message}
 const after=await p.locator('#status').innerText(),trace=await p.evaluate(()=>window.trace);
 results.push({target,mobile,method,i,before,after,error,trace});
 }
 }finally{await c.close()}
}
}finally{await writeFile('motion-diagnostic.json',JSON.stringify(results,null,2));await browser.close()}
console.log(JSON.stringify({total:results.length,failures:results.filter(x=>x.error).map(({target,mobile,method,i,before,after})=>({target,mobile,method,i,before,after}))}));
