const calm=matchMedia("(prefers-reduced-motion: reduce)");
const finePointer=matchMedia("(hover: hover) and (pointer: fine)");
let M=null;
const ease=[.16,1,.3,1];
async function lib(){
  if(calm.matches) return null;
  if(!M) M=import("../vendor/motion.js").catch(()=>null);
  return M;
}
// --- aparición al entrar en pantalla (tarjetas, cifras, bloques) ---
const REVEAL=".car, .gs-cell, .tl-dec, .ch, .rare-card, .st-card, .gm-start, .gm-board, .mk-card, .home-sec, .podium .pod";
let pending=new Set(), raf=0;
function queue(root){
  const typing=/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||"");
  (root.matches&&root.matches(REVEAL)?[root]:[]).concat([...(root.querySelectorAll?root.querySelectorAll(REVEAL):[])])
    .forEach(el=>{ if(!el.__rv){ el.__rv=1; if(!typing) pending.add(el); } });
  if(!raf) raf=requestAnimationFrame(flush);
}
async function flush(){
  raf=0; const m=await lib(); if(!m){ pending.clear(); return; }
  const els=[...pending]; pending.clear();
  const vh=innerHeight;
  // lo que ya está a la vista se queda quieto (nada parpadea al abrir); lo de abajo aparece cuando llegas
  const now=els.filter(el=>{ const r=el.getBoundingClientRect(); return r.top<vh&&r.bottom>0; });
  const later=els.filter(el=>!now.includes(el));
  later.forEach(el=>{ el.style.opacity="0";
    m.inView(el,()=>{ m.animate(el,{opacity:[0,1],y:[14,0]},{type:"spring",bounce:0,duration:.35}).then(()=>{ el.style.transform=""; }); },{margin:"0px 0px -8% 0px"}); });
  els.forEach(el=>{ if(el.classList.contains("gs-cell")) countUp(m,el); });
}
// --- cifras que cuentan (Coches, Valor, Promedio…) ---
function countUp(m,cell){
  const v=cell.querySelector(".gs-v"); if(!v||v.__cnt) return; v.__cnt=1;
  const txt=v.textContent, num=txt.match(/[\d.,]+/); if(!num) return;
  const raw=num[0], dec=(raw.split(".")[1]||"").length, target=parseFloat(raw.replace(/,/g,""));
  if(!isFinite(target)||target===0) return;
  const fmt=x=>txt.replace(raw, dec?x.toFixed(dec):Math.round(x).toLocaleString("en-US"));
  m.inView(cell,()=>{ m.animate(0,target,{duration:1.1,ease,onUpdate:x=>{ v.textContent=fmt(x); }}).then(()=>{ v.textContent=txt; }); });
}
// --- cambio de pestaña ---
window.ccMotion={
  async tab(el){ const m=await lib(); if(m&&el) m.animate(el,{opacity:[.4,1],y:[6,0]},{type:"spring",bounce:0,duration:.18}); },
};
// --- ventanas (modales y buscador) ---
async function popIn(el){ const m=await lib(); if(m&&el) m.animate(el,{opacity:[0,1],scale:[.97,1],y:[12,0]},{duration:.4,ease}); }
// --- inclinación suave de tarjetas con el mouse ---
function tilt(e){
  if(!finePointer.matches||calm.matches) return;
  const ph=e.target.closest&&e.target.closest(".car .ph, .gm-offer .ph, .gm-vs-card .ph, .sb-ph");
  document.querySelectorAll(".tilting").forEach(x=>{ if(x!==ph){ x.classList.remove("tilting"); x.style.transform=""; } });
  if(!ph) return;
  const r=ph.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
  ph.classList.add("tilting");
  ph.style.transform=`perspective(900px) rotateX(${(-y*4).toFixed(2)}deg) rotateY(${(x*5).toFixed(2)}deg)`;
  ph.style.setProperty("--gx",(x*100+50).toFixed(1)+"%"); ph.style.setProperty("--gy",(y*100+50).toFixed(1)+"%");
}
document.addEventListener("pointermove",tilt,{passive:true});
document.addEventListener("pointerleave",()=>document.querySelectorAll(".tilting").forEach(x=>{ x.classList.remove("tilting"); x.style.transform=""; }));
// --- observa lo que se va dibujando ---
const mo=new MutationObserver(muts=>{
  for(const mu of muts){
    if(mu.type==="attributes") continue;
    mu.addedNodes.forEach(n=>{ if(n.nodeType===1) queue(n); });
  }
});
function start(){
  if(calm.matches) return;
  mo.observe(document.getElementById("main")||document.body,{childList:true,subtree:true});
  document.querySelectorAll(".scrim").forEach(s=>mo.observe(s,{attributes:true,attributeFilter:["class"]}));
  queue(document.getElementById("main")||document.body);
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();
