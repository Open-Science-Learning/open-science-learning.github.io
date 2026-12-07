import {webkit} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await webkit.launch(), results=[];
try {
for(const condition of ['control']) for(const [target,port] of [['corrected',8002]]) for(const mobile of [false,true]) for(const method of ['pointer']) {
 const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1280,height:900},hasTouch:mobile});
 try {
 const p=await c.newPage();
 if(condition!=='control') await p.route('**/motion-graphs.html',async route=>{
 const response=await route.fetch();let html=await response.text();
 const original=html;
 if(condition==='text-guard'){html=html.replace(" $('pause').textContent", " $('pause').textContent");html=html.replace("$('pause').textContent=state==='paused'?'Resume':'Pause';","if($('pause').textContent!==(state==='paused'?'Resume':'Pause'))$('pause').textContent=state==='paused'?'Resume':'Pause';");}
 else {html=html.replace("function sync(){","let previousSync='';function sync(){const key=state+'|'+rate;if(key===previousSync)return;previousSync=key;");}
 if(html===original)throw new Error('diagnostic patch did not match');
 await route.fulfill({response,body:html});
 });
 await p.goto('http://127.0.0.1:'+port+'/motion-graphs.html');
 await p.evaluate(()=>{window.trace=[];for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','touchstart','touchend','keydown','keyup'])document.addEventListener(type,e=>{const b=document.getElementById('pause'),r=b.getBoundingClientRect();window.trace.push({type,target:e.target.id||e.target.nodeName,trusted:e.isTrusted,x:e.clientX,y:e.clientY,rect:[r.x,r.y,r.width,r.height],status:document.getElementById('status').textContent,time:performance.now()})},true)});
 const act=async id=>{const b=p.locator('#'+id);if(method==='keyboard'&&id==='pause'){await b.focus();await b.press('Space')}else if(mobile)await b.tap();else await b.click();};
 for(let i=0;i<100;i++){
 await act('reset');if(i===0)await act('slower');await act('throw');await p.waitForTimeout(550);
 await p.evaluate(()=>window.trace=[]);
 const before=await p.locator('#status').innerText();let error=null;
 try{await act('pause');await p.waitForFunction(()=>document.getElementById('status').textContent==='Flight paused',null,{timeout:1000})}catch(e){error=e.message}
 const after=await p.locator('#status').innerText(),trace=await p.evaluate(()=>window.trace);
 let resume=null;
 if(!error){const frozen=await p.locator('#result').innerText();await p.waitForTimeout(150);if(await p.locator('#result').innerText()!==frozen)throw new Error('paused result changed');await p.evaluate(()=>window.trace=[]);let resumeError=null;try{await act('pause');await p.waitForFunction(()=>document.getElementById('status').textContent==='Ball in free flight',null,{timeout:1000});await p.waitForFunction(f=>document.getElementById('result').textContent!==f,frozen,{timeout:1000})}catch(e){resumeError=e.message}resume={error:resumeError,trace:await p.evaluate(()=>window.trace)};}
 results.push({condition,target,mobile,method,i,before,after,error,trace,resume});
 }
 }finally{await c.close()}
}
}finally{await writeFile('motion-corrected.json',JSON.stringify(results,null,2));await browser.close()}
console.log(JSON.stringify({total:results.length,failures:results.filter(x=>x.error).map(({condition,target,mobile,method,i,before,after})=>({condition,target,mobile,method,i,before,after}))}));

if(results.length!==200||results.some(x=>x.error||!x.resume||x.resume.error))throw new Error('Corrected production interaction certification failed');
