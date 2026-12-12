"use strict";

// Index zero is reserved for the original continuous outline.
const designs=[
  {name:"Květinový koberec"},
  {name:"Vlčí mák",petals:4,fill:"#ff7252",edge:"#981f3e",heart:"#533049",width:64},
  {name:"Kopretina",petals:6,fill:"#fffbe2",edge:"#ca7246",heart:"#ffbc28",width:39},
  {name:"Slunečnice",petals:8,fill:"#ffcc32",edge:"#aa481e",heart:"#864326",width:31}
];
const rugSlots=designs.length*3;
function validFlower(s){
  if(!between(s.design,designs.length-1))return false;
  if(!s.design)return s.pieces===0;
  const full=(1<<(designs[s.design].petals+1))-1;
  return s.rug && s.yarn!==null && between(s.pieces,full) &&
    s.stitches===(s.pieces===full?36:0);
}
function rugName(i){
  return designs[Math.floor(i/3)].name+" · "+yarns[i%3].name.toLowerCase()+" příze";
}
function shape(design,part){
  const flower=designs[design];
  const center=part===flower.petals;
  const points=[];
  for(let i=0;i<=36;i++){
    const t=i*Math.PI/18;
    if(center)points.push([34*Math.sin(t),-34*Math.cos(t)]);
    else {
      const c=Math.cos(t);
      let w=flower.width*(1-.35*c);
      if(design===3)w*=1-.56*c*c;
      const y=-73+56*c+(design===1?10*Math.exp(-10*(c+1)):0);
      points.push([w*Math.sin(t),y]);
    }
  }
  return points;
}
function templatePath(design,part){
  const flower=designs[design];
  const center=part===flower.petals;
  const angle=center?0:(part%2 ? -.38:.38);
  const scale=center?3:1.88;
  return shape(design,part).map(([x,y])=>{
    if(!center)y+=73;
    return [203+scale*(x*Math.cos(angle)-y*Math.sin(angle)),
            160+scale*(x*Math.sin(angle)+y*Math.cos(angle))];
  });
}
function pathOn(c,points){
  c.beginPath();
  points.forEach(([x,y])=>c.lineTo(x,y));
  c.closePath();
}
function paintPiece(c,design,part,complete,selected){
  const flower=designs[design],center=part===flower.petals;
  c.save();
  if(!center)c.rotate(part*2*Math.PI/flower.petals);
  const points=shape(design,part);
  pathOn(c,points);
  c.fillStyle=complete?(center?flower.heart:flower.fill):(selected?"#ffe09a91":"#fff7dd33");
  c.fill();
  c.strokeStyle=complete?flower.edge:selected?"#fffde1":"#ffe6c5a6";
  c.lineWidth=selected?5:3;
  c.setLineDash(complete?[]:[6,5]);
  c.stroke();
  if(complete){
    c.clip();
    c.strokeStyle="#fff6c780";c.lineWidth=2;
    for(let i=-135;i<36;i+=7){
      c.beginPath();c.moveTo(-76,i);c.quadraticCurveTo(0,i+12,76,i);c.stroke();
    }
    if(center){
      c.fillStyle="#ffe19c";
      for(let j=0;j<12;j++){
        c.beginPath();c.arc(23*Math.sin(j*Math.PI/6),23*Math.cos(j*Math.PI/6),2.6,0,Math.PI*2);c.fill();
      }
    } else {
      c.strokeStyle=flower.edge+"80";c.lineWidth=3;
      c.beginPath();c.moveTo(0,-29);c.quadraticCurveTo(-9,-62,0,-94);c.stroke();
    }
  }
  c.restore();
}
function paintRug(c,slot,mask=-1,selected=-1){
  const design=Math.floor(slot/3);
  const [dark,mid,light]=yarns[slot%3].colors;
  c.save();
  c.lineJoin="round";
  c.fillStyle=dark;
  c.beginPath();c.roundRect(-209,-154,418,308,22);c.fill();
  c.fillStyle=mid;c.beginPath();c.roundRect(-203,-148,406,296,16);c.fill();
  c.strokeStyle=light;c.lineWidth=3;
  for(let y=-135;y<139;y+=10){
    c.beginPath();
    for(let x=-183;x<=183;x+=12){
      c.moveTo(x-4,y-3);c.lineTo(x,y+3);c.lineTo(x+4,y-3);
    }
    c.stroke();
  }
  c.strokeStyle="#fff1ba";c.lineWidth=4;c.setLineDash([9,6]);
  c.strokeRect(-193,-139,386,278);c.setLineDash([]);
  for(const s of [-1,1]){
    for(let j=-129;j<=129;j+=10){
      c.beginPath();c.moveTo(s*208,j);c.lineTo(s*219,j+2);c.stroke();
    }
  }
  if(design){
    for(let i=0;i<=designs[design].petals;i++)
      paintPiece(c,design,i,Boolean(mask & (1<<i)),selected===i);
  } else {
    pathOn(c,pattern(true).map(([x,y])=>[x-400,y-160]));
    c.lineWidth=10;c.stroke();
  }
  c.restore();
}
function chooseTemplate(){
  stop();
  const paper=$("#paper");
  $("#work").hidden=true;
  paper.hidden=false;
  paper.replaceChildren();
  element(paper,"h2","Vyber šablonu koberce");
  const cards=element(paper,"div","","templates");
  designs.forEach((flower,i)=>{
    if(!i)return;
    const card=button(cards,"",()=>{
      state.design=i;state.rug=true;state.pieces=0;selectedPiece=0;
      save();render();
    },"");
    const swatch=element(card,"canvas");
    swatch.width=440;swatch.height=320;
    const c=swatch.getContext("2d");
    c.translate(220,160);paintRug(c,i*3+state.yarn);
    element(card,"b",flower.name);
    element(card,"small",flower.petals+" + střed");
  });
  button(paper,"Plést šálu",()=>{state.rug=false;state.design=0;save();render();});
}
let selectedPiece=0;
function activePiece(){
  if(state.pieces & (1<<selectedPiece) || selectedPiece>designs[state.design].petals){
    selectedPiece=0;
    while(state.pieces & (1<<selectedPiece))selectedPiece++;
  }
  return selectedPiece;
}
function flowerBoard(){
  const finished=state.stitches===36;
  const slot=state.design*3+state.yarn;
  ctx.save();
  if(!finished){
    ctx.fillStyle="#fff3cd";ctx.strokeStyle="#8d4a25";ctx.lineWidth=5;
    ctx.beginPath();ctx.roundRect(31,8,344,304,24);ctx.fill();ctx.stroke();
    ctx.strokeStyle="#e9c997";ctx.lineWidth=1;
    for(let i=54;i<364;i+=22){
      ctx.beginPath();ctx.moveTo(i,23);ctx.lineTo(i,297);ctx.stroke();
    }
    for(let j=28;j<302;j+=22){
      ctx.beginPath();ctx.moveTo(44,j);ctx.lineTo(362,j);ctx.stroke();
    }
    pathOn(ctx,currentPattern());ctx.fillStyle=designs[state.design].fill+"60";ctx.fill();
  }
  ctx.translate(finished?400:588,160);
  if(!finished)ctx.scale(.93,.93);
  paintRug(ctx,slot,state.pieces,finished?-1:activePiece());
  ctx.restore();
}
function selectPiece([x,y]){
  const flower=designs[state.design];
  const dx=(x-588)/.93,dy=(y-160)/.93;
  const radius=Math.hypot(dx,dy);
  if(radius>142)return;
  const i=radius<35?flower.petals:
    (Math.round(Math.atan2(dx,-dy)*flower.petals/(Math.PI*2))+flower.petals)%flower.petals;
  if(state.pieces & (1<<i))return notify("Tahle část už je hotová.");
  selectedPiece=i;
  workshop();
}
function flowerProgress(){
  const n=state.pieces.toString(2).replaceAll("0","").length;
  const total=designs[state.design].petals+1;
  $("progress").max=total;
  $("progress").value=n+(drag?.n ?? 0)/36;
  $("#rows").textContent=n+" / "+total;
}
function completeStroke(){
  const part=selectedPiece;
  if(state.design){
    state.pieces|=1<<selectedPiece;
    if(state.pieces===(1<<(designs[state.design].petals+1))-1){
      state.stitches=36;
      notify("Květinový koberec je hotový!");
    }
  } else state.stitches=36;
  drag=null;
  save();workshop();
  if(state.design && !matchMedia("(prefers-reduced-motion: reduce)").matches){
    joinFlower(part);
  }
}

// Carry the completed piece from the guide to its position on the rug.
function joinFlower(part){
  const piece=document.createElement("canvas");
  piece.width=piece.height=600;
  const c=piece.getContext("2d");
  c.translate(300,300);c.scale(2,2);
  paintPiece(c,state.design,part,true,false);
  const r=canvas.getBoundingClientRect();
  const sx=r.width/800,sy=r.height/320;
  const center=part===designs[state.design].petals;
  const angle=center?0:(part%2?-.38:.38)-part*2*Math.PI/designs[state.design].petals;
  const end=state.stitches===36?400:588;
  piece.className="joining";
  piece.style.left=(r.left+end*sx)+"px";
  piece.style.top=(r.top+160*sy)+"px";
  piece.style.width=(300*sx)+"px";
  piece.style.height=(300*sy)+"px";
  document.body.append(piece);
  const start="translate(-50%, -50%) translate("+((203-end)*sx)+"px,0) rotate("+angle+"rad) scale("+(center?3:1.88)+") translateY("+(center?0:73*sy)+"px)";
  const flight=piece.animate([{transform:start},{transform:"translate(-50%,-50%) scale(.94)"}],
    {duration:420,easing:"ease-out"});
  flight.onfinish=flight.oncancel=()=>piece.remove();
}
