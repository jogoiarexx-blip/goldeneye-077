'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    await p.tap('#btn-start-mission');
    const result=await p.evaluate(()=>{
      const g=gameInstance;
      g.finishIntroCutscene();
      const stick=document.querySelector('#mobile-joystick');
      const box=stick.getBoundingClientRect();
      if(!g.mi6Touch.enabled||!box.width||!box.height)throw Error('controle touch indisponível');
      const radius=Math.max(30,Math.min(box.width,box.height)*.35);
      const fire=(name,scale)=>stick.dispatchEvent(new PointerEvent(name,{
        pointerType:'touch',pointerId:8,clientX:box.x+box.width/2,clientY:box.y+box.height/2-radius*scale
      }));
      const measure=()=>{
        const before=g.player.pos.clone();
        g.update(.02);
        return g.player.pos.distanceTo(before);
      };
      fire('pointerdown',.5);
      const half=measure();
      fire('pointermove',1);
      const full=measure();
      fire('pointercancel',0);
      const stopped=measure();
      // Controle virtual passa pela zona morta e pela leitura de eixos do navegador.
      const pad={connected:true,buttons:[],axes:[0,0,0,0]};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
      const analog=[.1,.5,1].map(v=>{pad.axes[1]=-v;g.pollGamepad(.02);return measure()});
      return {half,full,stopped,analog};
    });
    console.log(result);
    assert.ok(Math.abs(result.half*2-result.full)<.003&&result.full>.08);
    assert.equal(result.stopped,0);
    assert.ok(result.analog[0]===0&&Math.abs(result.analog[1]*2-result.analog[2])<1e-6&&result.analog[2]>.08);
    for(const [width,height] of [[844,390],[390,844]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{
        const el=id=>document.getElementById(id);
        const box=id=>el(id).getBoundingClientRect();
        const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
        const guide=box('mission-guide'), actions=box('mobile-actions');
        const ammo=el('hud-weapon-name').parentElement.getBoundingClientRect();
        if(!guide.width||intersects(guide,actions)||intersects(guide,ammo)||intersects(ammo,actions))
          throw Error('Sobreposição do guia, controles ou munição');
      });
    }
    await p.keyboard.press('h');
    assert.equal(await p.locator('#mission-guide').isVisible(),false);
    await p.keyboard.press('h');
    assert.equal(await p.locator('#mission-guide').isVisible(),true);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
