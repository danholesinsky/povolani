"use strict";

const $ = selector => document.querySelector(selector);
const yarns = [
  {name:"Jahodová", price:3, sale:8, colors:["#942f28","#ed594a","#ff9c81"]},
  {name:"Mátová", price:10, sale:19, colors:["#186159","#40b8a7","#97e7ce"]},
  {name:"Levandulová", price:22, sale:38, colors:["#653987","#a572cf","#e0b0ff"]}
];
const key = "povolani:hra1";
const initial = {money:5, food:2, yarn:0, stitches:0, stock:[0,0,0], customer:0, care:[0,0], leaves:3};
const extra = {design:0,pieces:0,habitat:{plants:[],animals:[null,null,null],swept:0},rug:false, rugs:Array(rugSlots).fill(0), floor:0, flowers:0, vase:false, growth:0, safari:[0,0,0], shifts:0};
function validExtra(s) {
  return validFlower(s) && validHabitat(s.habitat) && typeof s.rug==="boolean" && Array.isArray(s.rugs) && s.rugs.length===rugSlots && s.rugs.every(count) &&
    between(s.floor,rugSlots) && count(s.flowers) && typeof s.vase==="boolean" && between(s.growth,4) &&
    Array.isArray(s.safari) && s.safari.length===3 && s.safari.every(n=>between(n,3)) && count(s.shifts);
}
const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 999999;
const between = (n,max) => count(n) && n <= max;
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    const s = {...extra,...raw};
    // Keep existing rugs in the first three slots, one per yarn.
    if(Array.isArray(s.rugs) && s.rugs.length===3)
      s.rugs=s.rugs.concat(Array(rugSlots-3).fill(0));
    if (validExtra(s) && Object.keys(s).length === Object.keys(initial).length + Object.keys(extra).length &&
        count(s.money) && count(s.food) && between(s.customer,1) &&
        Array.isArray(s.stock) && s.stock.length === 3 && s.stock.every(count) &&
        Array.isArray(s.care) && s.care.length === 2 && s.care.every(n => between(n,3)) &&
        between(s.leaves,3) && between(s.stitches,36) &&
        (s.yarn === null ? s.stitches === 0 : between(s.yarn,2))) return s;
  } catch { /* Bez úložiště lze hrát do zavření stránky. */ }
  return {...initial,...extra};
}
const state = load();
let page = -1, timer, drag = null;
const canvas = $("#loom"), ctx = canvas.getContext("2d");
const paper = $("#paper");
function element(parent, tag, text="", cls="") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}
function icon(parent,id,cls="") {
  return element(parent,"i","","art a"+id+" "+cls);
}
function button(parent,label,action,cls="action") {
  const node = element(parent,"button",label,cls);
  node.onclick = action;
  return node;
}
function notify(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  timer = setTimeout(() => $("#toast").hidden = true,2200);
}
function save() {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { notify("Postup se nepodařilo uložit."); }
}
function show(index) {
  stop();
  page = index;
  if(index!==1 && index!==2)returnToSafari=false;
  $("#toast").hidden = true;
  render();
  paper.scrollTop = 0;
}
const sites=[[0,"Dílna"],[2,"Obchůdek"],[4,"Safari"],[5,"Zahrada"],[6,"Domeček"],[3,"Park"],[7,"Povolání"]];
let town;
try { town=makeTown(sites,show); }
catch { page=8; notify("3D není dostupné. Vyber místo ze seznamu."); }
$("#places").onclick=()=>show(8);
button($("nav"),"← Městečko",()=>show(town?-1:8),"");
button($("nav"),"Kam jít?",()=>show(8),"");
function render() {
  $("#money").textContent=state.money;
  $("#food").textContent=state.food;
  document.body.classList.toggle("outside",page===-1);
  $("#town").hidden=page!==-1;
  town?.setActive(page===-1);
  const working=page===0 && state.yarn!==null;
  $("#work").hidden=!working;
  paper.hidden=working || page===-1 || page===4;
  $("#reserve").hidden=page!==4;
  if(page!==4)closeSafari();
  paper.replaceChildren();
  if(working) workshop();
  else if(page===1 || page===2) market();
  else if(page===3) park();
  else if(page===4) safari();
  else if(page===5) garden();
  else if(page===6) home();
  else if(page===7) professions();
  else if(page===8) map();
  else if(page===0) {
    element(paper,"h2","Dílna");
    element(paper,"p","Na další výrobek potřebuješ klubko příze.");
    button(paper,"Koupit přízi",()=>show(2));
    button(paper,"Prodávat",()=>show(1));
  }
}
function update(message) {
  save();
  render();
  notify(message);
}
function map(){
  element(paper,"h2","Kam půjdeme?");
  if(town) element(paper,"p","Klepni na cestu nebo použij páčku vlevo dole. Tahem po krajině se rozhlédneš.");
  for(const [id,name] of sites) {
    const item=element(paper,"div","","line");
    element(item,"span",name);
    if(town) button(item,"Dojít",()=>{show(-1);town.go(id);},"");
    button(item,"Vstoupit",()=>show(id));
  }
}

