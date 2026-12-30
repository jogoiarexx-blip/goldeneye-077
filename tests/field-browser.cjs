'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:960,height:540}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const result=await p.evaluate(()=>{
      const g=gameInstance;
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const advance=n=>{for(let i=0;i<n;i++)g.update(.05)};
      const draw=()=>{g.renderer.render(g.scene,g.camera);check(!g.renderer.getContext().getError(),'WebGL')};
      g.startMission();
      check(g.audio.ambience.id==='dam','som ao iniciar');
      g.update(.2);draw();
      g.isHoldingSkip=true;advance(12);
      check(g.appState==='PLAYING'&&Math.abs(g.camera.rotation.z)<.001,'câmera após pular');
      g.player.weapons[2].unlocked=true;
      // À direita, a mira passa acima do parapeito. A guarita à esquerda é sólida.
      const openRay=new THREE.Ray(g.player.pos.clone(),new THREE.Vector3(1,0,0));
      g.effects.wall(openRay);
      check(!g.effects.hits,'marca no ar');
      g.player.yaw=Math.PI/2;
      for(let i=0;i<3;i++){
        g.switchWeapon(i);advance(6);
        const m=g.arsenal.active,w=g.player.weapons[i];
        check(m.index===i&&g.arsenal.models.filter(o=>o.body.visible).length===1,'arma '+i);
        const ammo=w.reserve+w.clip;
        g.fireWeapon();draw();
        check(g.muzzleFlash.visible&&w.clip===w.maxClip-1,'clarão e consumo');
        g.reloadWeapon();advance(8);draw();
        check(g.mi6Combat.reload&&m.mag.position.y<-.16,'extração');
        const y=m.mag.position.y;
        g.togglePauseQWatch();advance(4);g.reloadWeapon();
        check(m.mag.position.y===y&&w.clip===w.maxClip-1,'pausa');
        g.togglePauseQWatch();advance(19);
        check(!g.mi6Combat.reload&&w.reserve+w.clip===ammo-1&&w.clip===w.maxClip,'recarga');
      }
      const fx=g.effects;
      check(fx.marks?.count===3,'marca de disparo '+fx.hits);
      const ray=new THREE.Ray(g.player.pos.clone(),new THREE.Vector3(-1,0,0));
      for(let i=0;i<100;i++)fx.wall(ray);
      check(fx.marks.count===fx.limit,'limite de marcas');
      g.mouseAiming=g.player.zoomed=true;advance(8);
      check(!document.getElementById('scope-overlay').hidden&&!g.arsenal.active.body.visible,'óptica');
      g.mouseAiming=g.player.zoomed=false;advance(6);
      g.fireWeapon();g.reloadWeapon();advance(2);
      const before=g.player.weapons[2].clip;
      g.switchWeapon(1);advance(24);
      check(!g.mi6Combat.reload&&g.player.weapons[2].clip===before,'troca de arma');
      const shots=g.stats.shotsFired;
      g.mouseFiring=true;advance(10);g.mouseFiring=false;
      check(g.stats.shotsFired>shots+1,'rajada');
      const barrel=g.levelBuilder.barrels[0];
      g.detonateBarrel(barrel);advance(2);draw();
      check(barrel.exploded&&fx.bursts.length>0&&fx.cloud.geometry.drawRange.count>0,'explosão');
      for(let i=0;i<15;i++)fx.burst(barrel.position);
      check(fx.bursts.length===fx.maxBursts,'limite de explosões');
      const phase=fx.bursts[0].t;
      g.togglePauseQWatch();check(!g.audio.ambience,'pausa do ambiente');advance(8);check(fx.bursts[0].t===phase,'pausa da explosão');
      g.togglePauseQWatch();check(g.audio.ambience.id==='dam','retomada do ambiente');advance(35);check(!fx.cloud.visible&&!fx.bursts.length,'expiração');
      let disposed=0;
      for(const item of [fx.marks.material.map,fx.marks,fx.cloud.geometry,fx.cloud.material])
        item.addEventListener('dispose',()=>disposed++);
      g.startMission();
      check(disposed===4&&g.effects.hits===0&&!g.muzzleFlash.visible,'reinício');
      return {weapons:3,wall:fx.limit,blasts:fx.maxBursts,disposed};
    });
    await p.evaluate(()=>{
      for(const [key,value] of [['effects',37],['music',0],['ambience',28]]) {
        const slider=document.getElementById('volume-'+key);
        slider.value=value;
        slider.dispatchEvent(new Event('input'));
      }
      document.getElementById('btn-qwatch-audio').click();
      if(gameInstance.audio.enabled || document.getElementById('btn-audio-toggle').textContent!=='SOM: OFF')
        throw Error('Controles de áudio fora de sincronia');
    });
    await p.reload();
    assert.deepEqual(await p.evaluate(()=>gameInstance.audio.levels),{effects:37,music:0,ambience:28});
    assert.equal(await p.locator('#val-effects').textContent(),'37%');
    assert.equal(await p.locator('#val-music').textContent(),'0%');
    assert.deepEqual(errors,[]);console.log('OK',result);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
