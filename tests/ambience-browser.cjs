'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const p=await browser.newPage();
    await p.addScriptTag({path:require.resolve('../src/audio.js')});
    const result=await p.evaluate(async()=>{
      const levels={};
      for(const id of ['dam','facility','runway','surface1','bunker1','silo','frigate','surface2','bunker2','statue']){
        const a=new ProceduralAudio();
        const c=a.ctx=new OfflineAudioContext(2,48000*4,48000);
        a.startAmbience(id);
        const shared=a.airBuffer;
        const alert=c.suspend(1.25).then(()=>{a.setAmbientCombat(true);return c.resume()});
        const change=c.suspend(2.25).then(()=>{
          a.startAmbience('dam');
          if(a.airBuffer!==shared) throw Error('Buffer duplicado');
          return c.resume();
        });
        const stop=c.suspend(3.25).then(()=>{a.stopMissionAudio();return c.resume()});
        const samples=await c.startRendering();
        await Promise.all([alert,change,stop]);
        const rms=(from,ch=0)=>{
          let sum=0;
          for(const x of samples.getChannelData(ch).subarray(from*48000,(from+.35)*48000))sum+=x*x;
          return Math.sqrt(sum/16800);
        };
        levels[id]=[rms(.85),rms(.85,1),rms(1.8),rms(2.85),rms(3.6)];
      }
      return levels;
    });
    for(const [id,[left,right,combat,next,stop]] of Object.entries(result)){
      console.log(id,left.toFixed(5),combat.toFixed(5));
      assert.ok(left>.001&&right>.001&&left!==right&&left<.1,id);
      assert.ok(combat<left*.8&&combat>0,id);
      assert.ok(next>.001&&stop===0,id);
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
