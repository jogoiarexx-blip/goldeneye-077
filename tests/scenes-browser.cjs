// Pausa de cena, perda de toque, troca de controle e retomada em WebGL.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    await p.tap('#btn-start-mission');
    await p.waitForFunction(()=>gameInstance.cutsceneTimer>0);
    await p.tap('#btn-pause-cutscene');
    const snapshot=()=>p.evaluate(()=>{
      const g=gameInstance;
      return [g.appState,g.cutsceneTimer,g.simulationTime,...g.camera.position.toArray(),
        ...g.camera.quaternion.toArray(),document.querySelector('#scene-progress').style.transform];
    });
    assert.equal(await p.locator('#btn-pause-cutscene').getAttribute('aria-pressed'),'true');
    const before=await snapshot();
    assert.equal(before[0],'CUTSCENE_INTRO');
    await p.waitForFunction(()=>gameInstance.audio.ctx.state==='suspended');
    if(process.env.SCENE_SHOT)await p.screenshot({path:process.env.SCENE_SHOT});
    await p.focus('#btn-pause-cutscene');
    await p.keyboard.press('Space');
    assert.equal(await p.evaluate(()=>gameInstance.scenePaused),true);
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    assert.deepEqual(await snapshot(),before);
    await p.keyboard.press('p');
    await p.waitForFunction(t=>gameInstance.cutsceneTimer>t&&gameInstance.audio.ctx.state==='running',before[1]);
    const cancelled=await p.evaluate(()=>{
      const el=document.querySelector('#btn-skip-cutscene');
      const fire=type=>el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:17}));
      fire('pointerdown');gameInstance.update(.05);
      const held=gameInstance.skipHoldTime;
      fire('pointercancel');
      return [held,gameInstance.skipHoldTime,gameInstance.isHoldingSkip];
    });
    assert.deepEqual(cancelled,[.05,0,false]);
    await p.keyboard.down('Space');
    await p.waitForFunction(()=>gameInstance.appState==='PLAYING',null,{timeout:45000});
    await p.keyboard.up('Space');
    const pad=await p.evaluate(()=>{
      const g=gameInstance;
      g.startOutroCutscene();
      const pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true});
      const press=i=>{pad.buttons[i].pressed=true;g.pollGamepad(.02)};
      const release=i=>{pad.buttons[i].pressed=false;g.pollGamepad(.02)};
      press(9);release(9);
      const paused=g.scenePaused;
      press(9);release(9);
      press(0);g.update(.03);
      const skip=g.isHoldingSkip;
      release(0);
      return [paused,g.scenePaused,skip,g.skipHoldTime,g.appState];
    });
    assert.deepEqual(pad,[true,false,true,0,'CUTSCENE_OUTRO']);
    await p.keyboard.press('p');
    const outro=await snapshot();
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    assert.deepEqual(await snapshot(),outro);
    await p.tap('#btn-pause-cutscene');
    await p.keyboard.down('Space');
    await p.waitForFunction(()=>gameInstance.appState==='RESULTS',null,{timeout:45000});
    await p.keyboard.up('Space');
    assert.deepEqual(errors,[]);
    console.log('OK cenas Dam: pausa, som, câmera, toque, teclado, controle virtual, cancelamento e resultados.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
