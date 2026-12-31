// Pontos de retorno por missão e dificuldade. Nunca substituir o dossiê ou desbloqueios.
(()=>{
  const G=GoldenEyeDamGame.prototype, by=id=>document.getElementById(id);
  const key=g=>'ge077_cp3_'+g.currentMissionId+'_'+g.difficulty;
  const memory=new Map();
  const collections=['interactables','pickups','npcs','gates','cameras','emplacements','tanks','padlocks','glassPanes','barrels','alarms'];
  const states=['bunker1','surface1','bunker2State','siloState','surface2State','statueState','frigateState'];
  const fields='completed destroyed exploded dead rescued hp health radius collected isOpen broken active disabled triggered'.split(' ');
  const select=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)&&['number','boolean','string'].includes(typeof obj[k])).map(k=>[k,obj[k]]));
  const validPos=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<500);
  // A chave sem sufixo mantém os pontos da v3.4. A memória só cobre falhas de escrita.
  const slots=[['','Automático'],['_manual','Manual'],['_previous','Reserva']];
  const controls=['cp-menu','cp-retry','cp-pause'];
  function get(k){
    if(memory.has(k))return memory.get(k);
    try{return localStorage.getItem(k)}catch{return null}
  }
  function put(k,json){
    try{
      if(json===null)localStorage.removeItem(k);
      else localStorage.setItem(k,json);
      memory.delete(k);
      return true;
    }catch{memory.set(k,json);return false}
  }
  function parse(g,raw){
    if(!raw)return null;
    try{
      const x=JSON.parse(raw),p=x?.player;
      const cfg=MISSIONS_DATA[g.currentMissionId].difficulties[g.difficulty];
      if(x?.v!==3||x.key!==key(g)||!validPos(x.pos)||!p||
        ![p.hp,p.armor,p.yaw,p.pitch,p.remoteMines].every(Number.isFinite)||
        p.hp<=0||p.hp>100||p.armor<0||p.armor>100||![0,1,2].includes(p.weaponIdx)||
        !Array.isArray(x.ammo)||x.ammo.length!==3||
        !x.ammo.every(w=>Number.isInteger(w?.clip)&&w.clip>=0&&Number.isInteger(w.reserve)&&w.reserve>=0)||
        !Array.isArray(x.guards)||x.guards.length>100||
        !x.guards.every(a=>validPos(a?.pos)&&Number.isFinite(a.hp)&&Number.isFinite(a.yaw))||
        !Array.isArray(x.obj)||x.obj.length!==cfg.objectives.length||
        !x.obj.every(o=>Array.isArray(o)&&typeof o[0]==='boolean'&&typeof o[1]==='string')||
        !collections.every(k=>Array.isArray(x[k])&&x[k].every(o=>o?.data&&typeof o.data==='object'))||
        !Number.isFinite(x.stats?.timeElapsed)||x.stats.timeElapsed<0||!x.states||
        (x.timer!=null&&!Number.isFinite(x.timer.remaining)))return null;
      return x;
    }catch{return null}
  }
  window.CheckpointFiles=Object.freeze({
    get, temporary:()=>memory.size>0,
    list(g){return slots.map(([suffix])=>key(g)+suffix)},
    valid(g,raw){
      const x=parse(g,raw);
      return !!x && Array.isArray(x.warnings) && Array.isArray(x.destroyedLights)
        && x.destroyedLights.every(Number.isInteger) && Array.isArray(x.marks)
        && x.marks.every(Number.isFinite) && Number.isSafeInteger(x.savedAt)
        && (!x.records||['personnel','casualty','compared'].every(k=>typeof x.records[k]==='boolean'));
    }
  });
  function points(g){
    const list=[];
    for(const [suffix,label] of slots){
      const k=key(g)+suffix,x=parse(g,get(k));
      if(x)list.push({suffix,label,x,temporary:memory.has(k)});
    }
    return list.sort((a,b)=>(b.x.savedAt||0)-(a.x.savedAt||0));
  }
  function forget(g){
    for(const [suffix] of slots)put(key(g)+suffix,null);
  }
  function ready(g){
    return !g.player.inTank&&!g.player.placedMines.length&&!g.statueMoment&&!g.frigateDisarm&&
      !g.bunkerDownload&&!g.mi6Combat?.reload&&g.player.hp>0&&(!g.siloCountdown||g.siloCountdown.remaining>12);
  }
  G.savePoint=function(automatic=false){
    if(!['PAUSED','PLAYING'].includes(this.appState)||!ready(this))return false;
    const p=this.player,l=this.levelBuilder;
    const x={v:3,key:key(this),pos:p.pos.toArray(),player:select(p,['yaw','pitch','hp','armor','crouched','weaponIdx','remoteMines']),
      ammo:p.weapons.map(w=>select(w,['clip','reserve','unlocked'])),stats:{...this.stats},
      obj:this.objectives.map(o=>[o.completed,o.title]),timer:this.siloCountdown,warnings:[...this.siloWarnings||[]],
      emergency:this.facilityEmergency,states:{},delay:this.bunker2ReinforcementDelay,
      destroyedLights:this.detail?.broken||[],vehicle:l.tankVehicle?.position.toArray(),
      marks:this.effects?.marks?Array.from(this.effects.marks.instanceMatrix.array.slice(0,16*this.effects.marks.count)):[],records:l.bunker2State?.records,
      guards:this.guards.map(a=>({pos:a.pos.toArray(),hp:a.hp,dead:a.state==='DEAD',yaw:a.mesh.rotation.y,
        brain:select(a,['yaw','state','patrolIdx','suspicion','searchTimer','fireCooldown','burstCount','reloadRemaining']),
        last:a.lastKnownPlayerPos?.toArray()}))};
    for(const k of states)if(l[k])x.states[k]=select(l[k],Object.keys(l[k]));
    for(const k of collections)x[k]=(l[k]||[]).map(o=>({
      id:o.id,data:select(o,fields),pos:o.position?.toArray?.(),visible:o.mesh?.visible,marker:o.visualMesh?.visible
    }));
    const k=key(this);
    x.savedAt=Math.max(Date.now(),...points(this).map(o=>(o.x.savedAt||0)+1));
    const json=JSON.stringify(x);
    if(!parse(this,json))return 'Dados inválidos • ponto anterior mantido';
    if(automatic){
      const prior=get(k);
      if(parse(this,prior)&&!put(k+'_previous',prior)){
        // Em caso de cota esgotada, preserve a última gravação em disco.
        memory.set(k,json);
        return 'Automático apenas nesta sessão';
      }
    }
    const persisted=put(automatic?k:k+'_manual',json);
    return (automatic?'Automático':'Manual')+(persisted?' salvo':' apenas nesta sessão');
  };
  function restore(g,x){
    const l=g.levelBuilder,p=g.player;
    for(const k of collections){
      const items=l[k]||[];
      x[k].forEach((s,i)=>{
        const o=s.id==null?items[i]:items.find(a=>a.id===s.id);
        if(!o)return;
        Object.assign(o,select(s.data,fields));
        if(o.mesh&&typeof s.visible==='boolean')o.mesh.visible=s.visible;
        if(o.visualMesh&&typeof s.marker==='boolean')o.visualMesh.visible=s.marker;
        if(validPos(s.pos)&&o.position?.fromArray){
          o.position.fromArray(s.pos);
          if(k==='npcs')o.mesh.position.copy(o.position);
        }
        if(k==='gates'&&o.isOpen){
          o.progress=1;o.mesh.position.x=o.openX;o.collider.minX=o.collider.maxX=9999;
        }
        if(o.destroyed&&o.mesh){
          if(k==='tanks'||k==='emplacements')o.mesh.scale.y=.45;
          if(k==='cameras'||k==='alarms')o.mesh.rotation.z=.35;
        }
      });
    }
    for(const k of states)if(l[k]&&x.states[k])Object.assign(l[k],select(x.states[k],Object.keys(l[k]).filter(f=>typeof l[k][f]===typeof x.states[k][f])));
    if(l.bunker2State&&x.records){
      Object.assign(l.bunker2State.records,select(x.records,['personnel','casualty','compared']));
      const st=l.bunker2State;
      st.waitItem.position.copy(st.natalya.position);st.waitItem.position.y=1.2;
      g.bunker2ReinforcementDelay=x.delay??7;
    }
    if(l.tankVehicle&&validPos(x.vehicle)){
      l.tankVehicle.position.fromArray(x.vehicle);
      l.tankVehicle.mesh.position.copy(l.tankVehicle.position);
    }
    if(x.marks?.length&&x.marks.every(Number.isFinite)){
      const fx=g.effects;
      fx.newMarks();
      fx.hits=fx.marks.count=Math.min(fx.limit,Math.floor(x.marks.length/16));
      fx.marks.instanceMatrix.array.set(x.marks.slice(0,fx.hits*16));
      fx.marks.instanceMatrix.needsUpdate=true;
    }
    for(const idx of x.destroyedLights||[])g.disableFixture?.(idx);
    const st=l.statueState;
    if(st){st.janus.mesh.visible=st.valentinMet&&!st.janusMet;st.recorderMesh.visible=st.recorderRevealed&&!st.recorderFound}
    g.siloCountdown=x.timer;g.siloWarnings=new Set(x.warnings);
    g.facilityEmergency=x.emergency;
    g.objectives.forEach((o,i)=>{o.completed=x.obj[i][0];o.title=String(x.obj[i][1]).replace(/[<>]/g,'')});
    for(let i=g.guards.length;i<x.guards.length;i++){
      const spawn=l.bunker2State?.reinforcementSpawns?.[i-l.guardSpawns.length];
      if(spawn)g.guards.push(new GuardAgent(g.scene,spawn,MISSIONS_DATA[g.currentMissionId].difficulties[g.difficulty],g.audio));
    }
    g.guards.forEach((a,i)=>{
      const s=x.guards[i];if(!s||!validPos(s.pos))return;
      a.pos.fromArray(s.pos);a.mesh.position.copy(a.pos);a.mesh.rotation.y=s.yaw;a.hp=s.hp;
      if(s.brain)Object.assign(a,select(s.brain,['yaw','state','patrolIdx','suspicion','searchTimer','fireCooldown','burstCount','reloadRemaining']));
      if(!Number.isInteger(a.patrolIdx)||a.patrolIdx<0||a.patrolIdx>=a.patrolPoints.length)a.patrolIdx=0;
      if(validPos(s.last))a.lastKnownPlayerPos=new THREE.Vector3().fromArray(s.last);
      if(s.dead){a.state='DEAD';a.mesh.visible=false;a.v13Discovered=true}
    });
    Object.assign(p,select(x.player,['yaw','pitch','hp','armor','crouched','remoteMines']));
    p.pos.fromArray(x.pos);
    p.weapons.forEach((w,i)=>Object.assign(w,select(x.ammo[i],['clip','reserve','unlocked'])));
    if(x.player.weaponIdx!==0)g.switchWeapon(x.player.weaponIdx);
    Object.assign(g.stats,select(x.stats,Object.keys(g.stats)));
    g.camera.position.copy(p.pos);g.camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
    g.camera.updateMatrixWorld(true);g.walkMap=null;g.guideTick=.2;
    g.audio.combatIntensity=g.guards.some(a=>a.state==='ALERTED');
    g.audio.setAmbientCombat(g.audio.combatIntensity);
    g.updateHUD();g.notifyHUD('PONTO DE RETORNO RESTAURADO');
  }
  const count=g=>g.levelBuilder.interactables.filter(o=>o.completed).length+g.objectives.filter(o=>o.completed).length+g.levelBuilder.gates.filter(o=>o.isOpen).length;
  const start=G.startMission,update=G.update,success=G.completeMissionSuccess;
  G.startMission=function(...args){
    start.apply(this,args);this.checkCount=count(this);this.pendingPoint=false;
  };
  G.update=function(dt){
    const result=update.call(this,dt);
    if(this.appState==='PLAYING'){
      const n=count(this);
      if(n>this.checkCount)this.pendingPoint=true;
      this.checkCount=n;
      if(this.pendingPoint&&ready(this)){
        this.pendingPoint=false;
        const msg=this.savePoint(true);
        if(msg){by('cp-toast').textContent=msg;this.pointDelay=2}
      }
      if(this.pointDelay>0){this.pointDelay-=dt;if(this.pointDelay<=0)by('cp-toast').textContent=''}
    }
    return result;
  };
  G.completeMissionSuccess=function(...args){
    forget(this);
    const result=success.apply(this,args);
    try{
      const totals=JSON.parse(localStorage.ge077_awards||'{}');
      const id=this.currentMissionId,old=totals[id]||0;
      totals[id]=old|1|(this.stats.alarmsTriggered===0?2:0)|(this.difficulty==='00_AGENT'?4:0);
      localStorage.ge077_awards=JSON.stringify(totals);
      const earned=totals[id]&~old;
      if(earned)by('results-subtitle').textContent+=' • '+['Missão cumprida','Fantasma','Elite'].filter((_,i)=>earned&(1<<i)).join(' · ');
    }catch{}
    return result;
  };
  function paint(g){
    const list=points(g);
    if(g.appState==='PAUSED')by('cp-note').textContent='';
    for(const id of controls){
      const b=by(id),picker=by(id+'-slot');
      b.hidden=!list.length;
      picker.hidden=list.length<2;
      const options=list.map(({suffix,label,x,temporary})=>{
        const life=Math.ceil(x.player.hp),done=x.obj.filter(o=>o[0]).length;
        const description=label+' · '+g.formatTime(x.stats.timeElapsed)+' · '+life+'% vida · '+done+'/'+x.obj.length+' objetivos';
        return new Option(description+(temporary?' · sessão':''),suffix);
      });
      picker.replaceChildren(...options);
      if(list.length)b.textContent=list.length===1?'Retomar • '+options[0].text:'Retomar ponto';
    }
    try{
      const all=JSON.parse(localStorage.ge077_awards||'{}');
      const total=Object.values(all).filter(v=>v&1).length;
      const medals=['Missão cumprida','Fantasma','Elite'].filter((_,i)=>all[g.currentMissionId]&(1<<i));
      by('awards').textContent=['Missões com medalha '+total+'/10',...medals].join(' · ');
      by('awards').title='Fantasma • termine sem alarme. Elite • vença em 00 Agent.';
      by('accent').disabled=total<3;
      document.body.classList.toggle('gold-kit',total>=3&&localStorage.ge077_gold==='1');
    }catch{}
  }
  for(const method of ['refreshDossierUI','setScreen']){
    const original=G[method];
    G[method]=function(...args){
      const value=original.apply(this,args);
      if(args[0]!=='screen-hud'&&args[0]!=='screen-cutscene')paint(this);
      return value;
    };
  }
  window.addEventListener('load',()=>{
    const g=window.gameInstance;if(!g)return;
    by('accent').onclick=()=>{try{localStorage.ge077_gold=localStorage.ge077_gold==='1'?'0':'1';paint(g)}catch{}};
    by('cp-save').onclick=()=>{const msg=g.savePoint();paint(g);by('cp-note').textContent=msg||'Aguarde o fim da ação, saia do tanque ou detone as minas. Não é possível salvar nos 12 segundos finais.'};
    for(const id of controls)by(id).onclick=()=>{
      const selected=by(id+'-slot').value;
      const list=points(g);
      const chosen=list.find(o=>o.suffix===selected);
      if(!chosen){
        paint(g);
        by(id+'-error').textContent='Ponto indisponível. Confira as opções atualizadas.';
        return;
      }
      by(id+'-error').textContent='';
      for(const item of [chosen,...list.filter(o=>o!==chosen)]){
        g.startMission();g.finishIntroCutscene();
        try{
          restore(g,item.x);g.checkCount=count(g);
          if(item!==chosen)g.notifyHUD('RECUPERADO • '+item.label.toUpperCase());
          return;
        }catch(error){console.warn('Falha ao retomar ponto',item.label,error)}
      }
      // Não apagar uma gravação por falha de reconstrução da cena.
      g.failMission('Falha ao retomar. Os pontos foram preservados. Tente reiniciar a missão.');
    };
    paint(g);
  });
})();
