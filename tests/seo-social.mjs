import assert from 'node:assert/strict';
export const root='https://open-science-learning.github.io/';
export const imagePath='social-preview.png';
export async function verifySocial(page,path){
 const url=root+(path==='index.html'?'':path);
 const data=await page.evaluate(()=>({title:document.title.trim(),description:document.querySelector('meta[name="description"]').content.trim(),meta:[...document.querySelectorAll('meta[property],meta[name]')].map(n=>({key:n.getAttribute('property')||n.getAttribute('name'),value:n.content,head:document.head.contains(n),property:n.hasAttribute('property')})),json:[...document.querySelectorAll('script[type="application/ld+json"]')].map(n=>({head:document.head.contains(n),value:JSON.parse(n.textContent)}))}));
 const image=root+imagePath,alt='Open Science Learning — interactive physics labs';
 const tags={'og:type':'website','og:site_name':'Open Science Learning','og:title':data.title,'og:description':data.description,'og:url':url,'og:image':image,'og:image:secure_url':image,'og:image:type':'image/png','og:image:width':'1200','og:image:height':'630','og:image:alt':alt,'twitter:card':'summary_large_image','twitter:title':data.title,'twitter:description':data.description,'twitter:image':image,'twitter:image:alt':alt};
 for(const [key,value] of Object.entries(tags)){const found=data.meta.filter(n=>n.key===key);assert.equal(found.length,1,key+' '+path);assert.deepEqual(found[0],{key,value,head:true,property:key.startsWith('og:')},path);}
 assert.equal(data.json.length,1,path);assert.ok(data.json[0].head,path);
 const org={'@type':'Organization','@id':root+'#organization',name:'Open Science Learning',url:root};
 const site={'@type':'WebSite','@id':root+'#website',name:'Open Science Learning',url:root,publisher:{'@id':org['@id']},inLanguage:'en'};
 const name=data.title.replace(/ \| Open Science Learning$/,'');
 const node=url===root?{'@type':'CollectionPage','@id':url+'#page',url,name,description:data.description,isPartOf:{'@id':site['@id']},inLanguage:'en'}:{'@type':['LearningResource','WebApplication'],'@id':url+'#resource',url,name,description:data.description,isPartOf:{'@id':site['@id']},publisher:{'@id':org['@id']},inLanguage:'en',learningResourceType:'Simulation',applicationCategory:'EducationalApplication',operatingSystem:'Any',isAccessibleForFree:true};
 assert.deepEqual(data.json[0].value,{'@context':'https://schema.org','@graph':[org,site,node]},path);
}
export async function verifyPreview(context,base){
 const response=await context.request.get(new URL(imagePath,base).href,{maxRedirects:0});
 assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/^image\/png(?:;|$)/i);
 const bytes=await response.body();assert.ok(bytes.length<300000);
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),1200);assert.equal(bytes.readUInt32BE(20),630);
 const page=await context.newPage();try{await page.goto(new URL(imagePath,base).href);const size=await page.locator('img').evaluate(n=>[n.naturalWidth,n.naturalHeight]);assert.deepEqual(size,[1200,630]);}finally{await page.close();}
}
