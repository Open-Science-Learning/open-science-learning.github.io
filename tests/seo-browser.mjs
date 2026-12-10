import { verifySocial, verifyPreview } from './seo-social.mjs';
import { contentPaths, verifyNavigation } from './seo-navigation.mjs';
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base='http://127.0.0.1:8000/';
const sitemap=await readFile('sitemap.xml','utf8');
const paths=[...sitemap.matchAll(/<loc>https:\/\/open-science-learning\.github\.io\/([^<]*)<\/loc>/g)].map(m=>m[1]);
assert.deepEqual(paths.map(path=>path||'index.html').sort(),[...contentPaths].sort());
const browser=await ({chromium,firefox,webkit}[process.env.PW_BROWSER||'chromium']).launch();
const titles=new Set(), descriptions=new Set();
try {
 const context=await browser.newContext();
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await verifyPreview(context,base);
 const fixturePage=await context.newPage();
 try {
  const home=await readFile('index.html','utf8');
  const head=home.slice(0,home.indexOf('<header'));
  const fixtures=[
   [head.replace(/<meta property="og:image"[^>]*>/,''),
    /expected one og:image/],
   [head.replace(/(<meta property="og:image"[^>]*>)/,'$1$1'),
    /expected one og:image/],
   [head.replace(/(<meta property="og:image" content=")[^"]+/, '$1https://example.invalid/preview.png'),
    /invalid og:image/],
   [head.replace('</title>', '</title><meta property="og:video" content="https://example.invalid/tracking">'),
    /unexpected social metadata property/],
   [head.replace(/(<script type="application\/ld\+json">)[^<]+/, '$1{'),
    /invalid JSON-LD syntax/],
   [head.replace(/"inLanguage":"en"/, '"inLanguage":"en","author":{"@type":"Person","name":"Fictional Fixture"}'),
    /invalid JSON-LD entities or claims/],
  ];
  for(const [source,diagnostic] of fixtures){
   assert.notEqual(source,head,'SEO fixture must change the source');
   await fixturePage.setContent(source);
   await assert.rejects(verifySocial(fixturePage,'index.html'),diagnostic);
  }
  console.log('SEO-6: six social metadata and structured-data negative fixtures passed');
 } finally {await fixturePage.close();}

 for(const path of paths){
  const page=await context.newPage();
  try {
   const response=await page.goto(new URL(path,base).href,{waitUntil:'load'});
   assert.equal(response.status(),200,path);
   const source=await readFile(path||'index.html','utf8');
   await verifySocial(page,path,source);
   await verifySocial(page,path);
   await verifyNavigation(page,path);
   const data=await page.evaluate(()=>({titles:[...document.querySelectorAll('title')].filter(n=>n.namespaceURI==='http://www.w3.org/1999/xhtml').map(n=>[document.head.contains(n),n.textContent.trim()]),descriptions:[...document.querySelectorAll('meta[name]')].filter(n=>n.name.toLowerCase()==='description').map(n=>[document.head.contains(n),n.content.trim()])}));
   for(const [entries,seen] of [[data.titles,titles],[data.descriptions,descriptions]]){
    assert.equal(entries.length,1,path);assert.ok(entries[0][0]&&entries[0][1].split(/\s+/).length>=3,path);
    const key=entries[0][1].toLowerCase().replace(/\s+/g,' ');assert.ok(!seen.has(key),path);seen.add(key);
   }
   assert.equal(await page.title(),data.titles[0][1],path);
   const expected=await page.evaluate(html=>{const d=new DOMParser().parseFromString(html,'text/html');return [d.title.trim(),d.querySelector('meta[name="description"]').content.trim()]},source);
   assert.deepEqual([data.titles[0][1],data.descriptions[0][1]],expected,path);
  } finally {await page.close();}
 }
 assert.equal(titles.size,44);assert.equal(descriptions.size,44);
 console.log('SEO-3 browser: 44 raw and rendered Open Graph, Twitter and JSON-LD records; preview PNG decoded');
 console.log('SEO-2 browser: 44 unique titles and descriptions match source');
 console.log('SEO-5 browser: canonical navigation and alphabetical catalogue verified on all 44 pages');
} finally {await browser.close();}
