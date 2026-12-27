/* ======================================================================
   REGLAS — qué coches entran al catálogo público (Marketplace, Inicio, juegos) y cuáles no.
   En tu garage guardas lo que quieras; estas reglas solo deciden qué se le muestra a los demás.
   La base de datos aplica las mismas (supabase/rendimiento-y-reglas.sql): si cambias algo aquí, cámbialo allá.
   ====================================================================== */
const MARCAS_CATALOGO=("Abarth|AC|Acura|Alfa Romeo|Alfaholics|Allard|Alpina|Alpine|Amphicar|Apollo|Ariel|Aston Martin|Auburn|Audi|Austin|Austin-Healey|Autobianchi|Autozam|BAC|Bentley|Bitter|Bizzarrini|BMW|Borgward|Brabham|Brabus|Bristol|Bugatti|Buick|BYD|Cadillac|Caterham|Chevrolet|Chrysler|Cisitalia|Citroën|Cizeta|Cord|Cupra|Czinger|Daewoo|Daihatsu|Datsun|De Tomaso|Delage|Delahaye|Delorean|Denza|Dino|Dodge|Donkervoort|DS|Duesenberg|Eagle|Edsel|Facel Vega|Ferrari|Fiat|Fisker|Ford|Genesis|Ginetta|Glickenhaus|GMC|Gordon Murray|Gumpert|Hennessey|Hillman|Hispano-Suiza|Holden|Honda|Horch|HSV|Hudson|Hummer|Hyundai|Infiniti|International|Isdera|Iso|Isuzu|Jaguar|Jeep|Jensen|Kia|Koenigsegg|KTM|Lada|Lagonda|Lamborghini|Lancia|Land Rover|Lexus|Lincoln|Lister|Lotus|Lucid|Lynk & Co|Marcos|Maserati|Mastretta|Matra|Maybach|Mazda|McLaren|Mercedes-Benz|Mercury|MG|Microcar|Mini|Mitsubishi|Mitsuoka|Morgan|Morris|Nio|Nissan|Noble|NSU|Oldsmobile|Opel|Packard|Pagani|Panhard|Panoz|Peugeot|Pininfarina|Plymouth|Polestar|Pontiac|Porsche|Puch|Radical|RAM|Range Rover|Renault|Rezvani|Rimac|Rivian|Rolls-Royce|Rover|RUF|Saab|Saleen|Saturn|Scion|SEAT|Shelby|Simca|Singer|Skoda|Smart|Spyker|SSC|Studebaker|Stutz|Subaru|Sunbeam|Suzuki|Talbot|Tatra|Tesla|Toyota|Triumph|Tucker|TVR|Ultima|VAM|Vauxhall|Vector|Venturi|Volkswagen|Volvo|W Motors|Westfield|Wiesmann|Willys|Xiaomi|Zagato|Zeekr|Zenvo").split("|");
const reglaNorm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const MARCA_ALIAS={"vw":"Volkswagen","mercedes":"Mercedes-Benz","mercedes amg":"Mercedes-Benz","mercedes maybach":"Maybach","amg":"Mercedes-Benz","chevy":"Chevrolet","corvette":"Chevrolet","landrover":"Land Rover","rolls royce":"Rolls-Royce","rolls":"Rolls-Royce","aston":"Aston Martin","alfa":"Alfa Romeo","lambo":"Lamborghini","austin healey":"Austin-Healey","mini cooper":"Mini","gma":"Gordon Murray","gordon murray automotive":"Gordon Murray","hispano suiza":"Hispano-Suiza","bmw alpina":"Alpina","bmw m":"BMW","dmc":"Delorean"};
const MARCA_SET=new Map(MARCAS_CATALOGO.map(b=>[reglaNorm(b),b]));
const marcaOficial=b=>{ const n=reglaNorm(b); return MARCA_SET.get(n)||MARCA_ALIAS[n]||null; };

