/* ======================================================================
   CLASIFICADOR — lee marca, modelo, año y color y dice exactamente qué coche es. Sin IA: reglas sobre js/generaciones.js.
     "911" + 1999            → 996.1            "GT3RS" + 2011   → 997.2 GT3 RS
     "996" + 2003            → 996.2            "RX-7 FB" + 1995 → aviso: en 1995 el RX-7 ya era FD
   clasificar({brand,name,year,color}) → null (no está en la base) o
     {marca, familia, gen:{codigo,nombre,desde,hasta,nota}|null, version, motor, hp, nombre, categoria, clave,
      certeza:"alta"|"media"|"elige"|"choque", aviso, opciones:[{gen,nombre,anios,nota}]}
   ====================================================================== */
const gcMark=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const gcToks=t=>gcMark(t).split(/[^a-z0-9]+/).filter(Boolean);
const gcJunto=t=>gcToks(t).join("");
const GEN_DATOS=(()=>{
  const marcas=new Map(); let M=null, F=null;
  const rango=t=>{ const [a,b]=String(t||"").trim().split("-"); return a?[+a,b===undefined?+a:b===""?9999:+b]:null; };
  for(const l of GENERACIONES_TXT.split("\n")){
    const s=l.trim(); if(!s) continue;
    if(s.startsWith("# ")){ M=[]; marcas.set(reglaNorm(s.slice(2)),M); M.marca=s.slice(2).trim(); continue; }
    const p=s.split("|").map(x=>x.trim());
    if(s.startsWith("= ")){
      const pistas=(p[2]||"").split(",").map(x=>x.trim()).filter(Boolean);
      F={marca:M.marca,nombre:p[0].slice(2),alias:p[1].split(",").map(gcJunto).filter(Boolean),flojas:pistas.filter(x=>!/^[!~*]/.test(x)).map(gcJunto),
        veto:pistas.filter(x=>x[0]==="!").map(gcJunto),ruido:pistas.filter(x=>x[0]==="~").map(gcJunto),porCodigo:pistas.includes("*"),formato:p[3]||"=",gens:[]};
      F.palabras=new Set([...gcToks(p[0].slice(2)),...p[1].split(",").map(gcToks).filter(x=>x.length===1).flat()]); M.push(F); continue;
    }
    const solo=p[0][0]==="^", [cod,muestra]=(solo?p[0].slice(1):p[0]).split("="), nombres=cod.split("/"), r=rango(p[1]);
    F.gens.push({codigo:nombres[0].trim(),alias:nombres.map(gcJunto),base:gcJunto(nombres[0].replace(/\.\d$/,"")),fase:/\d\.\d$/.test(nombres[0]),solo,muestra:muestra||"",desde:r[0],hasta:r[1],nota:p[2]||"",
      versiones:(p[3]||"").split(";").map(x=>x.trim()).filter(Boolean).map(v=>{ const [n,a,motor,hp]=v.split("~").map(x=>x.trim()), ns=n.split("/").map(x=>x.trim()), y=rango(a)||r;
        // "S/T" es un nombre, no dos
        const lista=n==="S/T"?["S/T"]:n.startsWith("914/")?[n]:n.startsWith("Z/28")?[n]:ns;
        return {nombre:lista[0],formas:lista,desde:y[0],hasta:y[1],motor:motor||"",hp:+hp||null}; })});
  }
  return marcas;
})();
const gcAnios=g=>g.desde===g.hasta?String(g.desde):g.desde+"–"+(g.hasta>=9999?"hoy":g.hasta);

