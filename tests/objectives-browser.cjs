// Posições assistidas no Chromium. Usa as regras de interação e saída do jogo.
// Os alarmes são destruídos pela função do jogo. Não avalia navegação ou combate.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:800,height:450}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    for(const id of ['dam','facility','runway'])for(const diff of ['AGENT','SECRET_AGENT','00_AGENT']){
      const ids=await p.evaluate(({id,diff})=>{
        const g=gameInstance,l=g.levelBuilder;
        const check=(v,what)=>{if(!v)throw Error([id,diff,what].join(' '))};
        g.selectMission(id);
        document.querySelector('[data-diff="'+diff+'"]').click();
        g.startMission();
        g.finishIntroCutscene();
        const item=k=>l.interactables.find(i=>i.id===k);
        const use=k=>{
          const point=item(k);
          check(point,'ausente '+k);
          g.player.pos.copy(point.position);
          g.player.pos.y=1.65;
          g.interact();
        };
        const exit=g.objectives.find(o=>o.type==='exit').id;
        use(exit);
        check(g.appState==='PLAYING','saída prematura');
        if(id==='dam'){
          use('open_gate_1');
          use('data_backup');
          check(!item('data_backup').completed,'backup sem modem');
          use('place_modem');
          use('open_gate_2');
          if(diff!=='AGENT')l.alarms.forEach(a=>g.destroyAlarm(a));
          if(diff==='00_AGENT')use('data_backup');
        }else{
          if(id==='facility'){
            use('open_fac_gate_1');
            if(diff!=='AGENT'){
              use('open_fac_gate_2');
              check(!item('open_fac_gate_2').completed,'porta sem decodificador');
              use('contact_doak');
            }
            use('open_fac_gate_2');
            use('meet_006');
          }else{
            use('open_run_gate_1');
            use('ignition_key');
            if(diff==='00_AGENT')use('runway_intel');
          }
          const targets=id==='facility'?l.tanks:diff==='AGENT'?[]:l.emplacements;
          for(const t of targets){
            g.player.pos.copy(t.position);
            g.player.pos.z+=2;
            g.player.pos.y=1.65;
            g.player.yaw=0;
            g.plantRemoteMine();
          }
          if(targets.length)g.detonateRemoteMines();
          check(targets.every(t=>t.destroyed),'alvo restante');
        }
        check(l.gates.every(gate=>gate.isOpen),'portão fechado');
        use(exit);
        check(g.appState==='CUTSCENE_OUTRO'&&g.objectives.every(o=>o.completed),
          'pendências '+g.objectives.filter(o=>!o.completed).map(o=>o.id));
        for(let n=0;n<150&&g.appState==='CUTSCENE_OUTRO';n++)g.update(.05);
        check(g.appState==='RESULTS','resultados');
        document.getElementById('btn-results-menu').click();
        return g.objectives.map(o=>o.id);
      },{id,diff});
      console.log(id,diff,ids.join(','));
      assert.deepEqual(errors,[]);
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
