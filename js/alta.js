/* ======================================================================
   ALTA RÁPIDA — agregar un coche con una sola foto o con un texto pegado.
   Con foto: se sube, la función identificar-auto (Supabase) dice qué coche es y se llena todo el formulario.
   Si esa función no está activada (o se acabó el cupo del día), queda la búsqueda inversa de Google Lens con un toque:
   copias el título del resultado, lo pegas aquí y se llena igual. Nada se guarda hasta que tocas Guardar.
   ====================================================================== */
let qk={img:"",busy:false,auto:null,ops:[],seq:0};
let fichasDB=[], marcasExtra=[];
function cargarFichas(){
  if(!supa) return;
  swr("fichas-autos",async()=>{ const {data,error}=await supa.from("fichas_autos").select("marca,modelo,generacion,desde,hasta,ficha,colores,detalles").order("veces",{ascending:false}).limit(1000); if(error) throw error; return data||[]; },v=>{ fichasDB=v||[]; qkSpec(); },36e5).catch(()=>{});
  swr("marcas",async()=>{ const {data,error}=await supa.from("marcas").select("nombre"); if(error) throw error; return (data||[]).map(x=>x.nombre); },v=>{ marcasExtra=v||[]; qkRegla(); },864e5).catch(()=>{});
}
// ficha de la base propia (lo ya identificado) o, si no hay, la que viene con la página
function fichaDe(marca,modelo,anio){
  // si sabemos la versión exacta, sus datos: un 996.1 GT3 no lleva los specs del 996 Carrera
  const k=clasificar({brand:marca,name:modelo,year:anio});
  if(k&&k.version){
    const g=buscarFicha(marca,k.nombre,anio)||buscarFicha(marca,k.familia+" "+k.version,anio), f=g&&(k.hp?g.hp===k.hp:gcToks(k.version).every(t=>gcToks(g.modelo).includes(t)))?g:null;
    if(k.motor) return {marca:k.marca,modelo:k.nombre,desde:k.desde,hasta:k.gen.hasta,motor:k.motor,hp:k.hp,caja:f&&f.caja,cero:f&&f.cero,produccion:f&&f.produccion};
    if(f) return f; if(k.gen) return null;
  }
  const f=buscarFicha(marca,modelo,anio); if(f) return f;
  const n=reglaNorm(marcaOficial(marca)||marca), m=reglaNorm(modelo), y=parseInt(anio,10)||0; if(!m) return null;
  const d=fichasDB.find(x=>reglaNorm(x.marca)===n&&reglaNorm(x.modelo)===m&&(!y||((x.desde||0)<=y+1&&(x.hasta||9999)>=y-1)));
  return d?{marca:d.marca,modelo:d.modelo,desde:d.desde,hasta:d.hasta,motor:d.ficha.motor,hp:d.ficha.hp,caja:d.ficha.caja,cero:d.ficha.cero_a_cien,produccion:d.ficha.produccion}:null;
}
// colores para sugerir: los de ese modelo en el catálogo y las fichas, luego los de fábrica de la marca
function coloresPara(marca,modelo){
  const n=reglaNorm(marca), m=reglaNorm(modelo), out=[];
  if(m){ (qsCat||[]).forEach(e=>{ if(reglaNorm(e.brand)===n&&reglaNorm(e.name)===m) catVariants(e).forEach(v=>v.color&&out.push(v.color)); });
    fichasDB.forEach(f=>{ if(reglaNorm(f.marca)===n&&reglaNorm(f.modelo)===m) out.push(...(f.colores||[])); }); }
  return [...new Set([...out,...coloresDe(marca)].map(x=>String(x).trim()).filter(Boolean))].slice(0,60);
}

