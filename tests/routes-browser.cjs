// Percurso com o guia do jogo, sem alterar posição, objetivos ou desbloqueios.
// Isola danos ao jogador e à escolta. O relógio, a física e as interações rodam no jogo.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:850,height:480}});
    // A simulação usa passos fixos manuais. Evita quadros extras entre missões.
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const ids=await page.evaluate(()=>Object.keys(MISSIONS_DATA));
    assert.equal(ids.length,10);
    for(const diff of ['00_AGENT','SECRET_AGENT','AGENT']) {
      await page.evaluate(()=>localStorage.clear());
      await page.reload();
      for(const id of ids) {
        const report=await page.evaluate(({id,diff})=>{
          const g=gameInstance,l=g.levelBuilder;
          const steps=[];
          const check=(ok,msg)=>{
            if(!ok) throw Error([id,diff,msg,g.appState,g.player.pos.toArray(),steps.join(' '),
              document.getElementById('mission-guide')?.textContent].join(' / '));
          };
          if(id==='dam') {
            g.selectMission(id);
            document.querySelector('[data-diff="'+diff+'"]').click();
            g.startMission();
          } else {
            const next=document.getElementById('btn-results-next');
            check(next.dataset.nextMission===id&&!next.classList.contains('hidden'),'próxima fase');
            const build=l.build;
            let count=0;
            l.build=function(...args){ count++;return build.apply(this,args); };
            try { next.click(); } finally { delete l.build; }
            check(count===1&&l.annex.id===id,'montagem da próxima fase');
          }
          check(g.currentMissionId===id&&g.difficulty===diff,'seleção');
          g.damagePlayer=()=>{};
          if(id==='bunker2') l.bunker2State.natalya.health=Infinity;
          const tick=()=>g.update(.05);
          for(let i=0;i<250&&g.appState==='CUTSCENE_INTRO';i++) tick();
          check(g.appState==='PLAYING','abertura');
          const player=g.player,p=player.pos;
          const aim=target=>{
            player.yaw=Math.atan2(p.x-target.x,p.z-target.z);
            player.pitch=Math.atan2(target.y-p.y,Math.hypot(target.x-p.x,target.z-p.z));
          };
          let meters=0,restored=false;
          for(let index=0;index<32&&g.appState==='PLAYING';index++) {
            const task=g.nextDirective();
            check(task,'diretiva ausente');
            const {item,action}=task;
            steps.push(item.id||task.id);
            for(let n=0;n<1800;n++) {
              const route=g.walkRoute(task);
              if(route.ready) break;
              if(route.waiting) {tick();continue;}
              check(route.next,'rota ausente');
              const x=p.x,z=p.z;
              player.yaw=Math.atan2(x-route.next.x,z-route.next.z);
              player.pitch=0;
              g.keys.KeyW=true;
              tick();
              g.keys.KeyW=false;
              const d=Math.hypot(p.x-x,p.z-z);
              check(d<=.216,'deslocamento inesperado '+d);
              meters+=d;
              check(g.appState==='PLAYING','interrupção');
            }
            check(g.walkRoute(task).ready,'obstáculo');
            aim(item.position);
            tick();
            if(action==='shoot') {
              g.scene.updateMatrixWorld(true);
              g.fireWeapon();
              check(item.destroyed,'tiro sem efeito');
            } else if(action==='mine') {
              g.plantRemoteMine();
              g.detonateRemoteMines();
              check(item.destroyed,'alvo intacto');
            } else {
              if(item.id==='b2_escape_with_natalya')
                for(let n=0;n<500&&!l.bunker2State.escortReady;n++) tick();
              g.interact();
            }
            for(let n=0;n<160&&(g.statueMoment||g.frigateDisarm||g.bunkerDownload);n++) tick();
            check(g.appState==='CUTSCENE_OUTRO'||g.nextDirective()?.item!==item,'sem progresso');
            const checkpointIndex=id==='bunker2'?3:(id==='surface1'&&diff==='AGENT'?0:1);
            if(!restored&&index>=checkpointIndex&&g.appState==='PLAYING'&&g.savePoint()){
              const saved=p.clone(),before=g.stats.timeElapsed,goal=g.nextDirective().id;
              g.failMission('Teste de retomada');
              const retry=document.getElementById('cp-retry');
              check(!retry.hidden,'ponto ausente');
              retry.click();
              check(g.appState==='PLAYING'&&saved.distanceTo(p)<.01&&g.stats.timeElapsed===before&&g.nextDirective().id===goal,'retomada');
              if(id==='bunker2')l.bunker2State.natalya.health=Infinity;
              restored=true;
            }
          }
          check(restored,'faltou checkpoint');
          check(g.appState==='CUTSCENE_OUTRO'&&g.objectives.every(o=>o.completed),'extração');
          for(let i=0;i<200&&g.appState==='CUTSCENE_OUTRO';i++) tick();
          check(document.getElementById('results-status-badge').textContent==='MISSÃO CONCLUÍDA','resultado incorreto');
          check(g.appState==='RESULTS'&&localStorage.getItem('ge007_'+id+'_best_'+diff),'resultado');
          const ids=Object.keys(MISSIONS_DATA);
          const expected=ids[ids.indexOf(id)+1]||id;
          check(CampaignProgress.read()?.id===expected,'retomada');
          check(!localStorage.getItem('ge077_cp3_'+id+'_'+diff),'ponto não limpo');
          check(JSON.parse(localStorage.ge077_awards)[id]&1,'medalha');
          if(id==='statue') check(document.getElementById('btn-results-next').classList.contains('hidden'),'fim');
          return [id,diff,Math.round(meters)+'m',steps.join(' ')];
        },{id,diff});
        console.log(...report);
        assert.deepEqual(errors,[]);
      }
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
