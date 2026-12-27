/* ============================================================
   i18n — inglés por defecto, con opción de español.
   No toca el código de la app: traduce la interfaz en vivo
   (nodos de texto + placeholder/title) español → inglés.
   ============================================================ */
(function(){
  var LANG="en";
  try{ LANG = localStorage.getItem("mg-lang") || (/^es\b/i.test(navigator.language||"")?"es":"en"); }catch(e){}

  var DICT = {
    // alta por foto, reglas del catálogo y aviso de versión
    "Empieza con una foto":"Start with a photo",
    "Súbela o arrástrala: buscamos marca, modelo, año, color y specs por ti":"Upload or drop it: we find make, model, year, color and specs for you",
    "o pega un título, una liga o un anuncio":"or paste a title, link or listing",
    "Llenar":"Fill in",
    "Viendo qué coche es…":"Working out which car it is…",
    "Lo reconocimos":"We recognized it",
    "Probablemente es":"It's probably",
    "No estamos seguros":"We're not sure",
    "También podría ser":"It could also be",
    "Foto agregada":"Photo added",
    "Buscar esta foto en Google ↗":"Search this photo on Google ↗",
    "Copia el título del resultado que sea tu coche.":"Copy the title of the result that matches your car.",
    "Usar specs":"Use specs",
    "Reglas":"Rules",
    "Se publicará en el catálogo.":"It will be published to the catalog.",
    "Qué entra al catálogo":"What gets into the catalog",
    "Entra":"Allowed",
    "No entra":"Not allowed",
    "Nombre limpio":"Clean name",
    "Sin repetidos":"No duplicates",
    "Tu garage es tuyo":"Your garage is yours",
    "Cualquier coche de calle, clásico, de carreras o prototipo de una marca conocida, con modelo, año y al menos una foto.":"Any road car, classic, race car or prototype from a known make, with model, year and at least one photo.",
    "Motos, relojes, casas, piezas, coches a escala y todo lo que no sea un coche.":"Motorcycles, watches, houses, parts, scale models and anything that isn't a car.",
    "Solo el modelo (“458 Speciale”). Sin teléfonos, ligas, precios, “vendo” ni groserías.":"Just the model (“458 Speciale”). No phone numbers, links, prices, sales talk or swearing.",
    "Si el coche ya está en el catálogo, tus colores y fotos se suman a esa ficha en lugar de crear otra.":"If the car is already in the catalog, your colors and photos are added to it instead of creating another one.",
    "Lo que no cumple se guarda igual en tu garage; solo no se publica para los demás.":"Anything that doesn't qualify is still saved in your garage; it just isn't published.",
    "Inicia sesión para identificar la foto automáticamente.":"Sign in to identify the photo automatically.",
    "Ya se usaron las identificaciones de hoy.":"Today's identifications are used up.",
    "Por ahora no pudimos identificarla solos.":"We couldn't identify it on our own this time.",
    "Hay una versión nueva de la página":"There's a new version of the page",
    "Actualizar":"Update",
    "Se guarda en este navegador. Con cuenta, también entra al catálogo.":"Saved in this browser. With an account it also goes into the catalog.",
    // Precio de Calle (precio-calle.js) y Marketplace
    "Marketplace":"Marketplace","Precio de Calle":"Street Price","Precio":"Price","Lo que de verdad piden por autos de entusiasta en México.":"What enthusiast cars really list for in Mexico.","Lo que de verdad piden por autos de entusiasta en México. Contamos autos, no anuncios: si el mismo coche está en tres agencias, cuenta una vez.":"What enthusiast cars really list for in Mexico. We count cars, not ads: if the same car is listed at three dealers, it counts once.","Autos en venta":"Cars for sale","Anuncios":"Listings","Fuentes":"Sources","Actualizado":"Updated","Buscar: 993, GT3, Testarossa…":"Search: 993, GT3, Testarossa…","Todos los modelos":"All models","Cualquier caja":"Any gearbox","Todos los segmentos":"All segments","Más recientes":"Newest","Precio: menor a mayor":"Price: low to high","Precio: mayor a menor":"Price: high to low","Año: más antiguos":"Year: oldest","Año: más nuevos":"Year: newest","Menos km":"Lowest mileage","Nada con esos filtros.":"Nothing matches those filters.","Todavía no hay autos":"No cars yet","En cuanto corra la primera captura de las fuentes, aquí aparece el mercado.":"As soon as the first source capture runs, the market shows up here.","Por modelo":"By model","Autos (n)":"Cars (n)","Mediana pedida":"Median asking price","Datos insuficientes":"Not enough data","Datos por confirmar":"Data to be confirmed","Precio a tratar":"Price on request","Sin precio":"No price","Sin dato":"No data","Kilometraje":"Mileage","Transmisión":"Transmission","Color exterior":"Exterior color","Interior":"Interior","Factura":"Invoice","Origen":"Origin","Dueños":"Owners","Servicios":"Service history","Placas de auto antiguo":"Antique plates","Registrado":"On file","De dónde sale esta información":"Where this information comes from","Ver anuncio original ↗":"View original listing ↗","Activo":"Active","Ya no aparece":"No longer listed","Vendido (confirmado)":"Sold (confirmed)","Vendido (inferido)":"Sold (inferred)","Republicado":"Relisted","Versión por confirmar":"Version to be confirmed","versión por confirmar":"version to be confirmed","De agencia":"Dealer invoice","De aseguradora":"Insurer invoice","Refacturado":"Re-invoiced","Nacional":"Domestic","Importado":"Imported","Fronterizo":"Border-zone","Legalizado":"Legalized","En agencia, completos":"Dealer, complete","En agencia, parciales":"Dealer, partial","Taller externo":"Independent shop","Sin historial":"No records","Modernos":"Modern","Exóticos":"Exotic","Gran Turismo":"Grand Touring","Ultra-lujo":"Ultra-luxury","Doble embrague":"Dual-clutch","Automatizada":"Automated manual","Automática":"Automatic","· negociable":"· negotiable","No se pudo cargar el mercado":"Couldn't load the market","Reintentar":"Retry","No se pudo cargar Precio de Calle":"Couldn't load Street Price","Revisa tu conexión y vuelve a intentar.":"Check your connection and try again.","Falta el tipo de cambio FIX de Banxico":"Banxico FIX exchange rate not loaded yet","Moneda":"Currency",
    // header / tabs
    "MI":"MY","GARAGE":"GARAGE","colección personal":"personal collection",
    "Garage":"Garage","Manejados IRL":"Driven IRL","Actividades":"Activities",
    "Marketplace":"Marketplace","Historia":"Stories",
    // sort / toolbar
    "Mejor promedio":"Best average","Nombre (A-Z)":"Name (A-Z)","Estilo":"Style",
    "Coleccionable":"Collectible","Historia":"History","Importancia histórica":"Historical importance",
    "Rendimiento":"Performance","Exclusividad":"Exclusivity","Deseo":"Desire","Deseo personal":"Personal desire",
    "Valor (mayor → menor)":"Value (high → low)","Valor (menor → mayor)":"Value (low → high)",
    "Más recientes":"Most recent","Importar":"Import","Exportar":"Export","Respaldo":"Backup",
    "Respaldo completo: coches + IRL + combos + Top 100":"Full backup: cars + IRL + combos + Top 100",
    "Filtrar":"Filter","Categorías":"Categories","＋ Añadir coche":"＋ Add car",
    "Buscar marca, modelo, año…":"Search brand, model, year…",
    // IRL toolbar
    "Buscar coche manejado…":"Search a car you've driven…","Manejo":"Driving","Motor / sonido":"Engine / sound",
    "Diversión":"Fun","Sorpresa vs expectativa":"Surprise vs expectation","＋ Registrar manejo":"＋ Log a drive",
    // activities nav
    "Garaje de ensueño":"Dream garage","combo con límites":"combo with limits","Tier list":"Tier list",
    "Torneo":"Tournament","bracket + podio":"bracket + podium","Top 100":"Top 100","tu ranking":"your ranking",
    "Duelos":"Duels","esto o aquello":"this or that",
    // garage empty / results
    "Tu garage está vacío":"Your garage is empty",
    "Importa tu colección o añade tu primer coche favorito.":"Import your collection or add your first favorite car.",
    "Sin resultados":"No results","Prueba con otra búsqueda o quita filtros.":"Try another search or clear filters.",
    "Limpiar ✕":"Clear ✕","Limpiar":"Clear",
    // detail
    "Coche":"Car","promedio":"average","Valor":"Value","Notas":"Notes","Sin fotos":"No photos",
    "Precios":"Prices","✎ Editar":"✎ Edit","Eliminar":"Delete","Cerrar":"Close","Versión":"Version",
    "Ver":"View",
    // edit modal
    "Editar coche":"Edit car","Añadir coche":"Add car","Marca":"Brand","Año":"Year",
    "Modelo / Nombre *":"Model / Name *","Moneda":"Currency","Ver precios de mercado":"See market prices",
    "Categorías / Tags":"Categories / Tags","Nueva categoría…":"New category…","＋ Crear":"＋ Create",
    "Versiones, color y fotos — toca una foto para ponerla de ★ portada":"Versions, color and photos — tap a photo to set it as ★ cover",
    "＋ Añadir otra versión":"＋ Add another version","Calificación (1 – 10)":"Rating (1 – 10)",
    "Por qué te gusta, recuerdos, specs…":"Why you like it, memories, specs…","Cancelar":"Cancel","Guardar":"Save",
    "Versión / Edición":"Version / Edition","Color":"Color","Detalles (VIN, motor…)":"Details (VIN, engine…)",
    "Sin fotos en esta versión":"No photos in this version","Añadir foto(s)":"Add photo(s)",
    "Quitar versión":"Remove version","Poner de portada":"Set as cover","★ portada":"★ cover","Quitar":"Remove",
    // categories modal
    "Categorías":"Categories",
    "Crea y gestiona las etiquetas que puedes asignar a cada coche.":"Create and manage the tags you can assign to each car.",
    "Nueva categoría (p.ej. Targa, Le Mans, V12…)":"New category (e.g. Targa, Le Mans, V12…)",
    "Sin categorías todavía.":"No categories yet.",
    // import
    "Importar garage":"Import garage","Añadir a mi garage actual":"Add to my current garage",
    "conserva los actuales":"keeps the current ones","Reemplazar todo":"Replace everything",
    "borra los actuales":"deletes the current ones",
    "Funciona con exportaciones viejas (4 calificaciones, sin tags) y con respaldos completos.":"Works with old exports (4 ratings, no tags) and full backups.",
    // marketplace
    "Buscar marca o modelo…":"Search brand or model…",
    "Coches que la gente ha agregado. Añádelos a tu garage y ponles tus calificaciones.":"Cars people have added. Add them to your garage and give them your ratings.",
    "Coches que la comunidad ha agregado. Añádelos a tu garage y ponles tus calificaciones.":"Cars the community has added. Add them to your garage and give them your ratings.",
    "Cargando…":"Loading…","No disponible.":"Not available.",
    "Sin coches todavía. ¡Agrega el primero!":"No cars yet. Add the first one!",
    "A mi garage":"To my garage","Error al cargar.":"Error loading.",
    "Admin activo":"Admin active","Modo admin":"Admin mode",
    "Elegir":"Choose","Sin imagen":"No image","Sin color":"No color",
    "Elige la versión / color que quieres. Si ya tienes este coche, se añade como otra versión.":"Choose the version / color you want. If you already have this car, it's added as another version.",
    "Este coche aún no tiene fotos; se añadirá sin imagen (puedes ponerle la tuya después).":"This car has no photos yet; it will be added without an image (you can add yours later).",
    "· Admin: quita versiones.":"· Admin: removes versions.",
    "· Admin: puedes borrar coches o versiones.":"· Admin: you can delete cars or versions.",
    "Quitar versión del marketplace":"Remove version from marketplace","Borrar del marketplace":"Delete from marketplace",
    "Añadir specs seleccionados":"Add selected specs","Ese coche no tiene specs.":"That car has no specs.",
    // auth / social
    "Iniciar sesión":"Sign in","Descubrir":"Discover","Amigos":"Friends",
    "Público":"Public","Privado":"Private","Mi enlace":"My link","Salir":"Sign out",
    "← Volver a mi garage":"← Back to my garage","✓ Amigo":"✓ Friend","Agregar amigo":"Add friend",
    "Viendo":"Viewing","Crear cuenta":"Create account","Iniciar sesión":"Sign in","Correo":"Email",
    "Contraseña":"Password","mínimo 6 caracteres":"minimum 6 characters","Entrar":"Enter","Crea una":"Create one",
    "Inicia sesión":"Sign in","Elige tu nombre de usuario":"Choose your username","Usuario":"Username",
    "Mi garage es público (otros pueden verlo)":"My garage is public (others can see it)",
    "Descubrir garages":"Discover garages","Buscar usuario…":"Search user…",
    "Escribe para buscar usuarios con garage público.":"Type to find users with a public garage.",
    "Conéctate para buscar.":"Sign in to search.","Escribe al menos 2 letras.":"Type at least 2 letters.",
    "Sin resultados públicos.":"No public results.","Error al buscar.":"Error searching.","Mis amigos":"My friends",
    "Aún no agregas amigos. Entra a un garage público (Descubrir) y pulsa \"Agregar amigo\".":"You haven't added friends yet. Open a public garage (Discover) and tap \"Add friend\".",
    "Tus amigos pusieron su garage en privado.":"Your friends set their garage to private.",
    "tu@correo.com":"you@email.com","tu_usuario":"your_username",
    // price menu
    "Valor de mercado y ventas recientes":"Market value and recent sales","Subastas recientes y resultados":"Recent auctions and results",
    "Subastas modernas / enthusiast":"Modern / enthusiast auctions","Subastas premium / coleccionables":"Premium / collectible auctions",
    "Clásicos y muscle cars":"Classics and muscle cars","Búsqueda general":"General search","Precio / a la venta":"Price / for sale",
    "Abre el valor de mercado y subastas recientes en sitios reales:":"Open market value and recent auctions on real sites:",
    // themes
    "Garage retro":"Retro garage","Oscuro deportivo":"Sporty dark","Claro minimalista":"Minimal light","Rosso Corsa":"Rosso Corsa",
    // five / combo
    "Arma tu combo soñado. Ajusta cuántos coches y activa límites opcionales (modo realista = cada coche aporta una categoría distinta). Guárdalo con nombre.":"Build your dream combo. Adjust how many cars and enable optional limits (realistic mode = each car brings a different category). Save it with a name.",
    "Modo realista":"Realistic mode","Época":"Era","Presupuesto (opcional):":"Budget (optional):",
    "Modo realista — categoría requerida por posición":"Realistic mode — required category per slot","Cualquiera":"Any",
    "El selector de coches solo dejará elegir los que cumplan la categoría de la siguiente posición vacía.":"The car picker will only let you choose those matching the category of the next empty slot.",
    "Nombre del combo (p.ej. 'Fin de semana italiano')":"Combo name (e.g. 'Italian weekend')",
    "Guardar combo":"Save combo","Compartir":"Share","Elige tus coches":"Choose your cars",
    "No hay coches en tu garage.":"No cars in your garage.","Combos guardados":"Saved combos","Cargar":"Load",
    "Cualquier época":"Any era","Clásico (pre-1975)":"Classic (pre-1975)","Retro (1975–1999)":"Retro (1975–1999)",
    "Moderno (2000–2014)":"Modern (2000–2014)","Actual (2015+)":"Current (2015+)","Sin año":"No year",
    // tier
    "Añade coches primero.":"Add cars first.","Todos los coches":"All cars","Por categoría":"By category","Por época":"By era",
    "Toca un coche para seleccionarlo y luego toca un nivel (S, A, B, C, D). Puedes filtrar por categoría o por época.":"Tap a car to select it, then tap a tier (S, A, B, C, D). You can filter by category or era.",
    "Filtrar:":"Filter:","● seleccionado — toca un nivel":"● selected — tap a tier",
    "Autollenar por promedio":"Auto-fill by average","Vaciar":"Clear",
    "Sin clasificar — toca uno y luego un nivel (o aquí para quitarlo)":"Unranked — tap one then a tier (or here to remove it)",
    "Todos clasificados ":"All ranked ",
    // bracket
    "Necesitas al menos 2 coches.":"You need at least 2 cars.","Torneo — bracket":"Tournament — bracket",
    "Eliminatorias por rondas; al final, podio con ranking completo.":"Knockout rounds; at the end, a podium with full ranking.",
    "Empezar torneo":"Start tournament","Final":"Final","Semifinal":"Semifinal","Cuartos":"Quarterfinals","Octavos":"Round of 16",
    "VS":"VS","✕ Reiniciar":"✕ Reset","Campeón del torneo":"Tournament champion",
    "El camino — quién eliminó a quién":"The path — who knocked out whom","↻ Otro torneo":"↻ Another tournament","pasa directo":"bye",
    // top100
    "Tu ranking definitivo. Asigna una posición a cada coche (1 = el mejor). Edita el número para reordenar.":"Your definitive ranking. Assign a position to each car (1 = best). Edit the number to reorder.",
    "Vaciar ranking":"Clear ranking",
    "Aún no has rankeado ningún coche. Toca uno abajo o usa autollenar.":"You haven't ranked any car yet. Tap one below or use auto-fill.",
    "Sin posición — toca para añadir al final":"No position — tap to add at the end",
    // duels
    "Necesitas al menos 2 coches para jugar.":"You need at least 2 cars to play.","Duelos — rey de la colina":"Duels — king of the hill",
    "Elige tu preferido entre dos. El ganador se queda y enfrenta al siguiente coche, uno por uno, hasta tu favorito definitivo.":"Pick your favorite between two. The winner stays and faces the next car, one by one, until your ultimate favorite.",
    "Empezar":"Start","Tu favorito":"Your favorite","↻ Jugar otra vez":"↻ Play again","★ Campeón":"★ Champion",
    // IRL
    "Aún no registras manejos":"You haven't logged any drives yet",
    "Apunta los coches que has manejado en la vida real, con su propia calificación de experiencia.":"Note the cars you've driven in real life, with their own experience rating.",
    "Registrar manejo":"Log a drive","Editar manejo":"Edit drive","Foto (opcional)":"Photo (optional)",
    "Sube una foto o pega una URL abajo":"Upload a photo or paste a URL below","Experiencia (0.5 – 10)":"Experience (0.5 – 10)",
    "Bitácora del manejo":"Drive log","Lugar":"Place","Autódromo, carretera, evento…":"Track, road, event…","Fecha":"Date",
    "¿Cómo se sintió? ¿Qué te sorprendió?":"How did it feel? What surprised you?","Bitácora":"Log","experiencia":"experience",
    "Sin foto":"No photo","Sin nombre":"No name",
    // stories
    "Historias y datos curiosos":"Stories & fun facts","＋ Nueva historia":"＋ New story",
    "Inicia sesión para publicar":"Sign in to post","Aún no hay historias":"No stories yet",
    "Sé el primero en compartir la historia o un dato curioso de un coche.":"Be the first to share a story or fun fact about a car.",
    "Sin título":"Untitled","Nueva historia":"New story","Título":"Title",
    "La leyenda del Ferrari 250 GTO":"The legend of the Ferrari 250 GTO","Coche relacionado (opcional)":"Related car (optional)",
    "Historia / dato curioso":"Story / fun fact","Cuenta la historia, el dato curioso, una anécdota…":"Tell the story, the fun fact, an anecdote…",
    "Imágenes (opcional)":"Images (optional)","Añadir imagen(es)":"Add image(s)","Publicar":"Post",
    "Comentarios":"Comments","Escribe un comentario…":"Write a comment…","Enviar":"Send",
    "Inicia sesión para comentar":"Sign in to comment","Sé el primero en comentar.":"Be the first to comment.",
    "eliminar":"delete","anónimo":"anonymous",
    // home / mercado
    "Inicio":"Home","Mercado":"Market","Mercado":"Market","Descubrir":"Discover",
    "Colección de coches":"Car collection",
    "Descubre, colecciona y":"Discover, collect and","rankea":"rank","los coches que amas.":"the cars you love.",
    "Explora lo que la comunidad acaba de publicar, lee historias, arma tu garage y sigue el mercado de clásicos y modernos.":"Explore what the community just published, read stories, build your garage and follow the market for classics and moderns.",
    "Mi garage":"My garage","Explorar Marketplace":"Explore Marketplace","Ver mercado":"View market",
    "Publicados recientemente":"Recently published",
    "Clásicos":"Classics","Tu garage de":"Your garage of","clásicos":"classics",", en línea de salida.":", on the starting grid.",
    "Publica tus autos, compara especificaciones y sigue lo que se mueve en el mercado de clásicos.":"Post your cars, compare specs and follow what's moving in the classic car market.",
    "En pista":"On track","Cargando el estudio":"Loading the studio","Arrastra para recorrer el estudio":"Drag to explore the studio","Precio":"Price","Borrar":"Delete","Azar":"Random","Motor":"Engine","Mi garage":"My garage","Cargando":"Loading","No se pudo cargar el modelo":"Couldn't load the model","Ver todo →":"View all →",
    "Historias y artículos":"Stories & articles","Explora":"Explore",
    "El mercado, en video":"The market, in video","Más en Hagerty →":"More on Hagerty →",
    "Rarezas":"Rare Specs","Rarezas":"Rare Specs","pieza(s)":"piece(s)",
    "Specs especiales: one-of-one y pedidos a medida.":"Special specs: one-of-one and bespoke builds.",
    "Marca una versión como “One-off / a medida” al editar un coche para que aparezca aquí.":"Mark a version as “One-off / bespoke” when editing a car so it shows up here.",
    "Aún no hay rarezas":"No rare specs yet","Esta colección no tiene piezas marcadas como one-off.":"This collection has no one-off pieces marked.",
    "Edita un coche y activa “One-off / a medida” en una versión especial.":"Edit a car and turn on “One-off / bespoke” on a special version.",
    "One-off / a medida":"One-off / bespoke","One-off / a medida (pieza especial)":"One-off / bespoke (special piece)",
    "Historia / deep-dive (para Rarezas)":"Story / deep-dive (for Rare Specs)",
    "Cuenta por qué es especial: pedido a medida, one-of-one, historia, specs únicas…":"Tell why it’s special: bespoke order, one-of-one, story, unique specs…",
    "Aún no escribes la historia. Edita el coche y llena el campo 'Historia / deep-dive' de esta versión.":"You haven’t written the story yet. Edit the car and fill the “Story / deep-dive” field on this version.",
    "Sin historia todavía.":"No story yet.","Historia":"Story","Detalles":"Details","Valor":"Value","Rareza":"Rarity","One-off":"One-off",
    "Trifoglio Podcast":"Trifoglio Podcast","draft con presupuesto":"draft on a budget","contrarreloj":"against the clock","bracket y podio":"bracket and podium","ordénalos por duelos":"rank them by duels","más o menos":"higher or lower","Reto":"Challenge","Libre":"Free","Contrarreloj":"Against the clock","Mi tier list":"My tier list","Más o menos":"Higher or lower","Mi favorito":"My favorite","Un draft de 5 rondas con tu colección. En cada ronda te tocan 3 coches y te quedas con uno. Respeta el presupuesto y cumple el reto: el puntaje premia la calidad, las reglas cumplidas y lo que te sobre.":"A 5-round draft from your collection. Each round you get 3 cars and keep one. Stay on budget and meet the challenge: the score rewards quality, rules met and money left over.","Necesitas al menos 8 coches con foto para jugar.":"You need at least 8 cars with photos to play.","Cómo se juega":"How to play","Te damos un presupuesto y 2 reglas al azar.":"You get a budget and 2 random rules.","5 rondas: eliges 1 de 3 coches. Tienes un cambio de opciones.":"5 rounds: pick 1 of 3 cars. You get one reshuffle.","Calidad media ×10 + 15 por regla + bono por lo que te sobre. Pasarte cuesta 40.":"Average quality ×10 + 15 per rule + a bonus for what's left. Going over costs 40.","Normal":"Normal","A ciegas":"Blind","Precios y calificaciones ocultos hasta el final.":"Prices and ratings hidden until the end.","Ves precio y calificación de cada coche.":"You see each car's price and rating.","Empezar el reto":"Start the challenge","Tu récord":"Your record","¡Nuevo récord!":"New record!","El reto":"The challenge","sin precio":"no price","Te pasarías del presupuesto":"You'd go over budget","Cambiar opciones (1)":"Reshuffle (1)","Cambiar opciones (0)":"Reshuffle (0)","Abandonar":"Quit","Calidad media":"Average quality","Te pasaste del presupuesto":"You went over budget","Bono por lo que sobró":"Leftover bonus","Otro reto":"Another challenge","Guardar como combo":"Save as combo","Tus coches no tienen precios suficientes: este reto no tiene presupuesto.":"Your cars don't have enough prices: this challenge has no budget.","Al menos un clásico de antes de 1975":"At least one classic from before 1975","Coches de 3 épocas distintas":"Cars from 3 different eras","Máximo 2 coches de la misma marca":"At most 2 cars of the same brand","Uno con calificación de 9 o más":"One rated 9 or higher","Un coche de menos de $250 K":"One car under $250K","4 marcas distintas o más":"4 or more different brands","Ningún coche de después de 2015":"No cars from after 2015","Prepara la ronda":"Set up the round","Toda la colección":"Whole collection","Con reloj":"Timed","Sin reloj":"Untimed","Empezar":"Start","Tu mejor coincidencia":"Your best match","Tu instinto contra tus calificaciones":"Your instinct vs your ratings","Clasificados":"Ranked","Tiempo medio por coche":"Average time per car","Se te acabó el tiempo":"Time ran out","Las mayores sorpresas":"The biggest surprises","Otra ronda":"Another round","Guardar en mi tier list":"Save to my tier list","Cambiar ajustes":"Change settings","Guardado en tu tier list":"Saved to your tier list","Eliminación directa, duelo por duelo. Al final: podio, el camino completo y las sorpresas (cuando un coche con menos calificación elimina a uno mejor).":"Single elimination, duel by duel. At the end: podium, the full path and the upsets (when a lower-rated car knocks out a better one).","Arma el cuadro":"Build the bracket","Todos":"All","Mi colección":"My collection","Catálogo de la comunidad":"Community catalog","Empezar torneo":"Start tournament","Reiniciar":"Restart","Final":"Final","Semifinal":"Semifinal","Cuartos de final":"Quarterfinals","Octavos de final":"Round of 16","El campeón":"The champion","El camino":"The path","Otro torneo":"Another tournament","Cambiar cuadro":"Change bracket","¡Sorpresa!":"Upset!","sorpresa":"upset","pasa directo":"bye","¿Cuál va más arriba?":"Which one ranks higher?","Terminar aquí":"Stop here","Nuevo":"New","Tu ranking definitivo. Coloca tus coches con duelos: te preguntamos “¿cuál va más arriba?” y cada coche encuentra su lugar en pocas preguntas. Arrastra para ajustar.":"Your definitive ranking. Place your cars with duels: we ask \"which ranks higher?\" and each car finds its spot in a few questions. Drag to fine-tune.","Autollenar por promedio":"Autofill by average","Vaciar ranking":"Clear ranking","Quitar":"Remove","Aún no has rankeado ningún coche. Empieza con los duelos o usa autollenar.":"You haven't ranked any car yet. Start with duels or use autofill.","Sin posición — toca para añadir al final":"Unranked — tap to add at the end","Tu Top 100 ya está lleno":"Your Top 100 is full","Todos tus coches ya tienen posición":"All your cars already have a position","Más o menos: dos coches de la colección y una pregunta — ¿cuál es más antiguo, cuál vale más, cuál tiene mejor calificación? Tienes 3 vidas. Con racha de 5, cada acierto vale doble.":"Higher or lower: two cars from the collection and one question — which is older, which is worth more, which is rated higher? You have 3 lives. On a streak of 5, each hit counts double.","Necesitas al menos 4 coches con foto.":"You need at least 4 cars with photos.","Tranquilo":"Relaxed","Jugar":"Play","Fin del juego":"Game over","Otra vez":"Again","Ajustes":"Settings","¿Cuál es más antiguo?":"Which one is older?","¿Cuál vale más?":"Which one is worth more?","¿Cuál tiene mejor calificación?":"Which one is rated higher?","Récord":"Record","Siguiente":"Next","¡Correcto!":"Correct!","¡Correcto! Racha doble":"Correct! Double streak","No":"No","Se acabó el tiempo":"Time's up","Foto de perfil":"Profile photo","Elige un coche de tu colección. Todos verán esta foto en Descubrir y en tu garage.":"Pick a car from your collection. Everyone will see this photo in Discover and on your garage.","Quitar foto":"Remove photo","Agrega coches con foto primero.":"Add cars with photos first.","Foto de perfil actualizada":"Profile photo updated","Foto de perfil quitada":"Profile photo removed","Un acercamiento a un detalle de un coche elegido al azar, del catálogo o de los grandes íconos. Cada pista abre un poco más la imagen; adivinar antes da más puntos.":"A close-up of a detail from a random car, from the catalog or the great icons. Each hint zooms out a little; guessing earlier scores more.","Copiado al portapapeles":"Copied to clipboard","Combo guardado":"Combo saved","Ranking de la comunidad":"Community ranking","Modo podcast":"Podcast mode","¿Qué coche suena?":"Which car is that sound?","adivina por el motor":"guess by the engine","Escucha el motor y adivina el coche. Si aciertas a la primera vale 30 puntos; cada vez que lo vuelves a escuchar vale menos.":"Listen to the engine and guess the car. Getting it on the first listen is worth 30 points; every replay is worth less.","Calle":"Street","Carreras":"Racing","Competición":"Racing","Con escape":"Modified exhaust","Rally":"Rally","Fórmula 1":"Formula 1","Sonidos libres":"Free sounds","Clips de YouTube":"YouTube clips","Todos los sonidos":"All sounds","Escuchar":"Listen","Escuchar otra vez":"Listen again","Siguiente sonido":"Next sound","Vale 30 pts si aciertas a la primera":"Worth 30 pts on the first listen","Primero escucha el sonido":"Listen to the sound first","No hay sonidos con este filtro.":"No sounds with this filter.","No se pudo reproducir el sonido":"Couldn't play the sound","Permite las ventanas emergentes para escuchar los clips de YouTube":"Allow pop-ups to hear the YouTube clips","Este sonido es un clip de YouTube: se abre en una ventana aparte para que solo lo vea quien conduce. Pon esa ventana en tu pantalla y esta en la TV.":"This sound is a YouTube clip: it opens in a separate window so only the host sees it. Keep that window on your screen and this one on the TV.","Pega el enlace de YouTube, escribe el coche y el segundo donde empieza el mejor sonido. “Probar” abre el clip tal como lo escucharán.":"Paste the YouTube link, type the car and the second where the best sound starts. “Test” opens the clip as players will hear it.","Desde":"From","Dura":"Length","Probar":"Test","＋ Agregar clip":"＋ Add clip","Guardar clips":"Save clips","No se pudieron guardar los clips":"Couldn't save the clips","Ese enlace no parece de YouTube":"That link doesn't look like YouTube","Marca":"Make","Modelo":"Model","Año":"Year","Enlace de YouTube":"YouTube link","Todas las marcas":"All makes","Permisos":"Permissions","Quién ve el modo podcast":"Who sees podcast mode","El botón “Modo podcast” solo aparece para quien tenga permiso. Tú, como admin, siempre lo ves.":"The “Podcast mode” button only shows for people with permission. As an admin, you always see it.","Todos":"Everyone","Usuarios elegidos":"Chosen users","Solo admins":"Admins only","Usuarios con permiso":"Users with permission","Todavía nadie.":"Nobody yet.","Agregar":"Add","Guardar permisos":"Save permissions","Permisos guardados":"Permissions saved","No se pudo guardar los permisos":"Couldn't save permissions","Ese usuario no existe":"That user doesn't exist","El modo podcast no está disponible para tu cuenta":"Podcast mode isn't available for your account","Lo ve todo el mundo.":"Everyone sees it.","Solo lo ven los admins.":"Only admins see it.","Edición":"Edition","Sugerimos categorías por la marca, el año y el modelo (con borde). Toca una para quitarla o agrega las tuyas.":"We suggest categories from the make, year and model (outlined). Tap one to remove it or add your own.","El club de los que":"The club for those who","coleccionan":"collect","clásicos.":"classics.","Arma tu garage soñado, califica cada coche, compite con la comunidad y presume tu placa de coleccionista.":"Build your dream garage, rate every car, compete with the community and show off your collector plate.","Crear mi garage":"Create my garage","Jugar sin cuenta":"Play without an account","coleccionistas":"collectors","coches en colecciones":"cars in collections","en valor estimado":"in estimated value","historias":"stories","Cómo funciona":"How it works","Arma tu garage":"Build your garage","Agrega coches del catálogo de la comunidad en un toque, con sus versiones, colores y fotos. O súbelos desde cero.":"Add cars from the community catalog in one tap, with their versions, colors and photos. Or upload them from scratch.","Califica y ordena":"Rate and rank","Seis criterios por coche, tu tier list, tu Top 100 y un catálogo en PDF para presumir.":"Six criteria per car, your tier list, your Top 100 and a PDF catalog to show off.","Compite y presume":"Compete and show off","Juegos, ranking semanal, Spec Battle y tu placa personal de coleccionista.":"Games, a weekly ranking, Spec Battle and your personal collector plate.","Ver la colección":"View the collection","Jugar con ella":"Play with it","Reto de la semana":"Challenge of the week","Cinco rondas, un presupuesto y dos reglas. ¿Quién arma el mejor garaje esta semana?":"Five rounds, a budget and two rules. Who builds the best garage this week?","Nadie ha jugado esta semana. El primero se queda con el primer lugar.":"Nobody has played this week. The first one takes first place.","Jugar el reto":"Play the challenge","Jugar ¿Qué coche es?":"Play Which car is it?","Nuevos episodios seguido, en YouTube. ¿Le ganas a los de Trifoglio adivinando coches por un detalle?":"New episodes regularly, on YouTube. Can you beat the Trifoglio crew at guessing cars from a detail?","Colecciones y coleccionistas.":"Collections and collectors.","Draft, tier list, torneo, duelos y quiz.":"Draft, tier list, tournament, duels and quiz.","Añade coches que la comunidad publicó.":"Add cars the community published.","Colección de la semana":"Collection of the week","Agrega 8 coches con foto a tu garage para jugar con los tuyos.":"Add 8 cars with photos to your garage to play with yours.","Crea tu cuenta para jugar con tu colección y entrar al ranking.":"Create your account to play with your collection and join the ranking.","Ir a mi garage":"Go to my garage","Manejados":"Driven","Juegos":"Games","Mercado":"Market","Historias":"Stories","Comunidad":"Community","Empieza con un coche de la comunidad o agrega el tuyo desde cero.":"Start with a car from the community or add your own from scratch.","Crear cuenta":"Create account","Para empezar · toca uno para agregarlo":"To get started · tap one to add it","Juegos":"Games","Más":"More","Manejados IRL":"Driven IRL","Historias":"Stories","Tema":"Theme","Idioma":"Language","Español / English":"Español / English","Eliminar":"Delete","Editar":"Edit","Dos versiones frente a frente: color, carrocería, ejemplar. Vota la que prefieres y mira qué eligió la comunidad.":"Two versions head to head: color, body, specific car. Vote for your favorite and see what the community picked.","Mismo coche":"Same car","Misma marca":"Same brand","Sorteando duelo…":"Drawing a battle…","Siguiente batalla":"Next battle","Saltar":"Skip","Elegir mis specs":"Pick my specs","Tu voto":"Your vote","Votar por A":"Vote A","Votar por B":"Vote B","Coincides con la mayoría":"You agree with the majority","Vas contra la mayoría":"You're against the majority","Eres el primero en votar esta batalla":"You're the first to vote on this battle","Batallas":"Battles","Con la mayoría":"With the majority","Inicia sesión para que tus votos cuenten en la comunidad.":"Sign in so your votes count in the community.","Las specs que más ganan":"The specs that win the most","Todavía no hay suficientes votos. Cada spec aparece aquí al juntar 3.":"Not enough votes yet. Each spec shows up here after 3.","No hay specs suficientes en el catálogo":"Not enough specs in the catalog","No se pudo sortear":"Couldn't draw","＋ Elegir spec":"＋ Pick spec","A ·":"A ·","B ·":"B ·","siguiente":"next","Partida":"Game","Revisar coches":"Review cars","Trifoglio Podcast · solo admin":"Trifoglio Podcast · admin only","Revisa antes de grabar qué coches van a salir. Cambia los que no te convenzan u ocúltalos para siempre si son demasiado raros.":"Before recording, check which cars will come up. Swap the ones you don't like, or hide them for good if they're too obscure.","Empezar con estos coches":"Start with these cars","Cambiar":"Swap","Ocultar siempre":"Always hide","Volver a sortear":"Draw again","La partida usará exactamente estos coches.":"The game will use exactly these cars.","Íconos":"Icons","Ocultos":"Hidden","Oculto":"Hidden","Ícono":"Icon","Toca un coche para ocultarlo o volver a mostrarlo. Los ocultos no salen en el podcast ni en tu quiz.":"Tap a car to hide or show it again. Hidden cars don't appear in the podcast or your quiz.","Nada con esa búsqueda.":"Nothing matches that search.","Vuelve a tu garage para cambiar esto":"Go back to your garage to change this","Espacio":"Space","Resultado":"Result","Empate":"Tie","Modo podcast: pantalla completa, marcador y controles para quien conduce. Los jugadores responden en voz alta; tú marcas quién acertó.":"Podcast mode: fullscreen, scoreboard and host controls. Players answer out loud; you mark who got it right.","Jugadores":"Players","＋ Jugador":"＋ Player","− Quitar":"− Remove","Rondas":"Rounds","Pista automática":"Auto hint","Manual":"Manual","Cada 6 s":"Every 6 s","Cada 8 s":"Every 8 s","Cada 12 s":"Every 12 s","Mostrar 4 opciones":"Show 4 options","pista ·":"hint ·","acertó el jugador ·":"player got it ·","falló ·":"missed ·","revelar ·":"reveal ·","siguiente ·":"next ·","ocultar controles ·":"hide controls ·","pantalla completa ·":"fullscreen ·","salir":"exit","Salir":"Exit","Ganador":"Winner","Otra partida":"Another game","Cambiar jugadores":"Change players","Ver resultado":"See result","Ocultar controles":"Hide controls","Mostrar controles":"Show controls","¿Salir del modo podcast?":"Exit podcast mode?","Escribe al menos un jugador":"Enter at least one player","Trifoglio Podcast · ¿Qué coche es?":"Trifoglio Podcast · Which car is it?","Tu perfil de coleccionista":"Your collector profile","Coleccionista":"Collector","Cambiar foto":"Change photo","Elegir foto de perfil":"Choose profile photo","Mi enlace":"My link","Récords en actividades":"Activity records","Garaje de ensueño":"Dream garage","Tier list":"Tier list","Duelos":"Duels","Su colección en cifras":"Their collection in numbers","Mejor puntaje":"Best score","Mejor coincidencia":"Best match","Más aciertos":"Most correct","Mejor racha":"Best streak","Esta semana":"This week","Histórico":"All time","Nadie ha jugado esta semana. ¡Sé el primero!":"Nobody has played this week. Be the first!","Todavía no hay récords. ¡Sé el primero!":"No records yet. Be the first!","Inicia sesión para que tus récords entren al ranking.":"Sign in so your records make the ranking.","No se pudo cargar el ranking.":"Couldn't load the ranking.","No disponible.":"Not available.","Cargando…":"Loading…","Contrarreloj: los coches aparecen uno por uno y tienes 6 segundos para mandarlos a S, A, B, C o D. Al final comparamos tu instinto con tus propias calificaciones.":"Against the clock: cars appear one by one and you have 6 seconds to send them to S, A, B, C or D. At the end we compare your instinct with your own ratings.","Teclado:":"Keyboard:","para elegir.":"to pick.","o":"or","Si se acaba el tiempo, el coche se queda sin clasificar.":"If time runs out, the car stays unranked.","el nuevo ·":"the new one ·","el que ya estaba":"the one already there","y":"and","para responder,":"to answer,","para seguir.":"to continue.","Coches":"Cars","De":"From","Por categoría":"By category","Por época":"By era","Duelo":"Duel","pts":"pts","Garage restaurado":"Garage restored","No se guardó en la nube: el garage quedaría vacío":"Not saved to the cloud: the garage would be empty","No se pudo cargar tu garage de la nube. Recarga la página; no se guardará nada mientras tanto.":"Couldn't load your garage from the cloud. Reload the page; nothing will be saved meanwhile.","¿Qué coche es?":"Which car is it?","adivina por un detalle":"guess from a detail","Un acercamiento a un detalle de un coche del catálogo, elegido al azar. Cada pista abre un poco más la imagen; adivinar antes da más puntos.":"A close-up of a detail from a random catalog car. Each hint zooms out a little; guessing earlier scores more.","Clásicos":"Classics","Pantalla completa":"Fullscreen","Más pista":"More hint","Revelar":"Reveal","Siguiente coche":"Next car","No era ese":"Not that one","La respuesta":"The answer","Puntos":"Points","Racha":"Streak","Ronda":"Round","Elegida":"Selected","Rarezas":"Rare specs","Piezas únicas y pedidos a medida de las colecciones de la comunidad.":"One-offs and bespoke builds from the community's collections.","Todas":"All","Mi colección":"My collection","Compartir":"Share","Enlace copiado":"Link copied","Esta pieza todavía no tiene historia.":"This piece doesn't have a story yet.","Leer la historia":"Read the story","Esa rareza ya no está disponible":"That rare spec is no longer available","Pronto habrá piezas únicas de la comunidad.":"Community one-offs coming soon.","Web":"Web","Libres (Commons)":"Free (Commons)","Guardando fotos…":"Saving photos…","Búsqueda web no activada: mostrando Commons":"Web search not enabled: showing Commons","Inicia sesión para buscar en la web: mostrando Commons":"Sign in to search the web: showing Commons","La búsqueda web falló: mostrando Commons":"Web search failed: showing Commons","No encontramos fotos con esa búsqueda. Prueba solo con marca y modelo.":"No photos found. Try just make and model.","Las fotos de la web pertenecen a sus autores: se guarda una copia en tu almacenamiento al agregarlas.":"Web photos belong to their authors: a copy is saved to your storage when added.","Buscar fotos de esta versión":"Find photos for this version","Agregar sugeridas":"Add suggested","Ejemplar específico":"Specific car","Versión general / única":"General / one-off version","Guardar cambios marcados":"Save marked changes","Todas las versiones del catálogo tienen fotos suficientes.":"Every catalog version has enough photos.","Se conserva":"Kept","Se quitará: no es de este ejemplar":"Will be removed: not this car","Ya guardadas de Commons":"Already saved from Commons","Sugeridas":"Suggested","Completar fotos":"Fill in photos","Completar fotos del catálogo":"Fill in catalog photos","Detener búsqueda":"Stop search","Guardar todos los seleccionados":"Save all selected","Cargando el catálogo…":"Loading the catalog…","Sin resultados en Commons":"No results on Commons","Guardado":"Saved","Búsqueda detenida.":"Search stopped.","Todos los coches del catálogo tienen más de una foto.":"Every catalog car has more than one photo.","Elige al menos una foto":"Pick at least one photo","Nada nuevo que guardar":"Nothing new to save","Investigar":"Research","Fotos":"Photos","Historia":"Story","Buscar más fotos":"Find more photos","Buscar fotos":"Find photos","Agregar fotos":"Add photos","Fotos e historia sin salir de la página":"Photos and history without leaving the page","Marca, modelo, año…":"Make, model, year…","Escribe un coche para buscar fotos e historia.":"Type a car to search photos and history.","No encontramos fotos libres con esa búsqueda. Prueba solo con marca y modelo.":"No free photos found. Try just make and model.","No se pudo conectar con Wikimedia Commons.":"Couldn't reach Wikimedia Commons.","Sin artículo en Wikipedia para esta búsqueda.":"No Wikipedia article for this search.","Leer en Wikipedia ↗":"Read on Wikipedia ↗","Otros artículos":"Other articles","Fotos con licencia libre de Wikimedia Commons; el crédito de cada una se muestra junto a la foto.":"Freely licensed photos from Wikimedia Commons; each photo shows its credit.","Este coche ya existe":"This car already exists","¿Es alguno de estos?":"Is it one of these?","Usa el nombre exacto para no crear duplicados":"Use the exact name to avoid duplicates","Usar nombre":"Use name","Agregar con fotos":"Add with photos","Nombre del catálogo aplicado":"Catalog name applied","Solo las cuentas administradoras pueden usar este modo":"Only admin accounts can use this mode","Modo galería":"Gallery mode","Pausa":"Pause","Reproducir":"Play","Cerrar":"Close","No hay fotos para mostrar":"No photos to show","1.6 L 4 en línea":"1.6 L inline-4","Modelo 3D:":"3D model:","por":"by","Mi":"My","Todas":"All","Antes de 1950":"Before 1950","2000 en adelante":"2000 and later","Cargar más":"Load more","Nada en esta época todavía":"Nothing from this era yet","Prueba con otra década o quita la búsqueda.":"Try another decade or clear the search.","Época":"Era","Catálogo PDF":"PDF catalog","Imprimir o guardar como PDF":"Print or save as PDF","Catálogo de la colección":"Collection catalog","No hay coches para el catálogo":"No cars for the catalog","Preparando el catálogo…":"Preparing the catalog…","Buscar":"Search","Busca un coche, una marca o una sección":"Search a car, a brand or a section","Sección":"Section","Tu garage":"Your garage","Catálogo":"Catalog","Sin resultados":"No results","Buscando en el catálogo…":"Searching the catalog…","↑ ↓ para moverte":"↑ ↓ to move","Enter para abrir":"Enter to open","Esc para cerrar":"Esc to close","Una pieza del catálogo de la comunidad, elegida para hoy. Mañana habrá otra.":"A piece from the community catalog, picked for today. Tomorrow there'll be another.","Agregar a mi garage":"Add to my garage","Ver Marketplace":"View Marketplace","Saltar al contenido":"Skip to content","Tu colección en cifras":"Your collection in numbers","Coches":"Cars","Valor estimado":"Estimated value","Década favorita":"Favorite decade","Marca más presente":"Top brand","Promedio":"Average","de 10":"out of 10","Cuadrícula":"Grid","Línea de tiempo":"Timeline","Sin año":"No year","Una colección hecha por y para gente que ama los autos. Las fotos y las historias son de la comunidad.":"A collection made by and for people who love cars. Photos and stories come from the community.","Podcast":"Podcast","Ver el canal":"View the channel",
    "Tres amigos apasionados por los autos: historias, debates y cultura automotriz.":"Three friends obsessed with cars: stories, debates and car culture.",
    "Nuevos episodios seguido, en YouTube.":"New episodes regularly, on YouTube.","Ver el canal →":"View the channel →",
    "Tres amigos apasionados por los autos: historias, debates y cultura automotriz. Nuevos episodios seguido.":"Three friends obsessed with cars: stories, debates and car culture. New episodes often.",
    "Suscríbete en YouTube":"Subscribe on YouTube","Borrar (admin)":"Delete (admin)",
    "Leer historia →":"Read story →","Añade coches que la comunidad publicó.":"Add cars the community published.",
    "11 coches de colección que despegarían en 2026":"11 collector cars set to surge in 2026",
    "Tendencias de precios de clásicos: ¿qué dicen los datos?":"Classic price trends: what does the data say?",
    "Por qué suben los precios de los coches de colección":"Why collector car prices are rising",
    "Enfrenta dos coches y elige al ganador.":"Pit two cars against each other and pick the winner.",
    "Valores y subastas en sitios reales.":"Values and auctions on real sites.",
    "Colecciones de la comunidad.":"Community collections.",
    "Tier lists, torneos y tu Top 100.":"Tier lists, tournaments and your Top 100.",
    "Conéctate para ver lo más reciente.":"Sign in to see the latest.",
    "Aún no hay coches. ¡Sé el primero en publicar!":"No cars yet. Be the first to publish!",
    "Aún no hay historias. ¡Escribe la primera!":"No stories yet. Write the first one!",
    "Ver todas las historias →":"See all stories →",
    "El pulso del mercado de coches.":"The pulse of the car market.",
    "Estos son los sitios de referencia para precios, valores y resultados de subastas reales. Busca un modelo o abre cualquiera para ver datos en vivo.":"These are the go-to sites for real prices, values and auction results. Search a model or open any of them for live data.",
    "Busca un modelo (ej. Porsche 911)…":"Search a model (e.g. Porsche 911)…","Buscar en Classic.com":"Search on Classic.com",
    "Los precios y datos viven en cada sitio (requieren internet). Los enlaces abren en una pestaña nueva.":"Prices and data live on each site (internet required). Links open in a new tab.",
    "Índices y datos":"Indices & data","Subastas":"Auctions","Abrir sitio ":"Open site ",
    "Índices de precios y tendencias por modelo, con historial de ventas real.":"Price indices and trends by model, with real sales history.",
    "Valores por condición (#1–#4) y tendencias del mercado de clásicos.":"Condition-based values (#1–#4) and classic-market trends.",
    "Anuncios, precios de venta y guías de valor de coches clásicos.":"Listings, sale prices and value guides for classic cars.",
    "Resultados de subastas en vivo — el termómetro del mercado moderno.":"Live auction results — the thermometer of the modern market.",
    "Subastas premium de coches de colección y resultados por lote.":"Premium collector-car auctions and results by lot.",
    "Casa de subastas de alta gama; resultados históricos.":"High-end auction house; historical results.",
    "Subastas internacionales de automóviles de colección.":"International collector-car auctions.",
    "La mayor subasta de coches de EE. UU. por volumen.":"The largest U.S. car auction by volume.",
    "Subastas de entusiasta enfocadas en coches modernos (1980+).":"Enthusiast auctions focused on modern cars (1980+).",
    "Subastas globales de coches y motos de colección.":"Global auctions of collector cars and motorcycles.",
    // admin
    "Código de administrador:":"Administrator code:","Modo admin desactivado":"Admin mode off",
    "Modo admin activado":"Admin mode on","Código incorrecto":"Wrong code",
    // toasts (fixed)
    "Añadiendo…":"Adding…","Colección exportada":"Collection exported","Respaldo completo guardado":"Full backup saved",
    "Combo guardado":"Combo saved","Clasificado por promedio":"Ranked by average","Rankeado por promedio":"Ranked by average",
    "Copiado al portapapeles":"Copied to clipboard","Enlace copiado":"Link copied","Sesión cerrada":"Signed out",
    "¡Bienvenido!":"Welcome!","¡Perfil creado!":"Profile created!","¡Amigo agregado!":"Friend added!","Amigo quitado":"Friend removed",
    "Manejo actualizado":"Drive updated","Manejo registrado":"Drive logged","Coche actualizado":"Car updated","Coche añadido":"Car added",
    "✓ Añadido a tu garage":"✓ Added to your garage","✓ Añadido — ponle tus calificaciones":"✓ Added — set your ratings",
    "✓ Specs añadidos a tu coche":"✓ Specs added to your car","✓ Borrado del marketplace":"✓ Deleted from marketplace",
    "✓ Versión quitada":"✓ Version removed","✓ Historia publicada":"✓ Story posted",
    "Ya tienes esa versión":"You already have that version","Falta el nombre del coche":"Missing the car name",
    "Añade coches primero":"Add cars first","Arma un combo primero":"Build a combo first",
    "Escribe marca o modelo primero":"Type a brand or model first","Inicia sesión para guardar coches":"Sign in to save cars",
    "Error de conexión":"Connection error","Error":"Error","No se pudo":"Couldn't do it","No se pudo cambiar":"Couldn't change it",
    "Estás viendo otro garage (solo lectura)":"You're viewing another garage (read-only)",
    "Ese garage no existe o es privado":"That garage doesn't exist or is private","Primero elige tu usuario":"Choose your username first",
    "Subiendo imagen(es)…":"Uploading image(s)…","Ahora tu garage es público":"Your garage is now public",
    "Ahora tu garage es privado":"Your garage is now private","Conectando…":"Connecting…","Guardando…":"Saving…","Publicando…":"Posting…",
    "Mínimo 3 caracteres (letras, números, _).":"Minimum 3 characters (letters, numbers, _).",
    "Ese usuario ya existe, prueba otro.":"That username already exists, try another.",
    "Escribe correo y contraseña.":"Enter email and password.",
    "✓ Cuenta creada. Revisa tu correo, confirma el enlace y luego inicia sesión.":"✓ Account created. Check your email, confirm the link, then sign in.",
    "Escribe al menos un título o la historia.":"Write at least a title or the story.",
    "Error de conexión.":"Connection error.","Error.":"Error.","Archivo no válido":"Invalid file",
    // confirms (fixed)
    "¿Vaciar la tier list (de los coches mostrados)?":"Clear the tier list (for the shown cars)?",
    "¿Vaciar todo el Top 100?":"Clear the entire Top 100?","¿Eliminar este coche de tu garage?":"Delete this car from your garage?",
    "¿Eliminar este registro?":"Delete this record?","¿Eliminar tu historia?":"Delete your story?",
    // PWA
    "Instalar":"Install","otra época":"other era",
    "Será tu enlace público: …#u/":"This will be your public link: …#u/",
    // spec battle
    "Elige dos coches y compara todas sus fotos, versiones y datos, lado a lado.":"Choose two cars and compare all their photos, versions and specs, side by side.",
    "＋ Elegir coche":"＋ Choose car","Cambiar":"Change","Elegir coche":"Choose car",
    "Cargando fotos…":"Loading photos…","Sin coches todavía.":"No cars yet.",
    "Elige dos specs y compara sus fotos lado a lado.":"Choose two specs and compare their photos side by side.",
    "＋ Elegir spec":"＋ Choose spec","Elegir spec":"Choose spec",
    "Buscar marca, modelo o color…":"Search brand, model or color…","Sin specs todavía.":"No specs yet.",
    // discover (pestaña)
    "Descubrir":"Discover","Sin resultados.":"No results.",
    "Colecciones de la comunidad. Toca una para ver su garage.":"Community collections. Tap one to see its garage.",
    "Aún no hay colecciones públicas.":"No public collections yet.",
    // spec battle — aleatoria / rey de la colina
    "Elige dos specs (o sortéalos), compara sus fotos y elige al ganador. El campeón se queda y entra un retador nuevo.":"Choose two specs (or shuffle them), compare their photos and pick the winner. The champion stays and a new challenger comes in.",
    "Batalla aleatoria":"Random battle","Gana A":"A wins","Gana B":"B wins",
    "No hay specs en el catálogo":"No specs in the catalog","No se pudo sortear":"Couldn't shuffle",
    "Sorteando duelo…":"Shuffling duel…","Sorteando…":"Shuffling…"
  };

  function P(re,fn){ return [re,fn]; }
  var PAT = [
    P(/^Edición (.+)$/, function(m){ return m[1]+" edition"; }),
    P(/^Juegas con los (\d+) coches de$/, function(m){ return "You're playing with the "+m[1]+" cars of"; }),
    P(/^(\d+) coches · (.+)$/, function(m){ return m[1]+" cars · "+m[2]; }),
    P(/^(\d+) votos?$/, function(m){ return m[1]+" vote"+(m[1]==="1"?"":"s"); }),
    P(/^· (\d+) votos$/, function(m){ return "· "+m[1]+" votes"; }),
    P(/^Esta partida · (\d+) coches, en orden$/, function(m){ return "This game · "+m[1]+" cars, in order"; }),
    P(/^Todos los coches · (\d+) · ocultos$/, function(m){ return "All cars · "+m[1]+" · hidden"; }),
    P(/^(\d{4}) · (Ícono|Catálogo)$/, function(m){ return m[1]+" · "+(m[2]==="Ícono"?"Icon":"Catalog"); }),
    P(/^Oculto: (.+)$/, function(m){ return "Hidden: "+m[1]; }),
    P(/^Ronda (\d+) de (\d+)$/, function(m){ return "Round "+m[1]+" of "+m[2]; }),
    P(/^Pista (\d+) de (\d+) · vale (\d+) pts$/, function(m){ return "Hint "+m[1]+" of "+m[2]+" · worth "+m[3]+" pts"; }),
    P(/^Colección desde (.+)$/, function(m){ return "Collecting since "+m[1]; }),
    P(/^Foto: (.+)$/, function(m){ return "Photo: "+m[1]; }),
    P(/^(Tu|Su) podio · Top 100$/, function(m){ return (m[1]==="Tu"?"Your":"Their")+" podium · Top 100"; }),
    P(/^Ronda (\d+) de (\d+) · elige uno$/, function(m){ return "Round "+m[1]+" of "+m[2]+" · pick one"; }),
    P(/^Coche (\d+) de (\d+)$/, function(m){ return "Car "+m[1]+" of "+m[2]; }),
    P(/^Reglas cumplidas \((\d+) de (\d+)\)$/, function(m){ return "Rules met ("+m[1]+" of "+m[2]+")"; }),
    P(/^(\d+) de (\d+)$/, function(m){ return m[1]+" of "+m[2]; }),
    P(/^Duelo (\d+) de (\d+)$/, function(m){ return "Duel "+m[1]+" of "+m[2]; }),
    P(/^Torneo de (\d+) coches( · (\d+) sorpresas?)?$/, function(m){ return "Tournament of "+m[1]+" cars"+(m[3]?" · "+m[3]+" upset"+(m[3]==="1"?"":"s"):""); }),
    P(/^Colocando (\d+) de (\d+) · faltan ~(\d+) preguntas? para este$/, function(m){ return "Placing "+m[1]+" of "+m[2]+" · ~"+m[3]+" question"+(m[3]==="1"?"":"s")+" left for this one"; }),
    P(/^Colocar (\d+) coches? con duelos$/, function(m){ return "Place "+m[1]+" car"+(m[1]==="1"?"":"s")+" with duels"; }),
    P(/^Listo: (\d+) coches? colocados$/, function(m){ return "Done: "+m[1]+" car"+(m[1]==="1"?"":"s")+" placed"; }),
    P(/^Lo pusiste en (\w), tus calificaciones dicen (\w) \(★ ([\d.]+)\)$/, function(m){ return "You put it in "+m[1]+", your ratings say "+m[2]+" (★ "+m[3]+")"; }),
    P(/^Contrarreloj · (\d+) s$/, function(m){ return "Against the clock · "+m[1]+" s"; }),
    P(/^También en semifinales: (.+)$/, function(m){ return "Also in the semifinals: "+m[1]; }),
    P(/^Cambiar opciones \((\d)\)$/, function(m){ return "Reshuffle ("+m[1]+")"; }),
    P(/^(\d+) coches · filtrando: (.+)$/, function(m){ return m[1]+" cars · filtering: "+m[2]; }),
    P(/^(\d+) coche · filtrando: (.+)$/, function(m){ return m[1]+" car · filtering: "+m[2]; }),
    P(/^(\d+) coche$/, function(m){ return m[1]+" car"; }),
    P(/^(\d+) coches$/, function(m){ return m[1]+" cars"; }),
    P(/^(\d+) coche manejado$/, function(m){ return m[1]+" car driven"; }),
    P(/^(\d+) coches manejados$/, function(m){ return m[1]+" cars driven"; }),
    P(/^Filtrar \((\d+)\)$/, function(m){ return "Filter ("+m[1]+")"; }),
    P(/^(\d+) fotos · toca los lados para cambiar$/, function(m){ return m[1]+" photos · tap the sides to change"; }),
    P(/^(\d+) foto\(s\)$/, function(m){ return m[1]+" photo(s)"; }),
    P(/^(\d+) versión\(es\) · (\d+) foto\(s\)$/, function(m){ return m[1]+" version(s) · "+m[2]+" photo(s)"; }),
    P(/^(\d+) coche\(s\)$/, function(m){ return ""+m[1]+" car(s)"; }),
    P(/^★ (.+) promedio$/, function(m){ return "★ "+m[1]+" average"; }),
    P(/^(\d+) victoria\(s\)$/, function(m){ return ""+m[1]+" win(s)"; }),
    P(/^Ganó (.+)$/, function(m){ return ""+m[1]+" won"; }),
    P(/^✓ (.+) añadido — ponle tus calificaciones$/, function(m){ return "✓ "+m[1]+" added — set your ratings"; }),
    P(/^Ya tienes (\d+) coches$/, function(m){ return "You already have "+m[1]+" cars"; }),
    P(/^Ya tienes (.+)$/, function(m){ return "You already have "+m[1]; }),
    P(/^Versión añadida a tu (.+)$/, function(m){ return "Version added to your "+m[1]; }),
    P(/^Cargado: (.+)$/, function(m){ return "Loaded: "+m[1]; }),
    P(/^Migrados (\d+) coches de tu garage anterior$/, function(m){ return "Migrated "+m[1]+" cars from your previous garage"; }),
    P(/^(\d+) coches importados \(añadidos\)$/, function(m){ return m[1]+" cars imported (added)"; }),
    P(/^(\d+) coches importados$/, function(m){ return m[1]+" cars imported"; }),
    P(/^Combo (\d+)$/, function(m){ return "Combo "+m[1]; }),
    P(/^No se pudo: (.+)$/, function(m){ return "Couldn't: "+m[1]; }),
    P(/^Precios · (.+)$/, function(m){ return "Prices · "+m[1]; }),
    P(/^Torneo · (.+)$/, function(m){ return "Tournament · "+translateCore(m[1]); }),
    P(/^¿Cuál prefieres\? · Duelo (\d+) de (\d+)$/, function(m){ return "Which do you prefer? · Duel "+m[1]+" of "+m[2]; }),
    P(/^Partido (\d+) de (\d+) · (\d+) coches en esta ronda$/, function(m){ return "Match "+m[1]+" of "+m[2]+" · "+m[3]+" cars in this round"; }),
    P(/^Ronda de (\d+)$/, function(m){ return "Round of "+m[1]; }),
    P(/^Ronda (\d+)$/, function(m){ return "Round "+m[1]; }),
    P(/^Coche (\d+)$/, function(m){ return "Car "+m[1]; }),
    P(/^necesitas: (.+)$/, function(m){ return "need: "+m[1]; }),
    P(/^Agregar (.+)$/, function(m){ return "Add "+m[1]; }),
    P(/^por @/, function(m){ return m.input.replace(/^por @/,"by @"); }),
    P(/^de @(.+)$/, function(m){ return "from @"+m[1]; }),
    P(/^Elige qué specs (.*)añadir a tu coche:$/, function(m){ return "Choose which specs "+m[1].replace(/^de @/,"from @")+"to add to your car:"; }),
    P(/^¿Borrar "(.+)" del marketplace\? \(no afecta los garajes de la gente\)$/, function(m){ return "Delete \""+m[1]+"\" from the marketplace? (doesn't affect people's garages)"; }),
    P(/^¿Quitar la versión (.+) de (.+) del marketplace\?$/, function(m){ return "Remove version "+m[1]+" from "+m[2]+" in the marketplace?"; }),
    P(/^¿Quitar la categoría "(.+)"\? Los coches conservarán otras etiquetas\.$/, function(m){ return "Remove the category \""+m[1]+"\"? Cars will keep their other tags."; })
  ];

  PAT.push(
    P(/^Abriendo la colección de @(.+)…$/, function(m){ return "Opening @"+m[1]+"'s collection…"; }),
    P(/^Ya llenamos el formulario\. Revísalo antes de guardar(; el valor es un estimado)?\.$/, function(m){ return "We filled in the form. Check it before saving"+(m[1]?"; the value is an estimate":"")+"."; }),
    P(/^Se guarda en tu garage\. Para entrar al catálogo: (.+)$/, function(m){ return "Saved in your garage. To get into the catalog: "+m[1].replace("falta la marca","add the make").replace("falta el modelo","add the model").replace("falta el año","add the year").replace("falta una foto","add a photo").replace(/ \(y (\d+) más\)/," (and $1 more)"); }),
    P(/^Pista (\d+) de (\d+)$/, function(m){ return "Hint "+m[1]+" of "+m[2]; }),
    P(/^¡Correcto! \+(\d+)$/, function(m){ return "Correct! +"+m[1]; }),
    P(/^y (\d+) versiones más$/, function(m){ return "and "+m[1]+" more versions"; }),
    P(/^de la colección de @(.+)$/, function(m){ return "from @"+m[1]+"'s collection"; }),
    P(/^(\d+) piezas?$/, function(m){ return m[1]+" piece(s)"; }),
    P(/^(\d+) fotos no se pudieron copiar \(el sitio las bloquea\)$/, function(m){ return m[1]+" photos couldn't be copied (the site blocks them)"; }),
    P(/^Investigar “(.*)”$/, function(m){ return "Research “"+m[1]+"”"; }),
    P(/^(d+) fotos? elegidas?$/, function(m){ return m[1]+" photo(s) selected"; }),
    P(/^Este coche tiene una sola foto. Encontramos (d+) en Wikimedia Commons:$/, function(m){ return "This car has a single photo. We found "+m[1]+" on Wikimedia Commons:"; }),
    P(/^(.*) · ya está en tu garage$/, function(m){ return m[1]+" · already in your garage"; }),
    P(/^(.*) · en el catálogo$/, function(m){ return m[1]+" · in the catalog"; }),
    P(/^Lote (\d+)$/, function(m){ return "Lot "+m[1]; }),
    P(/^El clásico del día · (.+)$/, function(m){ return "Classic of the day · "+m[1]; }),
    P(/^Comentarios (\d+)$/, function(m){ return "Comments "+m[1]; }),
    P(/^(.*) fotos$/, function(m){ return m[1]+" photos"; })
  );
  function translateCore(s){
    if(Object.prototype.hasOwnProperty.call(DICT,s)) return DICT[s];
    for(var i=0;i<PAT.length;i++){ var r=PAT[i][0].exec(s); if(r) return PAT[i][1](r); }
    return s;
  }
  function tr(raw){
    if(LANG!=="en"||typeof raw!=="string"||!raw) return raw;
    var m=raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var core=m[2]; if(!core) return raw;
    var t=translateCore(core);
    return t===core?raw:(m[1]+t+m[3]);
  }
  window.__i18n={ tr:tr, get lang(){return LANG;} };

  function walk(node){
    if(node.nodeType===3){ var t=node.nodeValue; if(t&&/\S/.test(t)){ var nt=tr(t); if(nt!==t) node.nodeValue=nt; } return; }
    if(node.nodeType!==1) return;
    var tag=node.nodeName;
    if(tag==="SCRIPT"||tag==="STYLE") return;
    if(node.getAttribute){
      var ph=node.getAttribute("placeholder"); if(ph){ var np=tr(ph); if(np!==ph) node.setAttribute("placeholder",np); }
      var ti=node.getAttribute("title"); if(ti){ var nti=tr(ti); if(nti!==ti) node.setAttribute("title",nti); }
    }
    if(tag==="TEXTAREA") return;  // no traducir contenido del usuario
    for(var c=node.firstChild;c;c=c.nextSibling) walk(c);
  }

  // override confirm/prompt para traducir sus mensajes
  var _c=window.confirm.bind(window); window.confirm=function(msg){ return _c(tr(msg)); };
  var _p=window.prompt.bind(window);  window.prompt =function(msg,d){ return _p(tr(msg),d); };

  function wireLang(){
    var btn=document.getElementById("langToggle");
    if(btn){
      btn.textContent = (LANG==="en") ? "ES" : "EN";
      btn.onclick=function(){ try{ localStorage.setItem("mg-lang", LANG==="en"?"es":"en"); }catch(e){} location.reload(); };
    }
  }

  if(LANG==="en"){
    try{ document.documentElement.lang="en"; }catch(e){}
    document.title="My Garage — Car Collection";
    walk(document.body);                 // traduce lo que ya está en el DOM
    var mo=new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){ var a=muts[i].addedNodes; for(var j=0;j<a.length;j++) walk(a[j]); }
    });
    mo.observe(document.body,{childList:true,subtree:true});
  }
  wireLang();
})();
