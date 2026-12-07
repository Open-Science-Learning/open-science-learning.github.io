import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const window={};
runInNewContext(readFileSync(new URL('../lab-svg.js',import.meta.url),'utf8'),{window});
const count=(()=>{let made=0,drawn=0,count=0;const check=(ok,label)=>{if(!ok)throw Error(label);count++};const cache=window.OSCSvg.createGraphCache(()=>({id:++made}));const target={children:[],append(g){this.children.push(g)}};const draw=g=>{drawn++;g.path='reference'};
const a=cache.render('1',target,draw);check(made===1&&drawn===1,'initial render');target.children=[];const b=cache.render('1',target,draw);check(a===b&&drawn===1,'reuse identity');check(target.children[0]===a,'reattach');target.children=[];const c=cache.render('2',target,draw);check(c!==a&&drawn===2,'invalidate');check(c.path==='reference','content');try{cache.render('3',target,()=>{throw Error('expected')})}catch(e){check(e.message==='expected','propagate draw failure')}check(cache.render('2',target,draw)===c&&drawn===2,'failed render retains cache');return count;})();
console.log(JSON.stringify({suite:'SVG graph cache',assertions:count}));
