import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.OSC_BASE||'http://127.0.0.1:8000/';
const types={chromium,firefox,webkit},browserName=process.env.PW_BROWSER||'chromium';
if(!types[browserName])throw new Error('PW_BROWSER must be chromium, firefox, or webkit');
const browser=await types[browserName].launch({headless:true,executablePath:browserName==='chromium'?process.env.CHROMIUM_PATH||undefined:undefined});
const problems=[];let checks=0;
try{
 const home=await browser.newPage({viewport:{width:1280,height:900}});
 await home.goto(base+'index.html',{waitUntil:'domcontentloaded'});
 const paths=await home.locator('a.tile').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
 assert.equal(paths.length,43,'Accessibility suite visits all 43 laboratories');
 const pages=['index.html',...paths];
 for(const path of pages){
   for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
     const page=await browser.newPage({viewport});
     await page.goto(base+path,{waitUntil:'domcontentloaded'});
     if(path!=='index.html')await page.locator('.osc-nav').waitFor();
     const result=await page.evaluate(()=>{
       const visible=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();if(e.closest('[aria-hidden="true"],[hidden]')||s.display==='none'||s.visibility==='hidden'||r.width<=0||r.height<=0)return false;for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open&&!p.querySelector(':scope > summary')?.contains(e))return false;return true};
       const name=e=>{const labelled=e.getAttribute('aria-label');if(labelled?.trim())return true;const ids=e.getAttribute('aria-labelledby');if(ids&&ids.split(/\s+/).some(id=>document.getElementById(id)?.textContent.trim()))return true;if(e.labels?.length&&[...e.labels].some(l=>l.textContent.trim()))return true;if(e.placeholder?.trim()||e.title?.trim())return true;if(/^(BUTTON|A)$/.test(e.tagName)&&e.textContent.trim())return true;return false};
       const contrastText=[];
       const rgb=value=>{const m=value.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return [p[0],p[1],p[2],p[3]??1]};
       const composite=(fg,bg)=>{const a=fg[3];return [0,1,2].map(i=>fg[i]*a+bg[i]*(1-a)).concat(1)};
       const luminance=c=>{const v=c.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
       const bgFor=e=>{let chain=[];for(let n=e;n&&n!==document.documentElement;n=n.parentElement){const c=rgb(getComputedStyle(n).backgroundColor);if(c)chain.push(c)}let color=[255,255,255,1];for(let i=chain.length-1;i>=0;i--)color=composite(chain[i],color);return color};
       for(const e of document.querySelectorAll('body *'))if(visible(e)&&[...e.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim())){
         const cs=getComputedStyle(e),fg=rgb(cs.color);if(!fg)continue;
         const back=bgFor(e),ratio=(Math.max(luminance(fg),luminance(back))+.05)/(Math.min(luminance(fg),luminance(back))+.05);
         const size=parseFloat(cs.fontSize),large=size>=24||(size>=18.66&&Number(cs.fontWeight)>=700),threshold=large?3:4.5;
         if(ratio+1e-6<threshold)contrastText.push({text:e.textContent.trim().slice(0,45),ratio:+ratio.toFixed(2),threshold});
       }
       const unnamed=[...document.querySelectorAll('input:not([type="hidden"]),select,textarea,button,a')].filter(visible).filter(e=>!name(e)).map(e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:''));
       const missingAlt=[...document.querySelectorAll('img:not([alt])')].filter(visible).length;
       const unlabeledSvg=[...document.querySelectorAll('svg:not([aria-hidden="true"])')].filter(e=>visible(e)&&!e.getAttribute('aria-label')&&!e.querySelector('title')&&e.getAttribute('role')==='img').length;
       const clipped=[...document.querySelectorAll('input,select,button,a')].filter(visible).filter(e=>{const r=e.getBoundingClientRect();return r.left < -1 || r.right > innerWidth+1}).map(e=>e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,30));
       const levelOneHeadings=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')].filter(e=>e.tagName==='H1'||e.getAttribute('aria-level')==='1');
       return {unnamed,missingAlt,unlabeledSvg,clipped,contrastText:contrastText.slice(0,12),overflow:document.documentElement.scrollWidth>innerWidth+1,levelOneHeadings:levelOneHeadings.length};
     });
     if(result.unnamed.length)problems.push(path+' '+viewport.width+': unnamed controls/links '+result.unnamed.join(', '));
     if(result.missingAlt)problems.push(path+' '+viewport.width+': '+result.missingAlt+' images lack alt text');
     if(result.unlabeledSvg)problems.push(path+' '+viewport.width+': '+result.unlabeledSvg+' named SVGs lack an accessible name');
     if(result.clipped.length)problems.push(path+' '+viewport.width+': clipped controls '+result.clipped.join(', '));
     if(result.overflow)problems.push(path+' '+viewport.width+': horizontal document overflow');
     if(result.levelOneHeadings!==1)problems.push(path+' '+viewport.width+': expected one accessible level-one heading, found '+result.levelOneHeadings);
     if(result.contrastText.length)problems.push(path+' '+viewport.width+': low text contrast '+JSON.stringify(result.contrastText));
     checks++;await page.close();
   }
 }
 await home.keyboard.press('Tab');
 const focus=await home.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return {tag:e.tagName,outline:s.outlineStyle,width:s.outlineWidth,shadow:s.boxShadow}});
 assert.ok(focus.tag==='A'&&(focus.outline!=='none'&&focus.width!=='0px'||focus.shadow!=='none'),'Keyboard focus must be visible on the homepage');
 checks++;await home.close();
}finally{await browser.close()}
console.log(JSON.stringify({browser:browserName,pageViewportChecks:checks,problems},null,2));
assert.equal(problems.length,0,'Accessibility and responsive layout issues found');
