/* ======================================================================
   ORDEN — dónde se ve el clasificador (js/clasificador.js):
     formulario   dice qué generación es, con qué nombre se guarda, y pregunta si hay duda
     garage       "3 coches se pueden ordenar": lista de cambios para aprobar
     catálogo     lo mismo para quien administra, y junta los repetidos en una sola ficha
   ====================================================================== */
let nombreLibre=false, editOriginal="";
const qkCoche=()=>({brand:$("#f-brand")?.value.trim()||"",name:$("#f-name")?.value.trim()||"",year:$("#f-year")?.value.trim()||"",color:(editSpecs.find(s=>s.color)||{}).color||""});
function ordenInit(c){ nombreLibre=!!c; editOriginal=c?[c.brand,c.name,c.year].join("|"):""; qkGen(); }
const ordenBtn=(o,i)=>`<button type="button" class="btn sm" onclick="ordenElige(${i})">${esc(o.nombre)}<small>${o.anios}</small></button>`;
let ordenOps=[];
function qkGen(){
  const box=$("#genBox"); if(!box) return; const c=qkCoche(), k=c.name?gen(c):null;
  box.hidden=!k; if(!k) return;
  const y=+c.year||0, o=ordenarNombre(c), cambia=o.brand!==c.brand||o.name!==c.name;
  ordenOps=k.opciones.filter(x=>k.certeza!=="choque"||(y>=x.desde&&y<=x.hasta));
  if(k.certeza==="alta"||k.certeza==="media") box.innerHTML=`<p><b>${esc(k.marca+" "+k.categoria)}</b>${k.gen?` <span>${k.gen.anios}</span>`:""}</p>${k.gen&&k.gen.nota?`<p class="nota">${esc(k.gen.nota)}</p>`:""}
    ${k.aviso?`<p>${esc(k.aviso)}</p>`:""}
    ${cambia?(nombreLibre?`<p>Nombre sugerido: <b>${esc(o.brand+" "+o.name)}</b> <button type="button" class="lk" onclick="ordenUsar()">Usar</button></p>`:`<p>Se guardará como <b>${esc(o.brand+" "+o.name)}</b> <button type="button" class="lk" onclick="nombreLibre=true;qkGen()">Dejarlo así en mi garage</button></p>`):""}
    ${ordenOps.length?`<div class="gen-ops"><span>${k.certeza==="media"&&y?"Año de cambio. ¿O es?":"¿O es?"}</span>${ordenOps.map(ordenBtn).join("")}</div>`:""}`;
  else if(k.certeza==="choque") box.innerHTML=`<p><b>Revisa el año o la generación</b></p><p>${esc(k.aviso)}</p>${ordenOps.length?`<div class="gen-ops"><span>Por el año sería</span>${ordenOps.map(ordenBtn).join("")}</div>`:""}`;
  else box.innerHTML=`<p><b>${y?"¿Cuál es?":"¿De qué generación es?"}</b> <span>${y?"Ese año hubo más de uno":"Escribe el año o elige"}</span></p><div class="gen-ops">${ordenOps.map(ordenBtn).join("")}</div>
    ${ordenOps.some(x=>x.nota)?`<ul>${ordenOps.filter(x=>x.nota).map(x=>`<li><b>${esc(x.codigo)}</b> <span class="nota">${esc(x.nota)}</span></li>`).join("")}</ul>`:""}`;
}
function ordenElige(i){ const o=ordenOps[i]; if(!o) return; $("#f-name").value=o.nombre; if(o.desde===o.hasta&&!$("#f-year").value) $("#f-year").value=o.desde; nombreLibre=false; autoEditTags(); runCarSuggest(); qkCampos(); }
function ordenUsar(){ const o=ordenarNombre(qkCoche()); $("#f-brand").value=o.brand; $("#f-name").value=o.name; qkCampos(); }
/* al guardar: nombre ordenado (si no pediste dejar el tuyo) y colores con su nombre de fábrica ("Rossa Corsa" → Rosso Corsa) */
function ordenAlGuardar(esNuevo){
  if(!nombreLibre){ const c=qkCoche(), o=ordenarNombre(c); if(o.brand&&o.name){ $("#f-brand").value=o.brand; $("#f-name").value=o.name; } }
  if(esNuevo) editSpecs.forEach(s=>{ const k=s.color&&colorOficial($("#f-brand").value,s.color); if(k&&k.oficial) s.color=k.nombre; });
}

