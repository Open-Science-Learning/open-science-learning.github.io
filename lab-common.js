/* Shared laboratory controls and navigation. */
(()=>{'use strict';
const mainEl=document.querySelector('main');
if(mainEl&&!document.querySelector('.skip-link')){
 if(!mainEl.id)mainEl.id='main-content';
 if(!mainEl.hasAttribute('tabindex'))mainEl.setAttribute('tabindex','-1');
 const skip=document.createElement('a');
 skip.className='skip-link';
 skip.href='#'+mainEl.id;
 skip.textContent='Skip to main content';
 skip.addEventListener('click',e=>{e.preventDefault();mainEl.focus({preventScroll:false});mainEl.scrollIntoView({block:'start'})});
 document.body.prepend(skip);
}
const groups=[{"name":"Electricity","labs":[["electric-field.html","Electric field and potential"],["potentiometer.html","Potentiometer and Bridge Measurements"],["potential-divider.html","Potential divider"],["resistivity.html","Resistance and resistivity"],["internal-resistance.html","Internal resistance"],["ohms-law.html","Ohm’s law"],["circuit-builder.html","Circuit builder"],["induction.html","Electromagnetic induction"],["motors-generators.html","Electric Motors and Generators"],["capacitor-rc.html","Capacitor charging and discharging"],["magnetic-force.html","Force on a current-carrying wire"],["ac-rlc.html","AC circuits: capacitors and inductors"],["bridge-rectifier.html","Bridge rectifier"],["transformers.html","Transformers"]]},{"name":"Mechanics","labs":[["moments.html","Moments of forces"],["momentum-2d.html","Two-dimensional momentum"],["motion-graphs.html","Motion graphs"],["forces.html","Forces and acceleration"],["density-upthrust.html","Density and Upthrust"],["collisions.html","Collision laboratory"],["energy.html","Energy conservation laboratory"],["projectile-motion.html","Projectile laboratory"]]},{"name":"Measurement and Experimental Skills","labs":[["uncertainties.html","Uncertainties and Errors"]]},{"name":"Waves","labs":[["driven-resonance.html","Damping and resonance"],["damping.html","Damping of oscillations"],["pendulum.html","Pendulum laboratory"],["doppler.html","Doppler effect"],["wave-explorer.html","Wave explorer"],["interference.html","Wave interference"],["standing-waves.html","Standing waves"],["acoustic-impedance.html","Ultrasound: acoustic impedance"]]},{"name":"Optics","labs":[["double-slit.html","Double-slit interference"],["polarization.html","Polarisation"],["diffraction-grating.html","Diffraction grating"],["refraction.html","Refraction laboratory"],["lenses.html","Lens laboratory"]]},{"name":"Thermodynamics","labs":[["first-law.html","First law of thermodynamics"],["rms-speed.html","Molecular RMS speed"],["gas-laws.html","Gas law laboratory"],["thermal-transfer.html","Thermal Transfer"]]},{"name":"Quantum physics","labs":[["photoelectric.html","Photoelectric effect"],["line-spectra.html","Atomic emission and absorption spectra"]]},{"name":"Nuclear physics","labs":[["xray.html","X-ray attenuation"],["nuclear-decay.html","Alpha, beta and gamma decay"],["radioactive-decay.html","Radioactive decay and half-life"],["pet-scanning.html","PET scanning laboratory"]]},{"name":"Astrophysics","labs":[["stellar-life-cycle.html","Stellar life cycle"],["stellar-radius.html","Stellar radius: Wien and Stefan–Boltzmann laws"],["hubble-law.html","Hubble’s law"]]}];
const page=location.pathname.split('/').pop();
const group=groups.find(g=>g.labs.some(l=>l[0]===page));
if(!group)return;
const style=document.createElement('style');style.textContent=`
.osc-exact-row{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin:2px 0 6px;font-size:13px}
.osc-exact-row input{width:110px;max-width:48%;font:inherit;font-variant-numeric:tabular-nums;padding:5px 7px;min-height:30px;border:1px solid #aabfbb;border-radius:5px;background:white;color:#173b40}
.osc-exact-row label{margin:0;display:inline}
.osc-nav{border-top:1px solid #d5e1df;padding:16px 0 0;margin-top:22px;display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.osc-nav a{display:inline-flex;align-items:center;min-height:34px;padding:7px 10px;border-radius:5px;background:#e8f2ee;text-decoration:none}
.osc-nav select{max-width:100%;font:inherit;min-height:34px;padding:6px 8px}.osc-lab-feedback{display:inline-flex;align-items:center;min-height:34px;padding:7px 10px;border-radius:5px;background:#e8f2ee;text-decoration:none}
@media(max-width:640px){.osc-nav a,.osc-nav select,.osc-lab-feedback,.osc-exact-row input{min-height:44px}}
.osc-reset{display:inline-block;margin:12px 0 0}
.osc-workspace{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);gap:18px;align-items:start;background:#eef5f4;padding:14px;border-radius:10px;margin:14px 0}
.osc-workspace>div{min-width:0}.osc-workspace svg,.osc-workspace canvas{max-width:100%;height:auto;display:block}
@media(max-width:800px){.osc-workspace{grid-template-columns:1fr;padding:10px}}
@media(max-width:520px){.tool-page,.tool-page .tool,.circuit-stage{min-width:0;max-width:100%}}
`;document.head.append(style);
const tool=document.querySelector('main .tool');if(!tool)return;
const nav=document.createElement('nav');nav.className='osc-nav';nav.setAttribute('aria-label','Laboratory catalogue and feedback');const idx=group.labs.findIndex(l=>l[0]===page);
function link(label,url){let a=document.createElement('a');a.textContent=label;a.href=url;nav.append(a)}
const contextualTargets=new Set([...document.querySelectorAll('.related-labs a')].map(anchor=>anchor.getAttribute('href')));
const previous=group.labs[idx-1],next=group.labs[idx+1];
if(previous&&!contextualTargets.has(previous[0]))link('← '+previous[1],previous[0]);
link('All tools','./#tools');
if(next&&!contextualTargets.has(next[0]))link(next[1]+' →',next[0]);
const related=document.createElement('select');related.setAttribute('aria-label','Other '+group.name+' laboratories');
related.append(new Option('More '+group.name.toLowerCase()+' tools',''));for(const [url,name] of group.labs)if(url!==page)related.append(new Option(name,url));related.onchange=()=>{if(related.value)location.href=related.value};if (group.labs.length > 1) nav.append(related);
const labTitle=tool.querySelector('h1')?.textContent.trim()||document.title.replace(/\s*\|\s*Open Science Learning$/,'').trim();
const feedback=document.createElement('a');feedback.className='osc-lab-feedback';feedback.textContent='Feedback about this lab';feedback.href='https://docs.google.com/forms/d/e/1FAIpQLSclkk9ji47DVlyEZXpznxDci9oNni22uIK0XmsCZvtg6NJVTA/viewform?usp=pp_url&entry.2048646645='+encodeURIComponent(labTitle);feedback.target='_blank';feedback.rel='noopener noreferrer';nav.append(feedback);tool.append(nav);
const editors=new Map();let uid=0;
const editorValue=range=>window.OSCUtils?.rangeDisplayValue?.(range)??range.value;
function attach(range){
 if(editors.has(range)||range.dataset.oscNoExact!==undefined||page==='acoustic-impedance.html'&&['z1','z2'].includes(range.id))return;
 const row=document.createElement('div');row.className='osc-exact-row';const label=document.createElement('label');const edit=document.createElement('input');edit.type='number';edit.id='osc-value-'+(++uid);edit.min=range.min||'0';edit.max=range.max||'100';edit.step=range.step||'1';edit.value=editorValue(range);edit.inputMode='decimal';label.htmlFor=edit.id;label.textContent='Set value';const originalLabel=range.labels?.[0]?.textContent?.trim()||range.getAttribute('aria-label')||range.id;edit.setAttribute('aria-label','Exact value: '+originalLabel);row.append(label,edit);range.after(row);editors.set(range,edit);
 // Keep the existing experiment listeners authoritative; numeric entries respect the original range and increment.
 function apply(){if(edit.value===''||range.dataset.displayDecimals!==undefined&&edit.value===editorValue(range)){edit.value=editorValue(range);return}const v=Number(edit.value);if(!Number.isFinite(v)){edit.value=editorValue(range);return}range.value=String(v);edit.value=editorValue(range);range.dispatchEvent(new Event('input',{bubbles:true}));range.dispatchEvent(new Event('change',{bubbles:true}));}
 edit.addEventListener('change',apply);edit.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();edit.blur()}});
 range.addEventListener('input',()=>{if(document.activeElement!==edit)edit.value=editorValue(range)});
}
function scan(){for(const range of tool.querySelectorAll('input[type=range]'))attach(range);for(const [range,edit] of editors){if(!range.isConnected){edit.parentElement?.remove();editors.delete(range)}else if(document.activeElement!==edit&&edit.value!==editorValue(range))edit.value=editorValue(range)}}
scan();
// Only react to changes in the actual control structure, not to graph or SVG redraws.
const containsRange=node=>node.nodeType===1&&(node.matches('input[type=range]')||node.querySelector('input[type=range]'));
let queued=false;
const observer=new MutationObserver(records=>{if(queued)return;if(!records.some(r=>[...r.addedNodes,...r.removedNodes].some(containsRange)))return;queued=true;requestAnimationFrame(()=>{queued=false;scan()})});
observer.observe(tool,{childList:true,subtree:true});
// Sliders moved programmatically by a simulation still need their numeric readout refreshed.
setInterval(()=>{for(const [range,edit] of editors)if(document.activeElement!==edit&&edit.value!==editorValue(range))edit.value=editorValue(range)},250);
// Full reset restores the original page state, including all internal simulation histories.
const reset=document.createElement('button');reset.type='button';reset.className='osc-reset';reset.textContent='Restore default settings';reset.addEventListener('click',()=>{for(const input of tool.querySelectorAll('input,select,textarea'))input.setAttribute('autocomplete','off');const url=new URL(location.href);url.searchParams.set('_reset',String(Date.now()));url.hash='';location.replace(url.href)});tool.insertBefore(reset,nav);
})();
