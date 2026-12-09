import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
export const root='https://open-science-learning.github.io/';
export const imagePath='social-preview.png';
export async function verifySocial(page,path,source=null){
 const url=root+(path==='index.html'?'':path);
 const data=await page.evaluate(sourceHtml=>{
  const doc=sourceHtml===null?document:new DOMParser().parseFromString(sourceHtml,'text/html');
  return {
   title:doc.title.trim(),
   description:doc.querySelector('meta[name="description"]')?.content.trim(),
   meta:[...doc.querySelectorAll('meta[property],meta[name]')].map(node=>({
    key:node.getAttribute('property')||node.getAttribute('name'),
    value:node.content,
    head:doc.head.contains(node),
    property:node.hasAttribute('property'),
   })),
   json:[...doc.querySelectorAll('script[type="application/ld+json"]')].map(node=>({
    head:doc.head.contains(node),
    value:node.textContent,
   })),
  };
 },source);
 assert.ok(data.title&&data.description,path+': missing title or description for social metadata');

 const image=root+imagePath,alt='Open Science Learning — interactive physics labs';
 const tags={'og:type':'website','og:site_name':'Open Science Learning','og:title':data.title,'og:description':data.description,'og:url':url,'og:image':image,'og:image:secure_url':image,'og:image:type':'image/png','og:image:width':'1200','og:image:height':'630','og:image:alt':alt,'twitter:card':'summary_large_image','twitter:title':data.title,'twitter:description':data.description,'twitter:image':image,'twitter:image:alt':alt};
 for(const {key} of data.meta){
  if(/^(og:|twitter:|fb:)/i.test(key)){
   assert.ok(Object.hasOwn(tags,key),path+': unexpected social metadata property');
  }
 }
 for(const [key,value] of Object.entries(tags)){
  const found=data.meta.filter(n=>n.key===key);
  assert.equal(found.length,1,path+': expected one '+key);
  const [tag]=found;
  assert.ok(tag.value===value&&tag.head&&tag.property===key.startsWith('og:'),path+': invalid '+key);
 }
 assert.equal(data.json.length,1,path+': expected one JSON-LD block');
 assert.ok(data.json[0].head,path+': JSON-LD outside document head');
 let graph;
 try{graph=JSON.parse(data.json[0].value);}
 catch{assert.fail(path+': invalid JSON-LD syntax');}
 const org={'@type':'Organization','@id':root+'#organization',name:'Open Science Learning',url:root};
 const site={'@type':'WebSite','@id':root+'#website',name:'Open Science Learning',url:root,publisher:{'@id':org['@id']},inLanguage:'en'};
 const name=data.title.replace(/ \| Open Science Learning$/,'');
 const node=url===root?{'@type':'CollectionPage','@id':url+'#page',url,name,description:data.description,isPartOf:{'@id':site['@id']},inLanguage:'en'}:{'@type':['LearningResource','WebApplication'],'@id':url+'#resource',url,name,description:data.description,isPartOf:{'@id':site['@id']},publisher:{'@id':org['@id']},inLanguage:'en',learningResourceType:'Simulation',applicationCategory:'EducationalApplication',operatingSystem:'Any',isAccessibleForFree:true};
 assert.ok(isDeepStrictEqual(graph,{'@context':'https://schema.org','@graph':[org,site,node]}),path+': invalid JSON-LD entities or claims');
}
export async function verifyPreview(context,base){
 const response=await context.request.get(new URL(imagePath,base).href,{maxRedirects:0});
 assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/^image\/png(?:;|$)/i);
 const bytes=await response.body();assert.ok(bytes.length<300000);
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),1200);assert.equal(bytes.readUInt32BE(20),630);
 const page=await context.newPage();try{await page.goto(new URL(imagePath,base).href);const size=await page.locator('img').evaluate(n=>[n.naturalWidth,n.naturalHeight]);assert.deepEqual(size,[1200,630]);}finally{await page.close();}
}
