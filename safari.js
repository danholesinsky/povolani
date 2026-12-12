"use strict";

const piles=[[200,185],[464,295],[698,399],[297,442]];
const species=["Žirafa","Zebra","Slon"];
const meadow=document.querySelector("#meadow");
const brush=meadow.getContext("2d");
const tools=document.querySelector("#tools");
let returnToSafari=false;
let mode=0,frameSafari,swipe,clock=0,previous=0,guests=[];
const inGrass=([x,y])=>x>=95 && x<=805 && y>=114 && y<=480 &&
  !(x>647 && y<190) && !(x<222 && y<150);
function validHabitat(h){
  const valid=p=>Array.isArray(p) && p.length===2 && p.every(Number.isInteger) && inGrass(p);
  return h && Object.keys(h).length===3 && between(h.swept,15) &&
    Array.isArray(h.plants) && h.plants.length<=16 && h.plants.every(valid) &&
    Array.isArray(h.animals) && h.animals.length===3 && h.animals.every(p=>p===null || valid(p));
}
function closeSafari(){
  cancelAnimationFrame(frameSafari);
  previous=0;
  swipe=null;
}
function safari(){
  closeSafari();
  guests=state.habitat.animals.map((p,i)=>p && visitor(p,i));
  choose(0);
  frameSafari=requestAnimationFrame(animateSafari);
}
function choose(index){
  mode=index;
  tools.replaceChildren();
  const labels=["🧹 Koště","🌿 Keř","🦒 Žirafa","🦓 Zebra","🐘 Slon","❤️ Péče","🏪 Obchod"];
  labels.forEach((text,i)=>{
    const node=button(tools,text,()=>{
      if(i===6){returnToSafari=true;show(2);}
      else choose(i);
    },"");
    node.setAttribute("aria-pressed",String(i===index));
  });
  const clean=state.habitat.swept===15;
  if(clean)button(tools,"Další den",()=>{
    state.safari.fill(0);state.habitat.swept=0;save();choose(0);
  },"");
  $("#advice").textContent=[
    clean?"Uklizeno! Zasaď keř nebo přidej zvířátko.":"Přejeď koštětem přes hromádky listí.",
    "Klepni do trávy a zasaď keř. Dalším klepnutím ho vykopeš.",
    ...species.map((name,i)=>name+" · Klepni do trávy a "+(guests[i]?"přemísti mě.":"vypusť mě.")),
    "Klepni na zvířátko a postarej se o něj."
  ][mode];
}
function reward(amount,message){
  state.money+=amount;
  $("#money").textContent=state.money;
  $("#food").textContent=state.food;
  save();
  notify(message+" +"+amount+" mince");
}
function visitor([x,y],i){
  return {x,y,angle:i*2.1,destination:[x,y],wait:.6,stride:0,happy:0};
}
function care(p){
  const i=guests.findIndex(a=>a && Math.hypot(a.x-p[0],a.y-p[1])<63);
  if(i<0)return notify("Vyber zvířátko přímo na louce.");
  const step=state.safari[i];
  if(step===3)return notify("Dnes už je o mě postaráno.");
  if(step===2){
    if(!state.food)return notify("V obchůdku můžeš dokoupit krmení.");
    state.food--;
  }
  state.safari[i]++;
  guests[i].happy=1.5;
  guests[i].wait=1.6;
  reward(2,[["Doplněná voda!","Čistý výběh!"],["Vyčesáno!","Čerstvé seno!"],["Osprchováno!","Nový míč!"]][i][step] || "Nakrmeno!");
}
function action(p){
  const h=state.habitat;
  if(mode===5)return care(p);
  if(mode===0){
    piles.forEach((q,i)=>{
      if(!(h.swept & (1<<i)) && dist(q,p)<48){
        h.swept|=1<<i;
        reward(1,"Uklizeno!");
        if(h.swept===15)choose(0);
      }
    });
    return;
  }
  if(!inGrass(p))return notify("Zkus místo uprostřed louky.");
  if(piles.some((q,i)=>!(h.swept & (1<<i)) && dist(q,p)<48))return notify("Nejdřív tu zameť listí.");
  const plant=h.plants.findIndex(q=>dist(p,q)<47);
  if(mode===1){
    if(plant>=0)h.plants.splice(plant,1);
    else if(h.plants.length>=16)return notify("Nejdřív vykopej některý keř.");
    else h.plants.push(p);
  }else{
    if(plant>=0)return notify("Tady roste keř. Zkus jiné místo.");
    h.animals[mode-2]=p;
    guests[mode-2]=visitor(p,mode-2);
  }
  save();
}
function locationInMeadow(e){
  const r=meadow.getBoundingClientRect();
  return [Math.round((e.clientX-r.left)*900/r.width),Math.round((e.clientY-r.top)*600/r.height)];
}
meadow.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  meadow.setPointerCapture(e.pointerId);
  swipe={id:e.pointerId,p:locationInMeadow(e)};
  if(mode===0)action(swipe.p);
};
meadow.onpointermove=e=>{
  if(swipe?.id!==e.pointerId)return;
  const p=locationInMeadow(e);
  if(mode===0){
    const steps=Math.ceil(dist(swipe.p,p)/15);
    for(let i=1;i<=steps;i++)action(p.map((v,k)=>swipe.p[k]+(v-swipe.p[k])*i/steps));
  }
  swipe.p=p;
};
meadow.onpointerup=e=>{
  if(swipe?.id!==e.pointerId)return;
  swipe=null;
  action(locationInMeadow(e));
};
function release(){swipe=null;previous=0;}
meadow.onpointercancel=meadow.onlostpointercapture=release;
window.addEventListener("resize",release);
window.addEventListener("pagehide",release);
document.addEventListener("visibilitychange",release);

