'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    const expected=await p.evaluate(()=>{
      const g=gameInstance;
      g.startMission();g.finishIntroCutscene();g.update(.03);
      const btn=document.getElementById('mobile-fire');
      const fire=(name,x)=>btn.dispatchEvent(new PointerEvent(name,{pointerType:'touch',pointerId:3,clientX:x,clientY:200}));
      const yaw=g.player.yaw;
      fire('pointerdown',690);fire('pointermove',715);fire('pointerup',715);
      if(g.player.yaw===yaw||g.mi6Touch.firing||!g.detail.cases[0].visible)throw Error('arraste de tiro');
      g.damagePlayer(14);g.togglePauseQWatch();
      for(const [id,value] of [['quality','mid'],['touchSpeed',135],['padSpeed',70]]){
        const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('input'));
      }
      document.getElementById('lefty').click();
      document.getElementById('cp-save').click();
      return [g.player.hp,g.player.armor,g.player.weapons[0].clip,g.player.yaw,g.stats.timeElapsed];
    });
    assert.ok(expected[0]<100);
    await p.reload();
    const restored=await p.evaluate(()=>{
      const g=gameInstance;
      if(!g.kit.lefty||g.kit.padSpeed!==70||g.kit.touchSpeed!==135||g.kit.quality!=='mid')throw Error('preferências');
      document.getElementById('cp-menu').click();
      if(g.appState!=='PLAYING')throw Error('restaurar');
      return [g.player.hp,g.player.armor,g.player.weapons[0].clip,g.player.yaw,g.stats.timeElapsed];
    });
    assert.deepEqual(restored,expected);
    await p.evaluate(()=>{
      const g=gameInstance;
      g.mi6Touch.enabled=false;
      let pad={connected:true,buttons:[],axes:[]};
      Object.defineProperty(navigator,'getGamepads',{value:()=>pad?[pad]:[]});
      pad.buttons[6]={pressed:true};g.pollGamepad(.02);pad=null;g.pollGamepad(.02);
      if(g.player.zoomed)throw Error('mira presa');
      g.switchWeapon(1);
      pad={connected:true,buttons:[],axes:[]};pad.buttons[15]={pressed:true};g.pollGamepad(.02);
      if(g.player.weaponIdx!==0)throw Error('sniper bloqueada');
      g.damagePlayer(500);if(g.appState!=='RESULTS')throw Error('dano letal');
    });
    const ids=await p.evaluate(()=>Object.keys(MISSIONS_DATA));
    for(const id of ids){
      console.log(await p.evaluate(id=>{
        const g=gameInstance;
        localStorage.setItem('ge007_'+id+'_unlocked','1');
        document.getElementById('btn-results-menu').click();
        g.selectMission(id);g.startMission();g.finishIntroCutscene();
        if(g.currentMissionId!==id)throw Error(id);
        g.update(.05);g.updateShadowBudget(performance.now());
        g.renderer.setSize(420,220,false);
        g.renderer.render(g.scene,g.camera);
        const gl=g.renderer.getContext();
        if(gl.getError()||gl.isContextLost())throw Error('WebGL '+id);
        const health=g.player.hp;
        // Expõe o jogador a uma rajada curta, usando o disparo e o dano reais do guarda.
        const enemy=g.guards[0];
        enemy.pos.copy(g.player.pos);enemy.pos.y=0;enemy.pos.z-=1.4;
        enemy.yaw=0;enemy.setAlerted();enemy.fireCooldown=0;
        const random=Math.random;
        try{
          Math.random=()=>.1;
          for(let i=0;i<30&&g.player.hp===health;i++)g.update(.05);
        }finally{Math.random=random}
        if(g.player.hp>=health)throw Error('dano '+id);
        if(g.detail.bulbs?.length){
          const target=g.detail.bulbs[0].getCenter(new THREE.Vector3());
          const ray=new THREE.Ray(target.clone().add(new THREE.Vector3(0,-.25,0)),new THREE.Vector3(0,1,0));
          if(!g.shootFixture(ray)||g.shootFixture(ray))throw Error('luz '+id);
        }
        g.failMission('teste');
        return [id,g.renderer.info.render.calls,g.renderer.info.memory.textures];
      },id));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
