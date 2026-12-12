"use strict";

const $ = selector => document.querySelector(selector);
const yarns = [
  {name:"Jahodová", price:3, sale:8, colors:["#942f28","#ed594a","#ff9c81"]},
  {name:"Mátová", price:10, sale:19, colors:["#186159","#40b8a7","#97e7ce"]},
  {name:"Levandulová", price:22, sale:38, colors:["#653987","#a572cf","#e0b0ff"]}
];
const key = "povolani:hra1";
const initial = {money:5, food:2, yarn:0, stitches:0, stock:[0,0,0], customer:0, care:[0,0], leaves:3};
const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 999999;
const between = (n,max) => count(n) && n <= max;
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(key));
    if (s && Object.keys(s).length === Object.keys(initial).length &&
        count(s.money) && count(s.food) && between(s.customer,1) &&
        Array.isArray(s.stock) && s.stock.length === 3 && s.stock.every(count) &&
        Array.isArray(s.care) && s.care.length === 2 && s.care.every(n => between(n,3)) &&
        between(s.leaves,3) && between(s.stitches,36) &&
        (s.yarn === null ? s.stitches === 0 : between(s.yarn,2))) return s;
  } catch { /* Bez úložiště lze hrát do zavření stránky. */ }
  return initial;
}
const state = load();
let page = 0, timer, drag = null;
const canvas = $("canvas"), ctx = canvas.getContext("2d");
const paper = $("#paper");
const names = ["Pletení","Stánek","Obchod","Park"];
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
  drag = null;
  page = index;
  $("#toast").hidden = true;
  render();
  paper.scrollTop = 0;
}
names.forEach((name,index) => {
  const tab = button($("nav"),"",() => show(index),"");
  icon(tab,index);
  element(tab,"span",name);
});
function render() {
  $("#money").textContent = state.money;
  $("#food").textContent = state.food;
  Array.from($("nav").children).forEach((tab,i) => {
    if (i === page) tab.setAttribute("aria-current","page");
    else tab.removeAttribute("aria-current");
  });
  const working = page === 0 && state.yarn !== null;
  $("#work").hidden = !working;
  paper.hidden = working;
  paper.replaceChildren();
  if (working) workshop();
  else if (page === 1) stall();
  else if (page === 3) park();
  else shop();
}
function update(message) {
  save();
  render();
  notify(message);
}

// Šest ok v řadě, střídavě zleva a zprava.
const row = () => Math.floor(state.stitches / 6);
const column = () => row()%2 ? 5-state.stitches%6 : state.stitches%6;
const center = i => 225 + i*70;
function workshop() {
  const done = state.stitches === 36;
  $("#title").textContent = yarns[state.yarn].name+" šála";
  $("progress").value = state.stitches;
  $("#rows").textContent = row()+" / 6 řad";
  const hint = $("#hint");
  hint.replaceChildren();
  if (done) {
    button(hint,"Odnést šálu na stánek →",() => {
      state.stock[state.yarn]++;
      state.yarn = null;
      state.stitches = 0;
      save();
      show(1);
    });
  } else {
    element(hint,"span",row()%2 ? "← Táhni přes oka doleva" : "Táhni přes oka doprava →","tip");
  }
  draw();
}

function line(path,color,width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
}
function thread(path,colors,width) {
  line(path,colors[0],width);
  line(path,colors[1],width*.8);
  ctx.save();
  ctx.translate(-width*.09,-width*.15);
  line(path,colors[2],width*.29);
  ctx.restore();
}
function draw() {
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,800,320);
  ctx.lineCap = ctx.lineJoin = "round";
  const colors = yarns[state.yarn].colors;
  const cream = ["#b46c37","#ffdd99","#fff7d4"];
  const finished = row() === 6;
  const x = center(column());
  const height = 60+row()*18;
  ctx.save();
  ctx.shadowColor = "#6b33167a";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = colors[0];
  ctx.fillRect(191,115,418,height);
  if (!finished) {
    thread("M-12 180 C94 214 36 96 114 154 S61 240 90 181 Q115 132 202 137",colors,10);
    thread("M104 108 H694",["#79361d","#dc883e","#ffdd91"],20);
    ctx.beginPath();
    ctx.arc(99,108,19,0,Math.PI*2);
    ctx.fillStyle="#a44b25";
    ctx.fill();
    line("M89 102 Q96 91 105 99","#ffc171",6);
  }
  ctx.restore();
  for(let i=0;i<18;i++) {
    const cx=201.5+i*23.35;
    for(let j=0;j<height/18;j++) {
      const cy=115+height-j*18;
      const palette = j === 1 || (j === 5 && i%3===1) ? cream : colors;
      thread("M"+(cx-7)+" "+(cy-15)+" q0 8 7 15 q7 -7 7 -15",palette,12);
    }
  }
  if(finished) return;
  for(let i=0;i<6;i++) {
    const cx=center(i);
    const knitted = row()%2 ? i>column() : i<column();
    const loop="M"+(cx-15)+" 129 C"+(cx-55)+" 37 "+(cx+55)+" 37 "+(cx+15)+" 129";
    if(i===column()) line(loop,"#fff9ce",34);
    thread(loop,knitted ? cream : colors,22);
  }
  line("M"+x+" 9 v26 m-13 -13 l13 13 13 -13","#87401f",15);
  line("M"+x+" 9 v26 m-13 -13 l13 13 13 -13","#fff9ce",8);
}

function stitch(event) {
  if (drag !== event.pointerId || state.stitches === 36) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX-rect.left)*800/rect.width;
  const y = (event.clientY-rect.top)*320/rect.height;
  if (y<20 || y>190 || x<155 || x>645) return;
  if (Math.abs(x-center(column())) > 37 && (event.type === "pointerdown" || state.stitches%6 === 0)) return;
  const direction = row()%2 ? -1 : 1;
  if ((x-center(column()))*direction < -35) return;
  do {
    state.stitches++;
    if (state.stitches%6 === 0) {
      drag = null;
      break;
    }
  } while ((x-center(column()))*direction >= -25);
  save();
  workshop();
}
canvas.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  drag = event.pointerId;
  canvas.setPointerCapture(drag);
  stitch(event);
};
canvas.onpointermove = stitch;
function stop() { drag = null; }
canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = stop;
document.addEventListener("visibilitychange",stop);
window.addEventListener("pagehide",stop);
window.addEventListener("resize",stop);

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
  element(paper,"h2",page===0 ? "Vyber klubko na šálu" : "Obchůdek");
  if(state.yarn !== null) {
    element(paper,"p","Nejdřív dokonči šálu a odnes ji na stánek.");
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
  element(paper,"h2","Můj stánek");
  const pair=element(paper,"div","","pair");
  icon(pair,6+state.customer,"portrait");
  element(pair,"p",state.customer ? "Pan Karel by rád šálu na procházku." : "Anička shání šálu pro maminku.");
  if(!state.stock.some(Boolean)) {
    element(paper,"p","Na stánku zatím nemáš žádné šály.");
    button(paper,"Do dílny",() => show(0));
  }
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
render();
