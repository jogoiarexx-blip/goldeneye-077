// Modelos procedurais originais. Cada peça móvel usa um único buffer com cores de vértice.
const ViewArms = (() => {
  'use strict';
  const ink=0x111923,steel=0x374453,edge=0x667586,rubber=0x1a222c,
    tan=0xb27d47,brass=0xe4ab55,glove=0x26313c,glass=0x15838d;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function part(parent,name,draw){
    const pos=[],normals=[],colors=[];
    function add(geo,color,x,y,z){
      const c=new THREE.Color(color),a=geo.attributes;
      const index=geo.index?.array;
      for(let i=0;i<(index?.length||a.position.count);i++){
        const j=index?index[i]:i;
        pos.push(a.position.getX(j)+x,a.position.getY(j)+y,a.position.getZ(j)+z);
        const nx=a.normal.getX(j),ny=a.normal.getY(j),nz=a.normal.getZ(j);
        normals.push(nx,ny,nz);
        const l=.68+ny*.27-nx*.11+nz*.08;
        colors.push(c.r*l,c.g*l,c.b*l);
      }
      geo.dispose();
    }
    const box=(c,x,y,z,w,h,d,r=0)=>add(new THREE.BoxGeometry(w,h,d).rotateX(r),c,x,y,z);
    const tube=(c,x,y,z,r,d)=>add(new THREE.CylinderGeometry(r,r,d,16).rotateX(Math.PI/2),c,x,y,z);
    const pad=(c,x,y,z,w,h,d)=>add(new THREE.SphereGeometry(1,9,7).scale(w,h,d),c,x,y,z);
    draw(box,tube,pad);
    const geo=new THREE.BufferGeometry();
    for(const [k,data] of [['position',pos],['normal',normals],['color',colors]])
      geo.setAttribute(k,new THREE.Float32BufferAttribute(data,3));
    const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}));
    o.name=name;parent.add(o);return o;
  }
  function model(group,index){
    const pistol=index===0,rifle=index===1,sniper=index===2;
    const body=new THREE.Group();group.add(body);
    body.name=['compact','carbine','precision'][index];
    const tip=[-.424,-.617,-.825][index];
    part(body,'frame',(box,tube,pad)=>{
      box(steel,0,-.028,-.058,.066,.054,.26);
      box(ink,0,-.094,.028,.059,.147,.088,-.17);
      box(rubber,0,-.048,-.060,.042,.011,.102);
      box(ink,0,-.022,-.109,.039,.066,.011);
      tube(ink,0,.009,tip/2,.014,-tip);
      if(pistol){
        tube(rubber,0,.009,-.322,.024,.204);
        for(let n=0;n<5;n++)tube(n===0?edge:ink,0,.009,-.232-n*.009,.025,.004);
      }else{
        box(ink,0,-.005,-.085,.084,.093,.317);
        box(edge,0,.043,-.094,.063,.008,.294);
        box(rifle?tan:rubber,0,.001,-.317,.081,.074,.205);
        for(let n=0;n<9;n++){
          const z=-.224-n*.022;
          box(ink,0,.045,z,.07,.019,.013);
          box(ink,-.041,.007,z,.008,.035,.011);
        }
        tube(steel,0,.009,tip+.053,sniper?.026:.021,.106);
        tube(edge,0,.009,tip+.104,.024,.006);
        if(rifle){
          box(steel,0,.044,-.474,.017,.076,.022);
          tube(ink,0,.078,-.474,.017,.015);
          tube(brass,0,.078,-.464,.004,.006);
          box(steel,0,.059,-.08,.078,.027,.028);
        }else{
          for(const z of [-.21,-.06])box(ink,0,.068,z,.042,.055,.035);
          tube(steel,0,.106,-.144,.038,.347);
          for(const z of [-.292,-.02]){
            tube(ink,0,.106,z,.052,.101);
            for(let n=0;n<4;n++)tube(steel,0,.106,z+n*.008,.053,.004);
          }
          tube(ink,0,.106,.041,.054,.04);
          tube(glass,0,.106,.062,.042,.003);
          tube(0x102b3a,0,.106,.064,.037,.003);
          tube(0x8bd5d5,-.012,.122,.066,.008,.003);
          box(ink,0,.151,-.146,.045,.044,.041);
        }
      }
      // Luva de empunhadura e punho.
      pad(glove,.036,-.102,.025,.058,.066,.088);
      pad(rubber,.018,-.115,.105,.057,.068,.08);
      for(let i=0;i<3;i++)pad(i%2?rubber:glove,-.019,-.077-i*.025,.002,.038,.019,.054);
      pad(edge,-.031,-.051,.047,.012,.015,.034);
      box(ink,.038,-.154,.137,.119,.122,.16,.6);
    });
    const slide=part(body,'slide',(box,tube)=>{
      if(pistol){
        box(steel,0,.013,-.061,.068,.056,.269);
        box(edge,0,.044,-.06,.055,.009,.256);
        box(ink,0,.049,-.071,.046,.008,.156);
        for(let k=0;k<7;k++)box(ink,-.035,.016,.058-k*.009,.004,.041,.004,.22);
        for(const side of [-1,1]){
          box(ink,.021*side,.057,.042,.017,.018,.028);
          box(0x94ead2,.021*side,.059,.057,.006,.005,.003);
        }
        box(ink,0,.055,-.175,.009,.018,.017);
        box(brass,0,.057,-.166,.006,.006,.003);
        box(ink,-.034,.012,-.085,.004,.026,.063);
      }else{
        box(edge,-.047,.016,-.092,.013,.029,.10);
        box(ink,-.074,.016,-.068,.054,.016,.015);
        tube(rubber,-.099,.016,-.066,.015,.027);
      }
    });
    const mag=part(body,'magazine',(box)=>{
      const L=pistol?.111:rifle?.187:.112;
      box(rifle?0x815231:steel,0,-L/2,0,.055,L,.078,.08);
      box(ink,0,-L,-.006,.062,.016,.083,.08);
      for(const x of [-.029,.029])box(edge,x,-L/2,0,.003,L*.77,.008);
      box(brass,0,.008,0,.043,.016,.062);
    });
    const hand=part(body,'support',(box,tube,pad)=>{
      pad(glove,-.025,-.032,0,.052,.049,.069);
      for(let n=0;n<4;n++)pad(n%2?glove:rubber,.017,-.019,-.04+n*.024,.036,.032,.016);
      pad(steel,-.055,.005,.01,.018,.022,.053);
      pad(ink,-.054,-.074,.07,.069,.076,.095);
      box(ink,-.081,-.12,.139,.106,.108,.157,.51);
      box(0x374251,-.074,-.103,.116,.112,.112,.024,.51);
    });
    return {body,tip,slide,mag,hand,pistol,index};
  }

  function create(game){
    const group=new THREE.Group();group.position.set(.24,-.22,-.42);
    const models=[0,1,2].map(i=>model(group,i));
    const flash=part(group,'flash',(box,tube,pad)=>{
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        pad(0xffb13e,.036*Math.cos(a),.036*Math.sin(a),-.04,.015,.015,.082);
      }
      pad(0xfff4c3,0,0,0,.046,.046,.131);
    });
    flash.material.transparent=true;flash.material.blending=THREE.AdditiveBlending;
    flash.material.depthWrite=false;flash.visible=false;
    game.muzzleFlash=flash;game.muzzleFlashLife=0;
    const sleeve=part(group,'sleeve',(box,tube)=>{
      tube(ink,0,0,0,.067,1);tube(rubber,0,0,-.33,.071,.1);
    });
    game.arsenal={models,active:null,aim:0,change:0,sleeve,
      wrist:new THREE.Vector3(),shoulder:new THREE.Vector3(-.34,-.39,.245),axis:new THREE.Vector3(0,0,1)};
    select(game,0,false);
    return group;
  }
  function select(game,index,animate=true){
    const set=game.arsenal;
    for(const m of set.models)m.body.visible=m.index===index;
    set.active=set.models[index];set.change=animate?.21:0;set.aim=0;
    game.muzzleFlash.visible=false;game.muzzleFlashLife=0;
  }
  function pose(g,dt){
    const set=g.arsenal,visual=g.mi6Combat,gun=g.weaponMeshGroup;
    const {body,slide,mag,hand,pistol,index}=set.active;
    const p=visual.reload?visual.reload.elapsed/visual.reload.duration:0;
    const lift=smooth(p/.24)*(1-smooth((p-.76)/.24));
    const removed=smooth((p-.18)/.22)*(1-smooth((p-.5)/.19));
    const pull=smooth((p-.7)/.09)*(1-smooth((p-.79)/.095));
    const grab=smooth(p/.19)*(1-smooth((p-.68)/.22));
    const kick=visual.shotKick*([.72,1.12,1.52][index]||1);
    set.change=Math.max(0,set.change-dt);
    set.aim+=((g.player.zoomed&&!p?1:0)-set.aim)*(1-Math.exp(-dt*19));
    const scope=index===2&&set.aim>.69&&!p&&!g.player.inTank;
    document.getElementById('scope-overlay').hidden=!scope;
    body.visible=!scope;
    const track=document.getElementById('load-track');
    track.hidden=!p||g.player.inTank;
    if(p)track.firstElementChild.style.transform='scaleX('+p+')';
    const aim=set.aim,swap=set.change/.21;
    body.position.set(-.059-lift*.105-aim*.174,.058+lift*.087+aim*.078-swap*.22,
      -.04-.04*index+kick*.016);
    body.rotation.set(.05+lift*.29+kick*.072-aim*.05,-.09+lift*.32+aim*.09,
      -.022-lift*.86+swap*.46+aim*.022);
    slide.position.z=.057*kick+.09*pull;
    mag.position.set(-.025*removed,(pistol?-.079:-.042)-removed*.18,(pistol?.032:-.142)+removed*.04);
    mag.rotation.z=-removed*(pistol ? .19:.34);
    mag.rotation.x=removed*(index===2 ? .36:.14);
    hand.rotation.y=-grab*.18;
    const rest=pistol?-.04:-.325;
    hand.position.set(-.025+grab*(mag.position.x-.012),-.077+grab*(mag.position.y-.071+.077),
      rest+(mag.position.z-rest)*grab);
    hand.rotation.z=-.15-removed*.42;
    const {sleeve,wrist,shoulder,axis}=set;
    wrist.copy(hand.position);wrist.x-=.07;wrist.y-=.09;wrist.z+=.11;
    wrist.applyEuler(body.rotation).add(body.position);
    sleeve.visible=!scope;
    sleeve.position.lerpVectors(wrist,shoulder,.5);
    sleeve.scale.z=wrist.distanceTo(shoulder);
    sleeve.quaternion.setFromUnitVectors(axis,wrist.subVectors(shoulder,wrist).normalize());
    g.muzzleFlash.position.set(0,.009,set.active.tip-.036).applyEuler(body.rotation).add(body.position);
    g.muzzleFlash.visible=g.muzzleFlashLife>0&&!scope;
    if(visual.reload&&!visual.reload.latched&&p>.67){
      visual.reload.latched=true;g.audio.playLatch?.();
    }
  }
  return {create,pose,select};
})();