// Each stitch follows a short segment of the pattern. Turns cannot be skipped.
function pattern(rug) {
  const points=[];
  if(rug) {
    for(let i=0;i<=36;i++){
      const a=i*Math.PI/18;
      const r=94-34*Math.cos(6*a);
      points.push([400+1.32*r*Math.sin(a),160-r*Math.cos(a)]);
    }
  } else {
    for(let i=0;i<=36;i++){
      const a=i*Math.PI/18;
      points.push([400-274*Math.cos(a),160-82*Math.sin(a)]);
    }
  }
  return points;
}
const currentPattern=()=>state.design && state.stitches!==36
  ? templatePath(state.design,activePiece()) : pattern(state.rug);
function stroke(points,color,width) {
  ctx.beginPath();
  points.forEach(([x,y])=>ctx.lineTo(x,y));
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}
// Only the left half changes while tracing a flower part.
const guide=document.createElement("canvas");
guide.width=800;
guide.height=640;
const guideContext=guide.getContext("2d");
function draw() {
  const [dark,mid]=yarns[state.yarn].colors;
  const points=currentPattern(),n=drag?.n ?? state.stitches;
  ctx.setTransform(2,0,0,2,0,0);
  ctx.lineCap=ctx.lineJoin="round";
  if(state.design && drag){
    ctx.clearRect(0,0,400,320);
    ctx.drawImage(guide,0,0,400,320);
  } else {
    ctx.clearRect(0,0,800,320);
    if(state.design){
      flowerBoard();
      if(n===36)return;
    } else drawFabric(dark,mid);
    ctx.setLineDash([6,7]);
    stroke(points,state.design?"#73462e":"#fff5cf",5);
    ctx.setLineDash([]);
    if(state.design){
      guideContext.clearRect(0,0,guide.width,guide.height);
      guideContext.drawImage(canvas,0,0);
    }
  }
  const thread=drag ? drag.ink : points.slice(0,n+1);
  stroke(thread,dark,17);
  stroke(thread,"#ffda57",12);
  stroke(thread,"#fff5bc",4);
  if(n<36) {
    const [a,b]=drag?.p ?? points[n], [u,v]=points[n+1];
    ctx.fillStyle="#fffbea";ctx.beginPath();ctx.arc(a,b,21,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#206453";ctx.lineWidth=3;ctx.stroke();
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(v-b,u-a));
    stroke([[-6,-9],[6,0],[-6,9]],"#206453",6);
    ctx.restore();
  }
}
function drawFabric(dark,mid){
  const x=state.rug?188:64,y=state.rug?6:34;
  ctx.fillStyle=dark;
  ctx.beginPath();
  ctx.roundRect(x,y,800-2*x,320-2*y,20);
  ctx.fill();
  for(let j=y+10;j<320-y-4;j+=13){
    ctx.beginPath();
    for(let i=x+12;i<800-x-9;i+=14){
      ctx.moveTo(i-5,j-3);ctx.lineTo(i,j+4);ctx.lineTo(i+5,j-3);
    }
    ctx.strokeStyle=mid;ctx.lineWidth=6;ctx.stroke();
  }
}
function workshop(){
  const n=state.stitches;
  const flower=designs[state.design];
  $("#work").classList.toggle("flower",Boolean(state.design));
  $("#title").textContent=state.design?flower.name+" · koberec":
    state.rug?"Květinový koberec":yarns[state.yarn].name+" šála";
  if(state.design)flowerProgress();
  else {
    $("progress").max=36;
    $("progress").value=n;
    $("#rows").textContent=n+" / 36";
  }
  const hint=$("#hint");
  hint.replaceChildren();
  if(n===0 && !state.pieces)
    button(hint,state.design?"Změnit šablonu":"Plést koberec",chooseTemplate);
  if(n===36) {
    button(hint,"Prodávat",()=>finish(1));
    if(state.rug) button(hint,"Vzít domů",()=>finish(6));
  } else if(state.design) {
    const part=activePiece()===flower.petals?"střed":"lístek";
    element(hint,"span","Obtáhni "+part+" od šipky jedním tahem.","tip");
    if(state.pieces)element(hint,"span","Další část vyber na koberci.","tip");
  } else element(hint,"span","Obtáhni vzor od šipky jedním tahem","tip");
  draw();
}
function finish(destination){
  if(state.stitches!==36 || state.yarn===null)return;
  if(state.rug)state.rugs[state.design*3+state.yarn]++;
  else state.stock[state.yarn]++;
  state.design=state.pieces=0;
  state.yarn=null;
  state.rug=false;
  state.stitches=0;
  save();
  show(destination);
}
function coords(e) {
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*320/r.height];
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// A partial stroke is only a preview. Preserve already earned legacy stitches.
function stop(){
  if(!drag)return;
  drag=null;
  workshop();
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary || state.stitches===36 || e.button!==0)return;
  const p=coords(e),path=currentPattern();
  if(state.design && p[0]>390)return selectPiece(p);
  if(dist(p,path[state.stitches])>35)return notify("Začni na bílé šipce.");
  drag={id:e.pointerId,p,path,n:state.stitches,ink:path.slice(0,state.stitches+1)};
  canvas.setPointerCapture(e.pointerId);
  $("#toast").hidden=true;
};
function trace(e){
  if(!drag || e.pointerId!==drag.id)return;
  const {path,p:from}=drag,p=coords(e),steps=Math.ceil(dist(p,from)/4);
  for(let i=1;i<=steps;i++){
    const q=from.map((v,k)=>v+(p[k]-v)*i/steps);
    const a=path[drag.n],b=path[drag.n+1];
    // Keep the pencil in a corridor around the current segment.
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dy)/(dx*dx+dy*dy)));
    if(dist(q,[a[0]+t*dx,a[1]+t*dy])>32){
      stop();notify("Mimo vzor. Zkus to znovu od šipky.");return;
    }
    if(t>=.88 || (t>.48 && dist(q,b)<14)){
      if(++drag.n===36){
        completeStroke();return;
      }
    }
  }
  drag.p=p;
  if(dist(drag.ink.at(-1),p)>2)drag.ink.push(p);
  if(state.design)flowerProgress();
  else {
    $("progress").value=drag.n;
    $("#rows").textContent=drag.n+" / 36";
  }
  draw();
}
canvas.onpointermove=trace;
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  trace(e);
  if(drag){stop();notify("Zkus celý vzor bez zvednutí prstu.");}
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{
  if(drag?.id===e.pointerId || !e.pointerId)stop();
};
document.addEventListener("visibilitychange",stop);
window.addEventListener("pagehide",stop);
window.addEventListener("resize",stop);