/* ---- garage y catálogo que ya existen ---- */
let ordenLista=[], ordenModo="";
const ordenCambios=lista=>lista.map(c=>{ const o=ordenarNombre(c), k=o.k; return {c,o,k,cambia:o.brand!==(c.brand||"")||o.name!==(c.name||""),duda:!!k&&(k.certeza==="choque")}; }).filter(x=>x.cambia||x.duda);
const ordenFirma=l=>l.map(x=>x.c.id||x.c.key).sort().join();
function ordenAviso(){
  if(readOnly||viewing||!cars.length) return "";
  const l=ordenCambios(cars); if(!l.length) return ""; try{ if(localStorage.getItem("orden-visto")===ordenFirma(l)) return ""; }catch(e){}
  const x=l.find(x=>x.cambia)||l[0];
  return `<div class="orden-bar" role="status"><span><b>${!x.cambia?(l.length===1?"Revisa 1 coche":`Revisa ${l.length} coches`):l.length===1?"1 coche se puede ordenar":l.length+" coches se pueden ordenar"}</b> ${x.cambia?esc((x.c.name||"")+" → "+x.o.name):esc(x.k.aviso)}</span><button class="btn sm primary" onclick="ordenAbrir('garage')">Revisar</button><button class="btn sm ghost" onclick="ordenLuego()">Ahora no</button></div>`;
}
function ordenLuego(){ try{ localStorage.setItem("orden-visto",ordenFirma(ordenCambios(cars))); }catch(e){} renderGarage(); }
async function ordenAbrir(modo){
  ordenModo=modo; const cat=modo==="catalogo";
  if(cat&&!isAdmin()) return; if(cat) await loadCatalogIndex();
  ordenLista=ordenCambios(cat?qsCat||[]:cars).map(x=>({...x,tipo:x.cambia?"nombre":"duda"}));
  if(cat){ const g=new Map(); (qsCat||[]).forEach(e=>{ const k=claveCoche(e); if(!g.has(k)) g.set(k,[]); g.get(k).push(e); }); [...g.values()].filter(v=>v.length>1).forEach(v=>ordenLista.unshift({tipo:"junta",v,o:ordenarNombre(v[0])})); }
  const fila=(x,i)=>x.tipo==="duda"?`<div class="orden-f"><span></span><span><b>${esc((x.c.brand+" "+x.c.name).trim())} ${esc(x.c.year||"")}</b><small>${esc(x.k.aviso)}</small></span>${cat?"":`<button class="btn sm" onclick="dismissTop();openEdit('${x.c.id}')">Editar</button>`}</div>`
    :`<label class="orden-f"><input type="checkbox" data-i="${i}" checked><span>${x.tipo==="junta"?`<b>${esc(x.o.brand+" "+x.o.name)}</b><small>Junta ${x.v.length} fichas del mismo coche: ${esc(x.v.map(e=>e.name+" "+e.year).join(", "))}</small>`
      :`<b>${esc(x.o.brand+" "+x.o.name)}</b><small>Antes: ${esc(((x.c.brand||"")+" "+(x.c.name||"")).trim())} ${esc(x.c.year||"")}</small>`}</span></label>`;
  $("#promptModal").innerHTML=`<div class="mh"><h3>${cat?"Ordenar el catálogo":"Ordenar mi garage"}</h3><button class="iconbtn" onclick="dismissTop()" aria-label="Cerrar">×</button></div>
    <div class="mb">${ordenLista.length?`<p class="orden-p">Solo cambia el nombre y la marca. Fotos, notas y calificaciones se quedan igual.</p>${ordenLista.map(fila).join("")}`:`<p class="orden-p">Todo está en orden.</p>`}</div>
    <div class="mf"><button class="btn ghost" onclick="dismissTop()">Cerrar</button>${ordenLista.some(x=>x.tipo!=="duda")?`<button class="btn primary" id="ordenOk" onclick="ordenAplicar()">Aplicar</button>`:""}</div>`;
  $("#promptScrim").classList.add("show");
}
async function ordenAplicar(){
  const sel=[...document.querySelectorAll("#promptModal .orden-f input:checked")].map(i=>ordenLista[+i.dataset.i]); if(!sel.length) return;
  $("#ordenOk").disabled=true; let n=0;
  if(ordenModo==="garage"){
    sel.forEach(x=>{ const c=cars.find(z=>z.id===x.c.id); if(c&&c.name===x.c.name){ c.brand=x.o.brand; c.name=x.o.name; n++; } });
    await saveAll(); renderGarage();
  } else {
    // primero nombres, luego juntar; una ficha repetida solo se borra cuando sus fotos ya quedaron guardadas en la otra
    for(const x of sel.filter(x=>x.tipo==="nombre")){ const {data,error}=await supa.from("catalog").update({brand:x.o.brand,name:x.o.name}).eq("key",x.c.key).select("key"); if(!error&&data?.length) n++; }
    for(const x of sel.filter(x=>x.tipo==="junta")){
      const {data:v}=await supa.from("catalog").select("key,brand,name,year,image,variants").in("key",x.v.map(e=>e.key)); if(!v||v.length<2) continue;
      const [a,...b]=v.sort((p,q)=>(q.variants||[]).length-(p.variants||[]).length), vs=juntaVersiones(v,a), r=await supa.from("catalog").update({brand:x.o.brand,name:x.o.name,variants:vs}).eq("key",a.key).select("key");
      if(r.error||!r.data?.length) continue; await supa.from("catalog").delete().in("key",b.map(e=>e.key)); n++;
    }
    qsCat=null; catIndexP=null; await loadCatalogIndex(); if($("#mk-res")) loadMarket($("#mk-q")?.value||"");
  }
  dismissTop(); toast(n===1?"1 coche ordenado":n+" coches ordenados");
}
/* todas las versiones de varias fichas; cada una recuerda su año si no es el de la ficha.
   Si dos comparten foto son la misma: manda la más completa y se suman las fotos y datos de la otra. */
function juntaVersiones(fichas,principal){
  const out=[], fotos=v=>[...new Set([v.image,...(v.images||[])].filter(Boolean))], peso=v=>fotos(v).length+(v.details?5:0)+(v.title?1:0);
  [principal,...fichas.filter(f=>f!==principal)].forEach(f=>{ const vs=(f.variants||[]).length?f.variants:f.image?[{color:"",image:f.image,images:[f.image],title:"",details:""}]:[];
    vs.forEach(x=>{ const v=v0(x,f), i=out.findIndex(o=>fotos(o).some(u=>fotos(v).includes(u))); if(i<0){ out.push(v); return; }
      const [a,b]=peso(v)>peso(out[i])?[v,out[i]]:[out[i],v]; out[i]={...b,...a,image:a.image||b.image,images:[...new Set([...fotos(a),...fotos(b)])],color:a.color||b.color||"",title:a.title||b.title||"",details:a.details||b.details||""}; if(!a.year) delete out[i].year; }); });
  function v0(v,f){ return v.year||String(f.year||"")===String(principal.year||"")||!f.year?v:{...v,year:f.year}; }
  return out;
}
if(typeof module!=="undefined") module.exports={juntaVersiones};
