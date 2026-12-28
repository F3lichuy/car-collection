/* ======================================================================
   REGISTRO — miles de coches con foto, años y motor (carpeta registro/, armada por mercado/scripts/registro-armar.mjs).
   Datos: Wikidata y DBpedia. Fotos: Wikimedia Commons, con liga a su autor y licencia. Sin foto no hay ficha.
   Nada se descarga hasta que se usa: el índice de marcas, luego solo la marca que se abre.
   ====================================================================== */
const RG_TIPOS=[["","Todo tipo"],["s","De calle"],["c","Prototipos"],["r","Carreras"]], RG_PASO=48;
let rg={q:"",marca:null,era:0,tipo:"",lim:RG_PASO,todas:false}, rgIdx=null, rgFilas=null, rgSeq=0, rgVista=[];
const rgMarcas=new Map(), rgPide=new Map();
const rgJson=u=>{ if(!rgPide.has(u)) rgPide.set(u,fetch("registro/"+u).then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).catch(e=>{ rgPide.delete(u); throw e; })); return rgPide.get(u); };
async function rgCarga(){ if(!rgIdx) rgIdx=await rgJson("indice.json"); if(!rgFilas) rgFilas=await rgJson("buscar.json"); return rgIdx; }
async function rgMarca(s){ if(!rgMarcas.has(s)) rgMarcas.set(s,await rgJson("m/"+s+".json")); return rgMarcas.get(s); }
/* "ab/Foto.jpg" → foto original en Commons; th() la pide ya reducida */
const rgFoto=f=>f?"https://upload.wikimedia.org/wikipedia/commons/"+f[0]+"/"+f.slice(0,3)+encodeURIComponent(f.slice(3)):"";
const rgCredito=f=>"https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(f.slice(3));
const rgAnios=(a,z)=>!a?"":!z?String(a):z===a?String(a):a+"–"+(z>=9999?"hoy":z);
const rgNorm=t=>fzNorm(t);
/* coches que tienen todas las palabras. "911" también encuentra sus generaciones (996, 997…) */
function rgBusca(q,max,filtro){
  // "mustang 1967": los que se hacían ese año. Un año solo ("1967") también es válido como nombre
  const y=String(q).match(/^(.*\S)\s+(1[89]\d\d|20[0-3]\d)$/); if(y){ const n=+y[2], l=rgBusca(y[1],0,r=>(!filtro||filtro(r))&&r[1]&&r[1]<=n&&(r[2]||r[1])>=n); if(l.length) return l.slice(0,max||1e9); }
  const ws=rgNorm(q).split(" ").filter(Boolean), num=/^\d+$/; if(!ws.length||!rgFilas) return [];
  const k=gen({brand:"",name:q})||null, junto=ws.join(""), out=[];
  rgIdx.marcas.forEach((m,i)=>{ const mn=rgNorm(m[0]), fam=k&&k.marca===m[0]?k:null;
    rgFilas[i].forEach((r,j)=>{ if(filtro&&!filtro(r)) return; const n=rgNorm(r[0]), h=" "+mn+" "+n, pega=h.replace(/ /g,"");
      let s=ws.every(w=>h.includes(num.test(w)?" "+w:w))?1:!num.test(junto)&&pega.includes(junto)?1:0;   // "996" no es "1996"
      if(!s&&fam){ const g=gen({brand:m[0],name:r[0],year:r[1]||""}); if(g&&g.familia===fam.familia&&(!fam.gen||g.gen&&g.gen.codigo===fam.gen.codigo)) s=.6; }
      if(!s) return;
      const w=(" "+h+" "); s+=ws.every(x=>w.includes(" "+x+" "))?2:0; if(n===ws.join(" ")||h===" "+ws.join(" ")) s+=3;
      out.push([s+Math.min(m[5],400)/400+1/(j+2),i,j]); }); });
  return out.sort((a,b)=>b[0]-a[0]).slice(0,max||1e9);
}
/* fila completa; si el índice y la marca son de versiones distintas, se busca por nombre */
async function rgFila(i,j){ const m=rgIdx.marcas[i], l=await rgMarca(m[1]), r=rgFilas[i][j]; return {marca:m[0],r:l[j]&&l[j][0]===r[0]?l[j]:l.find(x=>x[0]===r[0])}; }
const rgPasa=r=>{ const e=MK_ERAS[rg.era]||MK_ERAS[0], a=r[1]||0, z=r[2]||a, t=r[3]||""; return (!e[1]||(a&&a<+e[2]&&z>=+e[1]))&&(!rg.tipo||(rg.tipo==="s"?!t:t===rg.tipo)); };