function qkHTML(){
  return `<section class="qk" id="qk">
    <button type="button" class="qk-drop" id="qkDrop" onclick="document.getElementById('qkFile').click()">
      <b>Empieza con una foto</b><span>Súbela o arrástrala: buscamos marca, modelo, año, color y specs por ti</span></button>
    <input type="file" id="qkFile" accept="image/*" multiple hidden onchange="qkFotos(this.files)">
    <div class="qk-or"><span>o pega un título, una liga o un anuncio</span></div>
    <div class="qk-tx"><input class="ctrl" id="qkText" autocomplete="off" placeholder="Ferrari 458 Speciale 2014 Rosso Corsa" onkeydown="if(event.key==='Enter'){event.preventDefault();qkTexto()}"><button type="button" class="btn sm" onclick="qkTexto()">Llenar</button></div>
    <div id="qkOut" aria-live="polite"></div></section>`;
}
function qkInit(){
  qk={img:"",busy:false,auto:null,ops:[],seq:qk.seq+1}; cargarFichas();
  const m=$("#editModal"), d=$("#qkDrop"); if(!d) return;
  m.ondragover=e=>{ if([...(e.dataTransfer?.types||[])].includes("Files")){ e.preventDefault(); d.classList.add("on"); } };
  m.ondragleave=e=>{ if(!m.contains(e.relatedTarget)) d.classList.remove("on"); };
  m.ondrop=e=>{ const f=[...(e.dataTransfer?.files||[])].filter(x=>x.type.startsWith("image/")); if(!f.length) return; e.preventDefault(); d.classList.remove("on"); qkFotos(f); };
}
// pegar una captura directo con Ctrl+V
document.addEventListener("paste",e=>{
  if(!$("#editScrim")?.classList.contains("show")||!$("#qk")) return;
  const f=[...(e.clipboardData?.files||[])].filter(x=>x.type.startsWith("image/")); if(!f.length) return;
  e.preventDefault(); qkFotos(f);
});
async function qkFotos(files){
  files=[...(files||[])].filter(f=>f.type.startsWith("image/")); if(!files.length||qk.busy) return;
  const seq=qk.seq, vivo=()=>seq===qk.seq&&!!$("#qk"); qk.busy=true; const local=URL.createObjectURL(files[0]);
  qkSay(`<div class="qk-load"><img src="${local}" alt=""><span>Viendo qué coche es…</span></div>`);
  // el nombre del archivo a veces ya dice qué coche es
  const pista=leerTexto(files[0].name,MODELS); let ident=null, err=null;
  const subidas=Promise.all(files.map(f=>processImage(f,1400)));
  try{ ident=await qkIdentificar(files[0],pista?files[0].name:""); }catch(e){ err=e.message; }
  const urls=(await subidas).filter(Boolean); URL.revokeObjectURL(local);
  if(!vivo()) return; qk.busy=false;
  if(ident&&!ident.es_coche){ qkSay(`<p class="qk-no">Esa foto no parece un coche${ident.que_es?": se ve "+esc(ident.que_es):""}. Prueba con otra.</p>`); return; }
  if(!urls.length){ qkSay('<p class="qk-no">No se pudo leer esa foto. Prueba con otra en JPG o PNG.</p>'); return; }
  const s=editSpecs[0]; s.images=s.images||[]; urls.forEach(u=>{ if(!s.images.includes(u)) s.images.push(u); }); if(!editCoverImg) editCoverImg=urls[0]; qk.img=urls[0];
  renderSpecs();
  if(ident){ qk.auto=ident; qkResultado(ident); return; }
  if(pista) qkLlenar(qkDeTexto(pista));
  qkSinIA(err,pista);
}
// foto reducida (1280 px) directo a la función: no espera a que termine de subirse
function qkIdentificar(file,pista){
  return new Promise((ok,ko)=>{
    if(!supa||!session) return ko(new Error("auth"));
    const t=setTimeout(()=>ko(new Error("foto")),8000);   // formato que el navegador no sabe abrir
    downscaleBlob(file,1280,async b=>{ clearTimeout(t);
      try{
        if(!b) throw new Error("foto");
        const image=(await blobToDataURL(b)).split(",")[1];
        const {data,error}=await supa.functions.invoke("identificar-auto",{body:{image,pista}});
        if(error){ let c="off"; try{ c=(await error.context.json()).error||c; }catch(e){} throw new Error(c); }
        if(!data||!data.auto) throw new Error("ia"); ok(data.auto);
      }catch(e){ ko(e); }
    });
  });
}
const qkSay=h=>{ const o=$("#qkOut"); if(o) o.innerHTML=h; };
const qkDeAuto=(a,alt)=>alt?{marca:alt.marca,modelo:alt.modelo,anio:alt.anio,color:a.color_fabrica||a.color}:{marca:a.marca,modelo:a.modelo,anio:a.anio_probable||a.anio_desde,color:a.color_fabrica||a.color,version:[a.version,a.generacion].filter(Boolean).join(" · "),
  detalles:fichaTexto({motor:a.ficha.motor,hp:a.ficha.hp,caja:a.ficha.caja,cero:a.ficha.cero_a_cien,produccion:a.ficha.produccion}),extra:a.detalles.join(", "),precio:a.valor_usd,moneda:"USD"};
