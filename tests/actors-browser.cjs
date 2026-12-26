// Downloads, clones, LOD, descarte e orçamento de sombras com o Three.js real.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const downloads={},errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*.glb',r=>{
      const name=r.request().url().split('/').pop();
      downloads[name]=(downloads[name]||0)+1;
      return r.continue();
    });
    await page.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const result=await page.evaluate(async()=>{
      const g=gameInstance,l=g.levelBuilder;
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const models=()=>l.npcs.filter(n=>n.modelStatus);
      check(document.querySelector('meta[name="game-version"]').content==='2.4','versão');
      g.updateShadowBudget(performance.now());
      const sun=l.levelGroup.children.find(n=>n.isDirectionalLight&&n.castShadow);
      check(sun.shadow.mapSize.x===1024,'sombra móvel');
      g.selectMission('facility');
      g.startMission();
      g.startMission();
      const start=performance.now();
      while(models().some(n=>n.modelStatus==='loading')||!g.playerAvatar?.ready){
        if(performance.now()-start>45000)throw Error('modelos indisponíveis');
        await new Promise(done=>setTimeout(done,50));
      }
      const actors=models();
      check(actors.length===4&&actors.every(n=>n.modelStatus==='ready'),'modelos Facility');
      g.finishIntroCutscene();
      const heights=actors.map(n=>{
        const v=n.visual;
        n.mesh.updateMatrixWorld(true);
        const box=GoldenEyeNPCScale.visualBounds(v.model,true);
        const h=box.max.y-box.min.y;
        check(Math.abs(h-v.targetHeight)<.07,'altura '+n.id+' '+h);
        return h.toFixed(2);
      });
      const a=actors[0].visual;
      g.player.pos.set(0,1.65,35);
      g.update(.02);
      const t=a.mixer.time;
      g.update(.02);
      check(a.mixer.time===t,'LOD distante');
      for(let i=0;i<9;i++)g.update(.02);
      check(a.mixer.time>t,'animação distante congelada');
      for(let i=0;i<65;i++)g.spawnSpark(g.player.pos,0xffffff);
      check(g.sparks.length===16&&new Set(g.sparks.map(s=>s.mesh.geometry)).size===1,'partículas');
      const s=g.sparks.at(-1),origin=s.mesh.position.clone();
      g.togglePauseQWatch();g.update(.04);
      check(s.life===s.duration&&s.mesh.position.equals(origin),'pausa das partículas');
      g.togglePauseQWatch();g.update(.04);
      check(s.life<s.duration&&s.mesh.position.y>origin.y,'movimento das partículas');
      const oldFloor=l.levelGroup.getObjectByName('ground-detail');
      let disposed=false;
      oldFloor.material.map.addEventListener('dispose',()=>{disposed=true});
      g.startMission();
      check(disposed&&g.sparks.length===0&&!s.mesh.parent,'limpeza da cena');
      check(actors.every(n=>n.visual.released),'descarte dos esqueletos');
      check(models().every(n=>n.modelStatus==='ready'),'cache de reinício');
      localStorage.setItem('ge007_silo_unlocked','1');
      g.selectMission('silo');g.startMission();
      check(g.currentMissionId==='silo'&&models().length===3&&models().every(n=>n.modelStatus==='ready'),'cache Silo');
      g.selectMission('dam');
      check(l.actorCache.size===0,'saída dos laboratórios');
      return {heights,shadow:sun.shadow.mapSize.x};
    });
    assert.deepEqual(errors,[]);
    for(const file of ['007','dra','scientist','Medica_Otimizada_Walk_Menos25MB']){
      assert.equal(downloads[file+'.glb'],1,file);
    }
    console.log('OK',JSON.stringify({downloads,...result}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
