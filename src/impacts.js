// Um lote de marcas fixas, outro de partículas. Ambos liberados na troca de mapa.
class ImpactSystem {
  constructor(game){
    this.game=game;
    this.group=game.levelBuilder.levelGroup;
    this.limit=game.lightBudgetMobile?32:80;
    this.maxBursts=game.lightBudgetMobile?3:7;
    this.bursts=[];
    this.hits=0;
    this.box=new THREE.Box3();
    this.point=new THREE.Vector3();
    this.normal=new THREE.Vector3();
  }
  newMarks(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d');
    const g=ctx.createRadialGradient(31,32,2,32,32,31);
    for(const [t,color] of [[0,'#020306'],[.29,'#05080d'],[.35,'#677280'],[.47,'#262c35'],[1,'#17202b00']])
      g.addColorStop(t,color);
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    ctx.strokeStyle='#0c111bc9';
    for(let i=0;i<9;i++){
      ctx.beginPath();ctx.moveTo(32,32);ctx.lineTo(32+Math.sin(i*2.5)*25,32+Math.cos(i*2.5)*22);ctx.stroke();
    }
    this.marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.195,.195),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),this.limit);
    this.marks.name='wall-impacts';this.marks.count=0;
    this.marks.raycast=()=>{};this.group.add(this.marks);
  }
  wall(ray){
    const level=this.game.levelBuilder;
    let nearest=65,found=null;
    const hit=new THREE.Vector3();
    for(const b of level.colliders){
      if(b.minX>=b.maxX||b.minZ>=b.maxZ||!(b.minY<b.maxY))continue;
      this.box.min.set(b.minX,b.minY,b.minZ);
      this.box.max.set(b.maxX,b.maxY,b.maxZ);
      if(!ray.intersectBox(this.box,hit))continue;
      const dist=ray.origin.distanceTo(hit);
      if(dist>=nearest||dist<.06)continue;
      found=b;nearest=dist;this.point.copy(hit);
    }
    if(!found)return;
    const metal=level.gates.some(g=>g.collider===found)||found===level.annex?.block;
    const p=this.point,n=this.normal;
    this.game.audio.playImpact?.(metal,p);
    const sides=[p.x-found.minX,found.maxX-p.x,p.y-found.minY,found.maxY-p.y,p.z-found.minZ,found.maxZ-p.z];
    const face=sides.indexOf(Math.min(...sides));
    n.set(0,0,0).setComponent(face>>1,face%2?1:-1);
    this.game.spawnSpark(p.clone().addScaledVector(n,.035),metal?0xffbb58:0xc6cbd3);
    // Somente paredes estáticas recebem marcas. Nada fica suspenso quando um portão abre.
    if(metal||!found.staticSurface||n.dot(ray.direction)>-.07)return;
    if(!this.marks)this.newMarks();
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),n);
    this.marks.setMatrixAt(this.hits++%this.limit,new THREE.Matrix4().makeRotationFromQuaternion(q)
      .setPosition(p.clone().addScaledVector(n,.011)));
    this.marks.count=Math.min(this.limit,this.hits);
    this.marks.instanceMatrix.needsUpdate=true;
  }
  particles(){
    const geo=new THREE.BufferGeometry(),capacity=this.maxBursts*34;
    for(const [name,size] of [['position',3],['shade',4],['radius',1]])
      geo.setAttribute(name,new THREE.BufferAttribute(new Float32Array(capacity*size),size).setUsage(THREE.DynamicDrawUsage));
    const mat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{scale:{value:1}},
      vertexShader:`attribute vec4 shade;attribute float radius;uniform float scale;varying vec4 tint;
        void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
        tint=shade;gl_PointSize=clamp(radius*scale/max(0.15,-v.z),1.,360.);}`,
      fragmentShader:`varying vec4 tint;
        void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.;
          if(r>1.)discard;
          gl_FragColor=vec4(tint.rgb*(1.-.45*r),tint.a*(1.-smoothstep(.15,1.,r)));}`
    });
    const cloud=this.cloud=new THREE.Points(geo,mat);
    cloud.name='blast-cloud';cloud.frustumCulled=false;cloud.raycast=()=>{};
    cloud.renderOrder=4;this.group.add(cloud);
  }
  burst(pos,scale=1){
    if(!this.cloud)this.particles();
    if(this.bursts.length===this.maxBursts)this.bursts.shift();
    this.bursts.push({pos:pos.clone(),scale,t:0});
    this.game.audio.playBlast?.(pos);
    this.step(0);
  }
  step(dt){
    if(!this.cloud||!this.bursts.length)return;
    const geo=this.cloud.geometry,a=geo.attributes;
    this.cloud.material.uniforms.scale.value=this.game.canvas.height*.5*this.game.camera.projectionMatrix.elements[5];
    let n=0;
    for(let i=this.bursts.length-1;i>=0;i--){
      const b=this.bursts[i],t=b.t+=dt,s=b.scale,p=b.pos;
      if(t>=1.6){this.bursts.splice(i,1);continue}
      const emit=(x,y,z,r,red,green,blue,alpha)=>{
        a.position.setXYZ(n,p.x+x*s,p.y+y*s,p.z+z*s);
        a.shade.setXYZW(n,red,green,blue,alpha);
        a.radius.setX(n++,r*s);
      };
      for(let j=0;j<8;j++){
        const angle=j*2.4,spread=.28+t*.54;
        emit(Math.cos(angle)*spread,.28+t*(1.6+j*.14),Math.sin(angle)*spread,1.2+t*1.8,
          .22,.235,.26,Math.min(1,t*4)*.54*(1-t/1.6));
      }
      if(t<.56)for(let j=0;j<10;j++){
        const angle=j*2.4,spread=.14+(1-Math.exp(-6*t))*.94;
        emit(Math.cos(angle)*spread,t*(1+j*.32),Math.sin(angle)*spread,1.55+Math.sin(t*6)*1.3,
          1,.82-t*1.18,.35*(1-t/.56),1-t/.56);
      }
      if(t<.78)for(let j=0;j<16;j++){
        const k=j*2.4,r=t*(2.1+j%6);
        emit(Math.cos(k)*r,t*(2+j%8)-7*t*t,Math.sin(k)*r,.12,1,.68,.14,1-t/.78);
      }
    }
    geo.setDrawRange(0,n);this.cloud.visible=n>0;
    for(const attr of Object.values(a))attr.needsUpdate=true;
  }
}
