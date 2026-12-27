const calm=matchMedia("(prefers-reduced-motion: reduce)");
const small=matchMedia("(max-width: 760px)");
let M=null; const lib=()=>M||(M=import("../vendor/motion.js").catch(()=>null));
lib();
const SPRING={type:"spring",bounce:0,duration:.4};          // por defecto: sin rebote
const FLICK={type:"spring",bounce:.18,duration:.4};         // solo después de un gesto con impulso
// proyección de impulso (la misma función de la guía): a dónde iría lo que lanzaste
const project=(v,d=.998)=>(v/1000)*d/(1-d);
const rubber=(o,dim,c=.55)=>(o*dim*c)/(dim+c*Math.abs(o));
function velocity(hist,now){ if(hist.length<2) return 0; const a=hist[0], b=hist[hist.length-1]; if(now&&now-b.t>80) return 0; const dt=(b.t-a.t)/1000; return dt>0?(b.v-a.v)/dt:0; }   // si te detuviste antes de soltar, no hay impulso

/* ---------- ventanas y hojas ---------- */
let lastPress={x:innerWidth/2,y:innerHeight/2};
document.addEventListener("pointerdown",e=>{ lastPress={x:e.clientX,y:e.clientY}; },true);
const isSheet=()=>small.matches;
function modalOf(s){ return s&&s.querySelector(":scope > .modal, :scope > .qs-box")||s&&s.firstElementChild; }
function setY(modal,scrim,y){ modal.__y=y; modal.style.transform=y?`translateY(${y}px)`:""; const h=modal.offsetHeight||1; scrim.style.setProperty("--dim",String(Math.max(0,1-y/h))); }
async function enter(scrim){
  const modal=modalOf(scrim); if(!modal) return;
  scrim.__open=(scrim.__open||0)+1;
  if(modal.__anim) modal.__anim.stop();
  const m=await lib();
  if(!m||calm.matches){ if(m) m.animate(modal,{opacity:[0,1]},{duration:.18}); return; }
  if(isSheet()){
    const h=modal.offsetHeight||innerHeight; setY(modal,scrim,h);
    modal.__anim=m.animate(h,0,{...SPRING,onUpdate:v=>setY(modal,scrim,v)});
  } else {
    // nace de donde tocaste: el origen de la escala es el punto de la pulsación
    const r=modal.getBoundingClientRect();
    modal.style.transformOrigin=`${lastPress.x-r.left}px ${lastPress.y-r.top}px`;
    scrim.__origin=modal.style.transformOrigin;
    modal.__anim=m.animate(modal,{opacity:[0,1],scale:[.92,1]},{...SPRING,duration:.35});
    m.animate(scrim,{opacity:[0,1]},{duration:.2});
  }
}
// cerrar con el mismo camino por el que entró (hacia abajo, o de regreso al punto de origen)
window.dismissTop=async function(velocityY=0){
  const scrim=[...document.querySelectorAll(".scrim.show")].pop(); if(!scrim){ closeAll(); return; }
  const modal=modalOf(scrim), id=scrim.__open, m=await lib();
  const done=()=>{ if(scrim.__open===id){ closeAll(); } if(modal){ modal.style.transform=""; modal.style.opacity=""; } scrim.style.opacity=""; scrim.style.removeProperty("--dim"); };
  if(!m||!modal){ done(); return; }
  if(modal.__anim) modal.__anim.stop();
  if(calm.matches){ await m.animate(modal,{opacity:0},{duration:.15}); done(); return; }
  if(isSheet()){
    const h=modal.offsetHeight||innerHeight;
    modal.__anim=m.animate(modal.__y||0,h,{...SPRING,duration:.32,velocity:velocityY,onUpdate:v=>setY(modal,scrim,v)});
    await modal.__anim; done();
  } else {
    if(scrim.__origin) modal.style.transformOrigin=scrim.__origin;
    m.animate(scrim,{opacity:0},{duration:.2});
    modal.__anim=m.animate(modal,{opacity:0,scale:.92},{...SPRING,duration:.25}); await modal.__anim; done();
  }
};
new MutationObserver(muts=>muts.forEach(mu=>{ const s=mu.target; const was=(mu.oldValue||"").includes("show"), is=s.classList.contains("show"); if(is&&!was) enter(s); }))
  .observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"],attributeOldValue:true});
// el fondo, Esc y las × cierran con animación
document.addEventListener("click",e=>{ if(e.target.classList&&e.target.classList.contains("scrim")&&e.target.classList.contains("show")){ e.stopImmediatePropagation(); dismissTop(); } },true);
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&document.querySelector(".scrim.show")&&!document.body.classList.contains("pm-open")){ e.stopImmediatePropagation(); dismissTop(); } },true);

/* arrastrar la hoja: 1:1 con el dedo, resistencia al subir, impulso al soltar */
let drag=null;
document.addEventListener("pointerdown",e=>{
  if(!isSheet()) return;
  const modal=e.target.closest(".scrim.show > .modal"); if(!modal) return;
  const r=modal.getBoundingClientRect();
  if(!(e.target.closest(".mh")||e.clientY-r.top<26)||e.target.closest("button,a,input,select,textarea")) return;
  if(modal.__anim) modal.__anim.stop();
  drag={modal,scrim:modal.parentElement,y0:e.clientY-(modal.__y||0),id:e.pointerId,hist:[{t:e.timeStamp,v:modal.__y||0}],h:modal.offsetHeight};
  modal.setPointerCapture(e.pointerId);
});
document.addEventListener("pointermove",e=>{
  if(!drag||e.pointerId!==drag.id) return;
  let y=e.clientY-drag.y0; if(y<0) y=rubber(y,drag.h);
  setY(drag.modal,drag.scrim,y);
  drag.hist.push({t:e.timeStamp,v:y}); while(drag.hist.length>2&&e.timeStamp-drag.hist[0].t>100) drag.hist.shift();
});
async function endDrag(e){
  if(!drag||e.pointerId!==drag.id) return;
  const d=drag; drag=null;
  const v=velocity(d.hist,e.timeStamp), y=d.modal.__y||0, landing=y+project(v);
  if(landing>d.h*.45&&v>-50){ dismissTop(v); return; }
  const m=await lib(); if(!m){ setY(d.modal,d.scrim,0); return; }
  d.modal.__anim=m.animate(y,0,{...(Math.abs(v)>300?FLICK:SPRING),velocity:v,onUpdate:x=>setY(d.modal,d.scrim,x)});
}
document.addEventListener("pointerup",endDrag); document.addEventListener("pointercancel",endDrag);

