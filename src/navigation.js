// Rotas a pé. As células representam o centro do jogador, não o espaço vazio.
(() => {
  'use strict';
  const step = .5, clearance = .56;
  const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  function build(level) {
    const b = level.bounds;
    const left = b.isDam ? -17.6 : b.minX;
    const width = 1+Math.floor((b.maxX-left)/step);
    const rows = 1+Math.floor((b.maxZ-b.minZ)/step);
    const size = width*rows;
    const solid = new Uint8Array(size);
    const walls = [];
    function block(x0,x1,z0,z1) {
      const start = Math.max(0,Math.ceil((x0-left)/step));
      const end = Math.min(width-1,Math.floor((x1-left)/step));
      if (start>end) return;
      const top = Math.max(0,Math.ceil((z0-b.minZ)/step));
      const bottom = Math.min(rows-1,Math.floor((z1-b.minZ)/step));
      for(let row=top;row<=bottom;row++) solid.fill(1,row*width+start,row*width+end+1);
      walls.push({minX:x0,maxX:x1,minZ:z0,maxZ:z1});
    }
    if (b.isDam) {
      // Extensões locais do limite oeste para o píer e a plataforma de salto.
      block(left,b.minX,b.minZ,-121.6);
      block(left,-15.95,-121.6,-114.5);
      block(left,b.minX,-114.5,-47.8);
      block(left,b.minX,-40.2,b.maxZ);
    }
    for(const c of level.colliders) {
      if ((c.minY??0)>1.73 || (c.maxY??5)<.03 || c.minX>c.maxX || c.minZ>c.maxZ) continue;
      block(c.minX-clearance,c.maxX+clearance,c.minZ-clearance,c.maxZ+clearance);
    }
    const queue = new Int32Array(size), previous = new Int32Array(size);
    const point = i => ({x:left+i%width*step,z:b.minZ+Math.floor(i/width)*step,y:1.65});
    // A origem pode estar encostada numa parede, entre duas células.
    function startCell(pos) {
      const x = Math.round((pos.x-left)/step), z = Math.round((pos.z-b.minZ)/step);
      let start=-1, best=1.3;
      for(let r=z-2;r<=z+2;r++) for(let c=x-2;c<=x+2;c++) {
        if(r<0||c<0||r>=rows||c>=width) continue;
        const i = r*width+c;
        if(solid[i]) continue;
        const d = distance(pos,point(i));
        if(d<best) {start=i;best=d;}
      }
      return start;
    }
    function search(pos,task) {
      const start=startCell(pos);
      if(start<0) return [];
      let head=0,tail=0;
      previous.fill(-1);
      previous[start]=start;
      queue[tail++]=start;
      function visit(i,from) {
        if(!solid[i] && previous[i]===-1) {
          previous[i]=from;
          queue[tail++]=i;
        }
      }
      const target=task.item.position, reach=task.radius-.25;
      while(head<tail) {
        const i=queue[head++], col=i%width, row=Math.floor(i/width);
        const dx=left+col*step-target.x, dz=b.minZ+row*step-target.z;
        if(dx*dx+dz*dz+(1.65-target.y)**2<=reach*reach &&
           (!task.aim || hasLineOfSight(point(i),target,level.colliders))) {
          const path=[];
          for(let k=i;k!==start;k=previous[k]) path.push(point(k));
          path.push(point(start));
          // Simplificar uma vez por destino. Um segmento só substitui
          // vários passos se houver passagem para o corpo inteiro.
          const turns=[];
          let from=pos;
          while(path.length) {
            let j=0;
            while(j<path.length-1 && !hasLineOfSight(from,path[j],walls)) j++;
            const turn=path[j];
            turns.push(turn);
            path.length=j;
            from=turn;
          }
          let remaining=0, end=target;
          for(let j=turns.length-1;j>=0;j--) {
            const turn=turns[j];
            remaining+=distance(turn,end);
            turn.remaining=remaining;
            end=turn;
          }
          return turns;
        }
        if(i>=width) visit(i-width,i);
        if(col>0) visit(i-1,i);
        if(col+1<width) visit(i+1,i);
        if(i+width<size) visit(i+width,i);
      }
      return [];
    }
    return {walls,search,colliders:level.colliders};
  }

  function route(g,task) {
    const l=g.levelBuilder, p=g.player.pos, target=task.item.position;
    if(g.player.inTank) return {next:target,meters:distance(p,target),direct:true};
    if(p.z>l.bounds.maxZ) {
      const next={x:0,z:Math.abs(p.x)>1.3 ? p.z : l.bounds.maxZ-1};
      return {next,meters:distance(p,next),returning:true};
    }
    const ready=p.distanceTo(target)<=task.radius &&
      (!task.aim || hasLineOfSight(p,target,l.colliders));
    if(ready) return {next:target,meters:distance(p,target),ready:true};
    const doors=l.gates.map(d=>d.collider.minX).join(',');
    let nav=g.walkMap;
    if(!nav || nav.colliders!==l.colliders || nav.doors!==doors) {
      nav=g.walkMap=build(l);
      nav.doors=doors;
    }
    let next=nav.path?.[nav.cursor];
    // Uma curva pode ser antecipada quando o trecho seguinte fica visível.
    // Só refazer a busca ao trocar de alvo ou sair da rota traçada.
    if(!nav.origin || nav.item!==task.item || (!next && distance(p,nav.origin)>1) ||
        (next && (!hasLineOfSight(p,next,nav.walls) || distance(p,next)>nav.best+2))) {
      nav.item=task.item;
      nav.origin={x:p.x,z:p.z};
      nav.path=nav.search(p,task);
      nav.cursor=0;
      nav.best=Infinity;
      next=nav.path[0];
    }
    if(!next) return {waiting:l.gates.some(d=>d.isOpen&&d.progress<.85)};
    while(nav.cursor+1<nav.path.length &&
          (distance(p,next)<.13 || hasLineOfSight(p,nav.path[nav.cursor+1],nav.walls))) {
      next=nav.path[++nav.cursor];
      nav.best=Infinity;
    }
    const ahead=distance(p,next);
    nav.best=Math.min(nav.best,ahead);
    return {next,meters:ahead+next.remaining};
  }
  GoldenEyeDamGame.prototype.walkRoute = function(task) { return route(this,task); };
})();
