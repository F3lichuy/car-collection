/* ---- Supabase (nube) ---- */
const SUPABASE_URL="https://tayybbmbhsqxocugwzji.supabase.co";
const SUPABASE_KEY="sb_publishable_WQcCQMw9q514W_NYWWJEsw_us7a3uNu";
let supa=null, session=null, myProfile=null, viewing=null, readOnly=false;
let adminUnlocked=false;   // la verdadera protección está en las reglas RLS de Supabase (ver supabase/seguridad.sql)
function isAdmin(){ return !!(myProfile && (myProfile.is_admin || (myProfile.username||"").toLowerCase()==="feli_chuy")); }
function adminToggle(){
  if(adminUnlocked){ adminUnlocked=false; toast("Modo admin desactivado"); renderMarketTab(); return; }
  if(isAdmin()){ adminUnlocked=true; toast("Modo admin activado"); renderMarketTab(); return; }
  toast("Solo las cuentas administradoras pueden usar este modo");
}
async function adminDeleteCatalog(i){
  const e=mkData[i]; if(!e)return;
  if(!confirm(`¿Borrar "${((e.brand||"")+" "+(e.name||"")).trim()}" del marketplace? (no afecta los garajes de la gente)`))return;
  try{ const {error}=await supa.from("catalog").delete().eq("key",e.key); if(error){toast("No se pudo: "+error.message);return;} toast("✓ Borrado del marketplace"); loadMarket(document.getElementById("mk-q")?document.getElementById("mk-q").value:""); }
  catch(err){ toast("Error"); }
}
async function adminDeleteHomeCar(ev,i){
  if(ev) ev.stopPropagation();
  const e=homeCars[i]; if(!e)return;
  if(!confirm(`¿Borrar "${((e.brand||"")+" "+(e.name||"")).trim()}" de publicados / marketplace? (no afecta los garajes de la gente)`))return;
  try{ const {error}=await supa.from("catalog").delete().eq("key",e.key); if(error){toast("No se pudo: "+error.message);return;} toast("✓ Borrado"); kv.del("clasico-del-dia"); homeData(); }
  catch(err){ toast("Error"); }
}
async function adminRemoveVariant(k){
  const ctx=catPickCtx; if(!ctx)return; const e=ctx.e, v=ctx.variants[k]; if(!v)return;
  if(!confirm(`¿Quitar la versión ${v.color||"(sin color)"} de ${(e.name||"este coche")} del marketplace?`))return;
  try{
    const newVars=ctx.variants.filter((_,idx)=>idx!==k);
    const {error}=await supa.from("catalog").update({variants:newVars}).eq("key",e.key);
    if(error){toast("No se pudo: "+error.message);return;}
    ctx.variants=newVars; mkData=mkData.map(m=>m.key===e.key?{...m,variants:newVars}:m);
    toast("✓ Versión quitada"); renderCatPicker();
  }catch(err){ toast("Error"); }
}
/* ======================================================================
   STATE  — stored in-memory + window.storage (persists across sessions)
   Backward compatible with existing exports (4 ratings, no tags).
   ====================================================================== */
const PARAMS = ["estilo","diseno","historia","rendimiento","exclusividad","deseo"];
const PARAM_LABELS = {estilo:"Estilo",diseno:"Coleccionable",historia:"Historia",rendimiento:"Rendimiento",exclusividad:"Exclusividad",deseo:"Deseo"};
const IRL_PARAMS = ["manejo","motor","diversion","sorpresa"];
const IRL_LABELS = {manejo:"Manejo",motor:"Motor / sonido",diversion:"Diversión",sorpresa:"Sorpresa vs expectativa"};
const DEFAULT_CATS = ["Concept","Modern","Classic","Race","Italian","Coachbuilt","Hypercar","Rally","JDM","American"];
// remapeo de categorías viejas (español) → inglés, para migrar datos existentes
const CAT_REMAP = {"Moderno":"Modern","Clásico":"Classic","Carrozado":"Coachbuilt","Italiano":"Italian","Americano":"American"};
function remapCats(){
  if(Array.isArray(categories)) categories=[...new Set(categories.map(c=>CAT_REMAP[c]||c))];
  (cars||[]).forEach(c=>{ if(Array.isArray(c.tags)) c.tags=[...new Set(c.tags.map(t=>CAT_REMAP[t]||t))]; });
}
/* ---------- CATEGORÍAS AUTOMÁTICAS ----------
   Sugerimos categorías por marca (país), año (época y década) y modelo (tipo de coche).
   Cada coche queda con al menos 4; quien quiera puede quitarlas o agregar otras. */
const TAG_COUNTRY=[
  ["Italian",/^(ferrari|lamborghini|alfa romeo|maserati|lancia|fiat|abarth|pagani|de tomaso|iso|bizzarrini|autobianchi|cizeta|alfaholics|ducati)$/],
  ["German",/^(porsche|bmw|mercedes-benz|mercedes|mercedes-amg|audi|volkswagen|vw|opel|auto union|ruf|alpina|gemballa|smart|brabus)$/],
  ["British",/^(aston martin|jaguar|mclaren|land rover|range rover|rolls-royce|bentley|lotus|mg|mini|morris|triumph|austin-healey|austin|tvr|noble|gordon murray|caterham|ariel|jensen|ac)$/],
  ["American",/^(ford|chevrolet|dodge|plymouth|pontiac|cadillac|buick|shelby|jeep|willys|tesla|rivian|lucid|hummer|gmc|lincoln|chrysler|saleen|hennessey|ssc|tucker|cord|duesenberg|ram|vector|oldsmobile|amc|mercury)$/],
  ["JDM",/^(toyota|nissan|datsun|honda|acura|mazda|subaru|mitsubishi|lexus|infiniti|suzuki|daihatsu|isuzu)$/],
  ["French",/^(peugeot|renault|citroën|citroen|bugatti|alpine|venturi|facel vega|ds|matra)$/],
  ["Swedish",/^(volvo|saab|koenigsegg|polestar)$/],
  ["Korean",/^(hyundai|kia|genesis)$/],
  ["Spanish",/^(seat|cupra|hispano suiza)$/],
  ["Dutch",/^(spyker|donkervoort)$/],
  ["Croatian",/^(rimac)$/],
];
const TAG_TYPES=[
  ["Coachbuilt",/zagato|touring|pininfarina|bertone|ghia|vignale|frua|scaglietti|carrozzeria|superamerica|coachwork|one-off|berlinetta lungo|aerodinamica/],
  ["Race",/\b(gte|gt1|gt2|lmp\d?|rsr|917k?|962c?|787b|037|906|904|330 p4|d-type|c-type|300 slr|w196|type c|gt40|carrera 6|group b|rally)\b/],
  ["Hypercar",/laferrari|\benzo\b|\bf40\b|\bf50\b|carrera gt|\b918\b|\bp1\b|senna|speedtail|veyron|chiron|\bdivo\b|bolide|zonda|huayra|utopia|jesko|regera|one:1|agera|\bccx\b|nevera|valkyrie|one-77|\bmc12\b|amg one|sf90|daytona sp3|t\.50|xj220|eb110|\bs7\b|venom|ultimate aero|evija|centenario|si[aá]n|veneno|revuelto|countach lpi|tourbillon|mistral|gemera|monza sp|clk gtr|valhalla|\bf1\b/],
  ["Concept",/concept|prototype|prototipo|\bstudy\b|nazca|oxia|\b907\b|c-x75|stratos zero|33\/2|aerodinamica|\bbat\b|eb112|c111|vision|show car/],
  ["Off Road",/land cruiser|defender|wrangler|bronco|g-class|clase g|\bg ?63\b|hilux|tacoma|4runner|lm002|hummer|raptor|jimny|samurai|pajero|montero|patrol|range rover|cherokee|gladiator|willys|\bcj-|blazer|fj cruiser|series i|discovery|amarok/],
  ["Pickup",/tacoma|hilux|\bf-1[05]0\b|silverado|\b1500\b|ranger|frontier|np300|navara|tundra|gladiator|cybertruck|r1t|maverick|colorado|\bc10\b|\bc20\b|el camino|\blobo\b|amarok|l200|triton/],
  ["Wagon",/avant|wagon|estate|shooting brake|sportwagon|\bbreak\b/],
  ["Restomod",/alfaholics|singer|restomod|gta-r|\beagle\b|reimagined/],
  ["Muscle",/mustang|camaro|challenger|charger|chevelle|pontiac gto|gto pontiac|'?cuda|barracuda|superbird|\bnova\b|firebird|trans am|\bgnx\b|el camino/],
  ["Electric",/tesla|taycan|\bleaf\b|ioniq|\bev6\b|\bid\.|e-tron|\bbolt\b|mach-e|lucid|rivian|polestar|nevera|evija|hummer ev|spectre|e-tech|\bi3\b|honda e\b|bz4x|\bi8\b/],
  ["Hot Hatch",/\bgti\b|type r|golf r|focus rs|fiesta st|clio.*(rs|v6|sport)|205 t16|5 turbo|integrale|gr yaris|i30 n|\ba112\b|abarth|cooper s|m[eé]gane r\.?s|\bcivic\b.*type/],
  ["SUV",/rav4|cr-v|tiguan|cayenne|macan|\burus\b|\bx[3-7]\b|\bgle\b|\bq[3-8]\b|tahoe|suburban|escalade|explorer|highlander|sequoia|telluride|santa fe|tucson|sportage|cx-[359]|cx-30|bentayga|cullinan|purosangue|levante|stelvio|dbx|evoque|kicks|juke|x-trail|navigator|durango|pathfinder|equinox|trax|compass|renegade|xc90|3008|formentor|outback|forester|hr-v|atlas|touareg|model [xy]\b/],
];
const TAG_LUX=/^(rolls-royce|bentley|maybach|cadillac|lincoln|genesis)$/;
const TAG_SPORT=/^(ferrari|lamborghini|porsche|mclaren|aston martin|lotus|maserati|alfa romeo|jaguar|lancia|abarth|pagani|koenigsegg|bugatti|alpine|tvr|noble|de tomaso|shelby|saleen|hennessey|ssc|rimac|gordon murray|spyker|ruf|alfaholics|bizzarrini|iso|cizeta|vector)$/;
// las categorías viejas en español se unifican con las del catálogo
Object.assign(CAT_REMAP,{"Británico":"British","Britanico":"British","Aleman":"German","Alemán":"German","Francés":"French","Frances":"French","Japonés":"JDM","Japones":"JDM","wagon":"Wagon","Off road":"Off Road","off road":"Off Road","Concepto":"Concept","Carreras":"Race"});
function suggestTags(brand,name,year){
  const b=String(brand||"").trim().toLowerCase(), n=(String(name||"")+" "+b).toLowerCase(), y=parseInt(year,10), out=[];
  const country=TAG_COUNTRY.find(([,re])=>re.test(b)); if(country) out.push(country[0]);
  if(y>1880&&y<2100){ out.push(y<2000?"Classic":"Modern"); out.push(Math.floor(y/10)*10+"s"); }
  TAG_TYPES.forEach(([t,re])=>{ if(re.test(n)&&!out.includes(t)) out.push(t); });
  // si todavía faltan, el carácter del coche según la marca
  const sporty=TAG_SPORT.test(b)||/\b(amg|black series|coupe|coupé|competizione|stradale|gullwing|spider|spyder|roadster|turbo|gt\w*|rs\d?|type r|sport\w*|sl\d*|sls|m\d)\b/.test(n);
  if(out.length<4){ out.push(TAG_LUX.test(b)?"Luxury":sporty?"Sports":"Daily"); }
  if(out.length<4&&TAG_SPORT.test(b)&&!out.includes("Sports")) out.push("Sports");
  return [...new Set(out)];
}
// coches con menos de 4 categorías: se completan con las sugeridas (no se quita ninguna)
function autoTagGarage(){
  if(readOnly||viewing||cloudPending) return 0;
  let changed=0;
  (cars||[]).forEach(c=>{
    const tags=Array.isArray(c.tags)?c.tags:[];
    if(tags.length>=4) return;
    const add=suggestTags(c.brand,c.name,c.year).filter(t=>!tags.includes(t));
    if(add.length){ c.tags=[...tags,...add]; changed++; }
  });
  if(changed){
    const all=new Set(categories); cars.forEach(c=>(c.tags||[]).forEach(t=>all.add(t))); categories=[...all];
    saveAll(); setTimeout(()=>toast(`Agregamos categorías a ${changed} coche${changed===1?"":"s"}`),900);
  }
  return changed;
}
// formulario: sugerencias en vivo; lo que quitas a mano no vuelve a aparecer
let editTagsRemoved=new Set(), editAutoTags=false, editAutoSet=new Set();
function autoEditTags(){
  if(!editAutoTags||!$("#editTagPick")) return;
  const sug=suggestTags($("#f-brand")?.value,$("#f-name")?.value,$("#f-year")?.value);
  let changed=false;
  // lo sugerido que ya no aplica (p. ej. antes de escribir el año) se retira
  [...editAutoSet].forEach(t=>{ if(!sug.includes(t)){ editTags.delete(t); editAutoSet.delete(t); changed=true; } });
  sug.forEach(t=>{ if(!editTagsRemoved.has(t)&&!editTags.has(t)){ editTags.add(t); editAutoSet.add(t); changed=true; } });
  if(changed) renderEditTags(sug);
  const note=$("#tagSugNote"); if(note) note.hidden=!sug.length;
}
function renderEditTags(sug){
  sug=sug||suggestTags($("#f-brand")?.value,$("#f-name")?.value,$("#f-year")?.value);
  const list=[...new Set([...editTags,...categories])];
  $("#editTagPick").innerHTML=list.map(t=>`<button type="button" class="tg ${editTags.has(t)?'on':''} ${sug.includes(t)?'sg':''}" data-tag="${esc(t)}" onclick="toggleEditTag(this.dataset.tag)">${esc(t)}</button>`).join("");
}
/* ---- categorías globales compartidas (Supabase: tabla shared_categories) ---- */
async function loadSharedCats(){
  if(!supa) return;
  try{
    const {data}=await supa.from("shared_categories").select("name");
    if(Array.isArray(data)) data.forEach(r=>{ const n=(r&&r.name||"").trim(); if(n && !categories.includes(n)) categories.push(n); });
  }catch(e){}
}
async function pushSharedCat(name){
  name=(name||"").trim(); if(!supa||!session||!name) return;
  try{ await supa.from("shared_categories").insert({name,created_by:session.user.id}); }catch(e){}
}
const CURR = {USD:"$",EUR:"€",MXN:"$",GBP:"£",JPY:"¥"};

/* ---- brand → models database (autocompletado; puedes escribir cualquier otro) ---- */
const MODELS={
"Ferrari":["125 S","166 MM","250 GT","250 GTO","250 Testa Rossa","250 California","275 GTB","288 GTO","308 GTB","328 GTB","348","F355","360 Modena","365 GTB/4 Daytona","456","458 Italia","458 Speciale","458 Spider","488 GTB","488 Pista","512 BB","550 Maranello","575M Maranello","599 GTB Fiorano","599 GTO","612 Scaglietti","812 Superfast","812 Competizione","California","California T","Enzo","F8 Tributo","F12 Berlinetta","F12tdf","F40","F50","F430","F430 Scuderia","FF","GTC4Lusso","LaFerrari","Mondial","Portofino","Purosangue","Roma","SF90 Stradale","Testarossa","296 GTB","Daytona SP3","12Cilindri"],
"Lamborghini":["350 GT","400 GT","Miura","Espada","Islero","Jarama","Urraco","Countach","Jalpa","LM002","Diablo","Murciélago","Gallardo","Reventón","Aventador","Aventador SVJ","Huracán","Huracán Performante","Huracán STO","Sián","Centenario","Veneno","Urus","Revuelto","Temerario"],
"Porsche":["356","911 Carrera","911 Turbo","911 GT3","911 GT3 RS","911 GT2 RS","911 Targa","912","914","924","928","944","968","959","Boxster","Cayman","Cayman GT4","Panamera","Cayenne","Macan","Taycan","Carrera GT","918 Spyder","935","962"],
"McLaren":["F1","MP4-12C","12C","540C","570S","600LT","620R","650S","675LT","720S","750S","765LT","GT","Artura","Senna","Speedtail","P1","P1 GTR","Elva","Sabre"],
"Aston Martin":["DB4","DB5","DB6","DB7","DB9","DB11","DB12","DBS","DBS Superleggera","Vantage","V8 Vantage","V12 Vantage","Vanquish","Virage","Rapide","Valkyrie","Valhalla","Vulcan","One-77","DB4 GT Zagato","Lagonda"],
"Bugatti":["Type 35","Type 41 Royale","Type 57","EB110","Veyron","Veyron Super Sport","Chiron","Chiron Super Sport","Divo","Centodieci","La Voiture Noire","Bolide","Tourbillon","Mistral"],
"Mercedes-Benz":["300SL Gullwing","300SL Roadster","190SL","280SL Pagoda","SLS AMG","SLR McLaren","AMG GT","AMG GT R","AMG GT Black Series","AMG One","C63 AMG","E63 AMG","G63 AMG","CLK GTR","190E 2.5-16 Evo II","S-Class","SL"],
"BMW":["2002","2002 Turbo","3.0 CSL","M1","E30 M3","E36 M3","E46 M3","E92 M3","M3 (G80)","M4","M5","M2","507","8 Series","850CSi","i8","Z3 M","Z4 M","M6","3.0 CSi"],
"Audi":["Ur-Quattro","Sport Quattro S1","RS2","RS3","RS4","RS6","R8","R8 V10","TT","S4","e-tron GT","RS e-tron GT"],
"Nissan":["Skyline GT-R R32","Skyline GT-R R33","Skyline GT-R R34","GT-R R35","Fairlady 240Z","280ZX","300ZX","350Z","370Z","Z","Silvia S13","Silvia S14","Silvia S15"],
"Toyota":["2000GT","Supra A70","Supra A80","GR Supra","AE86 Corolla","MR2","Celica","GR86","GR Yaris","GR Corolla","Land Cruiser"],
"Honda":["NSX (NA1)","NSX (NA2)","NSX (2017)","S2000","Civic Type R","Integra Type R","CRX","Prelude"],
"Acura":["NSX (1991)","NSX (2017)","Integra Type R","RSX Type S","TLX Type S"],
"Ford":["GT40","GT (2005)","GT (2017)","Mustang","Mustang Shelby GT350","Mustang Shelby GT500","Mustang Boss 302","Mustang Mach 1","RS200","Focus RS","Sierra Cosworth","Escort RS Cosworth","F-150 Raptor","Bronco"],
"Shelby":["Cobra 289","Cobra 427","Daytona Coupe","GT350","GT500"],
"Chevrolet":["Corvette C1","Corvette C2 Sting Ray","Corvette C3","Corvette C4","Corvette C5","Corvette C6","Corvette C7","Corvette C8","Corvette Z06","Corvette ZR1","Camaro","Camaro Z/28","Camaro ZL1","Chevelle SS","Bel Air","Nova","Impala","El Camino"],
"Dodge":["Viper","Viper ACR","Challenger","Challenger Hellcat","Charger","Charger Hellcat","Demon","Dart","Super Bee","Durango SRT"],
"Jaguar":["E-Type","XK120","XK140","XK150","XKSS","D-Type","C-Type","XJ220","XKR","F-Type","F-Type R","XJS","Mark 2"],
"Bentley":["Continental GT","Continental GTC","Flying Spur","Bentayga","Mulsanne","Arnage","Azure","Brooklands","Blower","R-Type Continental"],
"Rolls-Royce":["Phantom","Ghost","Wraith","Dawn","Spectre","Cullinan","Silver Shadow","Silver Cloud","Corniche","Camargue"],
"Maserati":["MC12","MC20","GranTurismo","GranCabrio","Ghibli","Quattroporte","Levante","3500 GT","Bora","Merak","Khamsin","Grecale","Shamal"],
"Alfa Romeo":["4C","8C Competizione","Giulia Quadrifoglio","Stelvio Quadrifoglio","GTV","Spider","33 Stradale","Montreal","Giulietta","Tipo 33","8C 2900B"],
"Lotus":["Elise","Exige","Evora","Esprit","Elan","Europa","Seven","Emira","Evija","Eleven"],
"Koenigsegg":["CC8S","CCR","CCX","Agera","Agera R","Agera RS","One:1","Regera","Jesko","Jesko Absolut","Gemera","CC850"],
"Pagani":["Zonda","Zonda R","Zonda Cinque","Huayra","Huayra BC","Huayra Roadster","Utopia"],
"Mazda":["RX-7 FB","RX-7 FC","RX-7 FD","RX-8","MX-5 Miata","Cosmo","787B"],
"Subaru":["Impreza WRX","WRX STI","22B STI","BRZ","Legacy","SVX"],
"Mitsubishi":["Lancer Evolution","Evo VI Tommi Mäkinen","3000GT","Eclipse","GTO"],
"Volkswagen":["Golf GTI","Golf R","Beetle","Corrado","Scirocco","Karmann Ghia","Type 2 Bus","W12"],
"Tesla":["Roadster (2008)","Model S","Model S Plaid","Model 3","Model X","Model Y","Cybertruck","Roadster (2020)"],
"Rimac":["Concept One","C_Two","Nevera"],
"Pininfarina":["Battista","Battista Anniversario"],
"Datsun":["240Z","260Z","510","2000 Roadster"],
"Lancia":["Stratos","Delta Integrale","037","Fulvia","Aurelia"]
};
const ERAS=[
  {key:"clasico",label:"Clásico (pre-1975)",test:y=>y<1975},
  {key:"retro",label:"Retro (1975–1999)",test:y=>y>=1975&&y<2000},
  {key:"moderno",label:"Moderno (2000–2014)",test:y=>y>=2000&&y<2015},
  {key:"actual",label:"Actual (2015+)",test:y=>y>=2015}
];
function eraOf(c){const y=parseInt(c.year,10);if(isNaN(y))return null;const e=ERAS.find(e=>e.test(y));return e?e.key:null;}
function eraLabel(k){const e=ERAS.find(e=>e.key===k);return e?e.label:"Sin año";}

let cars = [];
let irlCars = [];         // cars driven in real life — independent ranking
let categories = [...DEFAULT_CATS];
let combos = [];          // saved 5-car combos
let top100 = {};          // {carId: position}
let theme = "retro";
let activeTagFilters = new Set();
let tagPanelOpen = false;
let currentAct = "zoom";
let fivePick = [];        // working slot of car ids
let fiveBudget = 0;
let fiveN = 5;            // número de coches del garaje de ensueño
let fiveReal = false;    // modo realista (categorías distintas)
let fiveEra = "";        // filtro de época
let tierMap = {};        // {carId: "S"/"A"/"B"/"C"/"D"}
let tierFilter = "all";  // filtro de la tier list
let tierSel = null;      // coche seleccionado en la tier list
let brk = null;          // estado del torneo (bracket)
let fiveRoles = [];      // categorías requeridas por posición (modo realista)
let tierDragId = null;   // arrastre en tier list
let detailImgs = [];     // carrusel del detalle
let detailIdx = 0;
let tourState = null;
let profile = null;
let quizHidden = [];       // coches que el admin ocultó del quiz / podcast (por nombre)       // foto de perfil: una foto de un coche de tu colección
/* ---------- persistence ---------- */
/* ---------- Protección del garage ----------
   cloudLocked: la nube no respondió al cargar → no se guarda nada en la nube (evita subir un garage vacío).
   cloudCount: coches que había en la nube al cargar → no se sube un garage vacío encima de uno con coches. */
let cloudLocked=false, cloudCount=0;
/* cloudPending: se está viendo la copia local mientras llega la nube. Lo que edites en ese momento (cloudDirty)
   se guarda aquí y, al llegar la nube, se junta con lo que haya cambiado en otro dispositivo (mergeGarage). */
let cloudPending=false, cloudDirty=false, cloudBase=null;
const nCars=b=>((b&&b.cars)||[]).length+((b&&b.irlCars)||[]).length;
function localBlob(){ try{ const raw=localStorage.getItem("garage-data"); return raw?JSON.parse(raw):null; }catch(e){ return null; } }
function localBackup(){ try{ const raw=localStorage.getItem("garage-data-backup"); return raw?JSON.parse(raw):null; }catch(e){ return null; } }
async function saveAll(){
  if(readOnly) return;                       // viendo el garage de otro: no guardar
  const blob = {cars, irlCars, categories, combos, top100, theme, tierMap, profile, quizHidden};
  // respaldo local: si este guardado deja muchos menos coches que la copia anterior, se guarda la anterior aparte
  try{ const prev=localBlob(); if(nCars(prev)>nCars(blob)+2) localStorage.setItem("garage-data-backup", JSON.stringify({savedAt:Date.now(), data:prev})); }catch(e){}
  try{ localStorage.setItem("garage-data", JSON.stringify(blob)); }catch(e){}
  if(supa && session){
    if(cloudPending){ cloudDirty=true; return; }
    if(cloudLocked) return;
    if(cloudCount>=3 && nCars(blob)===0){ toast("No se guardó en la nube: el garage quedaría vacío"); return; }
    try{ const {error}=await supa.from("garages").upsert({user_id:session.user.id, data:blob, updated_at:new Date().toISOString()}); if(!error){ cloudCount=nCars(blob); cacheGarage(JSON.stringify(blob)); } }catch(e){}
  }
}
function cacheGarage(json){ if(session&&!viewing) kv.set("garage:"+session.user.id,{data:json,profile:myProfile}); }
const garageBlob=()=>({cars, irlCars, categories, combos, top100, theme, tierMap, profile, quizHidden});
/* Junta tres versiones: base (la copia con la que empezaste), mine (lo que editaste) y cloud (lo que hay en la nube).
   Coche por coche: gana tu edición si lo tocaste; si no, la nube. Lo agregado en cualquiera de los dos lados se conserva. */
function mergeGarage(base,mine,cloud){
  const J=x=>JSON.stringify(x===undefined?null:x), out={...cloud};
  for(const k of ["cars","irlCars"]){
    const B=new Map(((base&&base[k])||[]).map(c=>[c.id,J(k==="cars"?normalizeCar(JSON.parse(J(c))):normalizeIrl(JSON.parse(J(c))))])), M=new Map((mine[k]||[]).map(c=>[c.id,c]));
    const list=[];
    (cloud[k]||[]).forEach(c=>{ const m=M.get(c.id); if(!m){ if(!B.has(c.id)) list.push(c); return; }   // lo borraste tú, o es nuevo en la nube
      list.push(B.has(c.id)&&J(m)===B.get(c.id)?c:m); M.delete(c.id); });
    M.forEach((c,id)=>{ if(!B.has(id)||J(c)!==B.get(id)) list.push(c); });   // nuevo aquí, o borrado allá pero editado aquí
    out[k]=list;
  }
  for(const k of ["categories","combos","top100","theme","tierMap","profile","quizHidden"]) if(J(mine[k])!==J(base&&base[k])) out[k]=mine[k];
  return out;
}
function loadFromBlob(d){
  d=d||{};
  cars=(d.cars||[]).map(normalizeCar);
  irlCars=(d.irlCars||[]).map(normalizeIrl);
  categories=d.categories?.length?d.categories:[...DEFAULT_CATS];
  combos=d.combos||[]; top100=d.top100||{}; theme=d.theme||"retro"; tierMap=d.tierMap||{}; profile=d.profile&&d.profile.img?d.profile:null; quizHidden=Array.isArray(d.quizHidden)?d.quizHidden:[];
  // nueva identidad: Paddock por defecto hasta que el usuario elija otro tema a mano
  try{ if(localStorage.getItem("cc-theme-picked")!=="1") theme="paddock"; }catch(e){}
}
async function loadAll(){                     // garage local (invitado / cache)
  let raw=null;
  try{ raw=localStorage.getItem("garage-data"); }catch(e){}
  if(raw){ try{ loadFromBlob(JSON.parse(raw)); }catch(e){} return; }
  /* ---- migración automática desde la versión anterior (miGarageCoches_v1) ---- */
  try{
    const old=localStorage.getItem("miGarageCoches_v1");
    if(old){
      const arr=JSON.parse(old);
      if(Array.isArray(arr)&&arr.length){
        cars=arr.map(c=>{
          const n=normalizeCar(c);
          if(c.type && !n.tags.includes(c.type)) n.tags.unshift(c.type);
          return n;
        });
        cars.forEach(c=>c.tags.forEach(t=>{if(!categories.includes(t))categories.push(t);}));
        const oldTheme=localStorage.getItem("miGarageTheme");
        if(oldTheme && THEMES.some(t=>t.id===oldTheme)) theme=oldTheme;
        setTimeout(()=>toast(`Migrados ${cars.length} coches de tu garage anterior`),400);
      }
    }
  }catch(e){}
}
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,13);
function esc(s){return (s==null?"":String(s)).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));}
function downscale(file,maxW,cb){
  const rd=new FileReader();
  rd.onload=ev=>{const img=new Image();
    img.onload=()=>{const sc=Math.min(1,maxW/img.width);const cv=document.createElement("canvas");
      cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
      cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);cb(cv.toDataURL("image/jpeg",0.82));};
    img.src=ev.target.result;};
  rd.readAsDataURL(file);
}
function downscaleBlob(file,maxW,cb){
  const rd=new FileReader();
  rd.onload=ev=>{const img=new Image();
    img.onload=()=>{const sc=Math.min(1,maxW/img.width);const cv=document.createElement("canvas");
      cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);
      cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);cv.toBlob(b=>cb(b),"image/jpeg",0.82);};
    img.src=ev.target.result;};
  rd.readAsDataURL(file);
}
function blobToDataURL(blob){return new Promise(res=>{const r=new FileReader();r.onload=e=>res(e.target.result);r.readAsDataURL(blob);});}
async function uploadImage(blob){
  if(!supa||!session||!blob)return null;
  try{
    const path=session.user.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+".jpg";
    const {error}=await supa.storage.from("images").upload(path,blob,{contentType:"image/jpeg",cacheControl:"31536000"});
    if(error)return null;
    const {data}=supa.storage.from("images").getPublicUrl(path);
    return data.publicUrl;
  }catch(e){ return null; }
}
// devuelve una URL (almacenamiento en la nube) o un dataURL (invitado / respaldo)
function processImage(file,maxW){
  return new Promise(res=>{
    downscaleBlob(file,maxW||1400,async blob=>{
      if(!blob){res(null);return;}
      let url=null;
      if(supa&&session) url=await uploadImage(blob);
      if(!url) url=await blobToDataURL(blob);
      res(url);
    });
  });
}
/* Backward-compat guard: any older export (4 ratings, no tags, no new params,
   strings instead of numbers) is coerced into a safe shape without losing data. */
function normalizeCar(c){
  c=deepClean(c||{});
  c.id=c.id||uid(); c.created=c.created||Date.now();
  c.tags=Array.isArray(c.tags)?c.tags:[];
  c.specs=Array.isArray(c.specs)?c.specs:[];
  c.ratings=c.ratings&&typeof c.ratings==="object"?c.ratings:{};
  // coerce known params to numbers if present; leave missing ones missing
  PARAMS.forEach(p=>{ if(c.ratings[p]!=null && c.ratings[p]!=="") c.ratings[p]=Number(c.ratings[p]); });
  if(c.price==="") c.price=null;
  if(c.price!=null) c.price=Number(c.price);
  c.currency=c.currency||"USD";
  // las imágenes viven en los specs; c.image = portada elegida; cada spec tiene color
  if(Array.isArray(c.images) && c.images.length && !c.image){ const g=c.images[c.cover||0]||c.images[0]||{}; c.image=g.img||g||""; }
  c.specs=c.specs.map(s=>({id:s.id||uid(),title:s.title||"",details:s.details||"",color:s.color||"",images:Array.isArray(s.images)?s.images.filter(Boolean):[],rare:!!s.rare,story:s.story||"",storyTitle:s.storyTitle||""}));
  c.image=c.image||"";
  c.color=c.color||"";
  return c;
}
function normalizeIrl(c){
  c=deepClean(c||{});
  c.id=c.id||uid(); c.created=c.created||Date.now();
  c.ratings=c.ratings&&typeof c.ratings==="object"?c.ratings:{};
  IRL_PARAMS.forEach(p=>{ if(c.ratings[p]!=null && c.ratings[p]!=="") c.ratings[p]=Number(c.ratings[p]); });
  c.log=c.log&&typeof c.log==="object"?c.log:{place:"",date:"",note:""};
  c.image=c.image||"";
  return c;
}
function avgOf(c,params){
  const r=c.ratings||{};
  const vals=params.map(p=>r[p]).filter(v=>typeof v==="number");
  if(!vals.length) return 0;
  return vals.reduce((a,b)=>a+b,0)/vals.length;
}
function avg(c){ return avgOf(c,PARAMS); }
function irlAvg(c){ return avgOf(c,IRL_PARAMS); }
/* show 7 not 7.0, but 7.5 stays 7.5 */
function fmt(n){ return Number.isInteger(n)?String(n):n.toFixed(1); }
function money(c){
  if(c.price==null||c.price==="") return "—";
  const sym=CURR[c.currency]||"$";
  return sym+Number(c.price).toLocaleString("en-US");
}
function firstImg(c){
  if(c.image) return c.image;
  for(const s of (c.specs||[])) if(s.images?.length) return s.images[0];
  if(Array.isArray(c.images)&&c.images.length) return (c.images[0].img||c.images[0]);
  return null;
}
function allImgs(c){
  const out=[]; if(c.image) out.push(c.image);
  for(const s of (c.specs||[])) for(const im of (s.images||[])) if(!out.includes(im)) out.push(im);
  if(Array.isArray(c.images)) c.images.forEach(g=>{const im=g&&(g.img||g); if(im&&!out.includes(im))out.push(im);});
  return out;
}
function toast(msg){const t=$("#toast");t.textContent=(window.__i18n?window.__i18n.tr(msg):msg);t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1900);}
/* ---------- brand / model autocomplete ---------- */
function fillBrandList(){
  const bl=document.getElementById("brandList");
  if(bl) bl.innerHTML=Object.keys(MODELS).sort().map(b=>`<option value="${b}"></option>`).join("");
}
function fillModelList(brand){
  const ml=document.getElementById("modelList"); if(!ml)return;
  const key=Object.keys(MODELS).find(b=>b.toLowerCase()===(brand||"").trim().toLowerCase());
  ml.innerHTML=(key?MODELS[key]:[]).map(m=>`<option value="${m}"></option>`).join("");
}
/* ---------- precios de mercado ---------- */
function carQuery(brand,name){
  brand=(brand||"").trim(); name=(name||"").trim();
  if(brand && !name.toLowerCase().includes(brand.toLowerCase())) return brand+" "+name;
  return name||brand;
}
function priceSources(query){
  const q=encodeURIComponent(query);
  const slug=encodeURIComponent(query.toLowerCase().replace(/\s+/g," ").trim());
  return [
    {ic:"",name:"classic.com",desc:"Valor de mercado y ventas recientes",url:`https://www.classic.com/search/?q=${q}`},
    {ic:"",name:"Bring a Trailer",desc:"Subastas recientes y resultados",url:`https://bringatrailer.com/search/?s=${q}`},
    {ic:"",name:"Cars & Bids",desc:"Subastas modernas / enthusiast",url:`https://carsandbids.com/search/${slug}`},
    {ic:"",name:"RM Sotheby's",desc:"Subastas premium / coleccionables",url:`https://www.google.com/search?q=site:rmsothebys.com+${q}`},
    {ic:"",name:"Mecum",desc:"Clásicos y muscle cars",url:`https://www.google.com/search?q=site:mecum.com+${q}`},
    {ic:"",name:"Búsqueda general",desc:"Precio / a la venta",url:`https://www.google.com/search?q=${q}+price+for+sale`}
  ];
}
function showPriceMenu(query){
  if(!query){toast("Escribe marca o modelo primero");return;}
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>Precios · ${query}</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:13px;margin:0">Abre el valor de mercado y subastas recientes en sitios reales:</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${priceSources(query).map(s=>`<button class="btn" style="justify-content:flex-start;text-align:left" onclick="window.open('${s.url}','_blank','noopener')">
          <span style="font-size:18px">${s.ic}</span> <b>${s.name}</b>
          <span style="color:var(--ink-faint);font-weight:400;margin-left:auto">${s.desc}</span></button>`).join("")}
      </div>
    </div>
    <div class="mf"><button class="btn primary" onclick="closeAll()">Cerrar</button></div>`;
  $("#promptScrim").classList.add("show");
}
function openPriceMenu(id){const c=cars.find(x=>x.id===id);if(!c)return;showPriceMenu(carQuery(c.brand,c.name));}
function openPriceMenuFromForm(){showPriceMenu(carQuery($("#f-brand").value,$("#f-name").value));}
/* ======================================================================
   THEME
   ====================================================================== */
const THEMES=[
  {id:"paddock",label:"Paddock",c:"#e3a33b"},
  {id:"retro",label:"Garage retro",c:"#c0451f"},
  {id:"dark",label:"Oscuro deportivo",c:"#37c0ff"},
  {id:"light",label:"Claro minimalista",c:"#b5341d"},
  {id:"rosso",label:"Rosso Corsa",c:"#ff2a1a"},
];
function renderThemes(){
  try{ if(localStorage.getItem("cc-theme-picked")!=="1") theme="paddock"; }catch(e){}
  $("#themes").innerHTML=THEMES.map(t=>
    `<button data-th="${t.id}" class="${t.id===theme?'on':''}">
       <span class="swatch" style="background:${t.c}"></span>${t.label}</button>`).join("");
  document.querySelectorAll("#themes button").forEach(b=>b.onclick=()=>{
    try{ localStorage.setItem("cc-theme-picked","1"); }catch(e){}
    theme=b.dataset.th; document.body.dataset.theme=theme; renderThemes(); saveAll(); syncThemeMeta();
  });
  document.body.dataset.theme=theme;
}
/* ======================================================================
   GARAGE — filters, sort, render
   ====================================================================== */
function renderTagFilters(){
  const el=$("#tagFilters");
  const used=new Set(); cars.forEach(c=>(c.tags||[]).forEach(t=>used.add(t)));
  const list=[...new Set([...categories,...used])];
  // reflejar filtros activos en el botón
  const fb=$("#filterBtn");
  if(fb){ const n=activeTagFilters.size; fb.innerHTML="Filtrar"+(n?` (${n})`:""); fb.classList.toggle("primary",!!n); fb.classList.toggle("ghost",!n); }
  if(!list.length){ el.innerHTML=""; el.style.display="none"; tagPanelOpen=false; return; }
  el.style.display=tagPanelOpen?"flex":"none";
  if(!tagPanelOpen){ el.innerHTML=""; return; }
  const clearBtn=activeTagFilters.size?`<button class="chip" data-clear="1" style="opacity:.8">Limpiar ✕</button>`:"";
  el.innerHTML=list.map(t=>
    `<button class="chip ${activeTagFilters.has(t)?'on':''}" data-tag="${t}">${t}${activeTagFilters.has(t)?' <span class="x">×</span>':''}</button>`).join("")+clearBtn;
  el.querySelectorAll(".chip").forEach(c=>c.onclick=()=>{
    if(c.dataset.clear){ activeTagFilters.clear(); renderGarage(); return; }
    const t=c.dataset.tag;
    activeTagFilters.has(t)?activeTagFilters.delete(t):activeTagFilters.add(t);
    renderGarage();
  });
}
function toggleTagPanel(){ tagPanelOpen=!tagPanelOpen; renderTagFilters(); }
function getFilteredSorted(){
  const q=($("#search").value||"").toLowerCase().trim();
  let list=cars.filter(c=>{
    const hay=`${c.brand||""} ${c.name||""} ${c.year||""} ${categoriaDe(c)}`.toLowerCase();
    if(q && !hay.includes(q)) return false;
    if(activeTagFilters.size){
      const tags=new Set(c.tags||[]);
      for(const t of activeTagFilters) if(!tags.has(t)) return false;
    }
    return true;
  });
  const s=$("#sort").value;
  const num=v=>v==null||v===""?-Infinity:Number(v);
  list.sort((a,b)=>{
    switch(s){
      case"gen":{ const f=x=>{ const k=gen(x); return (k?k.marca+" "+k.familia:(x.brand||"")+" "+(x.name||"")).toLowerCase(); }, d=x=>{ const k=gen(x); return k&&k.gen?k.gen.desde:+x.year||0; }; return f(a).localeCompare(f(b),"es",{numeric:true})||d(a)-d(b)||(+a.year||0)-(+b.year||0); }
      case"name":return (a.name||"").localeCompare(b.name||"");
      case"priceHi":return num(b.price)-num(a.price);
      case"priceLo":return (a.price==null?Infinity:num(a.price))-(b.price==null?Infinity:num(b.price));
      case"recent":return (b.created||0)-(a.created||0);
      case"estilo":case"diseno":case"historia":case"rendimiento":case"exclusividad":case"deseo":
        return (b.ratings?.[s]||0)-(a.ratings?.[s]||0);
      default:return avg(b)-avg(a);
    }
  });
  return list;
}
// garage vacío: 6 coches del catálogo para empezar con un toque
async function garageSuggest(){
  const box=$("#garageSug"); if(!box) return;
  let cat=[]; try{ cat=await loadCatalogIndex(); }catch(e){}
  const pick=gmShuffle(cat.filter(e=>e.image)).slice(0,6); if(!pick.length||!$("#garageSug")) return;
  mkData=pick;
  $("#garageSug").innerHTML=`<div class="gm-start-k" style="margin:28px 0 12px">Para empezar · toca uno para agregarlo</div>
    <div class="gx-grid">${pick.map((e,i)=>`<button class="gx-c" onclick="addFromCatalog(${i})"><span class="gx-ph">${gmPh(e.image)}</span><b>${esc(e.name||"")}</b><span>${esc(e.brand||"")} · ${esc(String(e.year||""))}</span><i>＋</i></button>`).join("")}</div>`;
}
const garageVisible=()=>{ const el=$("#tab-garage"); return !!el&&el.style.display!=="none"; };
let garageStale=true, garageSeq=0;
const GARAGE_FIRST=24;   // lo que cabe en las primeras pantallas; el resto entra enseguida sin trabar nada
function verCategoria(t){ const s=$("#search"); s.value=s.value===t?"":t; renderGarage(); }
function renderGarage(){
  if(!garageVisible()){ garageStale=true; return; }   // no se dibuja lo que nadie está viendo
  garageStale=false; const seq=++garageSeq;
  renderTagFilters();
  const list=getFilteredSorted();
  $("#count").textContent=`${list.length} ${list.length===1?'coche':'coches'}`+
    (activeTagFilters.size?` · filtrando: ${[...activeTagFilters].join(", ")}`:"");
  const view=$("#garageView");
  if(!cars.length){
    view.innerHTML=`<div class="empty"><div class="big"></div>
      <h2>Tu garage está vacío</h2>
      <p>Empieza con un coche de la comunidad o agrega el tuyo desde cero.</p>
      <div class="gm-actions" style="justify-content:center"><button class="btn primary" onclick="openEdit()">＋ Añadir coche</button>${session?"":`<button class="btn" onclick="openAuth('signup')">Crear cuenta</button>`}</div>
      <div class="gx-sug" id="garageSug"></div></div>`;
    garageSuggest();
    return;
  }
  if(!list.length){
    view.innerHTML=`<div class="empty"><div class="big"></div><h2>Sin resultados</h2>
      <p>Prueba con otra búsqueda o quita filtros.</p></div>`;
    return;
  }
  const mode=garageMode();
  setTimeout(revealScan,0);
  view.innerHTML=ordenAviso()+garageStats()+(mode==="timeline"?garageTimeline(list):`<div class="grid">${list.slice(0,GARAGE_FIRST).map((c,i)=>carCard(c,i,list)).join("")}</div>`);
  if(mode!=="timeline"&&list.length>GARAGE_FIRST){
    const grid=view.querySelector(".grid");
    const more=from=>{ if(seq!==garageSeq||!grid.isConnected) return;
      grid.insertAdjacentHTML("beforeend",list.slice(from,from+30).map((c,k)=>carCard(c,from+k,list)).join(""));
      if(from+30<list.length) idle(()=>more(from+30),300); };
    idle(()=>more(GARAGE_FIRST),300);
  }
}
/* ---------- Garage: modo galería ---------- */
let gal={list:[],i:0,timer:null,front:"galA",playing:true};
const GAL_MS=6000;
function openGallery(){
  gal.list=getFilteredSorted().filter(c=>firstImg(c));
  if(!gal.list.length){ toast("No hay fotos para mostrar"); return; }
  gal.i=0; gal.playing=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el=$("#gal"); el.hidden=false; document.body.classList.add("gal-open");
  try{ el.requestFullscreen&&el.requestFullscreen().catch(()=>{}); }catch(e){}
  galShow(); galPlayUI();
}
function closeGallery(){
  const el=$("#gal"); if(!el||el.hidden) return;
  clearTimeout(gal.timer); el.hidden=true; document.body.classList.remove("gal-open");
  try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){}
}
function galShow(){
  const c=gal.list[gal.i]; if(!c) return;
  const back=gal.front==="galA"?"galB":"galA", img=$("#"+back);
  img.onload=()=>{ img.classList.add("on"); $("#"+gal.front).classList.remove("on"); gal.front=back; };
  img.src=firstImg(c); img.alt=((c.brand||"")+" "+(c.name||"")).trim();
  $("#galN").textContent=String(gal.i+1).padStart(2,"0")+" / "+String(gal.list.length).padStart(2,"0");
  $("#galNm").textContent=c.name||"Sin nombre";
  $("#galMt").textContent=[c.brand,c.year,c.color].filter(Boolean).join(" · ");
  showCredit($("#galCredit"),firstImg(c));
  const nx=gal.list[(gal.i+1)%gal.list.length]; if(nx){ const p=new Image(); p.src=firstImg(nx); }   // precarga
  const bar=$("#galBar"); bar.style.transition="none"; bar.style.width="0";
  clearTimeout(gal.timer);
  if(gal.playing){ requestAnimationFrame(()=>{ bar.style.transition="width "+GAL_MS+"ms linear"; bar.style.width="100%"; }); gal.timer=setTimeout(()=>galStep(1),GAL_MS); }
}
function galStep(d){ gal.i=(gal.i+d+gal.list.length)%gal.list.length; galShow(); }
function galToggle(){ gal.playing=!gal.playing; galPlayUI(); galShow(); }
function galPlayUI(){ const b=$("#galPlay"); if(b){ b.textContent=gal.playing?"Pausa":"Reproducir"; b.setAttribute("aria-label",b.textContent); } }
document.addEventListener("keydown",e=>{
  if($("#gal").hidden) return;
  if(e.key==="Escape"){ e.preventDefault(); closeGallery(); }
  else if(e.key==="ArrowRight"){ e.preventDefault(); galStep(1); }
  else if(e.key==="ArrowLeft"){ e.preventDefault(); galStep(-1); }
  else if(e.key===" "){ e.preventDefault(); galToggle(); }
});
document.addEventListener("fullscreenchange",()=>{ if(!document.fullscreenElement&&!$("#gal").hidden&&document.body.classList.contains("gal-open")) closeGallery(); });
/* ---------- Garage: catálogo imprimible ---------- */
// fotos y versiones de un lote: la versión elegida (portada) manda; las pequeñas muestran primero las otras versiones
function pcLayout(c){
  const specs=(c.specs||[]).filter(sp=>sp&&((sp.images||[]).length||sp.color||sp.title||sp.details));
  const big=firstImg(c);
  let ci=specs.findIndex(sp=>(sp.images||[]).includes(big)); if(ci<0) ci=0;
  const versions=specs.map((sp,k)=>({s:sp,cover:k===ci})).sort((x,y)=>(y.cover?1:0)-(x.cover?1:0));
  const listed=versions.filter(v=>v.s.color||v.s.details||v.s.rare||(versions.length>1&&v.s.title));   // sin datos no se listan
  const used=new Set([big]), small=[];
  versions.filter(v=>!v.cover).forEach(v=>{ const u=(v.s.images||[]).find(x=>!used.has(x)); if(u&&small.length<4){ used.add(u); small.push({url:u,label:v.s.color||v.s.title||""}); } });
  const sel=versions.find(v=>v.cover);
  allImgs(c).filter(u=>!used.has(u)).sort((x,y)=>((sel&&(sel.s.images||[]).includes(y))?1:0)-((sel&&(sel.s.images||[]).includes(x))?1:0))
    .forEach(u=>{ if(small.length<4){ used.add(u); small.push({url:u,label:""}); } });
  return {big,small,versions:listed};
}
async function printCatalog(){
  const list=getFilteredSorted(); if(!list.length){ toast("No hay coches para el catálogo"); return; }
  const owner=viewing?viewing.username:(myProfile?myProfile.username:"");
  const fecha=new Date().toLocaleDateString(LANG_CODE(),{day:"numeric",month:"long",year:"numeric"});
  let el=document.getElementById("printCat"); if(!el){ el=document.createElement("div"); el.id="printCat"; document.body.appendChild(el); }
  const rows=c=>PARAMS.filter(p=>c.ratings?.[p]!=null).map(p=>`<div class="pc-r"><span>${PARAM_LABELS[p]}</span><b>${c.ratings[p]}</b></div>`).join("");
  el.innerHTML=`<section class="pc-cover">
      <div class="pc-k">Catálogo de la colección</div>
      <h1>Mi <em>Garage</em></h1>
      <div class="pc-meta">${owner?"@"+esc(owner)+" · ":""}${list.length} ${list.length===1?"coche":"coches"} · ${esc(fecha)}</div>
      ${firstImg(list[0])?`<img src="${esc(firstImg(list[0]))}" alt="">`:""}
    </section>
    ${list.map((c,i)=>{ const a=avg(c), L=pcLayout(c), vers=L.versions;
      return `<article class="pc-car">
        <div class="pc-lot">Lote ${String(i+1).padStart(2,"0")}${vers.some(v=>v.s.rare)?' · <b>One-off</b>':""}</div>
        <div class="pc-photos n${L.small.length}">
          ${L.big?`<img class="pc-ph" src="${esc(L.big)}" alt="">`:'<div class="pc-ph pc-empty"></div>'}
          ${L.small.length?`<div class="pc-mini">${L.small.map(x=>`<figure><img src="${esc(x.url)}" alt="">${x.label?`<figcaption>${esc(x.label)}</figcaption>`:""}</figure>`).join("")}</div>`:""}
        </div>
        <div class="pc-info">
          <div><h2>${esc(c.name||"Sin nombre")}</h2>
            <div class="pc-sub">${esc(c.brand||"")} ${esc(String(c.year||""))}${(c.tags||[]).length?" · "+c.tags.slice(0,4).map(esc).join(" · "):""}</div>
            ${vers.length?`<ul class="pc-vers">${vers.slice(0,4).map(v=>`<li${v.cover?' class="sel"':""}>
                ${v.cover&&vers.length>1?'<span class="pc-mark">Elegida</span>':""}${v.s.rare?'<span class="pc-mark one">One-off</span>':""}
                <b>${esc(v.s.color||v.s.title||"Versión")}</b>${v.s.color&&(v.s.storyTitle||v.s.title)?" · "+esc(v.s.storyTitle||v.s.title):""}${v.s.details?` <em>${esc(v.s.details)}</em>`:""}
              </li>`).join("")}${vers.length>4?`<li class="more">y ${vers.length-4} versiones más</li>`:""}</ul>`:""}
          </div>
          <div class="pc-side"><div class="pc-price">${money(c)}</div>${a?`<div class="pc-avg">${a.toFixed(1)} / 10</div>`:""}<div class="pc-rs">${rows(c)}</div></div>
        </div>
      </article>`; }).join("")}`;
  toast("Preparando el catálogo…");
  // espera a que carguen las fotos (máx. 6 s) antes de abrir el diálogo de impresión
  await Promise.race([Promise.all([...el.querySelectorAll("img")].map(im=>im.complete?0:new Promise(r=>{ im.onload=im.onerror=r; }))), new Promise(r=>setTimeout(r,6000))]);
  document.body.classList.add("printing");
  window.print();
  setTimeout(()=>document.body.classList.remove("printing"),500);
}
/* ---------- Garage: cifras y línea de tiempo ---------- */
function garageMode(){ try{ return localStorage.getItem("cc-garage-view")||"grid"; }catch(e){ return "grid"; } }
function setGarageMode(m){ try{ localStorage.setItem("cc-garage-view",m); }catch(e){} renderGarage(); }
function decadeOf(c){ const y=parseInt(c.year,10); return y>1880&&y<2100?Math.floor(y/10)*10:null; }
function modeOf(arr){ const m=new Map(); arr.forEach(v=>{ if(v!=null&&v!=="") m.set(v,(m.get(v)||0)+1); }); let best=null,n=0; m.forEach((k,v)=>{ if(k>n){best=v;n=k;} }); return best==null?null:{value:best,count:n}; }
function garageStats(){
  if(!cars.length) return "";
  // valor estimado en la moneda más usada de la colección
  const cur=(modeOf(cars.filter(c=>c.price!=null).map(c=>c.currency))||{value:"USD"}).value;
  const total=cars.filter(c=>c.price!=null&&c.currency===cur).reduce((a,c)=>a+Number(c.price||0),0);
  const dec=modeOf(cars.map(decadeOf)), brand=modeOf(cars.map(c=>(c.brand||"").trim()));
  const rated=cars.map(avg).filter(Boolean), mean=rated.length?rated.reduce((a,b)=>a+b,0)/rated.length:0;
  const fmtMoney=n=>n>=1e6?(CURR[cur]||"$")+(n/1e6).toFixed(n>=1e7?0:1)+" M":(CURR[cur]||"$")+Math.round(n).toLocaleString("en-US");
  const mode=garageMode();
  const cell=(k,v,sub)=>`<div class="gs-cell"><div class="gs-v">${v}</div><div class="gs-k">${k}</div>${sub?`<div class="gs-s">${sub}</div>`:""}</div>`;
  return `<section class="gstats" aria-label="Tu colección en cifras">
    <div class="gs-head"><h2 class="gs-title">${viewing?"Su colección en cifras":"Tu colección en cifras"}</h2>
      <div class="gs-actions"><button class="btn sm" onclick="openGallery()">Modo galería</button>
      <div class="gs-toggle" role="group" aria-label="Vista">
        <button class="${mode==="grid"?"on":""}" aria-pressed="${mode==="grid"}" onclick="setGarageMode('grid')">Cuadrícula</button>
        <button class="${mode==="timeline"?"on":""}" aria-pressed="${mode==="timeline"}" onclick="setGarageMode('timeline')">Línea de tiempo</button>
      </div></div></div>
    <div class="gs-row">
      ${cell("Coches",cars.length)}
      ${total?cell("Valor estimado",fmtMoney(total),cur):""}
      ${dec?cell("Década favorita",dec.value+"s",dec.count+" coches"):""}
      ${brand?cell("Marca más presente",esc(brand.value),brand.count+" coches"):""}
      ${mean?cell("Promedio",mean.toFixed(1),"de 10"):""}
    </div></section>`;
}
function garageTimeline(list){
  const groups=new Map();
  list.forEach(c=>{ const d=decadeOf(c); const k=d==null?"none":d; if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(c); });
  const keys=[...groups.keys()].sort((a,b)=>a==="none"?1:b==="none"?-1:a-b);
  return `<div class="tl">${keys.map(k=>{
    const items=groups.get(k).slice().sort((a,b)=>(parseInt(a.year,10)||0)-(parseInt(b.year,10)||0));
    return `<section class="tl-dec">
      <div class="tl-label"><span class="tl-y">${k==="none"?"Sin año":k+"s"}</span><span class="tl-n">${items.length} ${items.length===1?"coche":"coches"}</span></div>
      <div class="tl-row">${items.map(c=>{ const img=firstImg(c);
        return `<button class="tl-car" onclick="openDetail('${c.id}')">
          <span class="tl-ph">${img?`<img src="${esc(th(img,320))}" alt="" loading="lazy" decoding="async">`:'<span class="noimg"></span>'}</span>
          <span class="tl-nm">${esc(c.name||"Sin nombre")}</span>
          <span class="tl-mt">${esc(c.brand||"")} ${esc(String(c.year||""))}</span>
        </button>`; }).join("")}</div>
    </section>`; }).join("")}</div>`;
}
function stripHTML(items){
  let its=(items||[]).filter(x=>x&&x.image);
  // ordena por # de fotos (conserva la version mas completa al dedup)
  its.sort((a,b)=>((b.images?b.images.length:1)-(a.images?a.images.length:1)));
  const seenImg=new Set(), seenCol=new Set(), out=[];
  its.forEach(x=>{
    const col=(x.color||"").trim().toLowerCase();
    if(seenImg.has(x.image)) return;          // misma foto
    if(col && seenCol.has(col)) return;        // mismo color
    seenImg.add(x.image); if(col) seenCol.add(col); out.push(x);
  });
  if(out.length<2) return "";
  return '<div class="vstrip">'+out.slice(0,6).map(x=>
    '<span class="vthumb"><img src="'+esc(th(x.image,80))+'" loading="lazy" decoding="async" alt="">'+
    (x.color?'<span class="vcap">'+esc(x.color)+'</span>':'')+'</span>').join("")+'</div>';
}
function garageStrip(c){ return stripHTML((c.specs||[]).filter(s=>s.images&&s.images.length).map(s=>({image:s.images[0],color:s.color,title:s.title,images:s.images}))); }
function catStrip(e){ try{ return stripHTML(catVariants(e)); }catch(err){ return ""; } }
function carCard(c,i,list){
  const img=firstImg(c);
  const a=avg(c);
  const showRank=$("#sort").value!=="name"&&$("#sort").value!=="recent";
  const bars=PARAMS.filter(p=>c.ratings?.[p]!=null).slice(0,6).map(p=>{
    const v=c.ratings[p];
    return `<div class="barrow"><span class="lab">${PARAM_LABELS[p]}</span>
      <span class="track"><span class="fill" style="width:${v*10}%"></span></span><span class="v">${v}</span></div>`;
  }).join("");
  const tags=(c.tags||[]).slice(0,4).map(t=>`<span class="tag">${esc(t)}</span>`).join("");
  return `<article class="car">
    <div class="ph" onclick="openDetail('${c.id}')">
      ${img?`<img src="${esc(th(img,360))}" alt="${esc(((c.brand||"")+" "+(c.name||"")).trim())}" loading="lazy" decoding="async">`:`<div class="noimg"></div>`}
      ${showRank?`<div class="rankbadge">#${i+1}</div>`:""}
      ${a?`<div class="avgbadge">★ ${a.toFixed(1)}</div>`:""}${garageStrip(c)}
    </div>
    <div class="body">
      <div class="nm" onclick="openDetail('${c.id}')" style="cursor:pointer">${esc(c.name||"Sin nombre")}</div>
      <div class="meta"><b>${esc(c.brand||"—")}</b> <span>${esc(c.year||"")}</span> <span>${money(c)}</span>${c.color?` <span>· ${esc(c.color)}</span>`:''}</div>
      ${categoriaDe(c)?`<button class="gencat" data-c="${esc(categoriaDe(c))}" onclick="event.stopPropagation();verCategoria(this.dataset.c)">${esc(categoriaDe(c))}</button>`:""}
      ${tags?`<div class="tags">${tags}</div>`:""}
      <div class="bars">${bars}</div>
      <div class="acts">
        ${readOnly?`<button class="btn primary sm" onclick="grabFromViewed('${c.id}')">A mi garage</button>`
                  :`<button class="btn ghost sm" onclick="openEdit('${c.id}')">✎ Editar</button>`}
        <button class="btn ghost sm" onclick="openPriceMenu('${c.id}')">Precio</button>
        <button class="btn ghost sm" onclick="openDetail('${c.id}')">Ver</button>
      </div>
    </div>
  </article>`;
}
/* ======================================================================
   DETAIL
   ====================================================================== */
function openDetail(id){
  const c=cars.find(x=>x.id===id); if(!c)return;
  const imgs=allImgs(c);
  detailImgs=imgs; detailIdx=0;
  const bars=PARAMS.filter(p=>c.ratings?.[p]!=null).map(p=>{
    const v=c.ratings[p];
    return `<div class="barrow" style="font-size:13px"><span class="lab" style="width:100px">${PARAM_LABELS[p]}</span>
      <span class="track" style="height:8px"><span class="fill" style="width:${v*10}%"></span></span>
      <span class="v" style="width:24px;font-size:14px">${v}</span></div>`;
  }).join("");
  const specs=(c.specs||[]).map((s,si)=>`
    <div class="specsec">
      <strong>${esc(s.title||"Versión")}</strong>${s.color?` <span class="tag">${esc(s.color)}</span>`:""}
      ${s.details?`<div style="color:var(--ink-dim);font-size:13px">${esc(s.details)}</div>`:""}
      ${s.images?.length?`<div class="specthumbs">${s.images.map(im=>`<img src="${esc(th(im,80))}" alt="" loading="lazy">`).join("")}<span class="spec-sug" id="specSug-${si}"></span></div>`:`<div class="specthumbs"><span class="spec-sug" id="specSug-${si}"></span></div>`}
      ${readOnly?"":`<button type="button" class="spec-find" onclick="openResearch(versionProfile(${JSON.stringify(c.brand||"").replace(/"/g,"&quot;")},${JSON.stringify(c.name||"").replace(/"/g,"&quot;")},${JSON.stringify(String(c.year||"")).replace(/"/g,"&quot;")},cars.find(x=>x.id==='${c.id}').specs[${si}]).queries[0],{kind:'car',id:'${c.id}',spec:${si}})">Buscar fotos de esta versión</button>`}
    </div>`).join("");
  $("#detailModal").innerHTML=`
    <div class="mh"><span class="eyebrow">${esc(c.brand||"")}${c.year?" · "+esc(String(c.year)):""}</span>
      <button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div class="detailhead">
        <div class="big">${esc(c.name||"Coche")}</div>
        <div style="margin-left:auto;text-align:right">
          <div style="font-family:var(--display);font-size:40px;line-height:.9">★ ${avg(c).toFixed(1)}</div>
          <div style="color:var(--ink-faint);font-size:12px">promedio</div>
        </div>
      </div>
      ${(c.tags||[]).length?`<div class="tags" style="margin-bottom:6px">${c.tags.map(t=>`<span class="tag">${t}</span>`).join("")}</div>`:""}
      <div class="detailgrid">
        <div>
          ${imgs.length?`<div class="carousel">
            ${imgs.length>1?`<button class="cnav prev" onclick="detailImg(-1)">‹</button><button class="cnav next" onclick="detailImg(1)">›</button>`:''}
            <img id="detailMainImg" src="${esc(th(imgs[0],1100))}" alt="">
            ${imgs.length>1?`<div class="cdots">${imgs.map((_,i)=>`<span class="${i===0?'on':''}" onclick="detailGo(${i})"></span>`).join("")}</div>`:''}
          </div>${imgs.length>1?`<div style="text-align:center;color:var(--ink-faint);font-size:11px;margin-top:6px">${imgs.length} fotos · desliza o usa las flechas</div>`:''}`:`<div class="dropimg">Sin fotos</div>`}
          <div class="photo-credit" id="detailCredit"></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div><div style="color:var(--ink-faint);font-size:12px;text-transform:uppercase;letter-spacing:1px">Valor</div>
            <div style="font-family:var(--display);font-size:30px">${money(c)}</div></div>
          <div class="bars">${bars}</div>
          ${c.notes?`<div><div style="color:var(--ink-faint);font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Notas</div>
            <div style="font-size:14px;color:var(--ink-dim)">${esc(c.notes)}</div></div>`:""}
          ${specs}
        </div>
      </div>
    </div>
    <div class="mf">
      ${readOnly?'':`<button class="btn ghost danger" onclick="delCar('${c.id}')">Eliminar</button>`}
      <button class="btn ghost" onclick="openPriceMenu('${c.id}')">Precios</button>
      ${readOnly?'':`<button class="btn primary" onclick="openEdit('${c.id}')">Editar</button>`}
    </div>`;
  $("#detailScrim").classList.add("show");
  afterDetail(c);
}
function afterDetail(c){
  showCredit($("#detailCredit"),detailImgs[detailIdx]);
  if(readOnly) return;
  // versiones con 0 o 1 foto: sugerencias que respetan su color / chasis, dentro de la propia versión
  (c.specs||[]).forEach((sp,si)=>{
    if((sp.images||[]).length>1) return;
    const prof=versionProfile(c.brand,c.name,c.year,sp);
    versionSearch(c.brand,c.name,prof,new Set(allImgs(c))).then(res=>{
      const box=document.getElementById("specSug-"+si); if(!box) return;
      const good=res.filter(r=>r.match).slice(0,4); if(!good.length) return;
      specSug[si]={carId:c.id,list:good,picked:new Set(good.map((_,k)=>k))};
      box.innerHTML=good.map((r,k)=>`<button type="button" class="ss-c" aria-pressed="true" title="Sugerida · ${esc(r.author)}${r.license?" · "+esc(r.license):""}" onclick="toggleSpecSug(${si},${k})"><img src="${esc(r.thumb)}" alt="" loading="lazy"></button>`).join("")+
        `<button type="button" class="btn sm ss-add" onclick="addSpecSug(${si})">Agregar sugeridas</button>`;
    }).catch(()=>{});
  });
}
let specSug={};
function toggleSpecSug(si,k){ const g=specSug[si]; if(!g) return; g.picked.has(k)?g.picked.delete(k):g.picked.add(k);
  document.querySelectorAll(`#specSug-${si} .ss-c`).forEach((b,j)=>b.setAttribute("aria-pressed",String(g.picked.has(j)))); }
async function addSpecSug(si){
  const g=specSug[si]; if(!g) return; const c=cars.find(x=>x.id===g.carId); const sp=c&&c.specs[si]; if(!sp) return;
  const picked=[...g.picked].map(k=>g.list[k]).filter(Boolean); if(!picked.length){ toast("Elige al menos una foto"); return; }
  toast("Guardando fotos…"); const urls=await finalizeImages(picked); if(!urls.length) return;
  sp.images=sp.images||[]; urls.forEach(u=>{ if(!sp.images.includes(u)) sp.images.push(u); });
  if(!c.image) c.image=sp.images[0];
  saveAll(); upsertCatalog(c); renderGarage(); openDetail(c.id); toast(urls.length+" fotos agregadas a la versión");
}
function detailImg(d){
  if(detailImgs.length<2)return;
  detailIdx=(detailIdx+d+detailImgs.length)%detailImgs.length;
  const im=document.getElementById("detailMainImg"); if(im)im.src=th(detailImgs[detailIdx],1100);
  document.querySelectorAll("#detailModal .cdots span").forEach((s,i)=>s.classList.toggle("on",i===detailIdx));
  showCredit($("#detailCredit"),detailImgs[detailIdx]);
}
function detailGo(i){
  if(i<0||i>=detailImgs.length)return;
  detailIdx=i; const im=document.getElementById("detailMainImg"); if(im)im.src=th(detailImgs[detailIdx],1100);
  showCredit($("#detailCredit"),detailImgs[detailIdx]);
  document.querySelectorAll("#detailModal .cdots span").forEach((s,j)=>s.classList.toggle("on",j===detailIdx));
}
/* ======================================================================
   ADD / EDIT
   ====================================================================== */
let editCoverImg="", editSpecs=[], editTags=new Set();
function openEdit(id){
  if(readOnly){toast("Estás viendo otro garage (solo lectura)");return;}
  const c=id?cars.find(x=>x.id===id):null;
  editSpecs=c?JSON.parse(JSON.stringify(c.specs||[])):[];
  editSpecs.forEach(s=>{s.color=s.color||"";s.images=s.images||[];s.story=s.story||"";s.storyTitle=s.storyTitle||"";s.rare=!!s.rare;});
  if(!editSpecs.length) editSpecs=[{id:uid(),title:"",details:"",color:"",images:[]}]; // al crear, pide color/datos
  editCoverImg=c?.image||"";
  // si la portada actual no está en ninguna versión, métela para poder gestionarla
  if(editCoverImg && !editSpecs.some(s=>(s.images||[]).includes(editCoverImg))){ editSpecs[0].images.unshift(editCoverImg); if(!editSpecs[0].color)editSpecs[0].color=c?.color||""; }
  editTags=new Set(c?.tags||[]); editTagsRemoved=new Set(); editAutoSet=new Set(); editAutoTags=!c||(c.tags||[]).length<4;
  const r=c?.ratings||{};
  const ratingInputs=PARAMS.map(p=>{
    const v=r[p]??7;
    return `<div class="rate">
      <label>${PARAM_LABELS[p]} <span class="num" id="num-${p}">${fmt(v)}</span></label>
      <input type="range" min="0.5" max="10" step="0.5" value="${v}" id="r-${p}"
        oninput="document.getElementById('num-${p}').textContent=(this.value%1?Number(this.value).toFixed(1):this.value)">
    </div>`;
  }).join("");
  const catChips=()=>{
    const list=[...new Set([...categories,...editTags])];
    return list.map(t=>`<button type="button" class="tg ${editTags.has(t)?'on':''}" data-tag="${t}"
      onclick="toggleEditTag('${t.replace(/'/g,"\\'")}')">${t}</button>`).join("");
  };
  $("#editModal").innerHTML=`
    <div class="mh"><h3>${c?'Editar coche':'Añadir coche'}</h3>
      <button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      ${c?"":qkHTML()}<datalist id="colorList"></datalist>
      <div class="three">
        <div class="field"><label>Marca</label><input id="f-brand" list="brandList" autocomplete="off" maxlength="40" value="${esc(c?.brand||"")}" placeholder="Ferrari"></div>
        <div class="field"><label>Año</label><input id="f-year" inputmode="numeric" maxlength="4" value="${c?.year||""}" placeholder="2014"></div>
        <div class="field"><label>Valor</label><input id="f-price" type="number" value="${c?.price??""}" placeholder="700000"></div>
      </div>
      <div class="two">
        <div class="field"><label>Modelo / Nombre *</label><input id="f-name" list="modelList" autocomplete="off" maxlength="90" value="${esc(c?.name||"")}" placeholder="458 Speciale"></div>
        <div class="field"><label>Moneda</label>
          <select id="f-curr">${Object.keys(CURR).map(k=>`<option value="${k}" ${c?.currency===k?'selected':''}>${k} ${CURR[k]}</option>`).join("")}</select>
        </div>
      </div>
      <div class="genbox" id="genBox" hidden aria-live="polite"></div>
      <div class="sug" id="carSug" hidden aria-live="polite"></div>
      <div class="ficha" id="fichaBox" hidden></div>
      <button class="btn sm ghost" type="button" onclick="openPriceMenuFromForm()" style="align-self:flex-start">Ver precios de mercado</button>
      <div class="field"><label>Categorías / Tags</label>
        <p class="tag-note" id="tagSugNote" hidden>Sugerimos categorías por la marca, el año y el modelo (con borde). Toca una para quitarla o agrega las tuyas.</p>
        <div class="tagpick" id="editTagPick">${catChips()}</div>
        <div style="display:flex;gap:8px;margin-top:8px">
          <input id="f-newtag" class="ctrl" style="flex:1" placeholder="Nueva categoría…">
          <button class="btn sm" type="button" onclick="addNewTagFromEdit()">＋ Crear</button>
        </div>
      </div>
      <div class="field"><label>Versiones, color y fotos — toca una foto para ponerla de ★ portada</label>
        <div id="specsBox" style="display:flex;flex-direction:column;gap:10px"></div>
        <button class="btn sm" type="button" onclick="addSpec()" style="margin-top:8px">＋ Añadir otra versión</button>
      </div>
      <details class="more"${c?" open":""}><summary>Calificación (1 – 10)</summary>
        <div class="ratings">${ratingInputs}</div>
      </details>
      <div class="field"><label>Notas</label><textarea id="f-notes" placeholder="Por qué te gusta, recuerdos, specs…">${esc(c?.notes||"")}</textarea></div>
    </div>
    <p class="regla" id="reglaBox" aria-live="polite"></p>
    <div class="mf">
      ${c?`<button class="btn ghost" style="color:var(--accent)" onclick="delCar('${c.id}')">Eliminar</button>`:""}
      <button class="btn ghost" onclick="closeAll()">Cancelar</button>
      <button class="btn primary" onclick="saveCar('${c?.id||''}')">Guardar</button>
    </div>`;
  // wire autocomplete
  fillBrandList(); fillModelList(c?.brand||"");
  $("#f-brand").addEventListener("input",e=>fillModelList(e.target.value));
  renderSpecs();
  $("#editScrim").classList.add("show");
  ["f-brand","f-name","f-year"].forEach(id=>{ const el=document.getElementById(id); if(el){ el.addEventListener("input",autoEditTags); el.addEventListener("change",autoEditTags); } });
  autoEditTags();
  initCarSuggest(!!c);
  qkPuse={}; if(!c) qkInit(); else cargarFichas();
  ["f-brand","f-name","f-year"].forEach(id=>document.getElementById(id).addEventListener("input",qkCampos)); ordenInit(c); qkCampos();
}
function toggleEditTag(t){ editAutoSet.delete(t); if(editTags.has(t)){ editTags.delete(t); editTagsRemoved.add(t); } else { editTags.add(t); editTagsRemoved.delete(t); }$("#editTagPick").querySelectorAll(".tg").forEach(b=>b.classList.toggle("on",editTags.has(b.dataset.tag)));}
function addNewTagFromEdit(){
  const v=$("#f-newtag").value.trim(); if(!v)return;
  if(!categories.includes(v)) categories.push(v);
  pushSharedCat(v);   // compartir con todos
  editTags.add(v); $("#f-newtag").value="";
  // re-render chip row
  const list=[...new Set([...categories,...editTags])];
  $("#editTagPick").innerHTML=list.map(t=>`<button type="button" class="tg ${editTags.has(t)?'on':''}" data-tag="${t}" onclick="toggleEditTag('${t.replace(/'/g,"\\'")}')">${t}</button>`).join("");
  saveAll();
}
function renderSpecs(){
  const box=$("#specsBox"); if(!box) return; setTimeout(qkRegla,0);
  box.innerHTML=editSpecs.map((s,i)=>`
    <div class="specsec">
      <div class="three">
        <div class="field"><label>Versión / Edición</label><input value="${esc(s.title||'')}" oninput="editSpecs[${i}].title=this.value" placeholder="ej. 458 Speciale"></div>
        <div class="field"><label>Color</label><input list="colorList" autocomplete="off" value="${esc(s.color||'')}" oninput="editSpecs[${i}].color=this.value" placeholder="ej. Giallo"></div>
        <div class="field"><label>Detalles (VIN, motor…)</label><input value="${esc(s.details||'')}" oninput="editSpecs[${i}].details=this.value"></div>
      </div>
      <label class="rare-toggle"><input type="checkbox" ${s.rare?'checked':''} onchange="editSpecs[${i}].rare=this.checked;toggleSpecStory(${i},this.checked)"> One-off / a medida (pieza especial)</label>
      <div class="field spec-story" id="specstory-${i}" style="${s.rare?'':'display:none'}"><label>Título de la historia (para Rarezas)</label><input value="${esc(s.storyTitle||'')}" oninput="editSpecs[${i}].storyTitle=this.value" placeholder="ej. El único en este color" style="margin-bottom:8px"><label>Historia / deep-dive (para Rarezas)</label><textarea oninput="editSpecs[${i}].story=this.value" placeholder="Cuenta por qué es especial: pedido a medida, one-of-one, historia, specs únicas…">${esc(s.story||'')}</textarea></div>
      <div class="specthumbs">${(s.images||[]).map((im,j)=>`<div class="spthumb ${im===editCoverImg?'cover':''}">
          <img src="${esc(th(im,80))}" title="Poner de portada" onclick="setCoverImg(${i},${j})">
          ${im===editCoverImg?'<span class="cv">★ portada</span>':''}
          <button type="button" class="rm" title="Quitar" onclick="removeSpecImg(${i},${j})">×</button>
        </div>`).join("")||'<span style="color:var(--ink-faint);font-size:12px">Sin fotos en esta versión</span>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm" type="button" onclick="document.getElementById('specfile-${i}').click()">Añadir foto(s)</button>
        <button class="btn sm" type="button" onclick="openResearch((($('#f-brand')?.value||'')+' '+($('#f-name')?.value||'')).trim(),{kind:'spec',index:${i}})">Buscar fotos</button>
        ${editSpecs.length>1?`<button class="btn sm ghost" type="button" style="color:var(--accent)" onclick="removeSpec(${i})">Quitar versión</button>`:''}
        <input type="file" id="specfile-${i}" accept="image/*" multiple hidden onchange="addSpecImgs(${i},this.files)">
      </div>
    </div>`).join("");
}
function addSpec(){editSpecs.push({id:uid(),title:"",details:"",color:"",images:[],story:"",storyTitle:"",rare:false});renderSpecs();}
function removeSpec(i){editSpecs.splice(i,1);renderSpecs();}
function removeSpecImg(i,j){const im=editSpecs[i].images[j];editSpecs[i].images.splice(j,1);if(im===editCoverImg)editCoverImg="";renderSpecs();}
function setCoverImg(i,j){const im=editSpecs[i]&&editSpecs[i].images[j];if(im){editCoverImg=im;renderSpecs();}}
function addSpecImgs(i,files){
  toast("Subiendo imagen(es)…");
  [...files].forEach(async f=>{ const url=await processImage(f,1400); if(!url)return; editSpecs[i].images=editSpecs[i].images||[]; editSpecs[i].images.push(url); if(!editCoverImg)editCoverImg=url; renderSpecs(); });
}
function saveCar(id){
  ordenAlGuardar(!id);
  if(!id && !checkDuplicateBeforeSave()) return;
  const name=$("#f-name").value.trim();
  if(!name){toast("Falta el nombre del coche");return;}
  const ratings={}; PARAMS.forEach(p=>ratings[p]=Number($("#r-"+p).value));
  const priceVal=$("#f-price").value;
  // limpia versiones totalmente vacías
  let specs=editSpecs.filter(s=>(s.title&&s.title.trim())||(s.details&&s.details.trim())||(s.color&&s.color.trim())||(s.images&&s.images.length));
  // portada: la imagen elegida, o la primera disponible
  const allImg=[]; specs.forEach(s=>(s.images||[]).forEach(im=>allImg.push(im)));
  let cover=editCoverImg; if(!cover || !allImg.includes(cover)) cover=allImg[0]||"";
  // color = el de la versión que tiene la portada (o el de la primera versión con color)
  let color=""; for(const s of specs){ if((s.images||[]).includes(cover)){ color=s.color||""; break; } }
  if(!color){ const sc=specs.find(s=>s.color&&s.color.trim()); if(sc)color=sc.color; }
  const data={
    name, brand:$("#f-brand").value.trim(), year:$("#f-year").value.trim(),
    price: priceVal===""?null:Number(priceVal), currency:$("#f-curr").value,
    image:cover, color,
    notes:$("#f-notes").value.trim(),
    ratings, specs, tags:[...editTags]
  };
  if(id){const c=cars.find(x=>x.id===id);Object.assign(c,data);}
  else{cars.push({id:uid(),created:Date.now(),...data});}
  const rv=revisarCatalogo(data,marcasExtra), solo=session&&!rv.ok&&!isAdmin();
  upsertCatalog(data);
  saveAll(); closeAll(); renderGarage(); toast((id?"Coche actualizado":"Coche añadido")+(solo?" · solo en tu garage: "+rv.faltan[0]:""));
}
function delCar(id){
  if(!confirm("¿Eliminar este coche de tu garage?"))return;
  cars=cars.filter(c=>c.id!==id);
  delete top100[id]; combos.forEach(cb=>cb.cars=cb.cars.filter(x=>x!==id));
  saveAll(); closeAll(); renderGarage();
}
/* ======================================================================
   CATEGORY MANAGER
   ====================================================================== */
function openCats(){
  const used={}; cars.forEach(c=>(c.tags||[]).forEach(t=>used[t]=(used[t]||0)+1));
  $("#catModal").innerHTML=`
    <div class="mh"><h3>Categorías</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:13px;margin:0">Crea y gestiona las etiquetas que puedes asignar a cada coche.</p>
      <div style="display:flex;gap:8px">
        <input id="newCat" class="ctrl" style="flex:1" placeholder="Nueva categoría (p.ej. Targa, Le Mans, V12…)">
        <button class="btn primary" onclick="addCat()">＋ Crear</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px" id="catList">
        ${categories.map(c=>`
          <div class="comboitem">
            <span class="t">${c}</span>
            <span style="color:var(--ink-faint);font-size:12px">${used[c]||0} coches</span>
            <button class="btn sm ghost" style="color:var(--accent)" onclick="delCat('${c.replace(/'/g,"\\'")}')">Quitar</button>
          </div>`).join("")||'<p style="color:var(--ink-faint)">Sin categorías todavía.</p>'}
      </div>
    </div>
    <div class="mf"><button class="btn primary" onclick="closeAll()">Listo</button></div>`;
  $("#newCat").addEventListener("keydown",e=>{if(e.key==="Enter")addCat();});
  $("#catScrim").classList.add("show");
}
function addCat(){
  const v=$("#newCat").value.trim(); if(!v)return;
  if(!categories.includes(v))categories.push(v);
  pushSharedCat(v);   // compartir con todos
  saveAll(); openCats(); renderTagFilters();
}
function delCat(c){
  if(!confirm(`¿Quitar la categoría "${c}"? Los coches conservarán otras etiquetas.`))return;
  categories=categories.filter(x=>x!==c);
  cars.forEach(car=>{if(car.tags)car.tags=car.tags.filter(t=>t!==c);});
  activeTagFilters.delete(c);
  saveAll(); openCats(); renderGarage();
}
/* ======================================================================
   IMPORT / EXPORT  (keeps your existing schema)
   ====================================================================== */
function doExport(){
  const out=cars.map(c=>({
    id:c.id,created:c.created,specs:c.specs||[],name:c.name,brand:c.brand,year:c.year,
    image:c.image||"",price:c.price,currency:c.currency,notes:c.notes||"",
    ratings:c.ratings,tags:c.tags||[]
  }));
  const blob=new Blob([JSON.stringify(out,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  const d=new Date().toISOString().slice(0,10);
  a.href=url; a.download=`mi-garage-coches-${d}.json`; a.click();
  URL.revokeObjectURL(url); toast("Colección exportada");
}
function openImportChoice(){
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>Importar garage</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:14px;margin:0">Ya tienes ${cars.length} coches. ¿Cómo quieres importar el archivo?</p>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="btn" onclick="pickImport('merge')">Añadir a mi garage actual <span style="color:var(--ink-faint);font-weight:400;margin-left:auto">conserva los actuales</span></button>
        <button class="btn" onclick="pickImport('replace')" style="border-color:var(--accent)">Reemplazar todo <span style="color:var(--ink-faint);font-weight:400;margin-left:auto">borra los actuales</span></button>
      </div>
      <p style="color:var(--ink-faint);font-size:12px;margin:0">Funciona con exportaciones viejas (4 calificaciones, sin tags) y con respaldos completos.</p>
    </div>`;
  $("#promptScrim").classList.add("show");
}
function pickImport(mode){window.__importMode=mode;closeAll();$("#importFile").click();}
function doBackup(){
  const blob={cars,irlCars,categories,combos,top100,theme,tierMap,__version:2};
  const b=new Blob([JSON.stringify(blob,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(b);
  const a=document.createElement("a");
  const d=new Date().toISOString().slice(0,10);
  a.href=url; a.download=`mi-garage-RESPALDO-${d}.json`; a.click();
  URL.revokeObjectURL(url); toast("Respaldo completo guardado");
}
function doImport(file){
  const rd=new FileReader();
  rd.onload=e=>{
    try{
      const parsed=JSON.parse(e.target.result);
      // Accept three shapes safely:
      //  A) a bare array of cars  (your original + current export)
      //  B) {cars:[...]}          (a full backup blob)
      //  C) {cars:[...], irlCars:[...], categories, combos, top100}
      let list, blob=null;
      if(Array.isArray(parsed)) list=parsed;
      else if(parsed && Array.isArray(parsed.cars)){ list=parsed.cars; blob=parsed; }
      else throw new Error("shape");
      const merge = window.__importMode==="merge";
      const incoming=list.map(normalizeCar);
      // antiguo "Tipo" → tag
      incoming.forEach(c=>{ if(c.type && !c.tags.includes(c.type)) c.tags.unshift(c.type); });
      // pull unknown tags into the category list so chips show up
      incoming.forEach(c=>c.tags.forEach(t=>{if(!categories.includes(t))categories.push(t);}));
      if(merge){
        const seen=new Set(cars.map(c=>c.id));
        incoming.forEach(c=>{ while(seen.has(c.id))c.id=uid(); seen.add(c.id); cars.push(c); });
      }else{
        cars=incoming;
      }
      // if it was a full backup, optionally bring the rest along
      if(blob){
        if(Array.isArray(blob.irlCars)) irlCars=blob.irlCars.map(normalizeIrl);
        if(blob.categories?.length) blob.categories.forEach(t=>{if(!categories.includes(t))categories.push(t);});
        if(Array.isArray(blob.combos)) combos=merge?combos.concat(blob.combos):blob.combos;
        if(blob.top100&&!merge) top100=blob.top100;
        if(blob.tierMap&&!merge) tierMap=blob.tierMap;
      }
      saveAll(); renderGarage();
      toast(`${incoming.length} coches importados${merge?" (añadidos)":""}`);
    }catch(err){ toast("Archivo no válido"); }
    window.__importMode=null;
  };
  rd.readAsText(file);
}
/* ======================================================================
   ACTIVITIES
   ====================================================================== */
function renderAct(){
  document.querySelectorAll("#actnav button").forEach(b=>b.classList.toggle("on",b.dataset.act===currentAct));
  if(currentAct!=="sound"&&typeof sqStop==="function") sqStop();
  if(currentAct!=="sala"&&window.Sala) Sala.pausa();
  if(currentAct==="sala")window.Sala&&Sala.pinta();
  else if(currentAct==="zoom")renderZoomQuiz();
  else if(currentAct==="sound")renderSoundQuiz();
  else if(currentAct==="five")renderFive();
  else if(currentAct==="tier")renderTier();
  else if(currentAct==="bracket")renderBracket();
  else if(currentAct==="top100")renderTop100();
  else renderTourney();
}
/* ---------- ¿QUÉ COCHE ES? (acercamiento a un detalle) ---------- */
// niveles de acercamiento: cada pista abre más la imagen
// Banco genérico para ¿Qué coche es?: ~500 coches (clásicos, superdeportivos y cotidianos) con foto de Wikimedia Commons, además del catálogo
const QUIZ_CARS=[["Jaguar","E-Type Series 1",1961,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Jaguar_E-Type_Series_1_3.8_Litre_1961.jpg/1280px-Jaguar_E-Type_Series_1_3.8_Litre_1961.jpg"],["Lamborghini","Miura P400 SV",1971,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/1971_Lamborghini_Miura_P400_SV.jpg/1280px-1971_Lamborghini_Miura_P400_SV.jpg"],["Ferrari","250 GTO",1962,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/31/1962_Ferrari_250_GTO_SP25.jpg/1280px-1962_Ferrari_250_GTO_SP25.jpg"],["Ferrari","Testarossa",1984,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Ferrari_Testarossa_IMG_3043.jpg/1280px-Ferrari_Testarossa_IMG_3043.jpg"],["Ferrari","Dino 246 GT",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Dino_246_GT_%2824627987921%29.jpg/1280px-Dino_246_GT_%2824627987921%29.jpg"],["Ferrari","288 GTO",1984,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Ferrari_288_GTO_%281%29.JPG/1280px-Ferrari_288_GTO_%281%29.JPG"],["Ferrari","Enzo",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Orange_Enzo_Ferrari_%287191948164%29.jpg/1280px-Orange_Enzo_Ferrari_%287191948164%29.jpg"],["BMW","M1",1978,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/BMW_M1%2C_front_right_%28Brooklyn%29.jpg/1280px-BMW_M1%2C_front_right_%28Brooklyn%29.jpg"],["BMW","3.0 CS (E9)",1971,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/BMWE9CSc.jpg/1280px-BMWE9CSc.jpg"],["Lancia","Stratos HF Stradale",1974,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/1974_Lancia_Stratos_Stradale_at_Greenwich_2021%2C_front_left.jpg/1280px-1974_Lancia_Stratos_Stradale_at_Greenwich_2021%2C_front_left.jpg"],["Lancia","037 Rally",1982,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/LanciaRally037.jpg/1280px-LanciaRally037.jpg"],["Audi","Quattro",1985,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/1985_Audi_Quattro.jpg/1280px-1985_Audi_Quattro.jpg"],["Porsche","959",1986,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Porsche_959_%E2%80%93_Frontansicht_%282%29%2C_21._M%C3%A4rz_2013%2C_D%C3%BCsseldorf.jpg/1280px-Porsche_959_%E2%80%93_Frontansicht_%282%29%2C_21._M%C3%A4rz_2013%2C_D%C3%BCsseldorf.jpg"],["Porsche","Carrera GT",2004,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg/1280px-Porsche_Carrera_GT_-_Goodwood_Breakfast_Club_%28July_2008%29.jpg"],["Porsche","356 C",1964,"https://upload.wikimedia.org/wikipedia/commons/0/07/2007-07-08_Porsche_356_C_%2801_kl_ret%29.jpg"],["Ford","GT40",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/GT40_at_Goodwood.jpg/1280px-GT40_at_Goodwood.jpg"],["Ford","Mustang",1965,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/1965_Ford_Mustang_2D_Hardtop_Front.jpg/1280px-1965_Ford_Mustang_2D_Hardtop_Front.jpg"],["Shelby","Cobra 427",1965,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Shelby_AC_427_Cobra_vl_blue.jpg/1280px-Shelby_AC_427_Cobra_vl_blue.jpg"],["Chevrolet","Corvette Sting Ray (C2)",1963,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/1963_Chevrolet_Corvette_Sting_Ray_Sport_Coupe%2C_front_left%2C_08-25-2024.jpg/1280px-1963_Chevrolet_Corvette_Sting_Ray_Sport_Coupe%2C_front_left%2C_08-25-2024.jpg"],["Dodge","Charger R/T",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/1969_Dodge_Charger_R-T%2C_front_right_%282022_Ellwood_City_Fall_Fest_%26_Car_Cruise%29.jpg/1280px-1969_Dodge_Charger_R-T%2C_front_right_%282022_Ellwood_City_Fall_Fest_%26_Car_Cruise%29.jpg"],["Plymouth","Superbird",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Superbird_Yellow.jpg/1280px-Superbird_Yellow.jpg"],["Toyota","2000GT",1967,"https://upload.wikimedia.org/wikipedia/commons/9/97/TOYOTA_2000GT.jpg"],["Nissan","Skyline GT-R R34",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Nissan_Skyline_GT-R_R34_V_Spec_II.jpg/1280px-Nissan_Skyline_GT-R_R34_V_Spec_II.jpg"],["Mazda","RX-7 (FD)",1994,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/1994_Mazda_RX-7_R2_in_Vintage_Red%2C_front_left_%28Lime_Rock%29.jpg/1280px-1994_Mazda_RX-7_R2_in_Vintage_Red%2C_front_left_%28Lime_Rock%29.jpg"],["Honda","NSX",1990,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Honda_NSX_red.jpg/1280px-Honda_NSX_red.jpg"],["Nissan","Fairlady Z (S30)",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/1970-1973_Nissan_Fairlady_Z.jpg/1280px-1970-1973_Nissan_Fairlady_Z.jpg"],["Aston Martin","DB5",1964,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Aston_Martin_DB5_%28Skyfall%29.jpg/1280px-Aston_Martin_DB5_%28Skyfall%29.jpg"],["Lotus","Esprit V8",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/1999_Lotus_Esprit_V8_type_918.jpg/1280px-1999_Lotus_Esprit_V8_type_918.jpg"],["McLaren","F1",1996,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/1996_McLaren_F1_Chassis_No_63_6.1_Front.jpg/1280px-1996_McLaren_F1_Chassis_No_63_6.1_Front.jpg"],["Bugatti","Veyron 16.4",2005,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg/1280px-Bugatti_Veyron_16.4_%E2%80%93_Frontansicht_%281%29%2C_5._April_2012%2C_D%C3%BCsseldorf.jpg"],["Bugatti","Type 57 Atalante",1936,"https://upload.wikimedia.org/wikipedia/commons/f/fa/Bugatti_Type_57_Atalante_1936.jpg"],["Mercedes-Benz","300 SLR",1955,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Mercedes-Benz_300_SLR_1955.jpg/1280px-Mercedes-Benz_300_SLR_1955.jpg"],["Lamborghini","Diablo SE30",1995,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/1995_Lamborghini_Diablo_SE_30.jpg/1280px-1995_Lamborghini_Diablo_SE_30.jpg"],["De Tomaso","Pantera GT5-S",1990,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/1990_De_Tomaso_Pantera_GT5_S_LC23.jpg/1280px-1990_De_Tomaso_Pantera_GT5_S_LC23.jpg"],["Maserati","MC12",2004,"https://upload.wikimedia.org/wikipedia/commons/5/51/MC12._%285234528513%29.jpg"],["Fiat","500 L",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/1970_Fiat_500_L_--_2011_DC_1.jpg/1280px-1970_Fiat_500_L_--_2011_DC_1.jpg"],["Volkswagen","Golf Mk1",1976,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Volkswagen_Golf_1-2_%28cropped%29.jpg/1280px-Volkswagen_Golf_1-2_%28cropped%29.jpg"],["Morris","Mini-Minor",1959,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Morris_Mini-Minor_1959_%28621_AOK%29.jpg/1280px-Morris_Mini-Minor_1959_%28621_AOK%29.jpg"],["Renault","5 Turbo",1981,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/1981_Renault_5_Turbo_LC23.jpg/1280px-1981_Renault_5_Turbo_LC23.jpg"],["DeLorean","DMC-12",1981,"https://upload.wikimedia.org/wikipedia/commons/2/2c/Delorean_DMC-12_side.jpg"],["Koenigsegg","CCX",2006,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/Koenigsegg_CCX_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2811%29.jpg/1280px-Koenigsegg_CCX_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2811%29.jpg"],["Jaguar","XJ220",1992,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/JaguarXJ220.jpg/1280px-JaguarXJ220.jpg"],["Ferrari","F12berlinetta",2012,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Ferrari_F12berlinetta_IMG_2941.jpg/1280px-Ferrari_F12berlinetta_IMG_2941.jpg"],["Lexus","LFA",2010,"https://upload.wikimedia.org/wikipedia/commons/8/82/Lexus_LFA_001.JPG"],["Volkswagen","Beetle",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/VW_K%C3%A4fer_Baujahr_1966.jpg/1280px-VW_K%C3%A4fer_Baujahr_1966.jpg"],["Ferrari","F40",1987,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/F40_Ferrari_20090509.jpg/1280px-F40_Ferrari_20090509.jpg"],["Ferrari","365 GTB/4 Daytona",1973,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/1973_Ferrari_Daytona_365_GTB4_Blue_LC22.jpg/1280px-1973_Ferrari_Daytona_365_GTB4_Blue_LC22.jpg"],["Porsche","917K",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/1969_Porsche_917K_Red.jpg/1280px-1969_Porsche_917K_Red.jpg"],["Alfa Romeo","Montreal",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Alfa_Romeo_Montreal_Classic-Gala_2022_1X7A0198.jpg/1280px-Alfa_Romeo_Montreal_Classic-Gala_2022_1X7A0198.jpg"],["Toyota","Corolla Levin AE86",1983,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/1983_Toyota_Corolla_Levin.jpg/1280px-1983_Toyota_Corolla_Levin.jpg"],["Mercedes-Benz","SL (R107)",1988,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/1988_Mercedes_SL_280.jpg/1280px-1988_Mercedes_SL_280.jpg"],["BMW","507",1957,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/BMW_507.jpg/1280px-BMW_507.jpg"],["Lamborghini","Murciélago LP640",2006,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Lamborghini_Murci%C3%A9lago_LP-640_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2840%29.jpg/1280px-Lamborghini_Murci%C3%A9lago_LP-640_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2840%29.jpg"],["Aston Martin","Vanquish S",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Aston_Martin_Vanquish_S_-_prawy_prz%C3%B3d_%28MSP17%29.jpg/1280px-Aston_Martin_Vanquish_S_-_prawy_prz%C3%B3d_%28MSP17%29.jpg"],["Porsche","911 Turbo (930)",1976,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/1976_Porsche_930_Turbo%2C_Emerald_Green_met%2C_front_left.jpg/1280px-1976_Porsche_930_Turbo%2C_Emerald_Green_met%2C_front_left.jpg"],["Chevrolet","Camaro RS",1968,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Chevrolet_Camaro_RS_327_1968_%28cropped%29.jpg/1280px-Chevrolet_Camaro_RS_327_1968_%28cropped%29.jpg"],["Mercedes-Benz","SLR McLaren",2004,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Mercedes-Benz_SLR_McLaren_%288615164079%29.jpg/1280px-Mercedes-Benz_SLR_McLaren_%288615164079%29.jpg"],["Lancia","Aurelia B12",1954,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Lancia_Aurelia_B12_in_Rovigo_%282%29.jpg/1280px-Lancia_Aurelia_B12_in_Rovigo_%282%29.jpg"],["Ferrari","275 GTB",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/1966_Ferrari_275_GTB_sn_08549%2C_front_left_%28Greenwich_2019%29.jpg/1280px-1966_Ferrari_275_GTB_sn_08549%2C_front_left_%28Greenwich_2019%29.jpg"],["Cizeta","V16T",1991,"https://upload.wikimedia.org/wikipedia/commons/e/e9/Cizeta-Moroder_V16T_-_Concorso_Italiano_2003_-_fvr.jpg"],["Vector","W8",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/VectorW8.jpg/1280px-VectorW8.jpg"],["Nissan","R390 GT1",1998,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Nissan_R390_GT1_%281998%29_front-left_2015_Nissan_Global_Headquarters_Gallery.jpg/1280px-Nissan_R390_GT1_%281998%29_front-left_2015_Nissan_Global_Headquarters_Gallery.jpg"],["Ferrari","F50",1995,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/1999_Ferrari_F50.jpg/1280px-1999_Ferrari_F50.jpg"],["Ferrari","512 BB",1979,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/1979_Ferrari_512_BB_in_Rosso_Chiaro%2C_front_left_%28Greenwich_2025%29.jpg/1280px-1979_Ferrari_512_BB_in_Rosso_Chiaro%2C_front_left_%28Greenwich_2025%29.jpg"],["Ferrari","308 GTB",1977,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Ferrari_308_GTB_IMG_3510.jpg/1280px-Ferrari_308_GTB_IMG_3510.jpg"],["Ferrari","348",1992,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/1992_Ferrari_348.jpg/1280px-1992_Ferrari_348.jpg"],["Ferrari","F355 Berlinetta",1994,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Ferrari_F355_Berlinetta_1X7A7333.jpg/1280px-Ferrari_F355_Berlinetta_1X7A7333.jpg"],["Ferrari","360 Modena",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Ferrari_360_Modena_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2826%29_%28cropped%29.jpg/1280px-Ferrari_360_Modena_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2826%29_%28cropped%29.jpg"],["Ferrari","550 Maranello",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Paris_-_Bonhams_2016_-_Ferrari_550_Maranello_coup%C3%A9_-_1999_-_005.jpg/1280px-Paris_-_Bonhams_2016_-_Ferrari_550_Maranello_coup%C3%A9_-_1999_-_005.jpg"],["Ferrari","California",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/2013_Ferrari_California_4.3L_Hagerty_parking_lot_6.1.19.jpg/1280px-2013_Ferrari_California_4.3L_Hagerty_parking_lot_6.1.19.jpg"],["Ferrari","250 GT Lusso",1963,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Ferrari_250_Lusso_in_Grey%2C_front_right.jpg/1280px-Ferrari_250_Lusso_in_Grey%2C_front_right.jpg"],["Ferrari","250 Testa Rossa",1961,"https://upload.wikimedia.org/wikipedia/commons/0/05/1961_Ferrari_250_TR_61_Spyder_Fantuzzi_34_left_2.jpg"],["Ferrari","Mondial",1982,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/PUW456Y_Ferrari_Mondial.jpg/1280px-PUW456Y_Ferrari_Mondial.jpg"],["Lamborghini","Espada",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/1970_Lamborghini_Espada_S2.jpg/1280px-1970_Lamborghini_Espada_S2.jpg"],["Lamborghini","350 GT",1965,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/1965_Lamborghini_350_GT_HCC24.jpg/1280px-1965_Lamborghini_350_GT_HCC24.jpg"],["Lamborghini","Urraco",1973,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Lamborghini_Urraco_P111_%28France%29.jpg/1280px-Lamborghini_Urraco_P111_%28France%29.jpg"],["Lamborghini","LM002",1988,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Lamborghini_LM002_Gen1_Type129_1986-1993_1988_frontleft_2013-03-17_U_%28cropped%29.JPG/1280px-Lamborghini_LM002_Gen1_Type129_1986-1993_1988_frontleft_2013-03-17_U_%28cropped%29.JPG"],["Lamborghini","Gallardo Superleggera",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Lamborghini_Superleggera-20180708.jpg/1280px-Lamborghini_Superleggera-20180708.jpg"],["Lamborghini","Reventón",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/MotorShow_2007%2C_Lamborghini_-_Flickr_-_Gaspa_%281%29_%28cropped%29.jpg/1280px-MotorShow_2007%2C_Lamborghini_-_Flickr_-_Gaspa_%281%29_%28cropped%29.jpg"],["Lamborghini","Huracán",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/2017_Lamborghini_Huracan_LP610.jpg/1280px-2017_Lamborghini_Huracan_LP610.jpg"],["Lamborghini","Jalpa",1985,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Paris_-_RM_Sotheby%E2%80%99s_2018_-_Lamborghini_Jalpa_-_1985_-_001.jpg/1280px-Paris_-_RM_Sotheby%E2%80%99s_2018_-_Lamborghini_Jalpa_-_1985_-_001.jpg"],["Maserati","Bora",1973,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Maserati_Bora_%281973%29_1Y7A6154.jpg/1280px-Maserati_Bora_%281973%29_1Y7A6154.jpg"],["Maserati","Merak SS",1980,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/1980_Maserati_Merak_SS_in_Rosso_Fuoco%2C_front_right_%28Greenwich_2025%29.jpg/1280px-1980_Maserati_Merak_SS_in_Rosso_Fuoco%2C_front_right_%28Greenwich_2025%29.jpg"],["Maserati","3500 GT",1957,"https://upload.wikimedia.org/wikipedia/commons/1/13/Maserati_3500_GT_front.jpg"],["Maserati","Khamsin",1974,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Maserati_Khamsin_%28Kirchzarten%29_jm20688.jpg/1280px-Maserati_Khamsin_%28Kirchzarten%29_jm20688.jpg"],["Maserati","Biturbo",1985,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/1985_Maserati_Biturbo_E%2C_front_left_%28US%29.jpg/1280px-1985_Maserati_Biturbo_E%2C_front_left_%28US%29.jpg"],["Iso","Rivolta IR 300",1964,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/1964_Iso_Rivolta_300%2C_concours_6.1.19.jpg/1280px-1964_Iso_Rivolta_300%2C_concours_6.1.19.jpg"],["Alfa Romeo","Giulietta",1955,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Alfa_Romeo_Giulietta_white.jpg/1280px-Alfa_Romeo_Giulietta_white.jpg"],["Alfa Romeo","SZ",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/1991_Alfa_Romeo_SZ_1.jpg/1280px-1991_Alfa_Romeo_SZ_1.jpg"],["Alfa Romeo","Alfasud",1977,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/1977_Alfa_Romeo_Alfasud_5M.jpg/1280px-1977_Alfa_Romeo_Alfasud_5M.jpg"],["Lancia","Flaminia GT",1961,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/1961_Lancia_Flaminia_GT%2C_front_right.jpg/1280px-1961_Lancia_Flaminia_GT%2C_front_right.jpg"],["Fiat","124 Sport Spider",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Fiat_124_Spider_turquoise.jpg/1280px-Fiat_124_Spider_turquoise.jpg"],["Fiat","Dino",1968,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Fiat_Dino_reg_1968_1987_cc.JPG/1280px-Fiat_Dino_reg_1968_1987_cc.JPG"],["Autobianchi","A112",1973,"https://upload.wikimedia.org/wikipedia/commons/6/69/Autobianchi_A112E_1973.jpg"],["Porsche","550 Spyder",1957,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Porsche_550_Spyder_from_1957_in_the_Porsche-Museum_%282009%29_1X7A0325.jpg/1280px-Porsche_550_Spyder_from_1957_in_the_Porsche-Museum_%282009%29_1X7A0325.jpg"],["Porsche","904",1964,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Porsche_904-terabass.jpg/1280px-Porsche_904-terabass.jpg"],["Porsche","914",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Porsche_914_%281970%29_-_9579225634.jpg/1280px-Porsche_914_%281970%29_-_9579225634.jpg"],["Porsche","928 S4",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/1991_Porsche_928_S4_LC24.jpg/1280px-1991_Porsche_928_S4_LC24.jpg"],["Porsche","944 Turbo",1986,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/1986_944_Turbo.jpg/1280px-1986_944_Turbo.jpg"],["Porsche","911 Turbo S (993)",1998,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Porsche_911_Turbo_S_%281998%29_in_the_Porsche-Museum_%282009%29_1X7A0365.jpg/1280px-Porsche_911_Turbo_S_%281998%29_in_the_Porsche-Museum_%282009%29_1X7A0365.jpg"],["Porsche","918 Spyder",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg/1280px-2015_Porsche_918_Spyder_Platinum_Silver_Metallic_SCD_24.jpg"],["Porsche","962C",1988,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/2006FOS_1988Porsche962CLeMans.jpg/1280px-2006FOS_1988Porsche962CLeMans.jpg"],["Mercedes-Benz","W196",1954,"https://upload.wikimedia.org/wikipedia/commons/3/3e/KlingK-MB-W196-1976.jpg"],["Mercedes-Benz","280 SL Pagoda",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/1969_Mercedes_280_SL_Pagoda.jpg/1280px-1969_Mercedes_280_SL_Pagoda.jpg"],["Mercedes-Benz","600",1963,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Mercedes-Benz_600_vl_silver_TCE.jpg/1280px-Mercedes-Benz_600_vl_silver_TCE.jpg"],["Mercedes-Benz","CLK GTR",1998,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Mercedes-Benz_CLK_GTR_at_Goodwood_2014_001.jpg/1280px-Mercedes-Benz_CLK_GTR_at_Goodwood_2014_001.jpg"],["Mercedes-Benz","C111",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Mercedes-Benz_Museum_C111_200901241511.jpg/1280px-Mercedes-Benz_Museum_C111_200901241511.jpg"],["BMW","328",1937,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/1937_BMW_328_in_Green%2C_front_left_%28Greenwich_2025%29.jpg/1280px-1937_BMW_328_in_Green%2C_front_left_%28Greenwich_2025%29.jpg"],["BMW","Z8",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/2002_BMW_Z8_4.jpg/1280px-2002_BMW_Z8_4.jpg"],["BMW","840Ci (E31)",1996,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/BMW_840_Ci_%287724204324%29_%28cropped%29.jpg/1280px-BMW_840_Ci_%287724204324%29_%28cropped%29.jpg"],["BMW","Isetta",1955,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/BMW_Isetta_-_Flickr_-_mick_-_Lumix.jpg/1280px-BMW_Isetta_-_Flickr_-_mick_-_Lumix.jpg"],["Audi","R8 Spyder",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/2010_Audi_R8_Spyder_Quattro_V10_5.2.jpg/1280px-2010_Audi_R8_Spyder_Quattro_V10_5.2.jpg"],["Volkswagen","Karmann Ghia",1958,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/1958_Volkswagen_Type_14_Karmann.jpg/1280px-1958_Volkswagen_Type_14_Karmann.jpg"],["Jaguar","XK120",1950,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/1950_Jaguar_XK120_Open_Two-Seater_Classic-Gala_2025_DSC_0976.jpg/1280px-1950_Jaguar_XK120_Open_Two-Seater_Classic-Gala_2025_DSC_0976.jpg"],["Jaguar","D-Type",1955,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Paris_-_Retromobile_2013_-_Jaguar_D_Type_-_1955_-_106.jpg/1280px-Paris_-_Retromobile_2013_-_Jaguar_D_Type_-_1955_-_106.jpg"],["Jaguar","XJS Convertible",1989,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/1989_Jaguar_XJS_Convertible_in_Signal_Red%2C_front_left.jpg/1280px-1989_Jaguar_XJS_Convertible_in_Signal_Red%2C_front_left.jpg"],["Aston Martin","DB4",1960,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/1960_Aston_Martin_DB4_3.jpg/1280px-1960_Aston_Martin_DB4_3.jpg"],["Aston Martin","V8 Vantage",1985,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/1985_Aston_Martin_Vantage_V8.jpg/1280px-1985_Aston_Martin_Vantage_V8.jpg"],["Aston Martin","One-77",2011,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/2011_Aston_Martin_One-77_SCD_24.jpg/1280px-2011_Aston_Martin_One-77_SCD_24.jpg"],["Aston Martin","Lagonda",1983,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/1983_Aston_Martin_Lagonda_Series_2_Classic-Gala_2025_DSC_1111_%28cropped%29.jpg/1280px-1983_Aston_Martin_Lagonda_Series_2_Classic-Gala_2025_DSC_1111_%28cropped%29.jpg"],["Lotus","Seven",1957,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Lotus7Series1.jpg/1280px-Lotus7Series1.jpg"],["Lotus","Elise",1996,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Lotus_Elise_Club_Racer_%28front_quarter%29.jpg/1280px-Lotus_Elise_Club_Racer_%28front_quarter%29.jpg"],["Lotus","Europa",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Lotus_Europa_-_Flickr_-_exfordy_%282%29.jpg/1280px-Lotus_Europa_-_Flickr_-_exfordy_%282%29.jpg"],["Triumph","TR6",1975,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/1975_Triumph_TR6_Injection_2.5_Front.jpg/1280px-1975_Triumph_TR6_Injection_2.5_Front.jpg"],["Austin-Healey","3000",1963,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Austin_Healey_3000_Mk_II_%281963%29_-_15033636981.jpg/1280px-Austin_Healey_3000_Mk_II_%281963%29_-_15033636981.jpg"],["Land Rover","Series I",1948,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Land_Rover_Series_I_1948_%28HUE_166%29.jpg/1280px-Land_Rover_Series_I_1948_%28HUE_166%29.jpg"],["Rolls-Royce","Silver Ghost",1907,"https://upload.wikimedia.org/wikipedia/commons/a/a2/Rolls-Royce_Silver_Ghost_at_Centenary.jpg"],["Bentley","4½ Litre",1928,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/1928_Bentley_Saloon_at_Toddington_Railway_Gala%2C_0513_8979023957.jpg/1280px-1928_Bentley_Saloon_at_Toddington_Railway_Gala%2C_0513_8979023957.jpg"],["McLaren","P1",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/McLaren_P1.jpg/1280px-McLaren_P1.jpg"],["McLaren","Senna",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/McLaren_Senna_IMG_3279.jpg/1280px-McLaren_Senna_IMG_3279.jpg"],["TVR","Griffith",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/TVR_Griffith_-_Flickr_-_mick_-_Lumix.jpg/1280px-TVR_Griffith_-_Flickr_-_mick_-_Lumix.jpg"],["Noble","M600",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Noble_M600.jpg/1280px-Noble_M600.jpg"],["Ford","Model T",1925,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/1925_Ford_Model_T_touring.jpg/1280px-1925_Ford_Model_T_touring.jpg"],["Ford","Thunderbird",1957,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/1957_Ford_Thunderbird_%2820418643125%29_%28cropped%29.jpg/1280px-1957_Ford_Thunderbird_%2820418643125%29_%28cropped%29.jpg"],["Ford","Sierra RS Cosworth",1986,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/1986_Ford_Sierra_RS_Cosworth_2.0_%281%29.jpg/1280px-1986_Ford_Sierra_RS_Cosworth_2.0_%281%29.jpg"],["Ford","Escort RS2000 (Mk1)",1973,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/Ford_Escort_RS2000_MkI.jpg/1280px-Ford_Escort_RS2000_MkI.jpg"],["Ford","RS200",1984,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/White_Ford_RS200.jpg/1280px-White_Ford_RS200.jpg"],["Chevrolet","Bel Air",1957,"https://upload.wikimedia.org/wikipedia/commons/2/2a/57_Chevy_BelAir.jpg"],["Chevrolet","Chevelle SS 396",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/1970_Chevrolet_Chevelle_SS_396_Sport_Coupe%2C_front_left%2C_06-08-2024.jpg/1280px-1970_Chevrolet_Chevelle_SS_396_Sport_Coupe%2C_front_left%2C_06-08-2024.jpg"],["Pontiac","GTO",2005,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/2005_Pontiac_GTO%2C_front_left%2C_10-28-2022.jpg/1280px-2005_Pontiac_GTO%2C_front_left%2C_10-28-2022.jpg"],["Dodge","Viper RT/10",1992,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Dodge_Viper_RT-10_1X7A6634.jpg/1280px-Dodge_Viper_RT-10_1X7A6634.jpg"],["Dodge","Challenger R/T",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/1970_Dodge_Challenger_RT_440_Magnum_%2813440447413%29.jpg/1280px-1970_Dodge_Challenger_RT_440_Magnum_%2813440447413%29.jpg"],["Plymouth","'Cuda",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/1970_Plymouth_%27Cuda_%2828085938680%29.jpg/1280px-1970_Plymouth_%27Cuda_%2828085938680%29.jpg"],["Cadillac","Eldorado",1967,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/67_Cadillac_Eldorado_%2814277560774%29_cropped.jpg/1280px-67_Cadillac_Eldorado_%2814277560774%29_cropped.jpg"],["Tucker","48",1948,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/1948_Tucker_Torpedo_%28no._51%29_in_Maroon%2C_front_left.jpg/1280px-1948_Tucker_Torpedo_%28no._51%29_in_Maroon%2C_front_left.jpg"],["Cord","812",1937,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/1937_Cord_812.JPG/1280px-1937_Cord_812.JPG"],["Duesenberg","Model J",1930,"https://upload.wikimedia.org/wikipedia/commons/0/0d/1930_Duesenberg_J_Murphy_Disappearing_Top_Torpedo_Convertible_Coupe_-_fvl_%284609844035%29.jpg"],["Shelby","GT350",1965,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/1965_Shelby_Mustang_GT350_%2820984175008%29_%28cropped%29.jpg/1280px-1965_Shelby_Mustang_GT350_%2820984175008%29_%28cropped%29.jpg"],["Hennessey","Venom GT",2011,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Hennessey_Venom_GT_%2816040233465%29.jpg/1280px-Hennessey_Venom_GT_%2816040233465%29.jpg"],["SSC","Ultimate Aero TT",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/SSC_Ultimate_Aero_TT_-_1.jpg/1280px-SSC_Ultimate_Aero_TT_-_1.jpg"],["Toyota","Celica GT-Four",1990,"https://upload.wikimedia.org/wikipedia/commons/0/0f/CelicaST185GT4APuenteHills.jpg"],["Toyota","MR2",1993,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/1993ToyotaMR2Hardtop.jpg/1280px-1993ToyotaMR2Hardtop.jpg"],["Nissan","GT-R (R35)",2009,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/2009-2010_Nissan_GT-R_%28R35%29_coupe_01.jpg/1280px-2009-2010_Nissan_GT-R_%28R35%29_coupe_01.jpg"],["Nissan","Silvia S15",1999,"https://upload.wikimedia.org/wikipedia/commons/1/10/Nissan_Silvia_S15_001.JPG"],["Honda","S2000",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/HondaS2000-004.jpg/1280px-HondaS2000-004.jpg"],["Honda","S800",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/1966_Honda_S800.jpg/1280px-1966_Honda_S800.jpg"],["Mazda","Cosmo Sport",1968,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/1968_Mazda_Cosmo-Sport_01.jpg/1280px-1968_Mazda_Cosmo-Sport_01.jpg"],["Mazda","MX-5 (NA)",1989,"https://upload.wikimedia.org/wikipedia/commons/a/af/Eunos.jpg"],["Mazda","787B",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Mazda-787B-No55-July2011.jpg/1280px-Mazda-787B-No55-July2011.jpg"],["Mitsubishi","3000GT",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Mitsubishi_3000GT_--_03-21-2012.JPG/1280px-Mitsubishi_3000GT_--_03-21-2012.JPG"],["Peugeot","205",1983,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Peugeot_205_front_20080121.jpg/1280px-Peugeot_205_front_20080121.jpg"],["Peugeot","504",1978,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/1978_Peugeot_504_Ti_Automatic_2.0_Front.jpg/1280px-1978_Peugeot_504_Ti_Automatic_2.0_Front.jpg"],["Citroën","SM",1972,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Citroen_SM_%281972%29_-_15340846543.jpg/1280px-Citroen_SM_%281972%29_-_15340846543.jpg"],["Citroën","2CV",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Citroen_2CV_1X7A7979.jpg/1280px-Citroen_2CV_1X7A7979.jpg"],["Bugatti","EB110 SS",1995,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/1995_Bugatti_EB110SS_in_Blu_Bugatti%2C_front_left_%28Greenwich%29.jpg/1280px-1995_Bugatti_EB110SS_in_Blu_Bugatti%2C_front_left_%28Greenwich%29.jpg"],["Bugatti","Chiron",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Bugatti_Chiron_1.jpg/1280px-Bugatti_Chiron_1.jpg"],["Bugatti","Type 35",1924,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/Bugatti_35%2C_Bj_1924%2C_M_Nicolosi_-_1976.jpg/1280px-Bugatti_35%2C_Bj_1924%2C_M_Nicolosi_-_1976.jpg"],["Facel Vega","Excellence",1961,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/1961_Facel_Vega_Excellence_EX1%2C_front_right_%28Greenwich_2019%29.jpg/1280px-1961_Facel_Vega_Excellence_EX1%2C_front_right_%28Greenwich_2019%29.jpg"],["Volvo","P1800 S",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/1969_P1800_S.jpg/1280px-1969_P1800_S.jpg"],["Saab","99",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/1969-SAAB99.jpg/1280px-1969-SAAB99.jpg"],["Koenigsegg","Agera",2011,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/Agera_RST_Koenigsegg.jpg/1280px-Agera_RST_Koenigsegg.jpg"],["Pagani","Zonda C12",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Pagani_Zonda_C12_%27chassis_001%27_Genf_2019_1Y7A5539.jpg/1280px-Pagani_Zonda_C12_%27chassis_001%27_Genf_2019_1Y7A5539.jpg"],["Spyker","C8 Spyder",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/2008_Spyker_C8_Spyder_SP_25.jpg/1280px-2008_Spyker_C8_Spyder_SP_25.jpg"],["Lancia","Montecarlo",1975,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Lancia_Montecarlo_%2824750084830%29.jpg/1280px-Lancia_Montecarlo_%2824750084830%29.jpg"],["Alfa Romeo","Giulia Sprint GTA",1965,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Arese_Museo_Storico_Alfa_Romeo_1965_Giulia_Sprint_GTA_1.jpg/1280px-Arese_Museo_Storico_Alfa_Romeo_1965_Giulia_Sprint_GTA_1.jpg"],["Toyota","Prius",2009,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/01/2009_Toyota_Prius_%28ZVW30R%29_liftback_%282011-12-06%29_01.jpg/1280px-2009_Toyota_Prius_%28ZVW30R%29_liftback_%282011-12-06%29_01.jpg"],["Toyota","Corolla",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/2018_Toyota_Corolla_%28MZEA12R%29_Ascent_Sport_hatchback_%282018-11-02%29_01.jpg/1280px-2018_Toyota_Corolla_%28MZEA12R%29_Ascent_Sport_hatchback_%282018-11-02%29_01.jpg"],["Toyota","Camry",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/2018_Toyota_Camry_%28ASV70R%29_Ascent_sedan_%282018-08-27%29_01.jpg/1280px-2018_Toyota_Camry_%28ASV70R%29_Ascent_sedan_%282018-08-27%29_01.jpg"],["Toyota","RAV4",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/2024_Toyota_RAV4_Prime_XSE_Premium_in_Silver_Sky_with_Midnight_Black_roof%2C_front_left.jpg/1280px-2024_Toyota_RAV4_Prime_XSE_Premium_in_Silver_Sky_with_Midnight_Black_roof%2C_front_left.jpg"],["Toyota","Hilux",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/2016_Toyota_HiLux_Invincible_D-4D_4WD_2.4_Front.jpg/1280px-2016_Toyota_HiLux_Invincible_D-4D_4WD_2.4_Front.jpg"],["Toyota","Land Cruiser 300",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/2021_Toyota_Land_Cruiser_300_3.4_ZX_%28Colombia%29_front_view_04.png/1280px-2021_Toyota_Land_Cruiser_300_3.4_ZX_%28Colombia%29_front_view_04.png"],["Toyota","4Runner",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/2025_Toyota_4Runner_TRD_Sport_in_Wind_Chill_Pearl%2C_front_right%2C_2025-05-18.jpg/1280px-2025_Toyota_4Runner_TRD_Sport_in_Wind_Chill_Pearl%2C_front_right%2C_2025-05-18.jpg"],["Toyota","Tundra",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/2022_Toyota_Tundra_Limited_CrewMax_Short_Bed_4x4_with_TRD_Off-Road_Package%2C_front_left%2C_11-01-2022.jpg/1280px-2022_Toyota_Tundra_Limited_CrewMax_Short_Bed_4x4_with_TRD_Off-Road_Package%2C_front_left%2C_11-01-2022.jpg"],["Toyota","GR Supra",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/2020_Toyota_GR_Supra_%28United_States%29.png/1280px-2020_Toyota_GR_Supra_%28United_States%29.png"],["Toyota","GR86",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/2022_Toyota_GR86_Premium_in_Halo%2C_Front_Right%2C_04-10-2022.jpg/1280px-2022_Toyota_GR86_Premium_in_Halo%2C_Front_Right%2C_04-10-2022.jpg"],["Toyota","GR Yaris",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Toyota_GR_Yaris_%28XP21%29_%E2%80%93_f_03052021.jpg/1280px-Toyota_GR_Yaris_%28XP21%29_%E2%80%93_f_03052021.jpg"],["Toyota","Yaris",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/2020_Toyota_Yaris_Design_HEV_CVT_1.5_Front.jpg/1280px-2020_Toyota_Yaris_Design_HEV_CVT_1.5_Front.jpg"],["Toyota","Sienna",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/2021_Toyota_Sienna_XLE_Hybrid%2C_front_12.21.21.jpg/1280px-2021_Toyota_Sienna_XLE_Hybrid%2C_front_12.21.21.jpg"],["Toyota","FJ Cruiser",2011,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/2011_Toyota_FJ_Cruiser_%28GSJ15R%29_wagon_%282011-11-08%29_01.jpg/1280px-2011_Toyota_FJ_Cruiser_%28GSJ15R%29_wagon_%282011-11-08%29_01.jpg"],["Toyota","Land Cruiser 70",1990,"https://upload.wikimedia.org/wikipedia/commons/e/ec/Toyota_Land_Cruiser_70_003_%28cropped%29.JPG"],["Honda","Civic Type R",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/2024_Honda_Civic_Type_R%2C_front_right%2C_06-15-2024.jpg/1280px-2024_Honda_Civic_Type_R%2C_front_right%2C_06-15-2024.jpg"],["Honda","Civic",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/2022_Honda_Civic_Touring_in_Lunar_Silver_Metallic%2C_Front_Left%2C_05-10-2022.jpg/1280px-2022_Honda_Civic_Touring_in_Lunar_Silver_Metallic%2C_Front_Left%2C_05-10-2022.jpg"],["Honda","Accord",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/2023_Honda_Accord_LX%2C_front_left%2C_07-13-2023.jpg/1280px-2023_Honda_Accord_LX%2C_front_left%2C_07-13-2023.jpg"],["Honda","CR-V",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/2018_Honda_CR-V_%28RW_MY18%29_%2BSport_2WD_wagon_%282018-10-22%29_01.jpg/1280px-2018_Honda_CR-V_%28RW_MY18%29_%2BSport_2WD_wagon_%282018-10-22%29_01.jpg"],["Honda","Odyssey",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/2021_Honda_Odyssey_EX-L_%28facelift%29%2C_front_1.1.21.jpg/1280px-2021_Honda_Odyssey_EX-L_%28facelift%29%2C_front_1.1.21.jpg"],["Honda","Integra",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/2002_Honda_Integra_%28DC5%29_Special_Edition_coupe_%282015-07-24%29_01.jpg/1280px-2002_Honda_Integra_%28DC5%29_Special_Edition_coupe_%282015-07-24%29_01.jpg"],["Honda","Civic (EG)",1992,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/1992-1995_Honda_Civic_sedan_--_03-21-2012.JPG/1280px-1992-1995_Honda_Civic_sedan_--_03-21-2012.JPG"],["Honda","e",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Honda_e_Advance_%E2%80%93_f_18102020.jpg/1280px-Honda_e_Advance_%E2%80%93_f_18102020.jpg"],["Honda","CR-X",1987,"https://upload.wikimedia.org/wikipedia/commons/2/20/Honda_CR-X_1987.jpg"],["Nissan","370Z",2012,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/2012-2017_Nissan_Fairlady_Z.jpg/1280px-2012-2017_Nissan_Fairlady_Z.jpg"],["Nissan","Z",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Nissan_FAIRLADY_Z_%28Z34%29_Version_ST%2C_2022%2C_left-front.jpg/1280px-Nissan_FAIRLADY_Z_%28Z34%29_Version_ST%2C_2022%2C_left-front.jpg"],["Nissan","350Z",2004,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/2004_Nissan_350Z_3.5_Front.jpg/1280px-2004_Nissan_350Z_3.5_Front.jpg"],["Nissan","Frontier",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Nissan_Frontier_%28D41%29_Pro-4X_Automesse_Ludwigsburg_2022_1X7A5885.jpg/1280px-Nissan_Frontier_%28D41%29_Pro-4X_Automesse_Ludwigsburg_2022_1X7A5885.jpg"],["Nissan","Kicks",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/2025_Nissan_Kicks_SV_AWD_in_Deep_Blue_Pearl%2C_front_right%2C_2024-10-06.jpg/1280px-2025_Nissan_Kicks_SV_AWD_in_Deep_Blue_Pearl%2C_front_right%2C_2024-10-06.jpg"],["Nissan","Juke",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Nissan_Juke_%28F16%29_IMG_4903.jpg/1280px-Nissan_Juke_%28F16%29_IMG_4903.jpg"],["Nissan","300ZX",1996,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/1996_Nissan_300ZX_2-seater_t-top%2C_front_left%2C_06-15-2025.jpg/1280px-1996_Nissan_300ZX_2-seater_t-top%2C_front_left%2C_06-15-2025.jpg"],["Nissan","March",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/2015_Nissan_Micra_SR_in_Brilliant_Silver%2C_front_right%2C_2024-10-11.jpg/1280px-2015_Nissan_Micra_SR_in_Brilliant_Silver%2C_front_right%2C_2024-10-11.jpg"],["Mazda","MX-5 (ND)",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Mazda_MX-5_%28ND%29_1X7A7471.jpg/1280px-Mazda_MX-5_%28ND%29_1X7A7471.jpg"],["Mazda","RX-8",2003,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Mazda_RX-8.jpg/1280px-Mazda_RX-8.jpg"],["Mazda","Mazda2",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Mazda2_Skyactiv-G_90_Homura_%28III%2C_2._Facelift%29_%E2%80%93_f_19052026.jpg/1280px-Mazda2_Skyactiv-G_90_Homura_%28III%2C_2._Facelift%29_%E2%80%93_f_19052026.jpg"],["Subaru","WRX",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/2022_Subaru_WRX_Sport-Tech_in_World_Rally_Blue_Pearl%2C_Front_Left%2C_06-03-2022.jpg/1280px-2022_Subaru_WRX_Sport-Tech_in_World_Rally_Blue_Pearl%2C_Front_Left%2C_06-03-2022.jpg"],["Mitsubishi","Lancer Evolution X",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/2008_Mitsubishi_Lancer_Evolution_X.jpg/1280px-2008_Mitsubishi_Lancer_Evolution_X.jpg"],["Lexus","LC 500",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/2023_Lexus_LC500_in_Atomic_Silver%2C_front_left.jpg/1280px-2023_Lexus_LC500_in_Atomic_Silver%2C_front_left.jpg"],["Lexus","IS",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Lexus_IS250_2008_Tungsten_Pearl.jpg/1280px-Lexus_IS250_2008_Tungsten_Pearl.jpg"],["Lexus","RX",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Lexus_RX_500h_F_SPORT%2B_%28V%29_%E2%80%93_f_14072024.jpg/1280px-Lexus_RX_500h_F_SPORT%2B_%28V%29_%E2%80%93_f_14072024.jpg"],["Lexus","LX 570",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/2018_Lexus_LX_570_%28facelift%29%2C_front_3.24.23.jpg/1280px-2018_Lexus_LX_570_%28facelift%29%2C_front_3.24.23.jpg"],["Lexus","LS",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/2019_Lexus_LS_500_AWD_beige%2C_front_Hagerty_6.1.19.jpg/1280px-2019_Lexus_LS_500_AWD_beige%2C_front_Hagerty_6.1.19.jpg"],["Lexus","RC",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/2018_Lexus_RC_300h_F_Sport_LSS%2B_CVT_2.5.jpg/1280px-2018_Lexus_RC_300h_F_Sport_LSS%2B_CVT_2.5.jpg"],["Acura","TLX",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/2016_Acura_TLX_V6_in_Slate_Silver_Metallic%2C_front_left.jpg/1280px-2016_Acura_TLX_V6_in_Slate_Silver_Metallic%2C_front_left.jpg"],["Hyundai","i30",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/2018_Hyundai_i30_SE_Nav_T-GDi_1.3_Front.jpg/1280px-2018_Hyundai_i30_SE_Nav_T-GDi_1.3_Front.jpg"],["Hyundai","Ioniq 5",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Hyundai_Ioniq_5_AWD_Techniq-Paket_%E2%80%93_f_31122024.jpg/1280px-Hyundai_Ioniq_5_AWD_Techniq-Paket_%E2%80%93_f_31122024.jpg"],["Hyundai","Veloster",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/2019_Hyundai_Veloster_Turbo_in_Ignite_Flame%2C_Front_Left%2C_06-26-2022.jpg/1280px-2019_Hyundai_Veloster_Turbo_in_Ignite_Flame%2C_Front_Left%2C_06-26-2022.jpg"],["Kia","Stinger",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Kia_Stinger_Facelift_IMG_4468.jpg/1280px-Kia_Stinger_Facelift_IMG_4468.jpg"],["Kia","EV6",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/2021_Kia_EV6_GT-Line_S.jpg/1280px-2021_Kia_EV6_GT-Line_S.jpg"],["Kia","Telluride",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/2022_Kia_Telluride_EX_%28facelift%29%2C_front_4.16.23.jpg/1280px-2022_Kia_Telluride_EX_%28facelift%29%2C_front_4.16.23.jpg"],["Volkswagen","Golf (Mk7)",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/2013_Volkswagen_Golf_SE_BlueMotion_Technology_1.4_Front.jpg/1280px-2013_Volkswagen_Golf_SE_BlueMotion_Technology_1.4_Front.jpg"],["Volkswagen","Golf (Mk5)",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/2007_Volkswagen_Golf_%281K_MY07%29_Sportline_2.0_TDI_5-door_hatchback_%282010-07-05%29.jpg/1280px-2007_Volkswagen_Golf_%281K_MY07%29_Sportline_2.0_TDI_5-door_hatchback_%282010-07-05%29.jpg"],["Volkswagen","Golf (Mk8)",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/2020_Volkswagen_Golf_Style_1.5_Front.jpg/1280px-2020_Volkswagen_Golf_Style_1.5_Front.jpg"],["Volkswagen","Jetta",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/2019_Volkswagen_Jetta_1.4T_R-Line_in_Haba%C3%B1ero_Orange_Metallic%2C_front_right.jpg/1280px-2019_Volkswagen_Jetta_1.4T_R-Line_in_Haba%C3%B1ero_Orange_Metallic%2C_front_right.jpg"],["Volkswagen","Jetta (A4)",2003,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/2003_Volkswagen_Bora_S_TDi_1.9_Front.jpg/1280px-2003_Volkswagen_Bora_S_TDi_1.9_Front.jpg"],["Volkswagen","Polo",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/2018_Volkswagen_Polo_SE_1.0_Front.jpg/1280px-2018_Volkswagen_Polo_SE_1.0_Front.jpg"],["Volkswagen","New Beetle",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/2002_Volkswagen_New_Beetle_%289C_MY02.5%29_2.0_coupe_%282010-10-01%29_01.jpg/1280px-2002_Volkswagen_New_Beetle_%289C_MY02.5%29_2.0_coupe_%282010-10-01%29_01.jpg"],["Volkswagen","Amarok",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/VW_Amarok_3.0_TDI_4Motion_Style_%28II%29_%E2%80%93_f_05072025.jpg/1280px-VW_Amarok_3.0_TDI_4Motion_Style_%28II%29_%E2%80%93_f_05072025.jpg"],["Volkswagen","ID.4",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/2025_Volkswagen_ID4_Pro_Redspot_front.jpg/1280px-2025_Volkswagen_ID4_Pro_Redspot_front.jpg"],["Volkswagen","Corrado",1993,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/1993_Volkswagen_Corrado_SLC_in_Black%2C_front_left.jpg/1280px-1993_Volkswagen_Corrado_SLC_in_Black%2C_front_left.jpg"],["Volkswagen","ID. Buzz",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Volkswagen_ID._Buzz_1X7A6263.jpg/1280px-Volkswagen_ID._Buzz_1X7A6263.jpg"],["Volkswagen","Golf (Mk2)",1987,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/VW_Golf_II_front_20080206.jpg/1280px-VW_Golf_II_front_20080206.jpg"],["Volkswagen","Atlas",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/2024_Volkswagen_Atlas_IMG_2146.jpg/1280px-2024_Volkswagen_Atlas_IMG_2146.jpg"],["Audi","R8",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/2020_Audi_R8_V10_5.2_Front.jpg/1280px-2020_Audi_R8_V10_5.2_Front.jpg"],["Audi","RS 6 Avant",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/2021_Audi_RS6_Avant_in_Nardo_Gray%2C_front_right.jpg/1280px-2021_Audi_RS6_Avant_in_Nardo_Gray%2C_front_right.jpg"],["Audi","e-tron GT",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Audi_e-tron_GT_IMG_5689.jpg/1280px-Audi_e-tron_GT_IMG_5689.jpg"],["Audi","A3 Sedán",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Audi_A3_8Y_Sedan_IMG_5936.jpg/1280px-Audi_A3_8Y_Sedan_IMG_5936.jpg"],["BMW","M4",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/2021_BMW_M4_Competition_Automatic_3.0_Front.jpg/1280px-2021_BMW_M4_Competition_Automatic_3.0_Front.jpg"],["BMW","M2",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/BMW_G87_M2_1X7A1838.jpg/1280px-BMW_G87_M2_1X7A1838.jpg"],["BMW","i8",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/2016_BMW_i8.jpg/1280px-2016_BMW_i8.jpg"],["BMW","X5 (E53)",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/2002_BMW_X5_Sport_Automatic_4.4_Front.jpg/1280px-2002_BMW_X5_Sport_Automatic_4.4_Front.jpg"],["BMW","X5",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/BMW_G05_45e_IMG_3714.jpg/1280px-BMW_G05_45e_IMG_3714.jpg"],["BMW","Serie 3 (E90)",2006,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/2005-2008_BMW_320i_%28E90%29_sedan_%282011-07-17%29_01.jpg/1280px-2005-2008_BMW_320i_%28E90%29_sedan_%282011-07-17%29_01.jpg"],["BMW","Serie 3 (G20)",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/2019_BMW_318d_SE_Automatic_2.0_Front.jpg/1280px-2019_BMW_318d_SE_Automatic_2.0_Front.jpg"],["BMW","Serie 3 (E36)",1993,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/1991-1996_BMW_318i_%28E36%29_sedan_%282011-04-02%29_01.jpg/1280px-1991-1996_BMW_318i_%28E36%29_sedan_%282011-04-02%29_01.jpg"],["BMW","Z4",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/2019_BMW_Z4_M40i_Front.jpg/1280px-2019_BMW_Z4_M40i_Front.jpg"],["BMW","Z3",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/1999_BMW_Z3_2.3_roadster%2C_front_right%2C_08-24-2024.jpg/1280px-1999_BMW_Z3_2.3_roadster%2C_front_right%2C_08-24-2024.jpg"],["BMW","Serie 7",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/BMW_7-Series_%28G70%29_750e_IMG_9358.jpg/1280px-BMW_7-Series_%28G70%29_750e_IMG_9358.jpg"],["BMW","X6",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/BMW_G06_IMG_3142.jpg/1280px-BMW_G06_IMG_3142.jpg"],["Mercedes-Benz","AMG GT",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Festival_automobile_international_2015_-_Mercedes_AMG_GT_-_003.jpg/1280px-Festival_automobile_international_2015_-_Mercedes_AMG_GT_-_003.jpg"],["Mercedes-Benz","Clase C",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/2008_Mercedes-Benz_C300_4MATIC_Sport_Sedan%2C_07-29-2022.jpg/1280px-2008_Mercedes-Benz_C300_4MATIC_Sport_Sedan%2C_07-29-2022.jpg"],["Mercedes-Benz","Clase E (W124)",1988,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/1988_Mercedes-Benz_300d_Diesel_Automatic_3.0_Front.jpg/1280px-1988_Mercedes-Benz_300d_Diesel_Automatic_3.0_Front.jpg"],["Mercedes-Benz","Clase A",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Mercedes-Benz_A_180_Progressive_%28W_177%29_%E2%80%93_f_16032019.jpg/1280px-Mercedes-Benz_A_180_Progressive_%28W_177%29_%E2%80%93_f_16032019.jpg"],["Mercedes-Benz","Sprinter",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/2019_Mercedes-Benz_Sprinter_314_CDi_2.1.jpg/1280px-2019_Mercedes-Benz_Sprinter_314_CDi_2.1.jpg"],["Mercedes-Benz","SL (R230)",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Mercedes_R230_front_20071102.jpg/1280px-Mercedes_R230_front_20071102.jpg"],["Mercedes-Benz","CLS",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Mercedes-Benz_C219_front_20080620.jpg/1280px-Mercedes-Benz_C219_front_20080620.jpg"],["Mercedes-Benz","AMG One",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/Mercedes-AMG_One_at_the_2022_Goodwood_Festival_of_Speed.jpg/1280px-Mercedes-AMG_One_at_the_2022_Goodwood_Festival_of_Speed.jpg"],["Mercedes-Benz","190 E",1993,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/1993_190E_2.3.jpg/1280px-1993_190E_2.3.jpg"],["Mercedes-Benz","Clase S (W140)",1995,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Mercedes-Benz_S-Klasse_%28W_140%2C_Facelift%29_%E2%80%93_Frontansicht%2C_10._August_2013%2C_Hilden_%28cropped%29.jpg/1280px-Mercedes-Benz_S-Klasse_%28W_140%2C_Facelift%29_%E2%80%93_Frontansicht%2C_10._August_2013%2C_Hilden_%28cropped%29.jpg"],["Mercedes-Benz","Clase E",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/2019_Mercedes-Benz_E220d_SE_Automatic_2.0_Front.jpg/1280px-2019_Mercedes-Benz_E220d_SE_Automatic_2.0_Front.jpg"],["Porsche","911 (992)",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/2025_Porsche_992_Carrera_convertible_DSC_7026.jpg/1280px-2025_Porsche_992_Carrera_convertible_DSC_7026.jpg"],["Porsche","911 Turbo (997)",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Porsche_997_Turbo_-_Flickr_-_Alexandre_Pr%C3%A9vot_%288%29.jpg/1280px-Porsche_997_Turbo_-_Flickr_-_Alexandre_Pr%C3%A9vot_%288%29.jpg"],["Porsche","911 (996)",2003,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/2003_Porsche_911_Carrera_4S_coupe%2C_front_left%2C_06-08-2024.jpg/1280px-2003_Porsche_911_Carrera_4S_coupe%2C_front_left%2C_06-08-2024.jpg"],["Porsche","911 (991)",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/2013_Porsche_911_Carrera_4S_%28991%29_%289626546987%29.jpg/1280px-2013_Porsche_911_Carrera_4S_%28991%29_%289626546987%29.jpg"],["Porsche","911 Turbo (964)",1991,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/1991_Porsche_964_Turbo_in_Summer_Yellow%2C_front_right.jpg/1280px-1991_Porsche_964_Turbo_in_Summer_Yellow%2C_front_right.jpg"],["Porsche","Cayenne",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Porsche_Cayenne_%28III%2C_Facelift%29_%E2%80%93_f_01012025.jpg/1280px-Porsche_Cayenne_%28III%2C_Facelift%29_%E2%80%93_f_01012025.jpg"],["Porsche","Macan",2014,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Porsche_Macan_4_IMG_2153.jpg/1280px-Porsche_Macan_4_IMG_2153.jpg"],["Porsche","Panamera",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Porsche_972_Turbo_E-Hybrid_IMG_0445.jpg/1280px-Porsche_972_Turbo_E-Hybrid_IMG_0445.jpg"],["Porsche","Taycan",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/2020_Porsche_Taycan_4S_79kWh_Front.jpg/1280px-2020_Porsche_Taycan_4S_79kWh_Front.jpg"],["Porsche","Boxster (986)",1997,"https://upload.wikimedia.org/wikipedia/commons/7/78/Porsche_986_2.7l_in_Mauritania.jpg"],["Porsche","718 Cayman",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/2018_Porsche_718_Cayman_S_S-A_2.5_Front.jpg/1280px-2018_Porsche_718_Cayman_S_S-A_2.5_Front.jpg"],["Ford","Mustang GT",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/2019_Ford_Mustang_GT_5.0_facelift.jpg/1280px-2019_Ford_Mustang_GT_5.0_facelift.jpg"],["Shelby","GT500",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Shelby_Mustang_GT500_Goodwood_001.jpg/1280px-Shelby_Mustang_GT500_Goodwood_001.jpg"],["Ford","Mustang GT (Fox)",1990,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/1990_Ford_Mustang_GT_5.0_Hatchback_in_Ultra_Blue%2C_front_right.jpg/1280px-1990_Ford_Mustang_GT_5.0_Hatchback_in_Ultra_Blue%2C_front_right.jpg"],["Ford","F-150",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/2016_Ford_F-150_XL_SuperCab_4x2_with_XL_Sport_Package%2C_front_right%2C_07-09-2023.jpg/1280px-2016_Ford_F-150_XL_SuperCab_4x2_with_XL_Sport_Package%2C_front_right%2C_07-09-2023.jpg"],["Ford","Bronco",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Ford_Bronco_%286th_generation%29_Outer_Banks_1X7A0384.jpg/1280px-Ford_Bronco_%286th_generation%29_Outer_Banks_1X7A0384.jpg"],["Ford","Ranger",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Ford_Ranger_2.0_EcoBlue_4WD_Wildtrak_X_%28IV%29_%E2%80%93_f_12102024.jpg/1280px-Ford_Ranger_2.0_EcoBlue_4WD_Wildtrak_X_%28IV%29_%E2%80%93_f_12102024.jpg"],["Ford","Focus",2011,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Ford_Focus_Trend_%28III%29_%E2%80%93_Frontansicht%2C_17._September_2011%2C_Ratingen.jpg/1280px-Ford_Focus_Trend_%28III%29_%E2%80%93_Frontansicht%2C_17._September_2011%2C_Ratingen.jpg"],["Ford","Fiesta",2011,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/2010_Ford_Fiesta_%28WT%29_LX_5-door_hatchback_%282015-07-16%29_01.jpg/1280px-2010_Ford_Fiesta_%28WT%29_LX_5-door_hatchback_%282015-07-16%29_01.jpg"],["Ford","Explorer",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Ford_Explorer_%28sixth_generation%29_IMG_6063.jpg/1280px-Ford_Explorer_%28sixth_generation%29_IMG_6063.jpg"],["Ford","Expedition",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/2022_Ford_Expedition_Platinum_unmarked_unit%2C_front_4.14.23.jpg/1280px-2022_Ford_Expedition_Platinum_unmarked_unit%2C_front_4.14.23.jpg"],["Ford","Crown Victoria",2003,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/Ford_Crown_Victoria_LX.jpg/1280px-Ford_Crown_Victoria_LX.jpg"],["Ford","Model A",1928,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/1928_Ford_Phaeton%2C_front_right%2C_06-08-2024.jpg/1280px-1928_Ford_Phaeton%2C_front_right%2C_06-08-2024.jpg"],["Ford","Mustang Mach-E",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/2021_Ford_Mustang_Mach-E_Standard_Range_Front.jpg/1280px-2021_Ford_Mustang_Mach-E_Standard_Range_Front.jpg"],["Ford","F-100",1956,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/1956_Ford_F-100_in_Bright_Red_%28cropped%29.jpg/1280px-1956_Ford_F-100_in_Bright_Red_%28cropped%29.jpg"],["Ford","Maverick",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/2025_Ford_Maverick_XLT%2C_front_4.15.25.jpg/1280px-2025_Ford_Maverick_XLT%2C_front_4.15.25.jpg"],["Chevrolet","Corvette (C8)",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Chevrolet_Corvette_C8_IAA_2021_1X7A0156.jpg/1280px-Chevrolet_Corvette_C8_IAA_2021_1X7A0156.jpg"],["Chevrolet","Corvette Z06 (C7)",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/2015_Chevrolet_Corvette_Z06_in_Velocity_Yellow%2C_Front_Right%2C_08-06-2022.jpg/1280px-2015_Chevrolet_Corvette_Z06_in_Velocity_Yellow%2C_Front_Right%2C_08-06-2022.jpg"],["Chevrolet","Corvette Z06 (C6)",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Chevrolet_Corvette_Z06_-_Flickr_-_Alexandre_Pr%C3%A9vot_%287%29_%28cropped%29.jpg/1280px-Chevrolet_Corvette_Z06_-_Flickr_-_Alexandre_Pr%C3%A9vot_%287%29_%28cropped%29.jpg"],["Chevrolet","Corvette (C5)",2004,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/2004_Chevrolet_Corvette_coupe%2C_front_right%2C_07-21-2024.jpg/1280px-2004_Chevrolet_Corvette_coupe%2C_front_right%2C_07-21-2024.jpg"],["Chevrolet","Corvette Stingray (C3)",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/Chevrolet_Corvette_C3_Stingray_IMG_3199.jpg/1280px-Chevrolet_Corvette_C3_Stingray_IMG_3199.jpg"],["Chevrolet","Corvette (C1)",1958,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Chevrolet_Corvette_C1_front-right_2016_Shanghai_Auto_Museum.jpg/1280px-Chevrolet_Corvette_C1_front-right_2016_Shanghai_Auto_Museum.jpg"],["Chevrolet","Camaro SS",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/2019_Chevrolet_Camaro_2SS_6.2L_front_3.16.19.jpg/1280px-2019_Chevrolet_Camaro_2SS_6.2L_front_3.16.19.jpg"],["Chevrolet","Camaro",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Chevrolet_Camaro_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2816%29_%28cropped%29.jpg/1280px-Chevrolet_Camaro_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2816%29_%28cropped%29.jpg"],["Chevrolet","Silverado",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/2022_Chevrolet_Silverado_2500HD_High_Country%2C_Front_Left%2C_11-21-2021.jpg/1280px-2022_Chevrolet_Silverado_2500HD_High_Country%2C_Front_Left%2C_11-21-2021.jpg"],["Chevrolet","Tahoe",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/2022_Chevrolet_Tahoe_RST%2C_front_3.7.22.jpg/1280px-2022_Chevrolet_Tahoe_RST%2C_front_3.7.22.jpg"],["Chevrolet","Suburban",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/2015_Chevrolet_Suburban_1500_LTZ%2C_front_4.18.19.jpg/1280px-2015_Chevrolet_Suburban_1500_LTZ%2C_front_4.18.19.jpg"],["Chevrolet","Aveo",2012,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/2012_Chevrolet_Aveo_LTZ_1.4_Front.jpg/1280px-2012_Chevrolet_Aveo_LTZ_1.4_Front.jpg"],["Chevrolet","Impala",1963,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Chevrolet_Impala_%2814373209694%29_%28cropped%29.jpg/1280px-Chevrolet_Impala_%2814373209694%29_%28cropped%29.jpg"],["Chevrolet","El Camino SS",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/1969_Chevrolet_El_Camino_SS%2C_front_5.19.19.jpg/1280px-1969_Chevrolet_El_Camino_SS%2C_front_5.19.19.jpg"],["Chevrolet","Chevy II (Nova)",1963,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/1963_Chevrolet_Chevy_II_300_4-door_sedan%2C_front_left%2C_06-14-2025.jpg/1280px-1963_Chevrolet_Chevy_II_300_4-door_sedan%2C_front_left%2C_06-14-2025.jpg"],["Chevrolet","K5 Blazer",1979,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/1979_Chevrolet_K5_Blazer_Cheyenne.jpg/1280px-1979_Chevrolet_K5_Blazer_Cheyenne.jpg"],["Chevrolet","Colorado",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/2024_Chevrolet_Colorado_Z71%2C_front_left%2C_09-28-2024.jpg/1280px-2024_Chevrolet_Colorado_Z71%2C_front_left%2C_09-28-2024.jpg"],["Chevrolet","C10",1970,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/1970_Chevrolet_C10_Pickup_%28cropped%29.jpg/1280px-1970_Chevrolet_C10_Pickup_%28cropped%29.jpg"],["Chevrolet","Spark",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/2020_Chevrolet_Spark_LS%2C_front_right%2C_09-07-2024.jpg/1280px-2020_Chevrolet_Spark_LS%2C_front_right%2C_09-07-2024.jpg"],["Chevrolet","Bolt",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/2022_Chevrolet_Bolt_EV_2LT%2C_NYC_official_fleet_1.2.23.jpg/1280px-2022_Chevrolet_Bolt_EV_2LT%2C_NYC_official_fleet_1.2.23.jpg"],["Dodge","Challenger",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/2017_Dodge_Challenger_R_T_Scat_Pack%2C_front_right%2C_07-21-2024.jpg/1280px-2017_Dodge_Challenger_R_T_Scat_Pack%2C_front_right%2C_07-21-2024.jpg"],["Dodge","Charger",2015,"https://upload.wikimedia.org/wikipedia/commons/d/da/Dodge_Charger_SE.jpg"],["Dodge","Viper GTS",2014,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/%22_14_Fiat-Chrysler_SRT_Viper_GTS_%28cropped%29.jpg/1280px-%22_14_Fiat-Chrysler_SRT_Viper_GTS_%28cropped%29.jpg"],["Jeep","Wrangler (JL)",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Jeep_Wrangler_Unlimited_%28JL%29_PHEV_IMG_5808.jpg/1280px-Jeep_Wrangler_Unlimited_%28JL%29_PHEV_IMG_5808.jpg"],["Jeep","Wrangler (JK)",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Jeep_JK_Wrangler_Sahara_2-Door_Convertible.jpg/1280px-Jeep_JK_Wrangler_Sahara_2-Door_Convertible.jpg"],["Jeep","Wrangler (YJ)",1994,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/94_JEEP_Wrangler_%288235592322%29.jpg/1280px-94_JEEP_Wrangler_%288235592322%29.jpg"],["Jeep","Cherokee (XJ)",1990,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Jeep_Cherokee_2-door.jpg/1280px-Jeep_Cherokee_2-door.jpg"],["Jeep","Grand Cherokee",2012,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/2012_Jeep_Grand_Cherokee_%28WK2_MY12%29_Laredo_CRD_4WD_wagon_%282012-10-26%29_01.jpg/1280px-2012_Jeep_Grand_Cherokee_%28WK2_MY12%29_Laredo_CRD_4WD_wagon_%282012-10-26%29_01.jpg"],["Willys","MB",1943,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Covered_Willy%27s_jeep_Wings_Over_Wine_Country_2007.JPG/1280px-Covered_Willy%27s_jeep_Wings_Over_Wine_Country_2007.JPG"],["Jeep","Gladiator",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/2020_Jeep_Gladiator_Rubicon%2C_front_10.25.20.jpg/1280px-2020_Jeep_Gladiator_Rubicon%2C_front_10.25.20.jpg"],["Willys","CJ-2A",1947,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/1945-49_Willys_CJ-2A_%288516773565%29.jpg/1280px-1945-49_Willys_CJ-2A_%288516773565%29.jpg"],["Chrysler","300",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/2016_Chrysler_300_Limited_AWD_front_4.22.19.jpg/1280px-2016_Chrysler_300_Limited_AWD_front_4.22.19.jpg"],["Chrysler","PT Cruiser",2006,"https://upload.wikimedia.org/wikipedia/commons/1/1b/2006-2009_Chrysler_PT_Cruiser.jpg"],["Hummer","H1",1995,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/94-00_AM_General_Hummer_soft_top.jpg/1280px-94-00_AM_General_Hummer_soft_top.jpg"],["Hummer","H2",2003,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Hummer_H2_%2852891415542%29_%28cropped%29.jpg/1280px-Hummer_H2_%2852891415542%29_%28cropped%29.jpg"],["GMC","Hummer EV",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/2024_GMC_Hummer_EV3X_SUV%2C_front_left%2C_10-29-2023.jpg/1280px-2024_GMC_Hummer_EV3X_SUV%2C_front_left%2C_10-29-2023.jpg"],["Cadillac","Escalade",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/2026_Cadillac_Escalade_ESV.jpg/1280px-2026_Cadillac_Escalade_ESV.jpg"],["Cadillac","CTS",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/2nd_Cadillac_CTS_.jpg/1280px-2nd_Cadillac_CTS_.jpg"],["Tesla","Model S",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Tesla_Model_S_%28Facelift_ab_04-2016%29_%28cropped%29.jpg/1280px-Tesla_Model_S_%28Facelift_ab_04-2016%29_%28cropped%29.jpg"],["Tesla","Model 3",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Tesla_Model_3_%282023%29_Autofr%C3%BChling_Ulm_IMG_9282.jpg/1280px-Tesla_Model_3_%282023%29_Autofr%C3%BChling_Ulm_IMG_9282.jpg"],["Tesla","Model X",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/2017_Tesla_Model_X_100D_Front.jpg/1280px-2017_Tesla_Model_X_100D_Front.jpg"],["Tesla","Model Y",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Tesla_Model_Y_Premium_%28Facelift%29_%E2%80%93_f_05052026.jpg/1280px-Tesla_Model_Y_Premium_%28Facelift%29_%E2%80%93_f_05052026.jpg"],["Tesla","Cybertruck",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/2024_Tesla_Cybertruck_Foundation_Series%2C_front_left_%28Greenwich%29.jpg/1280px-2024_Tesla_Cybertruck_Foundation_Series%2C_front_left_%28Greenwich%29.jpg"],["Tesla","Roadster",2008,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/Roadster_San_Diego.jpg/1280px-Roadster_San_Diego.jpg"],["Rivian","R1T",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/2022_Rivian_R1T_%28in_Glacier_White%29%2C_front_6.21.22.jpg/1280px-2022_Rivian_R1T_%28in_Glacier_White%29%2C_front_6.21.22.jpg"],["Lucid","Air",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/2022_Lucid_Air_Grand_Touring_in_Zenith_Red%2C_front_left.jpg/1280px-2022_Lucid_Air_Grand_Touring_in_Zenith_Red%2C_front_left.jpg"],["Ferrari","458 Italia",2010,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Ferrari_458_Fort_Worth_June_2016_56_%28Ferrari%29_%28cropped-2%29.jpg/1280px-Ferrari_458_Fort_Worth_June_2016_56_%28Ferrari%29_%28cropped-2%29.jpg"],["Ferrari","488 Spider",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/2018_Ferrari_488_GTB_Spider_S-A_3.9_Front.jpg/1280px-2018_Ferrari_488_GTB_Spider_S-A_3.9_Front.jpg"],["Ferrari","F8 Tributo",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/2020_Ferrari_F8_Tributo_3.9.jpg/1280px-2020_Ferrari_F8_Tributo_3.9.jpg"],["Ferrari","SF90 Stradale",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Red_2019_Ferrari_SF90_Stradale_%2848264238897%29_%28cropped%29.jpg/1280px-Red_2019_Ferrari_SF90_Stradale_%2848264238897%29_%28cropped%29.jpg"],["Ferrari","Roma",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/2021_Ferrari_Roma_in_Rosso_Fiorano%2C_front_right.jpg/1280px-2021_Ferrari_Roma_in_Rosso_Fiorano%2C_front_right.jpg"],["Ferrari","Purosangue",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Ferrari_Purosangue_DSC_7008.jpg/1280px-Ferrari_Purosangue_DSC_7008.jpg"],["Ferrari","296 GTB",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/2022_Ferrari_296_%28cropped%29.jpg/1280px-2022_Ferrari_296_%28cropped%29.jpg"],["Ferrari","Portofino M",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Ferrari_Portofino_M_IMG_4351.jpg/1280px-Ferrari_Portofino_M_IMG_4351.jpg"],["Ferrari","FF",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/2013_Ferrari_FF%2C_Blu_TdF%2C_front_left.jpg/1280px-2013_Ferrari_FF%2C_Blu_TdF%2C_front_left.jpg"],["Ferrari","GTC4Lusso",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Ferrari_GTC4Lusso_IMG_4353.jpg/1280px-Ferrari_GTC4Lusso_IMG_4353.jpg"],["Ferrari","612 Scaglietti",2005,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Ferrari_612_Scaglietti_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2816%29_%28cropped%29.jpg/1280px-Ferrari_612_Scaglietti_-_Flickr_-_Alexandre_Pr%C3%A9vot_%2816%29_%28cropped%29.jpg"],["Ferrari","Daytona SP3",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Ferrari_Daytona_SP3_front_side_at_CF_2022.jpg/1280px-Ferrari_Daytona_SP3_front_side_at_CF_2022.jpg"],["Ferrari","456 GT",2003,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/Paris_-_Bonhams_2014_-_Ferrari_456GT_modoficata_coup%C3%A9_-_2003_-_001.jpg/1280px-Paris_-_Bonhams_2014_-_Ferrari_456GT_modoficata_coup%C3%A9_-_2003_-_001.jpg"],["Ferrari","575M Maranello",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Ferrari575M.jpg/1280px-Ferrari575M.jpg"],["Ferrari","12Cilindri",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/2025_Ferrari_12Cilindri_in_Rosso_Imola%2C_front_left.jpg/1280px-2025_Ferrari_12Cilindri_in_Rosso_Imola%2C_front_left.jpg"],["Lamborghini","Urus",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Lamborghini_Urus_SE_DSC_8524.jpg/1280px-Lamborghini_Urus_SE_DSC_8524.jpg"],["Lamborghini","Revuelto",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Lamborghini_Revuelto_DSC_6985_%28cropped%29.jpg/1280px-Lamborghini_Revuelto_DSC_6985_%28cropped%29.jpg"],["Lamborghini","Sián",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Lamborghini_Sian_at_IAA_2019_IMG_0332.jpg/1280px-Lamborghini_Sian_at_IAA_2019_IMG_0332.jpg"],["Lamborghini","Centenario",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/2016-03-01_Geneva_Motor_Show_0789_%28cropped%29.JPG/1280px-2016-03-01_Geneva_Motor_Show_0789_%28cropped%29.JPG"],["Lamborghini","Veneno",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Geneva_MotorShow_2013_-_Lamborghini_Veneno_1.jpg/1280px-Geneva_MotorShow_2013_-_Lamborghini_Veneno_1.jpg"],["Lamborghini","Sesto Elemento",2012,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/2012_Lamborghini_Sesto_Elemento.jpg/1280px-2012_Lamborghini_Sesto_Elemento.jpg"],["Lamborghini","Temerario",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Lamborghini_Temerario_IMG_5361.jpg/1280px-Lamborghini_Temerario_IMG_5361.jpg"],["McLaren","720S",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/2018_McLaren_720S_V8_S-A_4.0.jpg/1280px-2018_McLaren_720S_V8_S-A_4.0.jpg"],["McLaren","570S",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/2017_McLaren_570S%2C_blue%2C_front_left.jpg/1280px-2017_McLaren_570S%2C_blue%2C_front_left.jpg"],["McLaren","12C",2012,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/McLaren_MP4-12C_%E2%80%93_Frontansicht_%281%29%2C_30._August_2012%2C_D%C3%BCsseldorf.jpg/1280px-McLaren_MP4-12C_%E2%80%93_Frontansicht_%281%29%2C_30._August_2012%2C_D%C3%BCsseldorf.jpg"],["McLaren","Artura",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/2021_McLaren_Artura_%281%29.jpg/1280px-2021_McLaren_Artura_%281%29.jpg"],["McLaren","Speedtail",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/McLaren_Speedtail_Genf_2019_1Y7A5636.jpg/1280px-McLaren_Speedtail_Genf_2019_1Y7A5636.jpg"],["McLaren","Elva",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/2021_McLaren_Elva_4.0_Front.jpg/1280px-2021_McLaren_Elva_4.0_Front.jpg"],["Bugatti","Divo",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Bugatti_Divo%2C_GIMS_2019%2C_Le_Grand-Saconnex_%28GIMS0029%29.jpg/1280px-Bugatti_Divo%2C_GIMS_2019%2C_Le_Grand-Saconnex_%28GIMS0029%29.jpg"],["Bugatti","Bolide",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/2025_Bugatti_Bolide_in_Black%2C_front_left_%28Miller%29.jpg/1280px-2025_Bugatti_Bolide_in_Black%2C_front_left_%28Miller%29.jpg"],["Bugatti","Centodieci",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/2022_Bugatti_Centodieci_in_Grigio_Chiaro%2C_front_left.jpg/1280px-2022_Bugatti_Centodieci_in_Grigio_Chiaro%2C_front_left.jpg"],["Bugatti","Tourbillon",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Bugatti_Tourbillon.jpg/1280px-Bugatti_Tourbillon.jpg"],["Bugatti","Mistral",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Bugatti_Mistral_2.jpg/1280px-Bugatti_Mistral_2.jpg"],["Pagani","Utopia",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Pagani_Utopia.jpg/1280px-Pagani_Utopia.jpg"],["Koenigsegg","Jesko",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/GIMS_2019%2C_Le_Grand-Saconnex_%28GIMS0833%29.jpg/1280px-GIMS_2019%2C_Le_Grand-Saconnex_%28GIMS0833%29.jpg"],["Koenigsegg","Regera",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b6/Regera_%28light_gradient%29.png/1280px-Regera_%28light_gradient%29.png"],["Koenigsegg","Gemera",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Koenigsegg_Gemera.jpg/1280px-Koenigsegg_Gemera.jpg"],["Rimac","Nevera",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Rimac_Nevera.jpg/1280px-Rimac_Nevera.jpg"],["Aston Martin","Valkyrie",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Aston_Martin_Valkyrie_Verification_Prototype_001_Genf_2019_1Y7A5569.jpg/1280px-Aston_Martin_Valkyrie_Verification_Prototype_001_Genf_2019_1Y7A5569.jpg"],["Aston Martin","Vantage",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/2019_Aston_Martin_Vantage_V8_Automatic_4.0_%281%29.jpg/1280px-2019_Aston_Martin_Vantage_V8_Automatic_4.0_%281%29.jpg"],["Aston Martin","DBS Superleggera",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/2018_Aston_Martin_DBS_Superleggera_V12_Automatic_5.2_Front.jpg/1280px-2018_Aston_Martin_DBS_Superleggera_V12_Automatic_5.2_Front.jpg"],["Aston Martin","DB9",2004,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Aston_Martin_DB9_coupe_03_%28cropped%29.jpg/1280px-Aston_Martin_DB9_coupe_03_%28cropped%29.jpg"],["Aston Martin","DBX",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/2021_Aston_Martin_DBX_in_Midnight_Blue%2C_front_left.jpg/1280px-2021_Aston_Martin_DBX_in_Midnight_Blue%2C_front_left.jpg"],["Aston Martin","Vulcan",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Aston_Martin_Vulcan_%2827701406352%29.jpg/1280px-Aston_Martin_Vulcan_%2827701406352%29.jpg"],["Aston Martin","DB7 Vantage",1999,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b6/1999_Aston_Martin_DB7_Vantage.jpg/1280px-1999_Aston_Martin_DB7_Vantage.jpg"],["Aston Martin","Valhalla",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/2026_Aston_Martin_Valhalla_SCD_26.jpg/1280px-2026_Aston_Martin_Valhalla_SCD_26.jpg"],["De Tomaso","P72",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/2022_De_Tomaso_P72_2.jpg/1280px-2022_De_Tomaso_P72_2.jpg"],["Maserati","MC20",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Maserati_MC20_IAA_2021_1X7A0087.jpg/1280px-Maserati_MC20_IAA_2021_1X7A0087.jpg"],["Maserati","GranTurismo",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Maserati_GranTurismo_Trofeo_1X7A0828.jpg/1280px-Maserati_GranTurismo_Trofeo_1X7A0828.jpg"],["Maserati","Levante",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Maserati_Levante_S_%2801%29.jpg/1280px-Maserati_Levante_S_%2801%29.jpg"],["Alfa Romeo","Giulia",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Alfa_952_26.06.19_JM_%281%29_%28cropped%29.jpg/1280px-Alfa_952_26.06.19_JM_%281%29_%28cropped%29.jpg"],["Alfa Romeo","4C",2014,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Festival_automobile_international_2014_-_Alfa_Romeo_4C_-_009.jpg/1280px-Festival_automobile_international_2014_-_Alfa_Romeo_4C_-_009.jpg"],["Alfa Romeo","Stelvio",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Alfa_Romeo_Stelvio_Suv_Free_Car_Picture_-_Give_Credit_Via_Link.%28cropped%29.jpg/1280px-Alfa_Romeo_Stelvio_Suv_Free_Car_Picture_-_Give_Credit_Via_Link.%28cropped%29.jpg"],["Alfa Romeo","Brera",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/2007_Alfa_Romeo_Brera_V6_coupe_%2823416268426%29.jpg/1280px-2007_Alfa_Romeo_Brera_V6_coupe_%2823416268426%29.jpg"],["Alfa Romeo","147",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/2002_Alfa_Romeo_147_%28MY02%29_Selespeed_Twin_Spark_5-door_hatchback_%282010-11-28%29.jpg/1280px-2002_Alfa_Romeo_147_%28MY02%29_Selespeed_Twin_Spark_5-door_hatchback_%282010-11-28%29.jpg"],["Gordon Murray","T.50",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/2024_GMA_T.50_SCD24.jpg/1280px-2024_GMA_T.50_SCD24.jpg"],["Lotus","Evija",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/2020_Lotus_Evija.jpg/1280px-2020_Lotus_Evija.jpg"],["Lotus","Emira",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/2025_Lotus_Emira_V6_in_Vivid_Red%2C_front_right.jpg/1280px-2025_Lotus_Emira_V6_in_Vivid_Red%2C_front_right.jpg"],["Lotus","Exige",2017,"https://upload.wikimedia.org/wikipedia/commons/4/47/Lotus_Exige_Sport_380.jpg"],["Lotus","Evora",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/2017_Lotus_Evora_400%2C_sky_blue%2C_front_left.jpg/1280px-2017_Lotus_Evora_400%2C_sky_blue%2C_front_left.jpg"],["Jaguar","F-Type",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/2017_Jaguar_F-Type_V6_R-Dynamic_Automatic_3.0_Front.jpg/1280px-2017_Jaguar_F-Type_V6_R-Dynamic_Automatic_3.0_Front.jpg"],["Jaguar","XKR",2014,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/2014_Jaguar_XKR_%28X150_MY15%29_coupe_%282015-09-12%29_01.jpg/1280px-2014_Jaguar_XKR_%28X150_MY15%29_coupe_%282015-09-12%29_01.jpg"],["Jaguar","XJ",2013,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Jaguar_XJ_3.0_Kompressor_AWD_Premium_Luxury_%28X351%29_%E2%80%93_Frontansicht%2C_17._Mai_2013%2C_M%C3%BCnster.jpg/1280px-Jaguar_XJ_3.0_Kompressor_AWD_Premium_Luxury_%28X351%29_%E2%80%93_Frontansicht%2C_17._Mai_2013%2C_M%C3%BCnster.jpg"],["Land Rover","Defender 110 (L663)",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Land_Rover_Defender_110_D40_SE_L663_Pangea_Green_%281%29_%28cropped%29.jpg/1280px-Land_Rover_Defender_110_D40_SE_L663_Pangea_Green_%281%29_%28cropped%29.jpg"],["Land Rover","Range Rover",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Land_Rover_Range_Rover_Autobiography_2016.jpg/1280px-Land_Rover_Range_Rover_Autobiography_2016.jpg"],["Land Rover","Range Rover Sport",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/2015_Land_Rover_Range_Rover_Sport_HSE_3.0_Front.jpg/1280px-2015_Land_Rover_Range_Rover_Sport_HSE_3.0_Front.jpg"],["Land Rover","Range Rover Evoque",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/2019_Land_Rover_Range_Rover_Evoque_R-Dynamic_2.0.jpg/1280px-2019_Land_Rover_Range_Rover_Evoque_R-Dynamic_2.0.jpg"],["Rolls-Royce","Phantom",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1c/2019_Rolls-Royce_Phantom_V12_Automatic_6.75.jpg/1280px-2019_Rolls-Royce_Phantom_V12_Automatic_6.75.jpg"],["Rolls-Royce","Cullinan",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/2019_Rolls-Royce_Cullinan_V12_Automatic_6.75_Front.jpg/1280px-2019_Rolls-Royce_Cullinan_V12_Automatic_6.75_Front.jpg"],["Rolls-Royce","Wraith",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/2019_Rolls-Royce_Wraith_V12_Automatic_6.6.jpg/1280px-2019_Rolls-Royce_Wraith_V12_Automatic_6.6.jpg"],["Rolls-Royce","Spectre",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/2024_Rolls-Royce_Spectre_in_Midnight_Sapphire_over_Silver%2C_front_left.jpg/1280px-2024_Rolls-Royce_Spectre_in_Midnight_Sapphire_over_Silver%2C_front_left.jpg"],["Bentley","Continental GT",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Bentley_Continental_GT_First_Edition_%2849919050697%29_%28cropped%29_%28cropped%29.jpg/1280px-Bentley_Continental_GT_First_Edition_%2849919050697%29_%28cropped%29_%28cropped%29.jpg"],["Bentley","Bentayga",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Bentley_Bentayga_V8_%28FL%29_IMG_0005.jpg/1280px-Bentley_Bentayga_V8_%28FL%29_IMG_0005.jpg"],["Mini","Cooper",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Mini_Hatch_%28J01%29_Ditzingen_Mobil_IMG_9772_%28cropped%29.jpg/1280px-Mini_Hatch_%28J01%29_Ditzingen_Mobil_IMG_9772_%28cropped%29.jpg"],["Fiat","500",2007,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Fiat_500_%282007%29_02.JPG/1280px-Fiat_500_%282007%29_02.JPG"],["Fiat","Uno",2011,"https://upload.wikimedia.org/wikipedia/commons/6/6a/2011_Fiat_Uno_1.4_Attractive.jpg"],["Smart","Fortwo",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/2016_Smart_Fortwo_Passion_Automatic_1.0_Front.jpg/1280px-2016_Smart_Fortwo_Passion_Automatic_1.0_Front.jpg"],["Volvo","240",1989,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/1988-1991_Volvo_240_GL_station_wagon_%282011-06-15%29_01.jpg/1280px-1988-1991_Volvo_240_GL_station_wagon_%282011-06-15%29_01.jpg"],["Volvo","850",1995,"https://upload.wikimedia.org/wikipedia/commons/4/4f/Volvo-850.jpg"],["Saab","900 Turbo",1993,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/1993_Saab_900_SE_Turbo_2.0_Front.jpg/1280px-1993_Saab_900_SE_Turbo_2.0_Front.jpg"],["Peugeot","206",2002,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/2002_Peugeot_206_LX_1.4_Front.jpg/1280px-2002_Peugeot_206_LX_1.4_Front.jpg"],["Peugeot","3008",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/Peugeot_e-3008_Automesse_Ludwigsburg_2024_IMG_1537.jpg/1280px-Peugeot_e-3008_Automesse_Ludwigsburg_2024_IMG_1537.jpg"],["Renault","Clio",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/Renault_Clio_%28V%2C_Facelift%29_%E2%80%93_f_02092025.jpg/1280px-Renault_Clio_%28V%2C_Facelift%29_%E2%80%93_f_02092025.jpg"],["Renault","Mégane",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/2017_Renault_Megane_Dynamique_S_NAV_DC_1.5_Front.jpg/1280px-2017_Renault_Megane_Dynamique_S_NAV_DC_1.5_Front.jpg"],["Renault","Twingo",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Renault_Twingo_Dynamique_%28III%29_%E2%80%93_Frontansicht%2C_24._Oktober_2015%2C_M%C3%BCnster.jpg/1280px-Renault_Twingo_Dynamique_%28III%29_%E2%80%93_Frontansicht%2C_24._Oktober_2015%2C_M%C3%BCnster.jpg"],["Renault","5 E-Tech",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Renault_5_E-Tech_Electric_DSC_7279.jpg/1280px-Renault_5_E-Tech_Electric_DSC_7279.jpg"],["Alpine","A110",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Alpine_A110_S_Automesse_Ludwigsburg_2022_1X7A5946.jpg/1280px-Alpine_A110_S_Automesse_Ludwigsburg_2022_1X7A5946.jpg"],["Cupra","Formentor",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Cupra_Formentor_IMG_9668.jpg/1280px-Cupra_Formentor_IMG_9668.jpg"],["Citroën","C4 Cactus",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Citroen_C4_Cactus_%282018%29_IMG_4062.jpg/1280px-Citroen_C4_Cactus_%282018%29_IMG_4062.jpg"],["DS","3 Crossback",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/DS_3_Crossback_PureTech_155_EAT8_So_Chic_%E2%80%93_f_25072020.jpg/1280px-DS_3_Crossback_PureTech_155_EAT8_So_Chic_%E2%80%93_f_25072020.jpg"],["Polestar","2",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Polestar_2_%E2%80%93_f_02042021.jpg/1280px-Polestar_2_%E2%80%93_f_02042021.jpg"],["Opel","Corsa",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Opel_Corsa-e_at_IAA_2019_IMG_0738.jpg/1280px-Opel_Corsa-e_at_IAA_2019_IMG_0738.jpg"],["Genesis","G70",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/2022_Genesis_G70_2.0T_Prestige%2C_front_left%2C_09-09-2023.jpg/1280px-2022_Genesis_G70_2.0T_Prestige%2C_front_left%2C_09-09-2023.jpg"],["Infiniti","Q50",2014,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Infiniti_Q50_S_HYBRID_%28V37%29_%E2%80%93_Frontansicht%2C_14._Juni_2014%2C_D%C3%BCsseldorf.jpg/1280px-Infiniti_Q50_S_HYBRID_%28V37%29_%E2%80%93_Frontansicht%2C_14._Juni_2014%2C_D%C3%BCsseldorf.jpg"],["Lincoln","Navigator",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/2019_Lincoln_Navigator_%27Reserve%27%2C_front_8.29.20.jpg/1280px-2019_Lincoln_Navigator_%27Reserve%27%2C_front_8.29.20.jpg"],["Pontiac","Fiero",1988,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Fiero88.JPG/1280px-Fiero88.JPG"],["Datsun","510",1970,"https://upload.wikimedia.org/wikipedia/commons/e/e1/510BluebirdSSS.jpg"],["Toyota","Crown",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Toyota_Crown_Sedan_FCEV.jpg/1280px-Toyota_Crown_Sedan_FCEV.jpg"],["Toyota","bZ4X",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Toyota_bZ4X_in_Cape_Town.jpg/1280px-Toyota_bZ4X_in_Cape_Town.jpg"],["Honda","S660",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/2015_Honda_S660.jpg/1280px-2015_Honda_S660.jpg"],["Mazda","CX-30",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Mazda_CX-30_Touring%2C_2020_front.jpg/1280px-Mazda_CX-30_Touring%2C_2020_front.jpg"],["Toyota","Tacoma",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Toyota_Tacoma_%28N300%29_TRD_1X7A2438.jpg/1280px-Toyota_Tacoma_%28N300%29_TRD_1X7A2438.jpg"],["Nissan","Sentra",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/2024_Nissan_Sentra_%28B18%29_DSC_3754.jpg/1280px-2024_Nissan_Sentra_%28B18%29_DSC_3754.jpg"],["Nissan","Leaf",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Nissan_Leaf_%28ZE2%29_autoMOBIL_T%C3%BCbingen_2025_DSC_2752.jpg/1280px-Nissan_Leaf_%28ZE2%29_autoMOBIL_T%C3%BCbingen_2025_DSC_2752.jpg"],["Nissan","Patrol",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/2016_Nissan_Patrol_%28Y62%29_Ti-L_wagon_%282018-09-17%29_01.jpg/1280px-2016_Nissan_Patrol_%28Y62%29_Ti-L_wagon_%282018-09-17%29_01.jpg"],["Honda","Fit",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Honda_Jazz_Hybrid_Executive_%28IV%29_%E2%80%93_f_18102020.jpg/1280px-Honda_Jazz_Hybrid_Executive_%28IV%29_%E2%80%93_f_18102020.jpg"],["Honda","Prelude",1998,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/01/1998_Honda_Prelude_VTi_Automatic_2.2_Front.jpg/1280px-1998_Honda_Prelude_VTi_Automatic_2.2_Front.jpg"],["Mazda","Mazda3",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mazda3_SKYACTIV-G.jpg/1280px-Mazda3_SKYACTIV-G.jpg"],["Mazda","CX-5",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/2024_Mazda_CX-5_2.5_S_Select_in_Platinum_Quartz_Metallic%2C_front_right.jpg/1280px-2024_Mazda_CX-5_2.5_S_Select_in_Platinum_Quartz_Metallic%2C_front_right.jpg"],["Subaru","Outback",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/2026_Subaru_Outback_Wilderness%2C_front_left%2C_05-24-2026.jpg/1280px-2026_Subaru_Outback_Wilderness%2C_front_left%2C_05-24-2026.jpg"],["Subaru","Forester",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Subaru_Forester_%28SL%29_e-BOXER_DSC_8811.jpg/1280px-Subaru_Forester_%28SL%29_e-BOXER_DSC_8811.jpg"],["Mitsubishi","Pajero",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Mitsubishi_V98_Pajero_Long_Body_Super_Exceed_3200_DI-D.JPG/1280px-Mitsubishi_V98_Pajero_Long_Body_Super_Exceed_3200_DI-D.JPG"],["Mitsubishi","L200",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Mitsubishi_Triton_LC_2.4_GLS_2WD_Blade_Silver_Metallic_%28cropped%29.jpg/1280px-Mitsubishi_Triton_LC_2.4_GLS_2WD_Blade_Silver_Metallic_%28cropped%29.jpg"],["Hyundai","Elantra",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/2023_Hyundai_Elantra_Limited_in_Silver%2C_front_left%2C_04-04-2026.jpg/1280px-2023_Hyundai_Elantra_Limited_in_Silver%2C_front_left%2C_04-04-2026.jpg"],["Hyundai","Tucson",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Hyundai_Tucson_1.6_T-GDI_PHEV_Prime_%28IV%29_%E2%80%93_f_05072025.jpg/1280px-Hyundai_Tucson_1.6_T-GDI_PHEV_Prime_%28IV%29_%E2%80%93_f_05072025.jpg"],["Hyundai","Santa Fe",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/2024_Hyundai_Santa_Fe_Luxury_AWD_in_Hampton_Grey%2C_front_left%2C_2024-06-30.jpg/1280px-2024_Hyundai_Santa_Fe_Luxury_AWD_in_Hampton_Grey%2C_front_left%2C_2024-06-30.jpg"],["Kia","Sportage",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/2025_Kia_Sportage_S_front_only.jpg/1280px-2025_Kia_Sportage_S_front_only.jpg"],["Kia","Rio",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/2021_Kia_Rio_3_MHEV_facelift_1.0.jpg/1280px-2021_Kia_Rio_3_MHEV_facelift_1.0.jpg"],["Volkswagen","Tiguan",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Volkswagen_Tiguan_III_IMG_8823_%28cropped%29.jpg/1280px-Volkswagen_Tiguan_III_IMG_8823_%28cropped%29.jpg"],["Volkswagen","Touareg",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Volkswagen_Touareg_%282023%29_IMG_2080.jpg/1280px-Volkswagen_Touareg_%282023%29_IMG_2080.jpg"],["Audi","TT",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/2019_Audi_TT_Sport_40_TFSi_S-A_2.0_Front.jpg/1280px-2019_Audi_TT_Sport_40_TFSi_S-A_2.0_Front.jpg"],["Audi","Q7",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Audi_Q7_4M_FL2_3.0_V6_MHEV_quattro_Satellite_Silver_Metallic_01_%28cropped%29.jpg/1280px-Audi_Q7_4M_FL2_3.0_V6_MHEV_quattro_Satellite_Silver_Metallic_01_%28cropped%29.jpg"],["Audi","Q5",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Audi_Q5_2.0_TDI_quattro_S_line_%28GU%29_%E2%80%93_f_13102025.jpg/1280px-Audi_Q5_2.0_TDI_quattro_S_line_%28GU%29_%E2%80%93_f_13102025.jpg"],["BMW","M3",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/BMW_M3_Competition_%28G80%29_IMG_4041.jpg/1280px-BMW_M3_Competition_%28G80%29_IMG_4041.jpg"],["BMW","M5",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/BMW_M5_%28G90%29_MYLE_Festival_2025_DSC_9648.jpg/1280px-BMW_M5_%28G90%29_MYLE_Festival_2025_DSC_9648.jpg"],["Mercedes-Benz","GLE",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Mercedes-Benz_GLE_350_d_4MATIC_AMG_Line_%28V_167%29_%E2%80%93_f_18042021.jpg/1280px-Mercedes-Benz_GLE_350_d_4MATIC_AMG_Line_%28V_167%29_%E2%80%93_f_18042021.jpg"],["Ford","Escape",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/2021_Ford_Escape_Hybrid_SEL_AWD_in_Oxford_White%2C_front_left.jpg/1280px-2021_Ford_Escape_Hybrid_SEL_AWD_in_Oxford_White%2C_front_left.jpg"],["Chevrolet","Malibu",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Chevrolet_Malibu_LT_%28IX%2C_Facelift%29_%E2%80%93_f_02112024.jpg/1280px-Chevrolet_Malibu_LT_%28IX%2C_Facelift%29_%E2%80%93_f_02112024.jpg"],["Dodge","Durango",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/2021_Dodge_Durango_GT_%28facelift%29%2C_front_6.21.22.jpg/1280px-2021_Dodge_Durango_GT_%28facelift%29%2C_front_6.21.22.jpg"],["Ram","1500",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/2017_Ram_1500_Express_Crew_Cab%2C_front_left%2C_09-02-2022.jpg/1280px-2017_Ram_1500_Express_Crew_Cab%2C_front_left%2C_09-02-2022.jpg"],["Lamborghini","Countach LPI 800-4",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/2022_Lamborghini_Countach.jpg/1280px-2022_Lamborghini_Countach.jpg"],["Maserati","Quattroporte",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/2015_Maserati_Quattroporte_DV6_Automatic_3.0_Front.jpg/1280px-2015_Maserati_Quattroporte_DV6_Automatic_3.0_Front.jpg"],["Land Rover","Discovery",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/2018_Land_Rover_Discovery_Luxury_HSE_TD6_3.0_Front.jpg/1280px-2018_Land_Rover_Discovery_Luxury_HSE_TD6_3.0_Front.jpg"],["Fiat","Panda",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/2018_Fiat_Panda_Easy_1.2.jpg/1280px-2018_Fiat_Panda_Easy_1.2.jpg"],["Volvo","XC90",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Volvo_XC90_T8_AWD_Plug-in_Hybrid_Plus_%28II%2C_2._Facelift%29_%E2%80%93_f_03102025.jpg/1280px-Volvo_XC90_T8_AWD_Plug-in_Hybrid_Plus_%28II%2C_2._Facelift%29_%E2%80%93_f_03102025.jpg"],["Peugeot","208",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Peugeot_208_PureTech_130_EAT8_Allure_GT-Line_%28II%29_%E2%80%93_f_17102021.jpg/1280px-Peugeot_208_PureTech_130_EAT8_Allure_GT-Line_%28II%29_%E2%80%93_f_17102021.jpg"],["SEAT","León",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/2020_SEAT_Leon_FR_TSi_Evo_1.5_Front.jpg/1280px-2020_SEAT_Leon_FR_TSi_Evo_1.5_Front.jpg"],["SEAT","Ibiza",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/2018_SEAT_Ibiza_SE_Technology_MPi_1.0_Front.jpg/1280px-2018_SEAT_Ibiza_SE_Technology_MPi_1.0_Front.jpg"],["Suzuki","Jimny",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/2019_Suzuki_Jimny_SZ5_4X4_Automatic_1.5.jpg/1280px-2019_Suzuki_Jimny_SZ5_4X4_Automatic_1.5.jpg"],["Suzuki","Swift",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Suzuki_Swift_%282024%29_hybrid_DSC_6076.jpg/1280px-Suzuki_Swift_%282024%29_hybrid_DSC_6076.jpg"],["Škoda","Octavia",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Skoda_Octavia_IV_liftback_%28cropped%29.jpg/1280px-Skoda_Octavia_IV_liftback_%28cropped%29.jpg"],["Dacia","Duster",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Dacia_Duster_TCe_130_Extreme_%28III%29_%E2%80%93_f_13102024.jpg/1280px-Dacia_Duster_TCe_130_Extreme_%28III%29_%E2%80%93_f_13102024.jpg"],["Lincoln","Continental",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/0b/2019_Lincoln_Continental_%22Select%22%2C_front_10.29.19.jpg/1280px-2019_Lincoln_Continental_%22Select%22%2C_front_10.29.19.jpg"],["Toyota","Avanza",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/2022_Toyota_Avanza_1.5_G_Toyota_Safety_Sense_W101RE_%2820220403%29.jpg/1280px-2022_Toyota_Avanza_1.5_G_Toyota_Safety_Sense_W101RE_%2820220403%29.jpg"],["Nissan","NP300 (Navara)",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/2021_Nissan_Navara_facelift_%28cropped%29.jpg/1280px-2021_Nissan_Navara_facelift_%28cropped%29.jpg"],["Chevrolet","Trax",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/2024_Chevrolet_Trax_2RS%2C_front_left%2C_12-10-2023.jpg/1280px-2024_Chevrolet_Trax_2RS%2C_front_left%2C_12-10-2023.jpg"],["Chevrolet","Equinox",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Chevrolet_Equinox_LT_%28III%2C_Facelift%29_%E2%80%93_f_05102022.jpg/1280px-Chevrolet_Equinox_LT_%28III%2C_Facelift%29_%E2%80%93_f_05102022.jpg"],["Chevrolet","C20 Silverado",1981,"https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/81-82_Chevrolet_C20_Silverado_Camper_Special_regular_cab_front_view.jpg/1280px-81-82_Chevrolet_C20_Silverado_Camper_Special_regular_cab_front_view.jpg"],["Honda","HR-V",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/2023_Honda_HR-V_Advance_i-MMD_CVT_1.5.jpg/1280px-2023_Honda_HR-V_Advance_i-MMD_CVT_1.5.jpg"],["Toyota","Highlander",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Toyota_Highlander_Hybrid_%28XU70%29_1X7A6356.jpg/1280px-Toyota_Highlander_Hybrid_%28XU70%29_1X7A6356.jpg"],["Toyota","Sequoia",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/2023_Toyota_Sequoia_Limited_in_Wind_Chill_Pearl%2C_Front_Right%2C_01-16-2023.jpg/1280px-2023_Toyota_Sequoia_Limited_in_Wind_Chill_Pearl%2C_Front_Right%2C_01-16-2023.jpg"],["Nissan","Altima",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/2024_Nissan_Altima_SR%2C_front_left%2C_05-05-2025.jpg/1280px-2024_Nissan_Altima_SR%2C_front_left%2C_05-05-2025.jpg"],["Nissan","Pathfinder",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/2023_Nissan_Pathfinder_Platinum_4WD_in_Baja_Storm_Metallic%2C_front_left.jpg/1280px-2023_Nissan_Pathfinder_Platinum_4WD_in_Baja_Storm_Metallic%2C_front_left.jpg"],["Volkswagen","Jetta (A3)",1995,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Vento_Jetta_3.jpg/1280px-Vento_Jetta_3.jpg"],["Volkswagen","Gol",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Volkswagen_Gol_Highline_2023_%2853708009248%29_%28cropped%29.jpg/1280px-Volkswagen_Gol_Highline_2023_%2853708009248%29_%28cropped%29.jpg"],["Volkswagen","Caddy",2021,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/69/Volkswagen_Caddy_Maxi_postfacelift_in_Deidesheim.jpg/1280px-Volkswagen_Caddy_Maxi_postfacelift_in_Deidesheim.jpg"],["Volkswagen","Transporter",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/2017_Volkswagen_Transporter_T28_Highline_TDi_2.0_Front.jpg/1280px-2017_Volkswagen_Transporter_T28_Highline_TDi_2.0_Front.jpg"],["Renault","Kangoo",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/2024_Renault_Kangoo_in_Mineral_White%2C_front_left%2C_06-12-2025.jpg/1280px-2024_Renault_Kangoo_in_Mineral_White%2C_front_left%2C_06-12-2025.jpg"],["Mazda","CX-9",2017,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Mazda_CX-9_%28TC%29_1X7A0316.jpg/1280px-Mazda_CX-9_%28TC%29_1X7A0316.jpg"],["Kia","K3 (Forte)",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/Kia_K3_BD_FL_Snow_White_Pearl_%2813%29_%28cropped%29.jpg/1280px-Kia_K3_BD_FL_Snow_White_Pearl_%2813%29_%28cropped%29.jpg"],["Kia","Soul",2023,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/2023_Kia_Soul_GT-Line_%28facelift%29%2C_front_12.11.22.jpg/1280px-2023_Kia_Soul_GT-Line_%28facelift%29%2C_front_12.11.22.jpg"],["Hyundai","Accent",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/2019_Hyundai_Accent_1.6L%2C_front_10.8.19.jpg/1280px-2019_Hyundai_Accent_1.6L%2C_front_10.8.19.jpg"],["Mitsubishi","Montero Sport",2016,"https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Mitsubishi_Pajero_Sport_%283rd_generation%29_1X7A0409.jpg/1280px-Mitsubishi_Pajero_Sport_%283rd_generation%29_1X7A0409.jpg"],["Toyota","Land Cruiser 250",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/2024_Toyota_Land_Cruiser_250_VX_in_Platinum_White_Pearl_Mica%2C_front_left.jpg/1280px-2024_Toyota_Land_Cruiser_250_VX_in_Platinum_White_Pearl_Mica%2C_front_left.jpg"],["BMW","X3",2025,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/BMW_G45_20_IMG_3794.jpg/1280px-BMW_G45_20_IMG_3794.jpg"],["Audi","Q3",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Audi_Q3_F3_DSC_7494.jpg/1280px-Audi_Q3_F3_DSC_7494.jpg"],["Jeep","Compass",2019,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/2019_Jeep_Compass_Limited_2.4L%2C_front_7.6.19.jpg/1280px-2019_Jeep_Compass_Limited_2.4L%2C_front_7.6.19.jpg"],["Jeep","Renegade",2015,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Jeep_Renegade_1.6_MultiJet_2WD_Longitude_%E2%80%93_Frontansicht%2C_9._November_2014%2C_D%C3%BCsseldorf.jpg/1280px-Jeep_Renegade_1.6_MultiJet_2WD_Longitude_%E2%80%93_Frontansicht%2C_9._November_2014%2C_D%C3%BCsseldorf.jpg"],["Ford","Ka",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/2018_Ford_KA%2B_Zetec_1.0_Front.jpg/1280px-2018_Ford_KA%2B_Zetec_1.0_Front.jpg"],["Porsche","Type 64",1939,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Porsche_64_front.jpg/1280px-Porsche_64_front.jpg"],["Porsche","718 RSK",1958,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Porsche_718RSK_Spyder%2C_front_right%2C_Stratford.jpg/1280px-Porsche_718RSK_Spyder%2C_front_right%2C_Stratford.jpg"],["Porsche","912",1966,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Porsche_912_%282016-07-02_Sp%29.JPG/1280px-Porsche_912_%282016-07-02_Sp%29.JPG"],["Porsche","911 E",1969,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Porsche_911E_ca_1969.jpg/1280px-Porsche_911E_ca_1969.jpg"],["Porsche","911 GT1",1997,"https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Porsche_911_GT1-96_front-left_Porsche_Museum.jpg/1280px-Porsche_911_GT1-96_front-left_Porsche_Museum.jpg"],["Porsche","911 GT2 RS (991)",2018,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Porsche_991_GT2_RS_%2841654760692%29_%28cropped%29.jpg/1280px-Porsche_991_GT2_RS_%2841654760692%29_%28cropped%29.jpg"],["Porsche","911 GT3 (992)",2022,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Porsche_992_GT3_1X7A0323.jpg/1280px-Porsche_992_GT3_1X7A0323.jpg"],["Porsche","935",1979,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Porsche_935_Turbo_K3_Kremer_Racing_%286794053122%29.jpg/1280px-Porsche_935_Turbo_K3_Kremer_Racing_%286794053122%29.jpg"],["Porsche","936",1977,"https://upload.wikimedia.org/wikipedia/commons/a/ac/Porsche_93677_Spider.jpg"],["Porsche","956",1983,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Porsche_956_Rothmans.jpg/1280px-Porsche_956_Rothmans.jpg"],["Porsche","908/3",1971,"https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/1971-05-29_Vic_Elford%2C_Porsche_908-3_%28Hatzenbach%29.jpg/1280px-1971-05-29_Vic_Elford%2C_Porsche_908-3_%28Hatzenbach%29.jpg"],["Porsche","910",1967,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Porsche_910_at_Barber_2010_01.jpg/1280px-Porsche_910_at_Barber_2010_01.jpg"],["Porsche","RS Spyder",2006,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Porsche_RS_Spyder_2006_frontright_2009-03-14_A.JPG/1280px-Porsche_RS_Spyder_2006_frontright_2009-03-14_A.JPG"],["Porsche","924",1977,"https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Porsche_924_in_the_Porsche-Museum_%282009%29_1X7A0347.jpg/1280px-Porsche_924_in_the_Porsche-Museum_%282009%29_1X7A0347.jpg"],["Porsche","968",1994,"https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/1994_Porsche_968.jpg/1280px-1994_Porsche_968.jpg"],["Porsche","718 Boxster Spyder",2020,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Porsche_718_Boxster_Spyder_IMG_2961.jpg/1280px-Porsche_718_Boxster_Spyder_IMG_2961.jpg"],["Porsche","963",2024,"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/2024_6_Hours_of_Spa-Francorchamps_Porsche_Penske_Motorsport_Porsche_963_No.5_%28DSC02380%29.jpg/1280px-2024_6_Hours_of_Spa-Francorchamps_Porsche_Penske_Motorsport_Porsche_963_No.5_%28DSC02380%29.jpg"],["Porsche","911 T Targa",1970,"https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Detmold_-_2017-08-26_-_Porsche_911_T_2-2_Targa_BJ_1970_%2802%29.jpg/1280px-Detmold_-_2017-08-26_-_Porsche_911_T_2-2_Targa_BJ_1970_%2802%29.jpg"],["Porsche","911 Carrera 3.2",1987,"https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Porsche_911_Carrera_3.2_Coup%C3%A9-_P6280053.jpg/1280px-Porsche_911_Carrera_3.2_Coup%C3%A9-_P6280053.jpg"],["Porsche","911 Speedster (G)",1989,"https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Porsche_911_G-series_Speedster_%281989%29_Solitude_Revival_2022_1X7A0417.jpg/1280px-Porsche_911_G-series_Speedster_%281989%29_Solitude_Revival_2022_1X7A0417.jpg"],["Porsche","911 Carrera RSR",1974,"https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Porsche_911_Carrera_RSR%2C_Bj._1974_%282011-08-13_Sp%29.JPG/1280px-Porsche_911_Carrera_RSR%2C_Bj._1974_%282011-08-13_Sp%29.JPG"],["Porsche","911 Carrera (993)",1996,"https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Porsche_993_911_Carrera_Amethyst_Metallic_%283%29.jpg/1280px-Porsche_993_911_Carrera_Amethyst_Metallic_%283%29.jpg"],["Porsche","911 Dakar",2023,"https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/2023_Porsche_911_Dakar_HCC24.jpg/1280px-2023_Porsche_911_Dakar_HCC24.jpg"],["Porsche","911 Sport Classic",2022,"https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/2022_Porsche_911_Sport_Classic_992.jpg/1280px-2022_Porsche_911_Sport_Classic_992.jpg"],["Porsche","911 R",2016,"https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/2016_Porsche_911_R_991.jpg/1280px-2016_Porsche_911_R_991.jpg"],["Porsche","924 Carrera GT",1980,"https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/1980_Porsche_924_Carrera_GT.jpg/1280px-1980_Porsche_924_Carrera_GT.jpg"],["Porsche","Boxster Spyder (987)",2010,"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/PORSCHE_987_BOXSTER_SPYDER_China.jpg/1280px-PORSCHE_987_BOXSTER_SPYDER_China.jpg"],["Porsche","Cayman GT4",2015,"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Porsche_Cayman_GT4_%28981%29_%2821875364479%29.jpg/1280px-Porsche_Cayman_GT4_%28981%29_%2821875364479%29.jpg"],["Porsche","Cayenne (955)",2004,"https://thumb.wikimedia.org/wikipedia/commons/thumb/9/92/Porsche_Cayenne_%28955%29_Washington_DC_Metro_Area%2C_USA.jpg/1280px-Porsche_Cayenne_%28955%29_Washington_DC_Metro_Area%2C_USA.jpg"],["Porsche","Panamera (970)",2010,"https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/Porsche_970_Panamera_front.JPG/1280px-Porsche_970_Panamera_front.JPG"],["Porsche","911 GT3 RS (997)",2007,"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Porsche_997_GT3_RS_%282006%29_IMG_2546.jpg/1280px-Porsche_997_GT3_RS_%282006%29_IMG_2546.jpg"],["Porsche","356 A Speedster",1957,"https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Porsche_356_A_Speedster_mit_Hardtop_%282011-08-13_Sp%29.JPG/1280px-Porsche_356_A_Speedster_mit_Hardtop_%282011-08-13_Sp%29.JPG"],["Porsche","911 ST",1971,"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/1971_Porsche_911_ST.jpg/1280px-1971_Porsche_911_ST.jpg"],["Porsche","Taycan Cross Turismo",2024,"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/2024_Porsche_Taycan_Cross_Turismo_DSC_7029.jpg/1280px-2024_Porsche_Taycan_Cross_Turismo_DSC_7029.jpg"],["Porsche","919 Hybrid",2016,"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a4/2016_Porsche_919_Hybrid_Le_Mans.jpg/1280px-2016_Porsche_919_Hybrid_Le_Mans.jpg"],["Porsche","Boxster Spyder (981)",2015,"https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ea/2015_Porsche_Boxster_Spyder_2.jpg/1280px-2015_Porsche_Boxster_Spyder_2.jpg"]];
if(window.BANCO_MAS) QUIZ_CARS.push(...BANCO_MAS.fotos);   // versiones hermanas (js/banco-retos.js)
const ZQ_LEVELS=[7,4.6,3,1.9,1];
let zq={pool:null,era:"classic",car:null,img:"",focus:[50,50],level:0,options:[],answered:null,score:0,round:0,streak:0,used:new Set(),loading:false};
async function zqPool(){
  if(zq.pool) return zq.pool;
  const cat=await loadCatalogIndex();
  // un elemento por foto: así la misma marca/modelo aparece con distintas tomas
  const pool=[];
  cat.forEach(e=>{ const imgs=new Set([e.image,...catVariants(e).flatMap(v=>v.images||[])].filter(Boolean)); imgs.forEach(u=>pool.push({e,url:u})); });
  // y los íconos genéricos, para que no salgan solo coches que subimos nosotros
  const known=new Set(cat.map(e=>zqLabel(e).toLowerCase()));
  QUIZ_CARS.forEach(([brand,name,year,image])=>{ const e={brand,name,year,image,generic:true}; if(!known.has(zqLabel(e).toLowerCase())) pool.push({e,url:image}); });
  zq.pool=pool; return pool;
}
const zqYear=e=>parseInt(e.year,10)||0;
function zqLabel(e){ return ((e.brand||"")+" "+(e.name||"")).trim(); }
// busca la zona con más detalle de la foto (faros, parrilla, rines…) evitando cielo y piso lisos
function zqFocus(url){
  return new Promise(res=>{
    const fallback=()=>res([30+Math.random()*40,40+Math.random()*30]);
    const im=new Image(); im.crossOrigin="anonymous";
    im.onload=()=>{ try{
      const W=48,H=32,cv=document.createElement("canvas"); cv.width=W; cv.height=H;
      const g=cv.getContext("2d",{willReadFrequently:true}); g.drawImage(im,0,0,W,H);
      const d=g.getImageData(0,0,W,H).data, lum=(x,y)=>{ const i=(y*W+x)*4; return d[i]*.3+d[i+1]*.59+d[i+2]*.11; };
      const cells=[];
      for(let y=3;y<H-3;y++) for(let x=3;x<W-3;x++){
        // detalle = contraste local (gradientes) en una ventana de 5x5
        let e=0; for(let yy=-2;yy<=2;yy++) for(let xx=-2;xx<=2;xx++) e+=Math.abs(lum(x+xx,y+yy)-lum(x+xx+1,y+yy))+Math.abs(lum(x+xx,y+yy)-lum(x+xx,y+yy+1));
        const center=1-Math.hypot((x/W-.5)*1.2,(y/H-.55)*1.6);   // preferir la zona central, donde suele estar el coche
        cells.push({x,y,score:e*(.6+.4*Math.max(0,center))});
      }
      cells.sort((a,b)=>b.score-a.score);
      const top=cells.slice(0,Math.max(6,Math.round(cells.length*.04)));
      const c=top[Math.floor(Math.random()*top.length)];
      res([(c.x+.5)/W*100,(c.y+.5)/H*100]);
    }catch(e){ fallback(); } };
    im.onerror=fallback; im.src=url;
  });
}
/* ---------- RESPUESTAS QUE ENGAÑAN ----------
   Si sale un Porsche, las cuatro opciones son Porsche: ver el escudo ya no basta. Se eligen los más parecidos
   por marca, familia (911, M3, Corvette…), tipo de coche y época, con algo de azar para que no se repitan. */
const pqPlain=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const pqTok=e=>pqPlain(e.name).replace(/[()'"]/g," ").replace(/(\d)\.(\d)/g,"$1$2").split(/[^a-z0-9]+/).filter(t=>t&&t!==pqPlain(e.brand)&&!/^(coupe|the|de|con|serie|clase)$/.test(t));
const PQ_SUV=/cayenne|macan|urus|purosangue|levante|dbx|bentayga|cullinan|stelvio|\bx[1-7]\b|\bq[2-8]\b|gl[a-e]\b|rav4|hilux|cruiser|4runner|tundra|tacoma|sequoia|highlander|silverado|tahoe|suburban|colorado|blazer|equinox|trax|c[12]0\b|f-1[05]0|bronco|ranger|explorer|expedition|escape|maverick|cr-v|hr-v|cx-|tiguan|touareg|atlas|amarok|id\.4|frontier|kicks|juke|patrol|np300|pathfinder|wrangler|cherokee|gladiator|compass|renegade|durango|escalade|navigator|lm002|defender|discovery|range rover|evoque|forester|outback|xc\d|montero|pajero|l200|telluride|sportage|tucson|santa fe|duster|hummer|\bh[12]\b|jimny|\brx\b|lx 5|3008|formentor|crossback|r1t|cybertruck|model [xy]\b|bz4x|trackhawk|series i\b|\bmb\b|cj-|1500|g500/i;
const PQ_CALLE=/aveo|spark|bolt|malibu|corolla (?!levin)|corolla$|camry|prius|yaris 20|yaris$|sienna|crown|avanza|focus$|fiesta$|\bka\b|serie [37]|golf \(|jetta|polo|\bgol\b|caddy|transporter|new beetle|clase [aces]|sprinter|cls$|march|sentra|leaf|altima|civic$|accord|odyssey|\be$|fit$|mazda[23]|a3 sed|i30|ioniq|elantra|accent|\brio\b|\bk3\b|soul|\bev6\b|uno$|panda|clio$|megane$|twingo|e-tech|kangoo|model [3s]\b|\b(is|ls)$|206|208$|147|\bc4\b|fortwo|corsa|octavia|leon|ibiza|swift|\b300 |300$|pt cruiser|tlx|q50|g70|charger 2015/i;
function pqTipo(e){ const l=pqPlain((e.name||"")); if(PQ_SUV.test(l)) return "suv"; if(PQ_CALLE.test(l)) return "calle"; return "deportivo"; }
// ¿podrían ser el mismo coche con otro nombre? (no sería justo ponerlo como opción falsa)
function pqMismo(a,b){
  if(!zqBrandIs(a,b.brand)) return false;
  const A=pqTok(a), B=pqTok(b), [s,l]=A.length<=B.length?[A,B]:[B,A], dy=Math.abs(zqYear(a)-zqYear(b));
  return s.every(t=>l.includes(t))&&(s.length===l.length||dy<=1);
}
function pqParecido(a,b){
  const A=pqTok(a), B=new Set(pqTok(b)), dy=zqYear(a)&&zqYear(b)?Math.abs(zqYear(a)-zqYear(b)):15;
  let p=zqBrandIs(a,b.brand)?60:0;
  A.forEach((t,i)=>{ if(B.has(t)) p+=p>=60?(i===0?22:9):0; });
  if(pqTipo(a)!==pqTipo(b)) p-=35;
  return p-Math.min(40,dy*1.3);
}
// nivel: 1 normal (mezcla marcas), 2 difícil, 3 experto (las versiones hermanas)
function pqOpciones(e,todos,nivel,injusto){
  const right=zqLabel(e), vistos=new Set([right.toLowerCase()]), c=[];
  todos.forEach(x=>{ const l=zqLabel(x), k=l.toLowerCase(); if(!x.name||vistos.has(k)||pqMismo(e,x)||(injusto&&injusto(e,x))) return; vistos.add(k); c.push({x,l,p:pqParecido(e,x)+Math.random()*(nivel>=3?8:nivel===2?26:60)-(nivel===1&&zqBrandIs(x,e.brand)?25:0)}); });
  c.sort((a,b)=>b.p-a.p);
  const out=[{x:e,l:right}];
  for(const k of c){ if(out.length>=4) break; if(!out.some(o=>pqMismo(o.x,k.x))) out.push(k); }
  return gmShuffle(out.map(o=>o.l));
}
function zqOptions(e,pool,brand){
  const todos=pool.map(p=>p.e).filter(x=>!zqHidden(x)&&(!brand||zqBrandIs(x,brand)));
  return pqOpciones(e,todos,2);
}
// sonido: además de otras grabaciones, coches de la misma marca y época; nunca dos con el mismo motor
const pqCodigo=e=>(String(e.name).match(/\(([^)]+)\)/)||[])[1]||"";
const sqInjusto=(a,b)=>zqBrandIs(a,b.brand)&&((pqCodigo(a)&&pqCodigo(a)===pqCodigo(b)&&!/rmula|rally|wrc/i.test(pqCodigo(a)))||(pqTok(a)[0]===pqTok(b)[0]&&Math.abs(zqYear(a)-zqYear(b))<=3));
function sqOpciones(cur,nivel){
  const mismos=SQ_ALL.filter(x=>x.cat===cur.cat), extra=cur.cat==="road"?QUIZ_CARS.map(([brand,name,year])=>({brand,name,year})).filter(x=>pqTipo(x)==="deportivo"&&!/917|956|962|936|910|908|935|963|919|RS Spyder|787B|RSR|GT1|W196|SLR$/.test(x.name)):[];
  const base=mismos.length>=4?mismos:SQ_ALL.filter(x=>(x.cat==="road")===(cur.cat==="road"));
  return pqOpciones(cur,[...base,...extra],nivel,sqInjusto);
}
// elige el siguiente coche: sin repetir, por época, y 10 íconos externos por cada coche del catálogo
// (los que subimos nosotros se reconocen al instante)
// marcas con suficientes coches para tener su propia edición (Porsche primero)
const zqBrandIs=(e,b)=>String(e.brand||"").trim().toLowerCase()===String(b).toLowerCase();
const ZQ_EDITIONS=(()=>{ const n={}; QUIZ_CARS.forEach(c=>{ n[c[0]]=(n[c[0]]||0)+1; }); return Object.keys(n).filter(b=>n[b]>=20).sort((a,b)=>a==="Porsche"?-1:b==="Porsche"?1:n[b]-n[a]); })();
function zqChoose(pool,era,used,brand){
  pool=pool.filter(p=>!zqHidden(p.e)&&(!brand||zqBrandIs(p.e,brand)));
  let list=pool.filter(p=>!used.has(p.url));
  if(era==="classic") list=list.filter(p=>{ const y=zqYear(p.e); return y>1900&&y<1990; });
  if(!list.length){ used.clear(); list=pool; }
  if(!list.length) return null;
  const ext=list.filter(p=>p.e.generic), own=list.filter(p=>!p.e.generic);
  if(ext.length&&own.length) list=Math.random()<10/11?ext:own;
  return list[Math.floor(Math.random()*list.length)];
}
async function zqNext(){
  if(zq.loading) return; zq.loading=true;
  const view=$("#zqStage"); if(view) view.classList.add("busy");
  try{
    const pool=await zqPool();
    const pick=zqChoose(pool,zq.era,zq.used,zq.brand);
    if(!pick){ zq.car=null; zq.empty=true; return; }
    zq.used.add(pick.url);
    zq.car=pick.e; zq.img=pick.url; zq.level=0; zq.answered=null; zq.round++;
    zq.focus=await zqFocus(pick.url);
    zq.options=zqOptions(pick.e,pool,zq.brand);
  }finally{ zq.loading=false; }
  if(currentAct==="zoom") renderZoomQuiz();   // si ya cambiaste de actividad, no la pisa
}
function zqApply(){
  const im=$("#zqImg"); if(!im) return;
  const z=zq.answered?1:ZQ_LEVELS[zq.level];
  im.style.transformOrigin=zq.focus[0]+"% "+zq.focus[1]+"%";
  im.style.transform="scale("+z+")";
  const lv=$("#zqLevel"); if(lv) lv.textContent=zq.answered?"":"Pista "+(zq.level+1)+" de "+ZQ_LEVELS.length;
}
function zqHint(){ if(zq.answered||zq.level>=ZQ_LEVELS.length-1) return; zq.level++; zqApply(); renderZqPanel(); }
function zqAnswer(label){
  if(zq.answered) return;
  const right=zqLabel(zq.car), ok=label===right;
  // más puntos mientras más cerrada estaba la imagen
  const pts=ok?(ZQ_LEVELS.length-zq.level)*10:0;
  if(!ok&&zq.streak>0) gmBest("quiz",zq.streak);   // la racha que termina cuenta para el ranking
  zq.answered={label,ok,pts}; zq.score+=pts; zq.streak=ok?zq.streak+1:0;
  zqApply(); renderZqPanel();
}
function zqReveal(){ if(!zq.answered){ if(zq.streak>0) gmBest("quiz",zq.streak); zq.answered={label:null,ok:false,pts:0}; zq.streak=0; zqApply(); renderZqPanel(); } }
function renderZqPanel(){
  const p=$("#zqPanel"); if(!p||!zq.car) return;
  const right=zqLabel(zq.car), a=zq.answered;
  p.innerHTML=`<div class="zq-opts">${zq.options.map(o=>{ const st=a?(o===right?"right":(o===a.label?"wrong":"")):"";
      return `<button class="zq-opt ${st}" ${a?"disabled":""} onclick="zqAnswer(${JSON.stringify(o).replace(/"/g,"&quot;")})">${esc(o)}</button>`; }).join("")}</div>
    ${a?`<div class="zq-res ${a.ok?"ok":""}"><div class="zq-k">${a.ok?"¡Correcto! +"+a.pts:(a.label?"No era ese":"La respuesta")}</div>
        <div class="zq-ans">${esc(right)}</div><div class="zq-y">${esc(String(zq.car.year||""))}${zq.car.generic?" · Foto: Wikimedia Commons":""}</div></div>`
      :`<div class="zq-hint"><button class="btn" onclick="zqHint()" ${zq.level>=ZQ_LEVELS.length-1?"disabled":""}>Más pista</button><button class="btn ghost" onclick="zqReveal()">Revelar</button></div>`}
    <div class="zq-score"><span>Puntos <b>${zq.score}</b></span><span>Racha <b>${zq.streak}</b></span><span>Mejor racha <b>${Math.max(gmBest("quiz").best,zq.streak)}</b></span><span>Ronda <b>${zq.round}</b></span></div>
    ${a?`<button class="btn primary zq-next" onclick="zqNext()">Siguiente coche</button>`:""}`;
}
function renderZoomQuiz(){
  const v=$("#actView"); if(!v) return;
  v.innerHTML=`<div class="panel zq">
    <div class="zq-top"><div><h3>¿Qué coche es?${zq.brand?` <span class="zq-ed">Edición ${esc(zq.brand)}</span>`:""}</h3><p class="lead">Un acercamiento a un detalle de un coche elegido al azar, del catálogo o de los grandes íconos. Cada pista abre un poco más la imagen; adivinar antes da más puntos.</p></div>
      <div class="zq-tools">
        <div class="gs-toggle" role="group"><button class="${zq.era==="classic"?"on":""}" onclick="zq.era='classic';zq.used.clear();zqNext()">Clásicos</button><button class="${zq.era==="all"?"on":""}" onclick="zq.era='all';zq.used.clear();zqNext()">Todos</button></div>
        <select class="ctrl zq-ed-sel" aria-label="Edición" onchange="zq.brand=this.value;zq.used.clear();zq.car=null;zq.round=0;zq.score=0;zq.streak=0;zqNext()">${["",...ZQ_EDITIONS].map(b=>`<option value="${b}" ${(zq.brand||"")===b?"selected":""}>${b?"Edición "+b:"Todas las marcas"}</option>`).join("")}</select>
        <button class="btn sm" onclick="zqFullscreen()">Pantalla completa</button>
        ${canSeePodcast()?`<button class="btn sm primary" onclick="openPodcast()">Modo podcast</button>`:""}
      </div></div>
    <div class="zq-body" id="zqBody">
      <div class="zq-stage" id="zqStage">${zq.car?`<img id="zqImg" src="${esc(zq.img)}" alt="Detalle de un coche" draggable="false">`:'<div class="zq-empty">Cargando el catálogo…</div>'}<span class="zq-level" id="zqLevel"></span></div>
      <div class="zq-panel" id="zqPanel"></div>
    </div>
    <p class="zq-keys">Teclado: <b>Espacio</b> más pista · <b>1–4</b> responder · <b>R</b> revelar · <b>N</b> siguiente</p>
  </div>`;
  if(!zq.car){ if(zq.empty) $("#zqStage").innerHTML='<div class="zq-empty">El catálogo todavía no tiene fotos.</div>'; else if(!zq.loading) zqNext(); return; }
  const im=$("#zqImg"); im.style.transition="none"; zqApply(); void im.offsetWidth; im.style.transition="";
  renderZqPanel();
  gmAttachBoard("quiz");
}
function zqFullscreen(){ const b=$("#zqBody"); try{ document.fullscreenElement?document.exitFullscreen():b.requestFullscreen(); }catch(e){} }
document.addEventListener("keydown",e=>{
  if(currentAct!=="zoom"||$("#tab-activities")?.style.display==="none"||!zq.car||pod) return;
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"")) return;
  if(e.key===" "){ e.preventDefault(); zqHint(); }
  else if(/^[1-4]$/.test(e.key)&&!zq.answered){ const o=zq.options[Number(e.key)-1]; if(o) zqAnswer(o); }
  else if(e.key==="r"||e.key==="R") zqReveal();
  else if((e.key==="n"||e.key==="N")&&zq.answered) zqNext();
});
/* ---------- 5-CAR GARAGE ---------- */
function renderFiveFree(){
  const v=$("#actView");
  const slots=Array.from({length:fiveN},(_,i)=>{
    const id=fivePick[i];
    if(!id) return `<div class="slot"><span class="n">${i+1}</span>${fiveReal&&fiveRoles[i]?`<div class="cap" style="background:var(--accent2);color:#1a1a1a">${fiveRoles[i]}</div>`:''}</div>`;
    const c=cars.find(x=>x.id===id); const img=firstImg(c);
    return `<div class="slot full">
      ${img?`<img src="${img}">`:`<div class="noimg" style="display:flex;align-items:center;justify-content:center;height:100%;font-size:28px;color:var(--ink-faint)"></div>`}
      <button class="rm" onclick="fiveRemove(${i})">×</button>
      <div class="cap">${c.brand||""} ${c.name||""}</div></div>`;
  }).join("");
  const chosen=new Set(fivePick.filter(Boolean));
  const totalVal=fivePick.filter(Boolean).reduce((s,id)=>{const c=cars.find(x=>x.id===id);return s+(Number(c?.price)||0);},0);
  const overBudget=fiveBudget>0 && totalVal>fiveBudget;
  const pct=fiveBudget>0?Math.min(100,totalVal/fiveBudget*100):0;
  const used=comboTags();
  const full=fivePick.filter(Boolean).length>=fiveN;
  const picker=cars.map(c=>{
    let dis=chosen.has(c.id)||(full&&!chosen.has(c.id));
    let why="";
    if(!dis&&fiveEra&&eraOf(c)!==fiveEra){dis=true;why="otra época";}
    if(!dis&&fiveReal){const nextSlot=fivePick.filter(Boolean).length;const req=fiveRoles[nextSlot];if(req&&!(c.tags||[]).includes(req)){dis=true;why="necesitas: "+req;}}
    const img=firstImg(c);
    return `<div class="pickrow ${dis?'dis':''}" onclick="fiveAdd('${c.id}')" title="${why}">
      ${img?`<img src="${img}">`:`<div class="pn"></div>`}
      <div class="info"><div class="t">${c.brand||""} ${c.name||""}</div>
        <div class="s">${c.year||""} · ${money(c)} · ★${avg(c).toFixed(1)}${(c.tags||[]).length?' · '+c.tags.slice(0,2).join(', '):''}</div></div>
    </div>`;
  }).join("");
  const eraOpts=`<option value="">Cualquier época</option>`+ERAS.map(e=>`<option value="${e.key}" ${fiveEra===e.key?'selected':''}>${e.label}</option>`).join("");
  const fiveAllTags=[...new Set([...categories,...cars.flatMap(c=>c.tags||[])])];
  v.innerHTML=`<div class="panel">
    <div class="gm-head"><h3>Garaje de ensueño</h3>${gmModes("five",[["game","Reto"],["free","Libre"]])}</div>
    <p class="lead">Arma tu combo soñado. Ajusta cuántos coches y activa límites opcionales (modo realista = cada coche aporta una categoría distinta). Guárdalo con nombre.</p>
    <div class="budgetbar" style="gap:16px">
      <label style="font-size:13px;color:var(--ink-dim);display:flex;align-items:center;gap:6px">N° coches
        <input class="ctrl" type="number" min="1" max="6" style="width:64px" value="${fiveN}" onchange="fiveN=Math.max(1,Math.min(6,Number(this.value)||5));fivePick=fivePick.filter(Boolean).slice(0,fiveN);renderFive()"></label>
      <label style="font-size:13px;color:var(--ink-dim);display:flex;align-items:center;gap:6px">
        <input type="checkbox" ${fiveReal?'checked':''} onchange="fiveReal=this.checked;renderFive()"> Modo realista</label>
      <label style="font-size:13px;color:var(--ink-dim);display:flex;align-items:center;gap:6px">Época
        <select class="ctrl" onchange="fiveEra=this.value;renderFive()">${eraOpts}</select></label>
    </div>
    <div class="budgetbar">
      <span style="font-size:13px;color:var(--ink-dim)">Presupuesto (opcional):</span>
      <input class="ctrl" type="number" step="any" style="width:170px" placeholder="ej. 5000000" value="${fiveBudget||''}" onchange="fiveBudget=Number(this.value)||0;renderFive()">
      <div class="meter"><div class="f ${overBudget?'over':''}" style="width:${pct}%"></div></div>
      <span style="font-size:13px;font-weight:700;color:${overBudget?'var(--accent)':'var(--ink)'}">$${totalVal.toLocaleString("en-US")}${fiveBudget?` / $${fiveBudget.toLocaleString("en-US")}`:''}</span>
    </div>
    ${fiveReal?`<div style="background:var(--bg2);border:1px solid var(--accent2);border-radius:10px;padding:12px;margin-bottom:14px">
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--accent2);margin-bottom:8px">Modo realista — categoría requerida por posición</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${Array.from({length:fiveN},(_,i)=>`<label style="font-size:12px;color:var(--ink-dim);display:flex;flex-direction:column;gap:3px">Coche ${i+1}
          <select class="ctrl" onchange="fiveRoles[${i}]=this.value;renderFive()">
            <option value="">Cualquiera</option>
            ${fiveAllTags.map(t=>`<option value="${t}" ${fiveRoles[i]===t?'selected':''}>${t}</option>`).join("")}
          </select></label>`).join("")}
      </div>
      <div style="font-size:11px;color:var(--ink-faint);margin-top:8px">El selector de coches solo dejará elegir los que cumplan la categoría de la siguiente posición vacía.</div>
    </div>`:""}
    <div class="fivewrap">
      <div>
        <div class="slots">${slots}</div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <input id="comboName" class="ctrl" style="flex:1;min-width:140px" placeholder="Nombre del combo (p.ej. 'Fin de semana italiano')">
          <button class="btn primary" onclick="saveCombo()" ${fivePick.filter(Boolean).length<1?'disabled style=opacity:.5':''}>Guardar combo</button>
          <button class="btn ghost" onclick="shareCombo()">Compartir</button>
          <button class="btn ghost sm" onclick="fivePick=[];renderFive()">Limpiar</button>
        </div>
      </div>
      <div>
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--ink-faint);margin-bottom:6px">Elige tus coches</div>
        <div class="picker">${picker||'<p style="padding:14px;color:var(--ink-faint)">No hay coches en tu garage.</p>'}</div>
      </div>
    </div>
    ${combos.length?`<div class="combolist"><div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:var(--ink-faint)">Combos guardados</div>
      ${combos.map((cb,i)=>`<div class="comboitem">
        <div class="mini">${cb.cars.map(id=>{const c=cars.find(x=>x.id===id);const im=c?firstImg(c):null;return im?`<img src="${im}">`:`<span></span>`;}).join("")}</div>
        <span class="t">${cb.name}</span>
        <button class="btn sm" onclick="loadCombo(${i})">Cargar</button>
        <button class="btn sm ghost" style="color:var(--accent)" onclick="delCombo(${i})">×</button>
      </div>`).join("")}
    </div>`:""}
  </div>`;
}
function comboTags(){const s=new Set();fivePick.filter(Boolean).forEach(id=>{const c=cars.find(x=>x.id===id);(c?.tags||[]).forEach(t=>s.add(t));});return s;}
function fiveAdd(id){
  if(fivePick.filter(Boolean).length>=fiveN){toast(`Ya tienes ${fiveN} coches`);return;}
  if(fivePick.includes(id))return;
  fivePick.push(id); renderFive();
}
function fiveRemove(i){fivePick[i]=undefined;fivePick=fivePick.filter(Boolean);renderFive();}
function saveCombo(){
  const picks=fivePick.filter(Boolean); if(!picks.length){toast("Añade coches primero");return;}
  const name=($("#comboName").value||"").trim()||`Combo ${combos.length+1}`;
  combos.push({name,cars:picks}); saveAll(); renderFive(); toast("Combo guardado");
}
function loadCombo(i){fivePick=[...combos[i].cars];fiveN=Math.max(fiveN,fivePick.length);renderFive();toast(`Cargado: ${combos[i].name}`);}
function delCombo(i){combos.splice(i,1);saveAll();renderFive();}
/* ---------- TIER LIST ---------- */
const TIER_DEFS=[{k:"S",c:"#e35d6a"},{k:"A",c:"#e8924a"},{k:"B",c:"#e8c84a"},{k:"C",c:"#8bc34a"},{k:"D",c:"#5aa9e6"}];
function tierFilteredCars(){
  if(tierFilter==="all")return cars.slice();
  if(tierFilter.startsWith("tag:"))return cars.filter(c=>(c.tags||[]).includes(tierFilter.slice(4)));
  if(tierFilter.startsWith("era:"))return cars.filter(c=>eraOf(c)===tierFilter.slice(4));
  return cars.slice();
}
function tierChip(c){
  const im=firstImg(c);
  return `<div class="poolcar ${tierSel===c.id?'sel':''}" draggable="true" ondragstart="tierDragId='${c.id}';event.dataTransfer.effectAllowed='move'" onclick="tierTap('${c.id}')">${im?`<img src="${im}">`:`<div class="pn"></div>`}${c.brand||""} ${c.name||""}</div>`;
}
function renderTierFree(){
  const v=$("#actView");
  if(!cars.length){v.innerHTML=`<div class="panel"><h3>Tier list</h3><p class="lead">Añade coches primero.</p></div>`;return;}
  const tags=[...new Set(cars.flatMap(c=>c.tags||[]))].sort();
  const eras=ERAS.filter(e=>cars.some(c=>eraOf(c)===e.key));
  const filterSel=`<select class="ctrl" onchange="tierFilter=this.value;tierSel=null;renderTier()">
    <option value="all" ${tierFilter==="all"?"selected":""}>Todos los coches</option>
    ${tags.length?`<optgroup label="Por categoría">${tags.map(t=>`<option value="tag:${t}" ${tierFilter==="tag:"+t?"selected":""}>${t}</option>`).join("")}</optgroup>`:""}
    ${eras.length?`<optgroup label="Por época">${eras.map(e=>`<option value="era:${e.key}" ${tierFilter==="era:"+e.key?"selected":""}>${e.label}</option>`).join("")}</optgroup>`:""}
  </select>`;
  const pool=tierFilteredCars();
  const rows=TIER_DEFS.map(t=>{
    const chips=pool.filter(c=>tierMap[c.id]===t.k).map(tierChip).join("");
    return `<div class="tierrow">
      <div class="tierlabel" style="background:${t.c}" onclick="tierPlace('${t.k}')">${t.k}</div>
      <div class="tierdrop" ondragover="event.preventDefault();this.classList.add('dragover')" ondragleave="this.classList.remove('dragover')" ondrop="tierDrop(event,'${t.k}')">${chips||'<span style="color:var(--ink-faint);font-size:12px;align-self:center">—</span>'}</div>
    </div>`;
  }).join("");
  const unranked=pool.filter(c=>!TIER_DEFS.some(t=>t.k===tierMap[c.id]));
  v.innerHTML=`<div class="panel">
    <div class="gm-head"><h3>Tier list</h3>${gmModes("tier",[["game","Contrarreloj"],["free","Mi tier list"]])}</div>
    <p class="lead">Toca un coche para seleccionarlo y luego toca un nivel (S, A, B, C, D). Puedes filtrar por categoría o por época.</p>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
      <span style="font-size:13px;color:var(--ink-dim)">Filtrar:</span>${filterSel}
      ${tierSel?`<span style="font-size:12px;color:var(--accent2);font-weight:700">● seleccionado — toca un nivel</span>`:""}
      <button class="btn sm ghost" style="margin-left:auto" onclick="autoTier()">Autollenar por promedio</button>
      <button class="btn sm ghost" style="color:var(--accent)" onclick="clearTier()">Vaciar</button>
    </div>
    ${rows}
    <div class="unranked"><h4>Sin clasificar — toca uno y luego un nivel (o aquí para quitarlo)</h4>
      <div class="tierdrop" onclick="if(tierSel)tierPlace('')" ondragover="event.preventDefault();this.classList.add('dragover')" ondragleave="this.classList.remove('dragover')" ondrop="tierDrop(event,'')" style="min-height:54px">${unranked.map(tierChip).join("")||'<span style="color:var(--ink-faint);font-size:12px;align-self:center">Todos clasificados </span>'}</div>
    </div>
  </div>`;
}
function tierTap(id){tierSel=tierSel===id?null:id;renderTier();}
function tierPlace(k){if(!tierSel)return;if(k)tierMap[tierSel]=k;else delete tierMap[tierSel];tierSel=null;saveAll();renderTier();}
function tierDrop(e,k){e.preventDefault();const id=tierDragId;if(!id)return;if(k)tierMap[id]=k;else delete tierMap[id];tierDragId=null;tierSel=null;saveAll();renderTier();}
function autoTier(){
  const pool=tierFilteredCars().slice().sort((a,b)=>avg(b)-avg(a));
  const n=pool.length||1;
  pool.forEach((c,i)=>{const q=i/n;tierMap[c.id]=q<0.2?"S":q<0.4?"A":q<0.6?"B":q<0.8?"C":"D";});
  saveAll();renderTier();toast("Clasificado por promedio");
}
function clearTier(){if(confirm("¿Vaciar la tier list (de los coches mostrados)?")){tierFilteredCars().forEach(c=>delete tierMap[c.id]);saveAll();renderTier();}}
function shareCombo(){
  const picks=fivePick.filter(Boolean).map(id=>{const c=cars.find(x=>x.id===id);return `${c.brand||""} ${c.name||""}`.trim();});
  if(!picks.length){toast("Arma un combo primero");return;}
  const txt=`Mi garaje de ensueño · Car Collection\n`+picks.map((p,i)=>`${i+1}. ${p}`).join("\n");
  if(navigator.clipboard){navigator.clipboard.writeText(txt).then(()=>toast("Copiado al portapapeles"));}
  else toast(txt);
}
/* ---------- TOP 100 ---------- */
function autoFillTop(){
  const sorted=[...cars].sort((a,b)=>avg(b)-avg(a));
  top100={}; sorted.forEach((c,i)=>{if(i<100)top100[c.id]=i+1;});
  saveAll(); renderTop100(); toast("Rankeado por promedio");
}
function clearTop(){if(confirm("¿Vaciar todo el Top 100?")){top100={};saveAll();renderTop100();}}
/* ---------- DUELOS (tournament) ---------- */
function renderTourneyFav(){
  const v=$("#actView");
  if(cars.length<2){
    v.innerHTML=`<div class="panel"><h3>Duelos</h3><p class="lead">Necesitas al menos 2 coches para jugar.</p></div>`;
    return;
  }
  if(!tourState){
    v.innerHTML=`<div class="panel"><div class="gm-head"><h3>Duelos — rey de la colina</h3>${gmModes("tourney",[["game","Más o menos"],["fav","Mi favorito"]])}</div>
      <p class="lead">Elige tu preferido entre dos. El ganador se queda y enfrenta al siguiente coche, uno por uno, hasta tu favorito definitivo.</p>
      <button class="btn primary" onclick="startTour()">Empezar</button></div>`;
    return;
  }
  if(!tourState.queue.length){
    const winner=cars.find(c=>c.id===tourState.champion);
    const img=winner?firstImg(winner):null;
    v.innerHTML=`<div class="panel" style="text-align:center">
      <h3>Tu favorito</h3>
      <div style="max-width:340px;margin:14px auto">
        <div class="vscard" style="cursor:default">
          <div class="ph">${img?`<img src="${img}">`:`<div class="noimg"></div>`}</div>
          <div class="cap"><div class="t">${winner.brand||""} ${winner.name||""}</div>
            <div class="s">${winner.year||""} · ★${avg(winner).toFixed(1)}</div></div>
        </div>
      </div>
      <button class="btn primary" onclick="startTour()">↻ Jugar otra vez</button></div>`;
    tourState=null; return;
  }
  const a=cars.find(c=>c.id===tourState.champion);
  const b=cars.find(c=>c.id===tourState.queue[0]);
  const pct=Math.round(tourState.duel/tourState.total*100);
  const card=(c,which,champ)=>{const img=firstImg(c);return `<div class="vscard" onclick="tourPick('${which}')" style="position:relative">
    ${champ?`<div style="position:absolute;top:8px;left:8px;z-index:3;background:var(--good);color:#0a0a0a;font-size:10px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;padding:2px 8px;border-radius:6px">★ Campeón</div>`:''}
    <div class="ph">${img?`<img src="${img}">`:`<div class="noimg"></div>`}</div>
    <div class="cap"><div class="t">${c.brand||""} ${c.name||""}</div><div class="s">${c.year||""} · ★${avg(c).toFixed(1)}</div></div></div>`;};
  v.innerHTML=`<div class="panel"><h3>¿Cuál prefieres? · Duelo ${tourState.duel+1} de ${tourState.total}</h3>
    <div class="tourbar"><div class="f" style="width:${pct}%"></div></div>
    <div class="vs">${card(a,'a',true)}<div class="vsmid">VS</div>${card(b,'b',false)}</div></div>`;
}
function startTour(){
  const ids=cars.map(c=>c.id).sort(()=>Math.random()-0.5);
  tourState={champion:ids[0], queue:ids.slice(1), total:ids.length-1, duel:0};
  renderTourney();
}
function tourPick(which){
  if(which==='b') tourState.champion=tourState.queue[0];
  tourState.queue.shift();
  tourState.duel++;
  renderTourney();
}
/* ======================================================================
   JUEGOS — retos para las actividades (draft, contrarreloj, torneo, duelos)
   ====================================================================== */
let actMode={five:"game",tier:"game",tourney:"game"};
function gmModes(key,labels){
  return `<div class="gs-toggle gm-modes" role="group">${labels.map(([k,l])=>`<button class="${actMode[key]===k?"on":""}" onclick="actMode.${key}='${k}';renderAct()">${l}</button>`).join("")}</div>`;
}
function gmBest(key,val){
  if(val!=null&&GM_KEY[key]) gmSubmit(GM_KEY[key],val);   // el servidor guarda el mejor (histórico y de la semana)
  let b=0;
  try{ b=Number(localStorage.getItem("cc-best-"+key))||0;
    if(val!=null&&val>b){ localStorage.setItem("cc-best-"+key,String(val)); return {best:val,isNew:b>0}; } }catch(e){}
  return {best:b,isNew:false};
}
function gmShuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const gmCalm=()=>{ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } };
function gmConfetti(host){
  if(gmCalm()) return;
  host=host||document.body;
  const box=document.createElement("div"); box.className="gm-confetti";
  const cols=["var(--accent)","var(--accent2)","var(--good)","var(--ink)"];
  for(let i=0;i<46;i++){
    const s=document.createElement("i");
    s.style.left=(Math.random()*100)+"%"; s.style.background=cols[i%cols.length];
    s.style.animationDelay=(Math.random()*.35)+"s"; s.style.animationDuration=(1.4+Math.random()*1.2)+"s";
    s.style.setProperty("--dx",(Math.random()*160-80)+"px"); s.style.setProperty("--r",(Math.random()*720-360)+"deg");
    box.appendChild(s);
  }
  host.appendChild(box); setTimeout(()=>box.remove(),3200);
}
function gmCount(el,to,fmt,ms){
  if(!el) return; fmt=fmt||(v=>String(Math.round(v)));
  if(gmCalm()){ el.textContent=fmt(to); return; }
  const t0=performance.now(), dur=ms||700;
  const step=t=>{ const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); el.textContent=fmt(to*e); if(k<1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const gmUsd=n=>{ n=Number(n)||0; return n>=1e6?"$"+(n/1e6).toFixed(n>=1e7?0:1)+" M":n>=1e3?"$"+Math.round(n/1e3)+" K":"$"+Math.round(n); };
const gmName=c=>((c.brand||"")+" "+(c.name||"")).trim();
const gmPh=(im,cls)=>im?`<img src="${esc(th(im,480))}" decoding="async" alt="" loading="lazy" draggable="false"${cls?` class="${cls}"`:""}>`:`<div class="noimg"></div>`;
function gmTyping(){ return /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||""); }
function gmActive(act){ return currentAct===act && $("#tab-activities")?.style.display!=="none" && !document.querySelector(".scrim.show") && !document.body.classList.contains("pm-open"); }

/* ---------- GARAJE DE ENSUEÑO: draft con presupuesto ---------- */
let draft=null, draftHard=false;
const DRAFT_RULES=[
  {t:"Al menos un clásico de antes de 1975", ok:p=>p.some(c=>parseInt(c.year,10)<1975)},
  {t:"Coches de 3 épocas distintas", ok:p=>new Set(p.map(eraOf).filter(Boolean)).size>=3},
  {t:"Máximo 2 coches de la misma marca", ok:p=>{ const m={}; p.forEach(c=>{ const b=(c.brand||"").toLowerCase(); m[b]=(m[b]||0)+1; }); return Object.values(m).every(n=>n<=2); }, keep:true},
  {t:"Uno con calificación de 9 o más", ok:p=>p.some(c=>avg(c)>=9)},
  {t:"Un coche de menos de $250 K", ok:p=>p.some(c=>Number(c.price)>0&&Number(c.price)<250000)},
  {t:"4 marcas distintas o más", ok:p=>new Set(p.map(c=>(c.brand||"").toLowerCase())).size>=4},
  {t:"Ningún coche de después de 2015", ok:p=>p.every(c=>!(parseInt(c.year,10)>2015)), keep:true},
];
const niceRound=n=>{ const p=Math.pow(10,Math.floor(Math.log10(n))-1); return Math.round(n/p)*p; };
function draftStart(){
  const pool=GC().filter(c=>firstImg(c));
  const priced=pool.filter(c=>Number(c.price)>0);
  let budget=0;
  if(priced.length>=8){
    const ps=priced.map(c=>Number(c.price)).sort((a,b)=>a-b);
    budget=niceRound(ps[Math.floor(ps.length*.5)]*5*(.8+Math.random()*.6));
  }
  draft={n:5,picks:[],offers:[],budget,rules:gmShuffle(DRAFT_RULES).slice(0,2),rerolls:1,deck:gmShuffle(pool.map(c=>c.id)),done:false,hard:draftHard};
  draftDeal(); renderFive();
}
function draftDeal(){
  const d=draft; let deck=d.deck.filter(id=>!d.picks.includes(id));
  if(deck.length<3) deck=gmShuffle(GC().filter(c=>firstImg(c)&&!d.picks.includes(c.id)).map(c=>c.id));
  d.offers=deck.slice(0,3); d.deck=deck.slice(3);
}
function draftPick(id){
  const d=draft; if(!d||d.done||d._busy||!d.offers.includes(id)) return; d._busy=true;
  const el=document.querySelector(`.gm-offer[data-id="${id}"]`);
  if(el){ el.classList.add("chosen"); document.querySelectorAll(".gm-offer").forEach(o=>{ if(o!==el) o.classList.add("gone"); }); }
  setTimeout(()=>{
    d._busy=false; d.picks.push(id);
    if(d.picks.length>=d.n){ d.done=true; d.offers=[]; renderFive(); draftReveal(); }
    else { draftDeal(); renderFive(); }
  },gmCalm()?0:320);
}
function draftReroll(){ const d=draft; if(!d||d.rerolls<1||d.done) return; d.rerolls--; d.deck=[...d.deck,...d.offers]; draftDeal(); renderFive(); }
function draftScore(d){
  const p=d.picks.map(id=>GC().find(c=>c.id===id)).filter(Boolean);
  const base=p.length?Math.round(p.reduce((s,c)=>s+avg(c),0)/p.length*10):0;
  const met=d.rules.filter(r=>r.ok(p)).length;
  const spent=p.reduce((s,c)=>s+(Number(c.price)||0),0);
  const over=!!d.budget&&spent>d.budget;
  const left=d.budget&&!over?Math.round((1-spent/d.budget)*10):0;
  const total=Math.max(0,base+met*15+left-(over?40:0));
  const grade=total>=125?"S":total>=110?"A":total>=95?"B":total>=75?"C":"D";
  return {p,base,met,spent,over,left,total,grade};
}
function draftReveal(){
  const s=draftScore(draft), rec=gmBest("draft",s.total);
  draft.result={...s,best:rec.best,isNew:rec.isNew};
  renderFive();
  gmCount($("#gmDraftPts"),s.total);
  if(rec.isNew||s.grade==="S"||s.grade==="A") gmConfetti($("#actView .gm-panel"));
}
function draftSave(){
  if(!draft) return;
  const name=`Reto ${new Date().toLocaleDateString()} · ${draft.result?draft.result.total+" pts":""}`;
  combos.push({name,cars:[...draft.picks]}); saveAll(); toast("Combo guardado");
}
function draftShare(){
  if(!draft||!draft.result) return;
  const r=draft.result;
  const txt=`Mi garaje de ensueño — ${r.total} pts (${r.grade})\n`+r.p.map((c,i)=>`${i+1}. ${gmName(c)}`).join("\n")+(draft.budget?`\nPresupuesto ${gmUsd(draft.budget)} · gastado ${gmUsd(r.spent)}`:"");
  if(navigator.clipboard) navigator.clipboard.writeText(txt).then(()=>toast("Copiado al portapapeles")); else toast(txt);
}
function renderFiveGame(){
  const v=$("#actView");
  const head=`<div class="gm-head"><div><h3>Garaje de ensueño</h3>
      <p class="lead">Un draft de 5 rondas con tu colección. En cada ronda te tocan 3 coches y te quedas con uno. Respeta el presupuesto y cumple el reto: el puntaje premia la calidad, las reglas cumplidas y lo que te sobre.</p></div>
      ${gmModes("five",[["game","Reto"],["free","Libre"]])}</div>`;
  if(GC().filter(c=>firstImg(c)).length<8){ v.innerHTML=`<div class="panel gm-panel">${head}<p class="lead">Necesitas al menos 8 coches con foto para jugar.</p></div>`; return; }
  if(!draft){
    const b=gmBest("draft").best;
    v.innerHTML=`<div class="panel gm-panel">${head}
      <div class="gm-start">
        <div class="gm-start-k">Cómo se juega</div>
        <ol class="gm-steps"><li>Te damos un presupuesto y 2 reglas al azar.</li><li>5 rondas: eliges 1 de 3 coches. Tienes un cambio de opciones.</li><li>Calidad media ×10 + 15 por regla + bono por lo que te sobre. Pasarte cuesta 40.</li></ol>
        <div class="gm-start-row">
          <div class="gs-toggle" role="group"><button class="${!draftHard?"on":""}" onclick="draftHard=false;renderFive()">Normal</button><button class="${draftHard?"on":""}" onclick="draftHard=true;renderFive()">A ciegas</button></div>
          <span class="gm-note">${draftHard?"Precios y calificaciones ocultos hasta el final.":"Ves precio y calificación de cada coche."}</span>
        </div>
        <button class="btn primary gm-go" onclick="draftStart()">Empezar el reto</button>
        ${b?`<div class="gm-best">Tu récord <b>${b}</b> pts</div>`:""}
      </div></div>`;
    return;
  }
  const d=draft, p=d.picks.map(id=>GC().find(c=>c.id===id)).filter(Boolean);
  const spent=p.reduce((s,c)=>s+(Number(c.price)||0),0);
  const pct=d.budget?Math.min(100,spent/d.budget*100):0, over=d.budget&&spent>d.budget;
  const showMoney=!d.hard||d.done;
  const rules=d.rules.map(r=>{ const ok=r.ok(p); const st=d.done?(ok?"ok":"no"):(r.keep?(ok?"ok":"no"):(ok?"ok":"")); return `<li class="${st}">${esc(r.t)}</li>`; }).join("");
  const slots=Array.from({length:d.n},(_,i)=>{ const c=p[i];
    return c?`<div class="gm-slot full">${gmPh(firstImg(c))}<span>${esc(gmName(c))}</span></div>`:`<div class="gm-slot${i===p.length&&!d.done?" next":""}"><b>${i+1}</b></div>`; }).join("");
  const card=(id,i)=>{ const c=GC().find(x=>x.id===id); if(!c) return "";
    const after=spent+(Number(c.price)||0), bust=d.budget&&after>d.budget;
    return `<button class="gm-offer" data-id="${c.id}" onclick="draftPick('${c.id}')">
      <div class="ph">${gmPh(firstImg(c))}<span class="gm-key">${i+1}</span></div>
      <div class="cap"><div class="t">${esc(gmName(c))}</div>
        <div class="s">${esc(String(c.year||""))}${showMoney?` · ${c.price?gmUsd(c.price):"—"} · ★ ${avg(c).toFixed(1)}`:""}</div>
        ${showMoney&&bust?`<div class="gm-warn">Te pasarías del presupuesto</div>`:""}</div></button>`; };
  let body="";
  if(!d.done){
    body=`<div class="gm-round">Ronda ${p.length+1} de ${d.n} · elige uno</div>
      <div class="gm-offers">${d.offers.map(card).join("")}</div>
      <div class="gm-actions"><button class="btn ghost sm" onclick="draftReroll()" ${d.rerolls<1?"disabled":""}>Cambiar opciones (${d.rerolls})</button>
        <button class="btn ghost sm" onclick="draft=null;renderFive()">Abandonar</button></div>`;
  } else {
    const r=d.result||draftScore(d);
    body=`<div class="gm-result">
        <div class="gm-grade g-${r.grade}">${r.grade}</div>
        <div class="gm-res-main"><div class="gm-big"><span id="gmDraftPts">${r.total}</span> <small>pts</small></div>
          <ul class="gm-break">
            <li><span>Calidad media</span><b>${r.base}</b></li>
            <li><span>Reglas cumplidas (${r.met} de ${d.rules.length})</span><b>+${r.met*15}</b></li>
            ${d.budget?(r.over?`<li class="bad"><span>Te pasaste del presupuesto</span><b>−40</b></li>`:`<li><span>Bono por lo que sobró</span><b>+${r.left}</b></li>`):""}
          </ul>
          <div class="gm-best">${r.isNew?"¡Nuevo récord!":"Tu récord"} <b>${r.best||r.total}</b> pts</div>
        </div></div>
      <div class="gm-actions"><button class="btn primary" onclick="draftStart()">Otro reto</button>
        <button class="btn" onclick="draftSave()">Guardar como combo</button>
        <button class="btn ghost" onclick="draftShare()">Compartir</button></div>`;
  }
  v.innerHTML=`<div class="panel gm-panel">${head}
    <div class="gm-draft">
      <aside class="gm-brief"><div class="gm-start-k">El reto</div>
        ${d.budget?`<div class="gm-budget"><div class="gm-bv"><span>${showMoney?gmUsd(spent):"?"}</span> / ${gmUsd(d.budget)}</div>
          <div class="meter"><div class="f ${showMoney&&over?"over":""}" style="width:${showMoney?pct:0}%"></div></div></div>`:`<p class="gm-note">Tus coches no tienen precios suficientes: este reto no tiene presupuesto.</p>`}
        <ul class="gm-rules">${rules}</ul>
        <div class="gm-slots">${slots}</div>
      </aside>
      <div class="gm-main">${body}</div>
    </div></div>`;
}
document.addEventListener("keydown",e=>{
  if(!gmActive("five")||actMode.five!=="game"||!draft||draft.done||gmTyping()) return;
  if(/^[1-3]$/.test(e.key)){ const id=draft.offers[Number(e.key)-1]; if(id) draftPick(id); }
});

/* ---------- TIER LIST: contrarreloj ---------- */
let tq=null, tqSize=15, tqTimed=true;
const TQ_SECS=6;
function tqStart(){
  const pool=gmShuffle((gmUseFeatured()?GC():tierFilteredCars()).filter(c=>firstImg(c)));
  const list=(tqSize?pool.slice(0,tqSize):pool).map(c=>c.id);
  if(list.length<3){ toast("Necesitas al menos 3 coches con foto"); return; }
  tq={list,i:0,placed:{},timed:tqTimed,missed:[],times:[],t0:Date.now(),done:false};
  renderTier();
}
function tqTick(){
  clearInterval(tqTick.t);
  if(!tq||tq.done||!tq.timed) return;
  tq.t0=Date.now();
  tqTick.t=setInterval(()=>{
    if(!tq||tq.done||currentAct!=="tier"){ clearInterval(tqTick.t); return; }
    const left=Math.max(0,TQ_SECS-(Date.now()-tq.t0)/1000), bar=$("#tqBar");
    if(bar) bar.style.width=(left/TQ_SECS*100)+"%";
    if(left<=0){ clearInterval(tqTick.t); tqPlace(null); }
  },100);
}
function tqPlace(k){
  if(!tq||tq.done||tq._busy) return;
  const id=tq.list[tq.i]; if(!id) return; tq._busy=true;
  clearInterval(tqTick.t);
  tq.times.push((Date.now()-tq.t0)/1000);
  if(k) tq.placed[id]=k; else tq.missed.push(id);
  const card=$("#tqCard");
  if(card){ card.classList.add(k?"out-"+k:"out-miss"); }
  setTimeout(()=>{ if(!tq) return; tq._busy=false; tq.i++; if(tq.i>=tq.list.length){ tq.done=true; tqFinish(); } renderTier(); },gmCalm()?0:220);
}
function tqExpected(){
  // el nivel que te "tocaría" según tus calificaciones, con el mismo reparto que el autollenado
  const ids=tq.list.slice().sort((a,b)=>avg(GC().find(c=>c.id===b))-avg(GC().find(c=>c.id===a)));
  const n=ids.length||1, out={};
  ids.forEach((id,i)=>{ const q=i/n; out[id]=q<0.2?"S":q<0.4?"A":q<0.6?"B":q<0.8?"C":"D"; });
  return out;
}
function tqFinish(){
  const exp=tqExpected(), K="SABCD";
  let pts=0, n=0; const diffs=[];
  Object.entries(tq.placed).forEach(([id,k])=>{ const dd=Math.abs(K.indexOf(k)-K.indexOf(exp[id])); n++; pts+=dd===0?1:dd===1?.5:0; diffs.push({id,k,e:exp[id],dd}); });
  tq.match=n?Math.round(pts/n*100):0;
  tq.surprises=diffs.filter(x=>x.dd>=2).sort((a,b)=>b.dd-a.dd).slice(0,3);
  tq.avgT=tq.times.length?tq.times.reduce((a,b)=>a+b,0)/tq.times.length:0;
  const rec=gmBest("tier-match",tq.match); tq.best=rec.best; tq.isNew=rec.isNew;
  setTimeout(()=>{ gmCount($("#tqPct"),tq.match,v=>Math.round(v)+"%"); if(tq.isNew||tq.match>=80) gmConfetti($("#actView .gm-panel")); },30);
}
function tqApply(){
  if(!tq) return;
  Object.entries(tq.placed).forEach(([id,k])=>tierMap[id]=k);
  saveAll(); toast("Guardado en tu tier list"); actMode.tier="free"; tq=null; renderAct();
}
function renderTierGame(){
  const v=$("#actView");
  const head=`<div class="gm-head"><div><h3>Tier list</h3>
      <p class="lead">Contrarreloj: los coches aparecen uno por uno y tienes ${TQ_SECS} segundos para mandarlos a S, A, B, C o D. Al final comparamos tu instinto con tus propias calificaciones.</p></div>
      ${gmModes("tier",[["game","Contrarreloj"],["free","Mi tier list"]])}</div>`;
  if(!GC().length){ v.innerHTML=`<div class="panel gm-panel">${head}<p class="lead">Añade coches primero.</p></div>`; return; }
  const tags=[...new Set(GC().flatMap(c=>c.tags||[]))].sort();
  const eras=ERAS.filter(e=>GC().some(c=>eraOf(c)===e.key));
  if(!tq){
    const b=gmBest("tier-match").best;
    v.innerHTML=`<div class="panel gm-panel">${head}
      <div class="gm-start">
        <div class="gm-start-k">Prepara la ronda</div>
        <div class="gm-start-row">
          <label class="gm-lab">Coches <select class="ctrl" onchange="tqSize=Number(this.value);">${[[10,"10"],[15,"15"],[25,"25"],[0,"Todos"]].map(([n,l])=>`<option value="${n}" ${tqSize===n?"selected":""}>${l}</option>`).join("")}</select></label>
          <label class="gm-lab">De <select class="ctrl" onchange="tierFilter=this.value">
            <option value="all" ${tierFilter==="all"?"selected":""}>Toda la colección</option>
            ${tags.length?`<optgroup label="Por categoría">${tags.map(t=>`<option value="tag:${esc(t)}" ${tierFilter==="tag:"+t?"selected":""}>${esc(t)}</option>`).join("")}</optgroup>`:""}
            ${eras.length?`<optgroup label="Por época">${eras.map(e=>`<option value="era:${e.key}" ${tierFilter==="era:"+e.key?"selected":""}>${e.label}</option>`).join("")}</optgroup>`:""}
          </select></label>
          <div class="gs-toggle" role="group"><button class="${tqTimed?"on":""}" onclick="tqTimed=true;renderTier()">Con reloj</button><button class="${!tqTimed?"on":""}" onclick="tqTimed=false;renderTier()">Sin reloj</button></div>
        </div>
        <p class="gm-note">Teclado: <b>S A B C D</b> o <b>1–5</b>. Si se acaba el tiempo, el coche se queda sin clasificar.</p>
        <button class="btn primary gm-go" onclick="tqStart()">Empezar</button>
        ${b?`<div class="gm-best">Tu mejor coincidencia <b>${b}%</b></div>`:""}
      </div></div>`;
    return;
  }
  const board=TIER_DEFS.map(t=>{ const ids=Object.keys(tq.placed).filter(id=>tq.placed[id]===t.k);
    return `<div class="tq-row"><span class="tq-lab" style="background:${t.c}">${t.k}</span><div class="tq-chips">${ids.map(id=>{ const c=GC().find(x=>x.id===id); return c?`<span class="tq-chip" title="${esc(gmName(c))}">${gmPh(firstImg(c))}</span>`:""; }).join("")}</div></div>`; }).join("");
  if(!tq.done){
    const c=GC().find(x=>x.id===tq.list[tq.i]);
    v.innerHTML=`<div class="panel gm-panel">${head}
      <div class="tq-play">
        <div class="tq-stage">
          <div class="gm-round">Coche ${tq.i+1} de ${tq.list.length}</div>
          <div class="tq-card" id="tqCard">${gmPh(firstImg(c))}<div class="tq-name"><span>${esc(c.brand||"")}</span>${esc(c.name||"")}<small>${esc(String(c.year||""))}</small></div></div>
          ${tq.timed?`<div class="tq-timer"><i id="tqBar"></i></div>`:""}
          <div class="tq-btns">${TIER_DEFS.map((t,i)=>`<button style="--tc:${t.c}" onclick="tqPlace('${t.k}')">${t.k}<small>${i+1}</small></button>`).join("")}</div>
          <button class="btn ghost sm" onclick="tq=null;clearInterval(tqTick.t);renderTier()">Abandonar</button>
        </div>
        <div class="tq-board">${board}</div>
      </div></div>`;
    tqTick();
    return;
  }
  const sur=(tq.surprises||[]).map(x=>{ const c=GC().find(y=>y.id===x.id); return c?`<li>${gmPh(firstImg(c))}<div><b>${esc(gmName(c))}</b><span>Lo pusiste en ${x.k}, tus calificaciones dicen ${x.e} (★ ${avg(c).toFixed(1)})</span></div></li>`:""; }).join("");
  v.innerHTML=`<div class="panel gm-panel">${head}
    <div class="gm-result">
      <div class="gm-grade tq-pct" id="tqPct">${tq.match}%</div>
      <div class="gm-res-main"><div class="gm-start-k">Tu instinto contra tus calificaciones</div>
        <ul class="gm-break">
          <li><span>Clasificados</span><b>${Object.keys(tq.placed).length} de ${tq.list.length}</b></li>
          ${tq.timed?`<li><span>Tiempo medio por coche</span><b>${tq.avgT.toFixed(1)} s</b></li>`:""}
          ${tq.missed.length?`<li class="bad"><span>Se te acabó el tiempo</span><b>${tq.missed.length}</b></li>`:""}
        </ul>
        <div class="gm-best">${tq.isNew?"¡Nuevo récord!":"Tu récord"} <b>${tq.best||tq.match}%</b></div>
      </div></div>
    ${sur?`<div class="gm-start-k" style="margin-top:22px">Las mayores sorpresas</div><ul class="tq-sur">${sur}</ul>`:""}
    <div class="tq-board done">${board}</div>
    <div class="gm-actions"><button class="btn primary" onclick="tqStart()">Otra ronda</button>
      <button class="btn" onclick="tqApply()">Guardar en mi tier list</button>
      <button class="btn ghost" onclick="tq=null;renderTier()">Cambiar ajustes</button></div>
  </div>`;
}
document.addEventListener("keydown",e=>{
  if(!gmActive("tier")||actMode.tier!=="game"||!tq||tq.done||gmTyping()||e.ctrlKey||e.metaKey||e.altKey) return;
  const k=e.key.toUpperCase(), K="SABCD";
  if(K.includes(k)&&k.length===1){ e.preventDefault(); tqPlace(k); }
  else if(/^[1-5]$/.test(e.key)){ e.preventDefault(); tqPlace(K[Number(e.key)-1]); }
});

/* ---------- TORNEO: bracket en vivo ---------- */
let brkSize=16, brkSrc="garage";
async function brkStart(){
  let items={};
  if(brkSrc==="catalog"){
    let cat=[]; try{ cat=await loadCatalogIndex(); }catch(e){}
    cat.filter(e=>e.image).forEach((e,i)=>{ items["c"+i]={brand:e.brand,name:e.name,year:e.year,img:e.image,score:null}; });
  } else GC().filter(c=>firstImg(c)).forEach(c=>{ items[c.id]={brand:c.brand,name:c.name,year:c.year,img:firstImg(c),score:avg(c)}; });
  let ids=gmShuffle(Object.keys(items));
  if(brkSize) ids=ids.slice(0,brkSize);
  if(ids.length<2){ toast("Necesitas al menos 2 coches con foto"); return; }
  brk={round:ids,next:[],match:0,roundNo:1,podium:[],history:[],total:ids.length,items,played:0,matches:ids.length-1,upsets:0};
  renderBracket();
}
const brkItem=id=>(brk&&brk.items&&brk.items[id])||(()=>{ const c=GC().find(x=>x.id===id); return c?{brand:c.brand,name:c.name,year:c.year,img:firstImg(c),score:avg(c)}:null; })();
const brkRoundName=n=>n<=2?"Final":n<=4?"Semifinal":n<=8?"Cuartos de final":n<=16?"Octavos de final":"Ronda de "+n;
function renderBracket(){
  const v=$("#actView");
  if(!brk){
    v.innerHTML=`<div class="panel gm-panel"><div class="gm-head"><div><h3>Torneo</h3>
        <p class="lead">Eliminación directa, duelo por duelo. Al final: podio, el camino completo y las sorpresas (cuando un coche con menos calificación elimina a uno mejor).</p></div></div>
      <div class="gm-start">
        <div class="gm-start-k">Arma el cuadro</div>
        <div class="gm-start-row">
          <div class="gs-toggle" role="group">${[[8,"8"],[16,"16"],[32,"32"],[0,"Todos"]].map(([n,l])=>`<button class="${brkSize===n?"on":""}" onclick="brkSize=${n};renderBracket()">${l}</button>`).join("")}</div>
          <div class="gs-toggle" role="group"><button class="${brkSrc==="garage"?"on":""}" onclick="brkSrc='garage';renderBracket()">Mi colección</button><button class="${brkSrc==="catalog"?"on":""}" onclick="brkSrc='catalog';renderBracket()">Catálogo de la comunidad</button></div>
        </div>
        <p class="gm-note">Teclado: <b>←</b> y <b>→</b> para elegir.</p>
        <button class="btn primary gm-go" onclick="brkStart()">Empezar torneo</button>
      </div></div>`;
    return;
  }
  if(brk.round.length>1 && brk.match+1>=brk.round.length){
    if(brk.match<brk.round.length){ brk.next.push(brk.round[brk.match]);
      brk.history.push({size:brk.round.length,a:brk.round[brk.match],b:null,winner:brk.round[brk.match],bye:true}); }
    brk.round=brk.next; brk.next=[]; brk.match=0; brk.roundNo++;
  }
  if(brk.round.length<=1) return brkPodium(v);
  const A=brkItem(brk.round[brk.match]), B=brkItem(brk.round[brk.match+1]);
  const totalMatches=Math.floor(brk.round.length/2), mNo=Math.floor(brk.match/2)+1;
  const pct=Math.round((brk.played||0)/Math.max(1,brk.matches)*100);
  const dots=Array.from({length:totalMatches},(_,i)=>`<i class="${i<mNo-1?"done":i===mNo-1?"now":""}"></i>`).join("");
  const card=(it,i)=>`<button class="gm-vs-card" id="brk${i}" onclick="brkPick(${i})">
      <div class="ph">${gmPh(it.img)}<span class="gm-key">${i?"→":"←"}</span></div>
      <div class="cap"><div class="t">${esc(gmName(it))}</div><div class="s">${esc(String(it.year||""))}${it.score?` · ★ ${it.score.toFixed(1)}`:""}</div></div></button>`;
  v.innerHTML=`<div class="panel gm-panel">
    <div class="gm-head"><div><div class="gm-start-k">${brkRoundName(brk.round.length)}</div><h3>Duelo ${mNo} de ${totalMatches}</h3></div>
      <button class="btn ghost sm" onclick="if(confirm('¿Reiniciar el torneo?')){brk=null;renderBracket()}">Reiniciar</button></div>
    <div class="tourbar"><div class="f" style="width:${pct}%"></div></div>
    <div class="brk-dots">${dots}</div>
    <div class="gm-vs">${card(A,0)}<div class="vsmid">VS</div>${card(B,1)}</div>
    <div id="brkFlash" class="brk-flash"></div>
  </div>`;
}
function brkPick(i){
  if(!brk||brk._busy) return;
  const a=brk.round[brk.match], b=brk.round[brk.match+1];
  const winner=i===0?a:b, loser=i===0?b:a;
  const W=brkItem(winner), L=brkItem(loser);
  const upset=W&&L&&W.score!=null&&L.score!=null&&L.score-W.score>=0.5;
  brk.history.push({size:brk.round.length,a,b,winner,upset});
  brk.podium.push({id:loser,round:brk.round.length});
  brk.next.push(winner); brk.match+=2; brk.played=(brk.played||0)+1; if(upset) brk.upsets++;
  const wEl=$("#brk"+i), lEl=$("#brk"+(1-i));
  if(wEl) wEl.classList.add("win"); if(lEl) lEl.classList.add("lose");
  if(upset){ const f=$("#brkFlash"); if(f){ f.textContent="¡Sorpresa!"; f.classList.add("on"); } }
  brk._busy=true;
  setTimeout(()=>{ brk._busy=false; renderBracket(); },gmCalm()?0:(upset?700:330));
}
function brkPodium(v){
  const champ=brk.round[0]||brk.next[0];
  const final=brk.history.filter(h=>h.size===2&&!h.bye).pop();
  const second=final?(final.winner===final.a?final.b:final.a):null;
  const thirds=brk.history.filter(h=>h.size>2&&h.size<=4&&!h.bye).map(h=>h.winner===h.a?h.b:h.a);
  const sizes=[...new Set(brk.history.map(h=>h.size))].sort((a,b)=>b-a);
  const row=(id,win)=>{ const it=id?brkItem(id):null; return it?`<div class="bm-row ${win?"win":"lose"}">${it.img?`<img src="${esc(it.img)}" alt="">`:`<span class="pn"></span>`}<span class="bm-nm">${esc(gmName(it))}</span>${win?'<span class="bm-ck">✓</span>':""}</div>`:`<div class="bm-row bye">pasa directo</div>`; };
  const matchCard=h=>`<div class="bmatch${h.upset?" upset":""}">${row(h.a,h.winner===h.a)}${h.b?row(h.b,h.winner===h.b):row(null)}${h.upset?'<span class="bm-up">sorpresa</span>':""}</div>`;
  const cols=sizes.map(s=>`<div class="bcol"><div class="bcol-h">${brkRoundName(s)}</div>${brk.history.filter(h=>h.size===s).map(matchCard).join("")}</div>`).join("");
  const step=(id,place,cls)=>{ const it=id?brkItem(id):null; if(!it) return ""; return `<div class="pod ${cls}"><div class="ph">${gmPh(it.img)}</div><div class="pod-n">${place}</div><div class="pod-t">${esc(gmName(it))}</div></div>`; };
  v.innerHTML=`<div class="panel gm-panel">
    <div class="gm-head"><div><div class="gm-start-k">Torneo de ${brk.total} coches${brk.upsets?` · ${brk.upsets} sorpresa${brk.upsets>1?"s":""}`:""}</div><h3>El campeón</h3></div></div>
    <div class="podium">${step(second,"2","p2")}${step(champ,"1","p1")}${thirds.length?step(thirds[0],"3","p3"):""}</div>
    ${thirds[1]?`<p class="gm-note" style="text-align:center">También en semifinales: ${esc(gmName(brkItem(thirds[1])||{}))}</p>`:""}
    <div class="gm-start-k" style="margin:26px 0 10px">El camino</div>
    <div class="bracket">${cols||'<span style="color:var(--ink-faint)">—</span>'}</div>
    <div class="gm-actions" style="justify-content:center"><button class="btn primary" onclick="brkStart()">Otro torneo</button>
      <button class="btn" onclick="brk=null;renderBracket()">Cambiar cuadro</button>
      <button class="btn ghost" onclick="brkShare()">Compartir</button></div>
  </div>`;
  if(!brk.cheered){ brk.cheered=true; setTimeout(()=>gmConfetti($("#actView .gm-panel")),60); }
}
function brkShare(){
  if(!brk) return;
  const champ=brk.round[0]||brk.next[0], it=brkItem(champ);
  const txt=`Mi torneo de ${brk.total} coches — campeón: ${it?gmName(it):""}`;
  if(navigator.clipboard) navigator.clipboard.writeText(txt).then(()=>toast("Copiado al portapapeles")); else toast(txt);
}
document.addEventListener("keydown",e=>{
  if(!gmActive("bracket")||!brk||brk.round.length<=1||gmTyping()) return;
  if(e.key==="ArrowLeft"){ e.preventDefault(); brkPick(0); } else if(e.key==="ArrowRight"){ e.preventDefault(); brkPick(1); }
});

/* ---------- TOP 100: ordenar por duelos ---------- */
let t1=null, t1Drag=null;
const t1Ranked=()=>cars.filter(c=>top100[c.id]).sort((a,b)=>top100[a.id]-top100[b.id]).map(c=>c.id);
function t1Renumber(ids){ top100={}; ids.slice(0,100).forEach((id,i)=>top100[id]=i+1); }
function t1Start(){
  const queue=gmShuffle(cars.filter(c=>!top100[c.id]).map(c=>c.id));
  if(!queue.length){ toast("Todos tus coches ya tienen posición"); return; }
  t1={queue,ranked:t1Ranked(),placed:0,asked:0};
  t1Next();
}
function t1Next(){
  if(!t1) return;
  if(!t1.queue.length){ t1Renumber(t1.ranked); saveAll(); const n=t1.placed; t1=null; renderTop100(); toast(`Listo: ${n} coche${n===1?"":"s"} colocados`); return; }
  t1.cur=t1.queue.shift(); t1.lo=0; t1.hi=t1.ranked.length;
  if(t1.hi===0){ t1.ranked.push(t1.cur); t1.placed++; return t1Next(); }
  renderTop100();
}
function t1Answer(curWins){
  if(!t1) return;
  const mid=(t1.lo+t1.hi)>>1; t1.asked++;
  if(curWins) t1.hi=mid; else t1.lo=mid+1;
  if(t1.lo>=t1.hi){
    t1.ranked.splice(t1.lo,0,t1.cur); t1.placed++;
    t1Renumber(t1.ranked); saveAll();
    t1Next();
  } else renderTop100();
}
function t1Stop(){ if(t1){ t1Renumber(t1.ranked); saveAll(); } t1=null; renderTop100(); }
function t1Move(id,delta){
  const ids=t1Ranked(), i=ids.indexOf(id), j=i+delta; if(i<0||j<0||j>=ids.length) return;
  [ids[i],ids[j]]=[ids[j],ids[i]]; t1Renumber(ids); saveAll(); renderTop100();
}
function t1Drop(e,targetId){
  e.preventDefault(); const id=t1Drag; t1Drag=null; if(!id||id===targetId) return;
  const ids=t1Ranked().filter(x=>x!==id); const j=ids.indexOf(targetId); ids.splice(j<0?ids.length:j,0,id);
  t1Renumber(ids); saveAll(); renderTop100();
}
function renderTop100(){
  const v=$("#actView");
  if(t1&&t1.cur){
    const c=cars.find(x=>x.id===t1.cur), o=cars.find(x=>x.id===t1.ranked[(t1.lo+t1.hi)>>1]);
    const left=Math.ceil(Math.log2(Math.max(1,t1.hi-t1.lo)+1));
    const card=(x,i,tag)=>`<button class="gm-vs-card" onclick="t1Answer(${i===0})">
      <div class="ph">${gmPh(firstImg(x))}<span class="gm-key">${i?"→":"←"}</span>${tag?`<span class="t1-tag">${tag}</span>`:""}</div>
      <div class="cap"><div class="t">${esc(gmName(x))}</div><div class="s">${esc(String(x.year||""))} · ★ ${avg(x).toFixed(1)}</div></div></button>`;
    v.innerHTML=`<div class="panel gm-panel">
      <div class="gm-head"><div><div class="gm-start-k">Colocando ${t1.placed+1} de ${t1.placed+1+t1.queue.length} · faltan ~${left} pregunta${left===1?"":"s"} para este</div><h3>¿Cuál va más arriba?</h3></div>
        <button class="btn ghost sm" onclick="t1Stop()">Terminar aquí</button></div>
      <div class="gm-vs">${card(c,0,"Nuevo")}<div class="vsmid">VS</div>${card(o,1,"#"+(((t1.lo+t1.hi)>>1)+1))}</div>
      <p class="gm-note" style="text-align:center">Teclado: <b>←</b> el nuevo · <b>→</b> el que ya estaba</p>
    </div>`;
    return;
  }
  const ranked=t1Ranked().map(id=>cars.find(c=>c.id===id));
  const unranked=cars.filter(c=>!top100[c.id]);
  const pod=ranked.slice(0,3);
  const step=(c,place,cls)=>c?`<div class="pod ${cls}"><div class="ph">${gmPh(firstImg(c))}</div><div class="pod-n">${place}</div><div class="pod-t">${esc(gmName(c))}</div></div>`:"";
  v.innerHTML=`<div class="panel gm-panel">
    <div class="gm-head"><div><h3>Top 100</h3>
      <p class="lead">Tu ranking definitivo. Coloca tus coches con duelos: te preguntamos “¿cuál va más arriba?” y cada coche encuentra su lugar en pocas preguntas. Arrastra para ajustar.</p></div></div>
    ${pod.length?`<div class="podium">${step(pod[1],"2","p2")}${step(pod[0],"1","p1")}${step(pod[2],"3","p3")}</div>`:""}
    <div class="gm-actions" style="margin:6px 0 18px">
      ${unranked.length?`<button class="btn primary" onclick="t1Start()">Colocar ${unranked.length} coche${unranked.length===1?"":"s"} con duelos</button>`:""}
      <button class="btn sm" onclick="autoFillTop()">Autollenar por promedio</button>
      ${ranked.length?`<button class="btn sm ghost" onclick="clearTop()" style="color:var(--accent)">Vaciar ranking</button>`:""}
    </div>
    <div class="t100">
      ${ranked.length?ranked.map((c,i)=>`<div class="t100row" draggable="true" ondragstart="t1Drag='${c.id}';this.classList.add('drag')" ondragend="this.classList.remove('drag')" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="this.classList.remove('over');t1Drop(event,'${c.id}')">
          <span class="pos"><input type="number" min="1" max="100" value="${i+1}" onchange="setTop('${c.id}',this.value)" aria-label="Posición"></span>
          ${gmPh(firstImg(c))}
          <div class="info"><div class="t">${esc(gmName(c))}</div><div class="s">${esc(String(c.year||""))} · ★${avg(c).toFixed(1)} · ${money(c)}</div></div>
          <span class="t1-mv"><button class="iconbtn" onclick="t1Move('${c.id}',-1)" aria-label="Subir" ${i===0?"disabled":""}>↑</button><button class="iconbtn" onclick="t1Move('${c.id}',1)" aria-label="Bajar" ${i===ranked.length-1?"disabled":""}>↓</button></span>
          <button class="btn sm ghost" style="color:var(--accent)" onclick="setTop('${c.id}','')">Quitar</button>
        </div>`).join(""):'<p style="color:var(--ink-faint)">Aún no has rankeado ningún coche. Empieza con los duelos o usa autollenar.</p>'}
    </div>
    ${unranked.length?`<div class="unranked"><h4>Sin posición — toca para añadir al final</h4>
      <div class="pool">${unranked.map(c=>{ const im=firstImg(c); return `<div class="poolcar" onclick="addToTop('${c.id}')">${im?`<img src="${esc(im)}" alt="">`:`<div class="pn"></div>`}${esc(gmName(c))}</div>`; }).join("")}</div></div>`:""}
  </div>`;
}
function setTop(id,val){
  const ids=t1Ranked().filter(x=>x!==id);
  if(val!==""&&val!=null){ const p=Math.max(1,Math.min(100,Number(val)||1)); ids.splice(Math.min(p-1,ids.length),0,id); }
  t1Renumber(ids); saveAll(); renderTop100();
}
function addToTop(id){ const ids=t1Ranked(); if(ids.length>=100){ toast("Tu Top 100 ya está lleno"); return; } ids.push(id); t1Renumber(ids); saveAll(); renderTop100(); }
document.addEventListener("keydown",e=>{
  if(!gmActive("top100")||!t1||!t1.cur||gmTyping()) return;
  if(e.key==="ArrowLeft"){ e.preventDefault(); t1Answer(true); } else if(e.key==="ArrowRight"){ e.preventDefault(); t1Answer(false); }
});

/* ---------- DUELOS: más o menos ---------- */
let hl=null, hlTimed=false;
const HL_SECS=8;
const HL_Q=[
  {k:"year", q:"¿Cuál es más antiguo?", val:c=>parseInt(c.year,10), win:(a,b)=>a<b, fmt:v=>String(Math.round(v)), ok:c=>parseInt(c.year,10)>1880},
  {k:"price",q:"¿Cuál vale más?", val:c=>Number(c.price), win:(a,b)=>a>b, fmt:v=>gmUsd(v), ok:c=>Number(c.price)>0},
  {k:"avg",  q:"¿Cuál tiene mejor calificación?", val:c=>avg(c), win:(a,b)=>a>b, fmt:v=>"★ "+v.toFixed(1), ok:c=>avg(c)>0},
];
function hlStart(){ hl={score:0,lives:3,streak:0,best:gmBest("duel").best,round:0,timed:hlTimed,over:false}; hlDeal(); }
function hlDeal(){
  const pool=GC().filter(c=>firstImg(c));
  const qs=HL_Q.filter(q=>pool.filter(q.ok).length>=2);
  if(!qs.length){ hl.over=true; renderTourney(); return; }
  for(let tries=0;tries<60;tries++){
    const q=qs[Math.floor(Math.random()*qs.length)], el=gmShuffle(pool.filter(q.ok));
    const a=el[0], b=el.find(x=>x.id!==a.id&&q.val(x)!==q.val(a)&&!(q.k==="avg"&&Math.abs(q.val(x)-q.val(a))<0.1));
    if(a&&b){ Object.assign(hl,{q,a:a.id,b:b.id,ans:null,round:hl.round+1}); break; }
  }
  renderTourney(); hlTick();
}
function hlTick(){
  clearInterval(hlTick.t);
  if(!hl||!hl.timed||hl.ans||hl.over) return;
  const t0=Date.now();
  hlTick.t=setInterval(()=>{
    if(!hl||hl.ans||hl.over||currentAct!=="tourney"){ clearInterval(hlTick.t); return; }
    const left=Math.max(0,HL_SECS-(Date.now()-t0)/1000), bar=$("#hlBar");
    if(bar) bar.style.width=(left/HL_SECS*100)+"%";
    if(left<=0){ clearInterval(hlTick.t); hlAnswer(-1); }
  },100);
}
function hlAnswer(i){
  if(!hl||hl.ans||hl.over) return;
  clearInterval(hlTick.t);
  const A=GC().find(c=>c.id===hl.a), B=GC().find(c=>c.id===hl.b), va=hl.q.val(A), vb=hl.q.val(B);
  const right=hl.q.win(va,vb)?0:1, ok=i===right;
  hl.ans={i,right,ok};
  if(ok){ hl.score+=1+(hl.streak>=4?1:0); hl.streak++; } else { hl.lives--; hl.streak=0; }
  renderTourney();
  gmCount($("#hlV0"),va,hl.q.fmt,650); gmCount($("#hlV1"),vb,hl.q.fmt,650);
  if(hl.lives<=0){
    const rec=gmBest("duel",hl.score); hl.best=rec.best; hl.isNew=rec.isNew;
    setTimeout(()=>{ hl.over=true; renderTourney(); if(hl.isNew) gmConfetti($("#actView .gm-panel")); },1500);
  }
}
function hlNext(){ if(hl&&hl.ans&&!hl.over) hlDeal(); }
function renderTourneyGame(){
  const v=$("#actView");
  const head=`<div class="gm-head"><div><h3>Duelos</h3>
      <p class="lead">Más o menos: dos coches de la colección y una pregunta — ¿cuál es más antiguo, cuál vale más, cuál tiene mejor calificación? Tienes 3 vidas. Con racha de 5, cada acierto vale doble.</p></div>
      ${gmModes("tourney",[["game","Más o menos"],["fav","Mi favorito"]])}</div>`;
  if(GC().filter(c=>firstImg(c)).length<4){ v.innerHTML=`<div class="panel gm-panel">${head}<p class="lead">Necesitas al menos 4 coches con foto.</p></div>`; return; }
  if(!hl){
    const b=gmBest("duel").best;
    v.innerHTML=`<div class="panel gm-panel">${head}
      <div class="gm-start">
        <div class="gm-start-row"><div class="gs-toggle" role="group"><button class="${!hlTimed?"on":""}" onclick="hlTimed=false;renderTourney()">Tranquilo</button><button class="${hlTimed?"on":""}" onclick="hlTimed=true;renderTourney()">Contrarreloj · ${HL_SECS} s</button></div></div>
        <p class="gm-note">Teclado: <b>←</b> y <b>→</b> para responder, <b>Enter</b> para seguir.</p>
        <button class="btn primary gm-go" onclick="hlStart()">Jugar</button>
        ${b?`<div class="gm-best">Tu récord <b>${b}</b></div>`:""}
      </div></div>`;
    return;
  }
  if(hl.over){
    v.innerHTML=`<div class="panel gm-panel">${head}
      <div class="gm-result"><div class="gm-grade">${hl.score}</div>
        <div class="gm-res-main"><div class="gm-start-k">Fin del juego</div>
          <div class="gm-best">${hl.isNew?"¡Nuevo récord!":"Tu récord"} <b>${hl.best||hl.score}</b></div>
          <div class="gm-actions"><button class="btn primary" onclick="hlStart()">Otra vez</button><button class="btn ghost" onclick="hl=null;renderTourney()">Ajustes</button></div>
        </div></div></div>`;
    return;
  }
  const A=GC().find(c=>c.id===hl.a), B=GC().find(c=>c.id===hl.b), a=hl.ans;
  const card=(c,i)=>{ const st=a?(i===a.right?"win":(i===a.i?"lose":"")):"";
    return `<button class="gm-vs-card ${st}" onclick="hlAnswer(${i})" ${a?"disabled":""}>
      <div class="ph">${gmPh(firstImg(c))}<span class="gm-key">${i?"→":"←"}</span>${a?`<span class="hl-val" id="hlV${i}">${hl.q.fmt(0)}</span>`:""}</div>
      <div class="cap"><div class="t">${esc(gmName(c))}</div><div class="s">${hl.q.k==="year"?"":esc(String(c.year||""))}</div></div></button>`; };
  v.innerHTML=`<div class="panel gm-panel">${head}
    <div class="hl-bar"><span class="hl-lives">${"<i></i>".repeat(Math.max(0,hl.lives))}${"<i class='off'></i>".repeat(3-Math.max(0,hl.lives))}</span>
      <span>Puntos <b>${hl.score}</b></span><span>Racha <b>${hl.streak}</b></span><span>Récord <b>${Math.max(hl.best||0,hl.score)}</b></span></div>
    <div class="hl-q">${esc(hl.q.q)}</div>
    ${hl.timed&&!a?`<div class="tq-timer"><i id="hlBar"></i></div>`:""}
    <div class="gm-vs">${card(A,0)}<div class="vsmid">VS</div>${card(B,1)}</div>
    ${a?`<div class="hl-res ${a.ok?"ok":""}"><span>${a.i<0?"Se acabó el tiempo":a.ok?(hl.streak>=5?"¡Correcto! Racha doble":"¡Correcto!"):"No"}</span>${hl.lives>0?` <button class="btn primary sm" onclick="hlNext()">Siguiente</button>`:""}</div>`:""}
  </div>`;
}
document.addEventListener("keydown",e=>{
  if(!gmActive("tourney")||actMode.tourney!=="game"||!hl||hl.over||gmTyping()) return;
  if(!hl.ans&&e.key==="ArrowLeft"){ e.preventDefault(); hlAnswer(0); }
  else if(!hl.ans&&e.key==="ArrowRight"){ e.preventDefault(); hlAnswer(1); }
  else if(hl.ans&&(e.key==="Enter"||e.key===" ")){ e.preventDefault(); hlNext(); }
});

/* ---------- COLECCIÓN DE LA SEMANA: para jugar sin tener coches ---------- */
let gmFeatured=null, gmFeatLoading=false;
function gmUseFeatured(){ return !viewing && !!gmFeatured && cars.filter(c=>firstImg(c)).length<8; }
function GC(){ return gmUseFeatured()?gmFeatured.cars:cars; }
async function gmLoadFeatured(){
  if(gmFeatured||gmFeatLoading||!supa) return; gmFeatLoading=true;
  try{ const d=await communityData(); if(d&&d.featured) gmFeatured={username:d.featured.username,cars:d.featured.cars.map(c=>normalizeCar({...c}))}; }catch(e){}
  gmFeatLoading=false;
  if(gmFeatured&&gmUseFeatured()&&$("#tab-activities")?.style.display!=="none") renderAct();
}
function gmFeatBanner(){
  const host=document.querySelector("#actView .panel"); if(!host) return;
  host.querySelector(".gm-feat")?.remove();
  if(!gmUseFeatured()) return;
  const f=gmFeatured;
  host.insertAdjacentHTML("afterbegin",`<div class="gm-feat">
    <div><div class="gm-start-k">Colección de la semana</div>
      <div>Juegas con los ${f.cars.length} coches de <a href="#u/${encodeURIComponent(f.username)}">@${esc(f.username)}</a>.
      ${session?"Agrega 8 coches con foto a tu garage para jugar con los tuyos.":"Crea tu cuenta para jugar con tu colección y entrar al ranking."}</div></div>
    ${session?`<button class="btn sm" onclick="showTab('garage')">Ir a mi garage</button>`:`<button class="btn sm primary" onclick="openAuth('signup')">Crear cuenta</button>`}</div>`);
  // con una colección ajena no se guarda nada en tu garage
  host.querySelectorAll('[onclick^="draftSave"],[onclick^="tqApply"]').forEach(b=>b.remove());
}
["renderFive","renderTier","renderBracket","renderTourney"].forEach(n=>{ const f=window[n]; window[n]=function(){ if(!gmFeatured&&!viewing&&cars.filter(c=>firstImg(c)).length<8) gmLoadFeatured(); const r=f.apply(this,arguments); gmFeatBanner(); return r; }; });
/* ---------- despachadores: reto o modo libre ---------- */
function renderFive(){ if(actMode.five==="free") renderFiveFree(); else { renderFiveGame(); if(!draft||draft.done) gmAttachBoard("draft"); } }
function renderTier(){ if(actMode.tier==="free") renderTierFree(); else { renderTierGame(); if(!tq||tq.done) gmAttachBoard("tier"); } }
function renderTourney(){ if(actMode.tourney==="fav") renderTourneyFav(); else { renderTourneyGame(); if(!hl||hl.over) gmAttachBoard("duel"); } }
/* ---------- RÉCORDS DE LA COMUNIDAD (tabla game_scores) ---------- */
const GM_KEY={draft:"draft","tier-match":"tier",duel:"duel",quiz:"quiz",sound:"sound"};
const GM_UNIT={draft:" pts",tier:"%",duel:"",quiz:"",sound:""};
const GM_WHAT={draft:"Mejor puntaje",tier:"Mejor coincidencia",duel:"Más aciertos",quiz:"Mejor racha",sound:"Mejor racha"};
let gmScope="week";
const gmBoardCache={};
function gmWeek(){ const d=new Date(), day=(d.getUTCDay()+6)%7; return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-day)).toISOString().slice(0,10); }
async function gmSubmit(game,score){
  if(!supa||!session||!game||!(score>0)) return;
  try{
    const row={user_id:session.user.id,game,score:Math.min(1000,Math.round(score))};
    if(!viewing&&avatarUrl()) row.avatar=avatarUrl();
    const {error}=await supa.from("game_scores").upsert(row);
    if(error) return;
    Object.keys(gmBoardCache).forEach(k=>{ if(k.startsWith(game+"|")) delete gmBoardCache[k]; });
    document.querySelectorAll(`.gm-board[data-game="${game}"]`).forEach(el=>gmFillBoard(el));
  }catch(e){}
}
async function gmFetchBoard(game,scope){
  const key=game+"|"+scope, hit=gmBoardCache[key];
  if(hit&&Date.now()-hit.t<60000) return hit.rows;
  let q=supa.from("game_scores").select("user_id,username,avatar,score,week_score,week_start").eq("game",game);
  q=scope==="week"?q.eq("week_start",gmWeek()).order("week_score",{ascending:false}):q.order("score",{ascending:false});
  const {data,error}=await q.limit(10);
  if(error) throw error;
  const rows=(data||[]).map(r=>({...r,val:scope==="week"?r.week_score:r.score})).filter(r=>r.val>0&&r.username);
  gmBoardCache[key]={t:Date.now(),rows}; return rows;
}
async function gmFillBoard(el){
  const game=el.dataset.game, list=el.querySelector(".gm-board-l");
  el.querySelectorAll(".gm-board-h button").forEach(b=>b.classList.toggle("on",b.dataset.s===gmScope));
  if(!supa){ list.innerHTML=`<li class="gm-note">No disponible.</li>`; return; }
  try{
    const rows=await gmFetchBoard(game,gmScope), me=session&&session.user.id;
    // tu récord de la nube cuenta también en este navegador
    const mine=rows.find(r=>r.user_id===me);
    if(mine&&gmScope==="all"){ const lk=Object.keys(GM_KEY).find(k=>GM_KEY[k]===game); try{ if(mine.score>(Number(localStorage.getItem("cc-best-"+lk))||0)) localStorage.setItem("cc-best-"+lk,String(mine.score)); }catch(e){} }
    list.innerHTML=rows.length?rows.map((r,i)=>`<li class="${r.user_id===me?"me":""}">
        <span class="gm-b-pos">${i+1}</span>
        ${r.avatar?`<img class="av" src="${esc(r.avatar)}" alt="">`:`<span class="av av-empty"></span>`}
        <a class="gm-b-user" href="#u/${encodeURIComponent(r.username)}">@${esc(r.username)}</a>
        <b>${r.val}${GM_UNIT[game]}</b></li>`).join("")
      :`<li class="gm-note">${gmScope==="week"?"Nadie ha jugado esta semana. ¡Sé el primero!":"Todavía no hay récords. ¡Sé el primero!"}</li>`;
    if(!session) list.insertAdjacentHTML("beforeend",`<li class="gm-note">Inicia sesión para que tus récords entren al ranking.</li>`);
  }catch(e){ list.innerHTML=`<li class="gm-note">No se pudo cargar el ranking.</li>`; }
}
function gmAttachBoard(game){
  const host=document.querySelector("#actView .panel"); if(!host||host.querySelector(".gm-board")) return;
  host.insertAdjacentHTML("beforeend",`<section class="gm-board" data-game="${game}">
    <div class="gm-board-h"><div><div class="gm-start-k">Ranking de la comunidad</div><div class="gm-b-what">${GM_WHAT[game]}</div></div>
      <div class="gs-toggle" role="group"><button data-s="week" onclick="gmScope='week';gmFillBoard(this.closest('.gm-board'))">Esta semana</button><button data-s="all" onclick="gmScope='all';gmFillBoard(this.closest('.gm-board'))">Histórico</button></div></div>
    <ol class="gm-board-l"><li class="gm-note">Cargando…</li></ol></section>`);
  gmFillBoard(host.querySelector(".gm-board"));
}
/* ---------- PERFIL DE COLECCIONISTA (cabecera del garage) ---------- */
const recCache={};
async function collectorRecords(uid){
  const hit=recCache[uid]; if(hit&&Date.now()-hit.t<60000) return hit.rows;
  let rows=[];
  try{ const {data}=await supa.from("game_scores").select("game,score").eq("user_id",uid); rows=data||[]; }catch(e){}
  recCache[uid]={t:Date.now(),rows}; return rows;
}
// placa personal: cada coleccionista tiene la suya (las letras salen de su usuario)
function plateText(u){ const t=String(u||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8)||"CC01"; return t.length>4?t.slice(0,t.length-Math.floor(t.length/2))+"·"+t.slice(t.length-Math.floor(t.length/2)):t; }
// la placa de la marca: larga (4:1), completa o compacta; colores del tema
function ccPlate(text="CC/00",{full=true,band="MX",legend="CARCOLLECTION · CLUB",c={},cls="plate"}={}){
  const ink=c.ink||"var(--ink)", bg=c.bg||"var(--bg)", ac=c.accent||"var(--accent)";
  const n=text.replace(/[·\/\s]/g,"").length+(text.match(/[\/·]/g)||[]).length*.5;
  const fs=+Math.min(64,300/(n*.62)).toFixed(1), cx=229;
  const dots=Array.from({length:10},(_,i)=>{ const a=i/10*Math.PI*2-Math.PI/2; return `<circle cx="${(36+Math.cos(a)*11).toFixed(2)}" cy="${(37+Math.sin(a)*11).toFixed(2)}" r="1.9" fill="${bg}"/>`; }).join("");
  const screw=x=>`<circle cx="${x}" cy="50" r="5.2" fill="${bg}" fill-opacity=".16" stroke="${bg}" stroke-opacity=".35" stroke-width="1"/><path d="M${x-3.2} 51.4 L${x+3.2} 48.6" stroke="${bg}" stroke-opacity=".5" stroke-width="1.3" stroke-linecap="round"/>`;
  return `<svg class="${cls}" viewBox="0 0 400 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" translate="no">`+
    `<rect x="1.5" y="1.5" width="397" height="97" rx="11" fill="${ink}"/>`+
    `<rect x="7" y="7" width="386" height="86" rx="7.5" fill="none" stroke="${bg}" stroke-width="${full?3:4}"/>`+
    (full?`<rect x="10.5" y="10.5" width="379" height="79" rx="5" fill="none" stroke="${bg}" stroke-opacity=".14" stroke-width="1"/>`:"")+
    `<path d="M14.5 7 H64 V93 H14.5 A7.5 7.5 0 0 1 7 85.5 V14.5 A7.5 7.5 0 0 1 14.5 7 Z" fill="${ac}"/>`+
    (full?dots:`<circle cx="36" cy="37" r="9" fill="none" stroke="${bg}" stroke-width="3"/>`)+
    `<text x="36" y="${full?80:81}" text-anchor="middle" fill="${bg}" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="${full?15:17}" letter-spacing="1">${band}</text>`+
    (full?`<text x="${cx}" y="23" text-anchor="middle" fill="${bg}" fill-opacity=".62" font-family="IBM Plex Mono, monospace" font-weight="500" font-size="8.5" letter-spacing="3.2">${legend}</text>`+screw(84)+screw(374):"")+
    `<text x="${cx}" y="${full?75:74}" text-anchor="middle" fill="${bg}" font-family="Archivo, sans-serif" font-weight="${full?700:800}" font-stretch="${full?78:82}%" font-size="${full?fs:+(fs*1.06).toFixed(1)}" letter-spacing="${full?4:3}">${text}</text></svg>`;
}
function plateSVG(text,cls){ return ccPlate(text,{full:true,cls:cls||"plate"}); }
function renderCollectorHead(){
  const el=$("#collectorHead"); if(!el) return; if(!garageVisible()){ garageStale=true; return; }
  const uname=viewing?viewing.username:(session&&myProfile?myProfile.username:"");
  const uid=viewing?viewing.userId:(session?session.user.id:null);
  if(!uname||!cars.length){ el.innerHTML=""; return; }
  const mine=!viewing;
  const cover=avatarUrl()||(cars.slice().sort((a,b)=>avg(b)-avg(a)).map(firstImg).find(Boolean))||"";
  const since=Math.min(...cars.map(c=>Number(c.created)||Infinity));
  const sinceTxt=isFinite(since)?new Date(since).toLocaleDateString(window.__i18n&&__i18n.lang==="en"?"en-US":"es-MX",{month:"long",year:"numeric"}):"";
  const top=Object.keys(top100).map(id=>cars.find(c=>c.id===id)).filter(Boolean).sort((a,b)=>top100[a.id]-top100[b.id]).slice(0,3);
  const tierS=cars.filter(c=>tierMap[c.id]==="S");
  const pod=(c,n)=>c?`<button class="ch-pod p${n}" onclick="openDetail('${c.id}')"><span class="ch-pod-ph">${gmPh(firstImg(c))}</span><span class="ch-pod-n">${n}</span><span class="ch-pod-t">${esc(gmName(c))}</span></button>`:"";
  el.innerHTML=`<section class="ch">
    <div class="ch-banner">${cover?`<img src="${esc(th(cover,1100))}" alt="" decoding="async">`:""}
      <div class="ch-id">
        ${avatarUrl()?`<img class="ch-av" src="${esc(avatarUrl())}" alt="">`:`<span class="ch-av ch-av-empty">${esc(uname.slice(0,1).toUpperCase())}</span>`}
        <div><div class="ch-k">${mine?"Tu perfil de coleccionista":"Coleccionista"}</div>
          <h2 class="ch-name">@${esc(uname)}</h2>
          <div class="ch-plate" title="Placa de coleccionista">${plateSVG(plateText(uname),"plate")}</div>
          <div class="ch-meta">${sinceTxt?`<span>Colección desde ${esc(sinceTxt)}</span>`:""}${profile&&profile.car?`<span>Foto: ${esc(profile.car)}</span>`:""}</div></div>
      </div>
      ${mine?`<div class="ch-acts"><button class="btn sm" onclick="openAvatarPicker()">${avatarUrl()?"Cambiar foto":"Elegir foto de perfil"}</button><button class="btn sm ghost" onclick="copyMyLink()">Mi enlace</button></div>`:""}
    </div>
    <div class="ch-body">
      ${top.length?`<div class="ch-block"><div class="ch-k">${mine?"Tu podio":"Su podio"} · Top 100</div><div class="ch-podium">${pod(top[1],2)}${pod(top[0],1)}${pod(top[2],3)}</div></div>`:""}
      ${tierS.length?`<div class="ch-block"><div class="ch-k">Tier S · ${tierS.length}</div><div class="ch-tier">${tierS.slice(0,10).map(c=>`<button onclick="openDetail('${c.id}')" title="${esc(gmName(c))}">${gmPh(firstImg(c))}</button>`).join("")}</div></div>`:""}
      <div class="ch-block ch-recs" id="chRecs"></div>
    </div>
  </section>`;
  if(supa&&uid) collectorRecords(uid).then(rows=>{
    const box=$("#chRecs"); if(!box) return;
    const by={}; rows.forEach(r=>by[r.game]=r.score);
    const items=[["draft","Garaje de ensueño"," pts"],["tier","Tier list","%"],["duel","Duelos",""],["quiz","¿Qué coche es?",""]].filter(([g])=>by[g]>0);
    box.innerHTML=items.length?`<div class="ch-k">Récords en actividades</div><div class="ch-rec-row">${items.map(([g,t,u])=>`<button class="ch-rec" onclick="currentAct='${g==="draft"?"five":g==="duel"?"tourney":g==="quiz"?"zoom":"tier"}';showTab('activities')"><b>${by[g]}${u}</b><span>${t}</span></button>`).join("")}</div>`:"";
  });
}
/* ---------- MODO PODCAST: ¿Qué coche es? en pantalla completa, con marcador ---------- */
let pod=null;
const POD_COLORS=["#e35d6a","#5aa9e6","#e8c84a","#8bc34a"];
let podCfg={names:["Jugador 1","Jugador 2"],rounds:10,auto:8,era:"all",opts:false};
try{ const c=JSON.parse(localStorage.getItem("cc-podcast")||"null"); if(c&&Array.isArray(c.names)) podCfg={...podCfg,...c}; }catch(e){}
function podSaveCfg(){ try{ localStorage.setItem("cc-podcast",JSON.stringify(podCfg)); }catch(e){} }
function openPodcast(){
  if(!canSeePodcast()){ toast("El modo podcast no está disponible para tu cuenta"); return; }
  let ov=$("#podcastMode");
  if(!ov){ ov=document.createElement("div"); ov.id="podcastMode"; ov.className="pm"; document.body.appendChild(ov); }
  pod={phase:"setup"}; ov.classList.add("show"); document.body.classList.add("pm-open");
  podRender();
}
function closePodcast(){
  clearInterval(podTick.t);
  try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){}
  const ov=$("#podcastMode"); if(ov){ ov.classList.remove("show"); ov.innerHTML=""; }
  document.body.classList.remove("pm-open"); pod=null;
}
function podFull(){ const ov=$("#podcastMode"); try{ document.fullscreenElement?document.exitFullscreen():ov.requestFullscreen(); }catch(e){} }
async function podStart(){
  const ins=[...document.querySelectorAll(".pm-name")];
  const names=(ins.length?ins.map(i=>i.value):podCfg.names).map(v=>String(v).trim()).filter(Boolean).slice(0,4);
  if(names.length<1){ toast("Escribe al menos un jugador"); return; }
  podCfg.names=names; podSaveCfg();
  // si el admin revisó la partida, se usan exactamente esos coches
  const plan=podPlan&&podPlan.era===podCfg.era&&podPlan.brand===(podCfg.brand||"")&&podPlan.list.length===podCfg.rounds?podPlan.list.filter(p=>!zqHidden(p.e)):null;
  podPlan=null;
  pod={phase:"play",players:names.map((n,i)=>({n,pts:0,c:POD_COLORS[i]})),round:0,used:new Set(),hidden:false,plan};
  podNext();
}
async function podNext(){
  if(!pod) return;
  if(pod.round>=podCfg.rounds){ pod.phase="end"; podRender(); return; }
  pod.loading=true; podRender();
  const pool=await zqPool(), pick=pod.plan&&pod.plan[pod.round]?pod.plan[pod.round]:zqChoose(pool,podCfg.era,pod.used,podCfg.brand);
  if(!pick){ pod.phase="end"; podRender(); return; }
  pod.used.add(pick.url);
  Object.assign(pod,{car:pick.e,img:pick.url,level:0,revealed:false,winner:null,locked:new Set(),round:pod.round+1,loading:false});
  pod.focus=await zqFocus(pick.url);
  pod.options=podCfg.opts?zqOptions(pick.e,pool,podCfg.brand):null;
  podRender(); podTick();
}
function podTick(){
  clearInterval(podTick.t);
  if(!pod||pod.phase!=="play"||pod.revealed||!podCfg.auto) return;
  pod.t0=Date.now();
  podTick.t=setInterval(()=>{
    if(!pod||pod.revealed||pod.phase!=="play"){ clearInterval(podTick.t); return; }
    const k=(Date.now()-pod.t0)/1000/podCfg.auto, bar=$("#pmBar");
    if(bar) bar.style.width=Math.min(100,k*100)+"%";
    if(k>=1){ if(pod.level<ZQ_LEVELS.length-1){ podHint(); } else { clearInterval(podTick.t); podReveal(); } }
  },80);
}
function podApply(){
  const im=$("#pmImg"); if(!im||!pod) return;
  im.style.transformOrigin=pod.focus[0]+"% "+pod.focus[1]+"%";
  im.style.transform="scale("+(pod.revealed?1:ZQ_LEVELS[pod.level])+")";
  const lv=$("#pmLevel"); if(lv) lv.textContent=pod.revealed?"":"Pista "+(pod.level+1)+" de "+ZQ_LEVELS.length+" · vale "+podPts()+" pts";
}
const podPts=()=>(ZQ_LEVELS.length-(pod?pod.level:0))*10;
function podHint(){ if(!pod||pod.revealed||pod.level>=ZQ_LEVELS.length-1) return; pod.level++; podApply(); podTick(); }
function podAward(i,ok){
  if(!pod||pod.phase!=="play"||pod.revealed) return;
  const p=pod.players[i]; if(!p||pod.locked.has(i)) return;
  if(ok){ const pts=podPts(); p.pts+=pts; pod.winner={i,pts}; podReveal(); }
  else { p.pts=Math.max(0,p.pts-10); pod.locked.add(i); podRender(); podTick();
    if(pod.locked.size>=pod.players.length) podReveal(); }
}
function podReveal(){
  if(!pod||pod.revealed) return;
  clearInterval(podTick.t); pod.revealed=true; podRender();
  if(pod.winner) gmConfetti($("#podcastMode .pm-stage"));
}
function podScore(){
  return `<div class="pm-score">${pod.players.map((p,i)=>`<div class="pm-pl ${pod.locked&&pod.locked.has(i)?"out":""} ${pod.winner&&pod.winner.i===i?"win":""}" style="--pc:${p.c}">
      <span class="pm-pl-n">${esc(p.n)}</span><b>${p.pts}</b>
      ${pod.phase==="play"&&!pod.revealed?`<span class="pm-host"><button onclick="podAward(${i},true)" title="Correcto (${i+1})">✓</button><button onclick="podAward(${i},false)" title="Incorrecto (Shift+${i+1})">✗</button></span>`:""}
    </div>`).join("")}</div>`;
}
function podRender(){
  const ov=$("#podcastMode"); if(!ov||!pod) return;
  if(pod.phase==="setup"){
    const n=podCfg.names.length;
    const tabs=isAdmin()?`<div class="gs-toggle pm-tabs" role="group"><button class="${!pod.tab||pod.tab==="game"?"on":""}" onclick="pod.tab='game';podRender()">Partida</button><button class="${pod.tab==="cars"?"on":""}" onclick="pod.tab='cars';podRender()">Revisar coches</button><button class="${pod.tab==="perm"?"on":""}" onclick="pod.tab='perm';podPerm=null;podRender()">Permisos</button></div>`:"";
    if(pod.tab==="perm"&&isAdmin()){ podRenderPerm(ov,tabs); return; }
    if(pod.tab==="cars"&&isAdmin()){
      ov.innerHTML=`<div class="pm-setup wide"><div class="pm-brand">Trifoglio Podcast · solo admin</div>${tabs}
        <h2>Revisar coches</h2>
        <p class="pm-lead">Revisa antes de grabar qué coches van a salir. Cambia los que no te convenzan u ocúltalos para siempre si son demasiado raros.</p>
        <div id="pmReview"><p class="gm-note">Cargando…</p></div>
        <div class="pm-row"><button class="btn primary gm-go" onclick="podStart()">Empezar con estos coches</button><button class="btn ghost" onclick="closePodcast()">Salir</button></div></div>`;
      podReview(); return;
    }
    ov.innerHTML=`<div class="pm-setup">
      <div class="pm-brand">Trifoglio Podcast</div>${tabs}
      <h2>¿Qué coche es?${podCfg.brand?`<span class="zq-ed">Edición ${esc(podCfg.brand)}</span>`:""}</h2>
      <p class="pm-lead">Modo podcast: pantalla completa, marcador y controles para quien conduce. Los jugadores responden en voz alta; tú marcas quién acertó.</p>
      <div class="pm-k">Jugadores</div>
      <div class="pm-names">${podCfg.names.map((v,i)=>`<input class="ctrl pm-name" value="${esc(v)}" maxlength="18" oninput="podCfg.names[${i}]=this.value" style="border-left:4px solid ${POD_COLORS[i]}">`).join("")}
        ${n<4?`<button class="btn sm ghost" onclick="podCfg.names.push('Jugador ${n+1}');podRender()">＋ Jugador</button>`:""}
        ${n>1?`<button class="btn sm ghost" onclick="podCfg.names.pop();podRender()">− Quitar</button>`:""}</div>
      <div class="pm-row">
        <label class="gm-lab">Rondas <select class="ctrl" onchange="podCfg.rounds=Number(this.value)">${[5,10,15,20].map(r=>`<option ${podCfg.rounds===r?"selected":""}>${r}</option>`).join("")}</select></label>
        <label class="gm-lab">Pista automática <select class="ctrl" onchange="podCfg.auto=Number(this.value)">${[[0,"Manual"],[6,"Cada 6 s"],[8,"Cada 8 s"],[12,"Cada 12 s"]].map(([v,l])=>`<option value="${v}" ${podCfg.auto===v?"selected":""}>${l}</option>`).join("")}</select></label>
        <div class="gs-toggle" role="group"><button class="${podCfg.era==="classic"?"on":""}" onclick="podCfg.era='classic';podRender()">Clásicos</button><button class="${podCfg.era!=="classic"?"on":""}" onclick="podCfg.era='all';podRender()">Todos</button></div>
        <label class="gm-lab">Edición <select class="ctrl zq-ed-sel" aria-label="Edición" onchange="podCfg.brand=this.value;podSaveCfg();podRender()">${["",...ZQ_EDITIONS].map(b=>`<option value="${b}" ${(podCfg.brand||"")===b?"selected":""}>${b?"Edición "+b:"Todas las marcas"}</option>`).join("")}</select></label>
        <label class="gm-lab"><input type="checkbox" ${podCfg.opts?"checked":""} onchange="podCfg.opts=this.checked"> Mostrar 4 opciones</label>
      </div>
      <div class="pm-keys"><b>Espacio</b> pista · <b>1–4</b> acertó el jugador · <b>Shift+1–4</b> falló · <b>R</b> revelar · <b>N</b> siguiente · <b>H</b> ocultar controles · <b>F</b> pantalla completa · <b>Esc</b> salir</div>
      <div class="pm-row"><button class="btn primary gm-go" onclick="podStart()">Empezar</button><button class="btn ghost" onclick="podFull()">Pantalla completa</button><button class="btn ghost" onclick="closePodcast()">Salir</button></div>
    </div>`;
    return;
  }
  if(pod.phase==="end"){
    const rk=pod.players.map((p,i)=>({...p,i})).sort((a,b)=>b.pts-a.pts);
    ov.innerHTML=`<div class="pm-end"><div class="pm-brand">Trifoglio Podcast · ¿Qué coche es?${podCfg.brand?" · Edición "+esc(podCfg.brand):""}</div>
      ${rk.length>1&&rk[0].pts===rk[1].pts?`<div class="pm-k">Resultado</div><h2>Empate</h2>`:`<div class="pm-k">Ganador</div><h2 style="color:${rk[0].c}">${esc(rk[0].n)}</h2>`}
      <ol class="pm-final">${rk.map(p=>`<li style="--pc:${p.c}"><span>${esc(p.n)}</span><b>${p.pts}</b></li>`).join("")}</ol>
      <div class="pm-row" style="justify-content:center"><button class="btn primary" onclick="podStart()">Otra partida</button><button class="btn" onclick="pod={phase:'setup'};podRender()">Cambiar jugadores</button><button class="btn ghost" onclick="closePodcast()">Salir</button></div></div>`;
    setTimeout(()=>gmConfetti(ov),60);
    return;
  }
  const c=pod.car;
  ov.innerHTML=`<div class="pm-play ${pod.hidden?"clean":""}">
    <div class="pm-top"><span class="pm-brand">Trifoglio Podcast · ¿Qué coche es?${podCfg.brand?" · Edición "+esc(podCfg.brand):""}</span><span class="pm-round">Ronda ${pod.round} de ${podCfg.rounds}</span></div>
    <div class="pm-stage">${pod.loading||!c?`<div class="zq-empty">Cargando…</div>`:`<img id="pmImg" src="${esc(pod.img)}" alt="" draggable="false">`}
      <span class="pm-level" id="pmLevel"></span>
      ${pod.revealed&&c?`<div class="pm-ans"><div class="pm-k">${pod.winner?esc(pod.players[pod.winner.i].n)+" +"+pod.winner.pts:"La respuesta"}</div><div class="pm-ans-n">${esc(zqLabel(c))}</div><div class="pm-ans-y">${esc(String(c.year||""))}${c.generic?" · Foto: Wikimedia Commons":""}</div></div>`:""}
    </div>
    ${podCfg.auto&&!pod.revealed?`<div class="tq-timer pm-timer"><i id="pmBar" style="width:0"></i></div>`:""}
    ${pod.options&&!pod.revealed?`<div class="pm-opts">${pod.options.map((o,i)=>`<span><i>${"ABCD"[i]}</i>${esc(o)}</span>`).join("")}</div>`:""}
    ${podScore()}
    <div class="pm-ctl">
      ${pod.revealed?`<button class="btn primary" onclick="podNext()">${pod.round>=podCfg.rounds?"Ver resultado":"Siguiente coche"}</button>`
        :`<button class="btn" onclick="podHint()" ${pod.level>=ZQ_LEVELS.length-1?"disabled":""}>Más pista</button><button class="btn ghost" onclick="podReveal()">Revelar</button>`}
      <button class="btn ghost sm" onclick="pod.hidden=!pod.hidden;podRender()">${pod.hidden?"Mostrar controles":"Ocultar controles"}</button>
      <button class="btn ghost sm" onclick="podFull()">Pantalla completa</button>
      <button class="btn ghost sm" onclick="if(confirm('¿Salir del modo podcast?'))closePodcast()">Salir</button>
    </div>
  </div>`;
  const im=$("#pmImg"); if(im){ im.style.transition="none"; podApply(); void im.offsetWidth; im.style.transition=""; } else podApply();
}
document.addEventListener("keydown",e=>{
  if(!pod||gmTyping()) return;
  if(e.key==="Escape"&&!document.fullscreenElement){ if(pod.phase!=="play"||confirm("¿Salir del modo podcast?")) closePodcast(); return; }
  if(e.key==="f"||e.key==="F"){ podFull(); return; }
  if(pod.phase!=="play") return;
  const d=e.code&&/^Digit[1-4]$/.test(e.code)?Number(e.code.slice(5)):0;
  if(d){ e.preventDefault(); podAward(d-1,!e.shiftKey); }
  else if(e.key===" "){ e.preventDefault(); if(pod.revealed) podNext(); else podHint(); }
  else if(e.key==="r"||e.key==="R") podReveal();
  else if((e.key==="n"||e.key==="N")&&pod.revealed) podNext();
  else if(e.key==="h"||e.key==="H"){ pod.hidden=!pod.hidden; podRender(); }
});
/* ---------- PERMISOS DEL MODO PODCAST ---------- */
let appSettings={podcast:{mode:"all",users:[]}}, podPerm=null, podPermNames=null;
async function loadAppSettings(){
  if(!supa) return;
  try{ const {data}=await supa.from("app_settings").select("key,value"); (data||[]).forEach(r=>{ appSettings[r.key]=r.value; }); }catch(e){}
  if(currentAct==="zoom"&&$("#tab-activities")?.style.display!=="none") renderZoomQuiz();
}
function canSeePodcast(){
  if(isAdmin()) return true;
  const p=appSettings.podcast||{}, mode=p.mode||"all";
  if(mode==="all") return true;
  if(mode==="users"){ const u=String(myProfile&&myProfile.username||"").toLowerCase(); return !!u&&(p.users||[]).some(x=>String(x).toLowerCase()===u); }
  return false;
}
async function podRenderPerm(ov,tabs){
  if(!podPerm) podPerm=JSON.parse(JSON.stringify(appSettings.podcast||{mode:"all",users:[]}));
  const p=podPerm; p.users=p.users||[];
  ov.innerHTML=`<div class="pm-setup"><div class="pm-brand">Trifoglio Podcast · solo admin</div>${tabs}
    <h2>Quién ve el modo podcast</h2>
    <p class="pm-lead">El botón “Modo podcast” solo aparece para quien tenga permiso. Tú, como admin, siempre lo ves.</p>
    <div class="gs-toggle" role="group">${[["all","Todos"],["users","Usuarios elegidos"],["admins","Solo admins"]].map(([k,l])=>`<button class="${p.mode===k?"on":""}" onclick="podPerm.mode='${k}';podRender()">${l}</button>`).join("")}</div>
    ${p.mode==="users"?`<div class="pm-k" style="margin-top:6px">Usuarios con permiso</div>
      <div class="pm-perm">${p.users.map((u,i)=>`<span class="pm-perm-u">@${esc(u)}<button aria-label="Quitar" onclick="podPerm.users.splice(${i},1);podRender()">×</button></span>`).join("")||'<span class="gm-note">Todavía nadie.</span>'}</div>
      <div class="pm-row"><input class="ctrl" id="permIn" list="permNames" placeholder="usuario" style="width:220px" onkeydown="if(event.key==='Enter')podPermAdd()"><datalist id="permNames"></datalist><button class="btn sm" onclick="podPermAdd()">Agregar</button></div>`:""}
    <div class="pm-row"><button class="btn primary gm-go" onclick="podPermSave()">Guardar permisos</button><span class="gm-note" id="permMsg"></span></div>
  </div>`;
  if(p.mode==="users"){
    if(!podPermNames&&supa){ try{ const {data}=await supa.from("profiles").select("username").limit(500); podPermNames=(data||[]).map(r=>r.username).filter(Boolean); }catch(e){ podPermNames=[]; } }
    const dl=$("#permNames"); if(dl) dl.innerHTML=(podPermNames||[]).map(u=>`<option value="${esc(u)}">`).join("");
  }
}
function podPermAdd(){
  const v=String(($("#permIn")||{}).value||"").trim().replace(/^@/,""); if(!v) return;
  if(podPermNames&&podPermNames.length&&!podPermNames.some(u=>u.toLowerCase()===v.toLowerCase())){ toast("Ese usuario no existe"); return; }
  if(!podPerm.users.some(u=>u.toLowerCase()===v.toLowerCase())) podPerm.users.push(v);
  podRender();
}
async function podPermSave(){
  if(!supa||!session||!isAdmin()) return;
  const value={mode:podPerm.mode,users:podPerm.users};
  const {error}=await supa.from("app_settings").upsert({key:"podcast",value});
  if(error){ toast("No se pudo guardar los permisos"); return; }
  appSettings.podcast=value; toast("Permisos guardados");
  const msg=$("#permMsg"); if(msg) msg.textContent=value.mode==="all"?"Lo ve todo el mundo.":value.mode==="admins"?"Solo lo ven los admins.":`Lo ven ${value.users.length} usuario${value.users.length===1?"":"s"} y los admins.`;
}
// ¿Qué coche suena?: grabaciones con licencia libre de Wikimedia Commons y Freesound
// [marca, modelo, año, calle|carrera, palabra para la foto, mp3, autor, licencia, página, segundo donde empieza lo más fuerte, volumen medido, escape modificado]
const SOUND_FREE=[["Ferrari","458 Italia",2010,"road","458 italia","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5a/Ferrari_458_Italia.ogg/Ferrari_458_Italia.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_458_Italia.ogg",0.25,0.22,0],["Porsche","911 GT3 RS (997)",2010,"road","gt3 rs (997)","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/Porsche_997_GT3_RS.ogg/Porsche_997_GT3_RS.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Porsche_997_GT3_RS.ogg",0.25,0.247,0],["Lexus","LFA",2010,"road","lfa","https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ee/Lexus_LFA_revving_1LR-GUE_%282009%29.ogg/Lexus_LFA_revving_1LR-GUE_%282009%29.ogg.mp3","Altair78","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:Lexus_LFA_revving_1LR-GUE_(2009).ogg",9,0.567,0],["Lamborghini","Aventador LP700-4",2011,"road","aventador","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b0/Lamborghini_Aventador_LP700-4_%282011%29.ogg/Lamborghini_Aventador_LP700-4_%282011%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Lamborghini_Aventador_LP700-4_(2011).ogg",0,0.244,0],["Lamborghini","Gallardo Superleggera",2010,"road","gallardo","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0b/Lamborghini_Gallardo_LP570-4_Superleggera.ogg/Lamborghini_Gallardo_LP570-4_Superleggera.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Lamborghini_Gallardo_LP570-4_Superleggera.ogg",0,0.149,0],["Pagani","Zonda F Roadster",2006,"road","zonda f","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/dd/Pagani_Zonda_Roadster_F.ogg/Pagani_Zonda_Roadster_F.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Pagani_Zonda_Roadster_F.ogg",0,0.199,0],["Pagani","Zonda R",2009,"race","zonda","https://upload.wikimedia.org/wikipedia/commons/transcoded/8/88/Pagani_Zonda_R.ogg/Pagani_Zonda_R.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Pagani_Zonda_R.ogg",7.75,0.284,0],["Bugatti","Veyron Grand Sport",2009,"road","veyron","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d4/Bugatti_Veyron_Grand_Sport.ogg/Bugatti_Veyron_Grand_Sport.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Bugatti_Veyron_Grand_Sport.ogg",1,0.223,0],["Ferrari","250 GTO",1962,"road","250 gto","https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8a/Ferrari_250_GTO%2C_Engine_Sound.ogg/Ferrari_250_GTO%2C_Engine_Sound.ogg.mp3","Provo rossi","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Ferrari_250_GTO%2C_Engine_Sound.ogg",35.75,0.235,0],["Ferrari","F355",1995,"road","f355","https://upload.wikimedia.org/wikipedia/commons/transcoded/2/23/Ferrari_F355_under-hood_exhaust_sound.ogg/Ferrari_F355_under-hood_exhaust_sound.ogg.mp3","enginemusic","CC BY 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_F355_under-hood_exhaust_sound.ogg",3.75,0.263,0],["Ferrari","599 GTO",2010,"road","599 gto","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/65/Ferrari_599_GTO.ogg/Ferrari_599_GTO.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_599_GTO.ogg",0.25,0.185,0],["Ferrari","430 Scuderia Spider 16M",2009,"road","f430 scuderia","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bc/Ferrari_Scuderia_Spider_16M.ogg/Ferrari_Scuderia_Spider_16M.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_Scuderia_Spider_16M.ogg",0,0.22,0],["Mercedes-Benz","SLR McLaren 722",2007,"road","slr mclaren","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/bd/Mercedes-Benz_SLR_McLaren_722.ogg/Mercedes-Benz_SLR_McLaren_722.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes-Benz_SLR_McLaren_722.ogg",0.25,0.292,0],["McLaren","MP4-12C",2011,"road","12c","https://upload.wikimedia.org/wikipedia/commons/transcoded/a/aa/McLaren_MP4-12C.ogg/McLaren_MP4-12C.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:McLaren_MP4-12C.ogg",0.5,0.21,0],["Nissan","GT-R SpecV",2009,"road","gt-r (r35)","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/69/Nissan_GT-R_SpecV.ogg/Nissan_GT-R_SpecV.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Nissan_GT-R_SpecV.ogg",0,0.355,0],["Chevrolet","Corvette ZR1 (C6)",2009,"road","corvette z06 (c6)","https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e6/Chevrolet_Corvette_C6_ZR1_recorded2010.ogg/Chevrolet_Corvette_C6_ZR1_recorded2010.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Chevrolet_Corvette_C6_ZR1_recorded2010.ogg",0.25,0.151,0],["Aston Martin","V12 Vantage",2009,"road","v12 vantage","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Aston-Martin-V12-Vantage.ogg/Aston-Martin-V12-Vantage.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Aston-Martin-V12-Vantage.ogg",0.25,0.249,0],["Alfa Romeo","8C Spider",2009,"road","8c competizione","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/51/Alfa_Romeo_8C_Spider.ogg/Alfa_Romeo_8C_Spider.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Alfa_Romeo_8C_Spider.ogg",0,0.16,0],["Ford","RS200",1985,"road","rs200","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Ford_RS200.ogg/Ford_RS200.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ford_RS200.ogg",2,0.129,0],["Koenigsegg","Agera",2011,"road","agera","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cb/Koenigsegg_Agera.ogg/Koenigsegg_Agera.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Koenigsegg_Agera.ogg",0.25,0.157,0],["Koenigsegg","Regera",2018,"road","regera","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b4/Regera_Goodwood_2018.ogg/Regera_Goodwood_2018.ogg.mp3","Mr JWW","CC BY 3.0","https://commons.wikimedia.org/wiki/File:Regera_Goodwood_2018.ogg",0,0.292,0],["Maserati","GranTurismo S",2008,"road","granturismo","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/98/Maserati_GranTurismo_S_Exhaust.ogg/Maserati_GranTurismo_S_Exhaust.ogg.mp3","lmartins","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Maserati_GranTurismo_S_Exhaust.ogg",41.75,0.322,0],["De Tomaso","Pantera",1974,"road","pantera","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/de/De_Tomaso_Pantera_%281974%29.ogg/De_Tomaso_Pantera_%281974%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:De_Tomaso_Pantera_(1974).ogg",0.25,0.173,0],["AC","Cobra",1964,"road","cobra","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/AC_Cobra_%281964%29.ogg/AC_Cobra_%281964%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:AC_Cobra_(1964).ogg",5.75,0.269,0],["Lotus","Evora",2009,"road","evora","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/04/Lotus_Evora.ogg/Lotus_Evora.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Lotus_Evora.ogg",0,0.227,0],["Porsche","Cayman S (987)",2006,"road","cayman","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/68/2006_Porsche_Cayman_S_engine_sound.wav/2006_Porsche_Cayman_S_engine_sound.wav.mp3","John64","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:2006_Porsche_Cayman_S_engine_sound.wav",20.25,0.174,0],["Porsche","917",1970,"race","917","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c4/Porsche_917_40th_Anniversary.ogg/Porsche_917_40th_Anniversary.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Porsche_917_40th_Anniversary.ogg",35,0.249,0],["Porsche","956",1984,"race","956","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5b/Porsche_956B_%281984%29.ogg/Porsche_956B_%281984%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Porsche_956B_(1984).ogg",0,0.323,0],["Jaguar","D-Type",1956,"race","d-type","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/dd/Jaguar_D-Type_Long_Nose_%281956%29.ogg/Jaguar_D-Type_Long_Nose_%281956%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Jaguar_D-Type_Long_Nose_(1956).ogg",4,0.118,0],["Jaguar","XJ13",1966,"race","xj13","https://upload.wikimedia.org/wikipedia/commons/transcoded/2/26/Jaguar_XJ13_%281965%29.ogg/Jaguar_XJ13_%281965%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Jaguar_XJ13_(1965).ogg",3.75,0.083,0],["Ferrari","512 S",1970,"race","512","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/75/Ferrari_512S_%281969%29.ogg/Ferrari_512S_%281969%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_512S_(1969).ogg",0,0.195,0],["Ferrari","312 P",1969,"race","312","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/73/Ferrari_312P_%281969%29.ogg/Ferrari_312P_%281969%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_312P_(1969).ogg",3.25,0.509,0],["Audi","Sport Quattro S1",1985,"race","quattro","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3e/Audi_Sport_Quattro_S1_%281985%29.ogg/Audi_Sport_Quattro_S1_%281985%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Audi_Sport_Quattro_S1_(1985).ogg",5.25,0.15,0],["McLaren","MP4/4 (Fórmula 1)",1988,"race","mp4/4","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/52/McLaren-Honda_MP4_4_%281988%29_driven_by_Bruno_Senna.ogg/McLaren-Honda_MP4_4_%281988%29_driven_by_Bruno_Senna.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:McLaren-Honda_MP4_4_(1988)_driven_by_Bruno_Senna.ogg",2.75,0.349,0],["Ferrari","F60 (Fórmula 1)",2009,"race","f60","https://upload.wikimedia.org/wikipedia/commons/transcoded/a/aa/Ferrari_F60_%282009%29.ogg/Ferrari_F60_%282009%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_F60_(2009).ogg",1.25,0.473,0],["Lotus","79 (Fórmula 1)",1978,"race","lotus 79","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7b/Lotus-Cosworth_79_%281978%29.ogg/Lotus-Cosworth_79_%281978%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Lotus-Cosworth_79_(1978).ogg",0.5,0.433,0],["Williams","FW18 (Fórmula 1)",1996,"race","fw18","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cd/Williams-Renault_FW18_%281996%29.ogg/Williams-Renault_FW18_%281996%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Williams-Renault_FW18_(1996).ogg",1.25,0.25,0],["Mercedes-Benz","W196",1954,"race","w196","https://upload.wikimedia.org/wikipedia/commons/transcoded/2/20/Mercedes_W196_%281954%29_static.ogg/Mercedes_W196_%281954%29_static.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes_W196_(1954)_static.ogg",13.25,0.495,0],["Maserati","250F",1957,"race","250f","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/08/Maserati_250F_%281957%29.ogg/Maserati_250F_%281957%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Maserati_250F_(1957).ogg",0,0.268,0],["Alfa Romeo","Tipo 33 Periscopica",1967,"race","33 stradale","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/Alfa_Romeo_Tipo_33_Periscopica_%281966%29.ogg/Alfa_Romeo_Tipo_33_Periscopica_%281966%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Alfa_Romeo_Tipo_33_Periscopica_(1966).ogg",1,0.202,0],["Chevrolet","Corvette Grand Sport",1963,"race","corvette sting ray","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/51/Chevrolet_Corvette_Grand_Sport_%281963%29.ogg/Chevrolet_Corvette_Grand_Sport_%281963%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Chevrolet_Corvette_Grand_Sport_(1963).ogg",0.5,0.295,0],["BMW","M3 GT2",2010,"race","m3","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/69/BMW_M3_GT2_%282010%29.ogg/BMW_M3_GT2_%282010%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:BMW_M3_GT2_(2010).ogg",0.25,0.325,0],["McLaren","F1 GTR",1995,"race","mclaren f1","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9c/McLaren-BMW_F1_GTR_%281995%29.ogg/McLaren-BMW_F1_GTR_%281995%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:McLaren-BMW_F1_GTR_(1995).ogg",1.25,0.238,0],["Peugeot","908 HDi FAP",2009,"race","908","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/33/Peugeot_908_HDI_FAP_%282009%29.ogg/Peugeot_908_HDI_FAP_%282009%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Peugeot_908_HDI_FAP_(2009).ogg",1.5,0.124,0],["Mitsubishi","Lancer Evolution IX (rally)",2006,"race","lancer evolution","https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2e/Mitsubishi_Lancer_Evo_IX_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus/Mitsubishi_Lancer_Evo_IX_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus.mp3","Antti Leppänen","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Mitsubishi_Lancer_Evo_IX_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus",4.5,0.22,0],["Honda","S2000 (F20C)",2002,"road","s2000","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0d/2002-Honda-F20C.ogg/2002-Honda-F20C.ogg.mp3","Tyler Riddle","CC BY 3.0","https://commons.wikimedia.org/wiki/File:2002-Honda-F20C.ogg",117.75,0.173,0],["Ariel","Atom 3",2010,"road","atom","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0d/Ariel_Atom_3.ogg/Ariel_Atom_3.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ariel_Atom_3.ogg",0,0.238,0],["Aston Martin","Rapide",2010,"road","rapide","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/16/Aston_Martin_Rapide.ogg/Aston_Martin_Rapide.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Aston_Martin_Rapide.ogg",0.25,0.226,0],["Citroën","GT by Citroën",2008,"road","gt","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c8/Citroen_GT.ogg/Citroen_GT.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Citroen_GT.ogg",4.25,0.239,0],["Farbio","GTS350",2007,"road","gts","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d8/Farbio_GTS350.ogg/Farbio_GTS350.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Farbio_GTS350.ogg",0,0.182,0],["Ferrari","California",2009,"road","california","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f6/Ferrari_California_%282009%29.ogg/Ferrari_California_%282009%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_California_(2009).ogg",0,0.273,0],["Ford","Focus RS (Mk2)",2009,"road","focus","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/47/Ford_Focus_RS.ogg/Ford_Focus_RS.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ford_Focus_RS.ogg",1.25,0.097,0],["Ginetta","F400",2008,"road","f400","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d0/Ginetta_F400.ogg/Ginetta_F400.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ginetta_F400.ogg",0.25,0.299,0],["Nissan","March (K13)",2011,"road","march","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/90/HR12DE-March-K13.oga/HR12DE-March-K13.oga.mp3","Oq10pass","CC0","https://commons.wikimedia.org/wiki/File:HR12DE-March-K13.oga",9.75,0.561,0],["Jaguar","XKR",2009,"road","xkr","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/08/Jaguar_XKR_%282009%29.ogg/Jaguar_XKR_%282009%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Jaguar_XKR_(2009).ogg",0.25,0.214,0],["Koenigsegg","CCX-R",2008,"road","ccx","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4d/Koenigsegg_CCX-R.ogg/Koenigsegg_CCX-R.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Koenigsegg_CCX-R.ogg",0.25,0.142,0],["KTM","X-Bow",2008,"road","x-bow","https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ed/KTM_X-Bow.ogg/KTM_X-Bow.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:KTM_X-Bow.ogg",0.25,0.243,0],["Dodge","Challenger",2010,"road","challenger","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5c/Launching_sound_Challenger.ogg/Launching_sound_Challenger.ogg.mp3","Axepas12","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:Launching_sound_Challenger.ogg",0,0.27,0],["Lexus","IS F",2008,"road","is","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fe/Lexus_IS-F_dynamometer_2UR-GSE_%282008%29.ogg/Lexus_IS-F_dynamometer_2UR-GSE_%282008%29.ogg.mp3","Altair78","CC BY-SA 4.0","https://commons.wikimedia.org/wiki/File:Lexus_IS-F_dynamometer_2UR-GSE_(2008).ogg",1,0.129,0],["Morgan","3 Wheeler",2012,"road","morgan","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/40/Morgan_3_Wheeler.ogg/Morgan_3_Wheeler.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Morgan_3_Wheeler.ogg",0,0.145,0],["Morgan","Aero SuperSports",2010,"road","aero","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0e/Morgan_Aero_Supersports.ogg/Morgan_Aero_Supersports.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Morgan_Aero_Supersports.ogg",0,0.229,0],["Nissan","350Z (VQ35HR)",2007,"road","350z","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/0a/NISSAN_VQ35HR_engine.ogg/NISSAN_VQ35HR_engine.ogg.mp3","TTTNIS","Public domain","https://commons.wikimedia.org/wiki/File:NISSAN_VQ35HR_engine.ogg",0,0.251,0],["Opel","Corsa E",2014,"road","corsa","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/Open_Corsa_E_model_2014_engine_startup_sound.ogg/Open_Corsa_E_model_2014_engine_startup_sound.ogg.mp3","MKFI","Public domain","https://commons.wikimedia.org/wiki/File:Open_Corsa_E_model_2014_engine_startup_sound.ogg",0,0.128,0],["RUF","CTR3",2007,"road","ctr","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b7/RUF_CTR3.ogg/RUF_CTR3.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:RUF_CTR3.ogg",0,0.236,0],["Volkswagen","Scirocco R",2010,"road","scirocco","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b6/Scirocco_r_0.ogg/Scirocco_r_0.ogg.mp3","myvolkswagen","Public domain","https://commons.wikimedia.org/wiki/File:Scirocco_r_0.ogg",3.25,0.04,0],["Spyker","C8 Aileron",2009,"road","c8","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1f/Spyker_C8_Aileron.ogg/Spyker_C8_Aileron.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Spyker_C8_Aileron.ogg",0,0.215,0],["Tesla","Roadster",2008,"road","roadster","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7b/Tesla_Roadster.ogg/Tesla_Roadster.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Tesla_Roadster.ogg",0,0.149,0],["Tramontana","R",2009,"road","tramontana","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9f/Tramontana_R.ogg/Tramontana_R.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Tramontana_R.ogg",0,0.204,0],["Triumph","TR6 (6 en línea)",1972,"road","tr6","https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e2/Triumph-I6_engine.ogg/Triumph-I6_engine.ogg.mp3","Netlore","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Triumph-I6_engine.ogg",2.25,0.18,0],["Vauxhall","VXR8 Bathurst S",2010,"road","vxr8","https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2c/Vauxhall_VXR8_Bathurst_S.ogg/Vauxhall_VXR8_Bathurst_S.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Vauxhall_VXR8_Bathurst_S.ogg",0.75,0.203,0],["Volvo","C30 Polestar",2010,"road","c30","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/56/Volvo_C30_Polestar_Concept.ogg/Volvo_C30_Polestar_Concept.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Volvo_C30_Polestar_Concept.ogg",0.5,0.117,0],["Volkswagen","Beetle (Vocho)",1970,"road","beetle","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/60/WWS_VolkswagenBeetle8211engine.ogg/WWS_VolkswagenBeetle8211engine.ogg.mp3","Work With Sounds / Technical Museum of Slovenia","CC BY 4.0","https://commons.wikimedia.org/wiki/File:WWS_VolkswagenBeetle8211engine.ogg",28.75,0.332,0],["Peugeot","204",1968,"road","204","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f5/Peugeot_204%2C_starten%2C_stationair%2C_doorgassen_en_motor_afzetten_-_SoundCloud_-_Beeld_en_Geluid.ogg/Peugeot_204%2C_starten%2C_stationair%2C_doorgassen_en_motor_afzetten_-_SoundCloud_-_Beeld_en_Geluid.ogg.mp3","Beeld en Geluid","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Peugeot_204%2C_starten%2C_stationair%2C_doorgassen_en_motor_afzetten_-_SoundCloud_-_Beeld_en_Geluid.ogg",34.5,0.489,0],["Porsche","Boxster S (987)",2009,"road","boxster","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fa/Boxster_987_S_3.4l_in-car_acceleration_wet_conditions.ogg/Boxster_987_S_3.4l_in-car_acceleration_wet_conditions.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Boxster_987_S_3.4l_in-car_acceleration_wet_conditions.ogg",4.75,0.326,0],["Porsche","911 R",1967,"race","911 r","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/17/Porsche_911R_%281967%29.ogg/Porsche_911R_%281967%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Porsche_911R_(1967).ogg",1.75,0.232,0],["Porsche","934/5",1976,"race","934","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3f/Porsche_934_5_%281976%29.ogg/Porsche_934_5_%281976%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Porsche_934_5_(1976).ogg",1,0.168,0],["Iso","Grifo A3/C",1965,"race","grifo","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4d/Iso_Grifo_A3C_%281965%29.ogg/Iso_Grifo_A3C_%281965%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Iso_Grifo_A3C_(1965).ogg",0.25,0.249,0],["Ferrari","250 GT SWB Breadvan",1961,"race","250 gt","https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ad/Ferrari_250_GT_SWB_Breadvan_%281961%29.ogg/Ferrari_250_GT_SWB_Breadvan_%281961%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_250_GT_SWB_Breadvan_(1961).ogg",15.5,0.211,0],["Ferrari","365 GTB/4 Daytona",1972,"race","daytona","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1e/Ferrari_365_GTB_4_Daytona_LM_%281972%29.ogg/Ferrari_365_GTB_4_Daytona_LM_%281972%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_365_GTB_4_Daytona_LM_(1972).ogg",0.25,0.226,0],["Abarth","205 Monza",1950,"race","abarth","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Abarth_205_Monza_%281950%29.ogg/Abarth_205_Monza_%281950%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Abarth_205_Monza_(1950).ogg",0.25,0.078,0],["Auto Union","Type A",1934,"race","type","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3b/Auto_Union_Type_A_%281934%29.ogg/Auto_Union_Type_A_%281934%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Auto_Union_Type_A_(1934).ogg",23.25,0.104,0],["Auto Union","Type D",1938,"race","type","https://upload.wikimedia.org/wikipedia/commons/transcoded/8/8c/Auto_Union_Type_D_%281938%29.ogg/Auto_Union_Type_D_%281938%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Auto_Union_Type_D_(1938).ogg",24.75,0.177,0],["Mercedes-Benz","W125",1937,"race","w125","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d7/Mercedes-Benz_W125_%281937%29.ogg/Mercedes-Benz_W125_%281937%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes-Benz_W125_(1937).ogg",22.75,0.218,0],["Mercedes-Benz","W154",1938,"race","w154","https://upload.wikimedia.org/wikipedia/commons/transcoded/2/2d/Mercedes-Benz_W154_%281938%29.ogg/Mercedes-Benz_W154_%281938%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes-Benz_W154_(1938).ogg",24.75,0.229,0],["Mercedes-Benz","W25",1934,"race","w25","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7c/Mercedes-Benz_W25_%281934%29.ogg/Mercedes-Benz_W25_%281934%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes-Benz_W25_(1934).ogg",21.25,0.144,0],["Mercedes-Benz","300 SLR",1955,"race","300 slr","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Mercedes_300_SLR_%281955%29_static.ogg/Mercedes_300_SLR_%281955%29_static.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes_300_SLR_(1955)_static.ogg",26,0.249,0],["Mercedes-Benz","CLK LM",1998,"race","clk","https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mercedes-Benz_CLK_LM_%281998%29.ogg/Mercedes-Benz_CLK_LM_%281998%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercedes-Benz_CLK_LM_(1998).ogg",1,0.225,0],["BMW","328 Mille Miglia",1939,"race","328","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/54/BMW_328_Mille_Miglia_Touring_Coupe_%281939%29_static.ogg/BMW_328_Mille_Miglia_Touring_Coupe_%281939%29_static.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:BMW_328_Mille_Miglia_Touring_Coupe_(1939)_static.ogg",32.25,0.2,0],["BMW","V12 LMR",1999,"race","lmr","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7b/BMW_V12_LMR_%281999%29.ogg/BMW_V12_LMR_%281999%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:BMW_V12_LMR_(1999).ogg",22.75,0.315,0],["Bentley","Speed 8",2003,"race","speed 8","https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e3/Bentley-Speed-8-2003.ogg/Bentley-Speed-8-2003.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Bentley-Speed-8-2003.ogg",4.5,0.227,0],["Audi","R10 TDI (diésel)",2008,"race","r10","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/fa/Audi_R10_TDI_%282008%29.ogg/Audi_R10_TDI_%282008%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Audi_R10_TDI_(2008).ogg",2.5,0.378,0],["Audi","R8 LMP",2000,"race","r8","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f6/Audi_R8_%282000%29.ogg/Audi_R8_%282000%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Audi_R8_(2000).ogg",2.5,0.227,0],["Audi","R8 LMS",2010,"race","r8","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1d/Audi_R8_LMS_%282010%29.ogg/Audi_R8_LMS_%282010%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Audi_R8_LMS_(2010).ogg",0.25,0.292,0],["Jaguar","XJR-12",1990,"race","xjr","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/68/Jaguar_XJR12_%281990%29.ogg/Jaguar_XJR12_%281990%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Jaguar_XJR12_(1990).ogg",0.5,0.131,0],["Sauber-Mercedes","C11",1990,"race","c11","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/13/Sauber-Mercedes_C11_%281990%29.ogg/Sauber-Mercedes_C11_%281990%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Sauber-Mercedes_C11_(1990).ogg",0.5,0.238,0],["Matra-Simca","MS670B",1974,"race","ms670","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d7/Matra-Simca_MS670B_%281974%29.ogg/Matra-Simca_MS670B_%281974%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Matra-Simca_MS670B_(1974).ogg",14.25,0.324,0],["Lola","T70 Mk3",1968,"race","t70","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6e/Lola-Chevrolet_T70_MK3_%281968%29.ogg/Lola-Chevrolet_T70_MK3_%281968%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Lola-Chevrolet_T70_MK3_(1968).ogg",2,0.115,0],["Aston Martin","DBR1",1957,"race","dbr1","https://upload.wikimedia.org/wikipedia/commons/transcoded/7/73/Aston_Martin_DBR1_%281957%29.ogg/Aston_Martin_DBR1_%281957%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Aston_Martin_DBR1_(1957).ogg",2.5,0.198,0],["Renault","5 Maxi Turbo",1985,"race","5 turbo","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cb/Renault_5_Maxi_Turbo_%281985%29.ogg/Renault_5_Maxi_Turbo_%281985%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Renault_5_Maxi_Turbo_(1985).ogg",2.5,0.279,0],["Toyota","Celica GT-Four ST185 (WRC)",1992,"race","celica","https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6f/Toyota_WRC_Celica_ST185_GT-Four_%281992%29.ogg/Toyota_WRC_Celica_ST185_GT-Four_%281992%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Toyota_WRC_Celica_ST185_GT-Four_(1992).ogg",0.25,0.125,0],["Ford","Focus RS WRC",2010,"race","focus","https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a5/Ford_Focus_RS_WRC_%282010%29.ogg/Ford_Focus_RS_WRC_%282010%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ford_Focus_RS_WRC_(2010).ogg",1.25,0.175,0],["Ford","Fiesta RS WRC",2011,"race","fiesta","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/11/Ford_Fiesta_RS_WRC_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus/Ford_Fiesta_RS_WRC_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus.mp3","Antti Leppänen","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Ford_Fiesta_RS_WRC_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus",4.5,0.299,0],["Škoda","Fabia R5",2016,"race","fabia","https://upload.wikimedia.org/wikipedia/commons/transcoded/8/88/Skoda_Fabia_R5_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus/Skoda_Fabia_R5_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus.mp3","Antti Leppänen","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Skoda_Fabia_R5_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus",4.75,0.209,0],["Peugeot","208 Rally4",2020,"race","208","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Peugeot_208_Rally4_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus/Peugeot_208_Rally4_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus.mp3","Antti Leppänen","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Peugeot_208_Rally4_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus",11,0.24,0],["Toyota","Corolla AE86",1985,"race","ae86","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f8/Zero_car_Toyota_Corolla_1600_GT_2_Door_AE86_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus/Zero_car_Toyota_Corolla_1600_GT_2_Door_AE86_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus.mp3","Antti Leppänen","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Zero_car_Toyota_Corolla_1600_GT_2_Door_AE86_Jyv%C3%A4skyl%C3%A4n_Talviralli_2023_Kuohu.opus",7.5,0.249,0],["Alfa Romeo","155 DTM",1993,"race","155","https://upload.wikimedia.org/wikipedia/commons/transcoded/a/a9/Alfa_Romeo_155_DTM_%281993%29.ogg/Alfa_Romeo_155_DTM_%281993%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Alfa_Romeo_155_DTM_(1993).ogg",0,0.2,0],["Ferrari","126 C4 turbo (Fórmula 1)",1984,"race","126","https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f4/Ferrari_126C4_M2_%281984%29.ogg/Ferrari_126C4_M2_%281984%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_126C4_M2_(1984).ogg",3.75,0.177,0],["Ferrari","312 B3 (Fórmula 1)",1972,"race","312","https://upload.wikimedia.org/wikipedia/commons/transcoded/d/dd/Ferrari_312_B3S_Spazzaneve_%281972%29.ogg/Ferrari_312_B3S_Spazzaneve_%281972%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Ferrari_312_B3S_Spazzaneve_(1972).ogg",0.5,0.607,0],["Brawn","BGP 001 (Fórmula 1)",2009,"race","brawn","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/Brawn-Mercedes_BGP_001_%282009%29.ogg/Brawn-Mercedes_BGP_001_%282009%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Brawn-Mercedes_BGP_001_(2009).ogg",0.5,0.268,0],["Red Bull","RB5 (Fórmula 1)",2009,"race","rb5","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/32/Red_Bull-Renault_RB5_%282009%29.ogg/Red_Bull-Renault_RB5_%282009%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Red_Bull-Renault_RB5_(2009).ogg",10.25,0.383,0],["McLaren","MP4/2C turbo (Fórmula 1)",1986,"race","mp4","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c6/McLaren-Tag_MP4_2C_%281986%29.ogg/McLaren-Tag_MP4_2C_%281986%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:McLaren-Tag_MP4_2C_(1986).ogg",0.75,0.345,0],["Benetton","B188 (Fórmula 1)",1988,"race","b188","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b7/Benetton-Ford_B188_%281988%29.ogg/Benetton-Ford_B188_%281988%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Benetton-Ford_B188_(1988).ogg",0,0.154,0],["Tyrrell","P34 de seis ruedas (Fórmula 1)",1976,"race","p34","https://upload.wikimedia.org/wikipedia/commons/transcoded/1/11/Tyrrell-Cosworth_P34_%281976%29.ogg/Tyrrell-Cosworth_P34_%281976%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Tyrrell-Cosworth_P34_(1976).ogg",1.5,0.287,0],["Lotus","72E (Fórmula 1)",1973,"race","72","https://upload.wikimedia.org/wikipedia/commons/transcoded/b/be/Lotus-Cosworth_72E_%281973%29.ogg/Lotus-Cosworth_72E_%281973%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Lotus-Cosworth_72E_(1973).ogg",0.75,0.433,0],["McLaren","M23 (Fórmula 1)",1973,"race","m23","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/94/McLaren-Cosworth_M23_%281973%29.ogg/McLaren-Cosworth_M23_%281973%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:McLaren-Cosworth_M23_(1973).ogg",0,0.394,0],["Vanwall","VW5 (Fórmula 1)",1957,"race","vanwall","https://upload.wikimedia.org/wikipedia/commons/transcoded/5/59/Vanwall_%281957%29.ogg/Vanwall_%281957%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Vanwall_(1957).ogg",4.25,0.222,0],["BRM","P578 (Fórmula 1)",1962,"race","brm","https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4c/BRM_P578_%281962%29.ogg/BRM_P578_%281962%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:BRM_P578_(1962).ogg",1.25,0.225,0],["Cooper","T53 (Fórmula 1)",1960,"race","cooper","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c4/Cooper-Climax_T53_%281960%29.ogg/Cooper-Climax_T53_%281960%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Cooper-Climax_T53_(1960).ogg",0.25,0.197,0],["Bugatti","Type 51",1931,"race","type 51","https://upload.wikimedia.org/wikipedia/commons/transcoded/0/04/Bugatti_Type_51_%281931%29.ogg/Bugatti_Type_51_%281931%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Bugatti_Type_51_(1931).ogg",42,0.296,0],["Mercer","Raceabout 450",1914,"race","mercer","https://upload.wikimedia.org/wikipedia/commons/transcoded/9/90/Mercer_450_%281914%29.ogg/Mercer_450_%281914%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Mercer_450_(1914).ogg",29.5,0.209,0],["Maserati","4CLT",1949,"race","4clt","https://upload.wikimedia.org/wikipedia/commons/transcoded/3/3b/Maserati_4CLT_%281949%29.ogg/Maserati_4CLT_%281949%29.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Maserati_4CLT_(1949).ogg",5.75,0.36,0],["Trophy Truck","V8 de desierto",2010,"race","truck","https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c6/Trophy_Truck_and_American_V8s.ogg/Trophy_Truck_and_American_V8s.ogg.mp3","Edvvc","CC BY-SA 3.0","https://commons.wikimedia.org/wiki/File:Trophy_Truck_and_American_V8s.ogg",59.25,0.132,0],["Chevrolet","Corvette Stingray (C8)",2023,"road","corvette","https://cdn.freesound.org/previews/711/711565_1995411-hq.mp3","Quold","CC0","https://freesound.org/people/Quold/sounds/711565/",16,0.081,1],["Subaru","WRX",2015,"road","wrx","https://cdn.freesound.org/previews/273/273334_4168822-hq.mp3","ulose2piranha","CC0","https://freesound.org/people/ulose2piranha/sounds/273334/",19.5,0.052,1],["Mercedes-Benz","S63 AMG",2015,"road","s","https://cdn.freesound.org/previews/505/505321_7236652-hq.mp3","marcelweiss","CC0","https://freesound.org/people/marcelweiss/sounds/505321/",0,0.336,0],["Scion","FR-S (GT86)",2013,"road","gr86","https://cdn.freesound.org/previews/183/183654_89652-hq.mp3","dezoris","CC0","https://freesound.org/people/dezoris/sounds/183654/",16,0.312,0],["Ford","Mustang GT 5.0",2015,"road","mustang","https://cdn.freesound.org/previews/455/455926_8138660-hq.mp3","noiseloop","CC BY","https://freesound.org/people/noiseloop/sounds/455926/",1.25,0.105,0],["Mercedes-Benz","C43 AMG",2018,"road","clase c","https://cdn.freesound.org/previews/772/772801_6753194-hq.mp3","jerry.berumen","CC BY","https://freesound.org/people/jerry.berumen/sounds/772801/",2.25,0.395,1],["DeLorean","DMC-12",1981,"road","dmc","https://cdn.freesound.org/previews/623/623436_6998976-hq.mp3","SkyernAklea","CC BY","https://freesound.org/people/SkyernAklea/sounds/623436/",34.25,0.243,0],["Studebaker","Champion",1953,"road","studebaker","https://cdn.freesound.org/previews/201/201988_230160-hq.mp3","lonemonk","CC BY","https://freesound.org/people/lonemonk/sounds/201988/",8.25,0.208,0],["Dragster","Top Fuel",2010,"race","dragster","https://cdn.freesound.org/previews/189/189893_1315438-hq.mp3","confusion_music","CC BY","https://freesound.org/people/confusion_music/sounds/189893/",0,0.664,0],["NASCAR","Cup Series",2015,"race","nascar","https://cdn.freesound.org/previews/435/435064_8458479-hq.mp3","IceQuake","CC BY","https://freesound.org/people/IceQuake/sounds/435064/",19.75,0.31,0],["Mercedes-Benz","SLS AMG",2011,"road","sls","https://cdn.freesound.org/previews/789/789670_16864607-hq.mp3","whillsway","CC BY-NC","https://freesound.org/people/whillsway/sounds/789670/",1,0.582,1],["Mercedes-Benz","G500",2010,"road","g-class","https://cdn.freesound.org/previews/711/711874_14988552-hq.mp3","robin.kaf","CC BY-NC","https://freesound.org/people/robin.kaf/sounds/711874/",6,0.213,0],["Porsche","911 GT3 Cup",2015,"race","gt3","https://cdn.freesound.org/previews/570/570258_6150415-hq.mp3","FritzSounds","CC BY-NC","https://freesound.org/people/FritzSounds/sounds/570258/",2.25,0.18,0],["BMW","M3 preparado de pista",2008,"race","m3","https://cdn.freesound.org/previews/73/73224_1056103-hq.mp3","leeg1970","CC BY-NC","https://freesound.org/people/leeg1970/sounds/73224/",19.5,0.175,1],["Porsche","911 Carrera S (997)",2008,"road","911 (997)","https://cdn.freesound.org/previews/148/148780_1308995-hq.mp3","mrpeet","CC BY-NC","https://freesound.org/people/mrpeet/sounds/148780/",18,0.457,0],["Porsche","928",1987,"road","928","https://cdn.freesound.org/previews/432/432582_3223865-hq.mp3","Arttumcg","CC BY-NC","https://freesound.org/people/Arttumcg/sounds/432582/",10.25,0.443,0],["Mini","Cooper",2010,"road","cooper","https://cdn.freesound.org/previews/710/710270_15401578-hq.mp3","Alicehavechain","CC BY-NC","https://freesound.org/people/Alicehavechain/sounds/710270/",13.75,0.236,0],["Chevrolet","Camaro Z28",1982,"road","camaro","https://cdn.freesound.org/previews/16/16680_44318-hq.mp3","weebrian","CC BY-NC","https://freesound.org/people/weebrian/sounds/16680/",9.75,0.158,0],["DKW","F8 de carreras (dos tiempos)",1950,"race","dkw","https://cdn.freesound.org/previews/740/740749_11898457-hq.mp3","StePHan_Schmidt","CC BY-NC","https://freesound.org/people/StePHan_Schmidt/sounds/740749/",16,0.161,0],["Fissore","Magnum (V6 Alfa Romeo)",1990,"road","magnum","https://cdn.freesound.org/previews/874/874877_1648170-hq.mp3","klankbeeld","CC BY-NC","https://freesound.org/people/klankbeeld/sounds/874877/",2.25,0.163,0],["BMW","Serie 5 (E60)",2006,"road","e60","https://cdn.freesound.org/previews/718/718130_15564134-hq.mp3","C-R-I-X-U-S","CC0","https://freesound.org/people/C-R-I-X-U-S/sounds/718130/",5,0.346,0]];
if(window.BANCO_MAS) SOUND_FREE.push(...BANCO_MAS.sonidos);
/* ---------- ¿QUÉ COCHE SUENA? ----------
   Grabaciones con licencia libre (Wikimedia Commons y Freesound) que suenan dentro de la página.
   Cada una se nivela: muchas vienen grabadas bajito, así que se sube el volumen y un compresor las hace pegar parejo. */
const SQ_SECS=8;
let sq={cat:"all",cur:null,opts:[],ans:null,listens:0,score:0,streak:0,round:0,used:new Set(),playing:false};
let sqAudio=null, sqCtx=null, sqAn=null, sqGain=null, sqRaf=0, sqStopT=0;
// categoría de cada sonido: calle, competición, rally o Fórmula 1
function sqCat(x){
  if(/fórmula 1/i.test(x.name)) return "f1";
  if(/rally|wrc|\br5\b|ae86|maxi turbo|quattro s1|celica/i.test(x.name)) return "rally";
  return x.kind==="road"?"road":"race";
}
const SQ_ALL=SOUND_FREE.map(r=>{ const x={brand:r[0],name:r[1],year:r[2],kind:r[3],match:r[4],mp3:r[5],artist:r[6],lic:r[7],page:r[8],start:r[9],peak:r[10]||.25,mod:!!r[11]}; x.cat=sqCat(x); return x; });
const SQ_CATS=[["all","Todos"],["road","Calle"],["mod","Con escape"],["race","Competición"],["rally","Rally"],["f1","Fórmula 1"]];
const sqLabel=x=>(x.brand+" "+x.name).trim();
function sqInCat(x,c){ return c==="all"||(c==="mod"?x.mod:x.cat===c); }
function sqPool(){ return SQ_ALL.filter(x=>sqInCat(x,sq.cat)); }
function sqNext(){
  sqStop();
  const pool=sqPool(); if(!pool.length){ sq.cur=null; renderSoundQuiz(); return; }
  let list=pool.filter(x=>!sq.used.has(sqLabel(x))); if(!list.length){ sq.used.clear(); list=pool; }
  const cur=list[Math.floor(Math.random()*list.length)]; sq.used.add(sqLabel(cur));
  const opts=sqOpciones(cur,2);
  Object.assign(sq,{cur,opts,ans:null,listens:0,round:sq.round+1});
  renderSoundQuiz();
}
function sqStop(){ clearTimeout(sqStopT); cancelAnimationFrame(sqRaf); if(sqAudio){ try{ sqAudio.pause(); }catch(e){} } sq.playing=false; const b=$("#sqPlay"); if(b) b.classList.remove("on"); }
async function sqPlay(){
  const c=sq.cur; if(!c) return;
  sqStop();
  if(!sqAudio){ sqAudio=new Audio(); sqAudio.crossOrigin="anonymous"; sqAudio.preload="auto"; }
  if(sqAudio.dataset.src!==c.mp3){ sqAudio.src=c.mp3; sqAudio.dataset.src=c.mp3; }
  // el visualizador usa Web Audio; si el navegador no lo permite, el sonido se oye igual
  try{ if(!sqCtx){ sqCtx=new (window.AudioContext||window.webkitAudioContext)(); const srcN=sqCtx.createMediaElementSource(sqAudio);
    sqGain=sqCtx.createGain(); const comp=sqCtx.createDynamicsCompressor(); comp.threshold.value=-16; comp.knee.value=8; comp.ratio.value=5; comp.attack.value=.004; comp.release.value=.18;
    sqAn=sqCtx.createAnalyser(); sqAn.fftSize=128; srcN.connect(sqGain); sqGain.connect(comp); comp.connect(sqAn); sqAn.connect(sqCtx.destination); }
    if(sqCtx.state==="suspended") await sqCtx.resume();
    // volumen nivelado: las grabaciones bajitas suben hasta 5 veces
    sqGain.gain.value=Math.min(5,Math.max(1,.4/(c.peak||.25))); }catch(e){}
  try{ const en=Math.max(0,c.start||0); if(Math.abs(sqAudio.currentTime-en)>.15) sqAudio.currentTime=en; }catch(e){}   // si ya estaba en su lugar no se vuelve a buscar
  try{ await sqAudio.play(); }catch(e){ toast("No se pudo reproducir el sonido"); return; }
  sq.playing=true; sq.listens++; const b=$("#sqPlay"); if(b) b.classList.add("on");
  const lv=$("#sqListens"); if(lv) lv.textContent=sqListenText();
  sqStopT=setTimeout(sqStop,SQ_SECS*1000);
  sqAudio.onended=sqStop;
  sqViz();
}
function sqViz(){
  const cv=$("#sqViz"); if(!cv) return; const g=cv.getContext("2d"); const W=cv.width=cv.clientWidth*devicePixelRatio, H=cv.height=cv.clientHeight*devicePixelRatio;
  const col=getComputedStyle(document.body).getPropertyValue("--accent").trim()||"#dda13a";
  const data=new Uint8Array(sqAn?sqAn.frequencyBinCount:48);
  const draw=t=>{
    if(!sq.playing){ g.clearRect(0,0,W,H); return; }
    if(sqAn) sqAn.getByteFrequencyData(data); else for(let i=0;i<data.length;i++) data[i]=120+Math.sin(t/120+i*.6)*90*Math.random();
    g.clearRect(0,0,W,H); const n=48, bw=W/n;
    for(let i=0;i<n;i++){ const v=(data[Math.floor(i*data.length/n/1.4)]||0)/255, h=Math.max(2*devicePixelRatio,v*H*.92); g.fillStyle=col; g.globalAlpha=.35+v*.65; g.fillRect(i*bw+bw*.18,(H-h)/2,bw*.64,h); }
    sqRaf=requestAnimationFrame(draw);
  };
  sqRaf=requestAnimationFrame(draw);
}
const sqPts=()=>sq.listens<=1?30:sq.listens===2?20:10;
function sqListenText(){ return sq.listens?`Escuchado ${sq.listens} ${sq.listens===1?"vez":"veces"} · vale ${sqPts()} pts`:"Vale 30 pts si aciertas a la primera"; }
function sqAnswer(label){
  if(!sq.cur||sq.ans) return;
  if(!sq.listens){ toast("Primero escucha el sonido"); return; }
  const right=sqLabel(sq.cur), ok=label===right, pts=ok?sqPts():0;
  if(!ok&&sq.streak>0) gmBest("sound",sq.streak);
  sq.ans={label,ok,pts}; sq.score+=pts; sq.streak=ok?sq.streak+1:0;
  if(ok&&sq.streak>=3) gmBest("sound",sq.streak);
  renderSoundQuiz();
  if(ok&&sq.streak&&sq.streak%5===0) gmConfetti($("#actView .panel"));
}
function sqReveal(){ if(!sq.cur||sq.ans) return; if(sq.streak>0) gmBest("sound",sq.streak); sq.ans={label:null,ok:false,pts:0}; sq.streak=0; renderSoundQuiz(); }
let sqPhotoCache={};
async function sqPhoto(c){
  const k=sqLabel(c); if(sqPhotoCache[k]!==undefined) return sqPhotoCache[k];
  let url=""; try{ const pool=await zqPool(); const m=String(c.match||"").toLowerCase();
    const hit=pool.find(p=>zqBrandIs(p.e,c.brand)&&zqLabel(p.e).toLowerCase().includes(m));
    url=hit?hit.url:""; }catch(e){}
  sqPhotoCache[k]=url; return url;
}
function renderSoundQuiz(){
  const v=$("#actView"); if(!v) return;
  if(!sq.cur){ setTimeout(()=>{ if(currentAct==="sound"&&!sq.cur) sqNext(); },0); }
  const c=sq.cur, a=sq.ans, right=c?sqLabel(c):"";
  const n=sqPool().length;
  v.innerHTML=`<div class="panel sq">
    <div class="zq-top"><div><h3>¿Qué coche suena?</h3><p class="lead">Escucha el motor y adivina el coche. Si aciertas a la primera vale 30 puntos; cada vez que lo vuelves a escuchar vale menos. ${SQ_ALL.length} grabaciones reales, de un Vocho a un Top Fuel.</p></div>
      <div class="zq-tools">
        <div class="gs-toggle" role="group">${SQ_CATS.map(([k,l])=>`<button class="${sq.cat===k?"on":""}" onclick="sq.cat='${k}';sq.used.clear();sqNext()">${l}</button>`).join("")}</div>
      </div></div>
    <div class="sq-body">
      <div class="sq-stage">
        ${a?`<div class="sq-reveal"><div class="sq-ph" id="sqPh"></div><div class="sq-ans"><div class="zq-k">${a.ok?"¡Correcto! +"+a.pts:(a.label?"No era ese":"La respuesta")}</div><div class="zq-ans">${esc(right)}</div><div class="zq-y">${esc(String(c.year||""))}</div>
          <div class="sq-credit">Audio: ${esc(c.artist||"autor")} · ${esc(c.lic||"")} · <a href="${esc(c.page)}" target="_blank" rel="noopener noreferrer">${/freesound/.test(c.page)?"Freesound":"Wikimedia Commons"}</a></div></div></div>`
          :`<button class="sq-play" id="sqPlay" onclick="sqPlay()" aria-label="Escuchar"><span class="sq-ic"></span></button>
          <canvas class="sq-viz" id="sqViz"></canvas>
          <div class="sq-listens" id="sqListens">${sqListenText()}</div>`}
      </div>
      <div class="zq-panel">
        ${c?`<div class="zq-opts">${sq.opts.map(o=>{ const st=a?(o===right?"right":(o===a.label?"wrong":"")):""; return `<button class="zq-opt ${st}" ${a?"disabled":""} data-o="${esc(o)}" onclick="sqAnswer(this.dataset.o)">${esc(o)}</button>`; }).join("")}</div>`:`<p class="gm-note">No hay sonidos con este filtro.</p>`}
        ${c&&!a?`<div class="zq-hint"><button class="btn" onclick="sqPlay()">${sq.listens?"Escuchar otra vez":"Escuchar"}</button><button class="btn ghost" onclick="sqReveal()">Revelar</button></div>`:""}
        <div class="zq-score"><span>Puntos <b>${sq.score}</b></span><span>Racha <b>${sq.streak}</b></span><span>Mejor racha <b>${Math.max(gmBest("sound").best,sq.streak)}</b></span><span>Ronda <b>${sq.round}</b></span></div>
        ${a?`<button class="btn primary zq-next" onclick="sqNext()">Siguiente sonido</button>`:""}
        <p class="gm-note">${n} sonidos en esta categoría</p>
      </div>
    </div>
    <p class="zq-keys">Teclado: <b>Espacio</b> escuchar · <b>1–4</b> responder · <b>R</b> revelar · <b>N</b> siguiente</p>
  </div>`;
  if(a&&c){ sqPhoto(c).then(u=>{ const ph=$("#sqPh"); if(ph) ph.innerHTML=u?`<img src="${esc(u)}" alt="">`:`<div class="sq-nophoto"><span>${esc(c.brand)}</span></div>`; }); }
  gmAttachBoard("sound");
}
document.addEventListener("keydown",e=>{
  if(currentAct!=="sound"||$("#tab-activities")?.style.display==="none"||gmTyping()||document.querySelector(".scrim.show")||document.body.classList.contains("pm-open")) return;
  if(e.key===" "){ e.preventDefault(); if(sq.ans) sqNext(); else sqPlay(); }
  else if(/^[1-4]$/.test(e.key)&&!sq.ans){ const o=sq.opts[Number(e.key)-1]; if(o) sqAnswer(o); }
  else if(e.key==="r"||e.key==="R") sqReveal();
  else if((e.key==="n"||e.key==="N")&&sq.ans) sqNext();
});
/* ---------- MODO PODCAST · revisar coches (solo admin) ---------- */
// coches ocultos del quiz (por nombre): se guardan en tu garage y valen para el podcast y tu quiz
const zqKey=e=>zqLabel(e).toLowerCase();
const zqHidden=e=>quizHidden.includes(zqKey(e));
let podPlan=null, podReviewQ="", podReviewF="all";
async function podDraw(){
  const pool=await zqPool(), used=new Set(), plan=[];
  for(let t=0;plan.length<podCfg.rounds&&t<podCfg.rounds*20;t++){ const p=zqChoose(pool,podCfg.era,used,podCfg.brand); if(!p) break; used.add(p.url); if(!plan.some(x=>zqKey(x.e)===zqKey(p.e))) plan.push(p); }
  podPlan={era:podCfg.era,brand:podCfg.brand||"",list:plan}; return plan;
}
async function podSwap(i){
  if(!podPlan) return;
  const pool=await zqPool(), used=new Set(podPlan.list.map(p=>p.url));
  let p=null; for(let t=0;t<40;t++){ const c=zqChoose(pool,podCfg.era,used,podCfg.brand); if(!c) break; used.add(c.url); if(!podPlan.list.some(x=>zqKey(x.e)===zqKey(c.e))){ p=c; break; } }
  if(p) podPlan.list[i]=p; podRender();
}
function podHide(key,on){
  if(readOnly){ toast("Vuelve a tu garage para cambiar esto"); return; }
  const k=String(key).toLowerCase();
  quizHidden=quizHidden.filter(x=>x!==k); if(on) quizHidden.push(k);
  saveAll();
}
async function podHidePlan(i){
  const it=podPlan&&podPlan.list[i]; if(!it) return;
  podHide(zqKey(it.e),true); toast("Oculto: "+zqLabel(it.e)); await podSwap(i);
}
function podToggleCar(btn){ const k=btn.dataset.k, on=!quizHidden.includes(k); podHide(k,on); btn.classList.toggle("off",on); podReviewCount(); }
function podReviewCount(){ const el=$("#pmHidN"); if(el) el.textContent=String(quizHidden.length); }
async function podReview(){
  const ov=$("#podcastMode"); if(!ov||!pod) return;
  if(!podPlan||podPlan.era!==podCfg.era||podPlan.brand!==(podCfg.brand||"")||podPlan.list.length!==podCfg.rounds) await podDraw();
  const pool=await zqPool();
  // un coche por nombre (con su primera foto)
  const by=new Map(); pool.forEach(p=>{ const k=zqKey(p.e); if(!by.has(k)) by.set(k,p); });
  let all=[...by.values()];
  if(podCfg.era==="classic") all=all.filter(p=>{ const y=zqYear(p.e); return y>1900&&y<1990; });
  if(podCfg.brand) all=all.filter(p=>zqBrandIs(p.e,podCfg.brand));
  const q=podReviewQ.trim().toLowerCase();
  const shown=all.filter(p=>(podReviewF==="all"||(podReviewF==="ext"&&p.e.generic)||(podReviewF==="cat"&&!p.e.generic)||(podReviewF==="hid"&&zqHidden(p.e)))&&(!q||zqKey(p.e).includes(q)||String(p.e.year||"").includes(q)))
    .sort((a,b)=>zqLabel(a.e).localeCompare(zqLabel(b.e)));
  const box=$("#pmReview"); if(!box) return;
  box.innerHTML=`<div class="pm-k">Esta partida · ${podPlan.list.length} coches, en orden</div>
    <div class="pm-plan">${podPlan.list.map((p,i)=>`<div class="pm-plan-c">
        <span class="pm-plan-n">${i+1}</span>${gmPh(p.url)}
        <div class="pm-plan-t"><b>${esc(zqLabel(p.e))}</b><span>${esc(String(p.e.year||""))} · ${p.e.generic?"Ícono":"Catálogo"}</span></div>
        <div class="pm-plan-a"><button class="btn sm" onclick="podSwap(${i})">Cambiar</button><button class="btn sm ghost" onclick="podHidePlan(${i})">Ocultar siempre</button></div>
      </div>`).join("")}</div>
    <div class="pm-row"><button class="btn sm" onclick="podDraw().then(podRender)">Volver a sortear</button><span class="gm-note">La partida usará exactamente estos coches.</span></div>
    <div class="pm-k" style="margin-top:22px">Todos los coches · ${all.length} · ocultos <span id="pmHidN">${quizHidden.length}</span></div>
    <div class="pm-row">
      <input class="ctrl" style="flex:1;min-width:200px" placeholder="Buscar marca, modelo, año…" value="${esc(podReviewQ)}" oninput="podReviewQ=this.value;clearTimeout(podReview.t);podReview.t=setTimeout(podReview,250)">
      <div class="gs-toggle" role="group">${[["all","Todos"],["ext","Íconos"],["cat","Catálogo"],["hid","Ocultos"]].map(([k,l])=>`<button class="${podReviewF===k?"on":""}" onclick="podReviewF='${k}';podReview()">${l}</button>`).join("")}</div>
    </div>
    <p class="gm-note">Toca un coche para ocultarlo o volver a mostrarlo. Los ocultos no salen en el podcast ni en tu quiz.</p>
    <div class="pm-all">${shown.map(p=>`<button class="pm-all-c ${zqHidden(p.e)?"off":""}" data-k="${esc(zqKey(p.e))}" onclick="podToggleCar(this)">${gmPh(p.url)}<span><b>${esc(zqLabel(p.e))}</b>${esc(String(p.e.year||""))}</span><i>Oculto</i></button>`).join("")||'<p class="gm-note">Nada con esa búsqueda.</p>'}</div>`;
}
/* ---------- ACCESIBILIDAD E INTERACCIÓN ----------
   Lo que se toca con onclick también funciona con teclado (Tab + Enter), las fotos
   tienen texto alternativo y los botones de icono se anuncian por su nombre. */
(function(){
  const SEL='[onclick]:not(button):not(a):not(input):not(select):not(textarea):not(label):not(option):not([tabindex])';
  let t=0;
  const fix=()=>{ t=0;
    document.querySelectorAll(SEL).forEach(el=>{ el.tabIndex=0; if(!el.getAttribute("role")) el.setAttribute("role","button"); });
    document.querySelectorAll("img:not([alt])").forEach(im=>{ im.alt=""; });
    document.querySelectorAll("button.iconbtn:not([aria-label])").forEach(b=>{ const s=b.textContent.trim(); if(s==="×"||s==="✕") b.setAttribute("aria-label","Cerrar"); else if(b.title) b.setAttribute("aria-label",b.title); });
  };
  new MutationObserver(()=>{ if(!t) t=requestAnimationFrame(fix); }).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener("keydown",e=>{
    const el=e.target;
    if((e.key==="Enter"||e.key===" ")&&el&&el.matches&&el.matches('[role="button"][onclick]:not(button):not(a)')){ e.preventDefault(); el.click(); }
  });
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",fix); else fix();
})();
/* el color de la barra del navegador y los controles nativos siguen al tema */
function syncThemeMeta(){
  requestAnimationFrame(()=>{
    const m=getComputedStyle(document.body).backgroundColor.match(/\d+/g); if(!m) return;
    const [r,g,b]=m.map(Number), dark=(r*.299+g*.587+b*.114)<140;
    document.documentElement.style.colorScheme=dark?"dark":"light";
    const meta=document.querySelector('meta[name="theme-color"]'); if(meta) meta.content=`rgb(${r},${g},${b})`;
  });
}
/* ---------- FOTO DE PERFIL: un coche de tu colección ---------- */
function avatarUrl(){ return (profile&&profile.img)||""; }
function openAvatarPicker(){
  const list=cars.map(c=>({c,imgs:allImgs(c)})).filter(x=>x.imgs.length);
  $("#promptModal").innerHTML=`<div class="mh"><h3>Foto de perfil</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb"><p style="color:var(--ink-dim);font-size:13px;margin:0">Elige un coche de tu colección. Todos verán esta foto en Descubrir y en tu garage.</p>
      ${list.length?`<div class="av-grid">${list.map(x=>`<div class="av-car"><h5>${esc(gmName(x.c))}</h5><div class="av-imgs">${x.imgs.slice(0,6).map(u=>`<button class="${avatarUrl()===u?"on":""}" data-u="${esc(u)}" onclick="setAvatar('${x.c.id}',this.dataset.u)" title="${esc(gmName(x.c))}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join("")}</div></div>`).join("")}</div>`:`<p style="color:var(--ink-faint)">Agrega coches con foto primero.</p>`}
      ${profile?`<button class="btn ghost sm" onclick="setAvatar(null)">Quitar foto</button>`:""}
    </div>`;
  $("#promptScrim").classList.add("show");
}
function setAvatar(carId,url){
  const c=carId&&cars.find(x=>x.id===carId);
  profile=c?{img:url,carId,car:gmName(c)}:null;
  saveAll(); renderAuthUI(); renderCollectorHead(); closeAll(); toast(c?"Foto de perfil actualizada":"Foto de perfil quitada");
}
/* ======================================================================
   COCHES MANEJADOS IRL — independent ranking + experience params + log
   ====================================================================== */
let irlEditImage=null;
function renderIrl(){
  const q=($("#irlSearch").value||"").toLowerCase().trim();
  let list=irlCars.filter(c=>`${c.brand||""} ${c.name||""} ${c.year||""}`.toLowerCase().includes(q));
  const s=$("#irlSort").value;
  list.sort((a,b)=>{
    switch(s){
      case"name":return (a.name||"").localeCompare(b.name||"");
      case"recent":return (b.created||0)-(a.created||0);
      case"manejo":case"motor":case"diversion":case"sorpresa":
        return (b.ratings?.[s]||0)-(a.ratings?.[s]||0);
      default:return irlAvg(b)-irlAvg(a);
    }
  });
  $("#irlCount").textContent=`${list.length} ${list.length===1?'coche manejado':'coches manejados'}`;
  const view=$("#irlView");
  if(!irlCars.length){
    view.innerHTML=`<div class="empty"><div class="big"></div>
      <h2>Aún no registras manejos</h2>
      <p>Apunta los coches que has manejado en la vida real, con su propia calificación de experiencia.</p>
      <button class="btn primary" onclick="openIrlEdit()">＋ Registrar manejo</button></div>`;
    return;
  }
  if(!list.length){view.innerHTML=`<div class="empty"><div class="big"></div><h2>Sin resultados</h2></div>`;return;}
  const showRank=s!=="name"&&s!=="recent";
  view.innerHTML=`<div class="grid">${list.map((c,i)=>{
    const img=c.image||null; const a=irlAvg(c);
    const bars=IRL_PARAMS.filter(p=>c.ratings?.[p]!=null).map(p=>{
      const v=c.ratings[p];
      return `<div class="barrow"><span class="lab" style="width:78px">${IRL_LABELS[p].split(' ')[0]}</span>
        <span class="track"><span class="fill" style="width:${v*10}%"></span></span><span class="v">${fmt(v)}</span></div>`;
    }).join("");
    const log=c.log||{};
    const logline=[log.place,log.date].filter(Boolean).join(" · ");
    return `<article class="car">
      <div class="ph" onclick="openIrlDetail('${c.id}')">
        ${img?`<img src="${img}" alt="">`:`<div class="noimg"></div>`}
        ${showRank?`<div class="rankbadge">#${i+1}</div>`:""}
        ${a?`<div class="avgbadge">★ ${a.toFixed(1)}</div>`:""}
      </div>
      <div class="body">
        <div class="nm" style="cursor:pointer" onclick="openIrlDetail('${c.id}')">${c.name||"Sin nombre"}</div>
        <div class="meta"><b>${c.brand||"—"}</b> <span>${c.year||""}</span></div>
        ${logline?`<div class="meta" style="color:var(--ink-dim)">${logline}</div>`:""}
        <div class="bars">${bars}</div>
        <div class="acts">
          <button class="btn ghost sm" onclick="openIrlEdit('${c.id}')">✎ Editar</button>
          <button class="btn ghost sm" onclick="openIrlDetail('${c.id}')">Ver</button>
        </div>
      </div>
    </article>`;
  }).join("")}</div>`;
}
function openIrlEdit(id){
  if(readOnly){toast("Estás viendo otro garage (solo lectura)");return;}
  const c=id?irlCars.find(x=>x.id===id):null;
  irlEditImage=c?.image||null;
  const r=c?.ratings||{}; const log=c?.log||{place:"",date:"",note:""};
  const sliders=IRL_PARAMS.map(p=>{
    const v=r[p]??7;
    return `<div class="rate">
      <label>${IRL_LABELS[p]} <span class="num" id="inum-${p}">${fmt(v)}</span></label>
      <input type="range" min="0.5" max="10" step="0.5" value="${v}" id="ir-${p}"
        oninput="document.getElementById('inum-${p}').textContent=(this.value%1?Number(this.value).toFixed(1):this.value)">
    </div>`;
  }).join("");
  $("#irlModal").innerHTML=`
    <div class="mh"><h3>${c?'Editar manejo':'Registrar manejo'}</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div class="three">
        <div class="field"><label>Marca</label><input id="if-brand" list="brandList" autocomplete="off" value="${c?.brand||""}" placeholder="Porsche"></div>
        <div class="field"><label>Año</label><input id="if-year" value="${c?.year||""}" placeholder="2008"></div>
        <div class="field"><label>Modelo / Nombre *</label><input id="if-name" list="modelList" autocomplete="off" value="${c?.name||""}" placeholder="Boxster S 987"></div>
      </div>
      <div class="field"><label>Foto (opcional)</label>
        <div class="dropimg" id="iDropMain">Sube una foto o pega una URL abajo</div>
        <input id="if-imgurl" class="ctrl" style="width:100%;margin-top:8px" placeholder="https://… (URL)" value="${(c?.image&&!c.image.startsWith('data:'))?c.image:''}">
        <img class="preview" id="iMainPreview" ${irlEditImage?`src="${irlEditImage}" style="display:block"`:""}>
        <input type="file" id="iMainFile" accept="image/*" hidden>
      </div>
      <div class="field"><label>Experiencia (0.5 – 10)</label>
        <div class="ratings">${sliders}</div>
      </div>
      <div class="field"><label>Bitácora del manejo</label>
        <div class="two">
          <div class="field"><label style="font-weight:500;text-transform:none">Lugar</label><input id="if-place" value="${log.place||""}" placeholder="Autódromo, carretera, evento…"></div>
          <div class="field"><label style="font-weight:500;text-transform:none">Fecha</label><input id="if-date" type="date" value="${log.date||""}"></div>
        </div>
        <textarea id="if-note" placeholder="¿Cómo se sintió? ¿Qué te sorprendió?">${log.note||""}</textarea>
      </div>
    </div>
    <div class="mf">
      ${c?`<button class="btn ghost" style="color:var(--accent)" onclick="delIrl('${c.id}')">Eliminar</button>`:""}
      <button class="btn ghost" onclick="closeAll()">Cancelar</button>
      <button class="btn primary" onclick="saveIrl('${c?.id||''}')">Guardar</button>
    </div>`;
  $("#iDropMain").onclick=()=>$("#iMainFile").click();
  $("#iMainFile").onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=ev=>{irlEditImage=ev.target.result;const p=$("#iMainPreview");p.src=irlEditImage;p.style.display="block";};rd.readAsDataURL(f);};
  $("#if-imgurl").oninput=e=>{const v=e.target.value.trim();if(v){irlEditImage=v;const p=$("#iMainPreview");p.src=v;p.style.display="block";}};
  fillBrandList(); fillModelList(c?.brand||"");
  $("#if-brand").addEventListener("input",e=>fillModelList(e.target.value));
  $("#irlScrim").classList.add("show");
}
function saveIrl(id){
  const name=$("#if-name").value.trim();
  if(!name){toast("Falta el nombre del coche");return;}
  const ratings={}; IRL_PARAMS.forEach(p=>ratings[p]=Number($("#ir-"+p).value));
  const data={
    name, brand:$("#if-brand").value.trim(), year:$("#if-year").value.trim(),
    image:irlEditImage||"", ratings,
    log:{place:$("#if-place").value.trim(),date:$("#if-date").value,note:$("#if-note").value.trim()}
  };
  if(id){Object.assign(irlCars.find(x=>x.id===id),data);}
  else{irlCars.push({id:uid(),created:Date.now(),...data});}
  saveAll(); closeAll(); renderIrl(); toast(id?"Manejo actualizado":"Manejo registrado");
}
function delIrl(id){
  if(!confirm("¿Eliminar este registro?"))return;
  irlCars=irlCars.filter(c=>c.id!==id); saveAll(); closeAll(); renderIrl();
}
function openIrlDetail(id){
  const c=irlCars.find(x=>x.id===id); if(!c)return;
  const bars=IRL_PARAMS.filter(p=>c.ratings?.[p]!=null).map(p=>{
    const v=c.ratings[p];
    return `<div class="barrow" style="font-size:13px"><span class="lab" style="width:160px">${IRL_LABELS[p]}</span>
      <span class="track" style="height:8px"><span class="fill" style="width:${v*10}%"></span></span>
      <span class="v" style="width:30px;font-size:14px">${fmt(v)}</span></div>`;
  }).join("");
  const log=c.log||{};
  $("#irlDetailModal").innerHTML=`
    <div class="mh"><h3>${esc(c.name||"Coche")}</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div class="detailhead">
        <div class="big">${esc(c.year||"")} <span style="color:var(--accent)">${esc(c.brand||"")}</span></div>
        <div style="margin-left:auto;text-align:right">
          <div style="font-family:var(--display);font-size:40px;line-height:.9">★ ${irlAvg(c).toFixed(1)}</div>
          <div style="color:var(--ink-faint);font-size:12px">experiencia</div>
        </div>
      </div>
      <div class="detailgrid">
        <div>${c.image?`<img src="${c.image}" style="width:100%;border-radius:12px;border:1px solid var(--line)">`:`<div class="dropimg">Sin foto</div>`}</div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="bars">${bars}</div>
          ${(log.place||log.date)?`<div><div style="color:var(--ink-faint);font-size:12px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Bitácora</div>
            <div style="font-size:14px">${[log.place,log.date].filter(Boolean).join(" · ")||"—"}</div></div>`:""}
          ${log.note?`<div style="font-size:14px;color:var(--ink-dim)">${log.note}</div>`:""}
        </div>
      </div>
    </div>
    <div class="mf">
      <button class="btn ghost" onclick="openIrlEdit('${c.id}')">✎ Editar</button>
      <button class="btn primary" onclick="closeAll()">Cerrar</button>
    </div>`;
  $("#irlDetailScrim").classList.add("show");
}
/* ======================================================================
   TABS / WIRING
   ====================================================================== */
/* ======================================================================
   RAREZAS — specs one-off / a medida + artículo deep-dive
   ====================================================================== */
function toggleSpecStory(i,on){ const el=document.getElementById("specstory-"+i); if(el) el.style.display=on?"":"none"; }
/* ======================================================================
   RARE SPECS — piezas one-off de todas las colecciones públicas
   ====================================================================== */
let rareItems=null, rareFilter="all", rareLoading=false;
async function loadPublicRare(force){
  if(rareItems&&!force) return rareItems;
  const items=[]; const seen=new Set();
  const push=(owner,userId,c,mine)=>(c.specs||[]).forEach((sp,si)=>{
    if(!sp||!sp.rare) return; const k=userId+"|"+c.id+"|"+si; if(seen.has(k)) return; seen.add(k);
    items.push({owner,userId,c,s:sp,si,mine});
  });
  // tu propia colección (aunque sea privada)
  if(session&&myProfile&&!viewing) (cars||[]).forEach(c=>push(myProfile.username,session.user.id,c,true));
  // colecciones públicas
  try{
    if(supa){
      const {data:profs}=await supa.from("profiles").select("user_id,username").eq("is_public",true).limit(300);
      const ids=(profs||[]).map(p=>p.user_id), names=new Map((profs||[]).map(p=>[p.user_id,p.username]));
      for(let i=0;i<ids.length;i+=50){
        const {data:gs}=await supa.from("garages").select("user_id,data").in("user_id",ids.slice(i,i+50));
        (gs||[]).forEach(g=>((g.data&&g.data.cars)||[]).forEach(c=>push(names.get(g.user_id)||"",g.user_id,normalizeCar(c),session&&g.user_id===session.user.id)));
      }
    }
  }catch(e){}
  // primero las que tienen historia y fotos
  items.sort((a,b)=>((b.s.story?2:0)+((b.s.images||[]).length?1:0))-((a.s.story?2:0)+((a.s.images||[]).length?1:0)));
  rareItems=items; return items;
}
function rareCover(it){ return (it.s.images&&it.s.images[0])||firstImg(it.c)||""; }
function rareTitle(it){ return it.s.storyTitle||it.s.title||((it.c.brand||"")+" "+(it.c.name||"")).trim(); }
async function renderRare(force){
  const v=$("#tab-rare"); if(!v) return;
  if(!rareItems||force){
    v.innerHTML=`<div class="rr-head"><h2 class="tab-title">Rarezas</h2></div><div class="rr-grid">${'<div class="skel" style="aspect-ratio:4/3"></div>'.repeat(4)}</div>`;
    if(rareLoading) return; rareLoading=true; await loadPublicRare(force); rareLoading=false;
  }
  const all=rareItems||[], list=rareFilter==="mine"?all.filter(x=>x.mine):all;
  const card=(it,i,hero)=>{ const cov=rareCover(it), story=it.s.story||"";
    return `<article class="rr-card${hero?" hero":""}" onclick="openRareView(${all.indexOf(it)})">
      <div class="rr-ph">${cov?`<img src="${esc(th(cov,480))}" alt="" loading="lazy">`:'<div class="noimg"></div>'}<span class="rare-tag">One-off</span></div>
      <div class="rr-tx">
        <h3>${esc(rareTitle(it))}</h3>
        <div class="rr-car">${esc(it.c.year||"")} ${esc(it.c.brand||"")} ${esc(it.c.name||"")}${it.s.color?" · "+esc(it.s.color):""}</div>
        ${hero&&story?`<p>${esc(story.slice(0,260))}${story.length>260?"…":""}</p>`:""}
        <div class="rr-by">${it.owner?"de la colección de @"+esc(it.owner):""}${story?` · <span>Leer la historia</span>`:""}</div>
      </div></article>`; };
  v.innerHTML=`<div class="rr-head">
      <div><h2 class="tab-title">Rarezas</h2><p class="rr-lead">Piezas únicas y pedidos a medida de las colecciones de la comunidad.</p></div>
      <div class="rr-tools">
        ${session?`<div class="gs-toggle" role="group"><button class="${rareFilter==="all"?"on":""}" onclick="rareFilter='all';renderRare()">Todas</button><button class="${rareFilter==="mine"?"on":""}" onclick="rareFilter='mine';renderRare()">Mi colección</button></div>`:""}
        <span class="count">${list.length} ${list.length===1?"pieza":"piezas"}</span>
      </div>
    </div>
    ${list.length?`${card(list[0],0,true)}<div class="rr-grid">${list.slice(1).map((it,i)=>card(it,i+1,false)).join("")}</div>`
      :`<div class="empty"><h2>Aún no hay rarezas</h2><p>${session?"Edita un coche y activa “One-off / a medida” en una versión especial para que aparezca aquí.":"Pronto habrá piezas únicas de la comunidad."}</p></div>`}`;
  revealScan();
}
/* ---------- lector a pantalla completa ---------- */
let rv={it:null,imgs:[],i:0};
function openRareView(idx){ const it=(rareItems||[])[idx]; if(it) showRareView(it); }
function showRareView(it){
  let imgs=(it.s.images||[]).filter(Boolean); if(imgs.length<2){ const all=allImgs(it.c); if(all.length>imgs.length) imgs=all; }
  rv={it,imgs,i:0};
  const story=it.s.story||"", el=$("#rareView");
  el.innerHTML=`<div class="rv-top"><button class="btn sm" onclick="shareRare()">Compartir</button><button class="iconbtn" onclick="closeRareView()" aria-label="Cerrar">×</button></div>
    <div class="rv-stage">${imgs.length?`<img id="rvImg" src="${esc(imgs[0])}" alt="">${imgs.length>1?`<button class="rv-nav l" onclick="rvStep(-1)" aria-label="Anterior">←</button><button class="rv-nav r" onclick="rvStep(1)" aria-label="Siguiente">→</button><div class="rv-count" id="rvCount">01 / ${String(imgs.length).padStart(2,"0")}</div>`:""}`:'<div class="noimg" style="height:100%"></div>'}</div>
    <article class="rv-art">
      <div class="rv-k">One-off / a medida${it.owner?` · de la colección de <a href="#u/${encodeURIComponent(it.owner)}" onclick="closeRareView()">@${esc(it.owner)}</a>`:""}</div>
      <h1>${esc(rareTitle(it))}</h1>
      <div class="rv-car">${esc(it.c.year||"")} <b>${esc(it.c.brand||"")}</b> ${esc(it.c.name||"")}</div>
      <div class="rv-facts">${it.s.color?`<div><span>Color</span><b>${esc(it.s.color)}</b></div>`:""}${it.s.details?`<div><span>Detalles</span><b>${esc(it.s.details)}</b></div>`:""}${it.c.price!=null?`<div><span>Valor</span><b>${money(it.c)}</b></div>`:""}</div>
      ${story?`<div class="rv-story">${esc(story)}</div>`:'<p class="rv-nostory">Esta pieza todavía no tiene historia.</p>'}
      ${imgs.length>1?`<div class="rv-plates">${imgs.map((u,k)=>`<button type="button" onclick="rvGo(${k});document.querySelector('.rv-stage').scrollIntoView({behavior:'smooth'})"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join("")}</div>`:""}
    </article>`;
  el.hidden=false; el.scrollTop=0; document.body.classList.add("rv-open");
}
function rvGo(k){ if(!rv.imgs.length) return; rv.i=(k+rv.imgs.length)%rv.imgs.length; const im=$("#rvImg"); if(im) im.src=rv.imgs[rv.i]; const c=$("#rvCount"); if(c) c.textContent=String(rv.i+1).padStart(2,"0")+" / "+String(rv.imgs.length).padStart(2,"0"); }
function rvStep(d){ rvGo(rv.i+d); }
function closeRareView(){ const el=$("#rareView"); if(el&&!el.hidden){ el.hidden=true; document.body.classList.remove("rv-open"); } }
async function shareRare(){
  const it=rv.it; if(!it) return;
  const url=location.origin+location.pathname+"#rare/"+it.userId+"/"+it.c.id+"/"+it.si;
  const title=rareTitle(it);
  try{ if(navigator.share){ await navigator.share({title,text:title+" · Car Collection",url}); return; } }catch(e){ if(e&&e.name==="AbortError") return; }
  try{ await navigator.clipboard.writeText(url); toast("Enlace copiado"); }catch(e){ prompt("Copia el enlace:",url); }
}
// abrir una rareza desde un enlace compartido (#rare/<usuario>/<coche>/<versión>)
async function openRareFromLink(userId,carId,si){
  try{
    let it=(rareItems||[]).find(x=>x.userId===userId&&x.c.id===carId&&x.si===si);
    if(!it){
      const {data:g}=await supa.from("garages").select("data").eq("user_id",userId).maybeSingle();
      const c=((g&&g.data&&g.data.cars)||[]).map(normalizeCar).find(x=>x.id===carId);
      const sp=c&&c.specs[si]; if(!sp){ toast("Esa rareza ya no está disponible"); return; }
      let owner=""; try{ const {data:p}=await supa.from("profiles").select("username").eq("user_id",userId).maybeSingle(); owner=p?p.username:""; }catch(e){}
      it={owner,userId,c,s:sp,si,mine:false};
    }
    showRareView(it);
  }catch(e){ toast("No se pudo abrir la rareza"); }
}
document.addEventListener("keydown",e=>{ const el=$("#rareView"); if(!el||el.hidden) return;
  if(e.key==="Escape"){ e.stopPropagation(); closeRareView(); } else if(e.key==="ArrowRight") rvStep(1); else if(e.key==="ArrowLeft") rvStep(-1); },true);

function showTab(t){
  if(t!=="home"){ if(pesada){ pesada.abort(); pesada=null; } if(typeof stopStoryTimer==="function")stopStoryTimer(); if(typeof stopHeroRotator==="function")stopHeroRotator(); }
  ["home","garage","irl","activities","market","calle","battle","historia","discover","rare"].forEach(x=>{const el=$("#tab-"+x); if(el) el.style.display=x===t?"":"none";});
  document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===t));
  try{ window.scrollTo(0,0); }catch(e){}
  if(window.ccMotion) ccMotion.tab($("#tab-"+t));
  if(t==="home")renderHome();
  else if(t==="garage"){ if(garageStale){ renderGarage(); renderCollectorHead(); } }
  else if(t==="activities")renderAct();
  else if(t==="irl")renderIrl();
  else if(t==="market")renderMarketTab();
  else if(t==="battle")renderBattle();
  else if(t==="historia")renderHistoria();
  else if(t==="discover")renderDiscover();
  else if(t==="rare")renderRare(true);
  else if(t==="calle")loadPrecioCalle();
}
/* Precio de Calle vive en precio-calle.js: se descarga solo la primera vez que se abre. */
function loadPrecioCalle(){
  const el=$("#tab-calle"); if(!el) return;
  if(window.PrecioCalle) return PrecioCalle.render(el);
  el.innerHTML='<p style="color:var(--ink-faint);margin:28px 0">Cargando…</p>';
  const s=document.createElement("script"); s.src="precio-calle.js?v=15";
  s.onload=()=>PrecioCalle.render(el);
  s.onerror=()=>{ el.innerHTML='<div class="empty"><h2>No se pudo cargar Precio de Calle</h2><p>Revisa tu conexión y vuelve a intentar.</p></div>'; };
  document.head.appendChild(s);
}
function closeAll(){try{clearInterval(rareTimer);}catch(e){}document.querySelectorAll(".scrim").forEach(s=>s.classList.remove("show"));}
function wire(){
  document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  document.querySelectorAll("#actnav button").forEach(b=>b.onclick=()=>{currentAct=b.dataset.act;tourState=null;renderAct();});
  $("#search").oninput=renderGarage;
  $("#sort").onchange=renderGarage;
  $("#irlSearch").oninput=renderIrl;
  $("#irlSort").onchange=renderIrl;
  $("#irlAddBtn").onclick=()=>openIrlEdit();
  $("#addBtn").onclick=()=>openEdit();
  $("#catBtn").onclick=openCats;
  $("#filterBtn").onclick=toggleTagPanel;
  $("#exportBtn").onclick=doExport;
  $("#backupBtn").onclick=doBackup;
  $("#importBtn").onclick=()=>{
    if(cars.length){
      openImportChoice();
    }else{
      window.__importMode="replace"; $("#importFile").click();
    }
  };
  $("#importFile").onchange=e=>{if(e.target.files[0])doImport(e.target.files[0]);e.target.value="";};
  document.querySelectorAll(".scrim").forEach(s=>s.onclick=e=>{if(e.target===s)closeAll();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAll();});
}
/* ======================================================================
   NUBE (Supabase): auth, sincronización, perfiles, buscador
   ====================================================================== */
/* ---------- Limpieza de datos externos (defensa contra XSS) ----------
   Todo texto que viene de la base de datos o de archivos importados pasa por cleanText:
   se quitan < y > y las comillas rectas se cambian por tipográficas, así ningún dato
   puede romper el HTML ni los atributos donde se inserta. Los identificadores no se tocan. */
const RAW_KEYS=new Set(["key","id","user_id","target_id","target_type","following_id","follower_id","added_by","created_by","created_at","updated_at","created","currency"]);
function cleanText(v){ return typeof v==="string"?v.replace(/[<>]/g,"").replace(/"/g,"\u201D").replace(/'/g,"\u2019"):v; }
function deepClean(v,k){
  if(typeof v==="string") return RAW_KEYS.has(k)?v:cleanText(v);
  if(Array.isArray(v)){ for(let i=0;i<v.length;i++) v[i]=deepClean(v[i],k); return v; }
  if(v&&typeof v==="object"){ for(const kk of Object.keys(v)) v[kk]=deepClean(v[kk],kk); return v; }
  return v;
}
function guardSupabase(client){
  try{
    // intercepta la respuesta de cualquier consulta (from().select()...) y limpia sus datos
    let p=Object.getPrototypeOf(client.from("catalog").select("key"));
    while(p&&!Object.prototype.hasOwnProperty.call(p,"then")) p=Object.getPrototypeOf(p);
    if(!p||p.__guarded) return;
    const orig=p.then;
    p.then=function(ok,ko){ return orig.call(this,r=>{ if(r&&r.data) r.data=deepClean(r.data); return ok?ok(r):r; },ko); };
    p.__guarded=true;
  }catch(e){}
}
// usa una sola vez la petición que index.html adelantó; todo lo demás va directo a la red
async function netFetch(input,init){
  const p=window.ccPre;
  if(p&&(!init||!init.method||init.method==="GET")&&decodeURIComponent(String(input&&input.url||input))===p.url){ window.ccPre=null; const r=await p.res; if(r&&r.ok) return r; }
  return fetch(input,init);
}
/* Lo que trae el enlace de un correo de Supabase. Se lee antes de crear el cliente, que borra el hash en cuanto lo usa. */
let enlaceClave=/^#.*\btype=recovery\b/.test(location.hash), enlaceMalo=/^#.*\berror_code=/.test(location.hash);
function initSupabase(){ try{ supa=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{global:{fetch:netFetch}}); guardSupabase(supa); }catch(e){ supa=null; } }
function applyAfterLoad(){
  setTimeout(autoTagGarage,0);
  setTimeout(syncThemeMeta,0);
  remapCats();   // migra categorías viejas (español) → inglés
  document.body.classList.toggle("viewing", !!viewing);
  renderThemes();
  renderAuthUI();
  if(isAdmin()) adminUnlocked=true;
  renderGarage();
  renderCollectorHead();
  const cur=document.querySelector("#tabs button.on")?.dataset.tab||"home";
  if(cur==="home"&&!viewing)renderHome(); else if(cur==="irl")renderIrl(); else if(cur==="activities")renderAct();
}
document.addEventListener("click",e=>{
  document.querySelectorAll("details.acct[open]").forEach(d=>{ if(!d.contains(e.target)||e.target.closest(".acct-menu button")) d.removeAttribute("open"); });
});
(function(){
  const sen=document.getElementById("topSentinel"), btn=document.getElementById("toTop");
  if(!sen||!btn||!("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e])=>btn.classList.toggle("show",!e.isIntersecting)).observe(sen);
})();
/* ---------- Catálogo en memoria (lo comparten el buscador y las sugerencias) ---------- */
let catIndexP=null;
function loadCatalogIndex(){
  if(qsCat) return Promise.resolve(qsCat);
  if(!catIndexP&&typeof supa!=="undefined"&&supa){
    catIndexP=supa.from("catalog").select("key,brand,name,year,image,variants").limit(2000)
      .then(({data})=>{ qsCat=data||[]; return qsCat; }).catch(()=>{ catIndexP=null; return []; });
  }
  return catIndexP||Promise.resolve([]);
}
/* ---------- Comparación tolerante a errores de ortografía ---------- */
const fzNorm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
function lev(a,b){
  if(a===b) return 0; if(!a.length) return b.length; if(!b.length) return a.length;
  let prev=Array.from({length:b.length+1},(_,i)=>i), cur=new Array(b.length+1);
  for(let i=1;i<=a.length;i++){ cur[0]=i;
    for(let j=1;j<=b.length;j++) cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    [prev,cur]=[cur,prev]; }
  return prev[b.length];
}
const ratio=(a,b)=>1-lev(a,b)/Math.max(a.length,b.length,1);
// 0..1: qué tan parecido es lo escrito (q) a un coche ("marca modelo")
function carSimilarity(q,brand,name){
  const target=fzNorm(brand+" "+name), qn=fzNorm(q); if(!qn||!target) return 0;
  if(target===qn) return 1;
  const tt=target.split(" "), qt=qn.split(" ");
  const tok=qt.reduce((acc,w)=>acc+Math.max(...tt.map(t=>t.startsWith(w)?1:(w.length>2?ratio(w,t):0))),0)/qt.length;
  return Math.max(ratio(qn,target), tok*0.97);
}
function findSimilarCars(q,limit){
  const out=[];
  (qsCat||[]).forEach(e=>{ const sc=carSimilarity(q,e.brand,e.name); if(sc>=0.6) out.push({src:"cat",e,sc}); });
  cars.forEach(c=>{ const sc=carSimilarity(q,c.brand,c.name); if(sc>=0.6) out.push({src:"mine",e:c,sc}); });
  out.sort((a,b)=>b.sc-a.sc||(a.src==="mine"?-1:1));
  // un resultado por coche (marca+modelo+año)
  const seen=new Set();
  return out.filter(r=>{ const k=fzNorm(r.e.brand+" "+r.e.name+" "+(r.e.year||"")); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0,limit||5);
}
/* ---------- Agregar coche: sugerencias mientras escribes ---------- */
let sugTimer=null, sugList=[];
function initCarSuggest(isEdit){
  const b=$("#f-brand"), n=$("#f-name"); if(!b||!n) return;
  loadCatalogIndex().then(()=>{ if(!isEdit) runCarSuggest(); });
  const on=()=>{ clearTimeout(sugTimer); sugTimer=setTimeout(runCarSuggest,140); };
  b.addEventListener("input",on); n.addEventListener("input",on); $("#f-year")?.addEventListener("input",on);
}
function runCarSuggest(){
  const box=$("#carSug"); if(!box) return;
  const q=(($("#f-brand")?.value||"")+" "+($("#f-name")?.value||"")).trim();
  if(q.length<3){ box.hidden=true; return; }
  // si ya sabemos qué coche es, solo su familia (y su generación): a un 996 no se le propone un 906
  const yo=qkCoche(), k=gen(yo), clave=k&&k.clave;
  sugList=findSimilarCars(q,k?40:5);
  const cods=new Set(k?(k.gen?[k.gen]:k.opciones).map(o=>o.codigo.split(".")[0]):[]);
  if(k) sugList=sugList.filter(r=>{ const o=gen(r.e); return o&&o.familia===k.familia&&(!o.gen||!cods.size||cods.has(o.gen.codigo.split(".")[0])&&(!k.gen||o.gen.codigo===k.gen.codigo)); }).slice(0,5);
  sugList.push(...rgSugiere(q,5-sugList.length,sugList));
  const exact=k?clave&&sugList.find(r=>claveCoche(r.e)===clave):sugList.find(r=>r.sc===1);
  if(!sugList.length){ box.hidden=true; return; }
  box.hidden=false;
  box.innerHTML=`<div class="sug-h">${exact?"Este coche ya existe":"¿Es alguno de estos?"}<small>Usa el nombre exacto para no crear duplicados</small></div>`+
    sugList.map((r,i)=>{ const e=r.e, img=r.src==="mine"?firstImg(e):e.image;
      return `<div class="sug-row">
        <span class="sug-ph">${img?`<img src="${esc(th(img,120))}" alt="" loading="lazy">`:""}</span>
        <span class="sug-t">${esc(e.brand||"")} <b>${esc(e.name||"")}</b><small>${esc(String(e.year||""))}${r.src==="mine"?" · ya está en tu garage":r.src==="reg"?" · en el registro":" · en el catálogo"}</small></span>
        <span class="sug-a"><button type="button" class="btn sm" onclick="useSuggestion(${i})">${r.src==="reg"?"Usar foto y datos":"Usar nombre"}</button>
          ${r.src==="cat"?`<button type="button" class="btn sm primary" onclick="addSuggestion(${i})">Agregar con fotos</button>`:""}</span>
      </div>`; }).join("");
}
function useSuggestion(i){
  const r=sugList[i]; if(!r) return;
  if(r.src==="reg"){ $("#f-brand").value=""; $("#f-name").value=""; rgLlena(r.e.brand,r.r); $("#carSug").hidden=true; return; }
  $("#f-brand").value=r.e.brand||""; $("#f-name").value=r.e.name||""; if(r.e.year) $("#f-year").value=r.e.year;
  $("#carSug").hidden=true; qkCampos(); toast("Nombre del catálogo aplicado");
}
function addSuggestion(i){ const r=sugList[i]; if(!r||r.src!=="cat") return; closeAll(); mkData=[r.e]; addFromCatalog(0); }
// al guardar: avisa si ya está en tu garage o si el nombre se parece mucho a uno del catálogo
function checkDuplicateBeforeSave(){
  const brand=$("#f-brand").value.trim(), name=$("#f-name").value.trim(), year=$("#f-year").value.trim(); if(!name) return true;
  const q=brand+" "+name;
  const yo=claveCoche({brand,name,year}), mine=cars.find(c=>(fzNorm(c.brand+" "+c.name)===fzNorm(q)||claveCoche(c)===yo)&&String(c.year||"")===year);
  if(mine&&!confirm(`Ya tienes "${(mine.brand+" "+mine.name).trim()}${mine.year?" "+mine.year:""}" en tu garage. ¿Agregarlo de nuevo?`)) return false;
  const k=clasificar({brand,name,year}); if(k&&k.clave) return true;   // ya sabemos exactamente cuál es: "996.1" y "996.2" se parecen pero no son lo mismo
  const best=findSimilarCars(q,1)[0];
  if(best&&best.src==="cat"&&best.sc<1&&best.sc>=0.84){
    const e=best.e, label=((e.brand||"")+" "+(e.name||"")).trim()+(e.year?" ("+e.year+")":"");
    if(confirm(`¿Quisiste decir "${label}"?\n\nEse coche ya está en el catálogo. Aceptar usa ese nombre exacto (evita duplicados). Cancelar guarda lo que escribiste.`)){
      $("#f-brand").value=e.brand||""; $("#f-name").value=e.name||""; if(e.year&&!year) $("#f-year").value=e.year;
    }
  }
  return true;
}
/* ---------- Investigar: Wikimedia Commons + Wikipedia ---------- */
const COMMONS="https://commons.wikimedia.org/w/api.php";
const stripTags=h=>String(h||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
// busca fotos libres (solo imágenes, mínimo 800 px de ancho)
async function commonsSearch(q,limit){
  let res=await commonsSearchRaw(q,limit);
  // Commons exige todas las palabras: si no hay nada, reintenta con marca y modelo
  const w=q.trim().split(/\s+/);
  for(let n=Math.min(3,w.length-1);!res.length&&n>=2;n--) res=await commonsSearchRaw(w.slice(0,n).join(" "),limit);
  return res;
}
async function commonsSearchRaw(q,limit){
  const u=COMMONS+"?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit="+(limit||24)+
    "&gsrsearch="+encodeURIComponent(q+" filetype:bitmap")+"&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280";
  const r=await fetch(u); if(!r.ok) throw new Error("commons "+r.status);
  const j=await r.json();
  return Object.values(j.query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).map(p=>{
    const ii=(p.imageinfo||[])[0]||{}, md=ii.extmetadata||{};
    // Wikimedia solo sirve miniaturas en tamaños estándar (…330, 500, 960, 1280…); sin parámetros de rastreo
    const full=String(ii.thumburl||ii.url||"").split("?")[0];
    return { title:p.title, url:full, page:ii.descriptionurl, w:ii.width, h:ii.height,
      thumb:full.includes("/thumb/")?full.replace(/\/\d+px-/,"/500px-"):full,
      author:stripTags(md.Artist?.value).slice(0,80)||"Autor desconocido", license:stripTags(md.LicenseShortName?.value)||"Licencia libre",
      text:[p.title,stripTags(md.ImageDescription?.value),stripTags(md.ObjectName?.value),String(md.Categories?.value||"").replace(/\|/g," ")].join(" ") };
  }).filter(x=>x.url&&x.w>=800&&!/\.(svg|tif|tiff|pdf)$/i.test(x.title));
}
/* ---------- Imágenes de la web (función image-search en Supabase) ---------- */
let webImg="unknown";   // unknown | ok | off (sin función: se usa Commons)
// en la computadora (localhost) el servidor de desarrollo hace la búsqueda; en el sitio, la función de Supabase
const DEV_LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
async function webImageSearch(q,count){
  if(DEV_LOCAL){
    const r=await fetch("/dev/image-search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({q,count:count||30})});
    if(!r.ok){ webImg="off"; throw new Error("dev"); }
    webImg="ok";
    return ((await r.json()).results||[]).map(x=>({ url:x.url, thumb:x.thumb, title:x.title||"", page:x.page||"", w:0, h:0, author:x.source||"", license:"", web:true, text:[x.title,x.source,x.page].join(" ") }));
  }
  if(webImg==="off"||typeof supa==="undefined"||!supa) throw new Error("web-off");
  if(!session) throw new Error("web-auth");
  const {data,error}=await supa.functions.invoke("image-search",{body:{q,count:count||30}});
  if(error){ const st=error.context?.status; if(!st||st===404||st===503) webImg="off"; throw new Error("web "+(st||"")); }   // sin estado = la función no existe (falla de red/CORS)
  webImg="ok";
  return (data?.results||[]).map(r=>({ url:r.url, thumb:r.thumb, title:r.title||"", page:r.page||"", w:r.w||0, h:r.h||0,
    author:r.source||"", license:"", web:true, text:[r.title,r.source,r.page].join(" ") }))
    .filter(r=>!r.w||r.w>=700);
}
// busca en la web y, si no está disponible, en Commons
async function imageSearch(q,count,prefer){
  if(prefer!=="commons"){ try{ return await webImageSearch(q,count); }catch(e){} }
  return commonsSearch(q,count);
}
// copia una foto de la web al almacenamiento propio (los enlaces externos suelen romperse)
async function saveWebImage(url){
  if(DEV_LOCAL){   // descarga vía el servidor local y sube con tu sesión (igual que una foto subida a mano)
    const r=await fetch("/dev/image?url="+encodeURIComponent(url)); if(!r.ok) throw new Error("save");
    const up=await uploadImage(await r.blob()); if(!up) throw new Error("upload"); return up;
  }
  const {data,error}=await supa.functions.invoke("image-search",{body:{action:"save",url}});
  if(error||!data?.url) throw new Error("save");
  return data.url;
}
// resultados elegidos → URLs finales (las de la web se copian; las de Commons se enlazan)
async function finalizeImages(results){
  const out=[]; let failed=0;
  for(const r of results){ if(!r) continue;
    if(r.web){ try{ out.push(await saveWebImage(r.url)); }catch(e){ failed++; } }
    else out.push(r.url);
  }
  if(failed) toast(failed+" fotos no se pudieron copiar (el sitio las bloquea)");
  return out;
}
async function wikiLookup(q){
  const lang=(window.__i18n&&window.__i18n.lang==="en")?"en":"es";
  for(const l of [lang, lang==="es"?"en":"es"]){
    try{
      const sr=await (await fetch("https://"+l+".wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=5&srsearch="+encodeURIComponent(q))).json();
      const hits=sr.query?.search||[]; if(!hits.length) continue;
      const sum=await (await fetch("https://"+l+".wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(hits[0].title.replace(/ /g,"_")))).json();
      return { lang:l, sum, others:hits.slice(1).map(h=>h.title) };
    }catch(e){}
  }
  return null;
}
// crédito de una foto de Commons a partir de su URL (se consulta una vez y se recuerda)
const creditCache=new Map();
function commonsFileFromUrl(u){ const m=String(u||"").match(/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/]+)/); return m?decodeURIComponent(m[1]):null; }
async function commonsCredit(u){
  const f=commonsFileFromUrl(u); if(!f) return null;
  if(creditCache.has(f)) return creditCache.get(f);
  const p=(async()=>{ try{
    const j=await (await fetch(COMMONS+"?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata|url&titles="+encodeURIComponent("File:"+f))).json();
    const ii=(Object.values(j.query?.pages||{})[0]?.imageinfo||[])[0]||{}, md=ii.extmetadata||{};
    return { author:stripTags(md.Artist?.value).slice(0,80)||"Autor desconocido", license:stripTags(md.LicenseShortName?.value)||"Licencia libre", page:ii.descriptionurl||("https://commons.wikimedia.org/wiki/File:"+encodeURIComponent(f)) };
  }catch(e){ return null; } })();
  creditCache.set(f,p); return p;
}
async function showCredit(el,url){
  if(!el) return; el.textContent=""; const c=await commonsCredit(url); if(!c) return;
  el.innerHTML=`Foto: ${esc(c.author)} · ${esc(c.license)} · <a href="${esc(c.page)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons ↗</a>`;
}
let rx={mode:"browse",target:null,results:[],picked:new Set(),q:"",src:"web"};
function rxSetSrc(src){ rx.src=src; $("#rxSrcWeb").setAttribute("aria-pressed",String(src==="web")); $("#rxSrcCm").setAttribute("aria-pressed",String(src==="commons")); if(rx.q) rxSearch(rx.q); }
// target: {kind:"car", id} | {kind:"spec", index}
function openResearch(q,target){
  rx={mode:target?"pick":"browse",target:target||null,results:[],picked:new Set(),q:q||"",src:webImg==="off"?"commons":"web"};
  $("#rxSrcWeb").setAttribute("aria-pressed",String(rx.src==="web")); $("#rxSrcCm").setAttribute("aria-pressed",String(rx.src==="commons"));
  const el=$("#rx"); el.hidden=false; document.body.classList.add("rx-open");
  $("#rxIn").value=q||"";
  const tg=$("#rxTarget");
  if(target){ tg.hidden=false; tg.innerHTML=`Elige fotos para <b>${esc(rxTargetLabel())}</b>`; } else tg.hidden=true;
  rxTab("ph"); if(q) rxSearch(q); else { $("#rxPh").innerHTML='<p class="rx-empty">Escribe un coche para buscar fotos e historia.</p>'; $("#rxWk").innerHTML=""; }
  setTimeout(()=>$("#rxIn").focus(),0);
}
function closeResearch(){ const el=$("#rx"); if(el&&!el.hidden){ el.hidden=true; document.body.classList.remove("rx-open"); } }
function rxTargetLabel(){
  const t=rx.target; if(!t) return "";
  if(t.kind==="car"){ const c=cars.find(x=>x.id===t.id); if(!c) return ""; const sp=t.spec!=null?c.specs[t.spec]:null;
    return ((c.brand||"")+" "+(c.name||"")).trim()+(sp?[sp.color,sp.details].filter(Boolean).map(x=>" · "+x).join(""):""); }
  const sp=editSpecs[t.index]; return ((($("#f-brand")?.value||"")+" "+($("#f-name")?.value||"")).trim()+(sp&&sp.color?" · "+sp.color:""))||"esta versión";
}
function rxTab(t){
  $("#rxTabPh").setAttribute("aria-selected",String(t==="ph")); $("#rxTabWk").setAttribute("aria-selected",String(t==="wk"));
  $("#rxPh").hidden=t!=="ph"; $("#rxWk").hidden=t!=="wk";
}
async function rxSearch(q){
  q=(q||"").trim(); if(!q) return; rx.q=q; rx.picked.clear(); rxFoot();
  const ph=$("#rxPh"), wk=$("#rxWk");
  ph.innerHTML='<div class="rx-grid">'+'<div class="rx-skel skel"></div>'.repeat(6)+'</div>';
  wk.innerHTML='<div class="skel" style="height:220px"></div>';
  const note=$("#rxSrcNote"); note.textContent="";
  (rx.src==="web"?webImageSearch(q,40).catch(e=>{ note.textContent=webImg==="off"?"Búsqueda web no activada: mostrando Commons":(!session?"Inicia sesión para buscar en la web: mostrando Commons":"La búsqueda web falló: mostrando Commons"); return commonsSearch(q,30); }):commonsSearch(q,30)).then(res=>{
    rx.results=res;
    ph.innerHTML=res.length?`<div class="rx-grid">${res.map((r,i)=>`<figure class="rx-item" data-i="${i}">
        <button type="button" class="rx-img" onclick="${rx.mode==="pick"?`rxPick(${i})`:`stBig('${esc(r.url)}')`}" aria-pressed="false"><img src="${esc(r.thumb)}" alt="${esc(r.title.replace(/^File:/,""))}" loading="lazy"></button>
        <figcaption>${esc(r.author)}${r.license?" · "+esc(r.license):""} · <a href="${esc(r.page)}" target="_blank" rel="noopener noreferrer">ver ↗</a></figcaption></figure>`).join("")}</div>`
      :'<p class="rx-empty">No encontramos fotos con esa búsqueda. Prueba solo con marca y modelo.</p>';
  }).catch(()=>{ ph.innerHTML='<p class="rx-empty">No se pudo conectar con Wikimedia Commons.</p>'; });
  wikiLookup(q).then(w=>{
    if(!w||!w.sum||w.sum.type==="disambiguation"&&!w.sum.extract){ wk.innerHTML='<p class="rx-empty">Sin artículo en Wikipedia para esta búsqueda.</p>'; return; }
    const sm=w.sum;
    wk.innerHTML=`<article class="rx-wiki">
      ${sm.originalimage||sm.thumbnail?`<img src="${esc((sm.thumbnail||sm.originalimage).source)}" alt="" loading="lazy">`:""}
      <h3>${esc(sm.title||"")}</h3>${sm.description?`<div class="rx-desc">${esc(sm.description)}</div>`:""}
      <p>${esc(sm.extract||"")}</p>
      <a class="btn sm" href="${esc(sm.content_urls?.desktop?.page||"#")}" target="_blank" rel="noopener noreferrer">Leer en Wikipedia ↗</a>
      ${w.others.length?`<div class="rx-more"><span>Otros artículos</span>${w.others.map(t=>`<button type="button" onclick="rxSearch('${esc(t).replace(/'/g,"")}');rxTab('wk')">${esc(t)}</button>`).join("")}</div>`:""}
    </article>`;
  });
}
function rxPick(i){
  if(rx.picked.has(i)) rx.picked.delete(i); else rx.picked.add(i);
  const b=document.querySelector(`.rx-item[data-i="${i}"] .rx-img`); if(b) b.setAttribute("aria-pressed",String(rx.picked.has(i)));
  rxFoot();
}
function rxFoot(){ const f=$("#rxFoot"); if(!f) return; f.hidden=rx.mode!=="pick"||!rx.picked.size; $("#rxCount").textContent=rx.picked.size+(rx.picked.size===1?" foto elegida":" fotos elegidas"); }
async function rxApply(){
  const picked=[...rx.picked].map(i=>rx.results[i]).filter(Boolean); if(!picked.length) return;
  const btn=$("#rxAdd"); btn.disabled=true; btn.textContent="Guardando fotos…";
  const urls=await finalizeImages(picked);
  btn.disabled=false; btn.textContent="Agregar fotos";
  if(!urls.length) return;
  const t=rx.target;
  if(t&&t.kind==="spec"){
    const sp=editSpecs[t.index]; if(!sp) return;
    sp.images=sp.images||[]; urls.forEach(u=>{ if(!sp.images.includes(u)) sp.images.push(u); });
    if(!editCoverImg) editCoverImg=sp.images[0];
    renderSpecs(); closeResearch(); toast(urls.length+" fotos agregadas a la versión"); return;
  }
  if(t&&t.kind==="car"){
    const c=cars.find(x=>x.id===t.id); if(!c) return;
    c.specs=c.specs||[];
    let sp=(t.spec!=null?c.specs[t.spec]:null)||c.specs.find(s=>(s.images||[]).includes(c.image))||c.specs[0];
    if(!sp){ sp={id:uid(),title:"",details:"",color:c.color||"",images:[],rare:false,story:"",storyTitle:""}; c.specs.push(sp); }
    sp.images=sp.images||[]; urls.forEach(u=>{ if(!sp.images.includes(u)) sp.images.push(u); });
    if(!c.image) c.image=sp.images[0];
    saveAll(); upsertCatalog(c);   // también enriquece el catálogo para toda la comunidad
    closeResearch(); renderGarage(); openDetail(c.id); toast(urls.length+" fotos agregadas");
  }
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!$("#rx").hidden){ e.stopPropagation(); closeResearch(); } },true);
/* ---------- Fotos por versión: perfil, búsqueda y coincidencia ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const isCommons=u=>/(?:upload|thumb)\.wikimedia\.org\//.test(String(u||""));
const commonsThumb=u=>String(u).includes("/thumb/")?String(u).replace(/\/\d+px-/,"/500px-"):u;
const COLOR_STOP=new Set(["over","with","and","the","con","sobre","del","las","los","leather","interior","piel","paint","pintura","color","metallic","metalizado","pearl","crema"]);
// qué hace única a una versión: su color y su número de chasis / VIN (en título o notas)
function versionProfile(brand,name,year,v){
  v=v||{};
  const color=String(v.color||"").trim();
  const colorWords=fzNorm(color).split(" ").filter(w=>w.length>2&&!COLOR_STOP.has(w)).slice(0,2);
  const nameWords=new Set(fzNorm((brand||"")+" "+(name||"")+" "+(v.title||"")).split(" "));
  const chassis=[...new Set((String((v.title||"")+" "+(v.details||"")).match(/#?\b[A-Za-z0-9-]*\d[A-Za-z0-9-]*\b/g)||[])
    .map(t=>t.replace(/^#/,"").toLowerCase()).filter(t=>t.length>=3&&t!==String(year||"")&&!nameWords.has(t)))].slice(0,2);
  const base=((brand||"")+" "+(name||"")).trim();
  const queries=[...new Set([chassis.length?base+" "+chassis[0]:"", colorWords.length?base+" "+color:"", base].filter(Boolean))];
  return { specific:!!(colorWords.length||chassis.length), colorWords, chassis, queries, base,
    label:[color,v.details].filter(Boolean).join(" · ") };
}
// ¿la foto es de esta versión? específica: debe mencionar el chasis (o el color); genérica: marca y modelo
// fotos de reuniones o eventos (aparece el coche entre otros): nunca se preseleccionan
const EVENT_WORDS=["meet","show","event","festival","lineup","line up","cars and coffee","cars coffee","gathering","expo","salon","exhibition","track day","trackday","parade","parking","auto show","motor show","concentracion","exposicion","evento","reunion","desfile"];
function versionMatch(text,brand,name,p){
  const t=fzNorm(text);
  if(EVENT_WORDS.some(w=>(" "+t+" ").includes(" "+w+" "))) return false;
  if(p.chassis.length) return p.chassis.some(c=>t.includes(fzNorm(c)));
  if(p.colorWords.length) return p.colorWords.every(w=>t.includes(w))&&likelyMatch(text,{brand,name});
  return likelyMatch(text,{brand,name});
}
async function versionSearch(brand,name,p,exclude){
  const seen=new Set(exclude||[]), out=[];
  for(const q of p.queries){
    let res=[]; try{ res=await imageSearch(q,24); }catch(e){}
    res.forEach(r=>{ if(!seen.has(r.url)){ seen.add(r.url); out.push({...r,match:versionMatch(r.text,brand,name,p)}); } });
    if(out.filter(r=>r.match).length>=6) break;
    await sleep(200);
  }
  return out.sort((a,b)=>(b.match?1:0)-(a.match?1:0));
}
// texto descriptivo de una foto de Commons ya guardada (para revisar si corresponde a la versión)
async function commonsText(u){
  const f=commonsFileFromUrl(u); if(!f) return "";
  try{ const j=await (await fetch(COMMONS+"?action=query&format=json&origin=*&prop=imageinfo&iiprop=extmetadata&titles="+encodeURIComponent("File:"+f))).json();
    const md=((Object.values(j.query?.pages||{})[0]?.imageinfo||[])[0]||{}).extmetadata||{};
    return [f,stripTags(md.ImageDescription?.value),stripTags(md.ObjectName?.value),String(md.Categories?.value||"").replace(/\|/g," ")].join(" ");
  }catch(e){ return f; }
}
/* ---------- Admin: completar fotos del catálogo (por versión) ---------- */
let enr={rows:[],stop:false,running:false};
function catPhotos(e){ const set=new Set(); if(e.image) set.add(e.image); catVariants(e).forEach(v=>(v.images||[]).forEach(u=>u&&set.add(u))); return [...set]; }
// una foto es "probable" si su texto menciona la marca y todas las palabras del modelo
function likelyMatch(text,e){
  const t=fzNorm(text), brand=fzNorm(e.brand), words=fzNorm(e.name).split(" ").filter(w=>w.length>1);
  return (!brand||t.includes(brand.split(" ")[0]))&&words.every(w=>t.includes(w));
}
async function openEnrich(){
  if(!adminUnlocked){ toast("Solo las cuentas administradoras pueden usar este modo"); return; }
  if(enr.running) { $("#enrichScrim").classList.add("show"); return; }
  $("#enrichModal").innerHTML=`<div class="mh"><h3>Completar fotos del catálogo</h3><button class="iconbtn" onclick="enr.stop=true;closeAll()">×</button></div>
    <div class="mb">
      <p class="enr-lead">Cada versión se trata por separado. Se busca en la web (o en Commons si la búsqueda web no está activada). Si tiene color o número de chasis, solo se preseleccionan fotos que los mencionen y nunca fotos de eventos; si es una versión única o un concept, sirven las fotos generales del modelo. Las fotos de Commons que ya están en una versión y no le corresponden aparecen marcadas para quitar.</p>
      <div class="enr-status" id="enrStatus">Cargando el catálogo…</div>
      <div id="enrList" class="enr-list"></div>
    </div>
    <div class="mf"><button class="btn ghost" onclick="enr.stop=true">Detener búsqueda</button><button class="btn primary" onclick="saveAllEnrich()">Guardar cambios marcados</button></div>`;
  $("#enrichScrim").classList.add("show");
  qsCat=null; catIndexP=null;                       // catálogo fresco
  const cat=await loadCatalogIndex();
  // una entrada por versión que tenga 0–1 fotos propias o fotos de Commons por revisar
  const need=[];
  cat.forEach(e=>{
    const vars=Array.isArray(e.variants)&&e.variants.length?e.variants:[{color:"",title:"",details:"",image:e.image,images:e.image?[e.image]:[]}];
    vars.forEach((v,vi)=>{
      const imgs=(Array.isArray(v.images)&&v.images.length?v.images:(v.image?[v.image]:[])).filter(Boolean);
      const own=imgs.filter(u=>!isCommons(u)), wiki=imgs.filter(isCommons);
      const prof=versionProfile(e.brand,e.name,e.year,v);
      if(own.length+wiki.length<=1||(wiki.length&&prof.specific)) need.push({e,vi,v,own,wiki,prof});
    });
  });
  enr={rows:[],stop:false,running:true};
  const st=$("#enrStatus");
  if(!need.length){ st.textContent="Todas las versiones del catálogo tienen fotos suficientes."; enr.running=false; return; }
  for(let i=0;i<need.length&&i<40;i++){
    if(enr.stop) break;
    const n=need[i]; st.textContent=`Revisando ${i+1} de ${Math.min(need.length,40)}…`;
    // fotos de Commons ya guardadas: se conservan si corresponden a la versión
    const existing=[];
    for(const u of n.wiki){ const txt=await commonsText(u); existing.push({url:u,thumb:commonsThumb(u),keep:!n.prof.specific||versionMatch(txt,n.e.brand,n.e.name,n.prof)}); }
    let cands=[];
    if(n.own.length+existing.filter(x=>x.keep).length<=1){
      try{ cands=(await versionSearch(n.e.brand,n.e.name,n.prof,new Set([...n.own,...n.wiki]))).slice(0,6); }catch(err){}
    }
    const row={...n,existing,cands,picked:new Set(cands.map((c,k)=>c.match?k:-1).filter(k=>k>=0)),saved:false};
    enr.rows.push(row); renderEnrichRow(enr.rows.length-1);
    await sleep(300);                                // con calma: no saturar la API de Wikimedia
  }
  enr.running=false;
  st.textContent=enr.stop?"Búsqueda detenida.":`Listo: ${enr.rows.length} versiones revisadas.`;
}
function enrChanges(r){ return r.picked.size+r.existing.filter(x=>!x.keep).length; }
function renderEnrichRow(i){
  const r=enr.rows[i], list=$("#enrList"); if(!list) return;
  const removing=r.existing.filter(x=>!x.keep).length, noMatch=r.prof.specific&&r.cands.length&&!r.cands.some(c=>c.match);
  const html=`<div class="enr-row${r.saved?" saved":""}" id="enr-${i}">
    <div class="enr-car"><span class="enr-ph">${r.own[0]?`<img src="${esc(r.own[0])}" alt="" loading="lazy">`:""}</span>
      <span><b>${esc((r.e.brand||"")+" "+(r.e.name||""))}</b>
        <small>${esc(String(r.e.year||""))}${r.prof.label?" · "+esc(r.prof.label):""}</small>
        <em class="enr-kind${r.prof.specific?" sp":""}">${r.prof.specific?"Ejemplar específico":"Versión general / única"}</em></span></div>
    <div class="enr-cands">
      ${r.existing.length?`<div class="enr-grp"><span>Ya guardadas de Commons${removing?` · se quitarán ${removing}`:""}</span><div class="enr-thumbs">${r.existing.map((x,k)=>`<button type="button" class="enr-c keep" aria-pressed="${x.keep}" title="${x.keep?"Se conserva":"Se quitará: no es de este ejemplar"}" onclick="toggleKeep(${i},${k})"><img src="${esc(x.thumb)}" alt="" loading="lazy"></button>`).join("")}</div></div>`:""}
      ${r.cands.length?`<div class="enr-grp"><span>Sugeridas${noMatch?" · ninguna menciona este color o chasis, elige solo si estás seguro":""}</span><div class="enr-thumbs">${r.cands.map((c,k)=>`<button type="button" class="enr-c" aria-pressed="${r.picked.has(k)}" title="${esc(c.author)}${c.license?" · "+esc(c.license):""}" onclick="toggleEnrich(${i},${k})"><img src="${esc(c.thumb)}" alt="" loading="lazy"></button>`).join("")}</div></div>`:(r.existing.length?"":'<span class="enr-none">Sin resultados en Commons</span>')}
    </div>
    <div class="enr-act">${r.saved?'<span class="enr-ok">Guardado</span>':(enrChanges(r)?`<button class="btn sm" onclick="saveEnrich(${i})">Guardar</button>`:"")}</div>
  </div>`;
  const old=document.getElementById("enr-"+i); if(old) old.outerHTML=html; else list.insertAdjacentHTML("beforeend",html);
}
function toggleEnrich(i,k){ const r=enr.rows[i]; if(!r||r.saved) return; r.picked.has(k)?r.picked.delete(k):r.picked.add(k); renderEnrichRow(i); }
function toggleKeep(i,k){ const r=enr.rows[i]; if(!r||r.saved) return; r.existing[k].keep=!r.existing[k].keep; renderEnrichRow(i); }
async function saveEnrich(i){
  const r=enr.rows[i]; if(!r||r.saved||!enrChanges(r)) return false;
  const drop=new Set(r.existing.filter(x=>!x.keep).map(x=>x.url));
  try{
    const add=await finalizeImages([...r.picked].map(k=>r.cands[k]).filter(Boolean));
    const {data,error:e1}=await supa.from("catalog").select("variants,image").eq("key",r.e.key).maybeSingle(); if(e1) throw e1;
    let variants=Array.isArray(data?.variants)?data.variants:[];
    if(!variants.length) variants=[{color:"",title:"",details:"",image:data?.image||"",images:data?.image?[data.image]:[]}];
    const v=variants[r.vi]; if(!v) throw new Error("versión no encontrada");
    let imgs=(Array.isArray(v.images)&&v.images.length?v.images:(v.image?[v.image]:[])).filter(u=>u&&!drop.has(u));
    add.forEach(u=>{ if(!imgs.includes(u)) imgs.push(u); });
    v.images=imgs.slice(0,12); if(!v.image||drop.has(v.image)) v.image=v.images[0]||"";
    const all=variants.flatMap(x=>x.images||[]);
    const cover=data?.image&&all.includes(data.image)?data.image:(variants[0].image||all[0]||"");
    const {error}=await supa.from("catalog").update({variants,image:cover}).eq("key",r.e.key); if(error) throw error;
    r.saved=true; renderEnrichRow(i); return true;
  }catch(err){ toast("No se pudo guardar: "+(err.message||"error")); return false; }
}
async function saveAllEnrich(){
  let n=0; for(let i=0;i<enr.rows.length;i++){ const r=enr.rows[i]; if(!r.saved&&enrChanges(r)&&await saveEnrich(i)) n++; }
  toast(n?n+" versiones actualizadas":"Nada nuevo que guardar");
  if(n){ qsCat=null; catIndexP=null; }
}
/* ---------- Buscador rápido ---------- */
let qsCat=null, qsSel=0, qsItems=[];
const QS_TABS=[["home","Inicio"],["garage","Garage"],["irl","Manejados IRL"],["activities","Actividades"],["market","Marketplace"],["battle","Spec Battle"],["rare","Rarezas"],["historia","Historia"],["discover","Descubrir"]];
const qsNorm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function openQS(){
  const q=$("#qs"); if(!q) return;
  q.hidden=false; document.body.classList.add("qs-open");
  const inp=$("#qsIn"); inp.value=""; qsRender(""); setTimeout(()=>inp.focus(),0);
  if(!qsCat) loadCatalogIndex().then(()=>{ if(!$("#qs").hidden) qsRender(inp.value); });
}
function closeQS(){ const q=$("#qs"); if(q&&!q.hidden){ q.hidden=true; document.body.classList.remove("qs-open"); } }
function qsRender(q){
  const words=qsNorm(q).trim().split(/\s+/).filter(Boolean);
  const match=t=>words.every(w=>qsNorm(t).includes(w))||(words.length&&carSimilarity(words.join(" "),"",t)>=0.78);
  const out=[];
  QS_TABS.forEach(([id,label])=>{ if(!words.length||match(label)) out.push({kind:"Sección",title:label,sub:"",img:null,run:()=>{showTab(id);scrollTo(0,0);}}); });
  if(words.length){
    cars.filter(c=>match(`${c.brand} ${c.name} ${c.year} ${categoriaDe(c)} ${(c.tags||[]).join(" ")}`)).slice(0,8)
      .forEach(c=>out.push({kind:"Tu garage",title:c.name||"Sin nombre",sub:`${c.brand||""} ${c.year||""}`,img:firstImg(c),run:()=>openDetail(c.id)}));
    (qsCat||[]).filter(e=>match(`${e.brand} ${e.name} ${e.year} ${categoriaDe(e)}`)).slice(0,10)
      .forEach(e=>out.push({kind:"Catálogo",title:e.name||"",sub:`${e.brand||""} ${e.year||""}`,img:e.image,run:()=>{mkData=[e];addFromCatalog(0);}}));
  }
  if(words.length) out.unshift({kind:"Investigar",title:"Investigar “"+q.trim()+"”",sub:"Fotos e historia sin salir de la página",img:null,run:()=>openResearch(q.trim())});
  qsItems=out.slice(0,22); qsSel=0;
  const list=$("#qsList");
  list.innerHTML=qsItems.length?qsItems.map((it,i)=>`<button class="qs-row" role="option" data-i="${i}" aria-selected="${i===0}" onclick="qsRun(${i})" onmouseenter="qsMark(${i})">
      <span class="qs-ph">${it.img?`<img src="${esc(th(it.img,80))}" alt="" loading="lazy">`:""}</span>
      <span class="qs-t">${esc(it.title)}${it.sub?`<small>${esc(it.sub)}</small>`:""}</span>
      <span class="qs-k">${it.kind}</span></button>`).join("")
    :`<div class="qs-empty">${qsCat?"Sin resultados":"Buscando en el catálogo…"}</div>`;
}
function qsMark(i){ qsSel=i; document.querySelectorAll("#qsList .qs-row").forEach((b,k)=>b.setAttribute("aria-selected",String(k===i))); }
function qsRun(i){ const it=qsItems[i]; if(!it) return; closeQS(); it.run(); }
document.addEventListener("keydown",e=>{
  const open=!$("#qs").hidden, typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||"")||document.activeElement?.isContentEditable;
  if((e.key==="k"&&(e.ctrlKey||e.metaKey))||(e.key==="/"&&!typing&&!open)){ e.preventDefault(); open?closeQS():openQS(); return; }
  if(!open) return;
  if(e.key==="Escape"){ e.preventDefault(); closeQS(); }
  else if(e.key==="ArrowDown"){ e.preventDefault(); qsMark(Math.min(qsItems.length-1,qsSel+1)); document.querySelector(`#qsList [data-i="${qsSel}"]`)?.scrollIntoView({block:"nearest"}); }
  else if(e.key==="ArrowUp"){ e.preventDefault(); qsMark(Math.max(0,qsSel-1)); document.querySelector(`#qsList [data-i="${qsSel}"]`)?.scrollIntoView({block:"nearest"}); }
  else if(e.key==="Enter"&&document.activeElement?.id==="qsIn"){ e.preventDefault(); qsRun(qsSel); }
});
document.addEventListener("input",e=>{ if(e.target&&e.target.id==="qsIn") qsRender(e.target.value); });
function renderAuthUI(){
  const el=$("#authArea"); if(!el)return;
  if(viewing){
    const fb=(session&&viewing.userId&&viewing.userId!==session.user.id)
      ? `<button class="btn sm" onclick="toggleFriend()">${viewing.isFriend?'✓ Amigo':'Agregar amigo'}</button>` : '';
    el.innerHTML=`${avatarUrl()?`<img class="av" src="${esc(avatarUrl())}" alt="">`:""}<span class="authuser">Viendo <b>@${viewing.username}</b></span>${fb}
      <button class="btn sm" onclick="goHome()">← Volver a mi garage</button>`;
    return;
  }
  if(session){
    const u=myProfile?myProfile.username:"…", pub=myProfile?myProfile.is_public:true;
    el.innerHTML=`<details class="acct">
        <summary class="btn sm">${avatarUrl()?`<img class="av" src="${esc(avatarUrl())}" alt="">`:""}<span class="authuser">@${u}</span></summary>
        <div class="acct-menu" role="menu">
          <button role="menuitem" onclick="openAvatarPicker()">Foto de perfil</button>
          <button role="menuitem" onclick="openFriends()">Amigos</button>
          <button role="menuitem" onclick="togglePublic()">${pub?"Público":"Privado"}</button>
          <button role="menuitem" onclick="copyMyLink()">Mi enlace</button>
          <button role="menuitem" onclick="doLogout()">Salir</button>
        </div>
      </details>`;
  } else {
    el.innerHTML=`<button class="btn primary sm" onclick="openAuth('login')"><span class="l-pc">Iniciar sesión</span><span class="l-m">Entrar</span></button>`;
  }
}
/* ---------- Arranque ----------
   1. Se pinta de inmediato lo que ya hay en este navegador (tu sesión, tu garage y la portada de la última vez).
   2. La nube llega por detrás; solo se vuelve a dibujar si algo cambió.
   loadSeq descarta lo que llegue tarde si mientras tanto abriste otro garage. */
let loadSeq=0, booted=false;
function storedSession(){
  try{ const o=JSON.parse(localStorage.getItem("sb-"+new URL(SUPABASE_URL).hostname.split(".")[0]+"-auth-token")||"null"); return o&&o.user&&o.user.id?o:null; }catch(e){ return null; }
}
async function routeAndLoad(){
  const seq=++loadSeq;
  idle(loadAppSettings);
  const rm=location.hash.match(/^#rare\/([0-9a-f-]{20,})\/([A-Za-z0-9_-]+)\/(\d+)$/i);
  const m=location.hash.match(/^#\/?u\/(.+)$/i);
  if(m && supa){ booted=true; return openUserGarage(decodeURIComponent(m[1])); }
  viewing=null; readOnly=false; cloudPending=false; cloudDirty=false; cloudBase=null;
  const stored=supa?storedSession():null;
  let painted=false;
  if(stored){
    const c=await kv.get("garage:"+stored.user.id); if(seq!==loadSeq) return;
    session=stored;
    if(c&&c.data){
      const d=JSON.parse(c.data);
      // coches muy viejos sin id: se espera a la nube, porque sin id no se puede saber cuál es cuál al mezclar
      if([...(d.cars||[]),...(d.irlCars||[])].every(x=>x&&x.id)){
        myProfile=c.profile||null; cloudBase=c.data; cloudCount=nCars(d); cloudPending=true;
        loadFromBlob(d); applyAfterLoad(); painted=true;
      }
    }
    if(!painted&&$("#tab-home")?.style.display!=="none") renderHome();   // primera vez con sesión en este navegador: la portada no espera al garage
  } else { session=null; myProfile=null; await loadAll(); applyAfterLoad(); painted=true; }
  if(/^#reto\/[a-z0-9]{5}$/i.test(location.hash)){ currentAct="sala"; showTab("activities"); }   // invitación a una sala de retos
  if(location.hash==="#capturar"||/^#calle(\/|$)/.test(location.hash)) showTab("calle");   // enlace directo a Precio de Calle o a un mercado
  booted=true;
  if(supa){ try{ const {data}=await supa.auth.getSession(); if(seq!==loadSeq) return; session=data.session||null; }catch(e){ if(!navigator.onLine&&stored) session=stored; else session=null; } }
  if(session){
    if(!stored||stored.user.id!==session.user.id) painted=false;
    const r=await loadMyGarage(painted,seq); if(seq!==loadSeq) return;
    if(r!=="igual") applyAfterLoad(); else setTimeout(autoTagGarage,0);
    if(!myProfile&&r!=="sin-red"&&!enlaceClave) promptUsername();
    idle(()=>aligerarGarage().catch(()=>0).then(aligerarHistorias).catch(()=>{}),6000);
  } else if(stored){ cloudPending=false; myProfile=null; await loadAll(); applyAfterLoad(); }   // la sesión ya no era válida
  if(rm){ showTab("rare"); openRareFromLink(rm[1],rm[2],Number(rm[3])); }
  idle(()=>loadSharedCats().then(()=>{ if(garageVisible()) renderTagFilters(); }));   // categorías que crearon otros usuarios
}
/* Botón "Guardar en Precio de Calle": la pestaña de Facebook / Mercado Libre que abrió esta
   ventana nos manda los autos que leyó. Solo se acepta de esa pestaña (window.opener). */
window.pcCaptura=null;
if(location.hash==="#capturar"){
  window.addEventListener("message",function(e){
    if(!window.opener||e.source!==window.opener) return;
    var d=e.data; if(!d||d.type!=="pc-captura"||!Array.isArray(d.items)) return;
    /* modo grupo: tandas que se guardan solas; se confirma cada una al guardarse (o se avisa por qué no) */
    if(d.mode==="grupo"){ (window.pcGrupoCola=window.pcGrupoCola||[]).push({d:d,src:e.source,origin:e.origin}); if(window.PrecioCalle&&PrecioCalle.saveGrupo) PrecioCalle.saveGrupo(); return; }
    try{ e.source.postMessage("pc-captura-recibida",e.origin); }catch(err){}
    if(window.pcCaptura) return;   // el botón reenvía hasta recibir confirmación
    window.pcCaptura=Object.assign({},d,{origin:e.origin});
    if(window.PrecioCalle&&PrecioCalle.openCaptura) PrecioCalle.openCaptura();
  });
}
// painted: ya se está viendo la copia local. Devuelve "igual" si no hay nada nuevo que dibujar.
async function loadMyGarage(painted,seq){
  const uid=session.user.id, stale=()=>seq!==undefined&&seq!==loadSeq, profBefore=JSON.stringify(myProfile);
  if(!painted) myProfile=null;
  const profP=supa.from("profiles").select("*").eq("user_id",uid).maybeSingle().then(r=>{ if(!r.error&&!stale()) myProfile=r.data||null; return !r.error; },()=>false);
  // lee el garage de la nube con reintentos; un error NO se confunde con "usuario nuevo"
  let res=null;
  for(let i=0;i<3&&!res;i++){
    try{ const r=await supa.from("garages").select("data").eq("user_id",uid).maybeSingle(); if(!r.error) res={row:r.data}; }catch(e){}
    if(!res) await new Promise(ok=>setTimeout(ok,900*(i+1)));
    if(stale()) return "igual";
  }
  const profOk=await profP; if(stale()) return "igual";
  cloudLocked=!res;
  if(!res){
    // sin conexión con la nube: se muestra la copia local, pero no se guarda nada en la nube
    cloudPending=false;
    if(!painted){ cloudCount=0; loadFromBlob(localBlob()||{}); }
    setTimeout(()=>toast("No se pudo cargar tu garage de la nube. Recarga la página; no se guardará nada mientras tanto."),600);
    return "sin-red";
  }
  const cloud=res.row?res.row.data:null, cloudStr=JSON.stringify(cloud);
  if(painted&&nCars(cloud)>0){
    const profSame=JSON.stringify(myProfile)===profBefore, dirty=cloudDirty, base=cloudBase, same=cloudStr===base;
    cloudPending=false; cloudDirty=false; cloudBase=null; cloudCount=nCars(cloud);
    if(dirty){   // editaste mientras llegaba la nube
      if(!same) loadFromBlob(mergeGarage(JSON.parse(base),JSON.parse(JSON.stringify(garageBlob())),cloud));
      await saveAll(); idle(()=>seedCatalog(false)); return same&&profSame?"igual":"nuevo";
    }
    if(!same) loadFromBlob(cloud);
    if(!same||!profSame) cacheGarage(cloudStr);
    idle(()=>seedCatalog(false));
    return same&&profSame?"igual":"nuevo";
  }
  cloudPending=false; cloudDirty=false; cloudBase=null; cloudCount=nCars(cloud);
  const local=localBlob(), backup=localBackup();
  const copy=nCars(local)>0?{data:local,when:null}:(backup&&nCars(backup.data)>0?{data:backup.data,when:backup.savedAt}:null);
  if(cloudCount>0){ loadFromBlob(cloud); cacheGarage(cloudStr); }
  else if(copy && confirm(`Tu garage en la nube está vacío, pero este navegador tiene una copia con ${(copy.data.cars||[]).length} coches${copy.when?" (guardada el "+new Date(copy.when).toLocaleString()+")":""}.\n\n¿Restaurarla en tu cuenta?`)){
    loadFromBlob(copy.data); cloudCount=0; await saveAll(); setTimeout(()=>toast("Garage restaurado"),400);
  }
  else if(!res.row){ await loadAll(); await saveAll(); }   // primera vez de verdad (no existe garage en la nube)
  else { loadFromBlob(cloud); cacheGarage(cloudStr); }
  idle(()=>seedCatalog(!res.row));   // publica en el marketplace lo que falte
  return profOk?"nuevo":"sin-red";
}
async function openUserGarage(username){
  readOnly=true; viewing={username}; cloudPending=false; const seq=loadSeq;
  loadFromBlob({}); showTab("garage"); $("#count").textContent=""; $("#collectorHead").innerHTML="";
  $("#garageView").innerHTML=`<p class="rx-empty" role="status">Abriendo la colección de @${esc(username)}…</p>`;
  if(supa&&!session){ try{ const {data}=await supa.auth.getSession(); session=data.session||null; }catch(e){} }
  let prof=null;
  try{ const {data}=await supa.from("profiles").select("*").ilike("username",username).maybeSingle(); prof=data||null; }catch(e){}
  if(seq!==loadSeq) return;
  if(!prof){ applyAfterLoad(); toast("Ese garage no existe o es privado"); return; }
  viewing.username=prof.username; viewing.userId=prof.user_id;
  const amigo=session&&prof.user_id!==session.user.id?isFollowing(prof.user_id).catch(()=>false):null;   // al mismo tiempo que su garage
  let cloud=null;
  try{ const {data}=await supa.from("garages").select("data").eq("user_id",prof.user_id).maybeSingle(); cloud=data?data.data:null; }catch(e){}
  if(amigo!==null){ const f=await amigo; if(seq===loadSeq) viewing.isFriend=f; }
  if(seq!==loadSeq) return;
  loadFromBlob(cloud||{});
  applyAfterLoad();
  showTab("garage");
}
function goHome(){ location.hash=""; viewing=null; readOnly=false; routeAndLoad(); }
/* ---- auth ---- */
const AUTH_ERR={invalid_credentials:"Correo o contraseña incorrectos.",email_not_confirmed:"Falta confirmar tu correo: abre el enlace que te mandamos.",
  user_already_exists:"Ese correo ya tiene cuenta. Inicia sesión.",email_exists:"Ese correo ya tiene cuenta. Inicia sesión.",
  weak_password:"Esa contraseña es muy débil. Prueba con una más larga.",same_password:"Esa ya era tu contraseña. Escribe una distinta.",
  over_email_send_rate_limit:"Se mandaron demasiados correos. Intenta más tarde.",over_request_rate_limit:"Demasiados intentos. Espera unos minutos.",
  validation_failed:"Revisa que el correo esté bien escrito.",email_address_invalid:"Revisa que el correo esté bien escrito.",
  email_address_not_authorized:"No pudimos mandar el correo. Intenta más tarde.",session_not_found:"El enlace ya caducó. Pide uno nuevo."};
const authErr=e=>AUTH_ERR[e.code]||(e.name==="AuthSessionMissingError"?AUTH_ERR.session_not_found:e.name==="AuthRetryableFetchError"?"Error de conexión.":e.message);
function authForm(titulo,campos,boton,accion,pie,aviso){
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>${titulo}</h3><button class="iconbtn" onclick="dismissTop()" aria-label="Cerrar">×</button></div>
    <form class="mb" onsubmit="event.preventDefault();${accion}">
      ${campos}
      <div id="au-msg" role="status" style="font-size:13px;color:var(--ink-dim)">${aviso||""}</div>
      <button class="btn primary" id="au-ok">${boton}</button>
      ${pie?`<div style="text-align:center;font-size:13px;color:var(--ink-faint)">${pie}</div>`:""}
    </form>`;
  $("#promptScrim").classList.add("show");
}
const auCorreo=v=>`<div class="field"><label for="au-email">Correo</label><input id="au-email" type="email" autocomplete="email" placeholder="tu@correo.com" value="${esc(v||"")}"></div>`;
const auClave=(nueva,t)=>`<div class="field"><label for="au-pass">${t||"Contraseña"}</label><input id="au-pass" type="password" autocomplete="${nueva?"new":"current"}-password" placeholder="mínimo 6 caracteres"></div>`;
function openAuth(mode,aviso){
  const correo=$("#au-email")?.value.trim();   // al cambiar de formulario no se vuelve a escribir
  if(mode==="olvido") return authForm("Recuperar contraseña",auCorreo(correo),"Mandar enlace","doOlvido()",`<a href="#" onclick="openAuth('login');return false">Volver a iniciar sesión</a>`,aviso||"Te mandamos un enlace para poner una contraseña nueva.");
  const signup=mode==="signup";
  authForm(signup?"Crear cuenta":"Iniciar sesión",auCorreo(correo)+auClave(signup),signup?"Crear cuenta":"Entrar",`doAuth(${signup})`,
    signup?`¿Ya tienes cuenta? <a href="#" onclick="openAuth('login');return false">Inicia sesión</a>`
          :`<a href="#" onclick="openAuth('olvido');return false">¿Olvidaste tu contraseña?</a><br><br>¿No tienes cuenta? <a href="#" onclick="openAuth('signup');return false">Crea una</a>`,aviso);
}
async function doAuth(signup){
  const email=$("#au-email").value.trim(), pass=$("#au-pass").value, msg=$("#au-msg"), ok=$("#au-ok");
  if(!email||!pass){ msg.textContent="Escribe correo y contraseña."; return; }
  msg.textContent="Conectando…"; ok.disabled=true;
  try{
    const res = signup ? await supa.auth.signUp({email,password:pass})
                       : await supa.auth.signInWithPassword({email,password:pass});
    if(res.error){ msg.textContent=authErr(res.error); return; }
    if(signup && !res.data.session){ msg.innerHTML="✓ Cuenta creada. Revisa tu correo, confirma el enlace y luego inicia sesión."; return; }
    closeAll(); await routeAndLoad(); toast("¡Bienvenido!");
  }catch(e){ msg.textContent="Error de conexión."; }
  finally{ ok.disabled=false; }
}
/* ---- recuperar contraseña: se pide el enlace, el correo regresa aquí con type=recovery y se pone la nueva ---- */
async function doOlvido(){
  const email=$("#au-email").value.trim(), msg=$("#au-msg"), ok=$("#au-ok");
  if(!email){ msg.textContent="Escribe tu correo."; return; }
  msg.textContent="Conectando…"; ok.disabled=true;
  try{
    const {error}=await supa.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    if(error){ msg.textContent=authErr(error); ok.disabled=false; return; }
    msg.textContent="✓ Si ese correo tiene cuenta, te llegará un enlace. Revisa también spam.";   // el botón queda apagado: otro clic gastaría otro correo
  }catch(e){ msg.textContent="Error de conexión."; ok.disabled=false; }
}
function revisarEnlace(){
  if(enlaceMalo){ enlaceMalo=false; history.replaceState(null,"",location.pathname); return openAuth("login","Ese enlace ya caducó o ya se usó. Inicia sesión o pide uno nuevo."); }
  if(!enlaceClave) return;
  if(!session){ enlaceClave=false; return openAuth("olvido","El enlace ya caducó. Pide uno nuevo."); }
  authForm("Contraseña nueva",auClave(true,"Contraseña nueva"),"Guardar contraseña","doClave()");
}
async function doClave(){
  const pass=$("#au-pass").value, msg=$("#au-msg"), ok=$("#au-ok");
  if(pass.length<6){ msg.textContent="Usa al menos 6 caracteres."; return; }
  msg.textContent="Guardando…"; ok.disabled=true;
  try{
    const {error}=await supa.auth.updateUser({password:pass});
    if(error){ msg.textContent=authErr(error); return; }
    enlaceClave=false; closeAll(); toast("Contraseña guardada"); if(!myProfile) promptUsername();
  }catch(e){ msg.textContent="Error de conexión."; }
  finally{ ok.disabled=false; }
}
async function doLogout(){ const u=session&&session.user.id; try{ await supa.auth.signOut(); }catch(e){} if(u) kv.del("garage:"+u); cloudPending=false; loadSeq++; session=null; myProfile=null; await loadAll(); applyAfterLoad(); toast("Sesión cerrada"); }
/* ---- onboarding: elegir usuario ---- */
function promptUsername(){
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>Elige tu nombre de usuario</h3></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:13px;margin:0">Será tu enlace público: …#u/<b id="up-prev">tu_usuario</b></p>
      <div class="field"><label>Usuario</label><input id="up-name" placeholder="felipe" oninput="document.getElementById('up-prev').textContent=(this.value.toLowerCase().replace(/[^a-z0-9_]/g,'')||'tu_usuario')"></div>
      <label style="display:flex;align-items:center;gap:8px;font-size:14px"><input type="checkbox" id="up-public" checked> Mi garage es público (otros pueden verlo)</label>
      <div id="up-msg" style="font-size:13px;color:var(--ink-dim)"></div>
      <button class="btn primary" onclick="saveUsername()">Guardar</button>
    </div>`;
  $("#promptScrim").classList.add("show");
}
async function saveUsername(){
  const name=($("#up-name").value||"").trim().toLowerCase().replace(/[^a-z0-9_]/g,""), msg=$("#up-msg");
  if(name.length<3){ msg.textContent="Mínimo 3 caracteres (letras, números, _)."; return; }
  msg.textContent="Guardando…";
  try{
    const isPub=$("#up-public").checked;
    const { error } = await supa.from("profiles").insert({user_id:session.user.id, username:name, is_public:isPub});
    if(error){ msg.textContent=/duplicate|unique/i.test(error.message)?"Ese usuario ya existe, prueba otro.":""+error.message; return; }
    myProfile={user_id:session.user.id, username:name, is_public:isPub};
    await saveAll();
    closeAll(); renderAuthUI(); toast("¡Perfil creado!");
  }catch(e){ msg.textContent="Error."; }
}
async function togglePublic(){
  if(!myProfile)return;
  const np=!myProfile.is_public;
  try{ await supa.from("profiles").update({is_public:np}).eq("user_id",session.user.id); myProfile.is_public=np; renderAuthUI(); toast(np?"Ahora tu garage es público":"Ahora tu garage es privado"); }
  catch(e){ toast("No se pudo cambiar"); }
}
function copyMyLink(){
  if(!myProfile){ toast("Primero elige tu usuario"); return; }
  const url=location.origin+location.pathname+"#u/"+myProfile.username;
  if(navigator.clipboard) navigator.clipboard.writeText(url).then(()=>toast("Enlace copiado")); else toast(url);
}
/* ---- descubrir / buscar ---- */
function openDiscover(){
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>Descubrir garages</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div class="field"><input id="dc-q" placeholder="Buscar usuario…" oninput="searchUsers(this.value)"></div>
      <div id="dc-res" style="display:flex;flex-direction:column;gap:6px"><p style="color:var(--ink-faint);font-size:13px">Escribe para buscar usuarios con garage público.</p></div>
    </div>`;
  $("#promptScrim").classList.add("show");
  setTimeout(()=>$("#dc-q")&&$("#dc-q").focus(),50);
}
let dcTimer=null;
function searchUsers(q){
  clearTimeout(dcTimer);
  dcTimer=setTimeout(async()=>{
    q=(q||"").trim(); const box=$("#dc-res"); if(!box)return;
    if(!supa){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Conéctate para buscar.</p>'; return; }
    if(q.length<2){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Escribe al menos 2 letras.</p>'; return; }
    try{
      const { data } = await supa.from("profiles").select("username,is_public").ilike("username","%"+q+"%").eq("is_public",true).limit(20);
      if(!data||!data.length){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Sin resultados públicos.</p>'; return; }
      box.innerHTML=data.map(p=>`<button class="btn" style="justify-content:flex-start" onclick="closeAll();location.hash='u/${p.username}'">@${p.username}</button>`).join("");
    }catch(e){ box.innerHTML='<p style="color:var(--accent);font-size:13px">Error al buscar.</p>'; }
  },250);
}
/* ---- DESCUBRIR (pestaña): colecciones de la comunidad con estadísticas ---- */
let discoverData=[];
async function renderDiscover(){
  const v=$("#tab-discover"); if(!v)return;
  v.innerHTML=`<div class="toolbar"><input class="ctrl grow" id="dc-tab-q" placeholder="Buscar usuario…" oninput="filterDiscover(this.value)"></div>
    <p style="color:var(--ink-dim);font-size:13px;margin:0 0 12px">Colecciones de la comunidad. Toca una para ver su garage.</p>
    <div id="dc-tab-res" class="grid"><p style="color:var(--ink-faint)">Cargando…</p></div>`;
  const box=$("#dc-tab-res");
  if(!supa){ box.innerHTML='<p style="color:var(--ink-faint)">No disponible.</p>'; return; }
  try{
    const {data:profs}=await supa.from("profiles").select("user_id,username,is_public").eq("is_public",true).limit(100);
    const list=profs||[];
    if(!list.length){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Aún no hay colecciones públicas.</p>'; return; }
    const ids=list.map(p=>p.user_id);
    let garages=[];
    try{ const {data}=await supa.from("garages").select("user_id,data").in("user_id",ids); garages=data||[]; }catch(e){}
    const gmap={}; garages.forEach(g=>gmap[g.user_id]=g.data||{});
    discoverData=list.map(p=>{
      const cars=(gmap[p.user_id]&&Array.isArray(gmap[p.user_id].cars))?gmap[p.user_id].cars:[];
      const totalVal=cars.reduce((s,c)=>s+(Number(c.price)||0),0);
      const rated=cars.map(c=>avg(c)).filter(n=>n>0);
      const avgRating=rated.length?(rated.reduce((a,b)=>a+b,0)/rated.length):0;
      const pr=gmap[p.user_id]&&gmap[p.user_id].profile;
      return {username:p.username, count:cars.length, totalVal, avgRating, img:((pr&&pr.img)||cars.map(firstImg).find(Boolean)||""), av:(pr&&pr.img)||"", car:(pr&&pr.car)||""};
    }).filter(d=>d.count>0).sort((a,b)=>b.count-a.count);
    renderDiscoverCards(discoverData);
  }catch(e){ box.innerHTML='<p style="color:var(--accent)">Error al cargar.</p>'; }
}
function renderDiscoverCards(arr){
  const box=$("#dc-tab-res"); if(!box)return;
  if(!arr.length){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Sin resultados.</p>'; return; }
  box.innerHTML=arr.map(d=>`<article class="car" style="cursor:pointer" onclick="location.hash='u/${d.username}'">
    <div class="ph">${d.img?`<img src="${esc(th(d.img,360))}" loading="lazy" decoding="async" alt="">`:`<div class="noimg"></div>`}</div>
    <div class="body">
      <div class="nm" style="display:flex;align-items:center;gap:10px">${d.av?`<img class="av av-lg" src="${esc(d.av)}" alt="">`:""}<span>@${esc(d.username)}${d.car?`<span class="dc-car" style="display:block">${esc(d.car)}</span>`:""}</span></div>
      <div class="meta" style="display:flex;flex-direction:column;gap:3px;margin-top:6px;font-size:13px">
        <span>${d.count} coche(s)</span>
        <span>${d.totalVal?("$"+d.totalVal.toLocaleString("en-US")):"—"}</span>
        <span>★ ${d.avgRating?d.avgRating.toFixed(1):"—"} promedio</span>
      </div>
    </div>
  </article>`).join("");
}
function filterDiscover(q){
  q=(q||"").trim().toLowerCase();
  renderDiscoverCards(q?discoverData.filter(d=>d.username.toLowerCase().includes(q)):discoverData);
}
/* ---- coches sociales: agarrar de otros + fusión de specs ---- */
function sameCar(a,b){return (a.brand||"").toLowerCase().trim()===(b.brand||"").toLowerCase().trim() && (a.name||"").toLowerCase().trim()===(b.name||"").toLowerCase().trim();}
function cloneCarBase(src,keepSpecs){
  return {id:uid(),created:Date.now(),name:src.name||"",brand:src.brand||"",year:src.year||"",
    image:firstImg(src)||"",color:src.color||"",
    price:(src.price??null),currency:src.currency||"USD",notes:"",
    ratings:{},specs:keepSpecs?JSON.parse(JSON.stringify(src.specs||[])):[],tags:[...(src.tags||[])]};
}
async function fetchMyGarageBlob(){
  try{ const {data}=await supa.from("garages").select("data").eq("user_id",session.user.id).maybeSingle();
    const d=(data&&data.data)||{};
    return {cars:[],irlCars:[],categories:[...DEFAULT_CATS],combos:[],top100:{},tierMap:{},theme:"retro",...d}; }
  catch(e){ return null; }
}
async function saveMyGarageBlob(b){ try{ await supa.from("garages").upsert({user_id:session.user.id,data:b,updated_at:new Date().toISOString()}); return true; }catch(e){ return false; } }
let mergeCtx=null;
async function grabFromViewed(srcId){
  if(!session){ toast("Inicia sesión para guardar coches"); return openAuth('login'); }
  const src=cars.find(c=>c.id===srcId); if(!src)return;
  toast("Añadiendo…");
  const mine=await fetchMyGarageBlob(); if(!mine){ toast("Error de conexión"); return; }
  const existing=mine.cars.find(c=>sameCar(c,src));
  if(existing){
    if((src.specs||[]).length){ mergeCtx={src,mine,existId:existing.id}; openSpecMerge(src,existing); }
    else toast("Ya tienes "+(src.name||"ese coche"));
  } else {
    mine.cars.push(cloneCarBase(src,true));
    await saveMyGarageBlob(mine);
    toast("✓ "+(src.name||"Coche")+" añadido — ponle tus calificaciones");
  }
}
function openSpecMerge(src,existing){
  const specs=src.specs||[];
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>Ya tienes ${existing.brand||""} ${existing.name||""}</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:13px;margin:0">Elige qué specs ${viewing?("de @"+viewing.username):""} añadir a tu coche:</p>
      ${specs.length?specs.map((s,i)=>`<label style="display:flex;gap:8px;align-items:center;font-size:14px;border:1px solid var(--line);border-radius:8px;padding:8px"><input type="checkbox" data-i="${i}" checked> <b>${s.title||"Spec"}</b>${(s.images||[]).length?`<span style="color:var(--ink-faint);font-size:12px;margin-left:auto">${s.images.length} foto(s)</span>`:''}</label>`).join("")
        :'<p style="color:var(--ink-faint)">Ese coche no tiene specs.</p>'}
      <button class="btn primary" onclick="confirmSpecMerge()">Añadir specs seleccionados</button>
    </div>`;
  $("#promptScrim").classList.add("show");
}
async function confirmSpecMerge(){
  if(!mergeCtx)return;
  const {src,mine,existId}=mergeCtx;
  const idxs=[...document.querySelectorAll('#promptModal input[type=checkbox]:checked')].map(c=>Number(c.dataset.i));
  const ex=mine.cars.find(c=>c.id===existId); if(!ex){closeAll();return;}
  ex.specs=ex.specs||[];
  idxs.forEach(i=>{ const s=src.specs[i]; if(s) ex.specs.push({id:uid(),title:s.title,details:s.details,images:(s.images||[]).slice()}); });
  await saveMyGarageBlob(mine);
  mergeCtx=null; closeAll(); toast("✓ Specs añadidos a tu coche");
}
/* ---- marketplace (catálogo de coches) ---- */
let mkData=[], mkTimer=null;
async function upsertCatalog(c){
  if(!supa||!session||readOnly)return;
  if(!(c.brand||c.name))return;
  if(!isAdmin()&&!revisarCatalogo(c,marcasExtra).ok) return;   // no cumple las reglas: se queda solo en el garage
  // mismo coche escrito distinto ("Huracan" / "Huracán"): se suma a la ficha que ya existe
  // y "996 GT3", "911 GT3" y "996.1 GT3" de 1999 también son el mismo
  await loadCatalogIndex(); const o=ordenarNombre(c); c={...c,brand:o.brand,name:o.name};
  const clave=claveCoche(c), nk=x=>fzNorm(x.brand+" "+x.name)+"|"+String(x.year||"").trim(), ya=(qsCat||[]).find(e=>nk(e)===nk(c))||(qsCat||[]).find(e=>claveCoche(e)===clave), anio=String(c.year||"");
  if(ya) c={...c,brand:ya.brand,name:ya.name,year:ya.year};
  const key=ya&&ya.key||catKey(c);
  const cover=firstImg(c)||"";
  const isData=u=>typeof u==="string"&&u.startsWith("data:");
  // variantes = cada versión/spec con TODAS sus fotos, color y detalles
  // (para que el marketplace ofrezca todos los colores y al añadir lleguen todas las fotos)
  const local=[];
  (c.specs||[]).forEach(s=>{
    const imgs=(s.images||[]).filter(im=>im&&!isData(im));   // solo enlaces (no base64)
    if(imgs.length){ local.push({color:(s.color||""),image:imgs[0],images:imgs.slice(0,12),title:(s.title||""),details:(s.details||"")}); }
  });
  if(!local.length && cover && !isData(cover)){ local.push({color:(c.color||""),image:cover,images:[cover],title:"",details:""}); }
  if(ya&&anio&&anio!==String(ya.year||"")) local.forEach(v=>v.year=anio);   // cada versión recuerda su año
  try{
    let variants=[];
    try{ const {data}=await supa.from("catalog").select("variants").eq("key",key).maybeSingle(); if(data&&Array.isArray(data.variants)) variants=data.variants; }catch(e){}
    // normaliza: nunca base64, y asegura arreglo images en cada variante
    variants=variants.filter(v=>v&&v.image&&!isData(v.image))
      .map(v=>({...v, images:(Array.isArray(v.images)&&v.images.length?v.images:[v.image]).filter(im=>im&&!isData(im))}));
    local.forEach(v=>{
      const ex=variants.find(x=>x.image===v.image);
      // conserva las fotos de Commons que la comunidad agregó a esta versión (si no, se perderían al volver a guardar)
      if(ex){ const extra=(ex.images||[]).filter(u=>isCommons(u)&&!v.images.includes(u)); ex.images=[...v.images,...extra].slice(0,12); ex.details=v.details||ex.details||""; ex.title=ex.title||v.title; ex.color=ex.color||v.color; }
      else variants.push(v);   // versión nueva con todas sus fotos + detalles
    });
    variants=variants.slice(0,24);
    const coverOut=isData(cover)?(variants[0]&&variants[0].image)||"":cover;
    await supa.from("catalog").upsert({key,brand:c.brand||"",name:c.name||"",year:c.year||"",image:coverOut,variants,added_by:session.user.id},{onConflict:"key"});
  }catch(e){}
}
const catKey=c=>((c.brand||"")+"|"+(c.name||"")+"|"+(c.year||"")).toLowerCase().trim();
/* Antes se volvían a publicar TODOS los coches en cada visita (dos peticiones por coche). Ahora se revisa una vez al día
   cuáles no están en el catálogo y solo esos se publican, de uno en uno y cuando la página ya está lista.
   (Al agregar o editar un coche se publica en ese momento: saveCar.) */
async function seedCatalog(all){
  if(!supa||!session||readOnly||viewing) return;
  const uid=session.user.id, k="cat-rev:"+uid, last=await kv.get(k);
  if(!all&&last&&Date.now()-last<864e5) return;
  const mine=new Map(cars.filter(c=>c.brand||c.name).map(c=>[catKey(c),c])), keys=[...mine.keys()], have=new Set();
  try{
    for(let i=0;i<keys.length;i+=60){
      const {data,error}=await supa.from("catalog").select("key").in("key",keys.slice(i,i+60)); if(error) return;
      (data||[]).forEach(x=>have.add(x.key));
    }
  }catch(e){ return; }
  const claves=new Set((await loadCatalogIndex()).map(claveCoche));
  for(const [key,c] of mine){ if(have.has(key)||claves.has(claveCoche(c))||!revisarCatalogo(c,marcasExtra).ok) continue; if(!session||session.user.id!==uid||viewing) return; await upsertCatalog(c); }
  kv.set(k,Date.now());
}
function openMarket(){
  $("#promptModal").innerHTML=`
    <div class="mh"><h3>Marketplace</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:13px;margin:0">Coches que la gente ha agregado. Añádelos a tu garage y ponles tus calificaciones.</p>
      <div class="field"><input id="mk-q" placeholder="Buscar marca o modelo…" oninput="loadMarket(this.value)"></div>
      <div id="mk-res" style="display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow:auto"><p style="color:var(--ink-faint);font-size:13px">Cargando…</p></div>
    </div>`;
  $("#promptScrim").classList.add("show");
  loadMarket("");
}
function loadMarket(q){
  clearTimeout(mkTimer);
  mkTimer=setTimeout(async()=>{
    const box=$("#mk-res"); if(!box)return;
    if(!supa){ box.innerHTML='<p style="color:var(--ink-faint)">No disponible.</p>'; return; }
    q=(q||"").trim().toLowerCase(); mkEnRegistro(q);
    try{
      const cols="key,brand,name,year,image,variants";   // incluye variants para el hover de versiones
      const era=MK_ERAS[mkEra]||MK_ERAS[0];
      let query=supa.from("catalog").select(cols);
      if(q) query=query.ilike("key","%"+q+"%");
      if(era[1]) query=query.gte("year",era[1]).lt("year",era[2]).order("year",{ascending:true});
      else query=query.order("created_at",{ascending:false});
      // con búsqueda: también por generación ("911" encuentra el 996.1 GT3 y el 997.2)
      let data;
      if(q){ const ws=qsNorm(q).trim().split(/\s+/), y=e=>+e.year||0; data=(await loadCatalogIndex()).filter(e=>{ const h=qsNorm(`${e.brand} ${e.name} ${e.year} ${categoriaDe(e)}`); return ws.every(w=>h.includes(w))&&(!era[1]||(y(e)>=+era[1]&&y(e)<+era[2])); }).sort((a,b)=>y(a)-y(b)); }
      else ({data}=await query.limit(mkLimit+1));
      const more=(data||[]).length>mkLimit; mkData=(data||[]).slice(0,mkLimit);
      const mb=$("#mk-more"); if(mb) mb.hidden=!more;
      if(!mkData.length){ box.innerHTML=mkEra||q?'<div class="empty"><h2>Nada en esta época todavía</h2><p>Prueba con otra década o quita la búsqueda.</p></div>':'<p style="color:var(--ink-faint);font-size:13px">Sin coches todavía. ¡Agrega el primero!</p>'; return; }
      box.innerHTML=mkData.map((e,i)=>`<article class="car">
        <div class="ph">${e.image?`<img src="${esc(th(e.image,360))}" loading="lazy" decoding="async" alt="">`:`<div class="noimg"></div>`}${catStrip(e)}</div>
        <div class="body"><div class="nm">${esc(e.name||"")}</div>
          <div class="meta"><b>${esc(e.brand||"")}</b> <span>${esc(e.year||"")}</span></div>
          ${categoriaDe(e)?`<div class="gencat">${esc(categoriaDe(e))}</div>`:""}
          <div class="acts"><button class="btn primary sm" style="flex:1;justify-content:center" onclick="addFromCatalog(${i})">A mi garage</button>
            ${adminUnlocked?`<button class="btn ghost sm" style="color:var(--accent)" title="Borrar del marketplace" onclick="adminDeleteCatalog(${i})">Borrar</button>`:''}</div>
        </div></article>`).join("");
    }catch(e){ box.innerHTML='<p style="color:var(--accent);font-size:13px">Error al cargar.</p>'; }
  },250);
}
let catPickCtx=null;
function catVariants(e){
  if(Array.isArray(e.variants)&&e.variants.length) return e.variants.map(v=>({
    color:v.color||"", image:v.image||(Array.isArray(v.images)&&v.images[0])||"",
    images:(Array.isArray(v.images)&&v.images.length)?v.images:(v.image?[v.image]:[]),
    title:v.title||"", details:v.details||"", year:v.year||""
  }));
  if(Array.isArray(e.images)&&e.images.length) return e.images.map(im=>({color:"",image:im,images:[im],title:"",details:""}));
  if(e.image) return [{color:"",image:e.image,images:[e.image],title:"",details:""}];
  return [];
}
/* las del dueño (completas) primero; las de otras personas se conservan */
function juntaRicas(rich,variants){ const ya=new Set(rich.flatMap(r=>r.images)); return [...rich,...variants.filter(v=>v.image&&!ya.has(v.image))]; }
async function addFromCatalog(i){
  const e=mkData[i]; if(!e)return;
  if(!session){ toast("Inicia sesión para guardar coches"); return openAuth('login'); }
  let full=e;
  try{ const {data}=await supa.from("catalog").select("variants,images,image,added_by").eq("key",e.key).maybeSingle(); if(data) full={...e, variants:data.variants, images:data.images, image:data.image||e.image, added_by:data.added_by}; }catch(err){}
  let variants=catVariants(full);
  // Traer TODAS las fotos directo del garage de quien lo publicó
  // (el catálogo pudo haber quedado con solo 1 foto si se publicó con la versión vieja)
  try{
    if(full.added_by){
      const {data:g}=await supa.from("garages").select("data").eq("user_id",full.added_by).maybeSingle();
      const ownerCars=(g&&g.data&&Array.isArray(g.data.cars))?g.data.cars:null;
      if(ownerCars){
        const base={brand:e.brand||"",name:e.name||""};
        const src=ownerCars.find(c=>claveCoche(c)===claveCoche(e)&&String(c.year||"")===String(e.year||""))
               || ownerCars.find(c=>sameCar(c,base)&&String(c.year||"")===String(e.year||""))
               || ownerCars.find(c=>sameCar(c,base));
        if(src && Array.isArray(src.specs) && src.specs.length){
          const rich=[];
          src.specs.forEach(s=>{ const imgs=(s.images||[]).filter(Boolean); if(imgs.length) rich.push({color:s.color||"",image:imgs[0],images:imgs.slice(),title:s.title||"",details:s.details||""}); });
          if(rich.length) variants=juntaRicas(rich,variants);   // las fotos completas del dueño, y las versiones que aportaron los demás
        }
      }
    }
  }catch(err){}
  catPickCtx={e:full, variants:variants};
  renderCatPicker();
  $("#promptScrim").classList.add("show");
}
function renderCatPicker(){
  if(!catPickCtx)return; const e=catPickCtx.e, variants=catPickCtx.variants;
  $("#promptModal").innerHTML=`<div class="mh"><h3>Agregar ${esc(e.brand||"")} ${esc(e.name||"")}</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <p style="color:var(--ink-dim);font-size:13px;margin:0">${variants.length?"Elige la versión / color que quieres. Si ya tienes este coche, se añade como otra versión.":"Este coche aún no tiene fotos; se añadirá sin imagen (puedes ponerle la tuya después)."}${adminUnlocked?' <b style="color:var(--accent2)">· Admin: quita versiones.</b>':''}</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">
        ${variants.map((v,k)=>`<div class="car">
          <div class="ph" style="cursor:pointer" onclick="pickCatalog(${k})"><img src="${esc(v.image)}"></div>
          <div class="body" style="padding:7px 9px">
            <div class="meta">${v.color?`<b style="color:var(--accent2)">${esc(v.color)}</b>`:'Sin color'}${v.title?` · ${esc(v.title)}`:''}${v.year?` · ${esc(v.year)}`:''}</div>
            <div class="acts"><button class="btn primary sm" style="flex:1;justify-content:center" onclick="pickCatalog(${k})">Elegir</button>
              ${adminUnlocked?`<button class="btn ghost sm" style="color:var(--accent)" title="Quitar versión del marketplace" onclick="adminRemoveVariant(${k})">Borrar</button>`:''}</div>
          </div>
        </div>`).join("")}
        <div class="car" style="cursor:pointer" onclick="pickCatalog(-1)"><div class="ph"><div class="noimg" style="flex-direction:column"><span style="font-size:11px">Sin imagen</span></div></div></div>
      </div>
    </div>`;
}
async function pickCatalog(k){
  const ctx=catPickCtx; if(!ctx)return;
  const e=ctx.e, v=(k>=0?ctx.variants[k]:{color:"",image:"",images:[],title:"",details:""});
  const base={brand:e.brand||"",name:e.name||"",year:v.year||e.year||""}, yo=claveCoche(base), igual=c=>sameCar(c,base)||claveCoche(c)===yo;
  const vImgs=(Array.isArray(v.images)&&v.images.length)?v.images.slice():(v.image?[v.image]:[]);  // TODAS las fotos de la versión
  const spec = vImgs.length? {id:uid(),title:v.title||"",details:v.details||"",color:v.color||"",images:vImgs} : null;
  const newCar = {id:uid(),created:Date.now(),...base,image:vImgs[0]||"",color:v.color||"",price:null,currency:"USD",notes:"",ratings:{},specs:spec?[spec]:[],tags:[]};
  const addVariant=(ex)=>{ ex.specs=ex.specs||[]; const key0=vImgs[0]; if(key0 && !ex.specs.some(s=>(s.images||[]).includes(key0))){ ex.specs.push({id:uid(),title:v.title||"",details:v.details||"",color:v.color||"",images:vImgs.slice()}); return true; } return false; };
  if(readOnly){
    const mine=await fetchMyGarageBlob(); if(!mine){toast("Error");return;}
    const ex=mine.cars.find(igual);
    if(ex){ toast(addVariant(ex)?("Versión añadida a tu "+(e.name||"coche")):"Ya tienes esa versión"); }
    else { mine.cars.push(newCar); toast("✓ Añadido a tu garage"); }
    await saveMyGarageBlob(mine);
  } else {
    const ex=cars.find(igual);
    if(ex){ toast(addVariant(ex)?("Versión añadida a tu "+(e.name||"coche")):"Ya tienes esa versión"); }
    else { cars.push(newCar); toast("✓ Añadido — ponle tus calificaciones"); }
    saveAll(); renderGarage();
  }
  catPickCtx=null; closeAll();
}
/* ---- Marketplace como pestaña ---- */
function renderMarketTab(){
  const v=$("#tab-market"); if(!v)return;
  if(mkVista==="registro") return rgRender();
  v.innerHTML=`${mkVistas()}
    <div class="toolbar"><input class="ctrl grow" id="mk-q" placeholder="Buscar marca o modelo…" oninput="loadMarket(this.value)">
      ${isAdmin()?`<button class="btn sm ${adminUnlocked?'primary':'ghost'}" onclick="adminToggle()">${adminUnlocked?'Admin activo':'Modo admin'}</button>`:''}
      ${adminUnlocked?`<button class="btn sm" onclick="openEnrich()">Completar fotos</button><button class="btn sm" onclick="ordenAbrir('catalogo')">Ordenar catálogo</button>`:''}
    </div>
    <p style="color:var(--ink-dim);font-size:13px;margin:0 0 12px">Coches que la comunidad ha agregado. Añádelos a tu garage y ponles tus calificaciones.${adminUnlocked?' <b style="color:var(--accent2)">· Admin: puedes borrar coches o versiones.</b>':''}</p>
    <div class="eras" role="group" aria-label="Época">${MK_ERAS.map((e,i)=>`<button class="era${i===mkEra?" on":""}" aria-pressed="${i===mkEra}" onclick="setMkEra(${i})">${e[0]}</button>`).join("")}</div>
    <div id="mk-reg"></div>
    <div id="mk-res" class="grid"><p style="color:var(--ink-faint)">Cargando…</p></div>
    <div class="mk-more"><button class="btn" id="mk-more" hidden onclick="mkLimit+=48;loadMarket($('#mk-q').value)">Cargar más</button></div>`;
  mkLimit=48;
  loadMarket("");
}
/* épocas del Marketplace: [etiqueta, desde, hasta (exclusivo)] */
var MK_ERAS=[["Todas",null,null],["Antes de 1950","1800","1950"],["1950s","1950","1960"],["1960s","1960","1970"],["1970s","1970","1980"],["1980s","1980","1990"],["1990s","1990","2000"],["2000 en adelante","2000","2100"]];
var mkEra=0, mkLimit=48;
function setMkEra(i){ mkEra=i; mkLimit=48; document.querySelectorAll(".eras .era").forEach((b,k)=>{ b.classList.toggle("on",k===i); b.setAttribute("aria-pressed",String(k===i)); }); loadMarket($("#mk-q")?.value||""); }
/* ======================================================================
   SPEC BATTLE — enfrenta dos coches del Marketplace (todas sus fotos)
   ====================================================================== */
let battlePick=[null,null], battleSide=0, btSpecs=[], btAll=null, btTimer=null;
let battleWins={}, battleBusy=false;
function specKey(s){ return s?((s.brand||"")+"|"+(s.name||"")+"|"+(s.year||"")+"|"+(s.color||"")+"|"+(s.title||"")).toLowerCase():""; }
// aplanar TODO el catálogo a specs individuales (uno por versión/color)
async function battleLoadAllSpecs(){
  if(btAll) return btAll;
  let rows=[];
  try{ const {data}=await supa.from("catalog").select("key,brand,name,year,image,variants,added_by").order("created_at",{ascending:false}).limit(1000); rows=data||[]; }catch(e){}
  const specs=[];
  rows.forEach(e=>{
    const vars=catVariants(e);
    if(vars.length){
      vars.forEach((v,vi)=>{ specs.push({key:e.key,brand:e.brand||"",name:e.name||"",year:e.year||"",added_by:e.added_by,
        color:v.color||"",title:v.title||"",image:v.image||(v.images&&v.images[0])||"",
        images:(v.images&&v.images.length?v.images.slice():(v.image?[v.image]:[])),vi}); });
    } else if(e.image){
      specs.push({key:e.key,brand:e.brand||"",name:e.name||"",year:e.year||"",added_by:e.added_by,color:"",title:"",image:e.image,images:[e.image],vi:0});
    }
  });
  btAll=specs; return specs;
}
// trae TODAS las fotos reales de ESE spec (del garage de quien lo publicó)
async function battleLoadSpec(item){
  let images=(item.images||[]).slice(), price=null, currency="USD";
  try{
    if(item.added_by){
      const {data:g}=await supa.from("garages").select("data").eq("user_id",item.added_by).maybeSingle();
      const cars=(g&&g.data&&Array.isArray(g.data.cars))?g.data.cars:null;
      if(cars){
        const norm=s=>(s||"").toLowerCase().trim();
        const src=cars.find(x=>norm(x.brand)===norm(item.brand)&&norm(x.name)===norm(item.name));
        if(src){
          price=(src.price??null); currency=src.currency||"USD";
          const sp=(Array.isArray(src.specs)?src.specs:[]);
          let m=sp.find(s=>norm(s.color)===norm(item.color)&&norm(s.title)===norm(item.title))
             || sp.find(s=>(s.images||[]).includes(item.image)) || sp[item.vi];
          if(m && (m.images||[]).filter(Boolean).length) images=(m.images||[]).filter(Boolean);
        }
      }
    }
  }catch(e){}
  return {brand:item.brand,name:item.name,year:item.year,color:item.color,title:item.title,price,currency,images};
}
/* ---------- SPEC BATTLE: votación de la comunidad ---------- */
let sbMode="same", sbVote=null, sbRes=null, sbIdx=[0,0], sbCount=0, sbAgree=0;
const sbSpecCache={};
const sbPair=(a,b)=>[specKey(a),specKey(b)].sort().join("||");
async function sbLoad(item){ const k=specKey(item); if(!sbSpecCache[k]) sbSpecCache[k]=await battleLoadSpec(item); return sbSpecCache[k]; }
// empareja dos specs según el modo: misma versión del coche, misma marca o libre
async function sbMatch(){
  const all=(await battleLoadAllSpecs()).filter(s=>s.images.length);
  if(all.length<2) return null;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const group=f=>{ const m=new Map(); all.forEach(s=>{ const k=f(s); if(!m.has(k)) m.set(k,[]); m.get(k).push(s); }); return [...m.values()].filter(g=>new Set(g.map(specKey)).size>=2); };
  let pool=null;
  if(sbMode==="same") pool=group(s=>(s.brand+"|"+s.name).toLowerCase());
  if(sbMode==="brand"||(sbMode==="same"&&!pool.length)) pool=group(s=>s.brand.toLowerCase());
  const g=pool&&pool.length?pick(pool):all;
  const a=pick(g); let b=null;
  for(let t=0;t<30&&!b;t++){ const c=pick(g); if(specKey(c)!==specKey(a)) b=c; }
  return b?[a,b]:null;
}
async function battleRandom(){
  if(battleBusy) return; battleBusy=true; sbVote=null; sbRes=null; sbIdx=[0,0]; renderBattle();
  try{
    const m=await sbMatch();
    if(!m){ toast("No hay specs suficientes en el catálogo"); battlePick=[null,null]; }
    else battlePick=[await sbLoad(m[0]),await sbLoad(m[1])];
  }catch(e){ toast("No se pudo sortear"); }
  battleBusy=false; renderBattle();
}
async function battleRandomOne(side){ battleRandom(); }
async function sbVoteFor(side){
  const a=battlePick[0], b=battlePick[1]; if(!a||!b||sbVote!=null||battleBusy) return;
  const w=side===0?a:b, l=side===0?b:a, pair=sbPair(a,b);
  sbVote=side; sbCount++; renderBattle();
  if(supa&&session){ try{ await supa.from("spec_votes").upsert({user_id:session.user.id,pair,winner:specKey(w),loser:specKey(l)}); }catch(e){} }
  let votes=[];
  try{ const {data}=await supa.from("spec_votes").select("winner,user_id").in("winner",[specKey(a),specKey(b)]).in("loser",[specKey(a),specKey(b)]).limit(1000); votes=data||[]; }catch(e){}
  if(!session||!votes.some(v=>v.user_id===session.user.id)) votes.push({winner:specKey(w)});
  const na=votes.filter(v=>v.winner===specKey(a)).length, nb=votes.filter(v=>v.winner===specKey(b)).length, n=na+nb||1;
  sbRes={na,nb,pa:Math.round(na/n*100),pb:Math.round(nb/n*100),n:na+nb};
  if((side===0?na:nb)>=(side===0?nb:na)) sbAgree++;
  delete sbRankCache.t;
  renderBattle();
  [["#sbP0",sbRes.pa],["#sbP1",sbRes.pb]].forEach(([id,v])=>gmCount($(id),v,x=>Math.round(x)+"%"));
}
function battleWinner(side){ sbVoteFor(side); }
function sbThumb(side,i){ sbIdx[side]=i; const s=battlePick[side]; const im=$("#sbMain"+side); if(im&&s) im.src=s.images[i]; document.querySelectorAll(`#sbThumbs${side} button`).forEach((b,j)=>b.classList.toggle("on",j===i)); }
function battleColumn(side){
  const s=battlePick[side], tag=side===0?"A":"B";
  if(!s) return `<div class="sb-card empty"><button class="btn primary" onclick="openBattlePicker(${side})">＋ Elegir spec</button></div>`;
  const i=Math.min(sbIdx[side],s.images.length-1);
  const priceStr=(s.price!=null&&s.price!=="")?((CURR[s.currency]||"$")+Number(s.price).toLocaleString("en-US")):"";
  const voted=sbVote!=null, win=voted&&sbRes&&((side===0?sbRes.na:sbRes.nb)>(side===0?sbRes.nb:sbRes.na)), mine=sbVote===side;
  return `<div class="sb-card ${voted?(mine?"mine":"other"):""} ${win?"lead":""}">
    <div class="sb-ph"><img id="sbMain${side}" src="${esc(s.images[i]||"")}" alt="" onclick="battleBig(${side},sbIdx[${side}])">
      <span class="gm-key">${tag} · ${side?"→":"←"}</span>
      ${voted&&sbRes?`<div class="sb-res"><b id="sbP${side}">${side?sbRes.pb:sbRes.pa}%</b><span>${side?sbRes.nb:sbRes.na} voto${(side?sbRes.nb:sbRes.na)===1?"":"s"}</span>${mine?`<i>Tu voto</i>`:""}</div>`:""}
    </div>
    ${s.images.length>1?`<div class="sb-thumbs" id="sbThumbs${side}">${s.images.slice(0,10).map((u,j)=>`<button class="${j===i?"on":""}" onclick="sbThumb(${side},${j})"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join("")}</div>`:""}
    <div class="sb-cap">
      <div class="sb-name"><span>${esc(String(s.year||""))} ${esc(s.brand||"")}</span>${esc(s.name||"")}</div>
      ${(s.color||s.title)?`<div class="sb-tags">${s.color?`<span class="tag">${esc(s.color)}</span>`:""}${s.title&&s.title.toLowerCase()!==String(s.name||"").toLowerCase()?`<span class="tag">${esc(s.title)}</span>`:""}</div>`:""}
      ${priceStr?`<div class="sb-price">${priceStr}</div>`:""}
      ${voted?"":`<button class="btn primary sb-vote" onclick="sbVoteFor(${side})">Votar por ${tag}</button>`}
    </div>
  </div>`;
}
function renderBattle(){
  const v=$("#tab-battle"); if(!v) return;
  if(!battlePick[0]&&!battlePick[1]&&!battleBusy){ setTimeout(battleRandom,0); }
  const both=battlePick[0]&&battlePick[1];
  const verdict=sbVote!=null&&sbRes?((sbVote===0?sbRes.na:sbRes.nb)>=(sbVote===0?sbRes.nb:sbRes.na)
      ?(sbRes.n<=1?"Eres el primero en votar esta batalla":"Coincides con la mayoría")
      :"Vas contra la mayoría"):"";
  v.innerHTML=`<div class="panel gm-panel sb">
    <div class="gm-head"><div><h3>Spec Battle</h3>
      <p class="lead">Dos versiones frente a frente: color, carrocería, ejemplar. Vota la que prefieres y mira qué eligió la comunidad.</p></div>
      <div class="gs-toggle" role="group">${[["same","Mismo coche"],["brand","Misma marca"],["free","Libre"]].map(([k,l])=>`<button class="${sbMode===k?"on":""}" onclick="sbMode='${k}';battleRandom()">${l}</button>`).join("")}</div></div>
    ${battleBusy&&!both?`<p class="gm-note" style="margin-top:20px">Sorteando duelo…</p>`:`
    <div class="sb-grid">${battleColumn(0)}<div class="vsmid">VS</div>${battleColumn(1)}</div>`}
    <div class="sb-bar">
      ${verdict?`<div class="sb-verdict">${verdict}${sbRes&&sbRes.n>1?` · ${sbRes.n} votos`:""}</div>`:`<div class="gm-note">Teclado: <b>←</b> A · <b>→</b> B · <b>Enter</b> siguiente</div>`}
      <div class="gm-actions" style="margin:0">
        ${sbVote!=null?`<button class="btn primary" onclick="battleRandom()">Siguiente batalla</button>`:`<button class="btn ghost sm" onclick="battleRandom()" ${battleBusy?"disabled":""}>Saltar</button>`}
        <button class="btn ghost sm" onclick="sbVote=null;sbRes=null;battlePick=[null,null];openBattlePicker(0)">Elegir mis specs</button>
      </div>
    </div>
    ${sbCount?`<div class="hl-bar" style="margin-top:6px"><span>Batallas <b>${sbCount}</b></span><span>Con la mayoría <b>${sbAgree}</b></span></div>`:""}
    ${!session?`<p class="gm-note" style="margin-top:8px">Inicia sesión para que tus votos cuenten en la comunidad.</p>`:""}
    <section class="gm-board sb-rank"><div class="gm-board-h"><div><div class="gm-start-k">Ranking de la comunidad</div><div class="gm-b-what">Las specs que más ganan</div></div></div>
      <ol class="gm-board-l" id="sbRank"><li class="gm-note">Cargando…</li></ol></section>
  </div>`;
  sbFillRank();
}
const sbRankCache={};
async function sbFillRank(){
  const box=$("#sbRank"); if(!box||!supa) return;
  try{
    if(!sbRankCache.t||Date.now()-sbRankCache.t>60000){
      const {data}=await supa.from("spec_votes").select("winner,loser").order("created_at",{ascending:false}).limit(3000);
      const st={}; (data||[]).forEach(v=>{ (st[v.winner]=st[v.winner]||{w:0,l:0}).w++; (st[v.loser]=st[v.loser]||{w:0,l:0}).l++; });
      sbRankCache.rows=st; sbRankCache.t=Date.now();
    }
    const all=await battleLoadAllSpecs(), byKey={}; all.forEach(s=>byKey[specKey(s)]=s);
    const rows=Object.entries(sbRankCache.rows).map(([k,v])=>({k,...v,n:v.w+v.l,p:v.w/(v.w+v.l)})).filter(r=>byKey[r.k]&&r.n>=3)
      .sort((a,b)=>b.p-a.p||b.n-a.n).slice(0,10);
    if(!$("#sbRank")) return;
    $("#sbRank").innerHTML=rows.length?rows.map((r,i)=>{ const s=byKey[r.k]; return `<li>
        <span class="gm-b-pos">${i+1}</span>
        <img class="sb-rk-img" src="${esc(th(s.image||s.images[0]||"",120))}" alt="" loading="lazy">
        <span class="gm-b-user">${esc(s.brand+" "+s.name)}<small>${esc(s.color||s.title||"")}</small></span>
        <b>${Math.round(r.p*100)}%</b><span class="sb-rk-wl">${r.w}–${r.l}</span></li>`; }).join("")
      :`<li class="gm-note">Todavía no hay suficientes votos. Cada spec aparece aquí al juntar 3.</li>`;
  }catch(e){ box.innerHTML=`<li class="gm-note">No se pudo cargar el ranking.</li>`; }
}
document.addEventListener("keydown",e=>{
  if($("#tab-battle")?.style.display==="none"||document.querySelector(".scrim.show")||document.body.classList.contains("pm-open")||gmTyping()) return;
  if(!battlePick[0]||!battlePick[1]) return;
  if(sbVote==null&&e.key==="ArrowLeft"){ e.preventDefault(); sbVoteFor(0); }
  else if(sbVote==null&&e.key==="ArrowRight"){ e.preventDefault(); sbVoteFor(1); }
  else if(sbVote!=null&&e.key==="Enter"){ e.preventDefault(); battleRandom(); }
});
function battleBig(side,idx){
  const s=battlePick[side]; if(!s)return; const im=s.images[idx]; if(!im)return;
  $("#stLightboxImg").src=im; $("#stLightbox").classList.add("show");
}
function openBattlePicker(side){
  battleSide=side;
  $("#promptModal").innerHTML=`<div class="mh"><h3>Elegir spec</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div class="field"><input id="bt-q" placeholder="Buscar marca, modelo o color…" oninput="battleSearch(this.value)"></div>
      <div id="bt-res" style="display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow:auto"><p style="color:var(--ink-faint);font-size:13px">Cargando…</p></div>
    </div>`;
  $("#promptScrim").classList.add("show");
  battleSearch("");
  setTimeout(()=>{const q=$("#bt-q"); if(q)q.focus();},50);
}
function battleSearch(q){
  clearTimeout(btTimer);
  btTimer=setTimeout(async()=>{
    const box=$("#bt-res"); if(!box)return;
    if(!supa){ box.innerHTML='<p style="color:var(--ink-faint)">No disponible.</p>'; return; }
    const all=await battleLoadAllSpecs();
    const qq=(q||"").trim().toLowerCase();
    btSpecs = qq ? all.filter(s=>((s.brand+" "+s.name+" "+s.color+" "+s.title+" "+s.year).toLowerCase().includes(qq))) : all;
    if(!btSpecs.length){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Sin specs todavía.</p>'; return; }
    box.innerHTML=btSpecs.map((s,i)=>`<div style="display:flex;align-items:center;gap:10px;padding:6px;border:1px solid var(--line);border-radius:10px;cursor:pointer;background:var(--card)" onclick="pickBattle(${i})">
      <div style="width:66px;height:46px;flex:none;border-radius:8px;overflow:hidden;background:var(--card2);display:flex;align-items:center;justify-content:center">${s.image?`<img src="${esc(s.image)}" loading="lazy" style="width:100%;height:100%;object-fit:cover">`:``}</div>
      <div style="min-width:0">
        <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(s.brand)} ${esc(s.name)}</div>
        <div style="font-size:12px;color:var(--ink-dim)">${s.color?`${esc(s.color)}`:(s.title?esc(s.title):"—")}${s.year?` · ${esc(s.year)}`:""} · ${s.images.length} fotos</div>
      </div>
    </div>`).join("");
  },200);
}
async function pickBattle(i){
  const item=btSpecs[i]; if(!item)return;
  toast("Cargando fotos…");
  const spec=await battleLoadSpec(item);
  battlePick[battleSide]=spec; sbVote=null; sbRes=null; sbIdx=[0,0];
  closeAll(); renderBattle();
}
/* ---- amigos (follows) ---- */
async function isFollowing(uid){ try{ const {data}=await supa.from("follows").select("following_id").eq("follower_id",session.user.id).eq("following_id",uid).maybeSingle(); return !!data; }catch(e){ return false; } }
async function toggleFriend(){
  if(!session||!viewing||!viewing.userId||viewing.userId===session.user.id)return;
  try{
    if(viewing.isFriend){ await supa.from("follows").delete().eq("follower_id",session.user.id).eq("following_id",viewing.userId); viewing.isFriend=false; toast("Amigo quitado"); }
    else { await supa.from("follows").insert({follower_id:session.user.id,following_id:viewing.userId}); viewing.isFriend=true; toast("¡Amigo agregado!"); }
    renderAuthUI();
  }catch(e){ toast("No se pudo"); }
}
async function openFriends(){
  $("#promptModal").innerHTML=`<div class="mh"><h3>Mis amigos</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb"><div id="fr-res"><p style="color:var(--ink-faint);font-size:13px">Cargando…</p></div></div>`;
  $("#promptScrim").classList.add("show");
  try{
    const {data:fl}=await supa.from("follows").select("following_id").eq("follower_id",session.user.id);
    const ids=(fl||[]).map(r=>r.following_id);
    const box=$("#fr-res"); if(!box)return;
    if(!ids.length){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Aún no agregas amigos. Entra a un garage público (Descubrir) y pulsa "Agregar amigo".</p>'; return; }
    const {data:profs}=await supa.from("profiles").select("user_id,username").in("user_id",ids);
    box.innerHTML=(profs&&profs.length)?profs.map(p=>`<button class="btn" style="justify-content:flex-start;width:100%;margin-bottom:6px" onclick="closeAll();location.hash='u/${p.username}'">@${esc(p.username)}</button>`).join(""):'<p style="color:var(--ink-faint);font-size:13px">Tus amigos pusieron su garage en privado.</p>';
  }catch(e){ const box=$("#fr-res"); if(box)box.innerHTML='<p style="color:var(--accent)">Error.</p>'; }
}
/* ---- Historia (feed de historias / datos curiosos) ---- */
let storyImgs=[], storiesCache=[], likeMap={}, myLikes=new Set(), commentCount={};
async function loadSocial(ids){
  likeMap={}; myLikes=new Set(); commentCount={};
  if(!ids.length||!supa)return;
  try{ const {data}=await supa.from("likes").select("user_id,target_id").eq("target_type","story").in("target_id",ids);
    (data||[]).forEach(l=>{likeMap[l.target_id]=(likeMap[l.target_id]||0)+1; if(session&&l.user_id===session.user.id)myLikes.add(l.target_id);}); }catch(e){}
  try{ const {data}=await supa.from("comments").select("target_id").eq("target_type","story").in("target_id",ids);
    (data||[]).forEach(c=>{commentCount[c.target_id]=(commentCount[c.target_id]||0)+1;}); }catch(e){}
}
async function toggleLike(id){
  if(!session)return openAuth('login');
  try{
    if(myLikes.has(id)){ await supa.from("likes").delete().eq("user_id",session.user.id).eq("target_type","story").eq("target_id",id); myLikes.delete(id); likeMap[id]=Math.max(0,(likeMap[id]||1)-1); }
    else { await supa.from("likes").insert({user_id:session.user.id,target_type:"story",target_id:id}); myLikes.add(id); likeMap[id]=(likeMap[id]||0)+1; }
    const feed=$("#st-feed"); if(feed) feed.innerHTML=storiesCache.map(storyCard).join("");
  }catch(e){ toast("No se pudo"); }
}
async function openComments(storyId){
  $("#promptModal").innerHTML=`<div class="mh"><h3>Comentarios</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb"><div id="cm-list" style="max-height:50vh;overflow:auto"><p style="color:var(--ink-faint)">Cargando…</p></div>
    ${session?`<div style="display:flex;gap:8px;margin-top:8px"><input id="cm-input" class="ctrl" style="flex:1" placeholder="Escribe un comentario…" onkeydown="if(event.key==='Enter')postComment('${storyId}')"><button class="btn primary" onclick="postComment('${storyId}')">Enviar</button></div>`:`<button class="btn primary" onclick="openAuth('login')">Inicia sesión para comentar</button>`}
    </div>`;
  $("#promptScrim").classList.add("show");
  loadComments(storyId);
}
async function loadComments(storyId){
  try{
    const {data}=await supa.from("comments").select("*").eq("target_type","story").eq("target_id",storyId).order("created_at",{ascending:true});
    const box=$("#cm-list"); if(!box)return; const list=data||[];
    box.innerHTML=list.length?list.map(c=>{const mine=session&&c.user_id===session.user.id;
      return `<div style="border-bottom:1px solid var(--line);padding:8px 0">
        <div style="font-size:12px;color:var(--ink-faint)">@${esc(c.username||'anónimo')}${mine?` · <a href="#" style="color:var(--accent)" onclick="delComment('${c.id}','${storyId}');return false">eliminar</a>`:''}</div>
        <div style="font-size:14px;white-space:pre-wrap">${esc(c.body||'')}</div></div>`;}).join(""):'<p style="color:var(--ink-faint);font-size:13px">Sé el primero en comentar.</p>';
  }catch(e){ const b=$("#cm-list"); if(b)b.innerHTML='<p style="color:var(--accent)">Error.</p>'; }
}
async function postComment(storyId){
  const inp=$("#cm-input"); if(!inp)return; const body=(inp.value||"").trim(); if(!body)return; inp.value="";
  try{ await supa.from("comments").insert({user_id:session.user.id,username:(myProfile?myProfile.username:""),target_type:"story",target_id:storyId,body});
    commentCount[storyId]=(commentCount[storyId]||0)+1; loadComments(storyId);
    const feed=$("#st-feed"); if(feed)feed.innerHTML=storiesCache.map(storyCard).join(""); }catch(e){ toast("No se pudo"); }
}
async function delComment(id,storyId){ try{ await supa.from("comments").delete().eq("id",id); commentCount[storyId]=Math.max(0,(commentCount[storyId]||1)-1); loadComments(storyId); }catch(e){} }
async function renderHistoria(){
  const v=$("#tab-historia"); if(!v)return;
  v.innerHTML=`<div class="toolbar" style="justify-content:space-between;align-items:center">
      <h2 class="tab-title">Historias y datos curiosos</h2>
      ${session?`<button class="btn primary" onclick="openStoryForm()">＋ Nueva historia</button>`:`<button class="btn primary" onclick="openAuth('login')">Inicia sesión para publicar</button>`}
    </div>
    <div id="st-feed"><p style="color:var(--ink-faint)">Cargando…</p></div>`;
  try{
    const {data}=await supa.from("stories").select("*").order("created_at",{ascending:false}).limit(60);
    storiesCache=data||[]; const feed=$("#st-feed");
    if(!storiesCache.length){ feed.innerHTML=`<div class="empty"><div class="big"></div><h2>Aún no hay historias</h2><p>Sé el primero en compartir la historia o un dato curioso de un coche.</p></div>`; return; }
    await loadSocial(storiesCache.map(s=>s.id));
    feed.innerHTML=storiesCache.map(storyCard).join(""); revealScan();
  }catch(e){ const f=$("#st-feed"); if(f)f.innerHTML='<p style="color:var(--accent)">Error al cargar.</p>'; }
}
function storyCard(s){
  const all=s.images||[];
  const plates=all.slice(1).map((im,i)=>`<img src="${esc(th(im,320))}" loading="lazy" alt="" onclick="storyLightbox('${s.id}',${i+1})">`).join("");
  const mine=session&&s.user_id===session.user.id;
  const d=s.created_at?new Date(s.created_at).toLocaleDateString():"";
  return `<article class="st-article">
    ${all[0]?`<figure class="st-cover"><img src="${esc(th(all[0],1000))}" loading="lazy" alt="" onclick="storyLightbox('${s.id}',0)"></figure>`:''}
    <header class="st-head">
      <div class="st-kick">${s.car?`<span class="tag">${esc(s.car)}</span>`:''}<span>por @${esc(s.username||"anónimo")}</span><span>${d}</span>
        ${mine?`<button class="btn sm ghost st-del" onclick="delStory('${s.id}')">Eliminar</button>`:''}</div>
      <h2 class="st-h">${esc(s.title||"Sin título")}</h2>
    </header>
    ${s.body?`<div class="st-text">${esc(s.body)}</div>`:''}
    ${plates?`<div class="st-plates">${plates}</div>`:''}
    <div class="story-actions">
      <button class="btn sm ghost" onclick="toggleLike('${s.id}')">${myLikes.has(s.id)?'♥︎':'♡︎'} ${likeMap[s.id]||0}</button>
      <button class="btn sm ghost" onclick="openComments('${s.id}')">Comentarios ${commentCount[s.id]||0}</button>
    </div>
  </article>`;
}
function storyLightbox(sid,i){ const s=storiesCache.find(x=>x.id===sid); if(!s)return; const im=(s.images||[])[i]; if(!im)return; $("#stLightboxImg").src=im; $("#stLightbox").classList.add("show"); }
function openStoryForm(){
  if(!session)return openAuth('login');
  storyImgs=[]; fillBrandList();
  $("#promptModal").innerHTML=`<div class="mh"><h3>Nueva historia</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div class="field"><label>Título</label><input id="sf-title" maxlength="160" placeholder="La leyenda del Ferrari 250 GTO"></div>
      <div class="field"><label>Coche relacionado (opcional)</label><input id="sf-car" list="brandList" placeholder="Ferrari 250 GTO"></div>
      <div class="field"><label>Historia / dato curioso</label><textarea id="sf-body" maxlength="12000" style="min-height:130px" placeholder="Cuenta la historia, el dato curioso, una anécdota…"></textarea></div>
      <div class="field"><label>Imágenes (opcional)</label>
        <div id="sf-thumbs" class="specthumbs" style="margin-bottom:8px"></div>
        <button class="btn sm" type="button" onclick="document.getElementById('sf-file').click()">Añadir imagen(es)</button>
        <input type="file" id="sf-file" accept="image/*" multiple hidden onchange="addStoryImgs(this.files)">
      </div>
      <div id="sf-msg" style="font-size:13px;color:var(--ink-dim)"></div>
      <button class="btn primary" onclick="saveStory()">Publicar</button>
    </div>`;
  $("#promptScrim").classList.add("show");
}
function addStoryImgs(files){ toast("Subiendo imagen(es)…"); [...files].forEach(async f=>{ const url=await processImage(f,1400); if(url){storyImgs.push(url);renderStoryThumbs();} }); }
function renderStoryThumbs(){ const b=$("#sf-thumbs"); if(!b)return; b.innerHTML=storyImgs.map((im,i)=>`<span style="position:relative;display:inline-block;margin-right:4px"><img src="${im}" style="width:54px;height:54px;object-fit:cover;border-radius:7px;border:1px solid var(--line)"><button type="button" onclick="storyImgs.splice(${i},1);renderStoryThumbs()" style="position:absolute;top:-6px;right:-6px;background:var(--accent);color:#fff;border:none;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:11px">×</button></span>`).join(""); }
async function saveStory(){
  const title=$("#sf-title").value.trim(), body=$("#sf-body").value.trim(), car=$("#sf-car").value.trim(), msg=$("#sf-msg");
  if(!title&&!body){ msg.textContent="Escribe al menos un título o la historia."; return; }
  msg.textContent="Publicando…";
  try{
    const {error}=await supa.from("stories").insert({user_id:session.user.id, username:(myProfile?myProfile.username:""), title, body, car, images:storyImgs});
    if(error){ msg.textContent=""+error.message; return; }
    storyImgs=[]; closeAll(); toast("✓ Historia publicada"); renderHistoria();
  }catch(e){ msg.textContent="Error de conexión."; }
}
/* Fotos que se guardaron incrustadas en el garage (un garage llegó a pesar 9 MB: se bajaba en cada visita y se subía en cada
   guardado). Cada quien pasa las suyas al almacenamiento al entrar. Una foto solo se reemplaza cuando la copia ya se comprobó. */
async function aligerarGarage(){
  if(!supa||!session||readOnly||viewing||cloudPending||cloudLocked) return 0;
  const uid0=session.user.id, INC=/^data:image\/(jpeg|jpg|png|webp);base64,/, yo=()=>session&&session.user.id===uid0&&!readOnly&&!viewing&&!cloudPending&&!cloudLocked;
  const recorre=(o,f)=>{ if(o&&typeof o==="object") for(const k of Object.keys(o)){ const v=o[k]; if(typeof v==="string"){ if(INC.test(v)) f(o,k,v); } else recorre(v,f); } };
  const fotos=new Set(); recorre(garageBlob(),(o,k,v)=>fotos.add(v)); if(!fotos.size) return 0;
  const listo=await kv.get("fotos-listas:"+uid0)||{}, mapa=new Map(), cola=[...fotos];   // si cierras a medias, la próxima vez no se suben otra vez
  const trabaja=async()=>{ while(cola.length&&yo()){
    const u=cola.pop();
    try{
      const b=await (await fetch(u)).blob(), h=[...new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("");
      const url=listo[h]||await uploadImage(b); if(!url) continue;
      const r=await fetch(url,{cache:"no-store"}); if(!r.ok||(await r.blob()).size!==b.size) continue;
      listo[h]=url; await kv.set("fotos-listas:"+uid0,listo); mapa.set(u,url);
    }catch(e){}
  } };
  await Promise.all([trabaja(),trabaja(),trabaja()]);
  if(!mapa.size||!yo()) return 0;
  recorre(garageBlob(),(o,k,v)=>{ if(mapa.has(v)) o[k]=mapa.get(v); });   // sobre lo que hay AHORA: respeta lo que hayas editado mientras tanto
  await saveAll(); return mapa.size;
}
/* Historias viejas guardaron la foto dentro de la base (medio MB cada una). Con la sesión de quien la escribió, o de quien
   administra, se pasan al almacenamiento. Necesita la política stories_update de supabase/rendimiento-y-reglas.sql. */
async function aligerarHistorias(){
  if(!supa||!session||viewing||await kv.get("hist-ok:"+session.user.id)) return;
  let q=supa.from("stories").select("id,title,images").order("created_at").limit(100); if(!isAdmin()) q=q.eq("user_id",session.user.id);
  const {data,error}=await q; if(error) return; let falta=false;
  for(const s of data||[]){
    if(!Array.isArray(s.images)||!s.images.some(u=>String(u).startsWith("data:"))) continue;
    const puede=await supa.from("stories").update({title:s.title}).eq("id",s.id).select("id");   // ¿ya hay permiso? si no, no se sube nada
    if(puede.error||!(puede.data||[]).length) return;
    const imgs=[]; for(const u of s.images){ imgs.push(String(u).startsWith("data:")?await uploadImage(await (await fetch(u)).blob())||u:u); }
    if(imgs.some(u=>String(u).startsWith("data:"))){ falta=true; continue; }
    const r=await supa.from("stories").update({images:imgs}).eq("id",s.id).select("id"); if(r.error||!(r.data||[]).length){ falta=true; break; }   // sin permiso todavía
  }
  if(!falta) kv.set("hist-ok:"+session.user.id,1);
}
async function delStory(id){ if(!confirm("¿Eliminar tu historia?"))return; try{ await supa.from("stories").delete().eq("id",id); renderHistoria(); }catch(e){} }
/* ======================================================================
   HOME (portada estilo galería) — coches recientes + historias + accesos
   ====================================================================== */
let homeCars=[], homeStories=[];
/* Cifras de la comunidad y colección de la semana. Con la función cc_comunidad (supabase/rendimiento-y-reglas.sql) la base
   hace la cuenta y manda unos cuantos KB; sin ella se descargan todos los garages públicos (pesado), así que en
   ambos casos el resultado se guarda y solo se renueva cada 6 horas. */
let communityP=null;
const slimCar=c=>({id:c.id,brand:c.brand,name:c.name,year:c.year,price:c.price,currency:c.currency,image:firstImg(c)||"",color:c.color,ratings:c.ratings,tags:c.tags,created:c.created,
  specs:(c.specs||[]).slice(0,8).map(s=>({id:s.id,title:s.title,details:s.details,color:s.color,images:(s.images||[]).slice(0,6)}))});
let pesada=null;   // descarga grande en curso para las cifras de Inicio (ver fetchCommunity)
async function fetchCommunity(){
  const wk=Math.floor((Date.now()/864e5+3)/7);
  try{
    const {data,error}=await supa.rpc("cc_comunidad",{semana:wk});
    if(!error&&data&&data.n!=null) return {n:data.n,cars:data.coches,value:Number(data.valor)||0,stories:data.historias,
      featured:data.destacada?{username:data.destacada.username,profile:data.destacada.profile,cars:(data.destacada.cars||[]).filter(c=>firstImg(c)).map(slimCar)}:null};
  }catch(e){}
  // sin esa función hay que bajar los coches de todos: espera a que la portada termine y se cancela si cambias de pestaña
  const enInicio=()=>$("#tab-home")?.style.display!=="none"&&!viewing, eraInicio=enInicio();
  if(eraInicio){ await new Promise(ok=>setTimeout(ok,4000)); if(!enInicio()) throw new Error("cancelado"); }
  const corte=new AbortController(); if(eraInicio) pesada=corte;
  const {data:profs,error:pe}=await supa.from("profiles").select("user_id,username").eq("is_public",true).limit(300).abortSignal(corte.signal);
  if(pe) throw pe;
  const names=new Map((profs||[]).map(p=>[p.user_id,p.username])), ids=[...names.keys()];
  const {data:gs}=ids.length?await supa.from("garages").select("user_id,cars:data->cars,profile:data->profile").in("user_id",ids).abortSignal(corte.signal):{data:[]};
  pesada=null; if(!gs) throw new Error("sin garages");   // un error no se guarda como "0 coleccionistas"
  const cols=(gs||[]).map(g=>({username:names.get(g.user_id),cars:Array.isArray(g.cars)?g.cars:[],profile:g.profile})).filter(x=>x.username&&x.cars.length);
  let stories=0; try{ const r=await supa.from("stories").select("id",{count:"exact",head:true}); stories=r.count||0; }catch(e){}
  // colecciones públicas con 8+ coches con foto; rota una por semana
  const ok=cols.map(x=>({...x,cars:x.cars.filter(c=>firstImg(c))})).filter(x=>x.cars.length>=8).sort((a,b)=>a.username.localeCompare(b.username)), f=ok.length?ok[wk%ok.length]:null;
  return {n:cols.length,cars:cols.reduce((a,x)=>a+x.cars.length,0),value:cols.reduce((a,x)=>a+x.cars.reduce((q,c)=>q+(Number(c.price)||0),0),0),stories,
    featured:f?{username:f.username,profile:f.profile,cars:f.cars.map(slimCar)}:null};
}
function communityData(paint){
  if(!communityP||paint) communityP=swr("comunidad",fetchCommunity,(v)=>{ if(paint) paint(v); },6*36e5).catch(e=>{ communityP=null; throw e; });
  return communityP;
}
async function homeExtras(){
  if(!supa) return;
  const board=swr("tabla-semana",()=>gmFetchBoard("draft","week"),r=>{ weekRows=r||[]; paintWeek(); }).catch(()=>{});
  try{ await communityData(paintCommunity); }catch(e){}
  await board;
}
let homeCommunity=null, weekRows=[];
function paintCommunity(d){
  if(!d) return; homeCommunity=d;
  if(d.featured) gmFeatured={username:d.featured.username,cars:d.featured.cars.map(c=>normalizeCar({...c}))};
  const st=$("#homeStats");
  if(st) st.innerHTML=[[d.n,"coleccionistas"],[d.cars,"coches en colecciones"],[gmUsd(d.value),"en valor estimado"],[d.stories,"historias"]]
    .map(([v,k])=>`<div class="hm-stat"><b>${typeof v==="number"?v.toLocaleString("en-US"):v}</b><span>${k}</span></div>`).join("");
  // colección destacada: la de la semana (la misma con la que se juega sin cuenta)
  const f=d.featured, box=$("#homeFeat"), fc=f?{...f,value:f.cars.reduce((a,c)=>a+(Number(c.price)||0),0)}:null;
  if(box&&fc){
    const cover=(fc.profile&&fc.profile.img)||fc.cars.map(firstImg).find(Boolean)||"";
    const top=fc.cars.slice().sort((a,b)=>avg(b)-avg(a)).slice(0,3);
    box.innerHTML=`<article class="hm-feat">
      <div class="gm-start-k">Colección de la semana</div>
      <a class="hm-feat-ph" href="#u/${encodeURIComponent(fc.username)}">${gmPh(cover)}</a>
      <div class="hm-feat-row"><div><h3>@${esc(fc.username)}</h3><div class="hm-feat-m">${fc.cars.length} coches · ${gmUsd(fc.value)}</div></div>${plateSVG(plateText(fc.username),"plate")}</div>
      <div class="hm-feat-top">${top.map(c=>`<span>${gmPh(firstImg(c))}<i>${esc(gmName(c))}</i></span>`).join("")}</div>
      <div class="gm-actions" style="margin-top:6px"><a class="btn primary" href="#u/${encodeURIComponent(fc.username)}">Ver la colección</a><button class="btn" onclick="currentAct='five';showTab('activities')">Jugar con ella</button></div>
    </article>`;
  }
  paintWeek();
}
// reto de la semana: el mejor draft de la semana
function paintWeek(){
  const wk=$("#homeWeek"); if(!wk) return;
  const f=homeCommunity&&homeCommunity.featured, rows=weekRows;
  wk.innerHTML=`<article class="hm-week"><div class="gm-start-k">Reto de la semana</div>
    <h3>Garaje de ensueño</h3><p>Cinco rondas, un presupuesto y dos reglas. ¿Quién arma el mejor garaje esta semana?</p>${f?`<div class="hm-wk-cars">${gmShuffle(f.cars).slice(0,3).map((c,i)=>`<span>${gmPh(firstImg(c))}<i>${i+1}</i></span>`).join("")}</div>`:""}
    <ol class="gm-board-l">${rows.slice(0,3).map((r,i)=>`<li><span class="gm-b-pos">${i+1}</span>${r.avatar?`<img class="av" src="${esc(r.avatar)}" alt="">`:`<span class="av av-empty"></span>`}<a class="gm-b-user" href="#u/${encodeURIComponent(r.username)}">@${esc(r.username)}</a><b>${r.val} pts</b></li>`).join("")||`<li class="gm-note">Nadie ha jugado esta semana. El primero se queda con el primer lugar.</li>`}</ol>
    <div class="gm-actions"><button class="btn primary" onclick="currentAct='five';showTab('activities')">Jugar el reto</button></div></article>`;
}
let homeAt=0;
async function renderHome(){
  const v=$("#tab-home"); if(!v)return;
  // la portada (título, foto y botones) ya viene escrita en index.html: aquí solo cambia lo que depende de ti
  const key=[session?session.user.id:"",adminUnlocked,LANG_CODE()].join("|"), rest=$("#homeRest");
  if(window.initHeroShowroom) window.initHeroShowroom();
  if(rest.dataset.key===key){ if(Date.now()-homeAt>3e5) homeData(); else{ restartStoryTimer(); if(supa&&!homeCommunity&&!communityP) idle(homeExtras,1500); } return; }   // ya está dibujada: volver a Inicio es inmediato
  rest.dataset.key=key;
  $("#heroCta").innerHTML=`${session?`<button class="btn primary" onclick="showTab('garage')">Mi garage</button>`:`<button class="btn primary" onclick="openAuth('signup')">Crear mi garage</button>`}
          <button class="btn" onclick="currentAct='zoom';showTab('activities')">Jugar sin cuenta</button>`;
  rest.innerHTML=`
    <section class="hm-stats" id="homeStats" aria-label="La comunidad en cifras"></section>
    ${session?"":`<section class="home-sec hm-how" aria-labelledby="how-h">
      <div class="home-sechead"><h2 id="how-h">Cómo funciona</h2></div>
      <ol class="hm-steps">
        <li><span class="hm-n">01</span><b>Arma tu garage</b><p>Agrega coches del catálogo de la comunidad en un toque, con sus versiones, colores y fotos. O súbelos desde cero.</p></li>
        <li><span class="hm-n">02</span><b>Califica y ordena</b><p>Seis criterios por coche, tu tier list, tu Top 100 y un catálogo en PDF para presumir.</p></li>
        <li><span class="hm-n">03</span><b>Compite y presume</b><p>Juegos, ranking semanal, Spec Battle y tu placa personal de coleccionista.</p><div class="hm-plate">${plateSVG("TU/PLACA","plate")}</div></li>
      </ol>
    </section>`}
    <div class="home-sec hm-duo"><div id="homeFeat"></div><div id="homeWeek"></div></div>
    <div class="home-sec">
      <div class="home-sechead"><h2>Publicados recientemente</h2><button class="link" onclick="showTab('market')">Ver todo →</button></div>
      <div id="home-cars" class="grid">${skelCards(6)}</div>
    </div>
    <section class="dayc" id="home-day" aria-label="El clásico del día"></section>
    <section class="trif" aria-labelledby="trif-h">
      <div class="trif-in">
        <header class="trif-head">
          <div class="trif-k">Podcast</div>
          <h2 id="trif-h" class="trif-word">Trifoglio</h2>
        </header>
        <div class="trif-grid">
          <div class="trif-player">${ytLite("https://www.youtube-nocookie.com/embed/videoseries?list=UUQlYk6kGVgBBQlusZYBkGYA","Trifoglio Podcast","")}</div>
          <div class="trif-side">
            <p class="trif-lead">Tres amigos apasionados por los autos: historias, debates y cultura automotriz.</p>
            <p class="trif-sub">Nuevos episodios seguido, en YouTube. ¿Le ganas a los de Trifoglio adivinando coches por un detalle?</p>
            <button class="btn" onclick="currentAct='zoom';showTab('activities')">Jugar ¿Qué coche es?</button>
            <a class="btn primary" href="https://www.youtube.com/@TrifoglioPodcast?sub_confirmation=1" target="_blank" rel="noopener noreferrer">Suscríbete en YouTube</a>
            <nav class="trif-links" aria-label="Trifoglio en redes">
              <a href="https://www.youtube.com/@TrifoglioPodcast" target="_blank" rel="noopener noreferrer"><span>Ver el canal</span><span aria-hidden="true">↗</span></a>
              <a href="https://www.instagram.com/trifoglio.pod" target="_blank" rel="noopener noreferrer"><span>@trifoglio.pod</span><span aria-hidden="true">↗</span></a>
            </nav>
          </div>
        </div>
      </div>
    </section>
    <div class="home-sec">
      <div class="home-sechead"><h2>Historias y artículos</h2><button class="link" onclick="showTab('historia')">Ver todo →</button></div>
      <div id="home-stories"><div class="skel" style="height:460px;border-radius:16px"></div></div>
    </div>
    <div class="home-sec">
      <div class="home-sechead"><h2>El mercado, en video</h2><a href="https://www.hagerty.com/media/" target="_blank" rel="noopener noreferrer">Más en Hagerty →</a></div>
      <div id="home-market" class="mv-wrap"></div>
    </div>
    <div class="home-sec">
      <div class="home-sechead"><h2>Explora</h2></div>
      <div class="home-tiles">
        <button class="home-tile" onclick="showTab('battle')"><span class="ic"></span><span class="t">Spec Battle</span><span class="d">Enfrenta dos coches y elige al ganador.</span></button>
        <button class="home-tile" onclick="showTab('market')"><span class="ic"></span><span class="t">Marketplace</span><span class="d">Añade coches que la comunidad publicó.</span></button>
        <button class="home-tile" onclick="showTab('discover')"><span class="ic"></span><span class="t">Comunidad</span><span class="d">Colecciones y coleccionistas.</span></button>
        <button class="home-tile" onclick="showTab('activities')"><span class="ic"></span><span class="t">Juegos</span><span class="d">Draft, tier list, torneo, duelos y quiz.</span></button>
      </div>
    </div>`;
  revealScan();
  if(!supa){ const hc=$("#home-cars"); if(hc)hc.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Conéctate para ver lo más reciente.</p>'; const hs=$("#home-stories"); if(hs)hs.innerHTML=''; renderMarketVideos(); return; }
  homeData();
}
// datos de la portada: primero lo guardado, luego lo nuevo (solo se redibuja lo que cambió)
function homeData(){
  homeAt=Date.now();
  const ok=r=>{ if(r.error) throw r.error; return r.data||[]; };
  swr("inicio-coches",async()=>ok(await supa.from("catalog").select("key,brand,name,year,image,variants").order("created_at",{ascending:false}).limit(12)),paintHomeCars)
    .catch(()=>{ const box=$("#home-cars"); if(box)box.innerHTML='<p style="color:var(--accent);font-size:13px">Error al cargar.</p>'; });
  const historias=()=>swr("inicio-historias",async()=>ok(await supa.from("stories").select("*").order("created_at",{ascending:false}).limit(6)),v=>{ homeStories=v; storyShowIdx=0; renderStoryShow(); restartStoryTimer(); })
    .catch(()=>{ const box=$("#home-stories"); if(box)box.innerHTML='<p style="color:var(--accent);font-size:13px">Error al cargar.</p>'; });
  idle(historias,400);   // después de los coches: hay historias viejas con la foto dentro de la base y pesan
  renderDayCar();
  renderMarketVideos();
  idle(homeExtras,1500);
}
function paintHomeCars(list){
  homeCars=list||[]; const box=$("#home-cars"); if(!box) return;
  box.innerHTML = homeCars.length ? homeCars.map((e,i)=>`<article class="car" style="cursor:pointer" onclick="openHomeCar(${i})">
        <div class="ph">${e.image?`<img src="${esc(th(e.image,360))}" alt="${esc(((e.brand||"")+" "+(e.name||"")).trim())}" decoding="async"${i<4?"":' loading="lazy"'}>`:`<div class="noimg"></div>`}${adminUnlocked?`<button class="admin-del" title="Borrar (admin)" onclick="adminDeleteHomeCar(event,${i})">Borrar</button>`:''}${catStrip(e)}</div>
        <div class="body"><div class="nm">${esc(e.name||"")}</div>
          <div class="meta"><b>${esc(e.brand||"")}</b> <span>${esc(e.year||"")}</span></div></div>
      </article>`).join("") : '<p style="color:var(--ink-faint);font-size:13px">Aún no hay coches. ¡Sé el primero en publicar!</p>';
  paintHomeTiles();
}
window.addEventListener("thumbs-off",()=>{ paintHomeTiles(); renderStoryShow(); });
/* ---------- El clásico del día: un auto anterior a 1990 del catálogo, fijo durante todo el día ---------- */
let dayCar=null;
async function renderDayCar(){
  const box=$("#home-day"); if(!box||!supa) return;
  const d=new Date(), hoy=d.toDateString(), saved=await kv.get("clasico-del-dia");
  try{
    if(saved&&saved.hoy===hoy){ dayCar=saved.car; return paintDayCar(box,d); }
    const {data}=await supa.from("catalog").select("key,brand,name,year,image").not("image","is",null).gte("year","1901").lt("year","1990").order("key").limit(400);
    const pool=(data||[]).filter(e=>e.image&&parseInt(e.year,10)>1900&&parseInt(e.year,10)<1990);
    if(!pool.length){ box.remove(); return; }
    const seed=d.getFullYear()*1000+Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);
    pool.sort((a,b)=>String(a.key).localeCompare(String(b.key)));
    dayCar=pool[seed%pool.length]; kv.set("clasico-del-dia",{hoy,car:dayCar});
    paintDayCar(box,d);
  }catch(e){ box.remove(); }
}
function paintDayCar(box,d){
    const fecha=d.toLocaleDateString(LANG_CODE(),{weekday:"long",day:"numeric",month:"long"});
    box.innerHTML=`<div class="dayc-ph" onclick="openDayCar()"><img src="${esc(th(dayCar.image,700))}" alt="${esc((dayCar.brand||"")+" "+(dayCar.name||""))}" loading="lazy" decoding="async"></div>
      <div class="dayc-tx">
        <div class="dayc-k">El clásico del día · ${esc(fecha)}</div>
        <h2 class="dayc-nm">${esc(dayCar.name||"")}</h2>
        <div class="dayc-mt">${esc(dayCar.brand||"")} <span>${esc(String(dayCar.year||""))}</span></div>
        <p>Una pieza del catálogo de la comunidad, elegida para hoy. Mañana habrá otra.</p>
        <div class="cta"><button class="btn primary" onclick="openDayCar()">Agregar a mi garage</button><button class="btn" onclick="showTab('market')">Ver Marketplace</button></div>
      </div>`;
    revealScan();
}
/* accesos de "Explora" con fotos de la comunidad de fondo */
function paintHomeTiles(){
  const pics=(homeCars||[]).filter(e=>e.image); if(!pics.length) return;
  document.querySelectorAll(".home-tile").forEach((t,k)=>{ const e=pics[(k*3+2)%pics.length]; t.style.setProperty("--img",'url("'+String(th(e.image,360)).replace(/["\\]/g,"")+'")'); t.classList.add("has-img"); });
}
function openDayCar(){ if(!dayCar)return; mkData=[dayCar]; addFromCatalog(0); }
function LANG_CODE(){ return (window.__i18n&&window.__i18n.lang==="en")?"en-US":"es-MX"; }
/* ---------- revelado suave al entrar en pantalla ---------- */
let revealSeen=false;
const revealIO=("IntersectionObserver" in window)?new IntersectionObserver(es=>es.forEach(e=>{ revealSeen=true; if(e.isIntersecting){ e.target.classList.add("in"); revealIO.unobserve(e.target); } }),{rootMargin:"0px 0px -8% 0px"}):null;
function revealScan(){
  document.querySelectorAll(".home-sec:not(.rv),.trif:not(.rv),.dayc:not(.rv),.gstats:not(.rv),.tl-dec:not(.rv),.st-article:not(.rv)").forEach(el=>{
    el.classList.add("rv"); if(revealIO) revealIO.observe(el); else el.classList.add("in");
    setTimeout(()=>{ if(!revealSeen) el.classList.add("in"); },3000);   // respaldo: nunca dejar contenido oculto
  });
}
/* fundido de fotos al terminar de cargar */
document.addEventListener("load",e=>{ const t=e.target; if(t&&t.tagName==="IMG") t.classList.add("ld"); },true);
function openHomeCar(i){ if(!homeCars[i])return; mkData=homeCars.slice(); addFromCatalog(i); }
function openStoryView(id){
  const s=(homeStories||[]).find(x=>String(x.id)===String(id)); if(!s)return;
  const d=s.created_at?new Date(s.created_at).toLocaleDateString():"";
  const imgs=(s.images||[]).map(im=>`<img src="${esc(im)}" style="cursor:pointer;width:100%;border-radius:10px;border:1px solid var(--line);margin-top:8px" onclick="stBig('${esc(im)}')">`).join("");
  $("#promptModal").innerHTML=`<div class="mh"><h3>${esc(s.title||"Sin título")}</h3><button class="iconbtn" onclick="dismissTop()">×</button></div>
    <div class="mb">
      <div style="font-size:12px;color:var(--ink-faint);margin-bottom:10px">por @${esc(s.username||"anónimo")}${d?` · ${d}`:""}${s.car?` · ${esc(s.car)}`:""}</div>
      ${s.body?`<div style="font-size:14.5px;color:var(--ink-dim);white-space:pre-wrap;line-height:1.6">${esc(s.body)}</div>`:""}
      ${imgs}
      <div style="margin-top:16px"><button class="btn ghost sm" onclick="closeAll();showTab('historia')">Ver todas las historias →</button></div>
    </div>`;
  $("#promptScrim").classList.add("show");
}
function stBig(src){ const el=$("#stLightboxImg"); if(el){ el.src=src; $("#stLightbox").classList.add("show"); } }
/* ======================================================================
   HERO — rota entre varias fotos con crossfade
   ====================================================================== */
let heroTimer=null;
const HERO_LABELS=["Ferrari 599 GTO","Porsche 911 Carrera","Audi R8 V10","BMW M3","Mercedes-AMG E63 · BMW M5","Chevrolet Corvette Z06","Shelby GT350 · Nissan Z","Porsche 911 GT3 RS · McLaren 720S","BMW M4","Night Meet"];
function stopHeroRotator(){ if(heroTimer){ clearInterval(heroTimer); heroTimer=null; } }
function loadHeroSlide(el){ if(el && !el.dataset.loaded){ const s=el.getAttribute("data-src"); if(s){ el.style.backgroundImage="url('"+s+"')"; el.dataset.loaded="1"; } } }
function updateHeroLabel(i){ const c=$("#heroCap"); if(c) c.textContent=HERO_LABELS[i]||""; }
function startHeroRotator(){
  stopHeroRotator();
  const bg=$("#heroBg"); if(!bg)return;
  const slides=Array.prototype.slice.call(bg.querySelectorAll(".hero-slide")); if(!slides.length)return;
  let i=0;
  loadHeroSlide(slides[0]); slides[0].classList.add("on"); updateHeroLabel(0);  // solo carga la 1ª al abrir
  loadHeroSlide(slides[1]);                                                     // precarga la 2ª
  if(slides.length<2)return;
  heroTimer=setInterval(()=>{
    const nx=(i+1)%slides.length;
    loadHeroSlide(slides[nx]); loadHeroSlide(slides[(nx+1)%slides.length]);      // carga la siguiente + precarga la de después
    slides[i].classList.remove("on"); slides[nx].classList.add("on");
    i=nx; updateHeroLabel(i);
  },5000);
}
function skelCards(n){ let s=""; for(let k=0;k<n;k++) s+='<article class="skel-card"><div class="ph skel"></div><div class="b"><div class="skel skel-line" style="width:70%"></div><div class="skel skel-line" style="width:45%"></div></div></article>'; return s; }
/* ======================================================================
   HISTORIAS — slideshow grande en Inicio
   ====================================================================== */
let storyShowIdx=0, storyShowTimer=null;
function stopStoryTimer(){ if(storyShowTimer){ clearInterval(storyShowTimer); storyShowTimer=null; } }
function restartStoryTimer(){ stopStoryTimer(); if((homeStories||[]).length>1) storyShowTimer=setInterval(()=>{ storyShowIdx++; renderStoryShow(); },6500); }
function renderStoryShow(){
  const box=$("#home-stories"); if(!box)return;
  const arr=homeStories||[];
  if(!arr.length){ box.innerHTML='<p style="color:var(--ink-faint);font-size:13px">Aún no hay historias. ¡Escribe la primera!</p>'; return; }
  if(storyShowIdx>=arr.length)storyShowIdx=0; if(storyShowIdx<0)storyShowIdx=arr.length-1;
  const s=arr[storyShowIdx];
  const cover=(s.images&&s.images[0])||"";
  const d=s.created_at?new Date(s.created_at).toLocaleDateString():"";
  const multi=arr.length>1;
  box.innerHTML=`<div class="story-show">
    <div class="ss-slide" ${cover?`style="background-image:url('${esc(th(cover,1100))}')"`:''} onclick="openStoryView('${s.id}')">
      ${cover?'':'<div class="ss-noimg"></div>'}
      <div class="ss-grad"></div>
      ${multi?`<button class="ss-arrow l" onclick="event.stopPropagation();storyShowNav(-1)" aria-label="Anterior">‹</button>
               <button class="ss-arrow r" onclick="event.stopPropagation();storyShowNav(1)" aria-label="Siguiente">›</button>`:''}
      <div class="ss-content">
        <div class="ss-meta">por @${esc(s.username||"anónimo")}${d?` · ${d}`:""}${s.car?` · ${esc(s.car)}`:""}</div>
        <div class="ss-title">${esc(s.title||"Sin título")}</div>
        ${s.body?`<div class="ss-ex">${esc(s.body)}</div>`:''}
        <button class="btn primary" onclick="event.stopPropagation();openStoryView('${s.id}')">Leer historia →</button>
      </div>
    </div>
    ${multi?`<div class="ss-dots">${arr.map((_,i)=>`<button class="ss-dot${i===storyShowIdx?' on':''}" onclick="storyShowGo(${i})" aria-label="Historia ${i+1}"></button>`).join("")}</div>`:''}
  </div>`;
}
function storyShowNav(dir){ storyShowIdx+=dir; renderStoryShow(); restartStoryTimer(); }
function storyShowGo(i){ storyShowIdx=i; renderStoryShow(); restartStoryTimer(); }
/* ======================================================================
   MERCADO EN VIDEO — embeds de YouTube (contenido externo)
   ====================================================================== */
const MARKET_VIDS=[
  {id:"oHgZPcF8Pf8", t:"11 coches de colección que despegarían en 2026", src:"Hagerty"},
  {id:"rYGdo17euYA", t:"Tendencias de precios de clásicos: ¿qué dicen los datos?", src:"YouTube"},
  {id:"p0-G6m2Ywes", t:"Por qué suben los precios de los coches de colección", src:"YouTube"}
];
let marketVidIdx=0;
function renderMarketVideos(){
  const box=$("#home-market"); if(!box)return;
  const v=MARKET_VIDS[marketVidIdx]||MARKET_VIDS[0];
  box.innerHTML=`
    <div class="mv-frame">${ytLite("https://www.youtube-nocookie.com/embed/"+v.id,esc(v.t),"https://i.ytimg.com/vi/"+v.id+"/hqdefault.jpg")}</div>
    <div class="mv-list">
      ${MARKET_VIDS.map((x,i)=>`<button class="mv-item${i===marketVidIdx?' on':''}" onclick="marketVidGo(${i})">
        <div class="mv-thumb"><img src="https://i.ytimg.com/vi/${x.id}/mqdefault.jpg" loading="lazy" alt=""></div>
        <div class="mv-txt"><div class="mv-t">${esc(x.t)}</div><div class="mv-s">${esc(x.src)} · YouTube</div></div>
      </button>`).join("")}
    </div>`;
}
function marketVidGo(i){ marketVidIdx=i; renderMarketVideos(); }
window.addEventListener("hashchange",()=>{
  // moverse dentro de Precio de Calle o volver a "#" no vuelve a descargar todo
  if(booted&&!viewing&&/^#calle(\/|$)/.test(location.hash)) return showTab("calle");
  if(booted&&!viewing&&location.hash==="") return;
  if(booted&&!viewing&&/^#reto\/[a-z0-9]{5}$/i.test(location.hash)){ currentAct="sala"; return showTab("activities"); }
  routeAndLoad();
});
/* ======================================================================
   BOOT
   ====================================================================== */
(async function init(){
  renderThemes();
  wire();
  initSupabase();
  await routeAndLoad();
  revisarEnlace();
})();
