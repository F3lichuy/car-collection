/* ======================================================================
   BASE — lo que hace que la página abra al instante. Se carga antes que app.js.
     kv    copia local (IndexedDB) de lo último que viste: se pinta de inmediato y se actualiza por detrás
     swr   "muestra lo guardado, pide lo nuevo": pinta la copia y solo vuelve a pintar si algo cambió
     th    miniatura del tamaño justo para una foto (una tarjeta no necesita la foto de 400 KB)
     idle  trabajo que puede esperar a que la página ya esté lista
   ====================================================================== */
const kv=(()=>{
  let dbp=null;
  const db=()=>dbp||(dbp=new Promise((ok,ko)=>{
    try{ const r=indexedDB.open("carcollection",1);
      r.onupgradeneeded=()=>r.result.createObjectStore("kv"); r.onsuccess=()=>ok(r.result); r.onerror=()=>ko(r.error); r.onblocked=()=>ko(new Error("bloqueada"));
    }catch(e){ ko(e); } }));
  const tx=async(mode,fn)=>{ const d=await db(); return new Promise((ok,ko)=>{ const t=d.transaction("kv",mode), q=fn(t.objectStore("kv")); t.oncomplete=()=>ok(q.result); t.onerror=t.onabort=()=>ko(t.error); }); };
  // sin almacenamiento (ventana privada, bloqueado): todo funciona, solo que sin copia local
  return {
    get:k=>tx("readonly",s=>s.get(k)).catch(()=>undefined),
    set:(k,v)=>tx("readwrite",s=>s.put(v,k)).catch(()=>{}),
    del:k=>tx("readwrite",s=>s.delete(k)).catch(()=>{}),
  };
})();
const idle=(fn,timeout=2500)=>("requestIdleCallback" in window)?requestIdleCallback(()=>fn(),{timeout}):setTimeout(fn,200);

/* paint(valor, esCopia). maxAge (ms): si la copia es más nueva que eso, no se pide nada. */
async function swr(key,fetcher,paint,maxAge){
  const c=await kv.get(key); let shown;
  if(c){ shown=JSON.stringify(c.v); paint(c.v,true); if(maxAge&&Date.now()-c.t<maxAge) return c.v; }
  try{
    const v=await fetcher(); kv.set(key,{t:Date.now(),v});
    if(JSON.stringify(v)!==shown) paint(v,false);
    return v;
  }catch(e){ if(!c) throw e; return c.v; }
}

/* ---------- miniaturas ----------
   Las fotos se guardan grandes (hasta 1400 px). Para tarjetas y listas se piden ya reducidas y en WebP a wsrv.nl,
   un servicio gratuito de imágenes con caché mundial. Si ese servicio falla, se usa la foto original. */
const WSRV="https://wsrv.nl/?url=";
let thumbOff=false, thumbFails=0, thumbOk=false; try{ thumbOff=sessionStorage.getItem("cc-nothumb")==="1"; }catch(e){}
function th(u,w){
  u=String(u||""); if(!u||thumbOff||!/^https:/.test(u)) return u;
  const px=Math.ceil(w*Math.min(window.devicePixelRatio||1,2)/160)*160;
  // Wikimedia ya sirve tamaños propios
  const wm=u.match(/^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/.+\/thumb\/.+\/)\d+px-([^/?]+)$/);
  if(wm) return wm[1]+([330,500,960,1280].find(s=>s>=Math.min(px,1280)))+"px-"+wm[2];
  // original de Wikimedia (pesa varios MB): su propia miniatura. wsrv.nl no: Wikimedia le limita las descargas
  const wo=u.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/)([0-9a-f]\/[0-9a-f]{2}\/)([^/?]+\.(?:jpe?g|png|webp))$/i);
  if(wo) return wo[1]+"thumb/"+wo[2]+wo[3]+"/"+([330,500,960,1280].find(s=>s>=Math.min(px,1280)))+"px-"+(wo[3].replace(/%../g,"x").length>160?"thumbnail"+wo[3].slice(wo[3].lastIndexOf(".")):wo[3]);
  // Facebook (ligas firmadas que caducan), YouTube y lo ya reducido: tal cual
  if(/^https:\/\/([^/]*\.)?(wsrv\.nl|fbcdn\.net|facebook\.com|ytimg\.com|wikimedia\.org)\//.test(u)) return u;
  return WSRV+encodeURIComponent(u)+"&w="+px+"&output=webp&q=78&we&maxage=1y";
}
function thOrig(src){
  // miniatura de Wikimedia que no existe (la foto es más chica que eso): la original
  const w=String(src||"").match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/)thumb\/([0-9a-f]\/[0-9a-f]{2}\/[^/]+)\/\d+px-[^/]+$/); if(w) return w[1]+w[2];
  if(!String(src||"").startsWith(WSRV)) return null; try{ return new URL(src).searchParams.get("url"); }catch(e){ return null; } }
document.addEventListener("load",e=>{ if(!thumbOk&&e.target.tagName==="IMG"&&String(e.target.currentSrc).startsWith(WSRV)) thumbOk=true; },true);
document.addEventListener("error",e=>{
  const t=e.target; if(!t||t.tagName!=="IMG") return;
  const o=thOrig(t.currentSrc||t.src); if(!o) return;
  e.stopImmediatePropagation();            // el onerror de la foto solo cuenta si falla la original
  // unas cuantas fotos caducas no significan que el servicio esté caído: solo se apaga si no ha cargado ninguna
  if(!/^https:\/\/upload\./.test(t.src)&&++thumbFails>=6&&!thumbOk&&!thumbOff){ thumbOff=true; try{ sessionStorage.setItem("cc-nothumb","1"); }catch(x){} window.dispatchEvent(new Event("thumbs-off")); }
  t.src=o;
},true);

/* ---------- videos ----------
   YouTube descarga cerca de 1 MB por video aunque nadie lo vea: se muestra la portada y el reproductor llega al tocarla. */
function ytLite(src,title,thumb){
  return `<button type="button" class="yt-lite" data-src="${src}" aria-label="Reproducir: ${title}"${thumb?` style="background-image:url('${thumb}')"`:""} onclick="ytPlay(this)"><span class="yt-pl" aria-hidden="true"></span><span class="yt-t">${title}</span></button>`;
}
function ytPlay(b){
  const f=document.createElement("iframe"), s=b.dataset.src;
  f.src=s+(s.includes("?")?"&":"?")+"autoplay=1"; f.title=b.getAttribute("aria-label"); f.allowFullscreen=true;
  f.allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share"; f.referrerPolicy="strict-origin-when-cross-origin";
  b.replaceWith(f);
}

/* ---------- versión nueva ----------
   La página abre con la copia guardada; si por detrás llegó una versión nueva, se ofrece actualizar (nunca se recarga sola). */
if("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message",e=>{
  if(!e.data||e.data.type!=="version-nueva"||document.getElementById("verBar")) return;
  const b=document.createElement("div"); b.id="verBar"; b.className="ver-bar"; b.setAttribute("role","status");
  b.innerHTML='<span>Hay una versión nueva de la página</span><button class="btn primary sm" onclick="location.reload()">Actualizar</button><button class="btn ghost sm" aria-label="Cerrar" onclick="this.parentNode.remove()">×</button>';
  document.body.appendChild(b);
});
