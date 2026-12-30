// Entrada e retorno sem teletransporte usando as colisões e os comandos do jogo.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:850,height:480}});
    const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const report=await p.evaluate(()=>{
      const g=gameInstance,records=[];
      for(const id of Object.keys(MISSIONS_DATA)){
        localStorage.setItem('ge007_'+id+'_unlocked','1');
        g.selectMission(id);g.difficulty='AGENT';g.startMission();
        const a=g.levelBuilder.annex,p=g.player.pos;
        const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg+' em '+[p.x,p.z])};
        check(a.id===id&&g.relayIntro,'abertura');
        g.update(.03);
        check(g.camera.position.z>a.z,'câmera');
        for(let i=0;i<78;i++)g.update(.05);
        check(!g.relayIntro&&g.appState==='CUTSCENE_INTRO','transição');
        g.finishIntroCutscene();
        const start=p.z;
        // O teste foca no percurso. A IA continua rodando, com dano ao jogador isolado.
        g.damagePlayer=()=>{};
        const walk=(axis,target)=>{
          const sign=Math.sign(target-p[axis]);
          const key=axis==='x'?(sign>0?'KeyD':'KeyA'):(sign>0?'KeyS':'KeyW');
          g.keys[key]=true;
          for(let i=0;i<220&&(target-p[axis])*sign>.015;i++)
            g.update(Math.min(.05,Math.abs(target-p[axis])/4.3));
          g.keys[key]=false;
          check(Math.abs(p[axis]-target)<.1&&g.appState==='PLAYING',key+' até '+target);
        };
        walk('z',a.z+a.end-1);
        const next=p.clone();next.z+=.6;
        g.resolvePlayerCollision(next);
        check(next.z<a.z+a.end-.5,'porta fechada');
        const enter=letter=>{
          const obj=a.panels.find(o=>o.letter===letter);
          walk('z',obj.point.z-.65);walk('x',obj.point.x);
          g.interact();walk('x',0);
        };
        enter(a.code[0]==='A'?'B':'A');check(a.count===0,'sequência incorreta');
        for(const [n,c] of [...a.code].entries()){
          enter(c);check(a.count===n+1,'painel '+c);
        }
        walk('z',a.terminal.z);
        g.interact();
        check(a.completed&&localStorage.getItem('ge077_relay_'+id)==='1','coleta');
        const ammo=g.player.weapons[0].reserve;
        g.interact();check(g.player.weapons[0].reserve===ammo,'duplicação');
        walk('z',start);
        records.push([id,a.code,a.d]);
        g.togglePauseQWatch();document.getElementById('btn-qwatch-abort').click();
      }
      return records;
    });
    assert.equal(report.length,10);
    await p.reload();
    assert.match(await p.locator('#relay-card').textContent(),/10\/10/);
    assert.deepEqual(errors,[]);console.log('OK',report);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
