(() => {
  'use strict';
  const G=GoldenEyeDamGame.prototype;
  const el=id=>document.getElementById(id);
  const select=G.selectMission;
  G.selectMission=function(id){
    const prior=this.levelBuilder.levelGroup;
    const result=select.call(this,id);
    if(prior!==this.levelBuilder.levelGroup)this.effects=null;
    return result;
  };
  const start=G.startMission;
  G.startMission=function(){
    const result=start.apply(this,arguments),a=this.levelBuilder.annex;
    el('cutscene-tag').textContent='INTERCEPTAÇÃO  /  '+String(a.idx+1).padStart(2,'0')+'   ·   '+a.name.toUpperCase();
    el('cutscene-subtitle').textContent=a.line;
    el('relay-hud').hidden=true;
    this.mouseFiring=false;
    this.effects=new ImpactSystem(this);
    this.muzzleFlashLife=0;this.flashPending=false;
    this.camera.fov=this.player.baseFov;
    this.camera.updateProjectionMatrix();
    ViewArms.select(this,0,false);
    ViewArms.pose(this,0);
    return result;
  };
  const update=G.update;
  G.update=function(dt){
    if(this.scenePaused)return;
    const a=this.levelBuilder.annex;
    if(this.appState==='CUTSCENE_INTRO'&&this.relayIntro){
      Relay.movie(this,a,dt);
      return;
    }
    const result=update.call(this,dt);
    if(this.appState==='PLAYING'){
      if(a)Relay.tick(this,a,dt);
      this.effects?.step(dt);
      if(this.player.inTank){
        this.mi6Combat.reload=null;
        el('scope-overlay').hidden=el('load-track').hidden=true;
      }
    }
    return result;
  };
  const interact=G.interact;
  G.interact=function(){
    const a=this.levelBuilder.annex;
    if(this.appState==='PLAYING'&&a&&Relay.use(this,a))return;
    return interact.apply(this,arguments);
  };
})();