/* ---------- galería del detalle: deslizar con el dedo ---------- */
let sw=null;
document.addEventListener("pointerdown",e=>{
  const img=e.target.closest&&e.target.closest("#detailMainImg"); if(!img||e.pointerType==="mouse"&&e.button!==0) return;
  if(typeof detailImgs==="undefined"||detailImgs.length<2) return;
  sw={img,x0:e.clientX,y0:e.clientY,id:e.pointerId,lock:null,hist:[{t:e.timeStamp,v:0}],w:img.offsetWidth};
});
document.addEventListener("pointermove",e=>{
  if(!sw||e.pointerId!==sw.id) return;
  const dx=e.clientX-sw.x0, dy=e.clientY-sw.y0;
  if(!sw.lock){ if(Math.hypot(dx,dy)<8) return; sw.lock=Math.abs(dx)>Math.abs(dy)?"x":"y"; if(sw.lock==="x") sw.img.setPointerCapture(e.pointerId); }
  if(sw.lock!=="x") return;
  sw.img.style.transform=`translateX(${dx}px)`; sw.dx=dx;
  sw.hist.push({t:e.timeStamp,v:dx}); while(sw.hist.length>2&&e.timeStamp-sw.hist[0].t>100) sw.hist.shift();
});
async function endSwipe(e){
  if(!sw||e.pointerId!==sw.id) return;
  const s=sw; sw=null; if(s.lock!=="x"){ s.img.style.transform=""; return; }
  const m=await lib(), v=velocity(s.hist,e.timeStamp), dx=s.dx||0, landing=dx+project(v,.99);
  const run=(from,to,opt)=>m?m.animate(from,to,{...opt,onUpdate:x=>{ s.img.style.transform=`translateX(${x}px)`; }}):Promise.resolve(s.img.style.transform="");
  if(Math.abs(landing)>s.w*.25){
    const dir=landing<0?1:-1;
    if(m&&!calm.matches) await run(dx,-dir*s.w,{...SPRING,duration:.25,velocity:v});
    detailImg(dir);
    if(m&&!calm.matches) await run(dir*s.w*.35,0,{...SPRING,duration:.35}); else s.img.style.transform="";
  } else await run(dx,0,{...(Math.abs(v)>300?FLICK:SPRING),velocity:v});
}
document.addEventListener("pointerup",endSwipe); document.addEventListener("pointercancel",endSwipe);

/* ---------- barra de pestañas y hoja "Más" ---------- */
const MORE=["irl","market","battle","historia","discover"];
function syncTabbar(){
  const cur=document.querySelector("#tabs button.on")?.dataset.tab||"home";
  document.querySelectorAll("#tabbar button").forEach(b=>b.classList.toggle("on",b.dataset.tab?b.dataset.tab===cur:MORE.includes(cur)));
  document.querySelectorAll("#moreModal [data-go]").forEach(b=>b.classList.toggle("on",b.dataset.go===cur));
}
document.getElementById("tabbar").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.hasAttribute("data-more")){ const th=document.getElementById("moreThemes"), src=document.getElementById("themes"); if(th&&src) th.innerHTML=src.innerHTML, th.querySelectorAll("button").forEach((x,i)=>x.onclick=()=>{ src.querySelectorAll("button")[i]?.click(); dismissTop(); }); document.getElementById("moreScrim").classList.add("show"); return; }
  showTab(b.dataset.tab);
});
document.getElementById("moreModal").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(!b) return; closeAll(); showTab(b.dataset.go); });
new MutationObserver(syncTabbar).observe(document.getElementById("tabs"),{subtree:true,attributes:true,attributeFilter:["class"]});
syncTabbar();

/* ---------- cabecera viva: el desvanecido aparece solo cuando hay contenido debajo ---------- */
const hdr=document.querySelector("header.top");
const onScroll=()=>hdr&&hdr.classList.toggle("scrolled",scrollY>4);
addEventListener("scroll",onScroll,{passive:true}); onScroll();

/* ---------- garage: lo avanzado en "Más" ---------- */
(function(){
  const add=document.getElementById("addBtn"); if(!add) return;
  const d=document.createElement("details"); d.className="tb-more";
  d.innerHTML=`<summary class="btn ghost sm">Más</summary><div class="tb-menu" role="menu"></div>`;
  const menu=d.querySelector(".tb-menu");
  ["importBtn","exportBtn","backupBtn","catBtn","printBtn"].forEach(id=>{ const b=document.getElementById(id); if(b){ b.setAttribute("role","menuitem"); menu.appendChild(b); } });
  add.parentNode.insertBefore(d,add);
  menu.addEventListener("click",()=>d.removeAttribute("open"));
  document.addEventListener("click",e=>{ if(d.open&&!d.contains(e.target)) d.removeAttribute("open"); });
})();
