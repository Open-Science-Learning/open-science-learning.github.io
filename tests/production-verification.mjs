import { root, verifySocial, verifyPreview } from './seo-social.mjs';
import { contentPaths, verifyNavigation } from './seo-navigation.mjs';
import { chromium } from 'playwright';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const base=root;
const report={revision:process.env.EXPECTED_SHA,started:new Date().toISOString(),attempts:[]};
const hash=b=>createHash('sha256').update(b).digest('hex');
const index=await readFile('index.html','utf8');
const tiles=[...new Set([...index.matchAll(/<a\b[^>]*class="tile"[^>]*href="([^"]+)"/g)].map(m=>m[1]))];
const files=await readdir('.');
const labs=files.filter(f=>f.endsWith('.html')&&f!=='index.html'&&tiles.includes(f));
const expected=new Map();
const browser=await chromium.launch();
let passed=false;
try {
 assert.equal(new Set(tiles).size,tiles.length);
 assert.equal(labs.length,tiles.length);
 assert.deepEqual([...tiles].sort(),contentPaths.filter(path=>path!=='index.html').sort());
 for(const f of files.filter(f=>/\.(html|css|js|mjs|svg|png|jpg|webp|ico|woff2?)$/.test(f))) expected.set(f,await readFile(f));
 const verificationFile='google44c4d5874b301c4a.html';
 const verificationBytes=await readFile(verificationFile);
 assert.deepEqual(verificationBytes,Buffer.from('google-site-verification: '+verificationFile));
 expected.set(verificationFile,verificationBytes);
 for(const f of ['robots.txt','sitemap.xml']) expected.set(f,await readFile(f));
 for(const delay of [0,15000,30000,60000,120000]){
  if(delay) await new Promise(r=>setTimeout(r,delay));
  const attempt={at:new Date().toISOString(),http:[],browser:[],errors:[]};report.attempts.push(attempt);
  try {
   for(const f of ['/',...expected.keys()]){
    const url=new URL(f,base);if(f!==verificationFile) url.searchParams.set('verify',report.revision||'manual');
    const start=Date.now();
    try{
     const res=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{'Cache-Control':'no-cache'}});
     const actual=hash(Buffer.from(await res.arrayBuffer())),want=hash(expected.get(f==='/'?'index.html':f));
     attempt.http.push({file:f,status:res.status,ms:Date.now()-start,expected:want,actual});
     if((f==='/'||f.endsWith('.html'))&&/\b(noindex|nofollow|none)\b/i.test(res.headers.get('x-robots-tag')||'')) attempt.errors.push('Restrictive X-Robots-Tag: '+f);
     if(res.status!==200||actual!==want) attempt.errors.push('HTTP/content mismatch: '+f);
     const mime=res.headers.get('content-type')?.split(';')[0].trim();
     if(f==='sitemap.xml'&&!['application/xml','text/xml'].includes(mime)) attempt.errors.push('Unexpected sitemap media type');
     if(f==='robots.txt'&&mime!=='text/plain') attempt.errors.push('Unexpected robots.txt media type');
    }catch(e){attempt.errors.push('HTTP retrieval failed: '+f+' '+e.name);}
   }
   if(!attempt.errors.length){
    const context=await browser.newContext({reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
    try{
     await verifyPreview(context,base);
     const titles=new Set(), descriptions=new Set();
     for(const f of ['index.html',...tiles]){
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push('pageerror: '+e.name));
      page.on('console',m=>{if(m.type()==='error'&&!/ERR_BLOCKED_BY_CLIENT|ERR_FAILED/.test(m.text()))errors.push('console error');});
      page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push('resource HTTP '+r.status());});
      page.on('requestfailed',r=>{if(r.url().startsWith(base))errors.push('resource request failed');});
      try{
       await page.goto(new URL(f==='index.html'?'':f,base).href,{waitUntil:'load',timeout:30000});
       await verifySocial(page,f);
       const metadata=await page.evaluate(()=>({titles:[...document.querySelectorAll('title')].filter(n=>n.namespaceURI==='http://www.w3.org/1999/xhtml').map(n=>({head:document.head.contains(n),value:n.textContent.trim()})),descriptions:[...document.querySelectorAll('meta[name]')].filter(n=>n.name.toLowerCase()==='description').map(n=>({head:document.head.contains(n),value:n.content.trim()}))}));
       for(const [entries,seen] of [[metadata.titles,titles],[metadata.descriptions,descriptions]]){
        assert.equal(entries.length,1);
        assert.ok(entries[0].head && entries[0].value.split(/\s+/).length>=3 && !/[<>\uFFFD]/.test(entries[0].value));
        const key=entries[0].value.toLowerCase().replace(/\s+/g,' ');
        assert.ok(!seen.has(key));seen.add(key);
       }
       assert.ok(metadata.titles[0].value.endsWith(' | Open Science Learning'));
       assert.equal(await page.title(),metadata.titles[0].value);
       const canonical=await page.locator('link[rel~="canonical"]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
       assert.deepEqual(canonical,[new URL(f==='index.html'?'':f,root).href], f+': unexpected canonical URL');
       const directives=await page.locator('meta[name]').evaluateAll(nodes=>nodes.filter(n=>['robots','googlebot','bingbot'].includes(n.name.toLowerCase())).map(n=>n.content));
       assert.ok(!directives.some(d=>/\b(noindex|nofollow|none)\b/i.test(d)));
       const catalogueOrder=await verifyNavigation(page,f);
       if(f==='index.html'){
        assert.deepEqual(catalogueOrder,tiles.map(tile=>'/'+tile),'Rendered catalogue order differs from source');
       }
       await page.waitForTimeout(250);
      }catch(e){errors.push('browser assertion/navigation: '+e.name+' '+e.message.split('\n')[0]);}
      finally{await page.close();}
      attempt.browser.push({file:f,errors});if(errors.length)attempt.errors.push('Browser failure: '+f);
     }
    }finally{await context.close();}
   }
   if(!attempt.errors.length){passed=true;break;}
  }finally{await writeFile('production-verification.json',JSON.stringify(report,null,2));}
 }
}finally{await browser.close();report.passed=passed;await writeFile('production-verification.json',JSON.stringify(report,null,2));}
assert.ok(passed,'Production verification failed; inspect JSON artifact');
