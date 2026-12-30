'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const page=await browser.newPage();
    await page.addScriptTag({path:require.resolve('../src/audio.js')});
    const metrics=await page.evaluate(async()=>{
      const report={};
      async function render(id,play) {
        const a=new ProceduralAudio();
        a.ctx=new OfflineAudioContext(2,48000,48000);
        a.listener={pos:{x:0,z:0},yaw:0};
        play(a);
        const voices=a.voices;
        const buffer=await a.ctx.startRendering();
        const energy=[0,0];
        let peak=0;
        for(let ch=0;ch<2;ch++) for(const v of buffer.getChannelData(ch)){
          energy[ch]+=v*v;
          peak=Math.max(peak,Math.abs(v));
        }
        report[id]={voices,peak,left:energy[0],right:energy[1]};
      }
      for(const id of ['pp7','kf7','sniper','tank'])
        await render(id,a=>a.playShot(['pp7','sniper'].includes(id),id));
      for(const x of [-5,5,50])
        await render('guard'+x,a=>a.playShot(false,'guard',{x,z:0}));
      await render('turned',a=>{a.listener.yaw=Math.PI;a.playShot(false,'guard',{x:5,z:0})});
      await render('walk',a=>a.playStep('dam',false));
      await render('quiet',a=>a.playStep('dam',true));
      await render('snow',a=>a.playStep('surface1',false));
      await render('steel',a=>a.playStep('silo',false));
      await render('latch',a=>a.playLatch());
      await render('reload',a=>a.playReload());
      await render('impact',a=>a.playImpact(true));
      await render('blast',a=>a.playBlast());
      await render('alarm',a=>a.playAlarmPulse());
      await render('effectsOff',a=>{a.setVolume('effects',0);a.playShot(false)});
      await render('musicOff',a=>{a.setVolume('music',0);a.playShot(false)});
      await render('mute',a=>{a.toggle();a.playShot(false);a.playBlast()});
      await render('combat',a=>{
        a.playShot(false);a.playAlarmPulse();a.playBlast();a.playHitPlayer();
        for(let i=0;i<40;i++)a.playShot(false,'guard',{x:i%2?7:-7,z:-10});
      });
      return report;
    });
    for(const [key,v] of Object.entries(metrics)) {
      if(key==='mute'||key==='effectsOff')assert.equal(v.peak,0);
      else assert.ok(v.peak>0&&v.peak<1,key+' pico '+v.peak);
    }
    assert.ok(metrics['guard-5'].left>metrics['guard-5'].right);
    assert.ok(metrics.guard5.right>metrics.guard5.left);
    assert.ok(metrics.turned.left>metrics.turned.right);
    assert.ok(metrics.guard50.right<metrics.guard5.right);
    assert.ok(metrics.quiet.left<metrics.walk.left);
    assert.equal(metrics.combat.voices,56);
    console.log('OK',Object.keys(metrics).length,'cenários de áudio. Pico em combate',metrics.combat.peak);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
