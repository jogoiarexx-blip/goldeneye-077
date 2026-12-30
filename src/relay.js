// A rede de retransmissores é opcional e não altera as diretivas principais.
const Relay = (() => {
  'use strict';
  // Missão, nome, parede de acesso, meia largura, profundidade, cor, código e interceptação.
  const sites = {
    dam:      ['Casa de bombas',44.5,7,22,0x52dfec,'AB','Uma bomba desligada continua enviando sinais pelo cabo de manutenção.'],
    facility: ['Arquivo criogênico',40,8,26,0x4ae4b2,'BA','As amostras desapareceram. O registro de saída ainda está na câmara fria.'],
    runway:   ['Hangar de balizas',46,9,28,0xffb54c,'ABA','Uma baliza transmite coordenadas de uma pista que não existe.'],
    surface1: ['Abrigo polar',57,8,25,0x8fe3fc,'BAB','O abrigo está vazio, mas alguém responde ao sinal de socorro.'],
    bunker1:  ['Central de escuta',39,9,27,0x8eaaff,'BAA','A central gravou uma segunda voz na linha de emergência.'],
    silo:     ['Oficina de válvulas',45,7,24,0xff9262,'ABB','Uma válvula reserva oculta o registro dos últimos abastecimentos.'],
    frigate:  ['Oficina de popa',54,8,23,0x4de3cb,'AAB','O último chamado de rádio partiu de um compartimento de carga.'],
    surface2: ['Estação de degelo',57,9,30,0xc8aaff,'BABA','A estação voltou a transmitir. O sinal vem de baixo do gelo.'],
    bunker2:  ['Arquivo de custódia',54,8,28,0xf2be6b,'ABBA','O livro de custódia tem uma página duplicada com nomes diferentes.'],
    statue:   ['Galeria subterrânea',60,9,32,0x71c1ff,'BAAB','A última transmissão termina aqui. Recupere o arquivo antes que a rede se apague.']
  };
  const ids=Object.keys(sites);
  const key=id=>'ge077_relay_'+id;
  const collected=new Set();
  try { for(const id of ids) if(localStorage.getItem(key(id))==='1')collected.add(id); } catch {}
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const el=id=>document.getElementById(id);
  const label=id=>String(ids.indexOf(id)+1).padStart(2,'0');
  const sequence=s=>s.split('').join(' › ');
  const leadTime=3.65;
  function describe(id) {
    const [name,,,,,code]=sites[id];
    return 'ARQUIVO '+label(id)+'  /  '+name.toUpperCase()+'   ·   '+collected.size+'/10'+
      (collected.has(id)?'   ✓ RECUPERADO':'')+'\nOpcional · Atrás do ponto inicial. Painéis '+sequence(code)+' e depois o núcleo.';
  }

  // Abrir um vão real antes de agrupar os elementos estáticos. Não tocar nos portões.
  function open(world,id,boxes){
    const z=sites[id][1];
    if(id.startsWith('surface')||id==='statue')return;
    const b=boxes.find(o=>o.solid&&o.z===z&&o.x===0&&o.w>=20&&o.d<2);
    if(!b)throw Error('Parede de acesso ausente em '+id);
    const width=(b.w-4.4)/2;
    world.levelGroup.remove(b.mesh);
    const index=world.colliders.indexOf(b.collider);
    if(index<0)throw Error('Colisor da entrada ausente em '+id);
    world.colliders.splice(index,1);
    boxes.splice(boxes.indexOf(b),1);
    b.mesh.geometry.dispose();
    for(const sign of [-1,1])world.addBox(sign*(2.2+width/2),b.y,z,width,b.h,b.d,b.mesh.material,true,b.mesh.castShadow);
    const top=b.y+b.h/2;
    if(top>3.6)world.addBox(0,(top+3.45)/2,z,4.4,top-3.45,b.d,b.mesh.material,true,b.mesh.castShadow);
  }

  function build(world,id){
    const [name,z,w,d,accent,code,line]=sites[id],idx=ids.indexOf(id);
    const root=new THREE.Group();root.name='relay-'+id;world.levelGroup.add(root);
    const batches=[[],[]],steel=0x445367,slate=0x1e2c40,black=0x101928;
    const solid=(x,y,t,width,height,depth)=>{
      const b={staticSurface:true,minX:x-width/2,maxX:x+width/2,minY:y-height/2,maxY:y+height/2,minZ:z+t-depth/2,maxZ:z+t+depth/2};
      world.colliders.push(b);return b;
    };
    const box=(x,y,t,width,height,depth,color,physical=false,lit=false)=>{
      batches[+lit].push([x,y,z+t,width,height,depth,color]);
      if(physical)solid(x,y,t,width,height,depth);
    };
    const strip=(x,y,t,a,b,c,color=accent)=>box(x,y,t,a,b,c,color,false,true);
    const mesh=(geo,mat,x,y,t)=>{
      const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z+t);root.add(o);return o;
    };
    const basic=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
    function sign(text,x,y,t,width,height){
      const c=document.createElement('canvas');c.width=512;c.height=128;
      const ctx=c.getContext('2d');ctx.fillStyle='#0b1b29';ctx.fillRect(0,0,512,128);
      ctx.fillStyle='#'+accent.toString(16).padStart(6,'0');ctx.fillRect(0,0,9,128);
      ctx.font='bold 64px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(text,256,67,460);
      const p=mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({
        map:new THREE.CanvasTexture(c),toneMapped:false}),x,y,t);
      p.rotation.y=Math.PI;return p;
    }
    const end=d-7;
    box(0,-.16,d/2,w*2,.32,d,steel);
    box(0,4.8,d/2,w*2,.32,d,slate);
    box(0,2.4,d,w*2,4.8,.38,steel,true);
    for(const side of [-1,1]){
      box(side*w,2.4,d/2,.4,4.8,d,steel,true);
      box(side*(w+2.2)/2,2.3,.52,w-2.2,4.6,.28,slate,true);
      box(side*(w+1.8)/2,2,end,w-1.8,4,.42,slate,true);
      for(const t of [.35,end-.32]){
        box(side*2.02,1.73,t,.34,3.46,.7,black,true);
        strip(side*1.86,1.73,t-.37,.075,3.35,.07);
      }
      for(let i=2;i<d;i+=3.4){
        box(side*(w-.26),2.3,i,.28,4.6,.22,slate);
        strip(side*(w-.42),2.8,i,.08,2,.12);
      }
      for(let i=1;i<d-2;i+=1.25)strip(side*1.36,.025,i,.06,.025,.9);
      for(let i=1;i<d;i+=4){
        box(side*2.9,4.47,i,3.7,.22,.5,black);
        strip(side*2.9,4.32,i,3.35,.06,.27,0xcceeff);
      }
      box(side*.95,4.42,d/2,.15,.17,d,black);
      strip(side*.95,4.32,d/2,.045,.035,d);
    }
    box(0,3.99,.35,4.4,1.05,.72,slate);
    sign('REDE  /  '+label(id),0,3.85,-.59,3.44,.79);
    sign('NÚCLEO',0,3.53,end-.24,3.2,.66);
    sign(name.toUpperCase(),0,3.6,d-.22,6.2,1.08);
    // Caminhos laterais alternados. Os dois consoles têm acesso livre pelo corredor central.
    const panels=[];
    for(const [n,side] of [-1,1].entries()){
      const t=5+((n+idx)%2)*(end-9),px=side*(w-1.25);
      box(px,1,t,1.62,2,1.18,slate,true);
      box(px,1.44,t-.62,1.48,.96,.12,black);
      const lamp=mesh(new THREE.BoxGeometry(1.22,.6,.09),basic(accent),px,1.47,t-.73);
      sign(n?'B':'A',px,2.42,t-.67,1.55,.85);
      for(let k=0;k<3;k++)strip(px-.37+.37*k,.8,t-.608,.2,.055,.035);
      panels.push({letter:n?'B':'A',point:v(px,1.4,z+t-1.55),lamp});
      for(let a=1;a<end-2;a+=3){
        if(Math.abs(t-a)<3.5)continue;
        const height=1+((idx+n+Math.floor(a))%4)*.56;
        const cx=side*(w-1.3);
        box(cx,height/2,a,2.12,height,1.7,black,true);
        for(let r=.22;r<height;r+=.31)strip(cx-side*1.07,r,a,.05,.04,1.32,r>.5?0x697b91:accent);
      }
      let offset=idx%3===0?end*.49:idx%3===1?end*.55+side:4+((n+idx)%2)*(end-9);
      if(Math.abs(offset-(t-2.2))<2)offset=t+.4;
      const height=idx%2?1.35:2.34;
      box(side*2.85,height/2,offset,1.45,height,2.25,slate,true);
      strip(side*2.85,height+.018,offset,1.46,.032,2.28);
    }
    // Antepara e cofre. O colisor sobe com a própria folha.
    const gate=mesh(new THREE.BoxGeometry(3.68,3.22,.26),new THREE.MeshStandardMaterial({color:0x41556b,roughness:.62}),0,1.61,end);
    const block=solid(0,1.61,end,3.68,3.22,.26);
    const display=sign(sequence(code),0,1.75,end-.15,2.96,.65);
    const coreZ=d-2.7;
    box(0,.43,coreZ,2,.86,2,black,true);
    strip(0,.87,coreZ,2.04,.05,2.04);
    // Assinatura visual e maquinário diferentes em cada posto.
    const shapes=[
      ()=>new THREE.TorusKnotGeometry(.37,.105,56,5,2,3),
      ()=>new THREE.OctahedronGeometry(.61,1),
      ()=>new THREE.ConeGeometry(.51,1.03,5,3),
      ()=>new THREE.SphereGeometry(.52,9,7),
      ()=>new THREE.BoxGeometry(.81,.81,.81,2,2,2),
      ()=>new THREE.CylinderGeometry(.24,.45,1,8,3),
      ()=>new THREE.TorusKnotGeometry(.34,.085,60,5,3,4),
      ()=>new THREE.IcosahedronGeometry(.58,1),
      ()=>new THREE.DodecahedronGeometry(.56,0),
      ()=>new THREE.TorusKnotGeometry(.36,.09,72,5,3,5)
    ];
    const core=mesh(shapes[idx](),new THREE.MeshBasicMaterial({color:accent,wireframe:true}),0,1.86,coreZ);
    const beacon=mesh(new THREE.OctahedronGeometry(.18),basic(0xe8ffff),0,1.86,coreZ);
    for(const side of [-1,1]){
      const px=side*(w-1.1);
      if(id==='dam'||id==='silo'||id==='surface2'){
        // Tubulações com anéis de pressão.
        for(let j=0;j<3;j++){
          const x=px-side*j*.76;
          mesh(new THREE.CylinderGeometry(.29,.29,4.55,12),new THREE.MeshStandardMaterial({color:steel,metalness:.25}),x,2.3,d-.72);
          for(let r=0;r<4;r++)strip(x,.76+r*.97,d-1.04,.59,.09,.08);
        }
      }else if(id==='facility'||id==='bunker1'||id==='bunker2'){
        // Estantes de amostras e racks de dados.
        for(let j=0;j<3;j++){
          const x=px-side*j*1.16;
          box(x,1.94,d-.67,1.08,3.8,.8,black);
          for(let r=0;r<9;r++){
            box(x,.32+r*.39,d-1.1,.97,.3,.12,steel);
            strip(x-.29,.34+r*.39,d-1.17,.18+((j+r)%3)*.19,.047,.05,(j+r)%4===1?0xffb259:accent);
          }
        }
      }else{
        // Pórticos luminosos no cais, galeria, hangar e abrigo.
        for(let j=0;j<5;j++){
          const h=.85+Math.abs(Math.cos((idx+j)*.73))*2.9;
          box(px-side*j*.6,h/2,d-.74,.48,h,.72,black);
          strip(px-side*j*.6,h/2,d-1.12,.13,h-.35,.044);
        }
      }
      solid(side*(w-2),2,d-.7,3.8,4,1.04);
    }
    for(let t=.8;t<d;t+=2.4)box(0,.012,t,2.45,.024,.034,slate);
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        const x=side*(1.65+j*.26);
        strip(x,1.1+Math.sin(idx+j)*.25,d-.24,.105,.75+.2*j,.04);
      }
    }
    const ring=mesh(new THREE.TorusGeometry(.88,.017,6,40),basic(accent),0,1.86,coreZ);
    for(let i=0;i<24;i++){
      const a=Math.PI*2*i/24;
      strip(Math.sin(a)*1.35,1.9+Math.cos(a)*1.35,d-.23,.13,.12,.05);
    }
    for(const [i,list] of batches.entries()){
      const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),i?basic(0xffffff):
        new THREE.MeshLambertMaterial({emissive:0x0a1119}),list.length);
      list.forEach(([x,y,t,a,b,c,col],j)=>{
        batch.setMatrixAt(j,new THREE.Matrix4().makeScale(a,b,c).setPosition(x,y,t));
        batch.setColorAt(j,new THREE.Color(col));
      });
      batch.raycast=()=>{};root.add(batch);
    }
    world.annex={root,id,idx,name,z,w,d,end,code,line,panels,gate,block,display,core,ring,beacon,
      terminal:v(0,1.5,z+coreZ-1.6),count:0,progress:0,completed:false,time:0};
  }

  function pose(a,dt) {
    a.time+=dt;
    a.beacon.rotation.y=-a.time*2;
    a.beacon.scale.setScalar(.85+.28*Math.sin(a.time*4));
    a.core.rotation.y=a.time*1.4;a.core.rotation.x=a.time*.67;
    a.ring.rotation.y=Math.sin(a.time)*.76;
    a.ring.rotation.x=.4*Math.cos(a.time*1.7);
    a.core.position.y=1.86+Math.sin(a.time*2)*.08;
    if(a.count===a.code.length&&a.progress<1){
      a.progress=Math.min(1,a.progress+dt*1.3);
      const y=3.32*a.progress;
      a.gate.position.y=1.61+y;a.display.position.y=1.75+y;
      a.block.minY=y;a.block.maxY=3.22+y;
    }
  }
  function movie(g,a,dt) {
    g.cutsceneTimer+=dt;pose(a,dt);
    if(g.updateSceneProgress(leadTime+4.2,dt)){g.finishIntroCutscene();return}
    const p=Math.min(1,g.cutsceneTimer/leadTime),side=a.idx%2?1:-1;
    if(p<.51){
      const k=p/.51,angle=side*(.85-1.25*k),r=1.74+k*1.3;
      const y=a.idx%3===1?3.4-1.7*k:a.idx%3===2?1.1+1.62*k:1.62+k*.76;
      g.camera.position.set(Math.sin(angle)*r,y,a.z+a.d-2.7-Math.cos(angle)*r);
      g.camera.lookAt(0,1.85,a.z+a.d-2.7);
    }else{
      const k=(p-.51)/.49;
      if(a.idx%3===1){
        const panel=a.panels.find(o=>o.letter===a.code[0]);
        g.camera.position.set(panel.point.x*.63,2.2-k*.68,panel.point.z-2.3+k*1.8);
        g.camera.lookAt(panel.point.x,1.88,panel.point.z+.85);
      }else{
        const move=a.idx%3===2?1-k:k;
        g.camera.position.set(side*(.8-k*1.6),3.6-k*1.72,a.z+1.7+move*(a.end-5));
        g.camera.lookAt(0,1.48,a.z+a.end);
      }
    }
    if(p>=1){
      g.relayIntro=false;g.cutsceneTimer=0;
      const m=MISSIONS_DATA[a.id];
      el('cutscene-tag').textContent=m.introTag;
      el('cutscene-subtitle').textContent=m.introSub;
    }
  }
  function near(g,a){
    if(g.player.inTank)return;
    const p=g.player.pos;
    if(a.completed)return;
    if(a.count<a.code.length)
      return a.panels.find(panel=>p.distanceTo(panel.point)<1.9);
    if(a.progress===1&&p.distanceTo(a.terminal)<2)return {letter:'núcleo'};
  }
  function use(g,a){
    const target=near(g,a);
    if(!target)return false;
    if(target.letter==='núcleo'){
      a.completed=true;a.beacon.visible=a.core.visible=a.ring.visible=false;
      collected.add(a.id);
      let saved=true;
      try {localStorage.setItem(key(a.id),'1')} catch {saved=false}
      g.player.armor=Math.min(100,g.player.armor+25);
      g.player.weapons[0].reserve+=14;
      g.audio.playGadgetBeep(true);g.updateHUD();
      g.notifyHUD((saved?'ARQUIVO ':'SÓ NESTA SESSÃO · ')+collected.size+'/10 · +25 COLETE · +14 MUNIÇÕES');
      el('relay-card').textContent=describe(a.id);
    }else{
      const correct=a.code[a.count]===target.letter;
      a.count=correct?a.count+1:0;
      for(const panel of a.panels)panel.lamp.material.color.setHex(a.count===a.code.length?0x35efab:
        a.code[a.count]===panel.letter?0xffd07a:0x5887a5);
      g.audio.playGadgetBeep(correct);
      g.notifyHUD(!correct?'ORDEM INCORRETA · SEQUÊNCIA REINICIADA':
        a.count===a.code.length?'COFRE LIBERADO':'SINAL '+a.count+'/'+a.code.length);
    }
    return true;
  }
  function tick(g,a,dt){
    const p=g.player.pos,hud=el('relay-hud'),delta=p.z-a.z;
    // A sala fica atrás do jogador ao iniciar. O teste usa o semiespaço
    // da câmera inteira, sem apagar uma lateral visível em telas largas.
    const yaw=g.player.yaw,cos=Math.cos(yaw),sin=Math.sin(yaw);
    const facing=(p.x*sin+delta*cos)+a.w*Math.abs(sin)+Math.max(0,-a.d*cos);
    a.root.visible=delta>-42&&(delta>-1||facing>-6||Math.abs(g.player.pitch)>.72);
    if(a.root.visible||a.count===a.code.length&&a.progress<1)pose(a,dt);
    const inside=delta>0;
    hud.hidden=g.guideEnabled===false||delta<-15||g.player.inTank;
    if(hud.hidden)return;
    const next=a.code[a.count],panel=a.panels.find(o=>o.letter===next);
    const goal=a.completed?v(0,1.5,a.z-2):inside?(panel?.point||a.terminal):v(0,1.5,a.z);
    const dx=goal.x-p.x,dz=goal.z-p.z;
    const theta=Math.atan2(dx,dz)-g.player.yaw;
    const arrow=['↓','↘','→','↗','↑','↖','←','↙'][((Math.round(theta*4/Math.PI)%8)+8)%8];
    const target=near(g,a);
    const text=(target?'[E] USAR '+target.letter.toUpperCase():a.completed?'ARQUIVO OBTIDO · SAÍDA':
      !inside?'OPCIONAL · '+a.name.toUpperCase():next?'PAINEL '+next+' · '+a.count+'/'+a.code.length:'RECOLHER NÚCLEO')+
      '  '+arrow+' '+Math.round(Math.hypot(dx,dz))+' m';
    if(hud.textContent!==text)hud.textContent=text;
  }
  return {open,build,describe,leadTime,tick,movie,use};
})();
