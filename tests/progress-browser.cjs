// Usa apenas um perfil temporário. Não sobrescreve o progresso do jogador.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:640,height:360}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const ids=await p.evaluate(()=>Object.keys(MISSIONS_DATA));
    assert.equal(ids.length,10);
    const state=()=>p.evaluate(()=>[
      gameInstance.currentMissionId,gameInstance.difficulty,gameInstance.levelBuilder.annex.id,
      document.querySelector('.mission-btn[aria-current=true]').dataset.mission,
      document.querySelector('.diff-btn[aria-pressed=true]').dataset.diff,
      document.querySelector('#campaign-progress').textContent
    ]);
    await p.evaluate(()=>{
      localStorage.ge007_resume=JSON.stringify({id:'statue',difficulty:'AGENT'});
      localStorage.ge007_bunker2_best_AGENT='-10';
      localStorage.ge007_runway_best_AGENT='01:65';
    });
    await p.reload();
    assert.deepEqual(await state(),['dam','00_AGENT','dam','dam','00_AGENT','3 DE 10 DISPONÍVEIS']);
    await p.evaluate(()=>{
      document.querySelector('[data-mission=runway]').click();
      document.querySelector('[data-diff=SECRET_AGENT]').click();
      document.querySelector('#btn-start-mission').click();
      gameInstance.failMission('Teste');
      document.getElementById('btn-results-next').click();
      if(gameInstance.appState!=='RESULTS')throw Error('Avanço após derrota');
    });
    await p.reload();
    assert.deepEqual(await state(),['runway','SECRET_AGENT','runway','runway','SECRET_AGENT','3 DE 10 DISPONÍVEIS']);
    await p.evaluate(()=>{
      const g=gameInstance;
      g.startMission();
      g.stats.timeElapsed=97;
      g.completeMissionSuccess();
      localStorage.removeItem('ge007_surface1_unlocked');
    });
    await p.reload();
    assert.deepEqual(await state(),['surface1','SECRET_AGENT','surface1','surface1','SECRET_AGENT','4 DE 10 DISPONÍVEIS']);
    await p.evaluate(ids=>{
      ids.slice(3,-1).forEach((id,i)=>localStorage.setItem('ge007_'+id+'_best_AGENT',i%2?'05:01':'285.52'));
      CampaignProgress.remember('statue','AGENT');
    },ids);
    await p.reload();
    assert.deepEqual(await state(),['statue','AGENT','statue','statue','AGENT','10 DE 10 DISPONÍVEIS']);
    await p.evaluate(()=>{localStorage.ge007_resume='{'});
    await p.reload();
    assert.equal((await state())[0],'dam');
    await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('Bloqueado')}}));
    await p.reload();
    assert.equal((await state())[5],'3 DE 10 DISPONÍVEIS');
    assert.equal(await p.evaluate(()=>{
      const g=gameInstance;
      g.selectMission('runway');g.startMission();g.completeMissionSuccess();
      document.getElementById('btn-results-next').click();
      return g.currentMissionId;
    }),'surface1');
    assert.deepEqual(errors,[]);
    console.log('OK retomada, derrota, desbloqueios antigos, dados inválidos e armazenamento bloqueado');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
