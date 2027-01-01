/* ======================================================================
   SALAS DE RETOS: jugar en grupo con un enlace, todos al mismo tiempo.
   El servidor (supabase/salas-retos.sql) lleva el reloj, guarda la respuesta y reparte puntos por orden de llegada.
   Aquí se arman las preguntas con el banco de fotos y sonidos, y se dibuja cada fase según la hora del servidor.
   ====================================================================== */
window.Sala=(()=>{
  const JUEGOS={foto:["¿Qué coche es?","Un detalle que se va abriendo"],sonido:["¿Qué coche suena?","Adivina por el motor"],duelo:["¿Cuál es más antiguo?","Dos coches, uno salió antes"],tier:["Tier list","Gana puntos quien coincide con el grupo"],torneo:["Torneo","Ocho coches; el grupo elige al campeón"]};
  const NIVELES={1:"Normal",2:"Difícil",3:"Experto"};
  const TIERS=["S","A","B","C","D"];
  let cfg={juegos:["foto","sonido"],rondas:5,segundos:15,nivel:2,epoca:"all"};
  try{ const g=JSON.parse(localStorage.getItem("cc-sala-cfg")||"null"); if(g&&Array.isArray(g.juegos)&&g.juegos.every(k=>JUEGOS[k])&&g.juegos.length) cfg={...cfg,...g}; }catch(e){}
  let cod="", yo=null, st=null, info=null, dif=0, t=0, raf=0, clave="", err="", ocupado=false, sonada="", alcance="semana", pidiendo=false, fallos=0, marcada=null;

  const host=()=>$("#actView");
  const visible=()=>currentAct==="sala"&&$("#tab-activities")?.style.display!=="none";
  const enlace=()=>location.origin+location.pathname+"#reto/"+cod;
  const ahora=()=>Date.now()+dif;
  const mini=u=>th(u,640);   // las fotos subidas pueden medir 8000 px: en un celular tumban la página
  const ms=x=>x?new Date(x).getTime():0;
  const J=x=>JSON.stringify(x).replace(/"/g,"&quot;");
  const fichaDe=c=>{ try{ return JSON.parse(localStorage.getItem("cc-reto-"+c)||"null"); }catch(e){ return null; } };
  function guardaFicha(c,f){ try{ Object.keys(localStorage).filter(k=>/^cc-reto-[A-Z0-9]{5}$/.test(k)&&k!=="cc-reto-"+c).slice(0,-6).forEach(k=>localStorage.removeItem(k)); f?localStorage.setItem("cc-reto-"+c,JSON.stringify(f)):localStorage.removeItem("cc-reto-"+c); }catch(e){} }
  async function rpc(f,a){
    if(!supa) throw new Error("Sin conexión");
    const {data,error}=await supa.rpc(f,a||{});
    if(error){ const e=new Error(error.code==="PGRST202"?"Las salas todavía no están activas.":(error.code==="P0001"?error.message:"No se pudo conectar. Intenta otra vez.")); e.codigo=error.code; throw e; }
    return data;
  }

  /* ---------- preguntas ---------- */
  const servible=u=>/^https:\/\/((upload|thumb)\.wikimedia\.org|[a-z0-9]+\.supabase\.co\/storage\/v1\/(object|render\/image)\/public)\//.test(u||"")&&u.length<680;
  async function coches(){
    const cat=await loadCatalogIndex(), vistos=new Set(), l=[];
    cat.forEach(e=>{ const k=zqLabel(e).toLowerCase(); if(servible(e.image)&&zqZona(e.image)!==""&&e.name&&!vistos.has(k)&&!zqHidden(e)){ vistos.add(k); l.push({brand:e.brand,name:e.name,year:e.year,image:e.image}); } });
    QUIZ_CARS.forEach(([brand,name,year,image])=>{ const e={brand,name,year,image}, k=zqLabel(e).toLowerCase(); if(servible(image)&&zqZona(image)!==""&&!vistos.has(k)&&!zqHidden(e)){ vistos.add(k); l.push(e); } });
    return l;
  }
  const conTiempo=(p,x,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(x),ms))]);
  function deEpoca(l,c){ return c.epoca==="classic"?l.filter(e=>zqYear(e)>1900&&zqYear(e)<1990):l; }
  // sin repetir coche ni cargar la mano en una sola marca
  function reparte(l,n,usados){
    const out=[], por={};
    for(const tope of [Math.max(1,Math.ceil(n/5)),99]) for(const e of gmShuffle(l)){ if(out.length>=n) break; const k=zqLabel(e); if(usados.has(k)||(por[e.brand]||0)>=tope) continue; usados.add(k); por[e.brand]=(por[e.brand]||0)+1; out.push(e); }
    return out;
  }
  // solo entran fotos que de verdad cargan; de paso quedan en la caché del servidor de imágenes para los demás
  const carga=u=>conTiempo(new Promise(r=>{ const i=new Image(); i.onload=()=>r(true); i.onerror=()=>r(false); i.src=mini(u); }),false,8000);
  async function reparteBien(l,n,usados){
    const c=reparte(l,n+4,usados), ok=await Promise.all(c.map(e=>carga(e.image)));
    const out=[...c.filter((e,i)=>ok[i]),...c.filter((e,i)=>!ok[i])].slice(0,n); c.forEach(e=>{ if(!out.includes(e)) usados.delete(zqLabel(e)); }); return out;
  }
  // descarga por adelantado lo de la ronda que sigue
  const bajados=new Map();
  function adelanta(){ const s=st&&st.luego; if(!s) return;
    (s.fotos||[]).forEach(u=>{ if(!bajados.has(u)){ const i=new Image(); i.src=mini(u); bajados.set(u,i); } });
    if(s.audio&&!bajados.has(s.audio)){ const a=new Audio(); a.crossOrigin="anonymous"; a.preload="auto"; a.muted=true; a.src=s.audio; bajados.set(s.audio,a); }
    while(bajados.size>8) bajados.delete(bajados.keys().next().value); }
  async function arma(c){
    const todos=await coches(), usados=new Set(), q=[], n=c.rondas;
    const epoca=deEpoca(todos,c), dep=epoca.filter(e=>pqTipo(e)==="deportivo");
    const hermanos=e=>todos.filter(x=>x!==e&&zqBrandIs(x,e.brand)&&pqTipo(x)===pqTipo(e)&&!pqMismo(e,x)).length;
    for(const j of c.juegos){
      if(j==="foto"){
        const l=await reparteBien((c.nivel>1?dep:epoca).filter(e=>c.nivel===1||hermanos(e)>=3),n,usados);
        const focos=await Promise.all(l.map(e=>conTiempo(zqFocus(mini(e.image),e.image),[50,58,3],6000)));
        l.forEach((e,i)=>{ const ops=pqOpciones(e,todos,c.nivel), r=zqLabel(e); q.push({tipo:"foto",img:e.image,foco:focos[i].map(x=>Math.round(x)),opciones:ops.map(t=>({t})),correcta:ops.indexOf(r),res:{t:r,y:String(e.year||"")}}); });
      }else if(j==="sonido"){
        const l=[]; let b=gmShuffle(SQ_ALL.filter(x=>c.epoca!=="classic"||x.year<1990)); if(b.length<n) b=gmShuffle(SQ_ALL);
        const por={}; for(const tope of [2,99]) for(const x of b){ if(l.length<n&&!l.includes(x)&&(por[x.brand]||0)<tope){ por[x.brand]=(por[x.brand]||0)+1; l.push(x); } }
        for(const x of l){ const ops=sqOpciones(x,c.nivel), r=sqLabel(x), f=await sqPhoto(x); q.push({tipo:"sonido",audio:x.mp3,inicio:x.start||0,vol:x.peak,opciones:ops.map(t=>({t})),correcta:ops.indexOf(r),res:{t:r,y:String(x.year||""),img:servible(f)?f:null,cred:[x.artist,x.lic].filter(Boolean).join(" · ")}}); }
      }else if(j==="duelo"){
        const l0=reparte(dep,n*4,new Set()), ok=await Promise.all(l0.map((e,i)=>i<n*2?carga(e.image):true)), l=l0.filter((e,i)=>ok[i]), min={1:15,2:8,3:6}[c.nivel], max={1:60,2:18,3:8}[c.nivel]; let hechos=0;
        for(const a of l){ if(hechos>=n) break; const d=x=>Math.abs(zqYear(x)-zqYear(a));
          const b=gmShuffle(l0.filter((x,i)=>ok[i]).concat(l0.length<n*3?dep:[]).filter(x=>x!==a&&!usados.has(zqLabel(x))&&!usados.has(zqLabel(a))&&d(x)>=min&&d(x)<=max))[0]; if(!b) continue;
          usados.add(zqLabel(a)); usados.add(zqLabel(b)); hechos++; const par=gmShuffle([a,b]), k=zqYear(par[0])<zqYear(par[1])?0:1;
          q.push({tipo:"duelo",opciones:par.map(e=>({t:zqLabel(e),img:e.image})),correcta:k,res:{t:zqLabel(par[k]),y:par.map(e=>e.year).join(" / "),anios:par.map(e=>String(e.year))}}); }
      }else if(j==="tier"){
        (await reparteBien(dep,n,usados)).forEach(e=>q.push({tipo:"tier",img:e.image,opciones:TIERS.map(t=>({t})),res:{t:zqLabel(e),y:String(e.year||"")},titulo:zqLabel(e)}));
      }else if(j==="torneo"){
        const l=await reparteBien(dep,8,usados), b=q.length; if(l.length<8) continue; const o=e=>({t:zqLabel(e),img:e.image});
        for(let i=0;i<8;i+=2) q.push({tipo:"torneo",ronda:"Cuartos de final",opciones:[o(l[i]),o(l[i+1])]});
        [[1,2],[3,4]].forEach(d=>q.push({tipo:"torneo",ronda:"Semifinal",de:d.map(x=>x+b)}));
        q.push({tipo:"torneo",ronda:"La final",de:[b+5,b+6]});
      }
    }
    return q;
  }
  const totalDe=c=>c.juegos.reduce((s,j)=>s+(j==="torneo"?7:c.rondas),0);

  /* ---------- entrar, crear, salir ---------- */
  // el navegador solo deja sonar algo después de un toque: se aprovecha el de entrar o empezar
  function despierta(){
    try{ if(!sqAudio){ sqAudio=new Audio(); sqAudio.crossOrigin="anonymous"; sqAudio.preload="auto"; }
      if(!sqAudio.src){ const m=SQ_ALL[0].mp3; sqAudio.src=m; sqAudio.dataset.src=m; sqAudio.muted=true; const p=sqAudio.play(); const fin=()=>{ if(!sq.playing) sqAudio.pause(); sqAudio.muted=false; }; p&&p.then(fin,fin); } }catch(e){}
  }
  async function crea(otra){
    if(ocupado) return; if(!session) return openAuth("signup");
    if(totalDe(cfg)>30){ toast("Máximo 30 rondas en total"); return; }
    despierta(); ocupado=true; err=""; pinta(true);
    try{ localStorage.setItem("cc-sala-cfg",JSON.stringify(cfg)); }catch(e){}
    try{
      const q=await arma(cfg); if(q.length<3) throw new Error("No hay suficientes coches con esos filtros.");
      const c={...cfg};
      if(otra) await rpc("reto_otra",{cod,config:c,preguntas:q});
      else { cod=await rpc("reto_crear",{config:c,preguntas:q}); yo=null; st=null; info=null; history.replaceState(null,"","#reto/"+cod); await entra(""); }
      ocupado=false; await pide();
    }catch(e){ err=e.message; }
    ocupado=false; pinta(true);
  }
  async function entra(nombre){
    const f=await rpc("reto_entrar",{cod,nombre:nombre||"",foto:session&&!viewing&&avatarUrl()?avatarUrl():null});
    yo=f; guardaFicha(cod,f); fallos=0;
  }
  async function unirse(){
    if(ocupado) return; const n=($("#rtNombre")?.value||"").trim();
    if(!session&&n.length<2){ err="Escribe un apodo de al menos 2 letras"; return pinta(true); }
    despierta(); ocupado=true; err=""; try{ if(n) localStorage.setItem("cc-apodo",n); }catch(e){}
    try{ await entra(n); await pide(); }catch(e){ err=e.message; }
    ocupado=false; pinta(true);
  }
  async function abre(c){
    cod=c.toUpperCase(); st=null; info=null; err=""; clave=""; yo=fichaDe(cod);
    if(yo){ await pide(); if(st) return pinta(true); }
    try{ info=await rpc("reto_ver",{cod}); if(!info) err="Esa sala no existe o ya caducó."; }catch(e){ err=e.message; }
    pinta(true);
  }
  function sal(){ clearTimeout(t); cancelAnimationFrame(raf); sqStop(); cod=""; yo=null; st=null; info=null; err=""; clave=""; history.replaceState(null,"",location.pathname+location.search); pinta(true); }
  function pausa(){ clearTimeout(t); cancelAnimationFrame(raf); }

  /* ---------- reloj ---------- */
  async function pide(){
    if(pidiendo||!yo||!cod) return; pidiendo=true; clearTimeout(t); const c=cod, a=Date.now();
    try{
      const d=await rpc("reto_estado",{cod:c,ficha:yo.ficha}); if(c!==cod) return;
      const b=Date.now(), dd=ms(d.ahora)-(a+b)/2; dif=st&&Math.abs(dd-dif)<1500?dif*.7+dd*.3:dd;
      if(st&&(st.partida!==d.partida||st.n!==d.n)) marcada=null;
      st=d; fallos=0; err="";
    }catch(e){
      if(c!==cod) return; fallos++;
      if(e.codigo==="P0001"){ yo=null; st=null; guardaFicha(cod,null); err=e.message; info=null; pinta(true); return; }
      if(fallos>2) err="Reconectando…";
    }finally{ pidiendo=false; }
    adelanta(); if(visible()){ pinta(); programa(); }
  }
  function programa(){
    clearTimeout(t); if(!st||!visible()) return;
    let w=st.fase==="espera"?2000:st.fase==="fin"?4000:st.fase==="pregunta"?1200:9000;
    if(st.hasta&&st.fase!=="fin") w=Math.min(w,Math.max(60,ms(st.hasta)-ahora()+40));
    if(fallos) w=Math.max(w,1500*Math.min(fallos,5));
    t=setTimeout(pide,document.hidden?Math.max(w,4000):w);
  }
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden&&visible()&&yo) pide(); });
  function late(){
    cancelAnimationFrame(raf);
    const paso=()=>{
      if(!st||!visible()) return;
      const a=ahora(), i=ms(st.inicio), h=ms(st.hasta);
      if(st.fase==="cuenta"){ const s=Math.ceil((h-a)/1000), e=$("#rtCuenta"); if(e){ const x=String(Math.max(1,Math.min(3,s))); if(e.textContent!==x) e.textContent=x; } }
      if(st.fase==="pregunta"){
        const k=Math.max(0,Math.min(1,(a-i)/(h-i))), b=$("#rtBarra"), s=$("#rtSeg"); if(b) b.style.transform=`scaleX(${1-k})`; if(s){ const x=String(Math.max(0,Math.ceil((h-Math.max(a,i))/1000))); if(s.textContent!==x) s.textContent=x; }
        const z=$("#rtZoom"); if(z){ const f=st.pregunta.foco||[50,58,3], de=Math.min(5,f[2]||5), hasta=st.config.nivel>=3?2.2:1.25; zqAcerca(z,f,de*Math.pow(hasta/de,k)); }
        const v=$("#rtJuego"); if(v&&a>=i&&v.classList.contains("rt-pronto")){ v.classList.remove("rt-pronto"); }
        const id=st.partida+"|"+st.n; if(a>=i&&st.pregunta.tipo==="sonido"&&sonada!==id){ sonada=id; suena(); }
      }
      raf=requestAnimationFrame(paso);
    };
    raf=requestAnimationFrame(paso);
  }
  function suena(){ const p=st&&st.pregunta; if(!p||!p.audio) return; sq.cur={mp3:p.audio,start:p.inicio||0,peak:p.vol||.25,brand:"",name:""}; sq.ans=null; sq.listens=0; sqPlay(); }
  async function responde(o){
    if(!st||st.fase!=="pregunta"||marcada!=null||st.mia!=null||ahora()<ms(st.inicio)) return;
    marcada=o; marcas(); const n=st.n;
    try{ const ok=await rpc("reto_responder",{cod,ficha:yo.ficha,ronda:n,opcion:o}); if(ok===false&&st&&st.n===n){ marcada=null; marcas(); } }
    catch(e){ if(st&&st.n===n){ marcada=null; marcas(); toast("No se envió. Toca otra vez."); } }
    pide();
  }
  function marcas(){ const m=marcada!=null?marcada:st.mia; document.querySelectorAll("#rtJuego [data-o]").forEach(b=>{ b.classList.toggle("elegida",Number(b.dataset.o)===m); b.disabled=m!=null; }); const e=$("#rtAviso"); if(e) e.textContent=m!=null?"Respuesta enviada. Esperando a los demás…":""; }

  /* ---------- pantallas ---------- */
  const av=j=>j.avatar?`<img class="av" src="${esc(j.avatar)}" alt="">`:`<span class="av rt-ini">${esc(String(j.nombre).slice(0,1).toUpperCase())}</span>`;
  const seg=(k,vals,act)=>`<div class="gs-toggle rt-seg" role="group">${vals.map(([v,l])=>`<button class="${act===v?"on":""}" aria-pressed="${act===v}" onclick="Sala.fija('${k}',${J(v)})">${l}</button>`).join("")}</div>`;
  function formulario(otra){
    const n=totalDe(cfg), solo=cfg.juegos.length===1&&cfg.juegos[0]==="torneo";
    return `<div class="rt-form">
      <div class="rt-campo"><span class="rt-l">Qué se juega</span><div class="rt-juegos">${Object.entries(JUEGOS).map(([k,[a,b]])=>`<button class="rt-j ${cfg.juegos.includes(k)?"on":""}" aria-pressed="${cfg.juegos.includes(k)}" onclick="Sala.juego('${k}')"><b>${a}</b><small>${b}</small></button>`).join("")}</div></div>
      ${solo?"":`<div class="rt-campo"><span class="rt-l">Rondas de cada juego</span>${seg("rondas",[[3,"3"],[5,"5"],[8,"8"],[10,"10"]],cfg.rondas)}</div>`}
      <div class="rt-campo"><span class="rt-l">Segundos para responder</span>${seg("segundos",[[8,"8"],[12,"12"],[15,"15"],[20,"20"],[30,"30"]],cfg.segundos)}</div>
      <div class="rt-campo"><span class="rt-l">Dificultad</span>${seg("nivel",[[1,"Normal"],[2,"Difícil"],[3,"Experto"]],cfg.nivel)}</div>
      <div class="rt-campo"><span class="rt-l">Coches</span>${seg("epoca",[["all","Todos"],["classic","Clásicos"]],cfg.epoca)}</div>
      <div class="gm-actions"><button class="btn primary" ${ocupado||n>30?"disabled":""} onclick="Sala.crea(${!!otra})">${ocupado?"Preparando las preguntas…":otra?"Preparar otra partida":"Crear sala"}</button><span class="gm-note">${n>30?"Máximo 30 rondas en total":n+" rondas en total"}</span></div>
    </div>`; }
  function portada(){
    return `<div class="panel rt"><h3>Jugar con amigos</h3><p class="lead">Crea una sala, manda el enlace y respondan todos al mismo tiempo. El primero en acertar se lleva más puntos.</p>
      ${err?`<p class="rt-err" role="alert">${esc(err)}</p>`:""}
      <div class="rt-dos"><section>${session?formulario():`<div class="rt-aviso"><b>Para invitar necesitas una cuenta</b><p>Tus amigos no: ellos entran con un apodo.</p><div class="gm-actions"><button class="btn primary" onclick="openAuth('signup')">Crear cuenta</button><button class="btn" onclick="openAuth('login')">Ya tengo cuenta</button></div></div>`}</section>
      <aside><form class="rt-codigo" onsubmit="event.preventDefault();Sala.porCodigo()"><label class="rt-l" for="rtCod">¿Te pasaron un código?</label><div><input class="ctrl" id="rtCod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC23"><button class="btn" type="submit">Entrar</button></div></form>
        <div class="gm-board rt-rank"><div class="gm-board-h"><div><div class="gm-start-k">Ranking de salas</div><div class="gm-b-what">Puntos jugando con otros</div></div><div class="gs-toggle"><button class="${alcance==="semana"?"on":""}" onclick="Sala.rank('semana')">Esta semana</button><button class="${alcance==="todo"?"on":""}" onclick="Sala.rank('todo')">Histórico</button></div></div><ol class="gm-board-l" id="rtRank"><li class="gm-note">Cargando…</li></ol></div></aside></div></div>`; }
  function invitacion(){
    if(!info) return `<div class="panel rt rt-centro">${err?`<h3>No se pudo entrar</h3><p class="rt-err" role="alert">${esc(err)}</p><button class="btn" onclick="Sala.sal()">Jugar con amigos</button>`:`<p class="lead">Abriendo la sala…</p>`}</div>`;
    let ap=""; try{ ap=localStorage.getItem("cc-apodo")||""; }catch(e){}
    const c=info.config||{};
    return `<div class="panel rt rt-centro"><div class="rt-l">Sala ${esc(info.codigo)}</div><h3>${info.anfitrion?`@${esc(info.anfitrion)} te retó`:"Te retaron"}</h3>
      <p class="lead">${(c.juegos||[]).map(k=>JUEGOS[k]?`<span>${JUEGOS[k][0]}</span>`:"").join(" · ")}</p>
      <p class="rt-datos"><span>${info.total} rondas</span><span>${info.segundos} segundos</span><span>${info.jugadores===1?"1 jugador":info.jugadores+" jugadores"}</span></p>
      ${err?`<p class="rt-err" role="alert">${esc(err)}</p>`:""}
      <form class="rt-entrar" onsubmit="event.preventDefault();Sala.unirse()">
        ${session&&myProfile?`<p class="gm-note">Juegas como <b>@${esc(myProfile.username)}</b> y tus puntos cuentan para el ranking.</p>`:`<label class="rt-l" for="rtNombre">Tu apodo</label><input class="ctrl" id="rtNombre" maxlength="18" autocomplete="nickname" value="${esc(ap)}" placeholder="Cómo te van a ver los demás">`}
        <button class="btn primary" type="submit" ${ocupado?"disabled":""}>${info.estado==="jugando"?"Entrar a la partida":"Entrar"}</button></form>
      ${session?"":`<p class="gm-note">No necesitas cuenta para jugar. <button class="rt-link" onclick="openAuth('login')">Entra con la tuya</button> si quieres salir en el ranking.</p>`}</div>`; }
  function espera(){
    const jefe=st.anfitrion, c=st.config||{};
    return `<div class="panel rt"><div class="rt-top"><div><div class="rt-l">Código de la sala</div><div class="rt-cod" translate="no">${esc(st.codigo)}</div></div>
        <div class="gm-actions"><button class="btn primary" onclick="Sala.comparte()">Invitar amigos</button><button class="btn ghost" onclick="Sala.copia()">Copiar enlace</button></div></div>
      <p class="rt-datos">${(c.juegos||[]).map(k=>JUEGOS[k]?`<span>${JUEGOS[k][0]}</span>`:"").join("")}<span>${st.total} rondas</span><span>${st.segundos} segundos</span><span>${NIVELES[c.nivel]||""}</span></p>
      <div id="rtGente"></div>
      <div class="gm-actions rt-pie">${jefe?`<button class="btn primary rt-grande" id="rtEmpieza" onclick="Sala.empieza()">Empezar</button>`:`<p class="lead">Esperando a que el anfitrión empiece…</p>`}<button class="btn ghost" onclick="Sala.sal()">Salir</button></div></div>`; }
  const gente=()=>`<div class="rt-l">Jugadores · ${st.jugadores.length}</div><ul class="rt-gente">${st.jugadores.map(j=>`<li class="${j.activo?"":"ido"}">${av(j)}<span class="rt-n">${esc(j.nombre)}</span>${j.id===st.yo?`<em>Tú</em>`:j.jefe?`<em>Anfitrión</em>`:""}${st.anfitrion&&j.id!==st.yo?`<button class="rt-x" onclick="Sala.saca('${j.id}')" aria-label="Sacar a ${esc(j.nombre)}">×</button>`:""}</li>`).join("")}</ul>`;
  const cabeza=()=>`<div class="rt-barra"><span>Ronda <b>${st.n}</b> de ${st.total}</span>${st.fase==="pregunta"?`<span class="rt-seg-n" id="rtSeg" aria-hidden="true"></span>`:""}<span>Tus puntos <b>${(st.jugadores.find(j=>j.id===st.yo)||{}).puntos||0}</b></span></div>`;
  function cuenta(){ const p=st.pregunta, [a,b]=JUEGOS[p.tipo]||["",""];
    // se descarga antes para que a todos les aparezca a la vez
    [p.img,...(p.precarga||[])].filter(Boolean).forEach(u=>{ new Image().src=mini(u); });
    if(p.audio&&sqAudio&&sqAudio.dataset.src!==p.audio){ try{ sqStop(); sqAudio.muted=false; sqAudio.src=p.audio; sqAudio.dataset.src=p.audio; sqAudio.onloadedmetadata=()=>{ if(!sq.playing) try{ sqAudio.currentTime=p.inicio||0; }catch(e){} }; sqAudio.load(); }catch(e){} }
    return `<div class="panel rt">${cabeza()}<div class="rt-cuenta"><div class="rt-l">${a}</div><p>${b}</p><div id="rtCuenta" aria-live="polite">3</div></div></div>`; }
  function pregunta(){ const p=st.pregunta, par=p.tipo==="duelo"||p.tipo==="torneo";
    const tit={foto:"¿Qué coche es?",sonido:"¿Qué coche suena?",duelo:"¿Cuál es más antiguo?",torneo:p.ronda||"¿Con cuál te quedas?",tier:p.titulo||"¿En qué tier va?"}[p.tipo];
    const escena=par?"":`<div class="${p.tipo==="sonido"?"sq-stage":"zq-stage"}">${p.tipo==="foto"?`<img id="rtZoom" class="rt-zoom" src="${esc(mini(p.img))}" alt="Detalle de un coche" draggable="false" style="opacity:0" onload="this.style.opacity=1">`:p.tipo==="tier"?`<img src="${esc(mini(p.img))}" alt="">`:`<button class="sq-play" id="sqPlay" onclick="Sala.suena()" aria-label="Escuchar"><span class="sq-ic"></span></button><canvas class="sq-viz" id="sqViz"></canvas><div class="sq-listens">Toca para escuchar otra vez</div>`}</div>`;
    const ops=par?`<div class="gm-vs">${p.opciones.map((o,i)=>`<button class="gm-vs-card" data-o="${i}" onclick="Sala.responde(${i})"><div class="ph"><img src="${esc(mini(o.img))}" alt=""></div><div class="cap"><div class="t">${esc(o.t)}</div></div></button>`).join('<div class="vsmid">VS</div>')}</div>`
      :`<div class="zq-opts ${p.tipo==="tier"?"rt-tiers":""}">${p.opciones.map((o,i)=>`<button class="zq-opt" data-o="${i}" onclick="Sala.responde(${i})">${esc(o.t)}</button>`).join("")}</div>`;
    return `<div class="panel rt rt-pronto" id="rtJuego">${cabeza()}<div class="rt-tiempo"><i id="rtBarra"></i></div><h3 class="rt-tit">${esc(tit)}</h3>${par?ops:`<div class="zq-body">${escena}<div class="zq-panel">${ops}</div></div>`}<p class="rt-aviso-r" id="rtAviso" role="status"></p><div id="rtListos" class="rt-listos"></div></div>`; }
  const tabla=(l,fin)=>`<ol class="rt-tabla">${l.map((j,i)=>`<li class="${j.id===st.yo?"yo":""}" ><span class="gm-b-pos">${i+1}</span>${av(j)}<span class="rt-n">${esc(j.nombre)}</span>${fin?`<span class="rt-r">Racha <b>${j.mejor}</b></span>`:`<span class="rt-r">${j.racha>1?`Racha <b>${j.racha}</b>`:""}</span><span class="rt-mas ${j.ultimo?"":"cero"}">${j.ultimo?"+"+j.ultimo:"—"}</span>`}<b class="rt-p">${j.puntos}</b></li>`).join("")}</ol>`;
  function resultado(){ const p=st.pregunta, r=p.res||{}, voto=p.tipo==="torneo"||p.tipo==="tier", mio=st.jugadores.find(j=>j.id===st.yo)||{}, v=p.votos||{};
    const g=p.opciones[p.correcta]||{}, img=p.tipo==="torneo"||p.tipo==="duelo"?g.img:(p.img||r.img), nadie=!Object.keys(v).length;
    const tit=voto?(nadie?"Nadie votó":p.tipo==="tier"?`Tier ${g.t}`:g.t):(r.t||g.t);
    const orden=st.jugadores.filter(j=>j.ok&&!voto).sort((a,b)=>b.ultimo-a.ultimo);
    return `<div class="panel rt">${cabeza()}<div class="rt-res"><div class="rt-foto">${img?`<img src="${esc(mini(img))}" alt="">`:""}<div class="rt-pieza"><div class="zq-k">${st.mia==null?"No respondiste":mio.ok?"¡Bien! +"+mio.ultimo:voto?"Fuiste minoría":"No era ese"}</div><div class="zq-ans">${esc(tit)}</div><div class="zq-y">${esc(p.tipo==="tier"?r.t:p.tipo==="duelo"?(p.opciones.map((o,i)=>o.t+" "+((r.anios||[])[i]||"")).join(" · ")):r.y||"")}${r.cred?` · Audio: ${esc(r.cred)}`:""}</div></div></div>
      <div><div class="rt-votos">${p.opciones.map((o,i)=>`<div class="${i===p.correcta&&!(voto&&nadie)?"bien":""} ${i===st.mia?"mia":""}"><span>${esc(o.t)}</span><b>${v[i]||0}</b></div>`).join("")}</div>${tabla(st.jugadores)}</div></div></div>`; }
  function final(){ const l=st.jugadores, r=l.slice().sort((a,b)=>b.mejor-a.mejor)[0], yoj=l.find(j=>j.id===st.yo), pos=l.indexOf(yoj)+1;
    const pod=(j,n)=>j?`<div class="rt-pod p${n}"><span class="rt-pn">${n}</span>${av(j)}<b>${esc(j.nombre)}</b><span>${j.puntos} pts</span></div>`:"";
    return `<div class="panel rt" id="rtFin"><div class="rt-l">Fin de la partida</div><h3 class="rt-tit">${pos===1?"¡Ganaste!":pos?`Quedaste en el lugar ${pos}`:"Resultados"}</h3>
      <div class="rt-podio">${pod(l[1],2)}${pod(l[0],1)}${pod(l[2],3)}</div>
      ${r&&r.mejor>1?`<p class="rt-datos"><span>Racha más larga</span><span><b>${esc(r.nombre)}</b> · ${r.mejor} seguidas</span></p>`:""}
      ${tabla(l,true)}
      ${session?"":`<div class="rt-aviso"><b>¿Quieres guardar tus puntos?</b><p>Con una cuenta sales en el ranking y puedes invitar a tus amigos.</p><button class="btn primary" onclick="openAuth('signup')">Crear cuenta</button></div>`}
      ${st.anfitrion?`<details class="rt-otra" ${ocupado?"open":""}><summary class="btn primary">Otra partida</summary>${formulario(true)}</details>`:`<p class="lead">Quédate aquí: si el anfitrión prepara otra partida, entras solo.</p>`}
      ${err?`<p class="rt-err" role="alert">${esc(err)}</p>`:""}
      <div class="gm-actions rt-pie"><button class="btn ghost" onclick="Sala.sal()">Salir</button></div></div>`; }

  function pinta(forzar){
    const v=host(); if(!v||!visible()) return;
    const h=(location.hash.match(/^#reto\/([a-z0-9]{5})$/i)||[])[1];
    if(h&&h.toUpperCase()!==cod){ v.innerHTML=`<div class="panel rt rt-centro"><p class="lead">Abriendo la sala…</p></div>`; abre(h); return; }
    if(!cod){ v.innerHTML=portada(); rank(); return; }
    if(!yo||!st){ v.innerHTML=invitacion(); const i=$("#rtNombre"); if(i&&!i.value&&matchMedia("(hover:hover)").matches) i.focus(); return; }
    const k=[st.partida,st.n,st.fase].join("|");
    if(k!==clave||forzar||!v.querySelector(".rt")){
      const nueva=k!==clave; clave=k; if(st.fase!=="pregunta"&&st.fase!=="cuenta") sqStop();
      v.innerHTML=st.fase==="espera"?espera():st.fase==="cuenta"?cuenta():st.fase==="pregunta"?pregunta():st.fase==="resultado"?resultado():final();
      if(nueva&&st.fase==="cuenta") try{ v.scrollIntoView({block:"start",behavior:"auto"}); }catch(e){}
      if(nueva&&st.fase==="fin"&&st.jugadores[0]&&st.jugadores[0].id===st.yo&&st.jugadores[0].puntos) gmConfetti($("#rtFin"));
      late();
    }
    if(st.fase==="espera"){ const g=$("#rtGente"), x=gente(); if(g&&g.dataset.x!==x){ g.dataset.x=x; g.innerHTML=x; } }
    if(st.fase==="pregunta"){ marcas(); const g=$("#rtListos"), x=st.jugadores.filter(j=>j.activo).map(j=>`<span class="${j.listo?"si":""}" title="${esc(j.nombre)}">${av(j)}</span>`).join(""); if(g&&g.dataset.x!==x){ g.dataset.x=x; g.innerHTML=x; } }
    programa();
  }
  async function rank(a){
    if(a&&a!==alcance){ alcance=a; document.querySelectorAll(".rt-rank .gs-toggle button").forEach((b,i)=>b.classList.toggle("on",(i===0)===(a==="semana"))); }
    const e=$("#rtRank"); if(!e) return; const q=alcance;
    try{ const l=await rpc("reto_ranking",{alcance:q}); if(q!==alcance||!e.isConnected) return;
      e.innerHTML=l.length?l.map((r,i)=>`<li class="${r.yo?"me":""}"><span class="gm-b-pos">${i+1}</span>${av({avatar:r.avatar,nombre:r.username})}<a class="gm-b-user" href="#u/${encodeURIComponent(r.username)}">@${esc(r.username)}</a><span class="rt-r">Ganadas <b>${r.ganadas}</b></span><b>${r.puntos}</b></li>`).join(""):`<li class="gm-note">${q==="semana"?"Nadie ha jugado esta semana. ¡Sé el primero!":"Todavía no hay récords. ¡Sé el primero!"}</li>`;
    }catch(x){ e.innerHTML=`<li class="gm-note">${esc(x.message)}</li>`; }
  }
  document.addEventListener("keydown",e=>{ if(!visible()||!st||st.fase!=="pregunta"||gmTyping()||document.querySelector(".scrim.show")) return; if(/^[1-6]$/.test(e.key)&&Number(e.key)<=st.pregunta.opciones.length) responde(Number(e.key)-1); else if(e.key===" "&&st.pregunta.tipo==="sonido"){ e.preventDefault(); suena(); } });
  const texto=()=>window.__i18n&&__i18n.lang==="en"?"I challenge you: do you really know your cars?":"Te reto: ¿de verdad sabes de coches?";
  return {pinta:()=>{ pinta(true); if(yo&&cod) pide(); },pausa,crea,unirse,sal,responde,suena,rank,
    juego(k){ const l=cfg.juegos; if(l.includes(k)){ if(l.length>1) cfg.juegos=l.filter(x=>x!==k); } else cfg.juegos=Object.keys(JUEGOS).filter(x=>x===k||l.includes(x)); this._re(); },
    fija(k,v){ cfg[k]=v; this._re(); },
    _re(){ const a=!!$(".rt-otra"); const f=$(".rt-form"); if(f) f.outerHTML=formulario(a); },
    porCodigo(){ const c=($("#rtCod")?.value||"").trim().toUpperCase(); if(!/^[A-Z0-9]{5}$/.test(c)) return toast("El código tiene 5 letras o números"); location.hash="reto/"+c; },
    async empieza(){ despierta(); const b=$("#rtEmpieza"); if(b) b.disabled=true; try{ await rpc("reto_empezar",{cod}); await pide(); }catch(e){ toast(e.message); if(b) b.disabled=false; } },
    async saca(id){ try{ await rpc("reto_sacar",{cod,jugador:id}); pide(); }catch(e){ toast(e.message); } },
    async copia(){ try{ await navigator.clipboard.writeText(enlace()); toast("Enlace copiado"); }catch(e){ prompt("Copia el enlace:",enlace()); } },
    async comparte(){ if(navigator.share){ try{ await navigator.share({title:"carcollection.app",text:texto(),url:enlace()}); return; }catch(e){ if(e.name==="AbortError") return; } } this.copia(); } };
})();