/* palabras del nombre y todas las formas de juntarlas seguidas: "gt3 rs", "gt3rs" y "GT3-RS" son lo mismo */
function gcTexto(t){
  const w=gcToks(t), forma=new Map();
  for(let i=0;i<w.length;i++){ let s=""; for(let j=i;j<Math.min(w.length,i+6);j++){ s+=w[j]; if(!forma.has(s)) forma.set(s,[]); forma.get(s).push([i,j]); } }
  return {w,forma,usa:new Set()};
}
const gcUsa=(T,junto)=>(T.forma.get(junto)||[]).forEach(([a,b])=>{ for(let i=a;i<=b;i++) T.usa.add(i); });
/* ¿está esta versión en el texto? Devuelve cuántas letras coinciden. Lo que ya dice la familia ("458" en "458 Speciale") no es obligatorio. */
function gcVersion(T,F,v){
  let mejor=0, usa=null;
  for(const f of v.formas){
    const todo=gcJunto(f), ps=f.split(/\s+/).map(gcJunto).filter(Boolean);
    if(T.forma.has(todo)&&todo.length+1>mejor&&!(F.palabras.has(todo)&&F.alias.includes(todo)&&ps.length===1&&F.gens.length>1&&todo.length<4)){ mejor=todo.length+1; usa=[todo]; continue; }
    const nec=ps.filter(x=>!F.palabras.has(x)&&!F.alias.includes(x)); if(!nec.length||!nec.every(x=>T.forma.has(x))) continue;
    // una letra suelta (S, R) solo cuenta pegada al final de lo que la acompaña
    const s=nec.join("").length+(nec.length===ps.length?.5:0); if(s>mejor){ mejor=s; usa=nec; }
  }
  return mejor?{puntos:mejor,usa}:null;
}
function clasificar(c){
  const texto=String(c&&c.name||"").trim(); if(!texto) return null;
  const y=/^\d{4}$/.test(String(c.year||"").trim())?+c.year:0, marca0=c.brand?(marcaOficial(c.brand)||String(c.brand).trim()):"";
  // el año o la marca repetidos dentro del nombre sobran ("Bmw X5", "911 1999"); "2002 Turbo" conserva su 2002
  let limpio=texto; if(y) limpio=limpio.replace(new RegExp("(^|\\s)"+y+"(?=\\s|$)"),(m,a,i,t)=>t.trim()===String(y)?m:" ").trim();
  for(const b of [marca0,c.brand]) if(b){ const n=gcToks(b), w=limpio.split(/\s+/); if(w.length>gcToks(b).length&&gcToks(w.slice(0,b.split(/\s+/).length).join(" ")).join()===n.join()) limpio=w.slice(b.split(/\s+/).length).join(" "); }
  limpio=limpio.replace(/\b(9\d\d)(?=(gt\d|turbo|carrera|targa))/gi,"$1 ").replace(/\b(evo)(?=[ivx]+\b|\d)/gi,"$1 ");
  const T=gcTexto(limpio); if(!T.w.length) return null;
  const listas=marca0?[GEN_DATOS.get(reglaNorm(marca0))].filter(Boolean):[...GEN_DATOS.values()];
  // 1. familia
  let F=null, pts=0, empate=false; const raros=T.w.some(x=>/^\d{3}$/.test(x));
  for(const L of listas) for(const f of L){
    if(f.veto.some(v=>T.forma.has(v))) continue;
    let s=0;
    for(const a of f.alias) if(T.forma.has(a)&&(marca0||a.length>=4||/^\d{3}$/.test(a)||f.gens.some(g=>g.alias.some(z=>z.length>=3&&T.forma.has(z))))) s=Math.max(s,20+a.length*10);
    if(f.porCodigo) for(const g of f.gens) for(const a of [...g.alias,g.base]) if(a.length>=2&&(marca0||a.length>=3)&&T.forma.has(a)) s=Math.max(s,35+a.length*5);
    if(!s&&marca0&&!raros) for(const a of f.flojas) if(T.forma.has(a)) s=Math.max(s,a.length);
    if(!s) continue;
    // el mismo nombre en dos marcas (NSX Honda/Acura): sin marca no se adivina
    if(s>pts){ F=f; pts=s; empate=false; } else if(s===pts&&f!==F) empate=true;
  }
  if(!F||empate) return null;
  // 2. generación escrita: "996.1" es exacta; "996" deja abierta la fase
  const exactas=F.gens.filter(g=>g.alias.some(a=>T.forma.has(a)&&(g.fase||!F.gens.some(o=>o!==g&&o.base===a))&&!(F.alias.includes(a)&&F.gens.length>1&&g.codigo===F.nombre)));
  let escritas=exactas; if(exactas.length>1){ const L=g=>Math.max(...g.alias.filter(a=>T.forma.has(a)).map(a=>a.length)), m=Math.max(...exactas.map(L)); escritas=exactas.filter(g=>L(g)===m); }
  const grupo=escritas.length?escritas:F.gens.filter(g=>T.forma.has(g.base)&&!F.alias.includes(g.base));
  const pool=grupo.length?grupo:F.gens;
  // 3. versión: la más específica que aparece
  const versiones=gens=>{ let r=[], m=0; for(const g of gens) for(const v of g.versiones){ const k=gcVersion(T,F,v); if(!k) continue; if(k.puntos>m){ m=k.puntos; r=[]; } if(k.puntos===m) r.push({g,v,usa:k.usa}); } return r; };
  let vs=versiones(pool);
  // familias donde solo se ordena por generación: la lista de versiones no pretende estar completa, así que no contradice al año
  if(y&&F.formato==="="&&vs.length&&!vs.some(o=>y>=o.v.desde-1&&y<=o.v.hasta+1)) vs=[];
  const cab=vs.length?vs:pool.filter(g=>!g.solo).map(g=>({g,v:null}));
  const r=x=>x.v||x.g, dentro=(x,a)=>a>=r(x).desde&&a<=r(x).hasta;
  // 4. año
  let quedan=cab, certeza="alta", aviso="", otras=[];
  if(y){
    let ok=cab.filter(x=>dentro(x,y));
    // una versión puede no traer ese año pero la generación sí: vale si solo es una
    if(!ok.length){ ok=cab.filter(x=>dentro(x,y-1)||dentro(x,y+1)); if(ok.length) certeza="media"; }
    if(ok.length){
      if(ok.length>1){ const g=ok.filter(x=>y>=x.g.desde&&y<=x.g.hasta); if(g.length) ok=g; }
      quedan=ok;
      // año de cambio: la otra fase queda a un toque
      if(!escritas.length){ otras=cab.filter(x=>!ok.includes(x)&&(dentro(x,y-1)||dentro(x,y+1))); if(otras.length&&certeza==="alta") certeza="media"; }
    } else {
      const suyas=F.gens.filter(g=>!g.solo&&y>=g.desde&&y<=g.hasta);
      const que=vs.length?`${F.nombre} ${vs[0].v.nombre}`.replace(new RegExp("^("+F.nombre.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+") \\1"),"$1"):(grupo.length?grupo.map(g=>g.codigo).join("/"):F.nombre);
      aviso=grupo.length&&suyas.length&&!vs.some(x=>grupo.includes(x.g)&&y>=x.g.desde&&y<=x.g.hasta)?`En ${y} el ${F.nombre} era ${suyas.map(g=>g.codigo).join(" o ")}; el ${grupo.map(g=>g.codigo).join("/")} es ${[...new Set(grupo.map(gcAnios))].join(", ")}.`
        :`El ${que} es de ${[...new Set(cab.map(x=>gcAnios(r(x))))].slice(0,3).join(", ")}, no de ${y}.`;
      certeza="choque"; otras=[...cab,...suyas.filter(g=>!cab.some(x=>x.g===g)).map(g=>({g,v:null}))];
    }
  } else if(cab.length>1){
    // sin año: un color que casi solo existió en una generación desempata
    const t=COLOR_GENERACION[F.marca+"|"+F.nombre], col=t&&colorOficial(F.marca,c.color), cod=col&&t[col.nombre], por=cod?cab.filter(x=>gcMark(x.g.codigo)===gcMark(cod)||x.g.base===gcMark(cod)):[];
    if(por.length===1){ quedan=por; certeza="media"; otras=cab.filter(x=>x!==por[0]).slice(0,5); aviso=`Lo dedujimos por el color ${col.nombre}; confirma el año.`; }
  }
  const unica=certeza!=="choque"&&quedan.length===1?quedan[0]:null;
  if(!unica&&certeza!=="choque"){ certeza="elige"; otras=quedan; }
  // 5. nombre: lo reconocido en su orden oficial y lo demás tal como lo escribiste
  const consumir=x=>{ const U=gcTexto(limpio); F.alias.forEach(a=>gcUsa(U,a)); F.ruido.forEach(a=>gcUsa(U,a)); gcUsa(U,"coupe");
    (x.g?[...x.g.alias,x.g.base]:[]).forEach(a=>gcUsa(U,a)); F.gens.forEach(g=>{ if(grupo.includes(g)) [...g.alias,g.base].forEach(a=>gcUsa(U,a)); });
    const v=vs.find(o=>o.v===x.v)||(x.v?vs.find(o=>o.v.nombre===x.v.nombre):null); (v?v.usa:[]).forEach(a=>gcUsa(U,a));
    if(x.v) gcToks(x.v.nombre).forEach(a=>gcUsa(U,a));
    let i=0; return limpio.split(/\s+/).filter(p=>{ const n=gcToks(p).length, a=i; i+=n; if(!n) return false; for(let k=a;k<a+n;k++) if(!U.usa.has(k)) return true; return false; }).join(" ").replace(/^[\s(/-]+|[\s)/-]+$/g,""); };
  const arma=x=>{
    const extra=consumir(x), v=x.v?x.v.nombre:"";
    if(F.formato==="=") return gcOficial(F.marca,limpio);
    const [con,sin]=F.formato.split("/"); let n;
    if(v&&gcToks(v)[0]===gcToks(F.nombre)[0]) n=v;   // "911 R", "458 Speciale": ya trae el nombre
    else if(x.g&&x.g.muestra) n=v&&gcToks(v)[0]===gcToks(x.g.muestra)[0]?v:x.g.muestra+" "+v;
    else n=(v?con:sin).split(" ").map(k=>k==="F"?F.nombre:k==="G"?(x.g?x.g.codigo:""):v).filter(Boolean).join(" ");
    return (n.trim()+(extra?" "+extra:"")).trim();
  };
  const eti=g=>g.codigo===F.nombre||F.gens.length===1?"":g.codigo;
  const op=x=>({codigo:x.g.codigo,nombre:arma(x),anios:gcAnios(r(x)),nota:x.g.nota,desde:r(x).desde,hasta:r(x).hasta});
  const x=unica, g=x&&x.g, v=x&&x.v, extra=x?consumir(x):"";
  return {marca:F.marca,familia:F.nombre,gen:g?{codigo:g.codigo,desde:g.desde,hasta:g.hasta,nota:g.nota,anios:gcAnios(g)}:null,
    version:v?v.nombre:"",motor:v?v.motor:"",hp:v?v.hp:null,desde:x?r(x).desde:0,
    nombre:x?arma(x):gcOficial(F.marca,limpio),categoria:F.nombre+(g&&eti(g)?" · "+eti(g):""),
    clave:x?[reglaNorm(F.marca),gcJunto(F.nombre),gcJunto(g.codigo),v?gcJunto(v.nombre):"",reglaNorm(extra)].join("|"):null,
    certeza,aviso,opciones:otras.map(op).filter((o,i,a)=>a.findIndex(z=>z.nombre===o.nombre&&z.codigo===o.codigo)===i).slice(0,6)};
}
/* modelos sin generaciones que distinguir: al menos el nombre se escribe siempre igual ("laferrari coupe" → LaFerrari) */
let gcNombres=null;
function gcOficial(marca,nombre){
  if(!gcNombres){ gcNombres=new Map(); const pon=(m,n)=>{ const k=reglaNorm(m)+"|"+gcJunto(n); if(!gcNombres.has(k)) gcNombres.set(k,n); };
    FICHAS.forEach(f=>pon(f.marca,f.modelo)); if(typeof MODELS!=="undefined") Object.entries(MODELS).forEach(([m,ns])=>ns.forEach(n=>pon(m,n))); }
  const k=reglaNorm(marca)+"|", j=gcJunto(nombre);
  return gcNombres.get(k+j)||gcNombres.get(k+j.replace(/coupe$/,""))||nombre;
}
/* lo que se usa en la página: marca y nombre ya ordenados, sin tocar lo que no se reconoce o lo que se contradice */
function ordenarNombre(c){
  const k=clasificar(c), marca=marcaOficial(c.brand)||String(c.brand||"").trim();
  if(k&&(k.certeza==="alta"||k.certeza==="media")) return {brand:marca||k.marca,name:k.nombre,k};
  return {brand:marca||(k?k.marca:""),name:k?String(c.name||"").trim():gcOficial(marca,String(c.name||"").trim()),k};
}
/* identidad de un coche: dos escrituras distintas del mismo coche dan la misma */
function claveCoche(c){ const k=clasificar(c); if(k&&k.clave) return k.clave; const o=ordenarNombre(c); return reglaNorm(o.brand)+"|"+gcJunto(o.name)+"|"+String(c.year||"").trim(); }