// lo que no es un coche, aunque comparta marca (Honda, BMW y Suzuki también hacen motos)
const NO_COCHE=/\b(moto(s|cicleta|cicletas|neta)?|motorcycle|scooter|cuatrimoto|atv|razr|can ?am|maverick x3|cbr ?\d*|gsx ?r?\d*|hayabusa|goldwing|gold wing|r ?1[12]50 ?gs|s ?1000 ?rr|reloj(es)?|casa|departamento|depa|terreno|rancho|yate|lancha|remolque|tractor|rines?|llantas?|parrilla|facia|motor completo|transmision completa|refacci(on|ones)|autopartes|en partes|por partes|playera|gorra|hot ?wheels|escala 1 ?\d\d)\b/;
const TEXTO_VENTA=/\b(vendo|se vende|en venta|whats(app)?|wats|llamar|informes|inbox|contado|enganche|mensualidades|financiamiento|cambio por|negociable|remato|urge)\b|https?:|www\.|\.com\b|(?:\d[\s.-]?){10,}|\$\s?\d/i;
const GROSERIAS=/\b(puta|puto|pendej\w*|verga|cabron\w*|chinga\w*|culer\w*|mierda|fuck\w*|shit|bitch|nigg\w*|porn\w*|xxx|nude)\b/;
const ANIO_MIN=1885, anioMax=()=>new Date().getFullYear()+2;

/* Revisa un coche. Devuelve {ok, faltan:[…]} con cada motivo en palabras claras. extra = marcas que la dueña agregó. */
function revisarCatalogo(c,extra){
  const faltan=[], name=String(c.name||"").trim(), brand=String(c.brand||"").trim(), txt=reglaNorm(brand+" "+name), crudo=brand+" "+name;
  const fotos=[c.image,...(c.specs||[]).flatMap(s=>s.images||[])].filter(u=>/^https?:/.test(String(u||"")));
  const y=/^\d{4}$/.test(String(c.year||"").trim())?Number(c.year):0;
  if(NO_COCHE.test(txt)) faltan.push("no parece un coche (motos, relojes, casas y piezas no entran)");
  if(GROSERIAS.test(txt)) faltan.push("el nombre tiene palabras que no se permiten");
  if(TEXTO_VENTA.test(crudo)) faltan.push("el nombre parece un anuncio: deja solo el modelo, sin teléfonos, ligas ni precios");
  if(!brand) faltan.push("falta la marca");
  else if(!marcaOficial(brand)&&!(extra||[]).some(b=>reglaNorm(b)===reglaNorm(brand))) faltan.push(`no conocemos la marca “${brand}”`);
  if(!name) faltan.push("falta el modelo");
  else if(name.length>80||/^[\W_]+$/.test(name)||(reglaNorm(name)===reglaNorm(brand))) faltan.push("el modelo no se entiende");
  if(!y) faltan.push("falta el año");
  else if(y<ANIO_MIN||y>anioMax()) faltan.push(`el año ${y} no es posible`);
  if(!fotos.length) faltan.push("falta una foto");
  return {ok:!faltan.length,faltan};
}
const REGLAS_TEXTO=[
  ["Entra","Cualquier coche de calle, clásico, de carreras o prototipo de una marca conocida, con modelo, año y al menos una foto."],
  ["No entra","Motos, relojes, casas, piezas, coches a escala y todo lo que no sea un coche."],
  ["Nombre limpio","Solo el modelo (“458 Speciale”). Sin teléfonos, ligas, precios, “vendo” ni groserías."],
  ["Generación automática","Escribe “911”, “996” o “996.1”: con el año y la versión sabemos cuál es y se guarda con un solo nombre. Si hay duda, te preguntamos."],
  ["Sin repetidos","Si el coche ya está en el catálogo, tus colores y fotos se suman a esa ficha en lugar de crear otra."],
  ["Tu garage es tuyo","Lo que no cumple se guarda igual en tu garage; solo no se publica para los demás."],
];
if(typeof module!=="undefined") module.exports={MARCAS_CATALOGO,marcaOficial,revisarCatalogo,reglaNorm};
