import { verifySocial, verifyPreview } from './seo-social.mjs';
import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base='http://127.0.0.1:8000/';
const sitemap=await readFile('sitemap.xml','utf8');
const paths=[...sitemap.matchAll(/<loc>https:\/\/open-science-learning\.github\.io\/([^<]*)<\/loc>/g)].map(m=>m[1]);
assert.equal(paths.length,44);
const browser=await ({chromium,firefox,webkit}[process.env.PW_BROWSER||'chromium']).launch();
const titles=new Set(), descriptions=new Set();
try {
 const context=await browser.newContext();
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 await verifyPreview(context,base);
 for(const path of paths){
  const page=await context.newPage();
  try {
   const response=await page.goto(new URL(path,base).href,{waitUntil:'load'});
   assert.equal(response.status(),200,path);
   await verifySocial(page,path);
   const data=await page.evaluate(()=>({titles:[...document.querySelectorAll('title')].map(n=>[document.head.contains(n),n.textContent.trim()]),descriptions:[...document.querySelectorAll('meta[name]')].filter(n=>n.name.toLowerCase()==='description').map(n=>[document.head.contains(n),n.content.trim()])}));
   for(const [entries,seen] of [[data.titles,titles],[data.descriptions,descriptions]]){
    assert.equal(entries.length,1,path);assert.ok(entries[0][0]&&entries[0][1].split(/\s+/).length>=3,path);
    const key=entries[0][1].toLowerCase().replace(/\s+/g,' ');assert.ok(!seen.has(key),path);seen.add(key);
   }
   assert.equal(await page.title(),data.titles[0][1],path);
   const source=await readFile(path||'index.html','utf8');
   const expected=await page.evaluate(html=>{const d=new DOMParser().parseFromString(html,'text/html');return [d.title.trim(),d.querySelector('meta[name="description"]').content.trim()]},source);
   assert.deepEqual([data.titles[0][1],data.descriptions[0][1]],expected,path);
  } finally {await page.close();}
 }
 assert.equal(titles.size,44);assert.equal(descriptions.size,44);
 console.log('SEO-3 browser: 44 Open Graph, Twitter and JSON-LD records; preview PNG decoded');
 console.log('SEO-2 browser: 44 unique titles and descriptions match source');
} finally {await browser.close();}
