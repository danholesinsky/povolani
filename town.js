"use strict";

function makeTown(sites, visit) {
  const view = document.querySelector("#view");
  const stick = document.querySelector("#stick");
  const enter = document.querySelector("#enter");
  const renderer = new T.WebGLRenderer({canvas:view,antialias:true,alpha:false});
  const scene = new T.Scene();
  scene.background = new T.Color(0x9de3ff);
  scene.fog = new T.Fog(0xc9eef9,24,64);
  const camera = new T.PerspectiveCamera(63,1,.08,85);
  const sun = new T.DirectionalLight(0xffefd5,2.1);
  sun.position.set(-6,10,5);
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xffddbe,1.95));
  const box = new T.BoxGeometry(), ball = new T.SphereGeometry(.5,12,9);
  const leaf = new T.IcosahedronGeometry(.55,0);
  const round = new T.CylinderGeometry(.5,.5,1,16);
  const shapes = new Map(), material = new T.MeshLambertMaterial();
  const tmp = new T.Object3D();
  const tau = Math.PI*2;
  let seed=3819;
  function random() {
    seed=seed*16807%2147483647;
    return seed/2147483647;
  }
  function group(parent,x,y,z,angle=0) {
    const g=new T.Group();
    g.position.set(x,y,z);
    g.rotation.y=angle;
    parent.add(g);
    return g;
  }
  // Batch fixed scenery by geometry so the trees and flowers cost only a few draws.
  function part(parent,shape,color,x,y,z,w,h,d,tilt=0,moving=false) {
    const m=moving ? new T.Mesh(shape,new T.MeshLambertMaterial({color})) : tmp;
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    m.rotation.set(0,0,tilt);
    if(moving) {parent.add(m);return m;}
    parent.updateWorldMatrix(true,false);
    m.updateMatrix();
    if(!shapes.has(shape)) shapes.set(shape,[]);
    shapes.get(shape).push([new T.Matrix4().multiplyMatrices(parent.matrixWorld,m.matrix),new T.Color(color)]);
  }
  const wood=0x914929,white=0xfff4cd,green=0x5da343;
  part(scene,round,0x9acc60,0,-.12,0,145,.24,145);
  part(scene,round,0xf5cc87,0,.005,0,17,.025,17);
  for(let i=0;i<75;i++){
    const a=random()*tau,r=random()*7.8;
    part(scene,round,0xecc17e,r*Math.sin(a),.02,r*Math.cos(a),.25+random()*.43,.01,.23);
  }
  function tree(parent,x,z,size) {
    part(parent,round,green,x,.02,z,2*size,.03,1.7*size);
    part(parent,round,wood,x,size,z,.38*size,2*size,.38*size);
    for(let i=0;i<4;i++) part(parent,leaf,[0x468f50,0x61b54e,0x87c646,0xa2d944][i],
      x+Math.sin(i*2)*.52*size,(1.8+i*.39)*size,z+Math.cos(i*2)*.45*size,2.3*size,2.3*size,2.3*size);
  }
  for(let i=0;i<50;i++) {
    const a=i*tau/50;
    tree(scene,Math.sin(a)*22,Math.cos(a)*22,.9+random()*1.5);
    part(scene,leaf,0x76b789,Math.sin(a)*42,-2,Math.cos(a)*42,22,12+random()*23,20);
  }
  function building(g,c,index) {
    part(g,box,white,0,1.85,0,6,3.7,4.7);
    part(g,box,wood,0,.22,0,6.1,.42,4.8);
    part(g,box,0xb65f42,1.8,4.7,-1,.65,2.6,.65);
    part(g,box,white,1.8,6,-1,.83,.3,.83);
    part(g,box,white,0,3.75,0,3.6,3.6,4.68,Math.PI/4);
    for(const s of [-1,1]) {
      part(g,box,c,s*1.65,4.68,0,4.58,.33,5.75,-s*.68);
      part(g,box,wood,s*1.65,4.62,2.9,4.55,.18,.16,-s*.68);
      part(g,box,wood,s*2.88,1.8,2.36,.18,3.6,.14);
      part(g,box,wood,s*1.95,1.9,2.4,1.38,1.7,.1);
      part(g,box,0x74cce0,s*1.95,1.9,2.47,1.16,1.5,.1);
      part(g,box,white,s*1.95,1.9,2.55,.09,1.5,.05);
      part(g,box,white,s*1.95,1.9,2.55,1.2,.09,.05);
      part(g,box,wood,s*1.95,1.04,2.6,1.58,.36,.48);
      for(let j=0;j<6;j++) part(g,leaf,j%2?0xf05751:0xffc833,s*1.95-.6+j*.23,1.33,2.65,.32,.38,.32);
    }
    part(g,box,wood,0,1.26,2.41,1.62,2.65,.17);
    part(g,box,c,0,1.25,2.53,1.32,2.45,.11);
    part(g,ball,0xffcd46,.45,1.2,2.65,.2,.2,.2);
    for(let i=-5;i<=5;i++) {
      part(g,box,i%2?white:c,i*.53,3.18,2.99,.53,.18,1.34);
      part(g,ball,i%2?white:c,i*.53,3.11,3.6,.55,.56,.27);
    }
    if(index===1) for(const s of [-1,1]) {
      part(g,box,wood,s*2,.55,3.65,1.8,1.1,.9);
      for(let j=0;j<7;j++) part(g,ball,j%2?0xf35838:0xa7dd39,s*2-.65+j*.21,1.2,3.65,.33,.36,.38);
    }
  }
  const animals=[];
  function animal(g,x,tall) {
    const body=group(g,x,0,1.3);
    const hide=tall?0xffbd3d:0x96a6ba;
    const piece=(parent,shape,color,...coords)=>part(parent,shape,color,...coords,0,true);
    piece(body,ball,hide,0,1,0,1.2,1.25,1.65);
    for(const side of [-1,1])for(const end of [-1,1]) {
      piece(body,round,hide,.32*side,.45,end*.39,.3,.92,.3);
    }
    const head=group(body,0,1.22,.56);
    const height=tall?1.38:.32;
    if(tall) {
      piece(head,round,hide,0,.68,0,.48,1.5,.48);
      for(let j=0;j<3;j++)piece(head,ball,wood,.09*(j%2?1:-1),.3+j*.36,.2,.24,.22,.11);
    } else piece(head,round,hide,0,-.18,.54,.27,1.18,.27);
    piece(head,ball,hide,0,height,0,1,1,1);
    for(const side of [-1,1]) {
      piece(head,ball,hide,side*.5,height+.15,0,tall?.34:.69,tall?.22:.96,.32);
      piece(head,ball,0x3c2923,side*.21,height+.03,.45,.12,.15,.1);
      if(tall)piece(head,round,wood,side*.19,height+.5,0,.11,.44,.11);
    }
    if(tall)piece(head,ball,white,0,height-.21,.42,.67,.42,.42);
    animals.push(head);
  }
  const colors=[0xe95144,0x299e91,0xf6a628,0xda5852,0x6289df,0x41865d,0x9c65c5];
  const targets=sites.map(([id,name],i)=>{
    const a=tau*i/sites.length;
    const g=group(scene,15*Math.sin(a),0,-15*Math.cos(a),-a);
    part(g,box,0xf5cc87,0,.006,6,4,.02,6.3);
    if(id===3 || id===4) {
      for(const s of [-1,1]){
        tree(g,s*3,-1,1.6);
        part(g,round,wood,s*2,2,2, .5,4,.5);
      }
      part(g,box,colors[i],0,4,2,5.3,1,.55);
      tree(g,0,-4,1.3);
      if(id===4){animal(g,-1.08,true);animal(g,1.05,false);}
    } else building(g,colors[i],i);
    for(const s of [-1,1]) {
      tree(g,s*4.85,2,.97+random()*.48);
      for(let k=0;k<6;k++) {
        part(g,box,white,s*(2.45+.52*k),.52,4,.34,1.04,.16);
        part(g,ball,white,s*(2.45+.52*k),1.04,4,.34,.28,.16);
      }
      part(g,box,white,s*3.8,.56,4.05,3.1,.2,.16);
      for(let j=0;j<35;j++) {
        const x=s*(2.2+random()*2),z=4.2+random()*2.2;
        part(g,leaf,green,x,.17,z,.32,.46,.32);
        part(g,ball,[white,0xff7892,0xffcf27][j%3],x,.43,z,.22,.21,.23);
      }
    }
    const label=document.createElement("button");
    label.textContent=name;
    document.querySelector("#labels").append(label);
    const target={id,name,a,label,x:11*Math.sin(a),z:-11*Math.cos(a),point:new T.Vector3(12*Math.sin(a),3.94,-12*Math.cos(a))};
    label.onclick=()=>go(id);
    return target;
  });
  const clouds=group(scene,0,0,0);
  for(let i=0;i<10;i++) {
    const g=group(clouds,Math.sin(i*2)*31,10+i%3,Math.cos(i*2)*31,-i*2);
    for(let j=-1;j<=1;j++) part(g,ball,0xffffff,j*2,0,0,5,j?2:4,3,0,true);
  }
  for(const [shape,items] of shapes) {
    const mesh=new T.InstancedMesh(shape,material,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    scene.add(mesh);
  }
  function person(color,player) {
    const root=group(scene,0,0,0),body=group(root,0,0,0);
    const skin=player?0xffbe87:random()>.5?0x995737:0xffc28c;
    function piece(shape,c,x,y,z,w,h,d) {return part(body,shape,c,x,y,z,w,h,d,0,true);}
    part(root,round,0xb99661,0,.04,0,1.08,.015,.66,0,true);
    piece(ball,color,0,1,0,.9,1.02,.66);
    piece(ball,skin,0,1.78,0,1.04,1.07,1);
    piece(ball,0x603322,0,1.94,.09,1.13,1.09,1.04);
    piece(round,color,0,2.28,0,1.36,.1,1.36);
    piece(ball,color,0,2.35,0,1.06,.62,1.06);
    piece(ball,white,0,2.66,0,.18,.15,.18);
    piece(round,white,0,1.41,0,.85,.16,.78);
    if(player) {
      piece(box,0xaa5024,0,1,.34,.67,.67,.34);
      piece(box,0xf6ae45,0,1.16,.52,.7,.33,.09);
      piece(box,white,0,.98,.58,.14,.16,.05);
    }
    const limbs=[];
    for(const s of [-1,1]) {
      piece(ball,0x312229,s*.19,1.8,-.47,.085,.12,.07);
      const leg=group(body,s*.19,.68,0),arm=group(body,s*.45,1.28,0);
      part(leg,round,0x304568,0,-.24,0,.29,.51,.29,0,true);
      part(leg,ball,0x5c342c,0,-.5,-.05,.34,.29,.46,0,true);
      part(arm,round,color,0,-.17,0,.26,.45,.26,0,true);
      part(arm,ball,skin,0,-.43,0,.27,.3,.27,0,true);
      limbs.push({leg,arm,s});
    }
    return {root,walk(t,speed){
      body.position.y=.045*Math.abs(Math.sin(t))*speed;
      for(const {leg,arm,s} of limbs) {
        leg.rotation.x=s*Math.sin(t)*.62*speed;
        arm.rotation.x=-leg.rotation.x;
      }
    }};
  }
  const hero=person(0x198f9b,true);
  const people=colors.slice(0,5).map(c=>person(c,false));
  const pos=hero.root.position;
  pos.z=1.5;
  let frameId,heading=0,auto=null,near=null,active=false,last=0,steps=0;
  let turn=0,forward=0,stickId=null,look=null;
  function reset(){
    stickId=look=null;
    turn=forward=0;
    stick.firstElementChild.style.transform="";
  }
  function go(id) {
    reset();
    auto=targets.find(site=>site.id===id);
  }
  function moveStick(e) {
    if(e.pointerId!==stickId) return;
    const r=stick.getBoundingClientRect();
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const n=Math.max(Math.hypot(x,y),r.width*.33);
    turn=x/n;forward=-y/n;
    stick.firstElementChild.style.transform="translate("+turn*r.width*.33+"px,"+(-forward*r.width*.33)+"px)";
  }
  stick.onpointerdown=e=>{
    auto=null;stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e);
  };
  stick.onpointermove=moveStick;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=reset;
  // Project a tap through the camera onto the square's ground plane.
  const marker=part(scene,round,0xfffc92,0,.06,0,.7,.04,.7,0,true);
  marker.visible=false;
  view.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    auto=null;
    look={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove=e=>{
    if(look?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-look.x,e.clientY-look.y)>8)look.moved=true;
    if(look.moved){
      heading+=(look.x-e.clientX)*.006;
      look.x=e.clientX;
    }
  };
  view.onpointerup=e=>{
    if(look?.id!==e.pointerId)return;
    const tap=!look.moved;
    look=null;
    if(!tap)return;
    const r=view.getBoundingClientRect();
    const ray=new T.Vector3((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height,.5)
      .unproject(camera).sub(camera.position);
    if(ray.y>=0)return;
    const target=ray.multiplyScalar(-camera.position.y/ray.y).add(camera.position);
    target.y=0;
    if(target.length()>11.2)target.setLength(11.2);
    auto={x:target.x,z:target.z};
    marker.position.set(target.x,.06,target.z);
    document.querySelector("#walkHint").hidden=true;
  };
  view.onpointercancel=view.onlostpointercapture=()=>look=null;
  enter.onclick=()=>{if(near) visit(near.id);};
  function resize(){
    reset();
    const w=innerWidth,h=innerHeight;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
    renderer.setSize(w,h,false);
  }
  window.addEventListener("resize",resize);
  document.addEventListener("visibilitychange",()=>{reset();last=0;});
  window.addEventListener("pagehide",reset);
  const point=new T.Vector3();
  function frame(now) {
    if(!active)return;
    const dt=Math.min(.06,(now-last)/1000),time=now/1000;
    last=now;
    let speed=forward;
    if(auto) {
      const dx=auto.x-pos.x,dz=auto.z-pos.z;
      const diff=Math.atan2(dx,-dz)-heading;
      const angle=Math.atan2(Math.sin(diff),Math.cos(diff));
      heading+=Math.sign(angle)*Math.min(Math.abs(angle),dt*4);
      speed=Math.abs(angle)<.3 ? 1:0;
      if(Math.hypot(dx,dz)<.32) {
        if(auto.id!==undefined){visit(auto.id);return;}
        auto=null;
        speed=0;
      }
    } else heading+=turn*dt*2.4;
    marker.visible=!!auto && auto.id===undefined;
    marker.scale.x=marker.scale.z=.66+.16*Math.sin(time*7);
    pos.x+=Math.sin(heading)*speed*dt*5.2;
    pos.z-=Math.cos(heading)*speed*dt*5.2;
    if(pos.length()>11.25) pos.setLength(11.25);
    hero.root.rotation.y=-heading;
    steps+=dt*10*speed;
    hero.walk(steps,Math.abs(speed));
    people.forEach((p,i)=>{
      const a=i*1.3+time*(i%2?.27:-.31),r=4.6+i*.85;
      p.root.position.set(Math.sin(a)*r,0,-Math.cos(a)*r);
      p.root.rotation.y=-a+(i%2?-1:1)*Math.PI/2;
      p.walk(time*5+i,.68);
    });
    animals.forEach((head,i)=>{
      head.rotation.y=.46*Math.sin(time*1.6+i);
      head.rotation.x=.14*Math.cos(time*2+i);
    });
    clouds.rotation.y=time*.012;
    const sx=Math.sin(heading),cz=Math.cos(heading);
    const back=pos.x*sx-pos.z*cz;
    const distance=Math.min(6.6,back+Math.sqrt(back*back+12.1**2-pos.lengthSq()));
    camera.position.set(pos.x-sx*distance,4.4,pos.z+cz*distance);
    // Tilt down as we approach a wall, keeping the backpack in frame.
    const ahead=3*Math.min(1,distance/6.6);
    camera.lookAt(pos.x+sx*ahead,1.83,pos.z-cz*ahead);
    camera.updateMatrixWorld();
    near=null;
    for(const site of targets) {
      if(Math.hypot(site.x-pos.x,site.z-pos.z)<3) near=site;
      point.copy(site.point).project(camera);
      const label=site.label;
      label.hidden=point.z>1 || point.z<0 || Math.abs(point.x)>1-132/innerWidth || Math.abs(point.y)>.78;
      if(!label.hidden) label.style.transform="translate("+Math.round((1+point.x)*innerWidth/2)+"px,"+Math.round((1-point.y)*innerHeight/2)+"px) translate(-50%,-50%)";
    }
    enter.hidden=!near;
    if(near && enter.textContent!=="Vstoupit · "+near.name) enter.textContent="Vstoupit · "+near.name;
    renderer.render(scene,camera);
    frameId=requestAnimationFrame(frame);
  }
  resize();
  return {go,setActive(value){
    if(value===active)return;
    active=value;reset();auto=null;last=performance.now();
    cancelAnimationFrame(frameId);
    if(value)frameId=requestAnimationFrame(frame);
  }};
}
