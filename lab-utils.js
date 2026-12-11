/* Small helpers shared by laboratory pages. */
(()=>{
 const byId=id=>document.getElementById(id);
 const number=id=>Number(byId(id).value);
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const setResult=value=>{const output=byId('result');if(output)output.textContent=value};
 const rangeDisplayValue=range=>range.dataset.displayDecimals===undefined
   ?range.value
   :String(Number(Number(range.value).toFixed(Number(range.dataset.displayDecimals))));
 const updateRangeLabels=()=>document.querySelectorAll('input[type=range]').forEach(e=>byId(e.id+'o').textContent=rangeDisplayValue(e)+' '+e.dataset.unit);
 window.OSCUtils=Object.freeze({$:byId,number,clamp,setResult,rangeDisplayValue,updateRangeLabels});
})();
