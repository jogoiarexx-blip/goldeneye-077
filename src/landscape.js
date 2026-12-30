// Recursos visuais pertencem ao grupo da fase. O descarte ocorre em world.clear.
(()=>{
  const G=GoldenEyeDamGame.prototype,V=THREE.Vector3;
  function texture(){
    const c=document.createElement('canvas');c.width=c.height=96;
    const x=c.getContext('2d'),r=x.createRadialGradient(48,48,0,48,48,48);
    r.addColorStop(0,'#fff');r.addColorStop(.35,'#ffffff8a');r.addColorStop(1,'#ffffff00');
    x.fillStyle=r;x.fillRect(0,0,96,96);
    return new THREE.CanvasTexture(c);
  }
  function pool(group,count,create){
    return Array.from({length:count},(_,i)=>{
      const m=create(i);m.visible=false;m.raycast=()=>{};group.add(m);return m;
    });
  }
  function water(group,id,state){
    const sea=id==='frigate';
    const geo=new THREE.PlaneGeometry(sea?250:29,sea?320:154,32,54);
    geo.rotateX(-Math.PI/2);
    const mat=new THREE.ShaderMaterial({
      uniforms:{clock:{value:0},sea:{value:sea?1:0}},
      vertexShader:`uniform float clock,sea;varying vec3 v;
        void main(){
          v=(modelMatrix*vec4(position,1.)).xyz;
          v.y+=(.04+.11*sea)*sin(v.x*.81+v.z*.55-clock*1.65);
          gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
        }`,
      fragmentShader:`uniform float clock;varying vec3 v;
        void main(){
          vec3 eye=normalize(cameraPosition-v);
          float wave=sin(v.z*4.+sin(v.x*1.5+clock)+clock*2.);
          float crossWave=sin(v.z*8.6+v.x*1.9-clock*2.1);
          float fresnel=pow(1.-abs(eye.y),4.);
          vec3 surface=mix(vec3(.065,.23,.32),vec3(.39,.56,.67),fresnel);
          float shine=pow(max(0.,.6*wave+.4*crossWave),8.);
          surface+=.033*wave+shine*(.13+.36*fresnel);
          gl_FragColor=vec4(surface,1.);
        }`
    });
    const m=new THREE.Mesh(geo,mat);m.position.set(sea?0:26,sea?-1.38:-1.62,sea?-57:-55);
    m.name='reflexos';m.raycast=()=>{};group.add(m);state.water=m;
  }
  function prepare(g){
    const l=g.levelBuilder,id=g.currentMissionId,group=l.levelGroup;
    const s=g.detail={group,id,time:0,index:0,scan:0,decor:[],fixtures:[],prints:[],steam:[],broken:[],occluders:[]};
    const map=texture();
    // Uma textura de relevo por missão, compartilhada pelas superfícies maiores.
    const grain=new Uint8Array(128*128*4);
    for(let i=0;i<grain.length;i+=4)grain[i]=76+Math.random()*100;
    const relief=new THREE.DataTexture(grain,128,128,THREE.RGBAFormat);
    relief.wrapS=relief.wrapT=THREE.RepeatWrapping;
    relief.magFilter=relief.minFilter=THREE.LinearFilter;
    relief.needsUpdate=true;
    let mapped=false;
    group.traverse(o=>{
      const m=o.material;
      if(o.name==='structure'&&m?.isMeshStandardMaterial&&m.map&&!m.bumpMap&&g.kit?.quality!=='low'){
        m.bumpMap=relief;m.bumpScale=.012;m.needsUpdate=true;mapped=true;
      }
    });
    if(!mapped)relief.dispose();
    const puff=()=>new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,color:0xd1dfe6}));
    const shell=new THREE.CylinderGeometry(.009,.009,.042,6);
    const alloy=new THREE.MeshStandardMaterial({color:0xe0b756,metalness:.42,roughness:.38});
    s.cases=pool(group,8,()=>new THREE.Mesh(shell,alloy));
    s.trails=pool(group,5,puff);
    s.trees=group.getObjectByName('tree-line');
    s.fog=g.scene.fog?.density;
    if(['dam','frigate'].includes(id))water(group,id,s);
    if(id.startsWith('surface')){
      const sole=new THREE.PlaneGeometry(.18,.36);sole.rotateX(-Math.PI/2);
      const tread=new THREE.MeshBasicMaterial({color:0x526477,transparent:true,opacity:.4,depthWrite:false});
      s.prints=pool(group,24,()=>new THREE.Mesh(sole,tread));
      s.last=g.player.pos.clone();s.stride=0;
    }
    group.traverse(m=>{
      if(m.name==='light-bars'&&m.material.isMeshBasicMaterial)s.fixtures.push(m);
      if(m.name==='truck-canvas'){
        const truck=m.parent;
        const glass=new THREE.Mesh(new THREE.BoxGeometry(1.93,.56,.06),
          new THREE.MeshStandardMaterial({color:0x558497,metalness:.45,roughness:.19}));
        glass.position.set(0,1.7,-2.47);truck.add(glass);
        const lamp=new THREE.MeshBasicMaterial({color:0xffdd96});
        for(const x of [-.8,.8]){
          const bulb=new THREE.Mesh(new THREE.BoxGeometry(.31,.15,.06),lamp);
          bulb.position.set(x,1.02,-2.49);truck.add(bulb);
        }
        s.truck=truck;
      }
    });
    if(s.fixtures.length){
      const lamps=s.fixtures[0],matrix=new THREE.Matrix4();
      s.bulbs=[];
      for(let i=0;i<lamps.count;i++){
        lamps.getMatrixAt(i,matrix);
        const point=new V().setFromMatrixPosition(matrix);
        s.bulbs.push(new THREE.Box3().setFromCenterAndSize(point,new V(2.6,.105,.28)));
      }
    }
    if(id==='facility'||id==='silo'||id==='runway'||id==='dam'){
      const vents=id==='runway'?[l.planeMesh.position.clone().add(new V(2,1,1)),s.truck?.position.clone().add(new V(1,.65,2.6))].filter(Boolean):
        id==='dam'?[new V(-11,-1,-25),new V(-11,-1,-70),new V(-11,-1,-110)]:
        (id==='facility'?l.tanks.slice(0,4):l.interactables.filter(o=>o.type==='silo_charge')).map(o=>o.position.clone());
      if(vents.length){
        s.steam=pool(group,vents.length*3,puff);
        s.steam.forEach((m,i)=>m.userData.origin=vents[i%vents.length]);
      }
    }
    // Orçamentos de detalhe por setor. Nunca ocultar objetos usados para interagir.
    const zones=new Map();
    for(const m of group.children){
      if(!m.isMesh||m.name||m.children.length||m.isInstancedMesh||m.geometry.type!=='BoxGeometry'||m.material.transparent)continue;
      const {width:w,height:h,depth:d}=m.geometry.parameters;
      if(!(Math.max(w,h,d)<1.35&&m.position.y>2.35&&m.visible))continue;
      const k=Math.floor(m.position.z/16);
      if(!zones.has(k))zones.set(k,[]);
      zones.get(k).push(m);
    }
    s.zones=zones;
    const screens=l.bunker1?.monitorMeshes||l.bunker2State?.monitorMeshes;
    if(screens?.length){
      const c=document.createElement('canvas');c.width=128;c.height=64;
      const x=c.getContext('2d');
      x.fillStyle='#134859';x.fillRect(0,0,128,64);
      for(let i=0;i<16;i++){
        x.fillStyle=i%5?'#62dee5':'#ffffff';x.fillRect(8,4*i,10+(47*i)%100,2);
      }
      s.display=new THREE.CanvasTexture(c);
      s.display.wrapT=THREE.RepeatWrapping;
      for(const screen of screens)if(screen.material?.isMaterial){
        screen.material.map=s.display;screen.material.needsUpdate=true;
      }
    }
    if(id==='bunker2'||id==='silo'||id==='facility'){
      s.beacon=new THREE.PointLight(0xff5030,0,11);group.add(s.beacon);
    }
  }
  G.disableFixture=function(i){
    const s=this.detail;
    if(!s?.bulbs?.[i]||s.broken.includes(i))return;
    s.broken.push(i);
    const lamp=s.fixtures[0];
    lamp.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));
    lamp.instanceMatrix.needsUpdate=true;
  };
  G.shootFixture=function(ray){
    const s=this.detail;
    if(!s?.bulbs||ray.direction.y<=0)return false;
    const hit=new V();
    for(let i=0;i<s.bulbs.length;i++){
      if(s.broken.includes(i)||!ray.intersectBox(s.bulbs[i],hit))continue;
      if(!hasLineOfSight(ray.origin,hit,this.levelBuilder.colliders))continue;
      this.disableFixture(i);this.spawnSpark(hit,0xffd178);this.audio.playImpact(true,hit);
      return true;
    }
    return false;
  };
  G.eject=function(){
    const s=this.detail;if(!s||this.player.inTank)return;
    const i=s.index++,c=s.cases[i%s.cases.length],puff=s.trails[i%s.trails.length];
    this.camera.updateMatrixWorld(true);
    c.position.set(.19,-.14,-.44).applyMatrix4(this.camera.matrixWorld);
    c.userData.velocity=new V(1.25,1.68,.14).applyQuaternion(this.camera.quaternion);
    c.visible=true;c.userData.age=0;
    this.muzzleFlash.getWorldPosition(puff.position);
    puff.visible=this.kit?.quality!=='low';puff.userData.age=0;
    puff.material.opacity=.11;puff.scale.setScalar(.05);
  };
  function detailTick(g,dt){
    const s=g.detail,l=g.levelBuilder,p=g.player.pos;
    if(!s||s.group!==l.levelGroup)return;
    const t=s.time+=dt,cheap=g.kit?.quality==='low'||(g.kit?.quality==='auto'&&g.slowFrames);
    for(const c of s.cases)if(c.visible){
      const v=c.userData.velocity;
      v.y-=9.8*dt;c.position.addScaledVector(v,dt);c.rotation.x+=dt*14;c.rotation.z+=dt*25;
      if(c.position.y<.04|| (c.userData.age+=dt)>.9)c.visible=false;
    }
    for(const m of s.trails)if(m.visible){
      const age=m.userData.age+=dt;
      m.position.y+=dt*.42;m.scale.setScalar(.05+age*.39);
      m.material.opacity=Math.max(0,.12-age*.35);m.visible=age<.34;
    }
    if(s.prints.length&&s.last.distanceToSquared(p)>.66){
      const foot=s.prints[s.stride++%s.prints.length],side=s.stride%2 ? .135:-.135;
      foot.position.set(p.x+side*Math.cos(g.player.yaw),.026,p.z-side*Math.sin(g.player.yaw));
      foot.rotation.y=g.player.yaw+side;foot.visible=p.z<=l.bounds.maxZ;s.last.copy(p);
    }
    if(s.water){s.water.visible=!cheap;s.water.material.uniforms.clock.value=t}
    if(s.id==='frigate'&&!cheap)g.camera.rotation.z=.004*Math.sin(t*1.25);
    if(s.trees)s.trees.position.x=.14*Math.sin(t*1.2);
    if(s.display)s.display.offset.y=t*.15%1;
    if(s.fog&&['surface2','statue','dam'].includes(s.id))
      g.scene.fog.density=s.fog*(1.09+.085*Math.sin(t*.51));
    const alarm=g.facilityEmergency||l.siloState?.alarmStarted||g.audio.combatIntensity;
    if(s.beacon){
      s.beacon.position.set(0,3.8,Math.round(p.z/14)*14);
      s.beacon.intensity=!cheap&&alarm?1.1+.72*Math.sin(t*4):0;
      for(const m of s.fixtures)m.material.color.setHex(alarm?0xffaa87:0xd4f6ff);
    }
    for(let i=0;i<s.steam.length;i++){
      const m=s.steam[i],o=m.userData.origin,h=(t*.38+i*.317)%1;
      m.visible=!cheap&&p.distanceToSquared(o)<52*52&&!m.userData.occluded;
      if(!m.visible)continue;
      m.position.set(o.x+.68*h*Math.cos(t+i),o.y+h*3,o.z+.9*h);
      m.scale.setScalar(1+3*h);m.material.opacity=.18*Math.sin(Math.PI*h);
    }
    if((s.scan-=dt)>0)return;
    s.scan=.2;
    const range=cheap?30:g.kit?.quality==='high'?85:54;
    // A silhueta e o volume de acerto permanecem os mesmos. Só omitir acessórios.
    for(const a of g.guards){
      if(a.state==='DEAD'||a.meshySpecialVisual)continue;
      if(!a.trim){
        a.trim=a.torsoGroup.children.filter(m=>m.isMesh&&m.geometry.parameters?.width<.2);
      }
      const close=p.distanceToSquared(a.pos)<(range*.7)**2;
      for(const m of a.trim)m.visible=close;
    }
    for(const [k,items] of s.zones){
      const near=Math.abs(k*16+8-p.z)<range+8;
      for(const m of items){
        m.visible=near;
        if(near&&m.position.distanceToSquared(p)>16**2){
          // Uma porta inteira entre observador e setor bloqueia os detalhes além dela.
          for(const gate of l.gates){
            if(gate.isOpen)continue;
            const b=gate.collider,z=(b.minZ+b.maxZ)/2;
            if((p.z-z)*(m.position.z-z)>=0)continue;
            const u=(z-p.z)/(m.position.z-p.z),x=p.x+(m.position.x-p.x)*u;
            if(x>b.minX+1&&x<b.maxX-1&&p.y+(m.position.y-p.y)*u<b.maxY-.7){m.visible=false;break}
          }
        }
      }
    }
    // Oculta detalhes pequenos atrás de paredes, sem alterar colisão ou IA.
    const eye=g.camera.position;
    for(const m of s.steam){
      if(!cheap&&p.distanceToSquared(m.userData.origin)<52*52)m.userData.occluded=!hasLineOfSight(eye,m.position,l.colliders);
    }
  }
  const start=G.startMission,update=G.update,select=G.selectMission;
  G.startMission=function(...args){start.apply(this,args);prepare(this)};
  G.selectMission=function(...args){
    select.apply(this,args);
    if(this.detail?.group!==this.levelBuilder.levelGroup)this.detail=null;
  };
  G.update=function(dt){
    const result=update.call(this,dt);
    if(this.appState==='PLAYING')detailTick(this,dt);
    return result;
  };
})();