const qkDeTexto=t=>({marca:t.marca,modelo:t.modelo,anio:t.anio,color:t.color,precio:t.precio,moneda:t.moneda});
let qkPuse={};   // lo que llenó el asistente: se puede reemplazar; lo que escribiste tú, no
function qkLlenar(d){
  const set=(id,v)=>{ const el=$("#"+id); if(!el||v==null||v==="") return; const cur=el.value.trim(); if(cur&&cur!==qkPuse[id]) return; el.value=v; qkPuse[id]=String(v).trim(); };
  const m=d.marca&&(marcaOficial(d.marca)||d.marca);
  set("f-brand",m); set("f-name",d.modelo); set("f-year",d.anio);
  if(d.precio&&!$("#f-price").value||$("#f-price").value===qkPuse["f-price"]){ set("f-price",d.precio?Math.round(d.precio):""); if(d.precio&&CURR[d.moneda]) $("#f-curr").value=d.moneda; }
  const s=editSpecs[0], sp=(k,v)=>{ if(v&&(!s[k]||s[k]===qkPuse["s-"+k])){ s[k]=v; qkPuse["s-"+k]=v; } };
  sp("color",d.color); sp("title",d.version); sp("details",[d.detalles,d.extra].filter(Boolean).join(" · "));
  fillModelList(m||""); renderSpecs(); autoEditTags(); runCarSuggest(); qkCampos();
}
function qkResultado(a){
  const ops=[a,...(a.alternativas||[]).slice(0,3)]; qk.ops=ops;
  qkLlenar(qkDeAuto(a));
  const an=a.anio_desde?(a.anio_hasta&&a.anio_hasta!==a.anio_desde?a.anio_desde+"–"+a.anio_hasta:a.anio_desde):"";
  qkSay(`<div class="qk-res"><div class="qk-k">${{alta:"Lo reconocimos",media:"Probablemente es",baja:"No estamos seguros"}[a.confianza]}</div>
    <h4>${esc([a.marca,a.modelo].filter(Boolean).join(" "))||"Coche sin identificar"}<small>${esc([an,a.generacion,a.color_fabrica||a.color].filter(Boolean).join(" · "))}</small></h4>
    ${a.pistas?.length?`<ul>${a.pistas.slice(0,4).map(p=>`<li>${esc(p)}</li>`).join("")}</ul>`:""}
    ${ops.length>1?`<div class="qk-alt"><span>También podría ser</span>${ops.slice(1).map((o,i)=>`<button type="button" class="btn sm" title="${esc(o.diferencia||"")}" onclick="qkAlterna(${i+1})">${esc(o.marca+" "+o.modelo+(o.anio?" "+o.anio:""))}</button>`).join("")}</div>`:""}
    <p class="qk-n">Ya llenamos el formulario. Revísalo antes de guardar${a.valor_usd?"; el valor es un estimado":""}. ${qkLens()}</p></div>`);
}
function qkAlterna(i){ const o=qk.ops[i]; if(!o) return; ["f-brand","f-name","f-year","f-price"].forEach(id=>{ if($("#"+id).value.trim()===qkPuse[id]) $("#"+id).value=""; }); const s=editSpecs[0]; ["title","details"].forEach(k=>{ if(s[k]===qkPuse["s-"+k]) s[k]=""; }); qkLlenar(qkDeAuto(qk.auto,o)); toast("Cambiado a "+o.marca+" "+o.modelo); }
// Lens abre la foto por su dirección: solo sirve si ya está en el almacenamiento (con sesión)
const qkLens=()=>/^https:/.test(qk.img)?`<a href="https://lens.google.com/uploadbyurl?url=${encodeURIComponent(qk.img)}" target="_blank" rel="noopener noreferrer">Buscar esta foto en Google ↗</a>`:"";
function qkSinIA(err,pista){
  const por={auth:"Inicia sesión para identificar la foto automáticamente.",cuota:"Ya se usaron las identificaciones de hoy.",ocupado:"El identificador está ocupado; intenta en un minuto."}[err]||(isAdmin()?"La identificación automática no está activada todavía (ver supabase/LEEME.md).":"Por ahora no pudimos identificarla solos.");
  const l=qkLens();
  qkSay(`<div class="qk-res"><div class="qk-k">Foto agregada</div><p class="qk-n">${por}${pista?" Llenamos lo que decía el nombre del archivo.":""}</p>
    ${l?`<ol class="qk-steps"><li>${l}</li><li>Copia el título del resultado que sea tu coche.</li><li>Pégalo arriba y toca <b>Llenar</b>.</li></ol>`:""}</div>`);
  $("#qkText")?.focus({preventScroll:true});
}
function qkTexto(){
  const t=$("#qkText").value.trim(); if(!t) return; const d=leerTexto(t,MODELS);
  if(!d){ toast("No encontramos un coche en ese texto. Prueba con marca, modelo y año."); return; }
  qkLlenar(qkDeTexto(d)); toast("Listo: "+[d.marca,d.modelo,d.anio,d.color].filter(Boolean).join(" · "));
}
/* ---- ayudas del formulario: ficha del modelo, colores y si se publicará ---- */
function qkCampos(){ qkGen(); qkSpec(); qkRegla(); const b=$("#f-brand")?.value||"", l=$("#colorList"); if(l) l.innerHTML=coloresPara(b,$("#f-name")?.value).map(c=>`<option value="${esc(c)}"></option>`).join(""); }
function qkSpec(){
  const box=$("#fichaBox"); if(!box) return;
  const f=fichaDe($("#f-brand").value,$("#f-name").value,$("#f-year").value), t=f&&fichaTexto(f);
  box.hidden=!t||editSpecs.some(s=>(s.details||"").includes(t)); if(box.hidden) return;
  box.innerHTML=`<span><b>${esc(f.marca+" "+f.modelo)}${f.desde?` · ${f.desde}${f.hasta===f.desde?"":"–"+(f.hasta&&f.hasta<9999?f.hasta:"hoy")}`:""}</b>${esc(t)}</span><button type="button" class="btn sm" onclick="qkUsarFicha()">Usar specs</button>`;
}
function qkUsarFicha(){
  const f=fichaDe($("#f-brand").value,$("#f-name").value,$("#f-year").value); if(!f) return; const s=editSpecs[0], t=fichaTexto(f);
  s.details=s.details?s.details+" · "+t:t; renderSpecs(); $("#fichaBox").hidden=true;
}
function qkRegla(){
  const el=$("#reglaBox"); if(!el) return;
  const r=revisarCatalogo({brand:$("#f-brand").value,name:$("#f-name").value,year:$("#f-year").value,image:editCoverImg,specs:editSpecs},marcasExtra);
  el.className="regla "+(r.ok?"si":"no");
  el.innerHTML=(r.ok?"Se publicará en el catálogo.":!session?"Se guarda en este navegador. Con cuenta, también entra al catálogo.":`Se guarda en tu garage. Para entrar al catálogo: ${esc(r.faltan[0])}${r.faltan.length>1?` (y ${r.faltan.length-1} más)`:""}.`)+' <button type="button" onclick="verReglas()">Reglas</button>';
}
function verReglas(){
  $("#promptModal").innerHTML=`<div class="mh"><h3>Qué entra al catálogo</h3><button class="iconbtn" onclick="dismissTop()" aria-label="Cerrar">×</button></div>
    <div class="mb"><dl class="reglas">${REGLAS_TEXTO.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl></div>`;
  $("#promptScrim").classList.add("show");
}