function oval(x,y,w,h,fill,angle=0){
  brush.beginPath();brush.ellipse(x,y,w,h,angle,0,Math.PI*2);
  brush.fillStyle=fill;brush.fill();
}
function twig(path,width,color){
  brush.strokeStyle=color;brush.lineWidth=width;brush.lineCap="round";
  brush.stroke(new Path2D(path));
}
function shrub([x,y]){
  oval(x,y+12,39,19,"#51461055");
  for(let i=0;i<8;i++){
    const u=x+Math.sin(i*2.4)*20,v=y+Math.cos(i*2.4)*14;
    oval(u,v,19,17,"#347642");
    oval(u,v-5,17,14,i%2?"#66ad34":"#84c641");
    oval(u-4,v-11,7,4,"#bfdb51",-.3);
    if(i>4)oval(u+4,v-6,5,5,"#ff6452");
  }
}
function drawAnimal(a,i){
  const elephant=i===2,zebra=i===1;
  const skin=["#ffb934","#fff5d8","#8eacc6"][i];
  const dark=["#a45120","#35333d","#587793"][i];
  const head=elephant?26:zebra?32:44;
  oval(a.x+4,a.y+11,43,29,"#65431545",a.angle);
  brush.save();
  brush.translate(a.x,a.y);
  brush.rotate(a.angle);
  const gait=Math.sin(a.stride);
  twig("M-17 0 Q-38 0 -45 "+(gait*9),4,dark);
  for(const s of [-1,1])for(const end of [-1,1]){
    oval(18*end+s*end*gait*6,s*17,10,7,dark);
  }
  oval(0,0,34,25,dark);
  oval(0,-2,32,23,skin);
  if(zebra){
    for(let j=-2;j<=2;j++){
      oval(j*9,0,3.8,20-Math.abs(j)*2,dark,j*.12);
    }
  } else if(!elephant){
    for(let j=0;j<7;j++)oval(-20+j*6,Math.sin(j*2.3)*11,5,5,dark);
    twig("M12 0 L40 0",19,dark);twig("M12 0 L40 0",15,skin);
  }
  brush.translate(head,Math.sin(a.stride*.5)*2);
  for(const s of [-1,1]){
    oval(-7,s*17,elephant?18:8,elephant?16:6,dark,s*.5);
    oval(-6,s*17,elephant?14:6,elephant?12:4,elephant?"#b8c5da":"#f39274",s*.5);
  }
  oval(0,0,23,19,dark);oval(0,0,21,17,skin);
  if(elephant){
    const path="M12 0 Q39 4 33 "+(12*Math.cos(clock*3));
    twig(path,13,dark);twig(path,9,skin);
  }else{
    oval(16,0,10,13,zebra?dark:"#ffdea1");
    for(const s of [-1,1]){
      oval(20,s*5,2,2,"#533828");
      if(!zebra)oval(-10,s*7,4,4,dark);
    }
  }
  for(const s of [-1,1]){
    oval(6,10*s,4,4.7,"#2b1d22");
    oval(7,10*s-1,1.5,1.5,"white");
  }
  brush.restore();
  if(a.happy>0){
    brush.font="bold 34px system-ui";brush.fillStyle="#dc384a";
    brush.fillText("♥",a.x-12,a.y-40-14*(1.5-a.happy));
  }
}
function wander(a,dt){
  a.happy-=dt;
  a.wait-=dt;
  if(a.wait>0)return;
  const dx=a.destination[0]-a.x,dy=a.destination[1]-a.y;
  if(Math.hypot(dx,dy)<5){
    const p=[110+Math.random()*680,125+Math.random()*343];
    if(inGrass(p) && state.habitat.plants.every(q=>dist(p,q)>56)){
      a.destination=p;
      a.wait=Math.random()*.9;
    }
    return;
  }
  const diff=Math.atan2(dy,dx)-a.angle;
  const turn=Math.atan2(Math.sin(diff),Math.cos(diff));
  a.angle+=Math.sign(turn)*Math.min(dt*3,Math.abs(turn));
  if(Math.abs(turn)>.3)return;
  const next=[a.x+Math.cos(a.angle)*dt*45,a.y+Math.sin(a.angle)*dt*45];
  const blocked=state.habitat.plants.some(q=>dist(next,q)<50 && dist(next,q)<dist([a.x,a.y],q));
  if(!inGrass(next) || blocked){
    a.destination=[a.x,a.y];return;
  }
  [a.x,a.y]=next;
  a.stride+=dt*9;
}
function animateSafari(now){
  if(page!==4)return;
  const dt=previous?Math.min(.08,(now-previous)/1000):0;
  previous=now;clock+=dt;
  brush.setTransform(1.6,0,0,1.6,0,0);
  brush.clearRect(0,0,900,600);
  piles.forEach(([x,y],i)=>{
    if(state.habitat.swept & (1<<i))return;
    oval(x,y+5,35,17,"#7f48225e");
    for(let j=0;j<10;j++){
      const u=x+Math.sin(j*5)*22,v=y+Math.cos(j*2)*13;
      oval(u,v,13,7,["#bd5521","#e28a19","#934123"][j%3],j);
      oval(u,v,11,1,"#ffcf68",j);
    }
  });
  state.habitat.plants.forEach(shrub);
  guests.forEach((a,i)=>{if(a){wander(a,dt);drawAnimal(a,i);}});
  if(mode===0 && swipe){
    const [x,y]=swipe.p;
    brush.save();brush.translate(x,y);brush.rotate(.45+.24*Math.sin(clock*20));
    twig("M0 0 V-80",9,"#7a3918");
    for(let i=-4;i<=4;i++)twig("M0 -16 L"+(i*6)+" 12",7,i%2?"#d1822a":"#ffcf57");
    twig("M-12 -9 H12",6,"#a53224");
    brush.restore();
  }
  frameSafari=requestAnimationFrame(animateSafari);
}
