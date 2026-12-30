// Teste de estados com WebGL. A saída é acionada pelo teste, sem simular vitória por objetivos.
'use strict';
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const url = process.env.GAME_TEST_URL || 'http://127.0.0.1:8765/';
const dir = process.env.QA_DIR || 'qa-webgl';
const missions = ['dam','facility','runway','surface1','bunker1','silo','frigate','surface2','bunker2','statue'];
const difficulties = ['AGENT','SECRET_AGENT','00_AGENT'];
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
  });
  const page = await browser.newPage({viewport:{width:960,height:540}});
  const report = {browser:browser.version(),mode:'transições com saída acionada pelo teste',cases:[],errors:[]};
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('console',m=>{ if(m.type()==='error') report.errors.push(m.text().slice(0,500)); });
  page.on('response',r=>{if(r.status()>=400)report.errors.push([r.url(),r.status()])});
  page.on('requestfailed',r=>report.errors.push([r.url(),r.failure()?.errorText]));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin ?
    route.continue() : route.abort());
  const state=expected=>page.waitForFunction(s=>window.gameInstance?.appState===s,expected,{timeout:45000});
  const shot=name=>page.screenshot({path:dir+'/'+name+'.png',timeout:10000});
  try{
    await page.goto(url);
    await state('MENU');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('#campaign-progress').textContent(),'3 DE 10 DISPONÍVEIS');
    assert.equal(await page.locator('[id^=screen-]:visible').count(),1);
    await shot('menu');
    // Cliques e teclado reais, também no painel baixo com rolagem.
    await page.click('[data-mission="dam"]');
    await page.click('[data-diff="AGENT"]');
    await page.click('#btn-start-mission');
    await state('CUTSCENE_INTRO');
    await page.keyboard.down('Space');
    await state('PLAYING');
    await page.keyboard.up('Space');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>gameInstance.player.pos.z<39.95);
    await page.keyboard.up('w');
    await page.keyboard.press('Escape');
    await state('PAUSED');
    await page.click('#btn-qwatch-restart');
    await state('CUTSCENE_INTRO');
    await page.evaluate(()=>{
      const g=gameInstance;
      g.finishIntroCutscene();
      g.togglePauseQWatch();
      document.querySelector('#btn-qwatch-abort').click();
    });
    await state('MENU');
    report.keyboard=true;
    for (const id of missions) for(const diff of difficulties) {
      const row=await page.evaluate(({id,diff})=>{
        const g=gameInstance;
        const check=(ok,label)=>{if(!ok)throw Error(id+' '+diff+' '+label)};
        const get=s=>document.querySelector(s);
        const click=s=>get(s).click();
        const screen=(state,screenId)=>{
          check(g.appState===state,'estado '+g.appState);
          const visible=[...document.querySelectorAll('[id^=screen-]')].filter(n=>getComputedStyle(n).display!=='none');
          check(visible.length===1&&visible[0].id===screenId,'telas '+visible.map(n=>n.id));
        };
        screen('MENU','screen-dossier');
        click('[data-mission="'+id+'"]');
        click('[data-diff="'+diff+'"]');
        check(g.currentMissionId===id&&g.difficulty===diff,'seleção bloqueada');
        const cfg=MISSIONS_DATA[id].difficulties[diff];
        check(parseInt(get('[data-diff="'+diff+'"] [data-objective-count]').textContent)===cfg.objectives.length,'contagem');
        click('#btn-start-mission');
        screen('CUTSCENE_INTRO','screen-cutscene');
        check(get('#cutscene-subtitle').textContent.trim(),'legenda de entrada');
        const advance=state=>{
          for(let i=0;i<240&&g.appState===state;i++)g.update(1/30);
        };
        g.isHoldingSkip=diff==='SECRET_AGENT';
        advance('CUTSCENE_INTRO');
        g.isHoldingSkip=false;
        screen('PLAYING','screen-hud');
        check(g.objectives.length===cfg.objectives.length&&g.guards.length>0,'objetivos ou guardas');
        g.update(.02);
        const guide=get('#mission-guide')?.textContent;
        check(guide && guide.includes(g.nextDirective().label) &&
          !guide.includes('SEM ROTA'),'diretiva anterior ou sem rota');
        g.updateShadowBudget(performance.now());g.renderer.render(g.scene,g.camera);
        const {calls,triangles}=g.renderer.info.render;
        check(calls>0&&triangles>0&&!g.renderer.getContext().isContextLost(),'WebGL');
        check(g.camera.position.toArray().every(Number.isFinite),'câmera');
        check(Math.abs(g.camera.rotation.z)<.001,'rolagem da câmera após abertura');
        const root=g.levelBuilder.levelGroup;
        const env=g.levelBuilder.sceneryReport;
        check(env.mission===id&&env.batched>0,'agrupamento');
        check(root.getObjectByName('ground-detail'),'piso detalhado');
        const open=['dam','runway','surface1','surface2','frigate','statue'].includes(id);
        check(!!root.getObjectByName('horizon')===open,'horizonte');
        check(!!root.getObjectByName('tree-line')===(id.startsWith('surface')||id==='statue'),'vegetação');
        if(id==='silo'){
          const item=g.levelBuilder.interactables.find(i=>i.id==='silo_start');
          check(item.position.x<-.8&&item.position.distanceTo(g.player.pos)<=item.radius,'terminal');
          g.interact();
          check(item.completed&&g.levelBuilder.siloState.alarmStarted&&g.siloCountdown.remaining>0,'cronômetro');
        }
        const t=g.stats.timeElapsed;
        g.togglePauseQWatch();
        screen('PAUSED','screen-qwatch');
        g.update(.05);
        check(t===g.stats.timeElapsed,'tempo avançou durante pausa');
        click('#btn-qwatch-resume');
        screen('PLAYING','screen-hud');
        return {id,diff,objectives:g.objectives.length,guards:g.guards.length,calls,triangles,
          ...g.renderer.info.memory,heap:performance.memory?.usedJSHeapSize};
      },{id,diff});
      if(diff==='AGENT')await shot(id);
      await page.evaluate(diff=>{
        const g=gameInstance;
        g.startOutroCutscene();
        if(g.appState!=='CUTSCENE_OUTRO'||!document.querySelector('#cutscene-subtitle').textContent.trim())throw Error('saída');
        g.isHoldingSkip=diff==='SECRET_AGENT';
        for(let i=0;i<240&&g.appState==='CUTSCENE_OUTRO';i++)g.update(1/30);
        g.isHoldingSkip=false;
        if(g.appState!=='RESULTS')throw Error('resultados '+g.appState);
        document.querySelector('#btn-results-menu').click();
      },diff);
      await state('MENU');
      assert.deepEqual(report.errors,[]);
      const last=report.cases.at(-1);
      if(diff==='00_AGENT' && last?.id===id) {
        assert.ok(row.geometries<=last.geometries+12,id+' acumulou geometrias ao reiniciar');
      }
      report.cases.push(row);
      console.log(id,diff,row.calls,row.triangles);
    }
    report.returnToDam=await page.evaluate(()=>{
      const g=gameInstance;
      g.selectMission('dam');g.startMission();g.finishIntroCutscene();
      g.update(.02);g.updateShadowBudget(performance.now());g.renderer.render(g.scene,g.camera);
      return {...g.renderer.info.memory};
    });
    assert.ok(report.returnToDam.geometries<=report.cases[0].geometries+12,'acúmulo ao trocar de mapa');
    assert.ok(report.returnToDam.textures<=report.cases[0].textures+3,'acúmulo de texturas');
    await page.reload();
    await state('MENU');
    assert.equal(await page.locator('#campaign-progress').textContent(),'10 DE 10 DISPONÍVEIS');
    report.unlocksAfterReload=true;
    assert.deepEqual(report.errors,[]);
  }catch(e){
    report.failure=e.message;
    await shot('falha').catch(()=>{});
    throw e;
  }finally{
    fs.writeFileSync(dir+'/campanha.json',JSON.stringify(report,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
