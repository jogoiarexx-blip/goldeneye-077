// Regressões isoladas. Usar apenas contra uma cópia local do jogo.
'use strict';
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  try {
    const page=await browser.newPage({viewport:{width:800,height:450}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const result=await page.evaluate(async()=>{
      const g=gameInstance,l=g.levelBuilder;
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      g.selectMission('runway');
      g.startMission();
      g.finishIntroCutscene();
      const spawn=g.player.pos.clone();
      const steps=[[.5,0],[1,0],[1,1]].map(([forward,right])=>{
        g.player.pos.copy(spawn);
        Object.assign(g.gamepadMovement,{forward,right});
        g.update(.02);
        return g.player.pos.distanceTo(spawn);
      });
      Object.assign(g.gamepadMovement,{forward:0,right:0});
      check(Math.abs(steps[0]*2-steps[1])<1e-6&&Math.abs(steps[1]-steps[2])<1e-6,'velocidade analógica');
      check(!l.guardSpawns.some(({pos:p})=>l.colliders.some(c=>
        p.x>c.minX&&p.x<c.maxX&&p.z>c.minZ&&p.z<c.maxZ&&c.maxY>0&&c.minY<1.7)),'guarda no obstáculo');
      const guard=g.guards[0];
      guard.state='ALERTED'; guard.searchTimer=0;
      guard.update(.02,new THREE.Vector3(0,1.65,80),l.colliders,()=>{});
      const timer=guard.searchTimer;
      check(Math.abs(timer-.02)<1e-6,'busca com tempo dobrado');
      const towers=[];
      check(l.emplacements.length===3,'defesas ausentes');
      for(const e of l.emplacements){
        const z=e.position.z;
        g.player.pos.set(0,1.65,z);
        e.fireCooldown=1;
        const x=e.position.x/2;
        l.colliders.push({minX:x-.2,maxX:x+.2,minY:0,maxY:3,minZ:z-2,maxZ:z+2});
        g.update(.02);
        check(e.fireCooldown===1,'visão atravessou cobertura');
        l.colliders.pop();
        g.update(.02);
        check(e.fireCooldown<1,'torre bloqueada por si mesma');
        g.scene.updateMatrixWorld(true);
        g.camera.position.copy(g.player.pos);
        g.camera.lookAt(e.position);
        g.camera.updateMatrixWorld(true);
        const hp=e.hp;
        g.player.fireTimer=0;
        g.fireWeapon();
        check(e.hp<hp,'disparo não atingiu '+e.id);
        towers.push({id:e.id,cooldown:e.fireCooldown,damage:hp-e.hp});
      }
      localStorage.setItem('ge007_statue_unlocked','1');
      g.selectMission('statue'); g.startMission(); g.finishIntroCutscene();
      await g.audio.ctx.resume();
      check(g.currentMissionId==='statue'&&g.audio.ctx.state==='running'&&g.audio.enabled,'Web Audio inativo');
      const target=l.interactables.find(i=>i.id==='st_valentin');
      const pans=[];
      const make=g.audio.ctx.createStereoPanner.bind(g.audio.ctx);
      g.audio.ctx.createStereoPanner=()=>{const node=make();pans.push(node);return node};
      for(const yaw of [0,Math.PI]){
        g.player.pos.copy(target.position);g.player.pos.x-=6;
        g.player.yaw=yaw;
        l.statueState.cueTimer=0;
        g.update(.02);
        check(l.statueState.cueTimer>0,'sinal sem rearme');
      }
      await new Promise(resolve=>setTimeout(resolve,100));
      const pan=pans.map(p=>p.pan.value);
      check(pan.length===2&&pan[0]>.8&&pan[1]<-.8,'direção estéreo '+pan);
      return {steps,timer,towers,pan};
    });
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(result,null,2));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
