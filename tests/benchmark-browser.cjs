// Amostra a cadência real de requestAnimationFrame, sem avançar o relógio do jogo.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const frames=Number(process.env.BENCH_FRAMES||120);
const dir=process.env.QA_DIR||'qa-webgl';
const software=process.env.BENCH_SOFTWARE==='1';
if(!Number.isInteger(frames)||frames<10)throw Error('Use pelo menos 10 quadros');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
  const data={browser:browser.version(),frames,software,rows:[]};
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}});
    await page.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
    for(const id of ['dam','facility','runway']){
      const row=await page.evaluate(async({id,frames})=>{
        const g=gameInstance;
        g.selectMission(id);
        document.querySelector('[data-diff="AGENT"]').click();
        g.startMission();
        g.finishIntroCutscene();
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        for(let i=0;i<6;i++)await frame();
        const gl=g.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
        const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
        const samples=[];
        let last=await frame();
        while(samples.length<frames){
          const now=await frame();
          if(g.appState!=='PLAYING'||gl.isContextLost())throw Error('Amostra interrompida em '+id);
          if(now>last)samples.push(1000/(now-last));
          last=now;
        }
        samples.sort((a,b)=>a-b);
        const percentile=q=>Number(samples[Math.ceil(q*frames)-1].toFixed(2));
        const result={id,gpu,p50:percentile(.5),p1:frames>=100?percentile(.01):null,
          calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,
          ...g.renderer.info.memory,pixelRatio:g.renderer.getPixelRatio(),heap:performance.memory?.usedJSHeapSize};
        g.togglePauseQWatch();
        document.getElementById('btn-qwatch-abort').click();
        return result;
      },{id,frames});
      data.rows.push(row);
      console.log(row);
    }
  }finally{
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(dir+'/benchmark.json',JSON.stringify(data,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