function rgRender(){
  const v=$("#tab-market"); if(!v) return;
  v.innerHTML=`${mkVistas()}
    <div class="toolbar"><input class="ctrl grow" id="rg-q" placeholder="Buscar: 911, Miura, Stratos…" aria-label="Buscar en el registro" value="${esc(rg.q)}" oninput="rgEscribe(this.value)"></div>
    <p class="rg-p" id="rg-n">Cargando…</p>
    <div class="eras rg-f" role="group" aria-label="Tipo">${RG_TIPOS.map(([t,n])=>`<button class="era${t===rg.tipo?" on":""}" aria-pressed="${t===rg.tipo}" onclick="rgPon({tipo:'${t}'})">${n}</button>`).join("")}</div>
    <div class="eras" role="group" aria-label="Época">${MK_ERAS.map((e,i)=>`<button class="era${i===rg.era?" on":""}" aria-pressed="${i===rg.era}" onclick="rgPon({era:${i}})">${e[0]}</button>`).join("")}</div>
    <div id="rg-res" class="grid"></div><div class="mk-more"><button class="btn" id="rg-more" hidden onclick="rg.lim+=RG_PASO;rgPinta()">Cargar más</button></div>
    <p class="rg-p">Datos de <a href="https://www.wikidata.org/" target="_blank" rel="noopener noreferrer">Wikidata</a> y <a href="https://www.dbpedia.org/" target="_blank" rel="noopener noreferrer">DBpedia</a>. Fotos de Wikimedia Commons; toca “Foto” para ver autor y licencia.</p>`;
  rgPinta();
}
let rgT=null;
function rgEscribe(q){ clearTimeout(rgT); rgT=setTimeout(()=>{ rg={...rg,q:q.trim(),marca:q.trim()?null:rg.marca,lim:RG_PASO}; rgPinta(); },180); }
function rgPon(x){ rg={...rg,...x,lim:RG_PASO}; const f=document.activeElement; rgRender(); if(f&&f.id==="rg-q") $("#rg-q").focus(); }
function rgAbre(s){ rg={...rg,marca:s,q:"",lim:RG_PASO}; rgRender(); $("#tab-market").scrollIntoView({block:"start"}); }
async function rgPinta(){
  const seq=++rgSeq, box=$("#rg-res"), n=$("#rg-n"); if(!box) return;
  try{ await rgCarga(); }catch(e){ if(seq===rgSeq&&$("#rg-n")) $("#rg-n").innerHTML=`No se pudo cargar el registro. <button type="button" class="lk" onclick="rgPinta()">Reintentar</button>`; return; }
  if(seq!==rgSeq||!$("#rg-res")) return;
  const filtra=rg.era||rg.tipo;
  if(!rg.q&&!rg.marca&&!filtra){   // portada: marcas
    const l=rgIdx.marcas.slice().sort((a,b)=>rg.todas?a[0].localeCompare(b[0],"es"):b[5]-a[5]), ver=rg.todas?l:l.slice(0,RG_PASO);
    n.textContent=`${rgIdx.total.toLocaleString("es-MX")} coches de ${l.length.toLocaleString("es-MX")} marcas, todos con foto.`;
    box.className="rg-marcas"; box.innerHTML=ver.map(m=>`<button class="rg-m" onclick="rgAbre('${m[1]}')">${rg.todas?"":`<img src="${esc(th(rgFoto(m[4]),240))}" alt="" loading="lazy" decoding="async" onerror="rgSinFoto(this)">`}<b>${esc(m[0])}</b><small>${m[2]}</small></button>`).join("");
    const b=$("#rg-more"); b.hidden=rg.todas; b.textContent="Ver todas las marcas"; b.onclick=()=>{ rg.todas=true; rgPinta(); }; return;
  }
  let hits;
  if(rg.marca&&!rg.q){ const i=rgIdx.marcas.findIndex(m=>m[1]===rg.marca); hits=i<0?[]:rgFilas[i].map((r,j)=>[0,i,j]).filter(h=>rgPasa(rgFilas[i][h[2]])); }
  else if(rg.q) hits=rgBusca(rg.q,0,rgPasa);
  else { hits=[]; rgIdx.marcas.forEach((m,i)=>rgFilas[i].forEach((r,j)=>{ if(rgPasa(r)) hits.push([Math.min(m[5],400)/(j+3),i,j]); })); hits.sort((a,b)=>b[0]-a[0]); }
  const filas=(await Promise.all(hits.slice(0,rg.lim).map(h=>rgFila(h[1],h[2]).catch(()=>null)))).filter(x=>x&&x.r);
  if(seq!==rgSeq||!$("#rg-res")) return;
  rgVista=filas; const cab=rg.marca&&!rg.q?rgIdx.marcas.find(m=>m[1]===rg.marca):null;
  n.innerHTML=(rg.marca||rg.q?`<button type="button" class="lk" onclick="rgAbre(null)">← Todas las marcas</button> `:"")+`<b>${cab?esc(cab[0])+" · ":""}${hits.length===1?"1 coche":hits.length.toLocaleString("es-MX")+" coches"}</b>`;
  box.className="grid"; box.innerHTML=filas.length?filas.map(rgTarjeta).join(""):`<div class="empty"><h2>No está en el registro</h2><p>Prueba con otro nombre o agrégalo tú con una foto.</p><button class="btn primary" onclick="openEdit()">Añadir coche</button></div>`;
  const b=$("#rg-more"); b.hidden=hits.length<=rg.lim; b.textContent="Cargar más"; b.onclick=()=>{ rg.lim+=RG_PASO; rgPinta(); };
}
function rgTarjeta({marca,r},i){
  return `<article class="car rg-c"><div class="ph"><img src="${esc(th(rgFoto(r[1]),360))}" alt="${esc(marca+" "+r[0])}" loading="lazy" decoding="async" onerror="rgSinFoto(this)"></div>
    <div class="body"><div class="nm">${esc(r[0])}</div><div class="meta"><b>${esc(marca)}</b> <span>${rgAnios(r[2],r[3])}</span>${r[4]?` <span>${r[4]==="c"?"Prototipo":"Carreras"}</span>`:""}</div>
    ${r[5]||r[7]?`<div class="rg-d">${r[5]?`<span>${esc(r[5])}</span>`:""}${r[7]?`<span>Diseño: ${esc(r[7])}</span>`:""}</div>`:""}
    <div class="acts"><button class="btn primary sm" onclick="rgAgrega(${i})">A mi garage</button><a class="btn ghost sm" href="${esc(rgCredito(r[1]))}" target="_blank" rel="noopener noreferrer" title="Autor y licencia de la foto">Foto ↗</a></div></div></article>`;
}
/* sin foto no hay ficha: si la foto ya no existe (404) la tarjeta se quita; si solo no cargó (sin internet, servicio saturado) se deja y se dice.
   En la portada de marcas solo queda el hueco, para que la rejilla no se mueva */
