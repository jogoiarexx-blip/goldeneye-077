(()=>{
  const G=GoldenEyeDamGame.prototype, A=ProceduralAudio.prototype;
  const $=id=>document.getElementById(id);
  const defaults={quality:'auto',metrics:false,lefty:false,haptics:false,assist:false,radio:true,
    touchSpeed:100,padSpeed:100,size:100,alpha:100,offsetX:0,offsetY:0};
  function apply(g,graphics=true){
    const o=g.kit,root=document.documentElement;
    root.classList.toggle('lefty',o.lefty);
    const scale=Math.min(o.size/100,(innerWidth-28)/(innerWidth<=640?266:306));
    const margin=Math.max(0,Math.min(o.offsetX,(innerWidth-30-(innerWidth<=640?266:306)*scale)/2));
    root.style.setProperty('--size',scale);
    root.style.setProperty('--alpha',o.alpha/100);
    root.style.setProperty('--inset',margin+'px');
    root.style.setProperty('--shift',-margin+'px');
    root.style.setProperty('--rise',Math.max(o.offsetY,Math.min(0,310-innerHeight))+'px');
    if(!o.metrics)$('perf').textContent='';
    if(!graphics)return;
    const max={low:.75,mid:1,high:1.5,auto:1.5}[o.quality];
    g.renderPixelRatio=Math.min(devicePixelRatio||1,max);
    g.renderer.setPixelRatio(g.renderPixelRatio);
    g.renderer.shadowMap.enabled=o.quality!=='low';
    g.renderer.shadowMap.needsUpdate=true;
    g.slowFrames=o.quality==='low';
  }
  window.addEventListener('load',()=>{
    const g=window.gameInstance;if(!g)return;
    g.kit={...defaults};
    let stored;
    try{stored=JSON.parse(localStorage.ge077_controls)}catch{}
    for(const [key,fallback] of Object.entries(defaults)){
      const e=$(key),v=stored?.[key]??fallback;
      if(e.type==='checkbox')e.checked=v===true;
      else e.value=v;
      const sync=()=>g.kit[key]=e.type==='checkbox'?e.checked:e.type==='range'?Number(e.value):e.value||fallback;
      sync();
      e.oninput=()=>{
        sync();apply(g,key==='quality');
        try{localStorage.ge077_controls=JSON.stringify(g.kit)}catch{}
      };
    }
    for(const id of ['input-mouse-sens','input-fov']){
      const input=$(id);
      try{
        const saved=localStorage.getItem('ge077_'+id);
        if(saved&&Number.isFinite(+saved)){input.value=saved;input.dispatchEvent(new Event('input'))}
      }catch{}
      input.addEventListener('input',()=>{try{localStorage.setItem('ge077_'+id,input.value)}catch{}});
    }
    apply(g);window.addEventListener('resize',()=>apply(g));
  });
  G.reportPerformance=function(fps){
    if(!this.kit?.metrics)return;
    const {textures,geometries}=this.renderer.info.memory;
    const heap=performance.memory?.usedJSHeapSize;
    $('perf').textContent=Math.round(fps)+' FPS · '+textures+' texturas · '+geometries+' geometrias'+(heap?' · JS '+Math.round(heap/1048576)+' MB':'');
  };
  G.confirmHit=function(head,killed){
    const marker=$('shot-confirm');
    marker.textContent=killed?'✕':'×';marker.style.color=head?'#ffbe50':killed?'#ff7062':'white';
    this.hitTime=.16;
    if(this.kit?.haptics)navigator.vibrate?.(killed?25:10);
  };
  G.adjustShot=function(ray,w){
    const p=this.player,d=ray.ray.direction;
    if(this.mi6Touch?.enabled&&!this.mi6Touch.mouse&&this.kit?.assist){
      let best=.9986,target;
      for(const a of this.guards){
        if(a.state==='DEAD')continue;
        const chest=a.pos.clone();chest.y=1.28;
        const delta=chest.clone().sub(p.pos);
        if(delta.lengthSq()>900)continue;
        const score=d.dot(delta.normalize());
        if(score>best&&hasLineOfSight(p.pos,chest,this.levelBuilder.colliders)){
          target=delta;best=score;
        }
      }
      if(target)d.lerp(target,.44).normalize();
    }
    if(w.id==='kf7'){
      const amount=this.heat*(p.zoomed ? .002:.006)*(p.crouched ? .6:1);
      d.x+=(Math.random()-.5)*amount;d.z+=(Math.random()-.5)*amount;
      d.y+=Math.random()*amount;d.normalize();
      this.heat=Math.min(4,this.heat+1);
    }
    this.eject?.();
  };

  // Sons curtos no mesmo barramento, sem sondagem de colisões por quadro.
  A.obstructed=function(pos){
    if(!this.level||!this.listener||!pos)return false;
    const source=new THREE.Vector3(pos.x,Math.max(1.2,pos.y),pos.z);
    return !hasLineOfSight(source,this.listener.pos,this.level.colliders);
  };
  A.radioCall=function(pos){
    if(!this.ctx||!this.enabled||!this.settings?.radio||this.ctx.currentTime<(this.radioUntil||0))return;
    this.radioUntil=this.ctx.currentTime+6;
    const side=this.spatial(pos).pan;
    const subtitle=$('radio-log');
    subtitle.textContent='RÁDIO  /  '+(side<-.32?'Contato à esquerda':side>.32?'Contato à direita':'Contato no setor');
    clearTimeout(this.captionTimer);
    this.captionTimer=setTimeout(()=>subtitle.textContent='',1900);
    const {pan}=this.spatial(pos);
    this.voice('bandpass',2600,960,.18,.29,0,pan);
    this.voice('sine',1280,1050,.039,.075,.04,pan);
    this.voice('bandpass',1800,760,.15,.32,.22,pan);
  };
  const shot=A.playShot;
  A.playShot=function(silenced,weapon,pos){
    if(!this.enabled||!this.ctx)return;
    if(pos&&this.obstructed(pos)){
      const {level,pan}=this.spatial(pos);
      this.voice('lowpass',840,160,.33*level,.31,0,pan);
      this.voice('sine',132,47,.075*level,.26,0,pan);
      return;
    }
    shot.apply(this,arguments);
    if(this.level&&!silenced){
      const {level,pan}=this.spatial(pos);
      this.voice('lowpass',this.inside?2400:1000,380,(this.inside ? .21:.09)*level,.31,this.inside ? .062:.165,-pan*.48);
    }
  };
  const blast=A.playBlast;
  A.playBlast=function(pos){
    if(!this.obstructed(pos))return blast.call(this,pos);
    if(!this.ctx||this.ctx.currentTime-(this.lastBlast??-1)<.09)return;
    this.lastBlast=this.ctx.currentTime;
    const {level,pan}=this.spatial(pos);
    this.voice('lowpass',500,78,.7*level,.78,0,pan);
    this.voice('sine',123,31,.23*level,.46,0,pan);
  };
  function soundStep(g,dt){
    const audio=g.audio;
    if(!audio.enabled||!audio.ctx)return;
    for(const gate of g.levelBuilder.gates){
      if(!gate.isOpen||gate.sounded)continue;
      gate.sounded=true;
      if(gate.progress>=1)continue;
      const {level,pan}=audio.spatial(gate.mesh.position);
      audio.voice('lowpass',1050,230,.38*level,.66,0,pan);
      audio.voice('triangle',94,161,.08*level,.68,0,pan);
      audio.voice('bandpass',3200,380,.42*level,.155,.61,pan);
    }
    g.earTick-=dt;
    if(g.earTick>0)return;
    g.earTick=.16;
    const p=g.player.pos;
    let steps=0;
    for(const a of g.guards){
      if(a.state==='DEAD'||p.distanceToSquared(a.pos)>15**2)continue;
      if(!a.footAt)a.footAt=a.pos.clone();
      if(a.footAt.distanceToSquared(a.pos)<1.1)continue;
      a.footAt.copy(a.pos);
      const {level,pan}=audio.spatial(a.pos),wall=audio.obstructed(a.pos);
      audio.voice('lowpass',wall?410:1700,180,(wall ? .12:.29)*level,.16,0,pan);
      audio.voice('sine',190,55,(wall ? .035:.083)*level,.115,0,pan);
      if(++steps>=3)break;
    }
    if(g.player.hp<=30&&g.simulationTime>=g.pulseAt){
      g.pulseAt=g.simulationTime+.85;
      for(const t of [0,.16])audio.voice('sine',93,44,.114,.23,t);
      audio.voice('bandpass',780,470,.085,.78,.08);
    }
  }
  const start=G.startMission,update=G.update;
  G.startMission=function(...args){
    start.apply(this,args);
    this.heat=this.hitTime=this.earTick=this.pulseAt=0;
    this.audio.level=this.levelBuilder;this.audio.settings=this.kit;
    this.audio.inside=['facility','silo','bunker1','bunker2'].includes(this.currentMissionId);
    this.audio.radioUntil=0;
    for(const id of ['shot-confirm','cp-toast','cp-note','perf','radio-log'])$(id).textContent='';
  };
  G.update=function(dt){
    const result=update.call(this,dt);
    if(this.appState==='PLAYING'){
      this.heat=Math.max(0,this.heat-dt*5);
      if(this.hitTime>0&&(this.hitTime-=dt)<=0)$('shot-confirm').textContent='';
      soundStep(this,dt);
    }
    return result;
  };
})();
