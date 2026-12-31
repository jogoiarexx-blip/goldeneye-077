'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const key='ge077_cp3_dam_00_AGENT';
    await page.evaluate(()=>{
      const g=gameInstance;
      g.startMission();g.finishIntroCutscene();
      g.stats.timeElapsed=10;g.player.hp=86;
      g.togglePauseQWatch();document.getElementById('cp-save').click();g.togglePauseQWatch();
      g.stats.timeElapsed=20;g.player.hp=70;g.savePoint(true);
      g.stats.timeElapsed=30;g.player.hp=45;g.savePoint(true);
      g.failMission('Teste');
    });
    const options=id=>page.evaluate(id=>Array.from(document.getElementById(id+'-slot').options,o=>o.value),id);
    assert.deepEqual(await options('cp-retry'),['','_previous','_manual']);
    await page.setViewportSize({width:844,height:390});
    await page.evaluate(()=>{
      const panel=document.querySelector('#screen-results>.mi6-panel');
      const button=document.getElementById('cp-retry');
      button.scrollIntoView({block:'center'});
      const rect=button.getBoundingClientRect();
      if(rect.bottom>innerHeight||rect.top<0||panel.scrollWidth>panel.clientWidth+1)throw Error('Retorno fora da tela');
    });
    await page.reload();
    assert.deepEqual(await options('cp-menu'),['','_previous','_manual']);
    const pick=(id,suffix)=>page.evaluate(({id,suffix})=>{
      const g=gameInstance;
      document.getElementById(id+'-slot').value=suffix;
      document.getElementById(id).click();
      return [g.appState,g.stats.timeElapsed,g.player.hp];
    },{id,suffix});
    assert.deepEqual(await pick('cp-menu','_manual'),['PLAYING',10,86]);
    await page.evaluate(()=>gameInstance.togglePauseQWatch());
    assert.deepEqual(await pick('cp-pause','_previous'),['PLAYING',20,70]);
    // Simula falha da reconstrução apenas no ponto mais recente.
    await page.evaluate(key=>{
      const x=JSON.parse(localStorage[key]);x.warnings={};localStorage[key]=JSON.stringify(x);
      gameInstance.failMission('Teste');
    },key);
    assert.deepEqual(await pick('cp-retry',''),['PLAYING',20,70]);
    assert.ok(await page.evaluate(key=>localStorage[key]&&localStorage[key+'_manual'],key));
    await page.evaluate(key=>{localStorage[key]='{'},key);
    await page.reload();
    assert.deepEqual(await options('cp-menu'),['_previous','_manual']);
    assert.deepEqual(await pick('cp-menu','_previous'),['PLAYING',20,70]);
    await page.evaluate(key=>{
      localStorage[key]=localStorage[key+'_previous'];
      const g=gameInstance;
      Storage.prototype.setItem=()=>{throw new DOMException('Quota','QuotaExceededError')};
      g.stats.timeElapsed=40;g.player.hp=35;
      if(!g.savePoint(true).includes('sessão'))throw Error('Faltou aviso');
      g.failMission('Teste');
    },key);
    assert.deepEqual(await pick('cp-retry',''),['PLAYING',40,35]);
    await page.reload();
    assert.deepEqual(await pick('cp-menu',''),['PLAYING',20,70]);
    await page.evaluate(key=>{
      const legacy=JSON.parse(localStorage[key]);
      delete legacy.savedAt;
      localStorage[key]=JSON.stringify(legacy);
      localStorage.removeItem(key+'_previous');
      localStorage.removeItem(key+'_manual');
    },key);
    await page.reload();
    assert.deepEqual(await pick('cp-menu',''),['PLAYING',20,70]);
    await page.evaluate(()=>{
      const g=gameInstance;
      g.savePoint();g.savePoint(true);g.completeMissionSuccess();
    });
    assert.deepEqual(await page.evaluate(k=>Object.keys(localStorage).filter(id=>id.startsWith(k)),key),[]);
    assert.deepEqual(errors,[]);
    console.log('OK manual, automático, reserva, recarga, corrupção, cota, legado e limpeza');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