/* ---------- colores ---------- */
const FAMILIA_COLOR=[["Blanco","blanco|blanca|white|bianco|bianca|weiss|blanc|avorio|ivory|chalk"],["Negro","negro|negra|black|nero|noir|schwarz|onyx"],["Gris","gris|grey|gray|grigio|graphite|gunmetal|anthracite|titanio|silverstone|canna di fucile|nardo|selenite"],["Plata","plata|silver|argento|silber|aluminum|quicksilver"],
["Morado","morado|purple|viola|violet|lantana"],["Azul","azul|blue|blu|azzurro|bleu|sapphire"],["Verde","verde|green|vert|gruen|jade"],["Amarillo","amarillo|yellow|giallo|jaune"],["Naranja","naranja|orange|arancio|papaya"],["Vino","vino|burgundy|bordeaux|rubystone|granate|maroon|vinaccia"],["Rojo","rojo|roja|red|rosso|rossa|rouge|hennarot|scarlet"],["Café","cafe|brown|marrone|braun|bronze|bronce|cobre"],["Dorado","dorado|gold|oro"],["Beige","beige|crema|cream|sand|champagne"]]
  .map(([f,p])=>[f,new RegExp("\\b("+p+")\\b")]);
/* distancia entre palabras: tolera un dedazo ("Rossa Corsa" → Rosso Corsa) */
function gcLejos(a,b){ if(Math.abs(a.length-b.length)>2) return 9; let p=Array.from({length:b.length+1},(_,i)=>i); for(let i=1;i<=a.length;i++){ const q=[i]; for(let j=1;j<=b.length;j++) q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=q; } return p[b.length]; }
function colorOficial(marca,color){
  const t=reglaNorm(color); if(!t) return null;
  const lista=coloresDe(marca), exacto=lista.find(x=>reglaNorm(x)===t), n=t.replace(/ /g,"");
  let hit=exacto; if(!hit&&n.length>=8){ let m=3; for(const x of lista){ const j=reglaNorm(x).replace(/ /g,""), d=j.length>=8?gcLejos(n,j):9; if(d<m&&d<=(n.length>=12?2:1)){ m=d; hit=x; } } }
  // familia por la primera palabra de color que aparece: "Giallo Modena con franja negra" es amarillo
  let fam="", pos=1e9; const h=reglaNorm(hit||color); for(const [f,re] of FAMILIA_COLOR){ const i=h.search(re); if(i>=0&&i<pos){ pos=i; fam=f; } }
  return {nombre:hit||String(color).trim().replace(/\s+/g," "),familia:fam,oficial:!!hit};
}
/* ya calculado: el garage y el catálogo se dibujan y se buscan muchas veces */
const gcMemo=new Map();
function gen(c){ const k=[c.brand,c.name,c.year,c.color].join("|"); if(!gcMemo.has(k)){ if(gcMemo.size>5000) gcMemo.clear(); gcMemo.set(k,clasificar(c)); } return gcMemo.get(k); }
const categoriaDe=c=>{ const k=gen(c); return k?k.categoria:""; };
if(typeof module!=="undefined") module.exports={clasificar,ordenarNombre,claveCoche,colorOficial};
