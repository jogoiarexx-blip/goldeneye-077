'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../vendor/three.min.js');
const ctx=vm.createContext({THREE,console,window:{addEventListener(){}},GoldenEyeDamGame:class Game{}});
for(const mod of ['guards','mission-enhancements','tactics-v1-3','combat-animations-v2-6','squad-ai-v2-7']){
  vm.runInContext(fs.readFileSync(require.resolve('../src/'+mod+'.js'),'utf8'),ctx);
}
const Guard=vm.runInContext('GuardAgent',ctx);
const v=(x,z,y=0)=>new THREE.Vector3(x,y,z);
const make=()=>new Guard(new THREE.Scene(),{pos:v(0,0),patrol:[v(0,0),v(0,3)]},
  {guardHp:100,guardDamage:5,guardReaction:1},{playShot(){}});
const tick=(g,p,blocks=[],dt=.05)=>g.update(dt,p,blocks,()=>{});
const wall={minX:-10,maxX:10,minZ:3,maxZ:4,maxY:3};
const front=v(0,9,1.65);
const checks=[];
function test(name,fn){try{fn();console.log('OK',name)}catch(e){checks.push(name);console.log('FALHOU',name,e.message)}}
test('Vislumbre não gera alerta permanente',()=>{
 const g=make();
 for(let i=0;i<6;i++)tick(g,front);
 assert.ok(g.suspicion>0&&g.suspicion<1);
 for(let i=0;i<35;i++)tick(g,front,[wall]);
 assert.equal(g.suspicion,0);
});
test('Patrulha observa o setor e volta a andar',()=>{
 const g=make();g.pos.set(0,0,3);
 const far=v(0,80);
 tick(g,far);
 const start=g.pos.clone();
 for(let i=0;i<6;i++)tick(g,far);
 assert.ok(g.pos.distanceTo(start)<.01);
 assert.ok(Math.abs(g.yaw)>.05);
 for(let i=0;i<25;i++)tick(g,far);
 assert.ok(g.pos.z<2.6);
});
test('Cobertura respeita dt mínimo e zero',()=>{
 for(const dt of [0,.0001,.02]){
  const g=make();g.setAlerted();g.tacticalCoverTarget=v(4,0);
  g.tacticalCoverTimer=3;g.coverArrivalTimer=0;
  tick(g,front,[],dt);
  assert.ok(g.pos.length()<=2.15*dt+1e-7,'passo '+g.pos.length()+' para dt '+dt);
 }
});
test('Posição escondida não muda a escolha do abrigo',()=>{
 const route=x=>{
  const g=make();g.takeDamage(5,front);
  tick(g,v(x,17,1.65),[{...wall,minZ:10,maxZ:11}]);
  assert.equal(g.canSeePlayer,false);
  return g.tacticalCoverTarget?.toArray();
 };
 assert.deepEqual(route(-5),route(5));
});
test('Barulho distante não desloca o setor investigado',()=>{
 const g=make();g.squadIndex=2;
 g.hearNoise(v(0,4),10);
 const target=g.lastKnownPlayerPos.clone();
 g.hearNoise(v(80,0),3);
 assert.equal(g.lastKnownPlayerPos.distanceTo(target),0);
});
test('Impacto interrompe disparo, recarga abre janela e mira respeita a parede',()=>{
 const g=make();let fired=0;g.audio.playShot=()=>fired++;
 g.takeDamage(5,front);
 tick(g,front);assert.equal(fired,0);assert.equal(g.guardMuzzle.visible,false);
 for(let i=0;i<100&&fired<4;i++)tick(g,front);
 assert.equal(fired,4);assert.ok(g.reloadRemaining>1);
 for(let i=0;i<18;i++)tick(g,front);
 assert.equal(fired,4);assert.equal(g.guardMuzzle.visible,false);
 for(let i=0;i<25;i++)tick(g,front,[wall]);
 assert.equal(fired,4);
 for(let i=0;i<25;i++)tick(g,front);
 assert.ok(fired>4);
});
test('Guarda se reposiciona sem atravessar o alvo memorizado',()=>{
 const g=make();g.setAlerted();g.lastKnownPlayerPos=v(0,.04);
 tick(g,front,[wall]);assert.ok(g.pos.z<=.04001);
});
assert.deepEqual(checks,[]);
