// Detalhes gerados no carregamento. Os objetos pertencem ao levelGroup da missão.
const MissionEnvironment = (() => {
  'use strict';
  const skies = {
    dam:      ['#163e69','#73a0bd','#ffdda8','#a4acb3','#637b8b'],
    runway:   ['#183c63','#5387ad','#f4e1bd','#9faeba','#70879b'],
    surface1: ['#2f618a','#91b7d2','#fff4df','#b3c5d2','#819bb0'],
    surface2: ['#152744','#4c6e96','#efaf9e','#847f9a','#52657b'],
    frigate:  ['#124364','#619aba','#fce4bc','#8fa2aa','#627f92'],
    statue:   ['#060f23','#183252','#8099ac','#385368','#233d4c']
  };
  const randomSequence = seed => () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  };
  function canvas(w,h) {
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d');
  }
  function ramp(g,stops) {
    for(const [t,color] of stops)g.addColorStop(t,color);
    return g;
  }
  function backdrop(group,id,random) {
    const ctx=canvas(2048,1024),[zenith,sky,haze,far,near]=skies[id];
    const night=id==='statue',sea=id==='frigate';
    ctx.fillStyle=ramp(ctx.createLinearGradient(0,150,0,525),
      [[0,zenith],[.58,sky],[.94,haze],[1,near]]);
    ctx.fillRect(0,0,2048,1024);
    const x=night?1404:1668,y=night?399:421;
    ctx.fillStyle=ramp(ctx.createRadialGradient(x,y,0,x,y,night?94:195),
      [[0,night?'#bdeaffbf':'#fff5d9'],[.3,night?'#a3d9ff40':'#ffe7ad72'],[1,'#ffefcd00']]);
    ctx.fillRect(0,0,2048,512);
    ctx.fillStyle=night?'#def4ff':'#fff8df';
    ctx.beginPath();ctx.arc(x,y,night?11:8,0,Math.PI*2);ctx.fill();
    if(night)for(let i=0;i<650;i++){
      ctx.globalAlpha=random()*.66;
      ctx.fillRect(random()*2048,110+random()*345,1,1);
    }
    // As nuvens passam pela emenda da panorâmica.
    for(let i=0;i<150;i++){
      const u=random()*2048,v=230+random()*236,w=12+random()*120;
      ctx.globalAlpha=.04+random()*.16;
      for(const offset of [-2048,0,2048]){
        if(u+offset+w<0||u+offset-w>2048)continue;
        ctx.save();ctx.translate(u+offset,v);ctx.scale(w,2+random()*10);
        ctx.fillStyle=ramp(ctx.createRadialGradient(0,0,0,0,0,1),[[0,'#fff9ed'],[1,'#fff9ed00']]);
        ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
    }
    ctx.globalAlpha=1;
    // Perfil periódico em várias escalas. O horizonte marítimo permanece baixo.
    for(let layer=0;layer<3;layer++){
      const ridge=new Float32Array(2048);
      for(let n=16;n<=1024;n*=2){
        const knots=Array.from({length:n},()=>random()-.5);
        for(let u=0;u<2048;u++){
          const k=u*n/2048,i=Math.floor(k),t=k-i;
          ridge[u]+=(knots[i]*(1-t)+knots[(i+1)%n]*t)*Math.pow(16/n,.73);
        }
      }
      ctx.fillStyle=[far,near,near][layer];
      ctx.globalAlpha=layer===1?.56:1;
      for(let u=0;u<2048;u++){
        const h=sea?8:night?38:92;
        const top=Math.floor(511-(.65-layer*.24+ridge[u]*.68)*h);
        ctx.fillRect(u,top,1,1024-top);
        if(!night&&!sea&&!layer){
          ctx.fillStyle='#f1f6fa90';
          ctx.fillRect(u,top,1,Math.max(0,Math.floor((430-top)*.35+random()*2)));
          ctx.fillStyle=far;
        }
      }
    }
    const map=new THREE.CanvasTexture(ctx.canvas);
    map.wrapS=THREE.RepeatWrapping;
    const dome=new THREE.Mesh(new THREE.SphereGeometry(225,48,28),
      new THREE.MeshBasicMaterial({map,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));
    dome.name='horizon';dome.frustumCulled=false;dome.renderOrder=-100;
    dome.onBeforeRender=(_r,_s,camera)=>dome.matrixWorld.copyPosition(camera.matrixWorld);
    dome.raycast=()=>{};
    group.add(dome);
  }

  function batchStructure(world,boxes) {
    // Somente peças fixas de addBox. Portas e objetos interativos têm malhas próprias.
    const batches=new Map();
    let saved=0;
    for(const {mesh,z} of boxes){
      if(mesh.parent!==world.levelGroup||mesh.children.length||!mesh.visible||
        mesh.material.transparent||mesh.geometry.type!=='BoxGeometry')continue;
      const key=mesh.material.id+'/'+mesh.castShadow+'/'+Math.floor((z+8)/64);
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(mesh);
    }
    for(const list of batches.values()){
      if(list.length<3)continue;
      const positions=[],normals=[],uv=[],indices=[];
      const point=new THREE.Vector3();
      for(const mesh of list){
        mesh.updateMatrix();
        const geom=mesh.geometry,a=geom.attributes,base=positions.length/3;
        for(let i=0;i<a.position.count;i++){
          point.fromBufferAttribute(a.position,i).applyMatrix4(mesh.matrix);
          positions.push(point.x,point.y,point.z);
          point.fromBufferAttribute(a.normal,i).transformDirection(mesh.matrix);
          normals.push(point.x,point.y,point.z);
          uv.push(a.uv.getX(i),a.uv.getY(i));
        }
        for(const index of geom.index.array)indices.push(index+base);
        world.levelGroup.remove(mesh);geom.dispose();
      }
      const geometry=new THREE.BufferGeometry();
      for(const [name,data,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])
        geometry.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
      geometry.setIndex(indices);
      const batch=new THREE.Mesh(geometry,list[0].material);
      batch.name='structure';batch.receiveShadow=true;batch.castShadow=list[0].castShadow;
      world.levelGroup.add(batch);
      saved+=list.length-1;
    }
    return saved;
  }

  function lighting(world,id,boxes) {
    const group=world.levelGroup;
    const interior=!skies[id],winter=id.startsWith('surface');
    const hemi=group.children.find(o=>o.isHemisphereLight);
    if(hemi){
      hemi.groundColor.setHex(interior?0x45566d:0x465674);
      if(interior)hemi.intensity=1.03;
      if(id==='surface2'){hemi.intensity=.72;hemi.color.setHex(0xbdcefc)}
    }
    if(interior){
      const lights=group.children.filter(o=>o.isPointLight);
      lights.forEach((o,i)=>{
        if(id==='facility'){o.intensity=.64;o.color.setHex(i%3===1?0xffe1b2:0xb6efff)}
      });
      for(const {mesh,h,y} of boxes){
        const m=mesh.material;
        if(m.isMeshStandardMaterial&&m.map&&(h>3||y<0)){
          m.roughness=Math.max(m.roughness,.77);m.metalness=Math.min(m.metalness,.09);
        }
      }
    }else{
      world.scene.fog.color.set(skies[id][4]);
      // Retirar os cones decorativos gigantes que recortavam o horizonte.
      for(const o of group.children){
        if(o.geometry?.type==='ConeGeometry'&&o.geometry.parameters.radius>20)o.visible=false;
      }
      const sun=group.children.find(o=>o.isDirectionalLight);
      if(sun&&id!=='statue'){
        sun.color.setHex(id==='surface2'?0xffbc9a:0xffe5be);
        if(id==='dam'||winter){
          const center=winter?-59:-42;
          sun.target.position.set(0,0,center);
          group.add(sun.target);
          sun.position.set(-56,92,center+46);
          const extent=winter?133:94;
          Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:255});
          sun.shadow.camera.updateProjectionMatrix();
          sun.shadow.normalBias=.045;
        }
      }
    }
  }

  function ground(group,id,boxes,random) {
    const slab=boxes.find(b=>b.w>15&&b.d>100&&Math.abs(b.y+b.h/2)<.1);
    if(!slab)return;
    const {x,y,z,w,h,d}=slab,ctx=canvas(512,2048);
    const interior=!skies[id],snow=id.startsWith('surface'),park=id==='statue';
    const color=id==='facility'?'#75dbc6':id==='bunker1'?'#9accdc':'#edb555';
    ctx.scale(512/w,2048/d);ctx.translate(w/2-x,d/2-z);
    const start=z-d/2,end=z+d/2;
    if(interior||id==='frigate'){
      ctx.fillStyle='#09142250';
      for(let i=start;i<end;i+=3)ctx.fillRect(-w/2,i,w,.045);
      for(let i=-w/2;i<w/2;i+=3)ctx.fillRect(i,start,.055,d);
      for(const sign of [-1,1]){
        ctx.fillStyle=color+'ae';
        ctx.fillRect(sign*2.6,start,.115,d);
        ctx.fillStyle='#e2f2ff73';
        for(let i=start;i<end;i+=4)ctx.fillRect(sign*2.85,i,.065,2.5);
        for(let i=end-4;i>start;i-=12){
          ctx.fillStyle='#0917238a';ctx.fillRect(sign*3.45-.31,i,.62,3.2);
          ctx.fillStyle='#afbcc055';
          for(let n=0;n<16;n++)ctx.fillRect(sign*3.45-.28,i+n*.2,.56,.065);
        }
      }
      if(interior)for(let i=end-7;i>start;i-=14){
        ctx.fillStyle=ramp(ctx.createRadialGradient(0,i,0,0,i,6),[[0,'#a4efff38'],[1,'#a4efff00']]);
        ctx.fillRect(-6,i-6,12,12);
      }
    }else if(id==='dam'||id==='runway'){
      // Marcas de pneus, remendos de asfalto e juntas de dilatação.
      for(let i=start;i<end;i+=9){
        ctx.fillStyle='#06122670';ctx.fillRect(-w/2,i,w,.045);
        ctx.fillStyle='#cedbec45';ctx.fillRect(-w/2,i+.05,w,.032);
      }
      for(let i=0;i<600;i++){
        const lane=i%2?-1:1;
        ctx.fillStyle='rgba(6,11,15,'+(.025+.09*random())+')';
        ctx.fillRect(lane*(.76+random()*.48),start+random()*d,.06+random()*.13,random()*6);
      }
      for(const side of [-1,1]){
        ctx.fillStyle='#f5cb79b0';
        for(let i=end-10;i>start;i-=10){
          for(let n=0;n<6;n++){
            ctx.save();ctx.translate(side*(id==='dam'?6.6:6.2),i+n*.48);
            ctx.rotate(side*.6);ctx.fillRect(-.4,0,.8,.14);ctx.restore();
          }
        }
      }
    }else if(snow||park){
      for(let i=0;i<900;i++){
        const px=random()*w-w/2,pz=start+random()*d;
        ctx.fillStyle=i%2?'#2d445012':'#efffff0a';
        ctx.beginPath();ctx.ellipse(px,pz,random()*2+.2,random()*5+.5,random(),0,6.29);ctx.fill();
      }
    }
    // Uma única camada de oclusão estática. Não desenhar marcas sob portões móveis.
    for(const b of boxes){
      if(!b.solid||b.y-b.h/2>.18||b.h<.35)continue;
      for(let i=1;i<=7;i++){
        const r=i*.115;
        ctx.fillStyle='#030d1b16';
        ctx.fillRect(b.x-b.w/2-r,b.z-b.d/2-r,b.w+r*2,b.d+r*2);
      }
    }
    // Desgaste descontínuo sobre detalhes pintados.
    ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#0004';
    for(let i=0;i<4200;i++)ctx.fillRect(random()*w-w/2,start+random()*d,random()*.23,random()*.27);
    const map=new THREE.CanvasTexture(ctx.canvas);map.anisotropy=4;
    const decal=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
      new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,
        polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false}));
    decal.position.set(x,y+h/2+.003,z);decal.rotation.x=-Math.PI/2;
    decal.raycast=()=>{};decal.name='ground-detail';decal.renderOrder=-1;
    group.add(decal);
    if(snow||park){
      const path=boxes.find(b=>b.w>6&&b.w<7&&b.d>200);
      if(!path)return;
      const t=canvas(128,256);
      t.fillStyle=park?'#8c97a3':'#e4e9ef';t.fillRect(0,0,128,256);
      for(const side of [-1,1]){
        const u=64+side*19;
        t.fillStyle=park?'#28344290':'#758eaa44';
        if(snow){
          t.fillRect(u-4,0,8,256);
          for(let i=0;i<256;i+=6)t.fillRect(u-4,i,8,2);
        }else{
          t.fillRect(side<0?0:124,0,4,256);
          for(let i=0;i<256;i+=32)t.fillRect(0,i,128,1);
          for(let i=32;i<128;i+=32)t.fillRect(i,0,1,256);
        }
      }
      for(let i=0;i<1800;i++){t.fillStyle=i%2?'#0002':'#fff3';t.fillRect(random()*128,random()*256,1,2)}
      const lane=new THREE.CanvasTexture(t.canvas);
      lane.wrapT=THREE.RepeatWrapping;lane.repeat.y=23;lane.anisotropy=4;
      if(!path.mesh.material.map)path.mesh.material.map=lane;
      else lane.dispose();
    }
  }

  function treeLine(group,id,random) {
    const park=id==='statue',p=[],c=[];
    const trunk=new THREE.Color(0x302f30);
    function cone(x,y,z,r,h,shade){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,b=a+Math.PI/3;
        p.push(x,y+h,z,x+Math.cos(b)*r,y,z+Math.sin(b)*r,x+Math.cos(a)*r,y,z+Math.sin(a)*r);
        for(const f of [1.16,.9,.9])c.push(shade.r*f,shade.g*f,shade.b*f);
      }
    }
    for(let i=0;i<152;i++){
      const x=(i%2?1:-1)*((park?55:50)+random()*7);
      const z=50-i*(park?1.85:1.55)+random()*3,h=4+random()*11;
      const tone=new THREE.Color(park?0x193a42:0x30565c).multiplyScalar(.6+random()*.7);
      cone(x,-3,z,.37,h*.8,trunk);
      for(let j=0;j<4;j++){
        const r=h*(.22-.035*j),y=h*(.1+j*.165);
        cone(x,y,z,r,h*.41,tone);
        if(!park)cone(x,y+h*.08,z,r*.86,h*.35,new THREE.Color(0xb5cbd6));
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    const trees=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
    trees.name='tree-line';trees.raycast=()=>{};group.add(trees);
  }

  function fixtures(group,id) {
    const ceiling={runway:4.6,facility:4.15,dam:4,bunker1:4.425,bunker2:4.51,silo:16.15}[id];
    if(!ceiling)return;
    const rows=id==='dam'?[36]:id==='runway'?[29,36,43]:
      Array.from({length:id==='silo'?15:id==='facility'?9:12},(_,i)=>(id==='bunker2'?49:35)-14*i);
    const lamps=rows.map(z=>[0,ceiling-.09,z,2.6,.065,.26]);
    const frames=rows.map(z=>[0,ceiling-.04,z,2.92,.08,.46]);
    if(id==='runway'||id==='dam'){
      const width=id==='dam'?17:14.4;
      for(const z of rows)frames.push([0,ceiling-.14,z-.68,width,.24,.23]);
    }
    for(const [items,mat] of [[frames,new THREE.MeshStandardMaterial({color:0x445264})],
      [lamps,new THREE.MeshBasicMaterial({color:id==='runway'?0xffdda0:0xd4f6ff,toneMapped:false})]]){
      const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,items.length);
      items.forEach(([x,y,z,w,h,d],i)=>mesh.setMatrixAt(i,new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
      mesh.name='light-bars';mesh.raycast=()=>{};group.add(mesh);
    }
  }

  function vehicleDetail(root) {
    const cargo=root.getObjectByName('truck-canvas');
    if(!cargo)return;
    const ctx=canvas(256,256);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
    for(let y=0;y<218;y+=36){
      ctx.fillStyle=ramp(ctx.createLinearGradient(0,y,0,y+36),[[0,'#a7b5a4'],[.34,'#ffffff'],[1,'#c2c1b0']]);
      ctx.fillRect(0,y,256,36);
    }
    ctx.fillStyle='#363e38';ctx.fillRect(0,210,256,46);
    for(const x of [14,120,226]){
      ctx.fillStyle='#565e59';ctx.fillRect(x,0,14,218);
      ctx.fillStyle='#aaa895';ctx.fillRect(x,185,14,16);
      ctx.fillStyle='#262f30';ctx.fillRect(x+3,188,8,10);
    }
    cargo.material.map=new THREE.CanvasTexture(ctx.canvas);
    const parts=[[0,1.62,-2.46,1.83,.56,.05],[0,.76,2.62,2.35,.15,.18]];
    for(const side of [-1,1])parts.push([side*1.06,1.62,-1.62,.04,.56,1.24]);
    const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshStandardMaterial({color:0x142330,metalness:.28,roughness:.3}),parts.length);
    parts.forEach(([x,y,z,w,h,d],i)=>bars.setMatrixAt(i,new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
    const lamps=new THREE.InstancedMesh(new THREE.BoxGeometry(.27,.14,.06),
      new THREE.MeshBasicMaterial({color:0xc2351f}),2);
    for(let i=0;i<2;i++)lamps.setMatrixAt(i,new THREE.Matrix4().makeTranslation(i?-.87:.87,.98,2.58));
    cargo.parent.add(bars,lamps);
  }

  function install(world,id,boxes,group) {
    vehicleDetail(world.levelGroup);
    const random=randomSequence(407+id.charCodeAt(0));
    lighting(world,id,boxes);
    if(skies[id])backdrop(group,id,random);
    if(id.startsWith('surface')||id==='statue')treeLine(group,id,random);
    ground(group,id,boxes,random);
    fixtures(group,id);
    group.traverse(o=>{if(o.isMesh)o.raycast=()=>{}});
    const snow=id.startsWith('surface')?world.surface1?.snow:world.statueState?.dust;
    if(snow){
      const ctx=canvas(32,32);
      ctx.fillStyle=ramp(ctx.createRadialGradient(16,16,1,16,16,16),[[0,'#fff'],[.46,'#ffffffba'],[1,'#ffffff00']]);
      ctx.fillRect(0,0,32,32);
      snow.material.map=new THREE.CanvasTexture(ctx.canvas);
      snow.material.size=id==='statue'?.14:.18;
    }
    const saved=batchStructure(world,boxes);
    world.sceneryReport.batched=saved;
    world.sceneryReport.horizon=!!skies[id];
  }
  return {install};
})();