function market(){
  element(paper,"h2","Obchůdek");
  const pair=element(paper,"div","","pair");
  for(const [id,label] of [[2,"Kupovat"],[1,"Prodávat"]])
    button(pair,label,()=>show(id),id===page?"action":"");
  if(page===1)stall();else shop();
  if(returnToSafari)button(paper,"Zpět na safari",()=>show(4));
}
function lineItem(id,label,action,handler,cls="") {
  const item = element(paper,"div","","line");
  icon(item,id,cls);
  element(item,"span",label);
  button(item,action,handler);
}
function buy(price,onSuccess) {
  if(state.money<price) return notify("Chybí ti mince. Zkus práci v parku.");
  state.money-=price;
  onSuccess();
}
function shop() {
  if(state.yarn !== null) {
    element(paper,"p","V dílně už máš připravenou přízi.");
    button(paper,"Zpět do dílny",() => show(0));
  } else {
    yarns.forEach((y,i) => lineItem(0,y.name+" příze · za šálu "+y.sale+" mincí",
      "Koupit za "+y.price,() => buy(y.price,() => {
        state.yarn=i;
        save();
        show(0);
      }),"y"+i));
  }
  lineItem(8,"Košík krmení · 3 porce","Koupit za 3",() => buy(3,() => {
    state.food+=3;
    update("Máš 3 porce navíc.");
  }));
}
function stall() {
  const pair=element(paper,"div","","pair");
  icon(pair,6+state.customer,"portrait");
  element(pair,"p",state.customer ? "Pan Karel si prohlíží tvůj stánek." : "Anička hledá dárek pro maminku.");
  if(!state.stock.some(Boolean) && !state.rugs.some(Boolean) && !state.flowers) {
    element(paper,"p","Zatím nemáš nic k prodeji.");
    button(paper,"Do dílny",() => show(0));
  }
  state.rugs.forEach((amount,i)=>{
    if(!amount)return;
    const price=yarns[i%3].sale+7;
    lineItem(0,rugName(i)+" × "+amount,"Prodat za "+price,()=>{
      state.rugs[i]--;state.money+=price;state.customer=1-state.customer;update("Prodáno!");
    },"y"+(i%3));
  });
  if(state.flowers)lineItem(3,"Květiny × "+state.flowers,"Prodat za 4",()=>{
    state.flowers--;state.money+=4;update("Prodáno! +4 mince");
  });
  state.stock.forEach((amount,i) => {
    if (!amount) return;
    const yarn=yarns[i];
    lineItem(0,yarn.name+" šála × "+amount,"Prodat za "+yarn.sale,() => {
      state.stock[i]--;
      state.money+=yarn.sale;
      state.customer=1-state.customer;
      update("Prodáno! +"+yarn.sale+" mincí");
    },"y"+i);
  });
}
function park() {
  element(paper,"h2","Práce v parku");
  element(paper,"p","Pohlaď obě zvířátka, dej jim jídlo a ukliď listí.");
  const pair=element(paper,"div","","pair");
  ["Králíček Bobek","Veverka Zrzečka"].forEach((name,i) => {
    const pet=element(pair,"div","","pet");
    const care=state.care[i];
    function help(bit) {
      if(state.care[i]&bit) return notify("Už má radost!");
      if(bit===2 && !state.food) return show(2);
      if(bit===2) state.food--;
      state.care[i]|=bit;
      state.money+=bit;
      update(bit===1 ? "To je příjemné! +1 mince" : "Mňam! +2 mince");
    }
    const animal=button(pet,"",() => help(1),"");
    icon(animal,4+i);
    element(animal,"span",name);
    element(animal,"span",care&1 ? "♥ Pohlazeno" : "Pohladit");
    let start;
    animal.onpointerdown=e => {
      start=[e.clientX,e.clientY];
      animal.setPointerCapture(e.pointerId);
    };
    animal.onpointercancel=animal.onlostpointercapture=() => start=null;
    animal.onpointermove=e => {
      if(start && !(care&1) && Math.hypot(e.clientX-start[0],e.clientY-start[1])>28) {
        start=null;
        help(1);
      }
    };
    const feed=button(pet,care&2 ? "Nakrmeno ✓" : state.food ? "Nakrm mě" : "Koupit jídlo",() => help(2));
    feed.disabled=Boolean(care&2);
  });
  if(state.leaves) {
    button(paper,"🍂 Uklidit listí ("+state.leaves+")",() => {
      state.leaves--;
      state.money++;
      update("Čistší park! +1 mince");
    });
  } else {
    button(paper,"Další směna",() => {
      state.leaves=3;
      state.care=[0,0];
      update("Čeká tě další den v parku.");
    });
  }
}
function garden(){
  element(paper,"h2","Zahrada");
  element(paper,"div",["🪴","🌱","🌿","🌷","🌻"][state.growth],"big");
  element(paper,"p","Květiny v košíku · "+state.flowers);
  button(paper,["Zasadit semínko","Zalít","Přihnojit","Znovu zalít","Sklidit slunečnici"][state.growth],()=>{
    if(++state.growth===5) {
      state.growth=0;state.flowers++;
      notify("Slunečnice je v košíku!");
    }
    save();render();
  });
  const pair=element(paper,"div","","pair");
  button(pair,"Vyzdobit domeček",()=>show(6),"");
  button(pair,"Prodávat",()=>show(1),"");
}
function home(){
  element(paper,"h2","Můj domeček");
  const room=element(paper,"div","","room");
  if(state.floor){
    const rug=element(room,"canvas","","carpet");
    rug.width=440;rug.height=320;
    const c=rug.getContext("2d");
    c.translate(220,160);
    paintRug(c,state.floor-1);
    rug.setAttribute("aria-label",rugName(state.floor-1));
  }
  if(state.vase)element(room,"span","🌻","vase");
  const controls=element(paper,"div","","decor");
  button(controls,"Vyzdobit domeček",()=>{
    controls.replaceChildren();
    if(state.floor) button(controls,"Srolovat koberec",()=>{
      state.rugs[state.floor-1]++;state.floor=0;update("Koberec je zpátky v košíku.");
    });
    state.rugs.forEach((amount,i)=>{
      if(amount) button(controls,"Položit · "+rugName(i),()=>{
        if(state.floor)state.rugs[state.floor-1]++;
        state.rugs[i]--;state.floor=i+1;update("Koberec je na místě.");
      });
    });
    if(!state.floor && !state.rugs.some(Boolean))button(controls,"Do dílny pro koberec",()=>show(0));
    if(state.vase || state.flowers)button(controls,state.vase?"Uklidit květinu":"Umístit květinu",()=>{
      state.flowers+=state.vase?1:-1;state.vase=!state.vase;save();render();
    });
    else button(controls,"Vypěstovat květinu",()=>show(5));
    controls.lastChild.scrollIntoView({block:"nearest"});
  });
}
const jobs=[
  ["Pekař","mouka","těsto","chléb"],["Cukrář","korpus","krém","dort"],["Kuchař","zelenina","hrnec","polévka"],
  ["Pizzař","těsto","rajčata","pizza"],["Číšník","objednávka","tác","účet"],["Barista","zrnka","mlýnek","espresso"],
  ["Včelař","úl","plást","med"],["Sadař","strom","jablka","mošt"],["Farmář","pole","obilí","sklizeň"],
  ["Mlynář","obilí","mlýn","mouka"],["Rybář","prut","návnada","úlovek"],["Květinář","růže","stuha","kytice"],
  ["Truhlář","prkno","hoblík","stůl"],["Hrnčíř","hlína","kruh","váza"],["Švec","kůže","nit","boty"],
  ["Krejčí","látka","nůžky","kabát"],["Zlatník","zlato","drahokam","prsten"],["Sklář","písek","pec","sklenice"],
  ["Zedník","cihly","malta","zeď"],["Architekt","náčrt","plán","dům"],["Malíř","plátno","štětec","obraz"],
  ["Sochař","kámen","dláto","socha"],["Fotograf","fotoaparát","úsměv","fotka"],["Spisovatel","nápad","rukopis","kniha"],
  ["Novinář","rozhovor","článek","noviny"],["Knihovník","kniha","štítek","police"],["Hudebník","noty","housle","koncert"],
  ["Zpěvák","text","mikrofon","píseň"],["Herec","scénář","kostým","jeviště"],["Režisér","scénář","kamera","film"],
  ["Kadeřník","šampon","hřeben","účes"],["Veterinář","štěně","vyšetření","léčba"],["Lékař","pacient","prohlídka","recept"],
  ["Zubař","zrcátko","zub","plomba"],["Lékárník","recept","lék","pacient"],["Hasič","siréna","hadice","voda"],
  ["Pošťák","dopis","známka","schránka"],["Kurýr","balík","adresa","doručení"],["Řidič","klíče","auto","cíl"],
  ["Pilot","letiště","letadlo","vzlet"],["Kapitán","loď","kompas","přístav"],["Strojvedoucí","nástupiště","vlak","stanice"],
  ["Kosmonaut","skafandr","raketa","vesmír"],["Astronom","dalekohled","hvězdy","souhvězdí"],["Geolog","skála","vzorek","minerál"],
  ["Archeolog","vykopávky","štěteček","nález"],["Programátor","návrh","kód","hra"],["Mechanik","kolo","pumpička","jízda"],
  ["Zahradník","semínko","voda","květina"],["Lesník","sazenice","strom","les"],["Uklízeč","kbelík","mop","čistota"]
];
function professions(){
  element(paper,"h2","Povolání");
  element(paper,"p","Vyber si práci");
  const live=element(paper,"div","","jobs");
  for(const [name,id] of [["Pletení",0],["Obchodování",1],["Péče v parku",3],["Safari",4],["Pěstování",5]])
    button(live,name,()=>show(id));
  element(paper,"h3","Paměťové směny · hotovo "+state.shifts);
  const grid=element(paper,"div","","jobs");
  for(const job of jobs)button(grid,job[0],()=>startJob(job),"");
}
function startJob([name,...order]){
  paper.replaceChildren();
  paper.scrollTop=0;
  element(paper,"h2",name);
  element(paper,"p","Zapamatuj si pořadí a pak vyber správná slova.");
  element(paper,"h3",order.join(" → "));
  button(paper,"Začít směnu",()=>{
    paper.replaceChildren();
    element(paper,"h2",name);
    const status=element(paper,"p","Co patří na první místo?");
    let step=0;
    const choices=element(paper,"div","","jobs");
    const words=new Set(order);
    const start=Math.floor(Math.random()*jobs.length);
    for(let i=0;words.size<6 && i<jobs.length;i++)words.add(jobs[(start+i)%jobs.length][1]);
    const pool=Array.from(words);
    while(pool.length){
      const word=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
      const pick=button(choices,word,()=>{
        if(word!==order[step])return notify("Zkus jiné slovo.");
        pick.disabled=true;
        status.textContent=order.slice(0,++step).join(" → ");
        if(step===3){
          state.money+=5;state.shifts++;
          update("Směna hotová! +5 mincí");
          paper.scrollTop=0;
        }
      });
    }
    button(paper,"Znovu ukázat pořadí",()=>startJob([name,...order]),"");
  });
}
render();
