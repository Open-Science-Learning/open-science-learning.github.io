/* Project-owned Umami Web Analytics. Failure to load it is non-blocking. */
(()=>{
 if(document.querySelector('script[data-website-id]'))return;
 const script=document.createElement('script');
 script.defer=true;
 script.src='https://cloud.umami.is/script.js';
 script.dataset.websiteId='224b160e-d7a0-4689-8c38-46b9debd3e21';
 script.onerror=()=>{};
 document.head.append(script);
})();
