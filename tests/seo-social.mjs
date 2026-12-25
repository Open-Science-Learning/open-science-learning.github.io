import assert from 'node:assert/strict';
export const root='https://open-science-learning.github.io/';
export const imagePath='social-preview.png';
const validOgImages=new Set(['general','mechanics','waves','optics','electricity','thermodynamics','quantum','nuclear','astrophysics'].map(s=>`${root}og/${s}.png`));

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
   hasIcon:Boolean(doc.head.querySelector('link[rel="icon"][type="image/svg+xml"]')),
   hasManifest:Boolean(doc.head.querySelector('link[rel="manifest"]')),
   eyebrow:doc.querySelector('.eyebrow')?.textContent.trim()||'',
   youtubeEmbeds:[...doc.querySelectorAll('iframe[src*="youtube-nocookie.com/embed/"]')].map(f=>f.getAttribute('src')||''),
  };
 },source);
 assert.ok(data.title&&data.description,path+': missing title or description for social metadata');
 assert.ok(data.hasIcon,path+': missing SVG favicon link');
 assert.ok(data.hasManifest,path+': missing web manifest link');

 const ogImageFound=data.meta.filter(n=>n.key==='og:image');
 assert.equal(ogImageFound.length,1,path+': expected one og:image');
 const image=ogImageFound[0].value;
 assert.ok(validOgImages.has(image),path+': invalid og:image '+image);

 const alt='Open Science Learning — interactive physics labs';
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
 assert.equal(graph['@context'],'https://schema.org',path+': invalid @context');
 const items=graph['@graph'];
 assert.ok(Array.isArray(items)&&items.length>=(url===root?3:4),path+': incomplete JSON-LD @graph');
 const org=items.find(x=>x['@type']==='Organization');
 const site=items.find(x=>x['@type']==='WebSite');
 const allowedKeys=(obj,keys)=>obj&&Object.keys(obj).every(k=>keys.has(k));
 assert.ok(org&&org['@id']===root+'#organization'&&allowedKeys(org,new Set(['@type','@id','name','url'])),path+': invalid JSON-LD entities or claims');
 assert.ok(site&&site['@id']===root+'#website'&&allowedKeys(site,new Set(['@type','@id','name','url','publisher','inLanguage'])),path+': invalid JSON-LD entities or claims');
 if(url===root){
  const col=items.find(x=>x['@type']==='CollectionPage');
  assert.ok(col&&col.mainEntity?.['@type']==='ItemList'&&col.mainEntity.numberOfItems===49,path+': invalid CollectionPage ItemList');
 }else{
  const res=items.find(x=>Array.isArray(x['@type'])&&x['@type'].includes('LearningResource')&&x['@type'].includes('WebApplication'));
  const crumb=items.find(x=>x['@type']==='BreadcrumbList');
  assert.ok(res&&res.isAccessibleForFree===true&&res.offers?.price==='0'&&res.offers?.priceCurrency==='USD'&&res.educationalLevel&&res.teaches,path+': invalid LearningResource fields');
  assert.ok(crumb&&Array.isArray(crumb.itemListElement)&&crumb.itemListElement.length===2,path+': invalid BreadcrumbList');
  assert.ok(!/^\d+\s*\//.test(data.eyebrow),path+': legacy numbered eyebrow '+data.eyebrow);
  if(data.youtubeEmbeds.length){
   const video=items.find(x=>x['@type']==='VideoObject');
   const idMatch=data.youtubeEmbeds[0].match(/\/embed\/([A-Za-z0-9_-]+)/);
   assert.ok(idMatch,path+': could not extract YouTube video id');
   const vid=idMatch[1];
   assert.ok(video&&video['@id']===url+'#video'&&video.name&&video.description&&Array.isArray(video.thumbnailUrl)&&video.thumbnailUrl.length>=1&&/^\d{4}-\d{2}-\d{2}T/.test(video.uploadDate||'')&&/^PT/.test(video.duration||'')&&video.contentUrl===`https://www.youtube.com/watch?v=${vid}`&&video.embedUrl===`https://www.youtube-nocookie.com/embed/${vid}`&&video.publisher?.['@id']===root+'#organization'&&video.isPartOf?.['@id']===url+'#resource',path+': invalid VideoObject JSON-LD');
  }
 }
}

export async function verifyPreview(context,base){
 for(const slug of ['general','mechanics','waves','optics','electricity','thermodynamics','quantum','nuclear','astrophysics']){
  const p=`og/${slug}.png`;
  const response=await context.request.get(new URL(p,base).href,{maxRedirects:0});
  assert.equal(response.status(),200,p);
  assert.match(response.headers()['content-type'],/^image\/png(?:;|$)/i,p);
  const bytes=await response.body();
  assert.ok(bytes.length<300000,p+': exceeds 300 KB');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',p);
  assert.equal(bytes.readUInt32BE(16),1200,p);
  assert.equal(bytes.readUInt32BE(20),630,p);
 }
}