async function rgSinFoto(img){
  const c=img.closest(".rg-c"), u=thOrig(img.src)||img.src; let st=0; try{ st=(await fetch(u,{method:"HEAD"})).status; }catch(e){}
  if(st===404) return c?.remove();
  // saturado: dos intentos más, cada vez con más pausa
  const n=+(img.dataset.n||0); if(n<2){ img.dataset.n=n+1; await new Promise(r=>setTimeout(r,(n?12000:4000)+Math.random()*3000)); if(img.isConnected) img.src=th(u,c?360:240); return; }
  if(c&&img.isConnected) img.outerHTML='<div class="rg-nf">La foto no cargó por ahora</div>';
}
function rgAgrega(i){ const x=rgVista[i]; if(!x) return; openEdit(); if($("#f-name")) rgLlena(x.marca,x.r); }
function rgLlena(marca,r){
  const f=rgFoto(r[1]), s=editSpecs[0], uno=r[2]&&(r[3]===r[2]||r[4])?r[2]:""; s.images=s.images||[];
  if(f&&!s.images.includes(f)) s.images.push(f); if(!editCoverImg) editCoverImg=f;
  qkLlenar({marca,modelo:r[0],anio:uno,detalles:[r[5],r[7]?"Diseño: "+r[7]:""].filter(Boolean).join(" · ")});
  const y=$("#f-year"); if(!y.value){ if(r[2]) y.placeholder=rgAnios(r[2],r[3]); y.focus(); toast("Escribe el año"+(r[2]?": "+rgAnios(r[2],r[3]):"")); }
}
/* sugerencias al agregar un coche: lo que nadie ha publicado todavía pero sí está en el registro */
let rgFalla=0;
function rgSugiere(q,cuantos,ya){
  if(cuantos<1||rgFalla>2) return [];
  const otra=p=>{ p.then(runCarSuggest).catch(()=>{ rgFalla++; }); return []; };
  if(!rgFilas) return otra(rgCarga());
  const h=rgBusca(q,cuantos+4), faltan=[...new Set(h.map(x=>rgIdx.marcas[x[1]][1]))].filter(s=>!rgMarcas.has(s)); if(faltan.length) return otra(Promise.all(faltan.map(rgMarca)));
  const visto=new Set(ya.map(r=>fzNorm(r.e.brand+r.e.name).replace(/ /g,"")));
  return h.map(([,i,j])=>{ const m=rgIdx.marcas[i], n=rgFilas[i][j][0], l=rgMarcas.get(m[1]), r=l[j]&&l[j][0]===n?l[j]:l.find(x=>x[0]===n); return r&&!visto.has(fzNorm(m[0]+n).replace(/ /g,""))?{src:"reg",sc:0,r,e:{brand:m[0],name:n,year:rgAnios(r[2],r[3]),image:rgFoto(r[1])}}:null; }).filter(Boolean).slice(0,cuantos);
}
/* comunidad / registro */
let mkVista="comunidad";
const mkVistas=()=>`<div class="mk-vistas"><div class="gs-toggle" role="group" aria-label="Qué ver">${[["comunidad","Comunidad"],["registro","Registro"]].map(([v,n])=>`<button class="${mkVista===v?"on":""}" aria-pressed="${mkVista===v}" onclick="mkVer('${v}')">${n}</button>`).join("")}</div></div>`;
function mkVer(v,q){ mkVista=v; if(q!==undefined) rg={...rg,q,marca:null,era:0,tipo:"",lim:RG_PASO}; renderMarketTab(); }
/* al buscar entre lo publicado: cuántos hay en el registro */
async function mkEnRegistro(q){ const b=$("#mk-reg"); if(!b) return; b.innerHTML=""; if(!q||q.length<2) return; try{ await rgCarga(); }catch(e){ return; } if(($("#mk-q")?.value||"").trim().toLowerCase()!==q||!$("#mk-reg")) return;
  const n=rgBusca(q,0).length; if(n) $("#mk-reg").innerHTML=`<button type="button" class="btn sm" onclick="mkVer('registro',$('#mk-q').value.trim())">${n===1?"Ver 1 en el registro":`Ver ${n} en el registro`}</button>`; }
