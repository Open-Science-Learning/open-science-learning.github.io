import { createIsolatedPage, launchBrowser, resolveBrowserName } from './test-harness.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const engine=resolveBrowserName(),browser=await launchBrowser({browserName:engine}),dir='stage4e-screenshots/'+engine;
await mkdir(dir,{recursive:true});
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,a+' != '+b);
try{for(const [label,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
const page=await createIsolatedPage(browser,{viewport,reducedMotion:'reduce',hasTouch:label==='mobile'});
for(const name of ['electric-field','magnetic-force','induction','capacitor-rc','ac-rlc','first-law','bridge-rectifier','collisions','energy','forces','moments','momentum-2d','acoustic-impedance']){
await page.goto('http://127.0.0.1:8000/'+name+'.html');await page.locator('main').waitFor();
const set=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},v);
const read=id=>page.locator('#'+id).innerText();
const shot=tag=>page.screenshot({path:dir+'/'+name+'-'+tag+'-'+label+'.png',fullPage:true});
await shot('default');
if(name==='acoustic-impedance'){
  await page.locator('#match').click();
  assert.equal(await page.locator('#z1Exact').inputValue(),await page.locator('#z2Exact').inputValue());
  assert.equal(await read('result'),'Reflected: 0 W/m² (0%) · Transmitted: 50 W/m² (100%)');
  assert.equal(await page.locator('#viz path').count(),2);
  await shot('matched');
  const incidentImpedance=Number(await page.locator('#z1Exact').inputValue());
  const transmittedEditor=page.locator('#z2Exact');
  await transmittedEditor.fill(String(3*incidentImpedance));
  await transmittedEditor.press('Tab');
  near(Number(await transmittedEditor.inputValue())/incidentImpedance,3);
  await set('i0',80);
  assert.equal(await read('result'),'Reflected: 20 W/m² (25%) · Transmitted: 60 W/m² (75%)');
  assert.equal(await page.locator('#viz path').count(),3);
  const markers=await page.locator('#graph circle').evaluateAll(circles=>
    circles.map(circle=>Number(circle.getAttribute('cy'))));
  assert.equal(markers.length,2);
  near(markers[0],177.5);
  near(markers[1],82.5);
  await shot('three-to-one');
  await page.locator('#air').click();
  assert.match(await read('result'),/99\.89%.*0\.1066%/);
  await shot('tissue-air');
}
if(name==='electric-field'){
  for(const id of ['a','b']){
    const markers=page.locator(`[data-drag="${id}"] circle`);
    assert.equal(await markers.count(),2);
    for(const [index,delta] of [[0,20],[1,-27]]){
      const marker=markers.nth(index);
      await marker.scrollIntoViewIfNeeded();
      const box=await marker.boundingBox();
      assert.ok(box);
      const x=box.x+box.width/2,y=box.y+box.height/2;
      const original=await page.locator('#'+id).inputValue();
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+delta,y,{steps:5});
      await page.mouse.up();
      const position=await page.locator('#'+id).inputValue();
      assert.notEqual(position,original);
      const expected=86+(Number(position)+4)*601/8;
      for(const cx of await markers.evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('cx')))))near(cx,expected);
      assert.equal(await page.locator('#'+id+' + .osc-exact-row input').inputValue(),position);
    }
  }
  await shot('shared-charge-positions');
  const slider=page.locator('#a');
  const exact=page.locator('#a + .osc-exact-row input');
  const markerA=page.locator('[data-drag="a"] circle');
  async function expectPosition(position){
    near(Number(await slider.inputValue()),position);
    near(Number(await exact.inputValue()),position);
    for(const cx of await markerA.evaluateAll(nodes=>nodes.map(node=>Number(node.getAttribute('cx')))))near(cx,86+(position+4)*601/8);
  }
  await slider.press('Home');
  await expectPosition(Number(await slider.getAttribute('min')));
  await exact.fill('1');
  await exact.press('Tab');
  await expectPosition(1);
  await page.setViewportSize({width:label==='mobile'?768:390,height:900});
  await expectPosition(1);
  await page.locator('#reference').click();
  await expectPosition(0);
  await page.setViewportSize(viewport);
  if(engine==='chromium'&&label==='mobile'){
    const session=await page.context().newCDPSession(page);
    try{
      for(const [index,distance] of [[0,25],[1,-25]]){
        const marker=markerA.nth(index);
        await marker.scrollIntoViewIfNeeded();
        const box=await marker.boundingBox();
        assert.ok(box);
        const x=box.x+box.width/2,y=box.y+box.height/2;
        const before=await slider.inputValue();
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+distance,y}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        const position=await slider.inputValue();
        assert.notEqual(position,before);
        assert.ok((Number(position)-Number(before))*distance>0);
        await expectPosition(Number(position));
      }
      await shot('touch-charge-positions');
    }finally{await session.detach();}
  }

}
if(name==='electric-field'){await page.locator('#reference').click();const a=await page.evaluate(()=>[...document.querySelectorAll('[data-probe]')].map(e=>Number(e.dataset.value)));assert.equal(a.length,2);a.forEach(v=>near(v,8.9875517923));await shot('reference');await set('p',0);assert.match(await read('result'),/undefined/);await shot('singularity');await set('b',0);await set('q2',-1);assert.match(await read('result'),/Potential: 0 V.*Electric field: 0 N\/C/);}
if(name==='forces'){
  const diagram=page.locator('#force');
  const exactValue=async(id,value)=>{
    const editor=page.locator('#'+id+' + .osc-exact-row input');
    await editor.fill(String(value));
    await editor.press('Tab');
    assert.equal(await page.locator('#'+id).inputValue(),String(value));
  };
  const expectResult=async(force,acceleration)=>{
    assert.equal(await read('acc'),`Net force: ${force} N · Acceleration: ${acceleration} m/s²`);
  };
  await expectResult(20,'4.00');
  const initialDiagram=await diagram.evaluate(canvas=>canvas.toDataURL());
  await exactValue('opp',30);
  await expectResult(0,'0.00');
  assert.notEqual(await diagram.evaluate(canvas=>canvas.toDataURL()),initialDiagram);
  await shot('balanced');
  await exactValue('opp',10);
  await exactValue('mass',10);
  await expectResult(20,'2.00');
  await shot('double-mass');
  await exactValue('opp',50);
  await expectResult(-20,'-2.00');
  await shot('leftward-net-force');
}
if(name==='magnetic-force'){await set('b',1);await set('i',5);await set('l',.2);await set('a',90);assert.match(await read('result'),/Wire force: 1 N/);await shot('maximum');await set('i',-5);assert.match(await read('result'),/Wire force: -1 N/);await shot('reversed');await set('a',180);assert.match(await read('result'),/Wire force: 0 N/);}
if(name==='induction'){await set('turns',500);await set('strength',2);await set('speed',1);const a=await page.evaluate(()=>[voltage(.5,1),voltage(-.5,1),voltage(0,1),voltage(.5,0)]);near(a[0],2*Math.exp(-.5));near(a[1],-2*Math.exp(-.5));near(a[2],0);near(a[3],0);await page.evaluate(()=>{frozen=true;move(.5,1000,1);sample(1000,emf,true);draw()});await shot('moving');await page.locator('#reset').click();assert.match(await read('result'),/0\.000 V/);}
if(name==='capacitor-rc'){await set('v',10);await set('r',10);await set('c',100);const a=await page.evaluate(()=>[tau(),OSCModels.rcVoltage(0,10,1,1),OSCModels.rcVoltage(10,0,1,1)]);near(a[0],1);near(a[1],10*(1-1/Math.E));near(a[2],10/Math.E);await page.evaluate(()=>{switchTo('charge');paused=true;t=1;vc=OSCModels.rcVoltage(0,10,1,tau());i=(10-vc)/10;history.push([t,vc,i]);update()});await shot('charged');await page.locator('#reset').click();}
if(name==='ac-rlc'){const a=await page.evaluate(()=>OSCModels.acRlc(1/(2*Math.PI*Math.sqrt(.2*50e-6)),50,.2,50e-6,10,'RLC'));near(a.Z,50);near(a.I,.2);near(a.phi,0);near(a.P,2);await set('f',50.3);await set('r',10);await set('v',20);await shot('near-resonance');await set('f',500);await shot('high-frequency');}
if(name==='first-law'){
  const volume=page.locator('#vol');
  const exact=page.locator('#vol + .osc-exact-row input');
  await exact.fill('2.5');
  await exact.press('Tab');
  assert.equal(await volume.inputValue(),'2.5');
  const scene = page.locator('#labScene');
  const readApparatus = async (y) => parseFloat(await scene.locator(`text[x="450"][y="${y}"]`).textContent());
  // For a monatomic ideal gas, halving V at constant entropy multiplies T by 2^(2/3).
  near(await readApparatus(50),476.22,0.51);
  near(await readApparatus(75),316.74,0.51);
  assert.match(await read('result'),/Q: 0 J.*Work done on gas: 440 J.*ΔU: 440 J/);
  const pathPoints = await scene.locator('polyline').getAttribute('points');
  const [plotX, plotY] = pathPoints.trim().split(/\s+/).at(-1).split(',').map(Number);
  near(plotX,111.875);
  near(plotY,265.4746,0.01);
  await shot('adiabatic-compression');
  await page.locator('#reset').click();
  assert.equal(await volume.inputValue(),'5');
  assert.equal(await exact.inputValue(),'5');
  assert.match(await read('result'),/Q: 0 J.*Work done on gas: 0 J.*ΔU: 0 J/);
  await page.locator('#apply').click();
  assert.match(await read('result'),/Q: 50 J.*Work done on gas: 0 J.*ΔU: 50 J/);
  near(await readApparatus(50),320.05,0.51);
  near(await readApparatus(75),106.43,0.51);
  await shot('reset-and-heat');
  const pressureAxis = page.getByRole('combobox',{name:'Pressure axis maximum',exact:true});
  await page.locator('#heat + .osc-exact-row input').focus();
  for(const control of [page.locator('#apply'),page.locator('#reset'),pressureAxis]){
    await page.keyboard.press('Tab');
    assert.ok(await control.evaluate(element=>element===document.activeElement));
  }
  await page.keyboard.press('ArrowDown');
  assert.equal(await pressureAxis.inputValue(),'1000');
  assert.ok(await pressureAxis.evaluate(control=>control.matches(':focus-visible')));
  await shot('pressure-axis-keyboard');
  await volume.focus();
  await volume.press('ArrowRight');
  assert.equal(await volume.inputValue(),'5.1');
  assert.equal(await exact.inputValue(),'5.1');
  await shot('volume-keyboard');
  if(label==='mobile'){
    await volume.scrollIntoViewIfNeeded();
    const box=await volume.boundingBox();
    assert.ok(box);
    await page.touchscreen.tap(box.x+box.width*0.75,box.y+box.height/2);
    const touchedVolume=await volume.inputValue();
    assert.ok(Number(touchedVolume)>5.1);
    assert.equal(await exact.inputValue(),touchedVolume);
    await shot('volume-touch');
  }
  // Stage 6A.2: independent references from the ideal-gas equation and
  // reversible process integrals; compare state, controls and rendered endpoint.
  const gasR=1.6628,cv=2.4942,cp=4.157;
  const heatEditor=page.locator('#heat + .osc-exact-row input');
  const selectMode=async(mode)=>{
    await page.locator('#process').selectOption(mode);
    await page.locator('#reset').click();
    await set('pressureRange',500);
    await set('heat',50);
    assert.equal(await exact.isDisabled(),mode==='isoV');
    assert.equal(await volume.isDisabled(),mode==='isoV');
    assert.equal(await heatEditor.isDisabled(),mode==='adiabatic');
    assert.equal(await page.locator('#apply').isDisabled(),mode==='adiabatic');
  };
  const checkState=async(v,t,q,w)=>{
    const p=gasR*t/v;
    const actual=await page.evaluate(()=>({V,T,Q,W}));
    near(actual.V,v,1e-8);near(actual.T,t,1e-8);
    near(actual.Q,q,1e-7);near(actual.W,w,1e-7);
    near(actual.Q-actual.W,cv*(actual.T-300),1e-7);
    near(Number(await volume.inputValue()),v,1e-8);
    const displayedVolume=String(Number(v.toFixed(3)));
    assert.equal(await exact.inputValue(),displayedVolume);
    assert.equal(await page.locator('#volo').textContent(),displayedVolume+' L');
    near(await readApparatus(50),t,0.51);
    near(await readApparatus(75),p,0.51);
    const points=await scene.locator('polyline').getAttribute('points');
    const [x,y]=points.trim().split(/\s+/).at(-1).split(',').map(Number);
    near(x,75+(v-2)*590/8,1e-6);
    near(y,370-p*165/500,1e-6);
    const marker=scene.locator('.pv-current-state');
    near(Number(await marker.getAttribute('cx')),x,1e-6);
    near(Number(await marker.getAttribute('cy')),y,1e-6);
  };
  const checkCurve=async(kind)=>{
    const points=(await scene.locator('polyline').getAttribute('points')).trim().split(/\s+/).map(s=>s.split(',').map(Number));
    assert.ok(points.length>=(kind==='isoT'||kind==='adiabatic'?3:2));
    for(const [x,y] of points){
      const v=2+(x-75)*8/590,p=(370-y)*500/165;
      if(kind==='isoT')near(p*v,gasR*300,1e-6);
      if(kind==='adiabatic')near(p*Math.pow(v,5/3),gasR*300*Math.pow(5,2/3),1e-6);
      if(kind==='isoP')near(p,gasR*300/5,1e-6);
      if(kind==='isoV')near(v,5,1e-6);
    }
  };
  await selectMode('isoT');
  await page.locator('#apply').click();
  await checkState(5*Math.exp(50/(gasR*300)),300,50,50);
  await checkCurve('isoT');
  await shot('isothermal-heat');
  await set('heat',-50);await page.locator('#apply').click();
  await checkState(5,300,0,0);
  await exact.fill('4');await exact.press('Tab');
  await checkState(4,300,gasR*300*Math.log(4/5),gasR*300*Math.log(4/5));
  await shot('isothermal-compression');
  await selectMode('isoP');
  await page.locator('#apply').click();
  const hot=300+50/cp;
  await checkState(5*hot/300,hot,50,gasR*(hot-300));
  await checkCurve('isoP');
  await shot('isobaric-heat');
  await set('heat',-50);await page.locator('#apply').click();
  await checkState(5,300,0,0);
  await exact.fill('6');await exact.press('Tab');
  await checkState(6,360,cp*60,gasR*60);
  await shot('isobaric-expansion');
  await selectMode('isoV');
  await page.locator('#apply').click();
  await checkState(5,300+50/cv,50,0);
  const apparatus=page.locator('#viz');
  await apparatus.scrollIntoViewIfNeeded();
  const coords=await apparatus.evaluate(svg=>[240,310].map(x=>{
    const p=svg.createSVGPoint();p.x=x;p.y=80;
    const s=p.matrixTransform(svg.getScreenCTM());return {x:s.x,y:s.y};
  }));
  await page.mouse.move(coords[0].x,coords[0].y);await page.mouse.down();
  await page.mouse.move(coords[1].x,coords[1].y,{steps:4});await page.mouse.up();
  await checkState(5,300+50/cv,50,0);
  await checkCurve('isoV');
  await shot('isochoric-locked-piston');
  await selectMode('adiabatic');
  await exact.fill('4');await exact.press('Tab');
  const compressed=300*Math.pow(5/4,2/3);
  await checkState(4,compressed,0,cv*(300-compressed));
  await checkCurve('adiabatic');
  await shot('adiabatic-constrained');
  await exact.fill('5');await exact.press('Tab');
  await checkState(5,300,0,0);
  await selectMode('free');

}
if(name==='bridge-rectifier'){
  const graph=page.locator('.lab-graphs svg');
  assert.ok(await graph.isVisible());
  await page.locator('#step').click();
  assert.equal(await page.locator('#p').inputValue(),'95');
  assert.equal(await page.locator('#run').getAttribute('aria-pressed'),'false');
  const phaseControl=page.locator('#p');
  const exactPhase=page.locator('#p + .osc-exact-row input');
  assert.equal(await exactPhase.inputValue(),'95');
  await shot('paused-step');
  await page.locator('#run').click();
  await page.waitForFunction(()=>Number(document.querySelector('#p').value)>95);
  await page.locator('#run').click();
  assert.equal(await exactPhase.inputValue(),await phaseControl.inputValue());
  assert.ok(await graph.isVisible());
  const pausedPhase=await phaseControl.inputValue();
  await page.setViewportSize({width:768,height:900});
  await graph.scrollIntoViewIfNeeded();
  const graphBox=await graph.boundingBox();
  assert.ok(graphBox && graphBox.width>0 && graphBox.height>0);
  assert.ok(graphBox.x>=0 && graphBox.x+graphBox.width<=768.5);
  assert.equal(await phaseControl.inputValue(),pausedPhase);
  assert.equal(await exactPhase.inputValue(),pausedPhase);
  await shot('paused-after-tablet-resize');
  await page.setViewportSize(viewport);
  await exactPhase.focus();
  await page.keyboard.press('Shift+Tab');
  assert.ok(await phaseControl.evaluate(control=>control===document.activeElement && control.matches(':focus-visible')));
  await phaseControl.press('ArrowRight');
  assert.equal(await phaseControl.inputValue(),String(Number(pausedPhase)+1));
  assert.equal(await exactPhase.inputValue(),await phaseControl.inputValue());
  await shot('phase-keyboard');
assert.equal(await page.locator('#r').count(),0);assert.equal(await page.locator('#f').count(),0);await set('v',10);await set('p',90);assert.match(await read('result'),/Silicon \(1\.4 V drop\).*Load: 8\.6 V.*D1 \+ D4/);await shot('positive');await set('p',270);assert.match(await read('result'),/Load: 8\.6 V.*D2 \+ D3/);await shot('negative');await set('p',0);assert.match(await read('result'),/All diodes off/);await page.selectOption('#diodeModel','ideal');await set('p',90);assert.match(await read('result'),/Ideal \(0 V drop\).*Load: 10 V.*D1 \+ D4/);await set('p',0);assert.match(await read('result'),/Zero crossing \(off\)/);}
if(name==='collisions'){
  const canvas=page.locator('#plot');
  const playback=page.locator('#playPause');
  const frame=()=>canvas.evaluate(element=>element.toDataURL());
  const before=await frame();
  // With 3 kg at 3 m/s and 2 kg at -1 m/s, the default elastic trial
  // conserves 7 kg·m/s of momentum and 14.5 J of kinetic energy.
  const result=/Final velocities: -0\.20, 3\.80 m\/s.*Momentum before\/after: 7\.00.*KE: 14\.50 → 14\.50 J/;
  assert.match(await read('result'),result);
  await page.locator('#playFaster').click();
  await page.locator('#playFaster').click();
  await page.locator('#run').click();
  await page.waitForFunction(()=>document.querySelector('#playPause').textContent==='Replay');
  assert.notEqual(await frame(),before);
  assert.match(await read('result'),result);
  await shot('after-collision');
  await page.locator('#reset').click();
  assert.equal(await playback.innerText(),'Resume');
  assert.equal(await frame(),before);
  assert.match(await read('result'),result);
  await shot('after-reset');
}
if(name==='energy'){
  const canvas=page.locator('#plot');
  const frame=()=>canvas.evaluate(element=>element.toDataURL());
  await set('height',10);
  assert.match(await read('result'),/Height: 10\.00 m.*Speed: 0\.00 m\/s.*Total energy: 196\.20 J/);
  const release=await frame();
  await set('fraction',50);
  assert.match(await read('result'),/Height: 5\.00 m.*Speed: 9\.90 m\/s.*Total energy: 196\.20 J/);
  assert.notEqual(await frame(),release);
  await shot('half-descent');
  await page.locator('#run').click();
  await page.waitForFunction(()=>Number(document.querySelector('#fraction').value)>55);
  await page.locator('#run').click();
  assert.equal(await page.locator('#run').getAttribute('aria-pressed'),'false');
  assert.match(await read('result'),/Total energy: 196\.20 J/);
  await page.locator('#reset').click();
  assert.equal(await page.locator('#fraction').inputValue(),'0');
  assert.equal(await frame(),release);
  assert.match(await read('result'),/Height: 10\.00 m.*Speed: 0\.00 m\/s.*Total energy: 196\.20 J/);
  await shot('reset-to-release');
  await set('mass',10);
  await set('height',30);
  assert.match(await read('result'),/Height: 30\.00 m.*Speed: 0\.00 m\/s.*Total energy: 2943\.00 J/);
  // The shared exact editor polls programmatically updated sliders.
  await page.waitForFunction(()=>{
    const fraction=document.querySelector('#fraction');
    return fraction.nextElementSibling.querySelector('input').value===fraction.value;
  });
  await shot('maximum-energy');
}
if(name==='moments'){
  assert.match(await read('result'),/Anticlockwise: 30 N·m.*Clockwise: 30 N·m.*Net: 0 N·m/);
  const pivot=page.locator('path[data-drag="pivot"]');
  await pivot.scrollIntoViewIfNeeded();
  const points=await pivot.evaluate(element=>{
    const svg=element.ownerSVGElement;
    const matrix=svg.getScreenCTM();
    const bounds=element.getBBox();
    return [0,75].map(offset=>{
      const point=svg.createSVGPoint();
      point.x=bounds.x+bounds.width/2+offset;
      point.y=bounds.y+bounds.height*0.7;
      const {x,y}=point.matrixTransform(matrix);
      return {x,y};
    });
  });
  await page.mouse.move(points[0].x,points[0].y);
  await page.mouse.down();
  await page.mouse.move(points[1].x,points[1].y,{steps:4});
  await page.mouse.up();
  assert.equal(Number(await page.locator('#p').inputValue()),2.5);
  assert.match(await read('result'),/Anticlockwise: 45 N·m.*Clockwise: 15 N·m.*Net: 30 N·m/);
  await shot('pivot-drag');
  await set('w1',10);
  assert.match(await read('result'),/Anticlockwise: 15 N·m.*Clockwise: 15 N·m.*Net: 0 N·m/);
  await shot('unequal-balanced-loads');
  await page.locator('#reset').click();
  assert.equal(Number(await page.locator('#p').inputValue()),2);
  assert.match(await read('result'),/Anticlockwise: 30 N·m.*Clockwise: 30 N·m.*Net: 0 N·m/);
}
if(name==='momentum-2d'){
  await set('a',30);
  const rows=await page.locator('#components tbody tr').evaluateAll(elements=>
    elements.map(row=>Array.from(row.cells).slice(1).map(cell=>Number(cell.textContent))));
  assert.deepEqual(rows.map(row=>row.slice(0,2)),[[0.34,0],[0,0]]);
  // Equal masses at a 30-degree impact split the incoming momentum
  // into orthogonal normal and tangential components.
  const reference=[[0.085,-0.34*Math.sqrt(3)/4],[0.255,0.34*Math.sqrt(3)/4]];
  for(const [i,row] of rows.entries()){
    near(row[2],reference[i][0],0.0006);
    near(row[3],reference[i][1],0.0006);
  }
  await page.locator('#run').click();
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#viz text'))
    .some(element=>element.textContent==='After impact'));
  await page.locator('#playPause').click();
  await shot('after-impact');
  await page.locator('#reset').click();
  assert.match(await read('result'),/Simulated time: 0 s/);
  assert.ok((await page.locator('#viz text').allTextContents()).includes('Before impact'));
}
await shot('boundary');
}await page.close();
}}finally{await browser.close()}
console.log('Stage 4E audit complete: '+engine);
