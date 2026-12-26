/**
 * GoldenEye 077 v3.2 — marcha leve para o soldado Meshy já corrigido.
 * O arquivo Meshy reconstruído não tem bones: deformações suaves das pernas
 * e mangas em buffers independentes (sem rig automático, sem skinning danificado).
 * Conserva UV, material, colisão dos tiros e 5s de desaparecimento dos corpos.
 */
(() => {
  'use strict';
  if (typeof GuardAgent === 'undefined') return;
  const GUARD=GuardAgent.prototype;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const smooth=(a,b,v)=>{
    const t=clamp((v-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  function createMotion(model) {
    const parts=[];
    model.traverse(node=>{
      if(!node.isMesh || !node.geometry?.getAttribute)return;
      const geometry=node.geometry,attribute=geometry.getAttribute('position');
      if(!attribute||attribute.itemSize!==3||!attribute.array||
         !attribute.array.BYTES_PER_ELEMENT || attribute.count<50)return;
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      const bb=geometry.boundingBox;
      const height=bb.max.y-bb.min.y,halfWidth=(bb.max.x-bb.min.x)*.5;
      if(height<.1||halfWidth<.05)return;
      const base=new Float32Array(attribute.array);
      // The geometry is cloned per Meshy guard. Expand raycast bounds once,
      // because feet/sleeves can extend roughly 0.15 units during a step.
      if(!geometry.boundingSphere)geometry.computeBoundingSphere();
      if(geometry.boundingSphere)geometry.boundingSphere.radius+=.24;
      bb.expandByScalar(.24);
      // Pré-calcular os pesos uma vez. Os vértices do tronco não mudam.
      const minY=bb.min.y+.24,centerX=(bb.min.x+bb.max.x)*.5;
      const offsets=[],weights=[];
      for(let k=0;k<base.length;k+=3){
        const yn=clamp((base[k+1]-minY)/height,0,1);
        const sideX=(base[k]-centerX)/halfWidth,lateral=Math.abs(sideX);
        const leg=(1-smooth(.38,.53,yn))*smooth(.10,.36,lateral)*clamp((.50-yn)/.50,0,1);
        const sleeve=smooth(.49,.83,lateral)*smooth(.47,.59,yn)*(1-smooth(.77,.88,yn));
        if(!leg&&!sleeve)continue;
        const sign=sideX<0?1:-1;
        offsets.push(k);
        weights.push(sign*leg*.065,sign*sleeve*.014,sign*(leg*.18-sleeve*.09));
      }
      parts.push({attribute,base,offsets:new Uint32Array(offsets),weights:new Float32Array(weights)});
    });
    return {phase:0,blend:0,age:0,parts,frames:0};
  }
  function deform(motion) {
    const sin=Math.sin(motion.phase)*motion.blend,cos=Math.cos(motion.phase)*motion.blend;
    for(const {attribute,base,offsets,weights} of motion.parts){
      const current=attribute.array;
      for(let i=0,w=0;i<offsets.length;i++,w+=3){
        const k=offsets[i];
        current[k+1]=base[k+1]+Math.max(0,weights[w]*sin)+weights[w+1]*cos;
        current[k+2]=base[k+2]+weights[w+2]*sin;
      }
      attribute.needsUpdate=true;
    }
    motion.frames++;
  }
  const oldUpdate=GUARD.update;
  GUARD.update=function(dt,...args){
    const x=this.pos?.x,z=this.pos?.z;
    const result=oldUpdate.call(this,dt,...args);
    if(!this.meshySpecialModel||this.corpseRemoved)return result;
    if(!this.meshyMotion)this.meshyMotion=createMotion(this.meshySpecialModel);
    const motion=this.meshyMotion;
    // Leave the last pose for the existing animated fall and 5-second cleanup.
    if(this.state==='DEAD')return result;
    const step=clamp(Number.isFinite(dt)?dt:0,0,.05);
    if(!step)return result;
    const speed=Number.isFinite(x)&&Number.isFinite(z)
      ?Math.hypot(this.pos.x-x,this.pos.z-z)/step:0;
    const target=clamp(speed/1.6,0,1);
    motion.blend+=(target-motion.blend)*Math.min(1,step*9);
    // Uma passada a cada 1,65 m. A fase depende da distância percorrida.
    motion.phase+=step*Math.min(3.3,speed)*Math.PI*2/1.65;
    if(this.meshySpecialVisual){
      const rig=this.meshySpecialVisual;
      const loading=Math.sin(Math.PI*(this.reloadRemaining||0)/1.45);
      rig.position.y=.019*Math.abs(Math.sin(motion.phase))*motion.blend;
      rig.rotation.y=.045*Math.sin(motion.phase)*motion.blend;
      const kick=Math.min(1,Math.max(0,this.guardShotKick||0));
      rig.rotation.x=(this.state==='ALERTED'?-.018:0)-kick*.024+.046*loading+.012*motion.blend;
    }
    motion.age+=step;
    const player=args[0],far=player&&this.pos?.distanceToSquared
      ?this.pos.distanceToSquared(player)>30*30:false;
    const interval=far?.15:.04;
    if(!target && motion.blend<.002){
      if(!motion.resting){motion.blend=0;deform(motion);motion.resting=true}
      motion.age=0;
      return result;
    }
    motion.resting=false;
    if(motion.age>=interval){
      motion.age=0;
      deform(motion);
    }
    return result;
  };
  if(typeof window!=='undefined')window.GoldenEyeGuardMotion={
    version:'3.2',createMotion,deform
  };
})();
