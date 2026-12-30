/* Melhorias incrementais das missões Dam, Facility e Runway. */
(() => {
  'use strict';
  if (typeof GoldenEyeDamGame === 'undefined' || typeof GuardAgent === 'undefined') return;

  function overlapsObstacle(x, z, radius, colliders, maxHeight = 1.7) {
    for (const b of colliders) {
      if (b.minX > b.maxX || (b.maxY ?? 5) <= 0.45 || (b.minY ?? 0) >= maxHeight) continue;
      if (x + radius > b.minX && x - radius < b.maxX &&
          z + radius > b.minZ && z - radius < b.maxZ) return true;
    }
    return false;
  }

  // Guardas respeitam volumes de colisão, portas e obstáculos fechados.
  const guardUpdate = GuardAgent.prototype.update;
  GuardAgent.prototype.update = function (dt, playerPos, colliders, shoot) {
    const prev = this.pos.clone();
    guardUpdate.call(this, dt, playerPos, colliders, shoot);
    if (this.state === 'DEAD') return;
    if (!overlapsObstacle(this.pos.x, this.pos.z, 0.34, colliders)) {
      this.blockedSeconds = 0;
      return;
    }
    const intended = this.pos.clone();
    let x = overlapsObstacle(intended.x, prev.z, 0.34, colliders) ? prev.x : intended.x;
    let z = overlapsObstacle(x, intended.z, 0.34, colliders) ? prev.z : intended.z;
    if (overlapsObstacle(x, z, 0.34, colliders)) { x = prev.x; z = prev.z; }
    this.pos.x = x;
    this.pos.z = z;
    this.mesh.position.copy(this.pos);
    this.blockedSeconds = (this.blockedSeconds || 0) + dt;
    if (this.blockedSeconds > 2.8 && this.state === 'PATROL' && this.patrolPoints.length > 1) {
      this.patrolIdx = (this.patrolIdx + 1) % this.patrolPoints.length;
      this.blockedSeconds = 0;
    }
  };

  const game = GoldenEyeDamGame.prototype;
  const originalCollision = game.resolvePlayerCollision;
  game.resolvePlayerCollision = function (nextPos) {
    originalCollision.call(this, nextPos);
    if (!this.player.inTank) return;
    const bounds = this.levelBuilder.bounds;
    const radius = 1.7;
    const canFit = (x, z) => x >= bounds.minX + radius && x <= bounds.maxX - radius &&
      z >= bounds.minZ + radius && z <= bounds.maxZ - radius &&
      !overlapsObstacle(x, z, radius, this.levelBuilder.colliders, 2.4);
    if (canFit(nextPos.x, nextPos.z)) return;
    const original = this.player.pos;
    if (canFit(nextPos.x, original.z)) nextPos.z = original.z;
    else if (canFit(original.x, nextPos.z)) nextPos.x = original.x;
    else { nextPos.x = original.x; nextPos.z = original.z; }
  };

  const oldStart = game.startMission;
  game.startMission = function () {
    if (this.missionFx) this.missionFx.forEach(fx => {
      this.scene.remove(fx.mesh);
      fx.mesh.geometry.dispose();
      fx.mesh.material.dispose();
    });
    this.missionFx = [];
    this.facilityEmergency = false;
    // Atualiza a diretiva já no primeiro quadro jogável da nova missão.
    this.walkMap = null;
    this.guideTick = 0.20;
    oldStart.call(this);
    this.emergencyLamps = [];
    if (this.currentMissionId === 'facility') {
      for (const z of [-48, -64, -80]) {
        const material = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), material);
        lens.position.set(0, 3.76, z);
        const light = new THREE.PointLight(0xff3344, 0, 10);
        light.position.copy(lens.position);
        this.levelBuilder.levelGroup.add(lens, light);
        this.emergencyLamps.push({ lens, light });
      }
      this.levelBuilder.npcs.forEach(npc => { npc.originalYaw = npc.mesh.rotation.y; });
    }
  };

  // O backup da Dam só pode ser interceptado depois de instalar o modem.
  const originalInteract = game.interact;
  game.interact = function () {
    if (this.appState !== 'PLAYING') return;
    if (this.currentMissionId === 'dam') {
      const data = this.levelBuilder.interactables.find(x => x.id === 'data_backup');
      const modem = this.levelBuilder.interactables.find(x => x.id === 'place_modem');
      if (data && modem && !data.completed && !modem.completed &&
          this.player.pos.distanceTo(data.position) <= data.radius) {
        this.audio.playGadgetBeep(false);
        this.notifyHUD('ACESSO NEGADO: INSTALE O MODEM NO TERMINAL CENTRAL PRIMEIRO');
        return;
      }
    }
    // Falha na saída do Runway não pode forçar desembarque do tanque.
    if (this.currentMissionId === 'runway' && this.player.inTank) {
      const plane = this.levelBuilder.interactables.find(x => x.id === 'runway_plane');
      if (plane && this.player.pos.distanceTo(plane.position) <= plane.radius + 1.5 &&
          this.objectives.some(obj => obj.id !== 'runway_plane' && !obj.completed)) {
        this.tryTriggerMissionExit('runway_plane');
        return;
      }
    }
    originalInteract.call(this);
  };

  const originalTankDamage = game.damageChemicalTank;
  game.damageChemicalTank = function (tank, damage, hitPoint) {
    const previouslyDestroyed = tank.destroyed;
    originalTankDamage.call(this, tank, damage, hitPoint);
    if (this.currentMissionId === 'facility' && !previouslyDestroyed && tank.destroyed) {
      if (!this.facilityEmergency) this.audio.playAlarmPulse();
      this.facilityEmergency = true;
    }
  };

  const originalEmplacementDamage = game.damageEmplacement;
  game.damageEmplacement = function (emp, damage, hitPoint) {
    const previouslyDestroyed = emp.destroyed;
    originalEmplacementDamage.call(this, emp, damage, hitPoint);
    if (this.currentMissionId !== 'runway' || previouslyDestroyed || !emp.destroyed) return;
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 9, 7),
      new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.42, depthWrite: false })
    );
    smoke.position.copy(emp.position);
    smoke.position.y += 0.85;
    smoke.raycast = () => {};
    this.scene.add(smoke);
    this.missionFx = this.missionFx || [];
    this.missionFx.push({ mesh: smoke, age: 0, lifetime: 13 });
  };

  // Orientação contextual sem minimapa nem localização de inimigos.
  const labels = {
    disable_alarms: 'Neutralizar alarmes', place_modem: 'Instalar modem',
    data_backup: 'Interceptar dados', bungee: 'Plataforma de salto',
    contact_doak: 'Localizar Dra.', meet_006: 'Encontrar agente 006',
    destroy_tanks: 'Destruir tanques químicos', facility_exit: 'Saída da instalação',
    ignition_key: 'Encontrar chave de ignição', destroy_emplacements: 'Destruir defesas',
    runway_intel: 'Planos de voo', runway_plane: 'Avião de fuga',
    frigate_rescue_hostages: 'Libertar reféns', frigate_disarm_bridge: 'Desarmar bomba da ponte',
    frigate_disarm_engine: 'Desarmar bomba das máquinas',
    frigate_heli_tracker: 'Instalar rastreador', frigate_exit: 'Evacuar navio',
    s2_disable_surveillance: 'Desativar câmeras de vigilância',
    s2_cut_bunker_link: 'Cortar enlace com o bunker',
    s2_disable_helicopter: 'Neutralizar helicóptero de apoio',
    s2_bunker_entry: 'Entrada subterrânea',
    b2_compare_records: 'Cruzar registros de funcionários e baixas',
    b2_get_videotape: 'Recuperar fita de vídeo',
    b2_destroy_cameras: 'Destruir câmeras do bunker',
    b2_get_manual: 'Recuperar manual GoldenEye',
    b2_escape_with_natalya: 'Escapar com Natalya',
    st_valentin: 'Encontrar Valentin na clareira oeste',
    st_janus: 'Confrontar Janus junto ao obelisco',
    st_helicopter: 'Investigar o helicóptero abandonado',
    st_natalya: 'Localizar Natalya no setor norte',
    st_flight_recorder: 'Recuperar gravador do helicóptero',
    st_exit: 'Sair do parque das estátuas'
  };
  // A ordem do dossiê agrupa objetivos do mesmo tipo. Para caminhar, agrupar
  // por setor e incluir as pré-condições que não aparecem no dossiê.
  const steps = {
    silo_start:'Ativar terminal de emergência', get_safe_key:'Chave do cofre',
    b2_free_natalya:'Libertar Natalya', b2_personnel_log:'Registro de funcionários',
    b2_casualty_log:'Registro de baixas', open_run_gate_1:'Destravar portão da pista',
    open_gate_1:'Abrir portão da entrada',open_gate_2:'Abrir portão da represa',
    s2_gate_switch:'Abrir portão norte',photo_main_screen:'Fotografar a tela',
    photo_silo_satellite:'Fotografar satélite',disable_antenna:'Desligar antena',
    get_plans:'Abrir cofre',surface_vent:'Torre de ventilação'
  };
  const readers = new Map([
    ['fac_gate_1','open_fac_gate_1'], ['fac_gate_2','open_fac_gate_2']
  ]);
  game.nextDirective = function() {
    const l=this.levelBuilder, list=[], mission=this.currentMissionId;
    const add=(item,id,action='use',title='')=>{
      if(!item || item.completed || item.destroyed) return;
      const radius=action==='shoot'?4:action==='mine'?3:item.radius;
      list.push({item,id,action,radius,aim:action==='shoot'||action==='photo',
        label:steps[item.id]||labels[id]||title||id});
    };
    const byId=id=>l.interactables.find(i=>i.id===id);
    for(const obj of this.objectives) {
      if(obj.completed || obj.type==='civilians') continue;
      const id=obj.id;
      if(id==='disable_alarms') l.alarms.forEach(x=>add(x,id,'shoot'));
      else if(id==='destroy_tanks') l.tanks.forEach(x=>add(x,id,'mine'));
      else if(id==='destroy_emplacements') l.emplacements.forEach(x=>add(x,id,'mine'));
      else if(id === 'frigate_rescue_hostages') {
        for(const i of l.interactables) if(i.type==='frigate_hostage') add(i,id);
      } else if(id==='b2_destroy_cameras') {
        for(const i of l.interactables) if(i.type==='b2_camera'&&!i.camera.destroyed) add(i,id);
      } else {
        if(id==='get_plans' && !this.objectives.some(o=>o.id==='get_safe_key'))
          add(byId('get_safe_key'),'get_safe_key');
        if(id==='b2_compare_records') {
          add(byId('b2_personnel_log'),id);
          add(byId('b2_casualty_log'),id);
        }
        if(id==='b2_escape_with_natalya'&&!l.bunker2State.freed)
          add(byId('b2_free_natalya'),id);
        add(byId(id),id,id.startsWith('photo_')?'photo':'use',obj.title);
      }
    }
    if(mission==='silo' && !l.siloState.alarmStarted) add(byId('silo_start'),'silo_start');
    // A sequência narrativa de Statue e o encontro antes dos tanques em
    // Facility são obrigatórios. Em Bunker 1 o computador vem antes dos dados.
    if(!['statue','facility','bunker1'].includes(mission))
      list.sort((a,b)=>b.item.position.z-a.item.position.z);
    let task=list[0];
    if(!task) return null;
    if(task.id==='b2_escape_with_natalya' && l.bunker2State.freed &&
        !l.bunker2State.following && !l.bunker2State.escortReady) {
      const item=l.bunker2State.waitItem;
      task={item,id:item.id,radius:item.radius,action:'use',label:'Chamar Natalya'};
    }
    const gate=l.gates.find(d=>!d.isOpen && task.item.position.z<d.collider.minZ);
    if(gate) {
      const item=readers.has(gate.id)?byId(readers.get(gate.id)):
        l.interactables.find(i=>i.type==='gate_switch' && i.gateId===gate.id);
      if(item && !item.completed) return {item,id:item.id,radius:item.radius,action:'use',
        label:steps[item.id]||'Abrir porta '+(l.gates.indexOf(gate)+1)};
    }
    return task;
  };

  function updateGuide(g) {
    let view=document.getElementById('mission-guide');
    if(!view) {
      view=document.createElement('div');
      view.id='mission-guide';
      view.innerHTML='<span class="route-arrow" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 20 20"><path fill="currentColor" d="M10 1 18 18 10 14 2 18Z"/></svg></span><span class="route-label"></span><strong></strong>';
      document.getElementById('screen-hud').appendChild(view);
    }
    view.hidden=g.guideEnabled===false;
    if(view.hidden) return;
    const task=g.nextDirective();
    const route=task?g.walkRoute(task):{};
    const [arrow,label,info]=view.children;
    let text=task?.label||'Diretivas concluídas', detail='';
    if(route.returning) text='Voltar pelo portal';
    if(g.player.inTank && task) text+=' · tanque';
    if(route.next) {
      const dx=route.next.x-g.player.pos.x, dz=route.next.z-g.player.pos.z;
      const angle=Math.atan2(dx,-dz)+g.player.yaw;
      arrow.style.transform='rotate('+angle+'rad)';
      detail=(route.direct?'≈ ':'')+Math.round(route.meters)+' m';
      if(route.ready) detail={use:'USAR',photo:'MIRAR',shoot:'ATIRAR',mine:'DESTRUIR'}[task.action];
    } else if(task) detail=route.waiting?'ABRINDO':'SEM ROTA';
    arrow.hidden=!route.next;
    if(label.textContent!==text) label.textContent=text;
    if(info.textContent!==detail) info.textContent=detail;
  }

  const originalUpdate = game.update;
  game.update = function (dt) {
    originalUpdate.call(this, dt);
    if (this.appState !== 'PLAYING') return;
    this.guideTick = (this.guideTick || 0) + dt;
    if (this.guideTick >= 0.20) {
      this.guideTick = 0;
      updateGuide(this);
    }
    if (this.currentMissionId === 'facility') {
      const pulse = this.facilityEmergency ? (0.55 + Math.sin(this.stats.timeElapsed * 9) * 0.4) : 0;
      for (const lamp of (this.emergencyLamps || [])) {
        lamp.light.intensity = pulse;
        lamp.lens.material.color.setHex(this.facilityEmergency && pulse > 0.55 ? 0xff3344 : 0x7f1d1d);
      }
      for (const npc of this.levelBuilder.npcs) {
        if (npc.role !== 'scientist' || npc.dead) continue;
        const panic = this.facilityEmergency || this.audio.combatIntensity;
        const dest = panic ? 0.78 : 1;
        npc.mesh.scale.y = THREE.MathUtils.lerp(npc.mesh.scale.y, dest, Math.min(1, dt * 6));
        npc.mesh.rotation.y = THREE.MathUtils.lerp(npc.mesh.rotation.y,
          panic ? Math.atan2(npc.position.x - this.player.pos.x, npc.position.z - this.player.pos.z) : npc.originalYaw,
          Math.min(1, dt * 2));
      }
    }
    for (let i = (this.missionFx || []).length - 1; i >= 0; i--) {
      const fx = this.missionFx[i];
      fx.age += dt;
      fx.mesh.position.y += dt * 0.42;
      fx.mesh.scale.setScalar(1 + fx.age * 0.18);
      fx.mesh.material.opacity = 0.42 * Math.max(0, 1 - fx.age / fx.lifetime);
      if (fx.age >= fx.lifetime) {
        this.scene.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mesh.material.dispose();
        this.missionFx.splice(i, 1);
      }
    }
  };

  // [H] permite ocultar ou exibir a orientação sem interromper a missão.
  if (typeof window !== 'undefined') window.addEventListener('keydown', (event) => {
    const running = window.gameInstance;
    if (event.code !== 'KeyH' || event.repeat || !running || running.appState !== 'PLAYING') return;
    running.guideEnabled = running.guideEnabled === false;
    updateGuide(running);
    running.notifyHUD(running.guideEnabled ? 'GUIA DE OBJETIVOS ATIVADO' : 'GUIA DE OBJETIVOS DESATIVADO');
  });
})();
