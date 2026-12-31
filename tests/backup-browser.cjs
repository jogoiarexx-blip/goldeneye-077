'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const errors=[];
  try{
    async function profile(){
      const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
      await p.goto(process.env.GAME_TEST_URL||'http://127.0.0.1:8765/');
      return p;
    }
    const source=await profile();
    await source.evaluate(()=>{
      const g=gameInstance;
      g.startMission();g.finishIntroCutscene();
      g.player.hp=86;g.savePoint();g.player.hp=72;g.savePoint(true);
      g.player.hp=55;g.savePoint(true);
      Object.assign(localStorage,{unrelated:'private',ge077_awards:'{"dam":3}',ge077_relay_dam:'1',
        ge007_surface1_unlocked:'1',ge007_dam_best_AGENT:'60',ge007_facility_best_AGENT:'1:20'});
    });
    const [download]=await Promise.all([source.waitForEvent('download'),source.evaluate(()=>document.querySelector('#backup-save').click())]);
    const path=await download.path();
    const data=JSON.parse(require('fs').readFileSync(path,'utf8'));
    assert(!('unrelated' in data.entries));
    const key='ge077_cp3_dam_00_AGENT';
    assert(data.entries[key+'_previous']&&data.entries[key+'_manual']&&data.entries[key]);
    const p=await profile();
    const click=id=>p.evaluate(id=>document.querySelector(id).click(),id);
    await click('[data-tab="backup"]');
    assert(await p.locator('#backup-save').isVisible());
    await p.evaluate(()=>Object.assign(localStorage,{ge077_awards:'{"dam":5}',ge007_dam_best_AGENT:'50',ge007_facility_best_AGENT:'100'}));
    const snapshot=()=>p.evaluate(()=>({...localStorage}));
    const old=await snapshot();
    async function load(file=path){
      await p.setInputFiles('#backup-file',file);
      await p.waitForFunction(()=>document.querySelector('#backup-info').textContent.length>0,null,{polling:50,timeout:4000});
      return p.evaluate(()=>!document.querySelector('#backup-confirm').hidden);
    }
    assert(await load());
    await click('#backup-cancel');
    assert.deepEqual(await snapshot(),old);
    for(const bad of [{...data,version:99},{...data,entries:{...data.entries,unknown:'1'}},
      {...data,entries:{[key]:'{}'}},{...data,entries:{ge077_awards:'{"__proto__":1}'}}]){
      assert(!await load({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))}));
      assert.deepEqual(await snapshot(),old);
    }
    assert(await load());
    await p.evaluate(()=>{
      const set=Storage.prototype.setItem;
      let n=0;
      Storage.prototype.setItem=function(...args){if(++n===3)throw Error('Quota');return set.apply(this,args)};
      try{document.querySelector('#backup-apply').click()}finally{Storage.prototype.setItem=set}
    });
    assert.deepEqual(await snapshot(),old);
    assert(await load());
    await Promise.all([p.waitForEvent('load'),click('#backup-apply')]);
    const now=await snapshot();
    assert.equal(now.ge077_awards,'{"dam":7}');
    assert.equal(now.ge007_dam_best_AGENT,'50');
    assert.equal(now.ge007_facility_best_AGENT,'1:20');
    assert.equal(now.ge007_surface1_unlocked,'1');
    assert.equal(now.ge077_relay_dam,'1');
    assert.equal(now[key],data.entries[key]);
    assert.equal(now[key+'_previous'],data.entries[key+'_previous']);
    assert(await load({name:'conflict.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...data,entries:{[key]:now[key+'_previous']}}))}));
    await click('#backup-apply');
    assert.equal((await snapshot())[key],now[key]);
    assert.deepEqual(await p.evaluate(()=>{
      document.getElementById('cp-menu-slot').value='_manual';
      document.getElementById('cp-menu').click();
      return [gameInstance.appState,gameInstance.player.hp];
    }),['PLAYING',86]);
    await source.reload();
    await source.evaluate(()=>{
      const g=gameInstance;
      for(const id of Object.keys(MISSIONS_DATA))localStorage.setItem('ge007_'+id+'_unlocked','1');
      for(const id of Object.keys(MISSIONS_DATA)){
        for(const difficulty of Object.keys(MISSIONS_DATA[id].difficulties)){
          g.selectMission(id);
          document.querySelector('[data-diff="'+difficulty+'"]').click();
          g.startMission();g.finishIntroCutscene();
          if(g.currentMissionId!==id||g.difficulty!==difficulty||!g.savePoint())throw Error(id+' '+difficulty);
          g.failMission('Teste');
          document.getElementById('btn-results-menu').click();
        }
      }
    });
    const [full]=await Promise.all([source.waitForEvent('download'),source.evaluate(()=>document.querySelector('#backup-save').click())]);
    const entries=JSON.parse(require('fs').readFileSync(await full.path(),'utf8')).entries;
    assert.equal(Object.keys(entries).filter(k=>k.endsWith('_manual')).length,30);
    assert.deepEqual(errors,[]);
    console.log('OK: transferência, cancelamento, validação, cota, combinação e retomada.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
