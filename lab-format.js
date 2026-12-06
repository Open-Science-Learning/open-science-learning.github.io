/* Shared scientific number formatting. */
function scientificDisplay(value,digits=3,force=false){let v=Number(value);if(!Number.isFinite(v))return String(v);if(v===0)return '0';let rounded=Number(v.toPrecision(digits));if(!force&&Math.abs(rounded)>=.001&&Math.abs(rounded)<10000)return String(rounded);let [a,b]=v.toExponential(digits-1).split('e');return a+' × 10'+String(Number(b)).split('').map(c=>({'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'})[c]).join('')}

function scientificDisplay3(value){return scientificDisplay(value,3)}
