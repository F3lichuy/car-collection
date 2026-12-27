/* ════════════════════════════════════════════════════════════════════════
   Precio de Calle — inteligencia de mercado de autos de entusiasta en México
   Se carga solo al abrir la pestaña. Lee Supabase con la llave pública
   (tablas mx_*, lectura pública por RLS). Reglas de la sección:
   · cuenta VEHÍCULOS, no anuncios (un auto en 3 agencias es 1 auto);
   · todo número se puede rastrear a sus anuncios (la ficha los lista);
   · con n bajo dice "datos insuficientes", nunca inventa una mediana;
   · los datos demo se marcan DEMO.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const PC = (window.PrecioCalle = {});
  const S = {
    loaded: false, loading: null, error: null, vehicles: [], listings: 0, sources: {}, settings: {}, fx: null,
    f: { q: "", make: "", model: "", gen: "", variant: "", tx: "", seg: "", st: "venta", sort: "recientes" }, usd: false, limit: 48,
    reviews: [], revBy: new Map(),
  };
  const h = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const client = () => (typeof supa !== "undefined" ? supa : null);
  const nf = new Intl.NumberFormat("es-MX");

  const TX = { manual: "Manual", pdk: "PDK", dct: "Doble embrague", f1: "F1", automatizada: "Automatizada", automatica: "Automática" };
  const SEG = { clasico: "Clásicos", moderno: "Modernos", exotico: "Exóticos", gran_turismo: "Gran Turismo", ultra_lujo: "Ultra-lujo" };
  const INVOICE = { agencia: "De agencia", aseguradora: "De aseguradora", refacturado: "Refacturado", otra: "Otra" };
  const ORIGIN = { nacional: "Nacional", importado: "Importado", fronterizo: "Fronterizo", legalizado: "Legalizado" };
  const SERVICE = { agencia_completo: "En agencia, completos", agencia_parcial: "En agencia, parciales", taller_externo: "Taller externo", sin_historial: "Sin historial" };
  const BODY = { coupe: "Coupé", targa: "Targa", cabriolet: "Convertible", roadster: "Roadster", speedster: "Speedster", suv: "SUV", sedan: "Sedán", shooting_brake: "Shooting brake" };
  const EXT_FAM = ["negro", "blanco", "gris", "plata", "rojo", "azul", "verde", "amarillo", "naranja", "morado", "cafe", "beige", "dorado", "rosa", "otro"];
  const INT_FAM = ["negro", "gris", "beige", "cafe", "rojo", "azul", "verde", "blanco", "amarillo", "naranja", "otro"];
  const STATUS = { activo: "Activo", desaparecido: "Ya no aparece", vendido_confirmado: "Vendido (confirmado)", vendido_inferido: "Vendido (inferido)", republicado: "Republicado" };

  // ── datos ──────────────────────────────────────────────────────────────
  const SPEC_COLS = "year,km,transmission,body,exterior_color,exterior_color_family,exterior_color_raw,interior_color,interior_color_family,interior_color_raw,invoice_type,origin,owners,service_history,antique_plates";
  // v: 8 = con color por foto (008), 7 = con migración 007 (borrado y precio anterior), 5 = con published_on, 0 = lo más viejo
  const listingSelect = v => `id,title,url,city,state,source_id,status,first_seen,last_seen,is_demo${v >= 5 ? ",published_on" : ""}${v >= 9 ? ",published_approx" : ""},
        vehicle:mx_vehicles(id,vin,model_id,version_id,is_demo${v >= 7 ? ",deleted_at,delete_reason" : ""}${v >= 9 ? ",version_custom,version_manual_at" : ""},
          version:mx_versions(name), generation:mx_generations(name), model:mx_models(name,segment,make:mx_makes(name))),
        specs:mx_specs(${SPEC_COLS},parse_confidence),
        prices:mx_price_snapshots(price,currency,negotiable,observed_from,observed_to${v >= 7 ? ",list_price" : ""}),
        photos:mx_photos(url,position${v >= 8 ? ",color_family" : ""})`;

  // Lo último que se vio queda guardado en el navegador (js/base.js): la sección abre con eso de inmediato y
  // se actualiza por detrás. Una copia por cuenta: la dueña ve además los borrados y los posibles repetidos.
  const CACHE_KEY = () => "calle:" + (typeof session !== "undefined" && session ? session.user.id : "publico");
  async function load() {
    const raw = await fetchAll();
    ingest(raw);
    S.rawSig = sig(raw);
    if (typeof kv !== "undefined") kv.set(CACHE_KEY(), raw);
  }
  const sig = raw => { const l = raw.ls; let h = l.length; for (const x of l) { const s = `${x.id}${x.status}${x.last_seen}${(x.photos || []).length}${JSON.stringify(x.prices)}`; for (let i = 0; i < s.length; i += 3) h = (h * 31 + s.charCodeAt(i)) | 0; } return h + "|" + JSON.stringify([raw.manual.length, raw.rev.length, raw.own, raw.settings]); };
  async function fetchAll() {
    const c = client();
    if (!c) throw new Error("Sin conexión con la base");
    const signedIn = typeof session !== "undefined" && !!session;
    // Supabase entrega máximo 1,000 filas por consulta: se piden por páginas hasta traer todas
    // (la primera dice cuántas hay; las demás se piden al mismo tiempo)
    const listingsAll = async v => {
      const page = (from, opt) => c.from("mx_listings").select(listingSelect(v), opt).order("id").range(from, from + 999);
      const first = await page(0, { count: "exact" });
      if (first.error) return first;
      const out = [...(first.data || [])], total = Math.min(first.count ?? (out.length === 1000 ? 20000 : 0), 20000);
      const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(total / 1000) - 1) }, (_, i) => page((i + 1) * 1000)));
      for (const r of rest) { if (r.error) return r; out.push(...(r.data || [])); }
      return { data: out, error: null };
    };
    const [ls0, manual, src, st, fx, own, rev] = await Promise.all([
      listingsAll(9),
      // fichas capturadas a mano (sin anuncio): mandan sobre lo que dijo el anuncio
      c.from("mx_specs").select(`vehicle_id,${SPEC_COLS},notes,updated_at`).is("listing_id", null).order("updated_at", { ascending: false }),
      c.from("mx_sources_public").select("id,name,kind,base_url"),
      c.from("mx_settings").select("key,value"),
      c.from("mx_fx_rates").select("day,usd_mxn").order("day", { ascending: false }).limit(1),
      // ¿esta cuenta es la dueña? (solo ella borra y restaura autos; la base lo vuelve a revisar)
      signedIn ? c.rpc("mx_is_owner") : Promise.resolve({ data: false }),
      // posibles repetidos que esperan tu decisión (la base solo se los enseña a admin)
      signedIn ? c.from("mx_review_queue").select("id,vehicle_a,vehicle_b,score,reasons,created_at").eq("kind", "duplicado").eq("status", "pendiente")
        .order("score", { ascending: false }).limit(500) : Promise.resolve({ data: [] }),
    ]);
    let ls = ls0;
    // columnas que llegan con las migraciones 007 y 005: sin ellas, todo lo demás funciona igual
    if (ls.error && /version_custom|version_manual_at|published_approx/.test(ls.error.message || "")) ls = await listingsAll(8);
    if (ls.error && /color_family/.test(ls.error.message || "")) ls = await listingsAll(7);
    if (ls.error && /deleted_at|list_price|delete_reason/.test(ls.error.message || "")) ls = await listingsAll(5);
    if (ls.error && /published_on/.test(ls.error.message || "")) ls = await listingsAll(0);
    if (ls.error) throw ls.error;
    return { ls: ls.data || [], manual: manual.data || [], src: src.data || [], settings: st.data || [], fx: fx.data && fx.data[0] ? fx.data[0] : null,
      own: !own.error && own.data === true, rev: rev && !rev.error ? rev.data || [] : [] };
  }
  function ingest(raw) {
    S.owner = raw.own;
    S.manual = {};
    for (const m of raw.manual) if (!S.manual[m.vehicle_id]) S.manual[m.vehicle_id] = m;   // la más reciente
    S.sources = Object.fromEntries(raw.src.map(s => [s.id, s]));
    S.settings = Object.fromEntries(raw.settings.map(r => [r.key, r.value]));
    S.fx = raw.fx;
    const all = groupVehicles(raw.ls);
    S.deleted = all.filter(x => x.deleted);    // solo los ve la dueña (RLS), para restaurarlos
    // Regla (2026-11-12): un auto sin precio ("pregunta por precio", "a tratar") no aparece en la página.
    S.vehicles = all.filter(x => !x.deleted && x.price && x.price.price != null);
    S.listings = S.vehicles.reduce((n, x) => n + x.listings.length, 0);
    S.mk = null;   // los mercados se recalculan con los datos nuevos
    // solo pares cuyos dos autos se ven (un borrado o ya unido no se pregunta)
    const byId = new Map(S.vehicles.map(x => [x.id, x]));
    S.reviews = raw.rev.filter(r => byId.has(r.vehicle_a) && byId.has(r.vehicle_b));
    S.revBy = new Map();
    for (const r of S.reviews) for (const id of [r.vehicle_a, r.vehicle_b]) { if (!S.revBy.has(id)) S.revBy.set(id, []); S.revBy.get(id).push(r); }
    S.loaded = true;
  }

  const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
  const daysBetween = (a, b) => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5)) : null);
  // Cambios de precio de un anuncio: cada vez que el tramo siguiente pide otra cifra.
  // Además, la rebaja que la propia fuente anuncia con el precio anterior tachado (list_price):
  // no sabemos cuándo bajó; la fecha es el primer día que la vimos así.
  function priceChanges(l) {
    const pr = (l.prices || []).filter(p => p.price != null).sort((a, b) => String(a.observed_from).localeCompare(String(b.observed_from)));
    const out = [];
    for (let i = 0; i < pr.length; i++) {
      const prevList = i ? pr[i - 1].list_price : null;
      if (pr[i].list_price != null && Number(pr[i].list_price) > Number(pr[i].price) && Number(prevList) !== Number(pr[i].list_price)
          && !(i && Number(pr[i - 1].price) === Number(pr[i].list_price)))
        out.push({ day: pr[i].observed_from, from: Number(pr[i].list_price), to: Number(pr[i].price), currency: pr[i].currency, source_id: l.source_id, url: l.url, announced: true });
      if (i && Number(pr[i].price) !== Number(pr[i - 1].price) && pr[i].currency === pr[i - 1].currency)
        out.push({ day: pr[i].observed_from, from: Number(pr[i - 1].price), to: Number(pr[i].price), currency: pr[i].currency, source_id: l.source_id, url: l.url });
    }
    return out;
  }

  function lastPrice(l) {
    const p = (l.prices || []).filter(x => x.price != null).sort((a, b) => String(b.observed_to).localeCompare(String(a.observed_to)))[0]
      || (l.prices || []).slice().sort((a, b) => String(b.observed_to).localeCompare(String(a.observed_to)))[0];
    return p || null;
  }

  // Un vehículo = todos sus anuncios. El anuncio visto más recientemente manda en precio y fotos.
  function groupVehicles(rows) {
    const by = new Map();
    for (const l of rows) {
      if (!l.vehicle) continue;
      if (!by.has(l.vehicle.id)) by.set(l.vehicle.id, { id: l.vehicle.id, v: l.vehicle, listings: [] });
      by.get(l.vehicle.id).listings.push(l);
    }
    const classicAge = Number(S.settings.classic_age_years ?? 30), now = new Date().getFullYear();
    return [...by.values()].map(x => {
      x.listings.sort((a, b) => String(b.last_seen).localeCompare(String(a.last_seen)));
      const main = x.listings[0], specs = x.listings.map(l => l.specs).filter(Boolean);
      const sp = specs.find(s => s.year != null) || specs[0] || {};
      const m = x.v.model || {};
      x.make = (m.make && m.make.name) || ""; x.model = m.name || ""; x.gen = (x.v.generation && x.v.generation.name) || "";
      x.version = (x.v.version && x.v.version.name) || "";
      // versión escrita a mano ("Otro") cuando el catálogo no la tiene; la del catálogo manda si existen las dos
      if (!x.version && x.v.version_custom) { x.version = x.v.version_custom; x.versionCustom = true; }
      x.versionManual = !!x.v.version_manual_at; x.modelId = x.v.model_id || null;
      x.deleted = !!x.v.deleted_at; x.deleteReason = x.v.delete_reason || null; x.deletedAt = x.v.deleted_at || null;
      // Lo capturado a mano manda campo por campo; lo demás sale de los anuncios.
      const man = (S.manual || {})[x.id] || null, merged = { ...sp };
      x.manualFields = new Set(); x.manualAt = man ? man.updated_at : null; x.notes = man ? man.notes : null;
      if (man) for (const k of SPEC_COLS.split(",")) if (man[k] != null) { merged[k] = man[k]; x.manualFields.add(k); }
      // lo que dicen los anuncios, sin la captura manual (para saber qué corrigió la persona)
      x.parsed = { ...sp, km: specs.map(s => s.km).filter(k => k != null).sort((a, b) => b - a)[0] ?? null, transmission: specs.map(s => s.transmission).find(Boolean) || null };
      x.year = merged.year ?? null;
      x.km = man && man.km != null ? man.km : x.parsed.km;
      x.tx = (man && man.transmission) || x.parsed.transmission;
      x.specs = merged; x.confidence = Math.max(...specs.map(s => Number(s.parse_confidence ?? 0)), man ? 1 : 0, 0);
      // Tiempo publicado: la fecha que declara la fuente; si ninguna la da, desde que lo vimos.
      const pub = x.listings.filter(l => l.published_on).sort((a, b) => String(a.published_on).localeCompare(String(b.published_on)))[0];
      x.publishedOn = pub ? pub.published_on : null; x.publishedBy = pub ? pub.source_id : null; x.publishedApprox = !!(pub && pub.published_approx);
      x.changes = x.listings.flatMap(priceChanges).sort((a, b) => String(b.day).localeCompare(String(a.day)));
      // precio: el del anuncio visto más recientemente que SÍ publica cifra
      x.price = lastPrice(x.listings.find(l => (l.prices || []).some(p => p.price != null)) || main);
      x.active = x.listings.some(l => l.status === "activo");
      x.lastSeen = main.last_seen; x.firstSeen = x.listings.map(l => l.first_seen).sort()[0];
      x.days = daysBetween(x.publishedOn || x.firstSeen, today()); x.daysKnown = !!x.publishedOn;
      // Publicado hace más de un año: probablemente ya se vendió.
      // No cuenta como "en venta" ni entra a medianas; se ve aparte como referencia.
      x.stale = !!(x.publishedOn && x.days > 365);
      x.colorExt = colorTxt(merged.exterior_color, merged.exterior_color_family, merged.exterior_color_raw);
      x.colorInt = colorTxt(merged.interior_color, merged.interior_color_family, merged.interior_color_raw);
      // sin color en el anuncio: el que se ve en la portada (solo colores vivos), siempre marcado como estimado
      x.photoColor = null;
      for (const l of x.listings) {
        const ph = (l.photos || []).slice().sort((a, b) => (a.position ?? 99) - (b.position ?? 99)).slice(0, 3);
        const cover = ph[0] && ph[0].color_family, other = {};
        for (const p of ph.slice(1)) if (p.color_family && p.color_family !== cover) other[p.color_family] = (other[p.color_family] || 0) + 1;
        if (cover && !Object.values(other).some(n => n >= 2)) { x.photoColor = cover; break; }
      }
      x.colorEst = !x.colorExt && !!x.photoColor;
      if (x.colorEst) x.colorExt = `${x.photoColor[0].toUpperCase()}${x.photoColor.slice(1)} (por la foto)`;
      x.city = main.city || main.state || "";
      x.demo = !!(x.v.is_demo || main.is_demo);
      // las ligas de fotos de Facebook caducan a los pocos días: van al final (primero las de agencias y las que subiste)
      const allPh = [...new Set(x.listings.flatMap(l => (l.photos || []).slice().sort((a, b) => (a.position ?? 99) - (b.position ?? 99)).map(p => p.url)))];
      const fbPh = u => /(^|\.)(fbcdn\.net|facebook\.com)\//.test(String(u).replace(/^https?:\/\//, ""));
      x.photos = [...allPh.filter(u => !fbPh(u)), ...allPh.filter(fbPh)];
      x.photo = x.photos[0] || null;
      x.sourceIds = [...new Set(x.listings.map(l => l.source_id))];
      x.seg = x.year && x.year <= now - classicAge ? "clasico" : (m.segment || "");
      // "Ferrari 328 GTB / GTS", no "Ferrari 308 / 328 328 GTB / GTS": si la versión ya trae el código del modelo, no se repite.
      const modelTok = x.model.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      const versionHasModel = x.version && x.version.toLowerCase().split(/[^a-z0-9]+/).some(t => modelTok.includes(t));
      x.name = [modelLabel(x.make, versionHasModel ? "" : x.model), x.version].filter(Boolean).join(" ");
      // Variante para comparar precios: la versión; en Porsche la carrocería es aparte (un Carrera 4S
      // Cabriolet no pide lo mismo que el coupé) y sin versión, al menos la carrocería ("Targa").
      x.body = merged.body || null;
      const bodyTxt = x.body && x.body !== "coupe" ? BODY[x.body] || x.body : "";
      const baseVariant = x.version
        ? (x.make === "Porsche" && bodyTxt && !new RegExp(bodyTxt.split(" ")[0], "i").test(x.version) ? `${x.version} ${bodyTxt}` : x.version)
        : bodyTxt ? `${bodyTxt} (versión por confirmar)` : "Versión por confirmar";
      // La generación también separa mercados: un Stingray C3 (1976) no es un Stingray C8 (2024), ni un GT3 991.2 un 992.1.
      const genInName = x.gen && (baseVariant.toLowerCase().includes(x.gen.toLowerCase()) || x.gen.toLowerCase() === x.model.toLowerCase());
      x.variant = x.gen && !genInName ? `${x.gen} · ${baseVariant}` : baseVariant; x.vname = baseVariant;
      x.search = `${x.name} ${x.gen} ${main.title || ""} ${x.city}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      return x;
    });
  }

  // ── formato ────────────────────────────────────────────────────────────
  function money(p, { usd = S.usd } = {}) {
    if (!p || p.price == null) return p && p.negotiable ? "Precio a tratar" : "Sin precio";
    let v = Number(p.price), cur = p.currency;
    if (usd && S.fx && cur === "MXN") { v = v / Number(S.fx.usd_mxn); cur = "USD"; }
    else if (!usd && S.fx && cur === "USD") { v = v * Number(S.fx.usd_mxn); cur = "MXN"; }
    return `$${nf.format(Math.round(v))} ${cur}`;
  }
  const km = v => (v == null ? "— km" : `${nf.format(v)} km`);
  const thumb = (u, w = 360) => { if (!u) return ""; try { const x = new URL(u); if (/cdn\.shopify\.com|\.myshopify\.com/.test(x.host) || /\/cdn\/shop\//.test(x.pathname)) { x.searchParams.set("width", "640"); return x.toString(); } } catch (e) {} return typeof th === "function" ? th(u, w) : u; };
  // Portada con respaldo: si una foto ya no abre (liga caducada o borrada), se prueba la siguiente (hasta 8)
  const coverImg = (list, attrs = 'loading="lazy"') => {
    const l = (list || []).filter(Boolean);
    return l.length ? `<img src="${h(thumb(l[0]))}" data-alts="${h(JSON.stringify(l.slice(1, 8).map(u => thumb(u))))}" alt="" ${attrs} referrerpolicy="no-referrer" onerror="PrecioCalle.nextPh(this)">` : "";
  };
  PC.nextPh = img => { let alts = []; try { alts = JSON.parse(img.dataset.alts || "[]"); } catch (e) {} if (!alts.length) { img.remove(); return; } img.dataset.alts = JSON.stringify(alts.slice(1)); img.src = alts[0]; };
  const median = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
  // "Mini clásico", no "Mini Mini clásico": si el modelo ya empieza con la marca, no se repite.
  const modelLabel = (make, model) => (model && make && model.toLowerCase().startsWith(make.toLowerCase()) ? model : [make, model].filter(Boolean).join(" "));
  // Fuentes que aún no están activas no salen en la vista pública: nombre legible desde su id.
  const sourceName = id => String(id || "").replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  const fmtDate = d => { if (!d) return "—"; const [y, m, dd] = String(d).split("-"); return `${dd}/${m}/${y}`; };
  // "Rojo Guardia" · "GT Silver" · "Rojo" (familia) · null
  const colorTxt = (name, fam, raw) => name || (raw && String(raw).trim()) || (fam ? fam[0].toUpperCase() + fam.slice(1) : null);
  const yearsAgo = d => { const n = Math.floor(daysBetween(d, today()) / 365.25); return n <= 1 ? "hace más de un año" : `hace ${n} años`; };

  // ── vista ──────────────────────────────────────────────────────────────
  PC.render = async function (root) {
    if (!root) return;
    injectCss();
    if (!S.loaded && !S.loading && typeof kv !== "undefined") {
      const raw = await kv.get(CACHE_KEY());
      if (raw && raw.ls && !S.loaded && !S.loading) {
        try { ingest(raw); S.rawSig = sig(raw); refreshLater(root); } catch (e) { S.loaded = false; }   // copia de una versión vieja: se pide completa
      }
    }
    if (!S.loaded) {
      root.innerHTML = `<div class="pc"><header class="pc-head"><div><h2 class="tab-title">Precio de Calle</h2>
        <p class="pc-lead">Lo que de verdad piden por autos de entusiasta en México.</p></div></header>
        <div class="grid">${'<div class="skel" style="aspect-ratio:4/3"></div>'.repeat(6)}</div></div>`;
      try { S.loading = S.loading || load(); await S.loading; S.error = null; }
      catch (e) { S.error = e; S.loading = null; }
    }
    const deep = location.hash.match(/^#calle\/([a-z0-9-]+)$/);
    if (deep && !S.view) S.view = { mode: "mercados", market: deep[1], win: "1a" };
    draw(root);
    if (location.hash === "#capturar") PC.openCaptura();
  };

  // Pide lo nuevo por detrás. Si algo cambió se redibuja, salvo que tengas una ventana abierta o estés escribiendo:
  // entonces se aplica la próxima vez que cambies algo (los datos ya quedaron cargados).
  function refreshLater(root) {
    const before = S.rawSig;
    S.loading = load().then(() => {
      const busy = document.querySelector(".scrim.show") || (root.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName));
      if (S.rawSig !== before && root.style.display !== "none" && !busy) { const y = scrollY; draw(root); scrollTo(0, y); }
    }).catch(() => { S.loading = null; });
  }

  function filtered() {
    const f = S.f, q = f.q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
    // Estado: en venta (por omisión) · probablemente vendidos (publicados hace más de un año) · todos
    const stOk = x => f.st === "todos" || (f.st === "vendidos" ? x.stale : !x.stale);
    let a = S.vehicles.filter(x => x.active && stOk(x)
      && (!f.make || x.make === f.make) && (!f.model || x.model === f.model) && (!f.gen || x.gen === f.gen) && (!f.variant || x.variant === f.variant)
      && (!f.tx || x.tx === f.tx) && (!f.seg || x.seg === f.seg) && (!q || q.split(/\s+/).every(w => x.search.includes(w))));
    const pv = x => (x.price && x.price.price != null ? Number(x.price.price) * (x.price.currency === "USD" && S.fx ? Number(S.fx.usd_mxn) : 1) : null);
    const by = {
      recientes: (a, b) => String(b.firstSeen).localeCompare(String(a.firstSeen)),
      precio_asc: (a, b) => (pv(a) ?? 1e15) - (pv(b) ?? 1e15),
      precio_desc: (a, b) => (pv(b) ?? -1) - (pv(a) ?? -1),
      anio_asc: (a, b) => (a.year ?? 9999) - (b.year ?? 9999),
      anio_desc: (a, b) => (b.year ?? 0) - (a.year ?? 0),
      km_asc: (a, b) => (a.km ?? 1e9) - (b.km ?? 1e9),
    };
    return a.sort(by[f.sort] || by.recientes);
  }

  function draw(root) {
    if (S.error) {
      root.innerHTML = `<div class="pc"><header class="pc-head"><div><h2 class="tab-title">Precio de Calle</h2></div></header>
        <div class="empty"><h2>No se pudo cargar el mercado</h2><p>${h(S.error.message || S.error)}</p>
        <button class="btn" onclick="PrecioCalle.reload()">Reintentar</button></div></div>`;
      return;
    }
    // "act" = en venta de verdad: activos y publicados hace menos de un año (lo demás es referencia)
    const actAll = S.vehicles.filter(x => x.active), act = actAll.filter(x => !x.stale), staleN = actAll.length - act.length;
    const makes = [...new Set(actAll.map(x => x.make))].sort();
    const models = [...new Set(actAll.filter(x => !S.f.make || x.make === S.f.make).map(x => x.model))].sort();
    const ofModel = S.f.model ? actAll.filter(x => x.model === S.f.model && (!S.f.make || x.make === S.f.make)) : [];
    const gens = [...new Set(ofModel.map(x => x.gen).filter(Boolean))].sort((a, b) => (Math.min(...ofModel.filter(x => x.gen === a).map(x => x.year || 9999)) - Math.min(...ofModel.filter(x => x.gen === b).map(x => x.year || 9999))));
    const variants = S.f.model ? [...new Set(ofModel.filter(x => !S.f.gen || x.gen === S.f.gen).map(x => x.variant))].sort((a, b) => (/por confirmar/.test(a) - /por confirmar/.test(b)) || a.localeCompare(b, "es")) : [];
    const txs = [...new Set(actAll.map(x => x.tx).filter(Boolean))];
    const segs = [...new Set(actAll.map(x => x.seg).filter(Boolean))];
    const srcN = new Set(act.flatMap(x => x.sourceIds)).size;
    const last = act.map(x => x.lastSeen).sort().pop();
    const list = filtered(), shown = list.slice(0, S.limit);
    const opt = (v, cur, label) => `<option value="${h(v)}"${v === cur ? " selected" : ""}>${h(label)}</option>`;
    // vista: "mercados" (directorio por versión → página de cada mercado) o "autos" (la lista de siempre)
    S.view = S.view || { mode: "mercados", market: null, win: "1a" };
    const mode = S.view.mode || "mercados", market = S.view.market ? markets().find(m => m.slug === S.view.market) || null : null;

    root.innerHTML = `<div class="pc">
      <header class="pc-head">
        <div><h2 class="tab-title">Precio de Calle</h2>
          <p class="pc-lead">Lo que de verdad piden por autos de entusiasta en México. Contamos autos, no anuncios: si el mismo coche está en tres agencias, cuenta una vez.</p></div>
        <div class="pc-cur" role="group" aria-label="Moneda">
          <button class="${S.usd ? "" : "on"}" aria-pressed="${!S.usd}" onclick="PrecioCalle.setUsd(false)">MXN</button>
          <button class="${S.usd ? "on" : ""}" aria-pressed="${S.usd}" ${S.fx ? "" : "disabled"} title="${S.fx ? `FIX Banxico ${h(S.fx.day)}: ${h(S.fx.usd_mxn)}` : "Falta el tipo de cambio FIX de Banxico"}" onclick="PrecioCalle.setUsd(true)">USD</button>
        </div>
      </header>
      <dl class="pc-stats">
        <div><dt>Autos en venta</dt><dd>${nf.format(act.length)}</dd></div>
        <div><dt>Anuncios</dt><dd>${nf.format(S.listings)}</dd></div>
        <div><dt>Fuentes</dt><dd>${nf.format(srcN)}</dd></div>
        <div><dt>Actualizado</dt><dd>${h(fmtDate(last))}</dd></div>
      </dl>
      ${adminPanel()}
      ${actAll.length ? `<div class="pc-modes" role="tablist" aria-label="Vista">
        <button role="tab" aria-selected="${mode === "mercados"}" class="${mode === "mercados" ? "on" : ""}" onclick="PrecioCalle.setView('mode','mercados')">Mercados</button>
        <button role="tab" aria-selected="${mode === "autos"}" class="${mode === "autos" ? "on" : ""}" onclick="PrecioCalle.setView('mode','autos')">Todos los autos</button></div>` : ""}
      ${actAll.length && mode === "mercados" ? (market && S.view.confirm === market.slug && canEdit() ? confirmPage(market) : market ? marketPage(market) : directory()) : actAll.length ? `
      <div class="toolbar pc-filters">
        <input class="ctrl grow" placeholder="Buscar: 993, GT3, Testarossa…" value="${h(S.f.q)}" oninput="PrecioCalle.set('q', this.value)">
        <select class="ctrl" aria-label="Marca" onchange="PrecioCalle.set('make', this.value)">${opt("", S.f.make, "Todas las marcas")}${makes.map(m => opt(m, S.f.make, m)).join("")}</select>
        <select class="ctrl" aria-label="Modelo" onchange="PrecioCalle.set('model', this.value)">${opt("", S.f.model, "Todos los modelos")}${models.map(m => opt(m, S.f.model, m)).join("")}</select>
        ${gens.length > 1 ? `<select class="ctrl" aria-label="Generación" onchange="PrecioCalle.set('gen', this.value)">${opt("", S.f.gen, "Todas las generaciones")}${gens.map(g => opt(g, S.f.gen, g)).join("")}</select>` : ""}
        ${variants.length > 1 ? `<select class="ctrl" aria-label="Versión" onchange="PrecioCalle.set('variant', this.value)">${opt("", S.f.variant, "Todas las versiones")}${variants.map(v => opt(v, S.f.variant, v)).join("")}</select>` : ""}
        <select class="ctrl" aria-label="Transmisión" onchange="PrecioCalle.set('tx', this.value)">${opt("", S.f.tx, "Cualquier caja")}${txs.map(t => opt(t, S.f.tx, TX[t] || t)).join("")}</select>
        <select class="ctrl" aria-label="Segmento" onchange="PrecioCalle.set('seg', this.value)">${opt("", S.f.seg, "Todos los segmentos")}${segs.map(t => opt(t, S.f.seg, SEG[t] || t)).join("")}</select>
        ${staleN ? `<select class="ctrl" aria-label="Estado" onchange="PrecioCalle.set('st', this.value)">${opt("venta", S.f.st, "En venta")}${opt("vendidos", S.f.st, `Probablemente vendidos (${staleN})`)}${opt("todos", S.f.st, "En venta y vendidos")}</select>` : ""}
        <select class="ctrl" aria-label="Orden" onchange="PrecioCalle.set('sort', this.value)">
          ${opt("recientes", S.f.sort, "Más recientes")}${opt("precio_asc", S.f.sort, "Precio: menor a mayor")}${opt("precio_desc", S.f.sort, "Precio: mayor a menor")}
          ${opt("anio_asc", S.f.sort, "Año: más antiguos")}${opt("anio_desc", S.f.sort, "Año: más nuevos")}${opt("km_asc", S.f.sort, "Menos km")}</select>
      </div>
      <p class="pc-count">${list.length === 1 ? "1 auto" : `${nf.format(list.length)} autos`}${S.f.st === "vendidos" ? " publicados hace más de un año (probablemente vendidos)" : (S.f.st === "todos" ? actAll : act).length !== list.length ? ` de ${nf.format((S.f.st === "todos" ? actAll : act).length)}` : ""}</p>
      <div class="grid pc-grid">${shown.map(card).join("") || `<p class="pc-none">Nada con esos filtros.</p>`}</div>
      ${list.length > shown.length ? `<div class="mk-more"><button class="btn" onclick="PrecioCalle.more()">Cargar más</button></div>` : ""}
      ${analysis(act)}
      ${byModel(act)}` : `
      <div class="empty"><h2>Todavía no hay autos</h2><p>En cuanto corra la primera captura de las fuentes, aquí aparece el mercado.</p></div>`}
      <p class="pc-foot">Precios <b>pedidos</b> en anuncios públicos, no precios de venta. Cada auto muestra de qué anuncios sale su información.</p>
    </div>`;
    wireTips(root.querySelector("#pcAnalisis"));
    wireTips(root.querySelector("#pcMarket"));
    if (canEdit()) PC.loadCapturas();
  }

  function card(x) {
    const p = x.price, low = x.confidence < 0.7;
    return `<article class="car pc-card" onclick="PrecioCalle.open('${x.id}')" tabindex="0" onkeydown="if(event.key==='Enter')PrecioCalle.open('${x.id}')">
      <div class="ph">${x.photo ? coverImg(x.photos) : `<div class="noimg"></div>`}
        <div class="pc-badges">${[x.demo ? `<span class="pc-badge pc-demo">DEMO</span>` : "",
          x.sourceIds.length > 1 ? `<span class="pc-badge">En ${x.sourceIds.length} fuentes</span>` : "",
          x.stale ? `<span class="pc-badge" title="Publicado el ${h(fmtDate(x.publishedOn))}">Prob. vendido · ${h(String(x.publishedOn).slice(0, 4))}</span>` : "",
          canEdit() && S.revBy.has(x.id) ? `<span class="pc-badge pc-dup" title="Puede ser el mismo auto que otro anuncio: revísalo en Agregar autos › Posibles repetidos">¿Repetido?</span>` : ""].join("")}</div></div>
      <div class="body">
        <div class="nm">${h(x.name || x.listings[0].title)}</div>
        <div class="meta"><b>${h(x.year ?? "—")}</b><span>${h(km(x.km))}</span>${x.tx ? `<span>${h(TX[x.tx] || x.tx)}</span>` : ""}${x.colorExt ? `<span>${h(x.colorExt)}</span>` : ""}${x.city ? `<span>${h(x.city)}</span>` : ""}</div>
        <div class="pc-price">${h(money(p))}${p && p.negotiable && p.price != null ? ` <small>· negociable</small>` : ""}</div>
        ${low ? `<div class="pc-note">Datos por confirmar</div>` : ""}
      </div></article>`;
  }

  // ── análisis del mercado: cuándo se publicaron, cuánto llevan, qué precios se movieron ──
  function analysis(act) {
    const dated = act.filter(x => x.daysKnown);
    // publicaciones por mes (fecha que declara la fuente), últimos 18 meses + "antes"
    const now = new Date(today()), months = [];
    for (let i = 17; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); }
    const cnt = Object.fromEntries(months.map(m => [m, 0])); let before = 0;
    for (const x of dated) { const m = String(x.publishedOn).slice(0, 7); if (m in cnt) cnt[m]++; else if (m < months[0]) before++; }
    const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const bars = [...(before ? [["antes", before, `Antes de ${MES[Number(months[0].slice(5)) - 1]} ${months[0].slice(0, 4)}`]] : []),
      ...months.map(m => [m, cnt[m], `${MES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`])];
    let chart = `<p class="pc-foot">Ninguna fuente activa dice cuándo publicó sus autos todavía.</p>`;
    if (dated.length) {
      const W = 640, H = 200, L = 28, R = 8, T = 14, B = 30, max = Math.max(...bars.map(b => b[1]), 1), bw = (W - L - R) / bars.length;
      const yt = ticks(0, max, Math.min(4, max)).filter(v => Number.isInteger(v)), Y = v => T + (1 - v / yt[yt.length - 1]) * (H - T - B);
      chart = `<svg class="pc-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Autos publicados por mes">
        ${yt.map(v => `<line class="pc-grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="pc-ax" x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`).join("")}
        ${bars.map(([k, v, lab], i) => { const x0 = L + i * bw, y = Y(v), hgt = Y(0) - y;
          return `${v ? `<path class="pc-bar" d="M${(x0 + 1).toFixed(1)},${Y(0).toFixed(1)}V${(y + Math.min(4, hgt)).toFixed(1)}q0,-${Math.min(4, hgt).toFixed(1)} ${Math.min(4, hgt).toFixed(1)},-${Math.min(4, hgt).toFixed(1)}H${(x0 + bw - 1 - Math.min(4, hgt)).toFixed(1)}q${Math.min(4, hgt).toFixed(1)},0 ${Math.min(4, hgt).toFixed(1)},${Math.min(4, hgt).toFixed(1)}V${Y(0).toFixed(1)}Z"/>` : ""}
            <rect class="pc-hit" x="${x0.toFixed(1)}" y="${T}" width="${bw.toFixed(1)}" height="${H - T - B}" data-tip="${tip(`${lab}\n${v === 1 ? "1 auto" : `${v} autos`}`)}"/>
            ${i % 3 === (bars.length - 1) % 3 ? `<text class="pc-ax" x="${(x0 + bw / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle">${k === "antes" ? "antes" : `${MES[Number(k.slice(5)) - 1]} ${k.slice(2, 4)}`}</text>` : ""}`; }).join("")}
        <line class="pc-base" x1="${L}" x2="${W - R}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}"/></svg>`;
    }
    // más tiempo en venta
    const longest = act.slice().sort((a, b) => (b.days ?? 0) - (a.days ?? 0) || (b.daysKnown - a.daysKnown)).slice(0, 8);
    // cambios de precio
    const changes = act.flatMap(x => x.changes.map(c => ({ ...c, x }))).sort((a, b) => String(b.day).localeCompare(String(a.day))).slice(0, 12);
    return `<section class="pc-section" id="pcAnalisis"><div class="home-sechead"><h2>Tiempo en el mercado</h2></div>
      <div class="pc-split">
        <div><h4 class="pc-h4">Cuándo se publicaron</h4>${chart}
          <p class="pc-foot">${dated.length} de ${act.length} autos traen la fecha de publicación de su fuente. Los demás se cuentan desde que los vimos por primera vez.</p></div>
        <div><h4 class="pc-h4">Más tiempo a la venta</h4>
          <table class="pc-table"><tbody>${longest.map(x => `<tr onclick="PrecioCalle.open('${x.id}')" class="pc-rowlink"><th scope="row">${h(x.name)}${x.year ? ` · ${x.year}` : ""}</th>
            <td class="num">${h(dayTxt(x.days))}${x.daysKnown ? "" : ` <span class="pc-insuf" title="La fuente no da la fecha: desde que lo vimos">*</span>`}</td></tr>`).join("")}</tbody></table>
          ${longest.some(x => !x.daysKnown) ? `<p class="pc-foot">* Desde que lo vimos; la fuente no dice cuándo lo publicó.</p>` : ""}</div>
      </div>
      <div class="pc-sub"><h4 class="pc-h4">Cambios de precio</h4>
        ${changes.length ? `<table class="pc-table"><thead><tr><th>Auto</th><th>Fecha</th><th class="num">Antes</th><th class="num">Ahora</th><th class="num">Cambio</th></tr></thead><tbody>
          ${changes.map(c => { const p = pct(c.from, c.to); return `<tr class="pc-rowlink" onclick="PrecioCalle.open('${c.x.id}')"><th scope="row">${h(c.x.name)}${c.x.year ? ` · ${c.x.year}` : ""}</th><td>${c.announced ? `<span title="La fuente muestra el precio anterior tachado; no dice cuándo bajó">Rebaja anunciada*</span>` : h(fmtDate(c.day))}</td>
            <td class="num">${h(money({ price: c.from, currency: c.currency }))}</td><td class="num">${h(money({ price: c.to, currency: c.currency }))}</td><td class="num">${p < 0 ? "↓" : "↑"} ${Math.abs(p)}%</td></tr>`; }).join("")}</tbody></table>`
        : `<p class="pc-foot">Todavía ningún auto ha cambiado de precio desde que los vemos. La captura diaria compara cada día el precio de cada anuncio y aquí aparece cuando alguno sube o baja.</p>`}
        ${changes.some(c => c.announced) ? `<p class="pc-foot">* La fuente muestra el precio anterior tachado junto al actual. No dice cuándo bajó, así que no lleva fecha.</p>` : ""}
      </div>
      <div class="pc-tip" role="tooltip" hidden></div></section>`;
  }

  // Mediana pedida por modelo: solo con n suficiente; si no, "datos insuficientes".
  function byModel(act) {
    const minN = Number(S.settings.min_n_for_stats ?? 5);
    // Un GT3 no pide lo mismo que un Carrera o un Targa: cada versión es su propio mercado.
    const groups = new Map(), byModelN = new Map();
    for (const x of act) {
      const m = modelLabel(x.make, x.model), k = `${m} · ${x.variant}`;
      if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); byModelN.set(m, (byModelN.get(m) || 0) + 1);
    }
    const modelOf = k => k.split(" · ")[0];
    const rows = [...groups.entries()].sort((a, b) => (byModelN.get(modelOf(b[0])) - byModelN.get(modelOf(a[0]))) || modelOf(a[0]).localeCompare(modelOf(b[0]), "es")
        || (/por confirmar/.test(a[0]) - /por confirmar/.test(b[0])) || b[1].length - a[1].length).map(([k, xs]) => {
      const yrs = xs.map(x => x.year).filter(Boolean), yTxt = yrs.length ? (Math.min(...yrs) === Math.max(...yrs) ? String(yrs[0]) : `${Math.min(...yrs)}–${Math.max(...yrs)}`) : "—";
      const mx = xs.map(x => x.price).filter(p => p && p.price != null && (p.currency === "MXN" || S.fx))
        .map(p => Number(p.price) * (p.currency === "USD" ? Number(S.fx.usd_mxn) : 1));
      const med = mx.length >= minN ? money({ price: median(mx), currency: "MXN" }) : null;
      const dk = xs.filter(x => x.daysKnown).map(x => x.days);
      const dmed = dk.length >= minN ? `${nf.format(Math.round(median(dk)))} días` : null;
      const falta = Math.max(0, minN - mx.length);
      return `<tr><th scope="row">${h(k)}</th><td class="num">${h(yTxt)}</td><td class="num">${xs.length}</td><td class="num">${med ? h(med) : `<span class="pc-insuf">Faltan ${falta} con precio</span>`}</td>
        <td class="num">${dmed ? h(dmed) : `<span class="pc-insuf">${dk.length} con fecha</span>`}</td></tr>`;
    }).join("");
    const covered = [...groups.values()].filter(xs => xs.filter(x => x.price && x.price.price != null).length >= minN).length;
    return `<section class="pc-section"><div class="home-sechead"><h2>Por modelo y versión</h2></div>
      <p class="pc-foot" style="margin:0 0 12px">${covered} de ${groups.size} versiones tienen ya ${minN} o más autos con precio para comparar.</p>
      <div class="pc-tablewrap"><table class="pc-table"><thead><tr><th>Modelo · versión</th><th class="num">Años</th><th class="num">Autos (n)</th><th class="num">Mediana pedida</th><th class="num">Tiempo publicado (mediana)</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="pc-foot">La mediana aparece cuando hay al menos ${minN} autos con precio de la misma versión; el tiempo publicado, cuando ${minN} de ellos traen la fecha de publicación de su fuente. El año pesa mucho: abre un auto para verlo contra los demás por año.</p></section>`;
  }

  // ══ Mercados (como classic.com): un mercado = marca · modelo · generación · versión ══════
  // Directorio con foto → página de cada mercado con ventanas de tiempo (3 meses … 5 años),
  // estadísticas, gráficas (precios en el tiempo, km, años, volumen, ubicación) y tarjetas de anuncios.
  // Fecha de cada auto: la que publica el anuncio; si no la dice, el primer día que lo vimos (marcada con *).
  const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const pubDate = x => x.publishedOn || x.firstSeen;
  // "hace 3 meses" a partir de los días
  const agoTxt = d => (d == null ? "" : d < 1 ? "hoy" : d < 30 ? (d === 1 ? "hace 1 día" : `hace ${d} días`) : d < 365 ? ((n => (n === 1 ? "hace 1 mes" : `hace ${n} meses`))(Math.round(d / 30.44))) : ((n => (n === 1 ? "hace 1 año" : `hace ${n} años`))(Math.floor(d / 365.25))));
  // Fecha para mostrar: exacta ("14 ago 2026 · hace 3 meses"), aproximada ("≈ ago 2026 · hace 3 meses": el anuncio
  // solo dice "hace 3 meses") o, si no la dice, "Visto desde 12 nov 2026*". Nunca "publicado hoy" sin saberlo.
  const pubTxt = x => {
    if (!x.publishedOn) return `Visto desde ${fmtDay(x.firstSeen)}*`;
    const ago = agoTxt(daysBetween(x.publishedOn, today()));
    if (x.publishedApprox) { const [y, m] = String(x.publishedOn).split("-"); return `≈ ${MES[Number(m) - 1]} ${y} · ${ago}`; }
    return `${fmtDay(x.publishedOn)} · ${ago}`;
  };
  const fmtDay = d => { if (!d) return "—"; const [y, m, dd] = String(d).split("-"); return `${Number(dd)} ${MES[Number(m) - 1]} ${y}`; };
  const marketSlug = x => slugify(`${x.make} ${x.model} ${x.variant}`);
  const WINDOWS = [["3m", "3 meses", 91], ["6m", "6 meses", 182], ["1a", "1 año", 365], ["3a", "3 años", 1096], ["5a", "5 años", 1826], ["todo", "Todo", null]];
  const statusOf = x => (x.active && !x.stale ? "venta" : x.stale ? "vendido" : "fuera");
  const STATUS_TXT = { venta: "En venta", vendido: "Prob. vendido", fuera: "Ya no aparece" };
  // "Benito Juárez - Distrito Federal" → "CDMX"; "Monterrey, NL" → "Monterrey"
  const place = x => {
    const raw = String(x.city || "").trim(); if (!raw) return null;
    const s = raw.includes(" - ") ? raw.split(" - ").pop() : raw.split(",")[0];
    return /distrito federal|ciudad de m[eé]xico|cdmx/i.test(s) ? "CDMX" : s.replace(/\s+/g, " ").trim();
  };

  function markets() {
    if (S.mk) return S.mk;
    const by = new Map();
    for (const x of S.vehicles) {
      const slug = marketSlug(x);
      if (!by.has(slug)) by.set(slug, { slug, make: x.make, model: x.model, gen: x.gen, variant: x.variant, vname: x.vname, label: modelLabel(x.make, x.model), vehicles: [] });
      by.get(slug).vehicles.push(x);
    }
    for (const m of by.values()) {
      m.live = m.vehicles.filter(v => statusOf(v) === "venta");
      // foto del mercado: la del auto en venta visto más recientemente que tenga foto
      const withPhoto = (m.live.length ? m.live : m.vehicles).filter(v => v.photo).sort((a, b) => String(b.lastSeen).localeCompare(String(a.lastSeen)));
      m.photo = withPhoto[0] ? withPhoto[0].photo : null;
      m.photos = withPhoto.flatMap(v => v.photos.slice(0, 2)).slice(0, 8);   // de respaldo si la portada ya no abre
      const yrs = m.vehicles.map(v => v.year).filter(Boolean);
      m.years = yrs.length ? (Math.min(...yrs) === Math.max(...yrs) ? String(yrs[0]) : `${Math.min(...yrs)}–${Math.max(...yrs)}`) : "";
      m.prices = m.live.map(v => toMxn(v.price)).filter(p => p != null);
    }
    return (S.mk = [...by.values()]);
  }

  PC.goMarket = function (slug) {
    S.view = { ...(S.view || {}), market: slug || null, mode: "mercados" };
    try { history.replaceState(null, "", slug ? `#calle/${slug}` : "#calle"); } catch (e) {}
    draw(root());
    const el = document.getElementById("pcMarket") || root().querySelector(".pc-mercados");
    if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  // volver de un mercado a la generación de donde viene (sirve también si se entró por enlace directo)
  PC.backFromMarket = function (slug) { const m = markets().find(z => z.slug === slug); PC.goModel(m ? m.label : null, m ? (m.gen || GEN_NONE) : null); };
  PC.setView = function (k, v) { S.view = { ...(S.view || {}), [k]: v }; draw(root()); };

  // ── directorio en tres pasos: modelo (una foto por modelo) → generación → versión ──
  // Con búsqueda escrita se salta los pasos y muestra directo las versiones que coinciden.
  const GEN_NONE = "Generación por confirmar";
  const genKey = m => m.gen || GEN_NONE;
  function aggOf(list) {
    const live = list.flatMap(m => m.live), all = list.flatMap(m => m.vehicles);
    const withPhoto = (live.length ? live : all).filter(v => v.photo).sort((a, b) => String(b.lastSeen).localeCompare(String(a.lastSeen)));
    const yrs = all.map(v => v.year).filter(Boolean), prices = list.flatMap(m => m.prices);
    // portada y sus respaldos (si una foto ya no abre, la siguiente): hasta 2 fotos de cada uno de los autos más recientes
    return { live: live.length, total: all.length, photo: withPhoto.length ? withPhoto.flatMap(v => v.photos.slice(0, 2)).slice(0, 8) : null, prices,
      minYear: yrs.length ? Math.min(...yrs) : 0,
      years: yrs.length ? (Math.min(...yrs) === Math.max(...yrs) ? String(yrs[0]) : `${Math.min(...yrs)}–${Math.max(...yrs)}`) : "" };
  }
  const priceTxt = ps => { if (!ps.length) return "Sin autos en venta hoy"; const lo = Math.min(...ps), hi = Math.max(...ps);
    return ps.length >= 3 ? `Mediana ${short(median(ps))}` : lo === hi ? short(lo) : `${short(lo)} – ${short(hi)}`; };
  const enVenta = n => (n === 1 ? "1 en venta" : `${nf.format(n)} en venta`);
  const dcard = (onclick, photo, title, sub, price) => `<button class="pc-mcard" onclick="${onclick}">
        <span class="pc-mph">${coverImg(Array.isArray(photo) ? photo : [photo])}</span>
        <span class="pc-mtx"><b>${h(title)}</b><small>${h(sub)}</small><span class="pc-mprice">${h(price)}</span></span></button>`;
  const jsq = s => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  PC.goModel = function (label, gen) {
    S.view = { ...(S.view || {}), market: null, mode: "mercados", dmodel: label || null, dgen: gen || null };
    try { history.replaceState(null, "", "#calle"); } catch (e) {}
    draw(root());
    const el = root().querySelector(".pc-mercados"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  function directory() {
    const v = S.view, q = (v.dq || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
    const all = markets().filter(m => !v.dmake || m.make === v.dmake);
    const sortKey = v.dsort || "autos";
    const sorters = {
      autos: (a, b) => b.agg.live - a.agg.live || b.agg.total - a.agg.total,
      precio: (a, b) => (median(b.agg.prices) ?? -1) - (median(a.agg.prices) ?? -1),
      nombre: (a, b) => a.name.localeCompare(b.name, "es"),
    };
    const makes = [...new Set(markets().map(m => m.make))].sort();
    const opt = (val, cur, label) => `<option value="${h(val)}"${val === (cur || "") ? " selected" : ""}>${h(label)}</option>`;
    const toolbar = `<div class="toolbar pc-filters">
        <input class="ctrl grow" placeholder="Buscar: 911 GT3, Urus, 993…" value="${h(v.dq || "")}" oninput="PrecioCalle.dSearch(this.value)">
        <select class="ctrl" aria-label="Marca" onchange="PrecioCalle.setView('dmake', this.value)">${opt("", v.dmake, "Todas las marcas")}${makes.map(m => opt(m, v.dmake, m)).join("")}</select>
        <select class="ctrl" aria-label="Orden" onchange="PrecioCalle.setView('dsort', this.value)">${opt("autos", v.dsort, "Más autos en venta")}${opt("precio", v.dsort, "Precio (mediana)")}${opt("nombre", v.dsort, "Nombre")}</select>
      </div>`;
    const verCard = m => { const a = aggOf([m]);
      return dcard(`PrecioCalle.goMarket('${m.slug}')`, m.photo ? [m.photo, ...(m.photos || [])] : null, m.vname || m.variant,
        `${a.years ? `${a.years} · ` : ""}${enVenta(m.live.length)}${m.vehicles.length !== m.live.length ? ` · ${m.vehicles.length} en total` : ""}`, priceTxt(m.prices)); };
    const wrap = (inner, count) => `<div class="pc-mercados">${toolbar}<p class="pc-count">${count}</p>${inner}</div>`;

    // búsqueda: versiones que coinciden, agrupadas por modelo y generación
    if (q) {
      // cada palabra buscada debe ser el inicio de una palabra ("rs" no encuentra "Porsche")
      const ms = all.filter(m => { const toks = ` ${m.label} ${m.variant}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ");
        return q.split(/\s+/).every(w => toks.includes(" " + w)); })
        .map(m => ({ m, name: `${m.label} ${m.variant}`, agg: aggOf([m]) })).sort(sorters[sortKey]).map(o => o.m);
      const groups = new Map();
      for (const m of ms) { const k = `${m.label} · ${genKey(m)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
      return wrap([...groups.entries()].map(([k, list]) => `<section class="pc-mgroup"><h3 class="pc-mgh">${h(k)} <span>${enVenta(aggOf(list).live)}</span></h3>
        <div class="pc-mgrid">${list.map(verCard).join("")}</div></section>`).join("") || `<p class="pc-none">Nada con esa búsqueda.</p>`,
        ms.length === 1 ? "1 versión" : `${nf.format(ms.length)} versiones`);
    }

    const byModel = new Map();
    for (const m of all) { if (!byModel.has(m.label)) byModel.set(m.label, []); byModel.get(m.label).push(m); }
    const model = v.dmodel && byModel.get(v.dmodel);

    // paso 1: un cuadro por modelo
    if (!model) {
      const rows = [...byModel.entries()].map(([label, list]) => ({ label, list, name: label, agg: aggOf(list) })).sort(sorters[sortKey]);
      return wrap(`<div class="pc-mgrid">${rows.map(r => { const gens = new Set(r.list.map(genKey)).size;
        return dcard(`PrecioCalle.goModel('${jsq(r.label)}')`, r.agg.photo, r.label,
          `${r.agg.years ? `${r.agg.years} · ` : ""}${enVenta(r.agg.live)}${gens > 1 ? ` · ${gens} generaciones` : ""}`, priceTxt(r.agg.prices)); }).join("")}</div>`,
        `${byModel.size === 1 ? "1 modelo" : `${nf.format(byModel.size)} modelos`} · toca uno para ver sus generaciones y versiones`);
    }

    // paso 2: generaciones del modelo (si solo hay una, directo a sus versiones)
    const byGen = new Map();
    for (const m of model) { const k = genKey(m); if (!byGen.has(k)) byGen.set(k, []); byGen.get(k).push(m); }
    const gen = byGen.size === 1 ? [...byGen.keys()][0] : v.dgen && byGen.has(v.dgen) ? v.dgen : null;
    const back = (fn, txt) => `<button class="btn ghost sm pc-back" onclick="${fn}">← ${h(txt)}</button>`;
    if (!gen) {
      const rows = [...byGen.entries()].map(([g, list]) => ({ g, list, agg: aggOf(list) }))
        .sort((a, b) => (a.g === GEN_NONE) - (b.g === GEN_NONE) || b.agg.minYear - a.agg.minYear);
      return wrap(`${back("PrecioCalle.goModel(null)", "Todos los modelos")}<h3 class="pc-mgh">${h(v.dmodel)} <span>${enVenta(aggOf(model).live)}</span></h3>
        <div class="pc-mgrid">${rows.map(r => dcard(`PrecioCalle.goModel('${jsq(v.dmodel)}', '${jsq(r.g)}')`, r.agg.photo, r.g,
          `${r.agg.years ? `${r.agg.years} · ` : ""}${enVenta(r.agg.live)} · ${r.list.length === 1 ? "1 versión" : `${r.list.length} versiones`}`, priceTxt(r.agg.prices))).join("")}</div>`,
        `${byGen.size} generaciones · toca una para ver sus versiones`);
    }

    // paso 3: versiones de esa generación
    const list = byGen.get(gen).map(m => ({ m, name: m.vname || m.variant, agg: aggOf([m]) })).sort(sorters[sortKey]).map(o => o.m);
    return wrap(`${byGen.size > 1 ? back(`PrecioCalle.goModel('${jsq(v.dmodel)}')`, `Generaciones de ${v.dmodel}`) : back("PrecioCalle.goModel(null)", "Todos los modelos")}
      <h3 class="pc-mgh">${h(v.dmodel)}${byGen.size > 1 || (gen !== GEN_NONE && !v.dmodel.toLowerCase().includes(gen.toLowerCase())) ? ` · ${h(gen)}` : ""} <span>${enVenta(aggOf(byGen.get(gen)).live)}</span></h3>
      <div class="pc-mgrid">${list.map(verCard).join("")}</div>`,
      `${list.length === 1 ? "1 versión" : `${list.length} versiones`} · toca una para ver su historial`);
  }
  let dqTimer = null;
  PC.dSearch = val => { S.view.dq = val; clearTimeout(dqTimer); dqTimer = setTimeout(() => { draw(root()); const i = root().querySelector(".pc-mercados input"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220); };

  // ── página de un mercado ──
  function marketPage(m) {
    const v = S.view, win = WINDOWS.find(w => w[0] === (v.win || "1a")) || WINDOWS[2];
    const from = win[2] ? new Date(Date.now() - win[2] * 864e5).toISOString().slice(0, 10) : "0000";
    const txs = [...new Set(m.vehicles.map(x => x.tx).filter(Boolean))];
    const inWin = m.vehicles.filter(x => String(pubDate(x)) >= from && (!v.mtx || x.tx === v.mtx));
    const set = inWin.filter(x => !v.mst || v.mst === "todos" || statusOf(x) === v.mst);
    const prices = set.map(x => toMxn(x.price)).filter(p => p != null);
    const recent = set.slice().sort((a, b) => String(pubDate(b)).localeCompare(String(pubDate(a))))[0];
    const mx = p => money({ price: p, currency: "MXN" });
    const statRow = (k, val) => `<tr><th scope="row">${k}</th><td class="num">${val}</td></tr>`;
    const chip = (k, cur, val, label, fn) => `<button class="pc-chip ${cur === val ? "on" : ""}" aria-pressed="${cur === val}" onclick="PrecioCalle.setView('${k}', '${val}')">${label}</button>`;
    const tab = v.mtab || "precios";
    const TABS = [["precios", "Precios"], ["km", "Kilometraje"], ["anios", "Años"], ["volumen", "Volumen"], ["ubicacion", "Ubicación"]];
    const counts = { venta: inWin.filter(x => statusOf(x) === "venta").length, fuera: inWin.filter(x => statusOf(x) !== "venta").length };
    return `<div class="pc-market" id="pcMarket">
      <button class="btn ghost sm pc-back" onclick="PrecioCalle.backFromMarket('${m.slug}')">← ${h(m.label)}${m.gen && !m.label.toLowerCase().includes(m.gen.toLowerCase()) ? ` · ${h(m.gen)}` : ""}</button>
      <header class="pc-mhead">
        ${m.photo ? coverImg([m.photo, ...(m.photos || [])], "") : ""}
        <div><p class="pc-path">${h(m.make)} › ${h(m.model)}${m.gen ? ` › ${h(m.gen)}` : ""}</p>
          <h3 class="pc-mtitle">${h(m.label)} · ${h(m.variant)}</h3>
          <p class="pc-foot" style="margin-top:4px">${m.years ? `${h(m.years)} · ` : ""}${m.live.length} en venta hoy · ${m.vehicles.length} en total desde que medimos</p></div>
      </header>
      ${canEdit() && m.vehicles.some(x => !x.v.version_id) ? `<p><button class="btn sm" onclick="PrecioCalle.openConfirm('${m.slug}')">Confirmar versiones (${m.vehicles.filter(x => !x.v.version_id).length} sin versión)</button></p>` : ""}
      <div class="pc-chips pc-wins" role="group" aria-label="Periodo">${WINDOWS.map(w => chip("win", win[0], w[0], w[1])).join("")}</div>
      <div class="pc-chips" role="group" aria-label="Estado">
        ${chip("mst", v.mst || "todos", "todos", `Todos <span class="pc-chipn">${inWin.length}</span>`)}
        ${chip("mst", v.mst || "todos", "venta", `En venta <span class="pc-chipn">${counts.venta}</span>`)}
        ${chip("mst", v.mst || "todos", "fuera", `Ya no aparecen <span class="pc-chipn">${counts.fuera}</span>`)}
        ${txs.length > 1 ? `<select class="ctrl pc-mtxsel" aria-label="Transmisión" onchange="PrecioCalle.setView('mtx', this.value)"><option value="">Cualquier caja</option>${txs.map(t => `<option value="${h(t)}"${v.mtx === t ? " selected" : ""}>${h(TX[t] || t)}</option>`).join("")}</select>` : ""}
      </div>
      <table class="pc-table pc-mstats"><tbody>
        ${statRow("Promedio pedido", prices.length ? h(mx(prices.reduce((a, b) => a + b, 0) / prices.length)) : "—")}
        ${statRow("Autos publicados", nf.format(set.length))}
        ${statRow("Volumen pedido", prices.length ? h(mx(prices.reduce((a, b) => a + b, 0))) : "—")}
        ${statRow("Más bajo", prices.length ? h(mx(Math.min(...prices))) : "—")}
        ${statRow("Más alto", prices.length ? h(mx(Math.max(...prices))) : "—")}
        ${statRow("Más reciente", recent ? `${h(money(recent.price))}<br><small>${h(pubTxt(recent))}</small>` : "—")}
      </tbody></table>
      <div class="pc-mtabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" onclick="PrecioCalle.setView('mtab', '${k}')">${l}</button>`).join("")}</div>
      <div class="pc-mchart">${set.length ? marketChart(tab, set, win) : `<p class="pc-foot">No hay autos publicados en este periodo. Prueba con un periodo más largo.</p>`}</div>
      <h4 class="pc-h4" style="margin-top:22px">${set.length === 1 ? "1 auto" : `${nf.format(set.length)} autos`} · ${h(win[1].toLowerCase())}</h4>
      <div class="pc-lcards">${set.slice().sort((a, b) => String(pubDate(b)).localeCompare(String(pubDate(a)))).map(lcard).join("")}</div>
      <p class="pc-foot">Precios <b>pedidos</b> en anuncios, no precios de venta. Fecha: la que publica el anuncio; "≈" es aproximada (el anuncio solo dice "hace 3 meses"); "Visto desde …*" es el primer día que lo vimos, porque Marketplace y Mercado Libre dan la fecha solo dentro del anuncio (captúralo desde ahí y se corrige sola). "Ya no aparece": dejó de estar publicado, probablemente se vendió.</p>
      <div class="pc-tip" role="tooltip" hidden></div>
    </div>`;
  }

  function confirmPage(m) {
    return `<div class="pc-market" id="pcMarket"><button class="btn ghost sm pc-back" onclick="PrecioCalle.closeConfirm()">← Volver al mercado</button>
      <h3 class="pc-mtitle">Confirmar versiones · ${h(m.label)}</h3>
      <p class="pc-foot" style="margin-top:4px">Autos de ${h(m.label)} sin versión. Cada uno trae una sugerencia (por lo que dice el anuncio o por su precio): revísala, cámbiala si hace falta y toca Guardar. Queda marcada <span class="pc-man">a mano</span>.</p>
      <div id="pcConfirm"><p class="pc-foot">Cargando anuncios y versiones…</p></div></div>`;
  }

  // tarjeta de anuncio al estilo classic.com
  function lcard(x) {
    const st = statusOf(x), src = x.listings[0] ? (S.sources[x.listings[0].source_id] ? S.sources[x.listings[0].source_id].name : sourceName(x.listings[0].source_id)) : "";
    return `<article class="pc-lcard" onclick="PrecioCalle.open('${x.id}')" tabindex="0" onkeydown="if(event.key==='Enter')PrecioCalle.open('${x.id}')">
      <div class="pc-lph">${x.photo ? coverImg(x.photos) : ""}
        ${place(x) ? `<span class="pc-lloc">${h(place(x))}</span>` : ""}${x.photos.length > 1 ? `<span class="pc-lnum">${x.photos.length} fotos</span>` : ""}</div>
      <div class="pc-lbody">
        <h5>${h([x.year, x.name].filter(Boolean).join(" "))}</h5>
        <p class="pc-lmeta">${[x.km != null ? km(x.km) : null, x.tx ? TX[x.tx] || x.tx : null, x.colorExt].filter(Boolean).map(h).join(" · ") || "&nbsp;"}</p>
        <div class="pc-lrow"><span class="pc-lst pc-lst-${st}">${STATUS_TXT[st]}</span><b class="pc-lprice">${h(money(x.price))}</b></div>
        <div class="pc-lrow"><span class="pc-lsrc">${h(src)}${x.sourceIds.length > 1 ? ` +${x.sourceIds.length - 1}` : ""}</span><small>${h(pubTxt(x))}</small></div>
      </div></article>`;
  }

  // gráficas del mercado
  function marketChart(tab, set, win) {
    // en teléfono, un lienzo más angosto para que números y etiquetas se lean
    const narrow = typeof window !== "undefined" && window.innerWidth < 560;
    const W = narrow ? 380 : 640, H = narrow ? 280 : 250, L = narrow ? 52 : 64, R = 12, T = 14, B = 30;
    if (tab === "volumen") {
      // autos publicados por mes (o por trimestre en periodos largos)
      const quarter = !win[2] || win[2] > 400;
      const key = d => { const [y, m] = String(d).split("-"); return quarter ? `${y}-T${Math.floor((Number(m) - 1) / 3) + 1}` : `${y}-${m}`; };
      const cnt = new Map(); for (const x of set) { const k = key(pubDate(x)); cnt.set(k, (cnt.get(k) || 0) + 1); }
      const keys = [...cnt.keys()].sort(); if (!keys.length) return "";
      // rellenar los meses/trimestres vacíos entre el primero y el último
      const all = []; let [y, p] = keys[0].split(/-T?/).map(Number); const [y1, p1] = keys[keys.length - 1].split(/-T?/).map(Number);
      while (y < y1 || (y === y1 && p <= p1)) { all.push(quarter ? `${y}-T${p}` : `${y}-${String(p).padStart(2, "0")}`); p++; if (p > (quarter ? 4 : 12)) { p = 1; y++; } if (all.length > 80) break; }
      const max = Math.max(...all.map(k => cnt.get(k) || 0), 1), yt = ticks(0, max, Math.min(4, max)).filter(Number.isInteger), top = yt[yt.length - 1] || max;
      const bw = (W - L - R) / all.length, Y = v => T + (1 - v / top) * (H - T - B);
      const lab = k => (quarter ? k.replace("-", " ") : `${MES[Number(k.slice(5)) - 1]} ${k.slice(2, 4)}`);
      return `<svg class="pc-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Autos publicados por ${quarter ? "trimestre" : "mes"}">
        ${yt.map(v => `<line class="pc-grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="pc-ax" x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`).join("")}
        ${all.map((k, i) => { const c = cnt.get(k) || 0, x0 = L + i * bw, y = Y(c);
          return `${c ? (() => { const w = Math.max(2, Math.min(bw - 4, 44)); return `<rect class="pc-bar" x="${(x0 + (bw - w) / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(0) - y).toFixed(1)}" rx="3"/>`; })() : ""}
            <rect class="pc-hit" x="${x0.toFixed(1)}" y="${T}" width="${bw.toFixed(1)}" height="${H - T - B}" data-tip="${tip(`${lab(k)}\n${c === 1 ? "1 auto publicado" : `${c} autos publicados`}`)}"/>
            ${all.length <= 8 || i % Math.ceil(all.length / 8) === 0 ? `<text class="pc-ax" x="${(x0 + bw / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle">${lab(k)}</text>` : ""}`; }).join("")}
        <line class="pc-base" x1="${L}" x2="${W - R}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}"/></svg>
        <p class="pc-foot">Cuántos autos se publicaron cada ${quarter ? "trimestre" : "mes"} (fecha del anuncio o, con *, el primer día que lo vimos).</p>`;
    }
    if (tab === "ubicacion") {
      const cnt = new Map(); for (const x of set) { const k = place(x) || "Sin ciudad"; cnt.set(k, (cnt.get(k) || 0) + 1); }
      const rows = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12), max = rows[0][1];
      return `<div class="pc-hbars">${rows.map(([k, c]) => `<div class="pc-hbar"><span>${h(k)}</span><i style="width:${Math.max(4, (c / max) * 100).toFixed(0)}%"></i><b>${c}</b></div>`).join("")}</div>
        <p class="pc-foot">Dónde están publicados (la ciudad que dice el anuncio).</p>`;
    }
    // dispersión: precio contra fecha, km o año
    const xv = tab === "km" ? x => x.km : tab === "anios" ? x => x.year : x => decYear(pubDate(x));
    const pts = set.filter(x => xv(x) != null && toMxn(x.price) != null);
    if (pts.length < 1) return `<p class="pc-foot">Ningún auto de este periodo trae ${tab === "km" ? "kilometraje" : "año"}.</p>`;
    const ys = pts.map(x => toMxn(x.price)), lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.12 || hi * 0.1;
    const yt = ticks(Math.max(0, lo - pad), hi + pad), p0 = yt[0], p1 = yt[yt.length - 1];
    const xsv = pts.map(xv); let xa = Math.min(...xsv), xb = Math.max(...xsv);
    if (tab === "anios") { if (xa === xb) { xa -= 2; xb += 2; } else { xa -= 1; xb += 1; } }
    else if (tab === "km") { xa = 0; xb = Math.max(xb * 1.06, 1000); }
    else { const sp = Math.max(xb - xa, 0.08); xa -= sp * 0.08; xb += sp * 0.08; }
    const X = v => L + ((v - xa) / (xb - xa || 1)) * (W - L - R), Y = v => T + (1 - (v - p0) / (p1 - p0 || 1)) * (H - T - B);
    let xt, xl;
    if (tab === "anios") { xt = ticks(xa, xb, Math.min(6, xb - xa)).filter(t => t >= xa && t <= xb && Number.isInteger(t)); xl = t => String(t); }
    else if (tab === "km") { xt = ticks(0, xb, 5).filter(t => t <= xb); xl = t => (t >= 1000 ? `${nf.format(Math.round(t / 1000))} mil` : String(t)); }
    else if (xb - xa > 2.5) { xt = ticks(xa, xb, 6).filter(t => t >= xa && t <= xb && Number.isInteger(t)); xl = t => String(t); }
    else {
      // periodo corto: etiquetas por día ("12 nov"); si no, por mes ("nov 26"); sin repetir etiquetas
      const toD = t => new Date((t - 1970) * 365.2425 * 864e5), short = xb - xa < 0.3;
      xl = t => { const d = toD(t); return short ? `${d.getUTCDate()} ${MES[d.getUTCMonth()]}` : `${MES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`; };
      const seen = new Set(); xt = ticks(xa, xb, 5).filter(t => t >= xa && t <= xb).filter(t => { const k = xl(t); if (seen.has(k)) return false; seen.add(k); return true; });
    }
    // línea de precio esperado (km y años) con 3 o más autos en venta
    const live = pts.filter(x => statusOf(x) === "venta");
    let fit = tab !== "precios" && live.length >= (tab === "km" ? 5 : 3) ? trendFit(live.map(x => [xv(x), Math.log(toMxn(x.price))])) : null;
    // por km, una línea que SUBE con el uso no es una tendencia (es la mezcla de años): no se dibuja
    if (fit && tab === "km" && fit.b >= 0) fit = null;
    let trend = "";
    if (fit) {
      const lx = live.map(xv), x0 = Math.min(...lx), x1 = Math.max(...lx), N = 40, xs = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N);
      const id = `pcMc${Math.random().toString(36).slice(2, 8)}`;
      trend = `<defs><clipPath id="${id}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath></defs><g clip-path="url(#${id})">
        <path class="pc-band" d="M${xs.map(v => `${X(v).toFixed(1)},${Y(fit.at(v) * Math.exp(fit.s)).toFixed(1)}`).join("L")}L${xs.slice().reverse().map(v => `${X(v).toFixed(1)},${Y(fit.at(v) / Math.exp(fit.s)).toFixed(1)}`).join("L")}Z"/>
        <path class="pc-trend" d="${xs.map((v, i) => `${i ? "L" : "M"}${X(v).toFixed(1)},${Y(fit.at(v)).toFixed(1)}`).join("")}"/></g>`;
    }
    const dot = x => { const st = statusOf(x), cx = X(xv(x)).toFixed(1), cy = Y(toMxn(x.price)).toFixed(1);
      return `<circle class="pc-dot ${st === "venta" ? "" : "stale"}" cx="${cx}" cy="${cy}" r="5"/><circle class="pc-hit" cx="${cx}" cy="${cy}" r="12" onclick="PrecioCalle.open('${x.id}')"
        data-tip="${tip(`${[x.year, x.name].filter(Boolean).join(" ")}\n${km(x.km)}${x.colorExt ? ` · ${x.colorExt}` : ""}${place(x) ? `\n${place(x)}` : ""}\n${money(x.price)} · ${STATUS_TXT[st]}\n${x.publishedOn ? "Publicado " : ""}${pubTxt(x)}`)}"${x.photo ? ` data-tip-img="${h(thumb(x.photo))}"` : ""}/>`; };
    const what = { precios: "fecha de publicación", km: "kilometraje", anios: "año" }[tab];
    return `<svg class="pc-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Precio pedido contra ${what}">
      ${yt.map(v => `<line class="pc-grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="pc-ax" x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${short(v)}</text>`).join("")}
      ${xt.map(t => `<text class="pc-ax" x="${X(t).toFixed(1)}" y="${H - 10}" text-anchor="middle">${xl(t)}</text>`).join("")}
      ${trend}${pts.filter(x => statusOf(x) !== "venta").map(dot).join("")}${pts.filter(x => statusOf(x) === "venta").map(dot).join("")}</svg>
      <p class="pc-legend"><span class="pc-key"></span> En venta <span class="pc-key stale"></span> Ya no aparece / prob. vendido${fit ? ` <span class="pc-key trend"></span> Precio esperado${live.length < Number(S.settings.min_n_for_stats ?? 5) ? ` (orientativo: ${live.length} autos)` : ""}` : ""}</p>
      <p class="pc-foot">${pts.length} de ${set.length} autos con ${what} y precio. Pasa el cursor para ver la foto; toca uno para abrirlo.</p>`;
  }

  // ── ficha de un auto ───────────────────────────────────────────────────
  PC.open = function (id, opts = {}) {
    const x = S.vehicles.find(v => v.id === id);
    if (!x) return;
    let scrim = document.getElementById("pcScrim");
    if (!scrim) {
      scrim = document.createElement("div"); scrim.className = "scrim"; scrim.id = "pcScrim";
      scrim.innerHTML = `<div class="modal wide" id="pcModal" role="dialog" aria-modal="true" aria-labelledby="pcTitle"></div>`;
      scrim.addEventListener("click", e => { if (e.target === scrim) scrim.classList.remove("show"); });
      document.body.appendChild(scrim);
    }
    const s = x.specs || {};
    const photos = x.photos.slice(0, 40);
    const color = colorTxt;
    const mark = f => (f && x.manualFields.has(f) ? ` <span class="pc-man" title="Capturado a mano, no sale del anuncio">a mano</span>` : "");
    const row = (k, v, f) => `<tr><th scope="row">${h(k)}</th><td>${v == null || v === "" ? `<span class="pc-unk">Sin dato</span>` : h(v)}${mark(f)}</td></tr>`;
    const path = [x.make, x.model, x.gen, x.version].filter(Boolean).map(h).join(" › ");
    const missing = [x.year, x.km, x.tx, s.exterior_color || s.exterior_color_family, s.invoice_type, s.origin, s.owners, s.service_history].filter(v => v == null || v === "").length;
    document.getElementById("pcModal").innerHTML = `
      <div class="mh"><h3 id="pcTitle">${h(x.name || x.listings[0].title)}${x.year ? ` · ${h(x.year)}` : ""}</h3>
        <button class="iconbtn" onclick="document.getElementById('pcScrim').classList.remove('show')" aria-label="Cerrar">×</button></div>
      <div class="mb">
        ${photos.length ? `<div class="pc-photos">${photos.map((u, i) => `<img src="${h(thumb(u, 640))}" alt="" ${i < 3 ? "" : 'loading="lazy"'} referrerpolicy="no-referrer" onerror="this.remove()">`).join("")}</div>` : ""}
        ${canEdit() ? photoDrop(`PrecioCalle.addPhotos('${x.id}', %F)`, "pcAddPh") : ""}
        <p class="pc-path" id="pcVerLine">${path || "Versión por confirmar"}${x.version ? "" : ` <span class="pc-note">versión por confirmar</span>`}${x.versionManual ? ` <span class="pc-man" title="Versión elegida a mano">a mano</span>` : ""}
          ${canEdit() ? `<button class="btn ghost sm pc-verbtn" onclick="PrecioCalle.editVersion('${x.id}')">${x.version ? "Cambiar versión" : "Elegir versión"}</button>` : ""}</p>
        <div id="pcVerForm"></div>
        <div class="pc-ficha">
          <div>
            <div class="pc-price big">${h(money(x.price))}</div>
            <p class="pc-foot">Último precio pedido · visto el ${h(fmtDate(x.lastSeen))}</p>
            ${timeTiles(x)}
            ${opts.edit && canEdit() ? specForm(x) : `
            <table class="pc-table pc-specs"><tbody>
              ${row("Año", x.year, "year")}${row("Kilometraje", x.km == null ? null : km(x.km), "km")}${row("Transmisión", x.tx ? TX[x.tx] || x.tx : null, "transmission")}
              ${row("Carrocería", s.body ? BODY[s.body] || s.body : null, "body")}
              ${row("Color exterior", color(s.exterior_color, s.exterior_color_family, s.exterior_color_raw) || (x.colorEst ? `${x.photoColor[0].toUpperCase()}${x.photoColor.slice(1)} · estimado por la foto (el anuncio no lo dice)` : null), x.manualFields.has("exterior_color") ? "exterior_color" : "exterior_color_family")}
              ${row("Interior", color(s.interior_color, s.interior_color_family, s.interior_color_raw), x.manualFields.has("interior_color") ? "interior_color" : "interior_color_family")}
              ${row("Factura", s.invoice_type ? INVOICE[s.invoice_type] : null, "invoice_type")}${row("Origen", s.origin ? ORIGIN[s.origin] : null, "origin")}
              ${row("Dueños", s.owners, "owners")}${row("Servicios", s.service_history ? SERVICE[s.service_history] : null, "service_history")}
              ${row("Placas de auto antiguo", s.antique_plates == null ? null : s.antique_plates ? "Sí" : "No", "antique_plates")}${row("VIN", x.v.vin ? "Registrado" : null)}
            </tbody></table>
            ${x.notes ? `<p class="pc-notes">${h(x.notes)}</p>` : ""}
            ${x.manualAt ? `<p class="pc-foot">Lo marcado <span class="pc-man">a mano</span> se capturó el ${h(fmtDate(String(x.manualAt).slice(0, 10)))}; lo demás sale de los anuncios.</p>` : ""}
            ${canEdit() ? `<button class="btn sm pc-editbtn" onclick="PrecioCalle.open('${x.id}',{edit:true})">${missing ? `Completar datos (${missing} sin dato)` : "Corregir datos"}</button>` : ""}
            ${S.owner ? `<button class="btn ghost sm pc-delbtn" onclick="PrecioCalle.deleteCar('${x.id}')">Borrar este auto</button>` : ""}`}
          </div>
          <div>
            <h4 class="pc-h4">De dónde sale esta información</h4>
            ${x.listings.map(l => {
              const src = S.sources[l.source_id], pr = (l.prices || []).slice().sort((a, b) => String(a.observed_from).localeCompare(String(b.observed_from)));
              return `<div class="pc-listing">
                <div class="pc-l1"><b>${h(src ? src.name : sourceName(l.source_id))}</b><span class="pc-st pc-st-${h(l.status)}">${h(STATUS[l.status] || l.status)}</span></div>
                <div class="pc-l2">${h(l.city || l.state || "")}${l.city || l.state ? " · " : ""}visto del ${h(fmtDate(l.first_seen))} al ${h(fmtDate(l.last_seen))}</div>
                ${pr.length ? `<ul class="pc-hist">${pr.map(p => `<li><span>${h(fmtDate(p.observed_from))}${p.observed_to !== p.observed_from ? ` – ${h(fmtDate(p.observed_to))}` : ""}</span><b>${p.list_price != null ? `<s class="pc-was" title="Precio anterior que muestra la fuente, tachado">${h(money({ price: p.list_price, currency: p.currency }))}</s> ` : ""}${h(money(p))}</b></li>`).join("")}</ul>` : ""}
                ${l.url ? `<a class="link" href="${h(l.url)}" target="_blank" rel="noopener noreferrer nofollow">Ver anuncio original ↗</a>` : ""}
              </div>`;
            }).join("")}
          </div>
        </div>
        ${canEdit() && S.revBy.has(x.id) ? dupNotice(x) : ""}
        ${canEdit() ? mergeBox(x) : ""}
        ${historyChart(x)}
        ${compareChart(x)}
        <p class="pc-foot">Precio pedido en anuncios públicos, no precio de venta.${x.confidence < 0.7 ? " Algunos datos de este auto están por confirmar." : ""}</p>
      </div>
      <div class="pc-tip" role="tooltip" hidden></div>`;
    wireTips(document.getElementById("pcModal"));
    scrim.classList.add("show");
  };

  // ── tiempo publicado y cambios de precio ───────────────────────────────
  const dayTxt = d => (d == null ? "—" : d === 0 ? "Menos de 1 día" : d === 1 ? "1 día" : `${nf.format(d)} días`);
  const pct = (a, b) => Math.round(((b - a) / a) * 1000) / 10;
  function timeTiles(x) {
    const src = x.publishedBy ? (S.sources[x.publishedBy] ? S.sources[x.publishedBy].name : sourceName(x.publishedBy)) : "";
    const pub = x.stale
      ? `<div><dt>Publicado</dt><dd>${h(fmtDate(x.publishedOn))}</dd><p>${h(yearsAgo(x.publishedOn))}, según ${h(src)}. Con más de un año publicado, probablemente ya se vendió: no lo contamos como tiempo en venta ni entra a las medianas.</p></div>`
      : x.daysKnown
      ? (x.publishedApprox
        ? `<div><dt>Tiempo publicado</dt><dd>≈ ${h(agoTxt(x.days).replace(/^hace /, ""))}</dd><p>Aproximado: ${h(src)} solo dice "${h(agoTxt(x.days))}" (≈ ${h(pubTxt(x).split(" · ")[0].replace("≈ ", ""))})</p></div>`
        : `<div><dt>Tiempo publicado</dt><dd>${h(dayTxt(x.days))}</dd><p>Desde el ${h(fmtDate(x.publishedOn))}, según ${h(src)}</p></div>`)
      : `<div><dt>Lo vemos desde hace</dt><dd>${h(dayTxt(x.days))}</dd><p>La fuente no dice cuándo lo publicó; contamos desde el ${h(fmtDate(x.firstSeen))}${x.sourceIds.some(id => /mercadolibre|facebook/.test(id)) ? ". Mercado Libre y Marketplace la dicen dentro del anuncio (\"Publicado hace…\"): ábrelo y dale clic al botón ahí y se corrige sola" : ""}</p></div>`;
    let pr;
    if (x.changes.length) {
      const oldest = x.changes[x.changes.length - 1], newest = x.changes[0], p = pct(oldest.from, newest.to);
      const what = p < 0 ? `Bajó ${Math.abs(p)}%` : p > 0 ? `Subió ${p}%` : "Volvió al mismo precio";
      const onlyAnnounced = x.changes.every(c => c.announced);
      const src = S.sources[newest.source_id] ? S.sources[newest.source_id].name : sourceName(newest.source_id);
      pr = onlyAnnounced
        ? `<div><dt>Precio</dt><dd>${h(what)}</dd><p>${h(src)} lo anuncia rebajado: antes ${h(money({ price: oldest.from, currency: oldest.currency }))}, ahora ${h(money({ price: newest.to, currency: newest.currency }))}. No dice cuándo bajó; lo vemos así desde el ${h(fmtDate(newest.day))}</p></div>`
        : `<div><dt>Precio</dt><dd>${h(what)}</dd><p>${x.changes.length === 1 ? "1 cambio" : `${x.changes.length} cambios`}: de ${h(money({ price: oldest.from, currency: oldest.currency }))} a ${h(money({ price: newest.to, currency: newest.currency }))} (último el ${h(fmtDate(newest.day))})${x.changes.some(c => c.announced) ? "; incluye la rebaja que anuncia la fuente con el precio tachado" : ""}</p></div>`;
    } else if (!x.price || x.price.price == null) {
      pr = `<div><dt>Precio</dt><dd>Sin cifra</dd><p>El anuncio no publica precio${x.price && x.price.negotiable ? " (a tratar)" : ""}</p></div>`;
    } else {
      pr = `<div><dt>Precio</dt><dd>Sin cambios</dd><p>Mismo precio desde el ${h(fmtDate(x.firstSeen))}, el primer día que lo vimos</p></div>`;
    }
    return `<dl class="pc-tiles">${pub}${pr}</dl>`;
  }

  // ── captura manual (solo admin; la base lo vuelve a revisar con RLS) ───
  const canEdit = () => { try { return typeof isAdmin === "function" && isAdmin() && typeof session !== "undefined" && !!session; } catch (e) { return false; } };
  function specForm(x) {
    const s = x.specs || {};
    const sel = (k, map, val) => `<select class="ctrl" name="${k}"><option value="">Sin dato</option>${Object.entries(map).map(([v, l]) => `<option value="${h(v)}"${String(val ?? "") === v ? " selected" : ""}>${h(l)}</option>`).join("")}</select>`;
    const fam = (k, list, val) => sel(k, Object.fromEntries(list.map(f => [f, f[0].toUpperCase() + f.slice(1)])), val);
    const f = (label, input) => `<label class="pc-field"><span>${h(label)}</span>${input}</label>`;
    const num = (k, val, attrs) => `<input class="ctrl" name="${k}" inputmode="numeric" value="${h(val ?? "")}" ${attrs || ""}>`;
    return `<form class="pc-form" onsubmit="event.preventDefault();PrecioCalle.saveSpecs('${x.id}', this)">
      <p class="pc-foot" style="margin-top:0">Lo que captures aquí manda sobre lo que dice el anuncio y queda marcado <span class="pc-man">a mano</span> con la fecha. Deja en "Sin dato" lo que no sepas.</p>
      <div class="pc-formgrid">
        ${f("Año", num("year", x.year, 'maxlength="4" placeholder="1989"'))}
        ${f("Kilometraje", num("km", x.km, 'placeholder="45000"'))}
        ${f("Transmisión", sel("transmission", TX, x.tx))}
        ${f("Carrocería", sel("body", BODY, s.body))}
        ${f("Color exterior (nombre)", `<input class="ctrl" name="exterior_color" value="${h(s.exterior_color ?? "")}" placeholder="Guards Red">`)}
        ${f("Familia de color exterior", fam("exterior_color_family", EXT_FAM, s.exterior_color_family))}
        ${f("Interior (nombre)", `<input class="ctrl" name="interior_color" value="${h(s.interior_color ?? "")}" placeholder="Piel negra">`)}
        ${f("Familia de color interior", fam("interior_color_family", INT_FAM, s.interior_color_family))}
        ${f("Factura", sel("invoice_type", INVOICE, s.invoice_type))}
        ${f("Origen", sel("origin", ORIGIN, s.origin))}
        ${f("Dueños", num("owners", s.owners, 'maxlength="2"'))}
        ${f("Servicios", sel("service_history", SERVICE, s.service_history))}
        ${f("Placas de auto antiguo", sel("antique_plates", { true: "Sí", false: "No" }, s.antique_plates == null ? "" : String(s.antique_plates)))}
      </div>
      ${f("Notas (de dónde sale el dato: llamada, visita, Instagram…)", `<textarea class="ctrl" name="notes" rows="2" maxlength="500">${h(x.notes ?? "")}</textarea>`)}
      <p class="pc-formmsg" role="status"></p>
      <div class="pc-formbtns"><button class="btn primary sm" type="submit">Guardar</button>
        <button class="btn ghost sm" type="button" onclick="PrecioCalle.open('${x.id}')">Cancelar</button></div>
    </form>`;
  }
  // ── versión a mano (solo admin): de la lista del catálogo de ese modelo u "Otro" (texto) ──
  S.versions = S.versions || {};
  async function loadVersions(modelId) {
    if (S.versions[modelId]) return S.versions[modelId];
    const { data, error } = await client().from("mx_versions").select("id,name,year_from,year_to,sort,generation:mx_generations!inner(id,name,model_id,year_from)")
      .eq("generation.model_id", modelId);
    if (error) throw error;
    return (S.versions[modelId] = (data || []).sort((a, b) => (a.generation.year_from - b.generation.year_from) || (a.sort - b.sort) || a.name.localeCompare(b.name, "es")));
  }

  // ── Confirmar versiones de un mercado "por confirmar" (solo admin) ──
  // Por cada auto: foto, título, precio, enlace, parte de la descripción y una versión SUGERIDA ya marcada:
  // 1) la que nombra el título o la descripción ("Turbo S", "GT3 RS"); 2) si no, la de mediana de precio más
  // parecida (mismo modelo y año ±1). La sugerencia nunca se guarda sola: tú tocas Guardar.
  const normTxt = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ");
  function suggestVersion(x, vs) {
    const fits = v => (!x.year || ((v.year_from == null || v.year_from - 1 <= x.year) && (v.year_to == null || x.year <= v.year_to + 1)))
      && (!x.gen || v.generation.name === x.gen);
    const cands = vs.filter(fits);
    const text = " " + normTxt(x.listings.map(l => l.title).join(" ") + " " + (x.desc || "")) + " ";
    // "Carrera GTS look Sport Classic": lo que va tras look/tipo/estilo/kit/réplica no es la versión
    const said = v => { const n = " " + normTxt(v.name).trim() + " ";
      for (let i = text.indexOf(n); i >= 0; i = text.indexOf(n, i + 1)) if (!/ (look|tipo|estilo|kit|replica|conversion|paquete|aero)$/.test(text.slice(0, i))) return true;
      return false; };
    const byName = cands.slice().sort((a, b) => b.name.length - a.name.length).find(said);
    if (byName) return { v: byName, why: "la descripción o el título lo dicen" };
    const mine = toMxn(x.price); if (mine == null) return null;
    let best = null;
    for (const v of cands) {
      const ps = S.vehicles.filter(o => o.v.version_id === v.id && (!x.year || !o.year || Math.abs(o.year - x.year) <= 1)).map(o => toMxn(o.price)).filter(p => p != null);
      if (ps.length < 2) continue;   // con un solo auto de referencia no hay "precio típico"
      const med = median(ps), d = Math.abs(Math.log(mine / med));
      if (!best || d < best.d) best = { v, d, med, n: ps.length };
    }
    return best && best.d < 0.25 ? { v: best.v, why: `por precio: se parece a la mediana de ${best.v.name} (${short(best.med)}, ${best.n} autos)` } : null;
  }
  PC.openConfirm = async function (slug) {
    const m = markets().find(z => z.slug === slug); if (!m) return;
    S.view = { ...S.view, confirm: slug }; draw(root());
    const box = document.getElementById("pcConfirm"); if (!box) return;
    const cars = m.vehicles.filter(x => !x.v.version_id).sort((a, b) => (statusOf(a) === "venta" ? 0 : 1) - (statusOf(b) === "venta" ? 0 : 1) || (b.year || 0) - (a.year || 0));
    if (!cars.length) { box.innerHTML = `<p class="pc-foot">Ya no hay autos sin versión en este mercado.</p>`; return; }
    let vs;
    try { vs = await loadVersions(cars[0].modelId); } catch (e) { box.innerHTML = `<p class="pc-formmsg">No se pudieron leer las versiones (${h(e.message)}).</p>`; return; }
    // descripciones (solo admin las puede leer)
    const ids = cars.flatMap(x => x.listings.map(l => l.id)), desc = new Map();
    let descErr = false;
    for (let i = 0; i < ids.length; i += 80) {
      const { data, error } = await client().from("mx_listing_private").select("listing_id,description").in("listing_id", ids.slice(i, i + 80));
      if (error) descErr = true;
      for (const r of data || []) if (r.description) desc.set(r.listing_id, r.description);
    }
    for (const x of cars) x.desc = x.listings.map(l => desc.get(l.id)).filter(Boolean).join(" ");
    const opt = (v, sel) => `<option value="${h(v.id)}"${sel ? " selected" : ""}>${h(v.generation.name)} · ${h(v.name)}${v.year_from ? ` (${v.year_from}–${v.year_to ?? "hoy"})` : ""}</option>`;
    const gens = [...new Set(vs.map(v => v.generation.name))];
    box.innerHTML = cars.map(x => {
      const sg = suggestVersion(x, vs);
      const snippet = (x.desc || "").replace(/\s+/g, " ").slice(0, 260);
      const l0 = x.listings[0] || {};
      return `<form class="pc-cfrow" onsubmit="event.preventDefault();PrecioCalle.saveConfirm('${x.id}', this)">
        <span class="pc-cfph">${x.photo ? coverImg(x.photos) : ""}</span>
        <div class="pc-cfbody"><b>${h([x.year, l0.title].filter(Boolean).join(" · "))}</b>
          <small>${h(money(x.price))} · ${h(km(x.km))}${place(x) ? ` · ${h(place(x))}` : ""} · ${h(srcOf(x))}${l0.url ? ` · <a class="link" href="${h(l0.url)}" target="_blank" rel="noopener noreferrer nofollow">ver anuncio ↗</a>` : ""}</small>
          ${snippet ? `<p class="pc-cfdesc">${h(snippet)}${x.desc.length > 260 ? "…" : ""}</p>` : descErr ? "" : `<p class="pc-cfdesc pc-unk">El anuncio no trae descripción.</p>`}
          <div class="pc-cfctl"><select class="ctrl" name="version" onchange="this.form.custom.hidden = this.value !== '__otro'">
              <option value="">Sigue por confirmar</option>
              ${gens.map(g => `<optgroup label="${h(g)}">${vs.filter(v => v.generation.name === g).map(v => opt(v, sg && sg.v.id === v.id)).join("")}</optgroup>`).join("")}
              <option value="__otro">Otro (escribirla)…</option></select>
            <input class="ctrl" name="custom" maxlength="80" placeholder="Escribe la versión" hidden>
            <button class="btn primary sm" type="submit">Guardar</button></div>
          <small class="pc-cfwhy">${sg ? `Sugerida: ${h(sg.v.name)} — ${h(sg.why)}. Revísala antes de guardar.` : "Sin sugerencia: ni el anuncio ni el precio la dejan clara."}</small>
          <span class="pc-formmsg" role="status"></span></div>
      </form>`; }).join("");
  };
  PC.saveConfirm = async function (id, form) {
    const msg = form.querySelector(".pc-formmsg"), sel = form.version.value, custom = form.custom.value.trim();
    if (!sel) { msg.textContent = "Elige una versión (o déjalo como está)."; return; }
    if (sel === "__otro" && !custom) { msg.textContent = "Escribe la versión."; return; }
    form.querySelector('[type="submit"]').disabled = true; msg.textContent = "Guardando…";
    const { error } = await client().rpc("mx_set_vehicle_version", { p_vehicle: id, p_version: sel !== "__otro" ? sel : null, p_custom: sel === "__otro" ? custom : null });
    if (error) { form.querySelector('[type="submit"]').disabled = false; msg.textContent = `No se guardó: ${error.message}`; return; }
    msg.textContent = "✓ Guardada"; form.classList.add("pc-cfdone");
    S.dirty = true;   // al salir de esta pantalla se recargan los mercados
  };
  PC.closeConfirm = async function () {
    S.view = { ...S.view, confirm: null };
    if (S.dirty) { S.dirty = false; S.loaded = false; S.loading = load(); await S.loading; }
    draw(root());
  };

  PC.editVersion = async function (id) {
    const x = S.vehicles.find(v => v.id === id), box = document.getElementById("pcVerForm");
    if (!x || !box) return;
    if (!x.modelId) { box.innerHTML = `<p class="pc-formmsg">No se pudo leer el modelo de este auto. Recarga la página.</p>`; return; }
    box.innerHTML = `<p class="pc-foot">Cargando versiones de ${h(modelLabel(x.make, x.model))}…</p>`;
    try { await loadVersions(x.modelId); } catch (e) { box.innerHTML = `<p class="pc-formmsg">No se pudieron leer las versiones (${h(e.message)}).</p>`; return; }
    const vs = S.versions[x.modelId];
    // primero las que existían el año de este auto (si lo sabemos); luego todas por generación
    const fits = v => x.year && (v.year_from == null || v.year_from - 1 <= x.year) && (v.year_to == null || x.year <= v.year_to + 1);
    const yrs = v => (v.year_from ? ` (${v.year_from}–${v.year_to ?? "hoy"})` : "");
    const opt = v => `<option value="${h(v.id)}"${v.id === x.v.version_id ? " selected" : ""}>${h(v.generation.name)} · ${h(v.name)}${yrs(v)}</option>`;
    const likely = vs.filter(fits), gens = [...new Set(vs.map(v => v.generation.name))];
    box.innerHTML = `<form class="pc-verform" onsubmit="event.preventDefault();PrecioCalle.saveVersion('${x.id}', this)">
      <label class="pc-field"><span>Versión de este ${h(modelLabel(x.make, x.model))}${x.year ? ` ${x.year}` : ""}</span>
        <select class="ctrl" name="version" onchange="this.form.custom.parentElement.hidden = this.value !== '__otro'">
          <option value="">Versión por confirmar</option>
          ${likely.length ? `<optgroup label="Del año ${x.year}">${likely.map(opt).join("")}</optgroup>` : ""}
          ${gens.map(g => `<optgroup label="${h(g)}">${vs.filter(v => v.generation.name === g && !likely.includes(v)).map(opt).join("")}</optgroup>`).join("")}
          <option value="__otro"${x.versionCustom ? " selected" : ""}>Otro (escribirla)…</option>
        </select></label>
      <label class="pc-field"${x.versionCustom ? "" : " hidden"}><span>Escribe la versión (por ejemplo "GT3 Touring Weissach")</span>
        <input class="ctrl" name="custom" maxlength="80" value="${x.versionCustom ? h(x.version) : ""}"></label>
      <p class="pc-formmsg" role="status"></p>
      <div class="pc-formbtns"><button class="btn primary sm" type="submit">Guardar versión</button>
        <button class="btn ghost sm" type="button" onclick="document.getElementById('pcVerForm').innerHTML=''">Cancelar</button></div>
      <p class="pc-foot">Queda marcada <span class="pc-man">a mano</span> y guardada en el historial. La carga diaria no la cambia.</p>
    </form>`;
  };
  PC.saveVersion = async function (id, form) {
    const msg = form.querySelector(".pc-formmsg"), btn = form.querySelector('[type="submit"]');
    const sel = form.version.value, custom = form.custom.value.trim();
    if (sel === "__otro" && !custom) { msg.textContent = "Escribe la versión o elige una de la lista."; return; }
    btn.disabled = true; msg.textContent = "Guardando…";
    const { error } = await client().rpc("mx_set_vehicle_version", { p_vehicle: id, p_version: sel && sel !== "__otro" ? sel : null, p_custom: sel === "__otro" ? custom : null });
    if (error) { btn.disabled = false; msg.textContent = `No se guardó: ${error.message}`; return; }
    S.loaded = false; S.loading = load(); await S.loading;
    draw(root()); PC.open(id);
    if (typeof toast === "function") toast("Versión guardada");
  };

  // Borrar = ocultar para todos, con deshacer (solo la cuenta dueña; la base lo vuelve a revisar)
  // ── Fotos que subes tú ──────────────────────────────────────────────────
  // Las ligas de las fotos de Facebook caducan a los pocos días (la página oculta la foto rota): las que subes
  // quedan en el almacenamiento de la página ("images" de Supabase) y no caducan. Se reducen a 1600 px.
  // Eliges archivos, los arrastras o haces clic en el cuadro y pegas (Ctrl + V) una imagen copiada.
  function photoDrop(call, id) {
    const run = call.replace("%F", "this.files");
    return `<div class="pc-phdrop" id="${id}" tabindex="0" role="button" aria-label="Agregar fotos: elige, arrastra o pega una imagen"
      onpaste="PrecioCalle.pastePhotos(event, this)" ondragover="event.preventDefault();this.classList.add('on')" ondragleave="this.classList.remove('on')"
      ondrop="event.preventDefault();this.classList.remove('on');PrecioCalle.dropPhotos(event, this)" data-call="${h(call)}">
      <label class="btn ghost sm">Agregar fotos<input type="file" accept="image/*" multiple hidden onchange="${h(run)}"></label>
      <span>o arrástralas aquí, o haz clic aquí y pega una imagen (Ctrl + V)</span><b class="pc-phmsg" role="status"></b></div>`;
  }
  const runDrop = (el, files) => { if (files && files.length) new Function("files", "return " + el.dataset.call.replace("%F", "files"))(files); };
  PC.pastePhotos = (e, el) => { const f = [...(e.clipboardData?.files || [])].filter(x => /^image\//.test(x.type)); if (f.length) { e.preventDefault(); runDrop(el, f); } };
  PC.dropPhotos = (e, el) => runDrop(el, [...(e.dataTransfer?.files || [])].filter(x => /^image\//.test(x.type)));
  // sube cada imagen y devuelve sus ligas permanentes
  async function uploadPhotos(files, msgEl) {
    const out = [], list = [...files].filter(f => /^image\//.test(f.type)).slice(0, 20);
    for (const [i, f] of list.entries()) {
      if (msgEl) msgEl.textContent = `Subiendo ${i + 1} de ${list.length}…`;
      const blob = await new Promise(ok => (typeof downscaleBlob === "function" ? downscaleBlob(f, 1600, ok) : ok(f)));
      const url = blob && typeof uploadImage === "function" ? await uploadImage(blob) : null;
      if (url) out.push(url);
    }
    if (msgEl) msgEl.textContent = out.length === list.length ? "" : `No se pudieron subir ${list.length - out.length}.`;
    return out;
  }
  PC.addPhotos = async function (id, files) {
    const x = S.vehicles.find(v => v.id === id); if (!x || !canEdit()) return;
    const msg = document.querySelector("#pcAddPh .pc-phmsg");
    const urls = await uploadPhotos(files, msg);
    if (!urls.length) { if (msg) msg.textContent = "No se subió ninguna foto (¿sesión de admin?)."; return; }
    // van al anuncio más reciente del auto y quedan primero (portada)
    const l = x.listings[0];
    const first = Math.min(0, ...x.listings.flatMap(z => (z.photos || []).map(p => p.position ?? 0)));
    const { error } = await client().from("mx_photos").insert(urls.map((url, i) => ({ listing_id: l.id, url, position: first - urls.length + i })));
    if (error) { if (msg) msg.textContent = `No se guardaron: ${error.message}`; return; }
    S.loaded = false; S.loading = load(); await S.loading; draw(root()); PC.open(id);
  };

  PC.deleteCar = async function (id) {
    const x = S.vehicles.find(v => v.id === id);
    if (!x || !S.owner) return;
    const reason = prompt(`¿Por qué borras ${x.name}${x.year ? ` ${x.year}` : ""}? (opcional, p. ej. "réplica", "precio equivocado", "no está en México")`, "");
    if (reason === null) return;
    if (!confirm("Se deja de ver para todos. Si su anuncio vuelve a salir, sigue oculto. Lo puedes restaurar en Agregar autos › Borrados. ¿Borrar?")) return;
    const { error } = await client().rpc("mx_delete_vehicle", { p_vehicle: id, p_reason: reason });
    if (error) { alert(`No se borró: ${error.message}`); return; }
    document.getElementById("pcScrim")?.classList.remove("show");
    S.loaded = false; S.loading = load(); await S.loading; draw(root());
    if (typeof toast === "function") toast("Auto borrado. Lo puedes restaurar en Agregar autos › Borrados");
  };
  PC.restoreCar = async function (id) {
    const { error } = await client().rpc("mx_restore_vehicle", { p_vehicle: id });
    if (error) { alert(`No se restauró: ${error.message}`); return; }
    S.loaded = false; S.loading = load(); await S.loading; draw(root());
    if (typeof toast === "function") toast("Auto restaurado");
  };

  // ── posibles repetidos: tú decides con los dos anuncios lado a lado ────
  // El motor une solo lo seguro (VIN, la misma foto con año y km iguales, los mismos km exactos no redondos).
  // Lo demás llega aquí: "Es el mismo auto" los une (se puede deshacer); "Son distintos" no se vuelve a proponer.
  const REASON = {
    fotos_iguales: "Fotos iguales", misma_foto: "La misma foto de portada", fotos_parecidas: "Fotos parecidas", alguna_foto_parecida: "Alguna foto parecida",
    fingerprint: "Misma versión, año y km", mismos_km_exactos: "Los mismos km exactos", mismo_precio: "El mismo precio", tambien_coincide_con: "También coincide con otro",
    varios_candidatos: "Coincide con varios", no_se_pudo_unir: "No se pudo unir solo",
    version: "misma versión", anio: "mismo año", km: "km parecidos", color_ext: "mismo color", color_int: "mismo interior", transmision: "misma caja",
    km_no_cuadra: "km que no cuadran", anio_mas_menos_1: "año ±1", color_ext_distinto: "otro color", color_int_distinto: "otro interior",
    transmision_distinta: "otra caja", version_distinta: "otra versión", generacion_distinta: "otra generación", modelo_distinto: "otro modelo", anio_distinto: "otro año",
  };
  const reasonTxt = r => { const a = Array.isArray(r.reasons) ? r.reasons : (() => { try { return JSON.parse(r.reasons); } catch (e) { return []; } })();
    return a.filter(k => REASON[k] && !/^[0-9a-f-]{36}$/.test(k)).map(k => REASON[k]).join(" · "); };
  const vById = id => S.vehicles.find(v => v.id === id);
  const otherOf = (r, id) => vById(r.vehicle_a === id ? r.vehicle_b : r.vehicle_a);
  const srcOf = x => [...new Set(x.listings.map(l => (S.sources[l.source_id] ? S.sources[l.source_id].name : sourceName(l.source_id))))].join(", ");
  function dupNotice(x) {
    return `<section class="pc-sub pc-dupbox"><h4 class="pc-h4">¿Es el mismo auto que…?</h4>
      ${S.revBy.get(x.id).map(r => { const o = otherOf(r, x.id); return o ? `<div class="pc-dupline"><span>${h(o.name)}${o.year ? ` · ${o.year}` : ""} · ${h(km(o.km))} · ${h(money(o.price))} · ${h(srcOf(o))}<br><small>${h(reasonTxt(r))}</small></span>
        <button class="btn sm" onclick="PrecioCalle.openPair(${r.id})">Comparar lado a lado</button></div>` : ""; }).join("")}</section>`;
  }
  function dupPanel() {
    const rs = S.reviews;
    if (!rs.length) return "";
    const mini = x => `<span class="pc-dupcar">${x.photo ? coverImg(x.photos) : `<span class="pc-capimg"></span>`}
      <span><b>${h(x.name)}${x.year ? ` · ${x.year}` : ""}</b><br><small>${h(km(x.km))} · ${h(money(x.price))}<br>${h(srcOf(x))}${x.city ? ` · ${h(x.city)}` : ""}</small></span></span>`;
    return `<details class="pc-dupalert"${S.dupOpen ? " open" : ""} ontoggle="PrecioCalle.dupToggle(this.open)"><summary><b>${rs.length === 1 ? "Hay 1 posible repetido" : `Hay ${rs.length} posibles repetidos`} por revisar</b> <span>· toca para verlos</span></summary>
      <p class="pc-foot" style="margin-top:8px">Mismo modelo, versión, año y color, pero falta algo que lo confirme. Compáralos y decide: tu decisión se guarda y no se vuelve a preguntar.</p>
      <div class="pc-duplist">${rs.slice(0, S.dupLimit || 12).map(r => { const a = vById(r.vehicle_a), b = vById(r.vehicle_b);
        return `<button class="pc-duprow" onclick="PrecioCalle.openPair(${r.id})">${mini(a)}<span class="pc-dupvs">=?</span>${mini(b)}<small class="pc-dupwhy">${h(reasonTxt(r))}</small></button>`; }).join("")}</div>
      ${rs.length > (S.dupLimit || 12) ? `<div class="mk-more"><button class="btn sm" onclick="PrecioCalle.moreDups()">Ver más</button></div>` : ""}</details>`;
  }
  // ── unir a mano: "¿Está repetido?" en la ficha (solo admin) ──
  // Candidatos: mismo mercado (marca · modelo · versión) y mismo año (±1), el de precio más parecido primero.
  function mergeBox(x) {
    const slug = marketSlug(x), mine = toMxn(x.price);
    const cands = S.vehicles.filter(v => v.id !== x.id && marketSlug(v) === slug && (!x.year || !v.year || Math.abs(v.year - x.year) <= 1))
      .sort((a, b) => Math.abs((toMxn(a.price) ?? 0) - (mine ?? 0)) - Math.abs((toMxn(b.price) ?? 0) - (mine ?? 0))).slice(0, 12);
    const undo = S.lastMerge && S.lastMerge.keep === x.id
      ? `<p class="pc-foot">Acabas de unir otro auto a este. <button class="btn ghost sm" onclick="PrecioCalle.undoMerge()">Deshacer</button></p>` : "";
    if (!cands.length) return undo ? `<section class="pc-sub">${undo}</section>` : "";
    return `<details class="pc-sub pc-mergebox"${undo ? " open" : ""}><summary class="pc-h4">¿Está repetido? Únelo con el mismo auto (${cands.length})</summary>${undo}
      <p class="pc-foot" style="margin-top:6px">Mismo mercado y año. Al unirlos, sus anuncios quedan en un solo auto (este) y se puede deshacer.</p>
      ${cands.map(v => `<div class="pc-dupline"><span class="pc-dupcar">${v.photo ? coverImg(v.photos) : `<span class="pc-capimg"></span>`}
        <span><b>${h([v.year, v.name].filter(Boolean).join(" "))}</b><br><small>${h(km(v.km))} · ${h(money(v.price))}${place(v) ? ` · ${h(place(v))}` : ""}<br>${h(srcOf(v))} · ${h(pubTxt(v))}</small></span></span>
        <span class="pc-mergebtns"><button class="btn ghost sm" onclick="PrecioCalle.open('${v.id}')">Ver</button><button class="btn sm" onclick="PrecioCalle.mergeInto('${x.id}','${v.id}')">Es el mismo</button></span></div>`).join("")}
    </details>`;
  }
  PC.mergeInto = async function (keepId, dropId) {
    const k = S.vehicles.find(v => v.id === keepId), d = S.vehicles.find(v => v.id === dropId);
    if (!k || !d || !confirm(`¿Unir "${[d.year, d.name].filter(Boolean).join(" ")} · ${money(d.price)}" con este auto? Sus anuncios quedan en uno solo. Se puede deshacer.`)) return;
    const { data, error } = await client().rpc("mx_merge_vehicles", { p_keep: keepId, p_drop: dropId, p_reason: "manual", p_evidence: { desde: "ficha" } });
    if (error) { alert(`No se unieron: ${error.message}`); return; }
    S.lastMerge = { id: data, keep: keepId, drop: dropId };
    S.loaded = false; S.loading = load(); await S.loading; draw(root()); PC.open(keepId);
    if (typeof toast === "function") toast("Unidos en un solo auto");
  };
  PC.undoMerge = async function () {
    const m = S.lastMerge; if (!m) return;
    const { error } = await client().rpc("mx_unmerge", { p_merge: m.id });
    if (error) { alert(`No se pudo deshacer: ${error.message}`); return; }
    S.lastMerge = null;
    S.loaded = false; S.loading = load(); await S.loading; draw(root()); PC.open(m.keep);
    if (typeof toast === "function") toast("Separados otra vez");
  };
  PC.moreDups = () => { S.dupLimit = (S.dupLimit || 12) + 24; S.dupOpen = true; draw(root()); };
  PC.dupToggle = open => { S.dupOpen = !!open; };
  PC.openPair = function (rid) {
    const r = S.reviews.find(x => x.id === rid);
    if (!r) return;
    const a = vById(r.vehicle_a), b = vById(r.vehicle_b);
    if (!a || !b) return;
    capModal("");   // mismo modal de la sección
    const side = x => `<div class="pc-pairside">
      <div class="pc-pairphotos">${x.photos.slice(0, 12).map((u, i) => `<img src="${h(thumb(u))}" alt="" ${i < 2 ? "" : 'loading="lazy"'} referrerpolicy="no-referrer" onerror="this.remove()">`).join("") || `<div class="noimg"></div>`}</div>
      ${x.photos.length <= 1 ? `<p class="pc-foot">Solo tenemos la foto de portada. Abre el anuncio para ver las demás (placas, interior, rines).</p>` : ""}
      ${x.listings.map(l => l.url ? `<a class="link" href="${h(l.url)}" target="_blank" rel="noopener noreferrer nofollow">Ver anuncio en ${h(S.sources[l.source_id] ? S.sources[l.source_id].name : sourceName(l.source_id))} ↗</a>` : "").join("<br>")}</div>`;
    // [etiqueta, valor, ¿se marca en rojo si no coincide?] (que la fuente o las fechas difieran es normal)
    const rowsDef = [["Fuente", x => srcOf(x), false], ["Ciudad", x => x.city, true], ["Año", x => x.year, true], ["Kilometraje", x => (x.km == null ? null : km(x.km)), true], ["Precio", x => money(x.price), true],
      ["Versión", x => x.variant, true], ["Color", x => x.colorExt, true], ["Interior", x => x.colorInt, true], ["Transmisión", x => (x.tx ? TX[x.tx] || x.tx : null), true],
      ["Publicado", x => (x.publishedOn ? fmtDate(x.publishedOn) : null), false], ["Lo vemos desde", x => fmtDate(x.firstSeen), false]];
    const cell = v => (v == null || v === "" ? `<span class="pc-unk">Sin dato</span>` : h(v));
    const tbl = `<table class="pc-table pc-pairtbl"><tbody>${rowsDef.map(([k, f, cmp]) => { const va = f(a), vb = f(b), diff = cmp && va != null && vb != null && String(va) !== String(vb);
      return `<tr class="${diff ? "pc-diff" : ""}"><th scope="row">${h(k)}</th><td>${cell(va)}</td><td>${cell(vb)}</td></tr>`; }).join("")}</tbody></table>`;
    const i = S.reviews.indexOf(r);
    document.getElementById("pcModal").innerHTML = `<div class="mh"><h3 id="pcTitle">¿Es el mismo auto?</h3>
      <button class="iconbtn" onclick="document.getElementById('pcScrim').classList.remove('show')" aria-label="Cerrar">×</button></div>
      <div class="mb"><p class="pc-foot" style="margin-top:0">Por qué se parecen: <b>${h(reasonTxt(r) || "datos parecidos")}</b>. Fíjate en placas, rines, interior y detalles de la carrocería. En rojo, lo que no coincide.</p>
        <div class="pc-pair">${side(a)}${side(b)}</div>${tbl}
        <p class="pc-formmsg" id="pcPairMsg" role="status"></p>
        <div class="pc-formbtns"><button class="btn primary sm" onclick="PrecioCalle.resolvePair(${r.id},'mismo')">Es el mismo auto: unirlos</button>
          <button class="btn sm" onclick="PrecioCalle.resolvePair(${r.id},'distinto')">Son autos distintos</button>
          ${S.reviews[i + 1] ? `<button class="btn ghost sm" onclick="PrecioCalle.openPair(${S.reviews[i + 1].id})">Decidir después →</button>` : ""}</div>
        <p class="pc-foot">"Unirlos" junta los anuncios en un solo auto (se puede deshacer desde la base). "Distintos" queda guardado y este par no se vuelve a proponer.</p></div>`;
  };
  PC.resolvePair = async function (rid, decision) {
    const msg = document.getElementById("pcPairMsg");
    if (msg) msg.textContent = "Guardando…";
    const i = S.reviews.findIndex(x => x.id === rid);
    const { error } = await client().rpc("mx_resolve_duplicate", { p_review: rid, p_decision: decision });
    if (error) { if (msg) msg.textContent = `No se guardó: ${error.message}`; return; }
    S.loaded = false; S.loading = load(); await S.loading; draw(root());
    if (typeof toast === "function") toast(decision === "mismo" ? "Unidos en un solo auto" : "Marcados como autos distintos");
    const next = S.reviews[Math.min(i, S.reviews.length - 1)];
    if (next) PC.openPair(next.id); else document.getElementById("pcScrim")?.classList.remove("show");
  };

  PC.saveSpecs = async function (id, form) {
    const x = S.vehicles.find(v => v.id === id), msg = form.querySelector(".pc-formmsg"), btn = form.querySelector('[type="submit"]');
    const NUM = new Set(["year", "km", "owners"]), data = {};
    for (const [k, raw] of new FormData(form)) {
      const v = String(raw).trim();
      if (v === "") continue;
      const val = NUM.has(k) ? Number(v.replace(/[^\d]/g, "")) : k === "antique_plates" ? v === "true" : v;
      if (NUM.has(k) && !Number.isFinite(val)) { msg.textContent = "Revisa los números."; return; }
      // igual a lo que ya dice el anuncio y no estaba capturado a mano: no se guarda como captura
      const base = x.parsed[k];
      if (!x.manualFields.has(k) && base != null && String(base) === String(val)) continue;
      data[k] = val;
    }
    if (data.year != null && (data.year < 1900 || data.year > new Date().getFullYear() + 1)) { msg.textContent = "El año no parece correcto."; return; }
    btn.disabled = true; msg.textContent = "Guardando…";
    const { error } = await client().rpc("mx_save_manual_specs", { p_vehicle: id, p_data: data });
    if (error) { btn.disabled = false; msg.textContent = `No se guardó: ${error.message}`; return; }
    S.loaded = false; S.loading = load(); await S.loading;
    draw(root()); PC.open(id);
    if (typeof toast === "function") toast("Datos guardados");
  };

  // ── gráficas (SVG en línea, colores del tema) ──────────────────────────
  const toMxn = p => (p && p.price != null ? (p.currency === "USD" ? (S.fx ? Number(p.price) * Number(S.fx.usd_mxn) : null) : Number(p.price)) : null);
  const short = v => (v <= 0 ? "$0" : v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)} M` : `$${nf.format(Math.round(v / 1e3))} k`);
  function ticks(lo, hi, n = 4) {
    const span = hi - lo || Math.abs(hi) || 1, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= step0) || 10 * mag;
    // de la marca redonda abajo de lo a la marca redonda ARRIBA de hi: la escala siempre cubre todos los valores
    const top = Math.ceil(hi / step - 1e-9) * step;
    const out = []; for (let v = Math.floor(lo / step) * step; v <= top + step * 0.001; v += step) out.push(v);
    return out;
  }
  const tip = s => h(s).replace(/\n/g, "&#10;");

  function historyChart(x) {
    const series = x.listings.map(l => ({ l, pts: (l.prices || []).filter(p => toMxn(p) != null).sort((a, b) => String(a.observed_from).localeCompare(String(b.observed_from))) })).filter(s => s.pts.length);
    const all = series.flatMap(s => s.pts);
    const head = `<section class="pc-sub"><h4 class="pc-h4">Historial de precio</h4>`;
    if (!all.length) return `${head}<p class="pc-foot">Este auto no tiene precio publicado.</p></section>`;
    const d0 = all.map(p => p.observed_from).sort()[0], d1 = all.map(p => p.observed_to).sort().pop();
    const spanDays = daysBetween(d0, d1);
    if (spanDays < 7 && !x.changes.length)
      return `${head}<p class="pc-foot">Lo vemos desde el ${h(fmtDate(d0))}. La gráfica aparece con una semana de historial: la captura diaria registra cada día si el precio sigue igual, sube o baja.</p></section>`;
    const W = 640, H = 220, L = 64, R = 96, T = 12, B = 28, t0 = Date.parse(d0), t1 = Date.parse(d1) + 864e5;
    const vals = all.map(toMxn), lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.15 || hi * 0.05;
    const yt = ticks(lo - pad, hi + pad), y0 = yt[0], y1 = yt[yt.length - 1];
    const X = t => L + ((t - t0) / (t1 - t0)) * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
    const xt = [t0, (t0 + t1) / 2, t1 - 864e5];
    const lines = series.map((s, i) => {
      let d = "";
      s.pts.forEach((p, j) => { const a = X(Date.parse(p.observed_from)), b = X(Date.parse(p.observed_to) + 864e5), y = Y(toMxn(p)); d += `${j ? "L" : "M"}${a.toFixed(1)},${y.toFixed(1)}H${b.toFixed(1)}`; });
      const last = s.pts[s.pts.length - 1], name = S.sources[s.l.source_id] ? S.sources[s.l.source_id].name : sourceName(s.l.source_id);
      const dots = s.pts.map(p => { const cx = X(Date.parse(p.observed_from)), cy = Y(toMxn(p));
        return `<circle class="pc-dot ${i ? "alt" : ""}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4"/><circle class="pc-hit" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12" data-tip="${tip(`${name}\n${fmtDate(p.observed_from)} – ${fmtDate(p.observed_to)}\n${money(p)}`)}"/>`; }).join("");
      return `<path class="pc-line ${i ? "alt" : ""}" d="${d}"/>${dots}<text class="pc-lab" x="${(W - R + 6).toFixed(1)}" y="${(Y(toMxn(last)) + 4).toFixed(1)}">${h(name)}</text>`;
    }).join("");
    return `${head}<svg class="pc-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Precio pedido por día de ${h(x.name)}">
      ${yt.map(v => `<line class="pc-grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="pc-ax" x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${short(v)}</text>`).join("")}
      ${xt.map((t, i) => `<text class="pc-ax" x="${X(t).toFixed(1)}" y="${H - 8}" text-anchor="${["start", "middle", "end"][i]}">${fmtDate(new Date(t).toISOString().slice(0, 10))}</text>`).join("")}
      ${lines}</svg>
      <p class="pc-foot">Cada tramo es un precio que se mantuvo esos días. Pasa el cursor por los puntos para ver fechas y cifra.</p></section>`;
  }

  // El auto contra los demás del mismo modelo: año contra precio pedido, separados por versión.
  // Arriba, un botón por versión (GT3, GT3 RS, Carrera S, Targa 4S…): se prenden y apagan las que quieras ver.
  // Arranca con la versión de este auto si hay al menos otro igual; si no, con todas.
  function compareChart(x) {
    const label = modelLabel(x.make, x.model);
    return `<section class="pc-sub" id="pcCompare"><h4 class="pc-h4">Contra otros ${h(label)}</h4>${compareInner(x)}</section>`;
  }
  const redrawCmp = () => {
    const x = S.vehicles.find(v => v.id === S.cmp.id); if (!x) return;
    const box = document.getElementById("pcCompare");
    if (box) box.innerHTML = `<h4 class="pc-h4">Contra otros ${h(modelLabel(x.make, x.model))}</h4>${compareInner(x)}`;
  };
  PC.cmpToggle = function (key) {
    if (key === "*") S.cmp.sel = null;
    else { const sel = new Set(S.cmp.sel || []); sel.has(key) ? sel.delete(key) : sel.add(key); S.cmp.sel = sel.size ? sel : null; }
    redrawCmp();
  };
  PC.cmpAxis = function (ax) { S.cmp.x = ax; redrawCmp(); };
  PC.cmpGen = function (g) { S.cmp.gen = g || null; S.cmp.sel = null; S.cmp.showGens = false; redrawCmp(); };
  // escala: "sin extremos" (no aplastan a los demás) o "todos los precios" (para ver al carísimo o al regalado)
  PC.cmpFull = function (on) { S.cmp.full = !!on; redrawCmp(); };
  // generaciones y versiones: plegadas (solo la elegida) o todas a la vista
  PC.cmpShow = function (what) { S.cmp[what] = !S.cmp[what]; redrawCmp(); };

  // Precio esperado: recta robusta (Theil–Sen) sobre el logaritmo del precio, así un auto carísimo o
  // regalado no la jala. Banda = ±1 desviación típica de los residuos (MAD). Solo con autos en venta.
  function trendFit(pts) {
    const xs = [...new Set(pts.map(p => p[0]))];
    if (pts.length < 2 || xs.length < 2) return null;
    const sl = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j][0] !== pts[i][0]) sl.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]));
    const b = median(sl), a = median(pts.map(p => p[1] - b * p[0]));
    const mad = median(pts.map(p => Math.abs(p[1] - (a + b * p[0])))) * 1.4826;
    return { a, b, s: Math.max(mad, 0.03), at: xv => Math.exp(a + b * xv) };
  }
  const decYear = d => { const t = Date.parse(d); return Number.isNaN(t) ? null : 1970 + t / (365.2425 * 864e5); };
  const AXES = { year: "Año del auto", km: "Kilometraje", pub: "Fecha de publicación" };

  function compareInner(x) {
    const minN = Number(S.settings.min_n_for_stats ?? 5);
    const label = modelLabel(x.make, x.model);
    const base = S.vehicles.filter(v => v.active && v.make === x.make && v.model === x.model && toMxn(v.price) != null);
    const gensAll = [...new Set(base.map(v => v.gen).filter(Boolean))];
    if (!S.cmp || S.cmp.id !== x.id) {
      const same = base.filter(v => v.variant === x.variant && !v.stale).length;
      // arranca con la generación de este auto (un C8 contra C8, no contra C3) y, si hay al menos otro igual, su versión
      S.cmp = { id: x.id, sel: x.version && same >= 2 ? new Set([x.variant]) : null, x: "year", gen: gensAll.length > 1 && x.gen ? x.gen : null };
    }
    const gen = S.cmp.gen;
    const axis = S.cmp.x || "year";
    const xv = v => (axis === "year" ? v.year : axis === "km" ? v.km : decYear(v.publishedOn || v.firstSeen));
    const all = base.filter(v => xv(v) != null && (!gen || v.gen === gen || v.id === x.id));
    const counts = new Map(); for (const v of all) counts.set(v.variant, (counts.get(v.variant) || 0) + 1);
    const keys = [...counts.keys()].sort((a, b) => (/por confirmar/.test(a) - /por confirmar/.test(b)) || counts.get(b) - counts.get(a) || a.localeCompare(b, "es"));
    const sel = S.cmp.sel;
    const gensSorted = gensAll.slice().sort((a, b) => Math.min(...base.filter(v => v.gen === a).map(v => v.year || 9999)) - Math.min(...base.filter(v => v.gen === b).map(v => v.year || 9999)));
    // Generaciones y versiones plegadas: se ve solo lo elegido; "Ver generaciones / versiones" despliega las demás.
    const more = (what, n, open, noun) => `<button class="pc-chip pc-more" aria-expanded="${!!open}" onclick="PrecioCalle.cmpShow('${what}')">${open ? `Ocultar ${noun}` : `Ver ${noun} (${n})`}</button>`;
    const genBtn = g => `<button class="pc-chip ${gen === g ? "on" : ""}" aria-pressed="${gen === g}" onclick="PrecioCalle.cmpGen(${h(JSON.stringify(g))})">${h(g)}${g === x.gen ? " (este)" : ""} <span class="pc-chipn">${base.filter(v => v.gen === g).length}</span></button>`;
    const genAllBtn = `<button class="pc-chip ${gen ? "" : "on"}" aria-pressed="${!gen}" onclick="PrecioCalle.cmpGen('')">Todas las generaciones <span class="pc-chipn">${base.length}</span></button>`;
    const genChips = gensSorted.length > 1 ? `<div class="pc-chips" role="group" aria-label="Generación"><span class="pc-chiplab">Generación</span>
      ${S.cmp.showGens ? `${genAllBtn}${gensSorted.map(genBtn).join("")}` : gen ? genBtn(gen) : genAllBtn}${more("showGens", gensSorted.length, S.cmp.showGens, "generaciones")}</div>` : "";
    const verBtn = k => `<button class="pc-chip ${sel && sel.has(k) ? "on" : ""}" aria-pressed="${!!(sel && sel.has(k))}" onclick="PrecioCalle.cmpToggle(${h(JSON.stringify(k))})"${k === x.variant ? ' title="La versión de este auto"' : ""}>${h(k)}${k === x.variant ? " (este)" : ""} <span class="pc-chipn">${counts.get(k)}</span></button>`;
    const verAllBtn = `<button class="pc-chip ${sel ? "" : "on"}" aria-pressed="${!sel}" onclick="PrecioCalle.cmpToggle('*')">Todas las versiones <span class="pc-chipn">${all.length}</span></button>`;
    const shownVers = S.cmp.showVers ? keys : keys.filter(k => sel && sel.has(k));
    const chips = keys.length > 1 ? `<div class="pc-chips" role="group" aria-label="Versiones a comparar"><span class="pc-chiplab">Versión</span>
      ${S.cmp.showVers || !sel ? verAllBtn : ""}${shownVers.map(verBtn).join("")}${more("showVers", keys.length, S.cmp.showVers, "versiones")}</div>` : "";
    // barra pegada a la gráfica: qué va en el eje horizontal y (abajo) la escala
    const axisPart = `<span class="pc-chiplab">Comparar por</span>${Object.entries(AXES).map(([k, l]) => `<button class="pc-chip ${axis === k ? "on" : ""}" aria-pressed="${axis === k}" onclick="PrecioCalle.cmpAxis('${k}')">${l}</button>`).join("")}`;
    const axisBtns = `<div class="pc-axis" role="group" aria-label="Eje horizontal">${axisPart}</div>`;
    const peers = all.filter(v => !sel || sel.has(v.variant) || v.id === x.id);
    const what = sel ? [...sel].join(", ") : "todas las versiones";
    const others = peers.filter(v => v.id !== x.id);
    const missingX = axis === "km" ? " con kilometraje" : axis === "year" ? " con año" : "";
    if (!others.length) return `${genChips}${chips}${axisBtns}<p class="pc-foot">${all.length > 1 ? `No hay otros ${h(label)} de ${h(what)}${missingX} y precio. Prende más versiones arriba.` : `No hay otros ${h(label)}${missingX} y precio para comparar.`}</p>`;

    // estadística solo con los que siguen en venta (los publicados hace más de un año son referencia)
    const live = peers.filter(v => !v.stale), n = live.length;
    const prices = peers.map(v => toMxn(v.price)), livePrices = live.map(v => toMxn(v.price));
    const med = n >= minN ? median(livePrices) : null;
    // por fecha de publicación, la tendencia solo tiene sentido con medio año o más de historia
    const lxs = live.map(xv), spanOk = axis !== "pub" || Math.max(...lxs) - Math.min(...lxs) >= 0.5;
    const fit = n >= 3 && spanOk ? trendFit(live.map(v => [xv(v), Math.log(toMxn(v.price))])) : null;
    // escala vertical: "sin extremos" (cercas de Tukey sobre el log: un carísimo no aplasta a los demás)
    // o "todos los precios". Si ESTE auto quedaría fuera, arranca mostrando todos.
    const minP = Math.min(...prices), maxP = Math.max(...prices);
    let clo = minP, chi = maxP;
    if (peers.length >= 5) {
      const lg = prices.map(Math.log).sort((a, b) => a - b), q = p => lg[Math.floor(p * (lg.length - 1))], iqr = q(0.75) - q(0.25);
      clo = Math.max(minP, Math.exp(q(0.25) - 1.5 * iqr)); chi = Math.min(maxP, Math.exp(q(0.75) + 1.5 * iqr));
    }
    const clipped = clo > minP || chi < maxP, mineP = toMxn(x.price);
    if (S.cmp.full == null) S.cmp.full = clipped && mineP != null && (mineP > chi || mineP < clo);
    const full = !clipped || S.cmp.full;
    const lo = full ? minP : clo, hi = full ? maxP : chi;
    const pad = (hi - lo) * 0.12 || hi * 0.1, yt = ticks(Math.max(0, lo - pad), hi + pad), p0 = yt[0], p1 = yt[yt.length - 1];
    const W = 640, H = 260, L = 64, R = 16, T = 16, B = 30;
    const xsv = peers.map(xv); let xa = Math.min(...xsv), xb = Math.max(...xsv);
    if (axis === "year") { if (xa === xb) { xa -= 2; xb += 2; } else { xa -= 1; xb += 1; } }
    else if (axis === "km") { xa = 0; xb = Math.max(xb * 1.06, 1000); }
    else { const sp = Math.max(xb - xa, 0.25); xa -= sp * 0.06; xb += sp * 0.06; }
    const X = v => L + ((v - xa) / (xb - xa || 1)) * (W - L - R), Y = v => T + (1 - (v - p0) / (p1 - p0 || 1)) * (H - T - B);
    const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    let xt, xl;
    if (axis === "year") { xt = ticks(xa, xb, Math.min(6, xb - xa)).filter(t => t >= xa && t <= xb && Number.isInteger(t)); xl = t => String(t); }
    else if (axis === "km") { xt = ticks(0, xb, 5).filter(t => t <= xb); xl = t => (t >= 1000 ? `${nf.format(Math.round(t / 1000))} mil` : String(t)); }
    else if (xb - xa > 3) { xt = ticks(xa, xb, 6).filter(t => t >= xa && t <= xb && Number.isInteger(t)); xl = t => String(t); }
    else { xt = ticks(xa, xb, 5).filter(t => t >= xa && t <= xb); xl = t => { const y = Math.floor(t), m = Math.min(11, Math.floor((t - y) * 12)); return `${MES[m]} ${String(y).slice(2)}`; }; }
    const tipOf = (v, me) => `${me ? "Este auto" : v.name}\n${v.variant !== v.version ? `${v.variant}\n` : ""}${v.year ?? "—"} · ${km(v.km)}${v.colorExt ? ` · ${v.colorExt}` : ""}${v.city ? `\n${v.city}` : ""}\n${money(v.price)}${v.stale ? `\nPublicado ${fmtDate(v.publishedOn)} · prob. vendido` : ""}`;
    const dot = v => {
      const me = v.id === x.id, p = toMxn(v.price), cx = X(xv(v)).toFixed(1), up = p > p1, down = p < p0, cy = (up ? T + 2 : down ? H - B - 2 : Y(p)).toFixed(1);
      const mark = up || down
        ? `<path class="pc-out" d="M${cx},${cy}l-6,${up ? 10 : -10}h12z"/>`
        : `<circle class="pc-dot ${me ? "" : v.stale ? "stale" : "peer"}" cx="${cx}" cy="${cy}" r="${me ? 6 : 5}"/>`;
      // un ▲▼ (fuera de escala) se toca para ver la gráfica con todos los precios
      const click = up || down ? `onclick="PrecioCalle.cmpFull(true)"` : me ? "" : `onclick="PrecioCalle.open('${v.id}')"`;
      return `${mark}<circle class="pc-hit" cx="${cx}" cy="${cy}" r="12" ${click} data-tip="${tip(tipOf(v, me) + (up || down ? "\n(fuera de la escala: tócalo para ver todos los precios)" : ""))}"${v.photo ? ` data-tip-img="${h(thumb(v.photo))}"` : ""}/>`;
    };
    // curva de precio esperado y su banda: solo donde hay autos (sin extrapolar) y recortada al área de la gráfica
    let trend = "";
    const clipId = `pcClip${Math.random().toString(36).slice(2, 8)}`;
    if (fit) {
      const lx = live.map(xv), x0 = Math.min(...lx), x1 = Math.max(...lx);
      const N = 40, xs = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N);
      const line = xs.map((v, i) => `${i ? "L" : "M"}${X(v).toFixed(1)},${Y(fit.at(v)).toFixed(1)}`).join("");
      const upper = xs.map(v => `${X(v).toFixed(1)},${Y(fit.at(v) * Math.exp(fit.s)).toFixed(1)}`), lower = xs.slice().reverse().map(v => `${X(v).toFixed(1)},${Y(fit.at(v) / Math.exp(fit.s)).toFixed(1)}`);
      trend = `<defs><clipPath id="${clipId}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath></defs>
        <g clip-path="url(#${clipId})"><path class="pc-band" d="M${upper.join("L")}L${lower.join("L")}Z"/><path class="pc-trend" d="${line}"/></g>`;
    } else if (med) {
      trend = `<line class="pc-med" x1="${L}" x2="${W - R}" y1="${Y(med).toFixed(1)}" y2="${Y(med).toFixed(1)}"/><text class="pc-ax" x="${W - R}" y="${(Y(med) - 6).toFixed(1)}" text-anchor="end">mediana ${short(med)}</text>`;
    }
    const mine = toMxn(x.price), myX = xv(x);
    const expected = fit && myX != null ? fit.at(myX) : med;
    const few = n < minN;   // con menos de minN autos la línea es orientativa
    const vsExp = expected && mine != null ? pct(expected, mine) : null;
    const outN = peers.filter(v => toMxn(v.price) > p1 || toMxn(v.price) < p0).length, staleN = peers.filter(v => v.stale).length;
    const byWhat = { year: "año", km: "kilometraje", pub: "fecha de publicación" }[axis];
    const scale = clipped ? `<span class="pc-chiplab pc-sep">Escala</span>
      <button class="pc-chip ${full ? "" : "on"}" aria-pressed="${!full}" onclick="PrecioCalle.cmpFull(false)" title="Los precios extremos se marcan con ▲▼ en el borde">Sin extremos</button>
      <button class="pc-chip ${full ? "on" : ""}" aria-pressed="${full}" onclick="PrecioCalle.cmpFull(true)">Todos los precios</button>` : "";
    return `${genChips}${chips}
      <div class="pc-axis pc-charttools" role="group" aria-label="Opciones de la gráfica">${axisPart}${scale}</div>
      <svg class="pc-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${h(AXES[axis])} contra precio pedido de ${peers.length} ${h(label)} (${h(what)})">
        ${yt.map(v => `<line class="pc-grid" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="pc-ax" x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${short(v)}</text>`).join("")}
        ${xt.map(t => `<text class="pc-ax" x="${X(t).toFixed(1)}" y="${H - 10}" text-anchor="middle">${xl(t)}</text>`).join("")}
        ${trend}
        ${others.filter(v => v.stale).map(dot).join("")}${others.filter(v => !v.stale).map(dot).join("")}${peers.some(v => v.id === x.id) ? dot(x) : ""}
      </svg>
      <p class="pc-legend"><span class="pc-key"></span> Este auto <span class="pc-key peer"></span> En venta${staleN ? ` <span class="pc-key stale"></span> Publicado hace más de un año (prob. vendido)` : ""}${fit ? ` <span class="pc-key trend"></span> Precio esperado según ${byWhat}${few ? ` (orientativo: solo ${n} autos)` : ", con su rango típico"}` : ""}</p>
      <p class="pc-foot">${n} ${h(label)} de ${h(what)} en venta con ${byWhat} y precio.${
        mine == null ? " Este auto no publica precio, así que no aparece en la gráfica." : ""}${
        expected && vsExp != null ? `${few ? " Orientativo, con solo " + n + " autos: para" : " Para"} este auto se esperaría ${h(money({ price: expected, currency: "MXN" }))}${fit ? ` (rango típico ${short(expected / Math.exp(fit.s))}–${short(expected * Math.exp(fit.s))})` : " (mediana)"}: pide ${vsExp === 0 ? "lo mismo" : `${Math.abs(vsExp)}% ${vsExp > 0 ? "más" : "menos"}`}.`
        : n < 3 ? ` Con 3 o más en venta se traza la línea de precio esperado (orientativa hasta ${minN}).` : ""}${
        outN ? ` ${outN === 1 ? "Un auto queda" : `${outN} autos quedan`} fuera de la escala (▲▼): tócalo o elige "Todos los precios" para verlo.` : ""}${
        axis === "pub" && peers.some(v => !v.publishedOn) ? " Los que no dicen cuándo se publicaron van en la fecha en que los vimos por primera vez." : ""}
        Pasa el cursor para ver la foto; toca uno para abrirlo.</p>
      <details class="pc-details"><summary>Ver como tabla</summary><table class="pc-table"><thead><tr><th>Auto</th><th>Versión</th><th class="num">Año</th><th class="num">Km</th><th>Color</th><th class="num">Precio</th></tr></thead><tbody>
        ${peers.slice().sort((a, b) => xv(a) - xv(b)).map(v => `<tr><th scope="row">${v.id === x.id ? "<b>Este auto</b>" : h(v.name)}${v.stale ? ` <span class="pc-insuf">(prob. vendido)</span>` : ""}</th><td>${h(v.variant)}</td><td class="num">${v.year ?? "—"}</td><td class="num">${h(km(v.km))}</td><td>${h(v.colorExt || "—")}</td><td class="num">${h(money(v.price))}</td></tr>`).join("")}
      </tbody></table></details>`;
  }

  // Tooltip: un solo globo que sigue al cursor o al foco; el dato siempre está también en texto o tabla.
  function wireTips(box) {
    if (!box || box.dataset.tips) return;   // el modal se reutiliza: se conecta una vez y el globo se busca en cada movimiento
    box.dataset.tips = "1";
    box.addEventListener("pointermove", e => {
      const t = box.querySelector(".pc-tip"), el = e.target.closest && e.target.closest("[data-tip]");
      if (!t) return;
      if (!el) { t.hidden = true; return; }
      // con foto (comparativa): la imagen arriba y el texto abajo; el texto siempre como texto, nunca HTML
      const img = el.getAttribute("data-tip-img"), key = `${img || ""}|${el.getAttribute("data-tip")}`;
      if (t.dataset.key !== key) {
        t.dataset.key = key; t.textContent = "";
        if (img) { const i = document.createElement("img"); i.src = img; i.alt = ""; i.referrerPolicy = "no-referrer"; i.onerror = () => i.remove(); t.appendChild(i); }
        const s = document.createElement("span"); s.textContent = el.getAttribute("data-tip"); t.appendChild(s);
      }
      t.hidden = false;
      const r = box.getBoundingClientRect();
      t.style.left = `${Math.max(8, Math.min(e.clientX - r.left + 14, r.width - t.offsetWidth - 8))}px`;
      t.style.top = `${e.clientY - r.top + box.scrollTop + 14}px`;
    });
    box.addEventListener("pointerleave", () => { const t = box.querySelector(".pc-tip"); if (t) t.hidden = true; });
  }

  // ── botón "Guardar en Precio de Calle" (capturas desde tu navegador) ───
  // Los autos llegan de la pestaña donde le diste clic (window.pcCaptura, lo pone index.html),
  // se revisan aquí y se guardan como pendientes en mx_capturas. La corrida diaria los pasa
  // por el normalizador y el anti-duplicados; nada entra directo a los anuncios.
  const CAP_SOURCE = { facebook: "facebook-marketplace", "facebook-grupos": "facebook-grupos", mercadolibre: "mercadolibre-autos" };
  const CAP_FIELDS = ["external_id", "url", "title", "make", "model", "version", "year", "km", "km_unit", "transmission", "color_ext", "color_int", "vin",
    "price", "list_price", "body", "currency", "city", "description", "photos", "published_on", "observed_on", "extra", "revisado"];
  function capSource(d) {
    if (CAP_SOURCE[d.site]) return CAP_SOURCE[d.site];
    let host = ""; try { host = new URL(d.page_url).hostname.replace(/^www\./, ""); } catch (e) {}
    const hit = Object.values(S.sources).find(s => { try { return new URL(s.base_url).hostname.replace(/^www\./, "") === host; } catch (e) { return false; } });
    return hit ? hit.id : "contacto-directo";
  }
  function capClean(it) {
    const o = {};
    for (const k of CAP_FIELDS) if (it[k] != null && it[k] !== "") o[k] = it[k];
    for (const k of ["title", "make", "model", "version", "city", "transmission", "color_ext", "color_int"]) if (o[k]) o[k] = String(o[k]).slice(0, 300);
    if (o.description) o.description = String(o.description).slice(0, 4000);
    if (Array.isArray(o.photos)) o.photos = o.photos.filter(u => /^https:\/\//.test(u)).slice(0, 30); else delete o.photos;
    if (o.price != null && !(Number(o.price) > 0)) { delete o.price; delete o.currency; }
    return o;
  }
  function capModal(html) {
    let scrim = document.getElementById("pcScrim");
    if (!scrim) {
      scrim = document.createElement("div"); scrim.className = "scrim"; scrim.id = "pcScrim";
      scrim.innerHTML = `<div class="modal wide" id="pcModal" role="dialog" aria-modal="true" aria-labelledby="pcTitle"></div>`;
      scrim.addEventListener("click", e => { if (e.target === scrim) scrim.classList.remove("show"); });
      document.body.appendChild(scrim);
    }
    document.getElementById("pcModal").innerHTML = `<div class="mh"><h3 id="pcTitle">Guardar en Precio de Calle</h3>
      <button class="iconbtn" onclick="document.getElementById('pcScrim').classList.remove('show')" aria-label="Cerrar">×</button></div><div class="mb">${html}</div>`;
    scrim.classList.add("show");
  }
  // ── Lista "Por revisar" ────────────────────────────────────────────────
  // Todo lo que manda el botón (un anuncio, una página de resultados, un grupo o una búsqueda que
  // va bajando) cae aquí y NO se guarda hasta que tú lo apruebas. Entra cualquier marca y modelo:
  // la marca y el modelo detectados se pueden corregir, y con eso la corrida crea el modelo si no lo
  // teníamos. Llegan sin palomita (con el motivo) los que dicen que no funcionan o son para piezas,
  // los extremadamente baratos, los que no tienen precio y los que están en dólares.
  // La lista vive en este navegador (si recargas, sigue ahí) hasta que guardas o descartas.
  const REV_KEY = "pc-revision-v1";
  const REV = { items: [] };
  try { const saved = JSON.parse(localStorage.getItem(REV_KEY) || "null"); if (saved && Array.isArray(saved.items)) REV.items = saved.items; } catch (e) { /* sin almacenamiento */ }
  const revSave = () => { try { localStorage.setItem(REV_KEY, JSON.stringify({ items: REV.items.slice(-600) })); } catch (e) { /* lleno o bloqueado */ } };
  const MIN_PRICE = () => Number((S.settings || {}).min_precio_captura) || 100000;
  const JUNK_RE = /\b(no (funciona|arranca|prende|enciende|camina|corre)|para (piezas|partes|refacciones|reparar|restaurar)|por (piezas|partes)|desarmad[oa]s?|sin motor|motor (desvielado|desbielado|fundido|desarmado|da[nñ]ado)|desvielad[oa]|desbielad[oa]|deshuesadero|chatarra|proyecto de restauraci[oó]n|como proyecto|se vende como est[aá])\b/i;
  // relojes, piezas y accesorios, modelos a escala (el botón ya los brinca; esto es la segunda red)
  const NOTCAR_RE = /\b(reloj(es)?|rolex|patek|audemars|richard mille|hublot|royal oak|nautilus|submariner|datejust|a escala|escala 1|1[:\/](8|12|18|24|43)\b|hot ?wheels|maqueta|die-?cast|recamaras?|m2|terreno en|departamento|inmobiliaria|bienes raices|casa en (venta|renta))\b|^(vendo |venta de |se venden? )?(rines?|llantas?|faros?|calaveras?|fascias?|defensas?|escapes?|volantes?|asientos?|alerones?|frenos?|piezas|refacciones|autopartes)\b/;
  function junkWhy(x) {
    if (x.currency === "USD") return "En dólares: no se guarda";
    if (NOTCAR_RE.test(unacc(x.title).trim()) && !(Number(x.km) > 0)) return "No parece un auto (casa, reloj, pieza o escala)";
    if (!(Number(x.price) > 0)) return "Sin precio: no se guarda";
    const m = JUNK_RE.exec(`${x.title || ""}\n${x.description || ""}`);
    if (m) return `Dice "${m[0]}"`;
    if (Number(x.price) < MIN_PRICE()) return `Precio muy bajo (menos de ${money({ price: MIN_PRICE(), currency: "MXN" })})`;
    return null;
  }
  // Marca y modelo a partir del título: "Vendo BMW M3 Competition 2021" → BMW · M3
  const MAKES = [["Acura"], ["Alfa Romeo", "alfa"], ["Alpine"], ["Aston Martin", "aston"], ["Audi"], ["Bentley"], ["BMW"], ["Bugatti"], ["Buick"], ["BYD"],
    ["Cadillac"], ["Chevrolet", "chevy"], ["Chrysler"], ["Cupra"], ["Datsun"], ["DeLorean"], ["Dodge"], ["Ferrari"], ["Fiat"], ["Ford"], ["Genesis"], ["GMC"],
    ["Honda"], ["Hummer"], ["Hyundai"], ["Infiniti"], ["Jaguar", "jag"], ["Jeep"], ["Kia"], ["Koenigsegg"], ["Lamborghini", "lambo", "lamborgini"],
    ["Land Rover", "landrover"], ["Lexus"], ["Lincoln"], ["Lotus"], ["Maserati"], ["Mazda"], ["McLaren", "mc laren"], ["Mercedes-Benz", "mercedes benz", "mercedes", "benz"],
    ["MG"], ["Mini"], ["Mitsubishi"], ["Nissan"], ["Pagani"], ["Peugeot"], ["Plymouth"], ["Polestar"], ["Pontiac"], ["Porsche"], ["RAM"], ["Renault"],
    ["Rivian"], ["Rolls-Royce", "rolls royce", "rolls"], ["Seat"], ["Shelby"], ["Smart"], ["Subaru"], ["Suzuki"], ["Tesla"], ["Toyota"], ["Volkswagen", "vw"], ["Volvo"]];
  const MODEL_MAKE = { corvette: "Chevrolet", camaro: "Chevrolet", mustang: "Ford", wrangler: "Jeep", "gt-r": "Nissan", gtr: "Nissan", "911": "Porsche",
    cayenne: "Porsche", macan: "Porsche", panamera: "Porsche", taycan: "Porsche", cayman: "Porsche", boxster: "Porsche", huracan: "Lamborghini", urus: "Lamborghini",
    aventador: "Lamborghini", gallardo: "Lamborghini", viper: "Dodge", challenger: "Dodge", charger: "Dodge", supra: "Toyota",
    jetta: "Volkswagen", golf: "Volkswagen", vento: "Volkswagen", beetle: "Volkswagen", vocho: "Volkswagen", tiguan: "Volkswagen", amarok: "Volkswagen",
    sentra: "Nissan", versa: "Nissan", tsuru: "Nissan", altima: "Nissan", frontier: "Nissan", "370z": "Nissan", "350z": "Nissan", civic: "Honda", accord: "Honda",
    "cr-v": "Honda", corolla: "Toyota", camry: "Toyota", tacoma: "Toyota", hilux: "Toyota", tundra: "Toyota", "4runner": "Toyota", "land cruiser": "Toyota",
    lobo: "Ford", "f-150": "Ford", raptor: "Ford", bronco: "Ford", explorer: "Ford", silverado: "Chevrolet", cheyenne: "Chevrolet", tahoe: "Chevrolet",
    suburban: "Chevrolet", aveo: "Chevrolet", escalade: "Cadillac", "model 3": "Tesla", "model s": "Tesla", "model y": "Tesla", "model x": "Tesla", "g63": "Mercedes-Benz", "g 63": "Mercedes-Benz", "range rover": "Land Rover", defender: "Land Rover" };
  const unacc = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const PREFIX = /^(serie|series|clase|range|grand|gran|model|new|amg|land|santa|f|e|c|s|g|x|z)$/;
  // Palabras que nunca son el modelo: ciudades y estados, zonas, nombres de agencia y palabras comunes
  // ("Porsche Veracruz", "BMW Polanco", "Mercedes Center Monterrey", "Audi en venta").
  const NOT_MODEL = new Set(("veracruz boca rio xalapa monterrey mty cdmx df mexico guadalajara gdl zapopan puebla queretaro qro cancun merida tijuana leon saltillo " +
    "chihuahua juarez hermosillo culiacan mazatlan toluca metepec aguascalientes morelia oaxaca acapulco torreon durango zacatecas tampico reynosa matamoros " +
    "nuevo laredo slp potosi colima tepic villahermosa campeche chiapas tuxtla ensenada mexicali cabo cabos vallarta playa carmen pachuca cuernavaca celaya " +
    "irapuato jalisco sonora sinaloa coahuila tamaulipas yucatan quintana roo edomex estado ciudad polanco santa fe interlomas pedro garza garcia valle cumbres " +
    "pedregal satelite lomas del valle norte sur centro center centre motors motor autos auto cars car seminuevos seminuevo certificado certificados certified " +
    "approved club agencia distribuidor dealer group grupo store premium luxury exotic exoticos lujo venta vendo vende remato oferta ofertas precio modelo ano " +
    "en de del la el los las ahi aqui con sin muy como mi su por para y o un una nuevo nueva usado usada impecable original unico dueno factura color blanco negro " +
    "rojo azul gris plata verde amarillo automatico automatica manual standard estandar full equipado equipada todo excelente estado km kms millas mxn usd pesos " +
    "dolares mdp the for sale new used").split(" "));
  const tok = s => " " + unacc(s).replace(/[^a-z0-9]+/g, " ").trim() + " ";
  // Catálogo de la base (modelos y sus alias, también los que creaste al aprobar autos): reconoce "911 Turbo S"
  // en cualquier parte del texto, aunque el título diga "Porsche Veracruz".
  let CAT = null, catLoading = null;
  function loadCat() {
    if (CAT || catLoading || !client()) return catLoading;
    catLoading = (async () => {
      try {
        const [mk, md, al] = await Promise.all([
          client().from("mx_makes").select("id,name").limit(2000),
          client().from("mx_models").select("id,name,make_id").limit(5000),
          client().from("mx_aliases").select("alias,level,target_id").in("level", ["make", "model"]).limit(10000)]);
        const makes = new Map((mk.data || []).map(r => [r.id, r.name])), models = new Map((md.data || []).map(r => [r.id, { model: r.name, make: makes.get(r.make_id) || r.make_id }]));
        const list = [], mlist = [];
        for (const [id, r] of models) list.push({ a: tok(r.model.replace(/\(.*?\)/g, "")), ...r });
        for (const [id, name] of makes) mlist.push({ a: tok(name), make: name });
        for (const r of al.data || []) {
          if (r.level === "model" && models.has(r.target_id)) list.push({ a: tok(r.alias), ...models.get(r.target_id) });
          if (r.level === "make" && makes.has(r.target_id)) mlist.push({ a: tok(r.alias), make: makes.get(r.target_id) });
        }
        const ok = x => x.a.trim().length >= 2 && !NOT_MODEL.has(x.a.trim());
        CAT = { models: list.filter(ok).sort((a, b) => b.a.length - a.a.length), makes: mlist.filter(ok) };
      } catch (e) { CAT = { models: [], makes: [] }; }
      return CAT;
    })();
    return catLoading;
  }
  const findMake = t => {
    let best = null;
    const tryOne = (a, name) => { const i = t.indexOf(a); if (i >= 0 && (!best || i < best.i || (i === best.i && a.length > best.a.length))) best = { i, a, make: name }; };
    for (const [name, ...al] of MAKES) for (const a of [name, ...al]) tryOne(tok(a), name);
    for (const m of CAT ? CAT.makes : []) tryOne(m.a, m.make);
    return best;
  };
  const cap = w => /\d/.test(w) || w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1);
  // → { make, model, sure }: sure = reconocido por el catálogo o por un modelo conocido (no adivinado)
  function guessMakeModel(x) {
    const t1 = tok(x.title), t2 = tok(`${x.title || ""} ${String(x.description || "").slice(0, 600)}`);
    // 1. un modelo del catálogo en el título (o en la descripción si también aparece su marca)
    if (CAT) {
      const inTitle = CAT.models.filter(m => t1.includes(m.a));
      const pick = inTitle.find(m => t2.includes(tok(m.make))) || inTitle[0]
        || CAT.models.find(m => t2.includes(m.a) && t2.includes(tok(m.make)));
      if (pick) return { make: pick.make, model: pick.model, sure: true };
    }
    // 2. un modelo conocido sin catálogo ("Corvette", "Jetta", "Range Rover")
    let best = null;
    for (const k in MODEL_MAKE) { const i = t2.indexOf(tok(k)); if (i >= 0 && (!best || i < best.i)) best = { i, k }; }
    const mk = findMake(t1) || findMake(t2);
    if (best && (!mk || MODEL_MAKE[best.k] === mk.make)) return { make: MODEL_MAKE[best.k], model: tok(best.k).trim().split(" ").map(cap).join(" "), sure: true };
    if (!mk) return { make: null, model: null, sure: false };
    // 3. la palabra que sigue a la marca, saltando ciudades, agencias y palabras comunes
    const src = findMake(t1) ? t1 : t2;
    const rest = src.slice(src.indexOf(mk.a) + mk.a.length).trim().split(" ").filter(Boolean);
    let model = null;
    for (let i = 0; i < Math.min(rest.length, 6) && !model; i++) {
      const w = rest[i];
      if (NOT_MODEL.has(w) || /^(19|20)\d{2}$/.test(w) || /^\d{4,}$/.test(w) || w.length < 2 && !/\d/.test(w)) continue;
      model = PREFIX.test(w) && rest[i + 1] && !NOT_MODEL.has(rest[i + 1]) && !/^(19|20)\d{2}$/.test(rest[i + 1]) ? `${w} ${rest[i + 1]}` : w;
    }
    return { make: mk.make, model: model ? model.split(" ").map(cap).join(" ") : null, sure: false };
  }
  const MISSING = "Sin marca o modelo: complétalos si sirve";
  // marca y modelo (adivinados, mientras no los hayas tocado) y si llega con palomita
  function revGuess(x) {
    x.title = noEmoji(x.title) || x.title;   // también los que llegaron antes de este cambio
    if (!x._edited) {
      const g = guessMakeModel(x);
      x.make = x._orig_make || g.make || ""; x.model = x._orig_model || g.model || ""; x._sure = !!(x._orig_make && x._orig_model) || g.sure;
    }
    const why = junkWhy(x) || (!String(x.make).trim() || !String(x.model).trim() ? MISSING : null);
    if (why !== x._why) { x._why = why; x._sel = !why; }
  }
  // orden: primero los que tienen marca y modelo (reconocidos antes que adivinados), luego los incompletos, al final los descartados
  const revRank = x => (x._why ? (x._why === MISSING ? 2 : 3) : x._sure ? 0 : 1);
  const revSort = () => { REV.items = REV.items.map((x, i) => [x, i]).sort((a, b) => revRank(a[0]) - revRank(b[0]) || a[1] - b[1]).map(p => p[0]); };
  function revAdd(items, d) {
    const have = new Set(REV.items.map(x => x.url));
    let n = 0;
    for (const raw of items.slice(0, 200)) {
      if (!raw || !raw.url || !raw.title || have.has(raw.url)) continue;
      const x = { ...raw, title: noEmoji(raw.title), city: raw.city ? noEmoji(raw.city) : raw.city, _src: capSource(d), _page: String(d.page_url || "").slice(0, 2000),
        _orig_make: raw.make || "", _orig_model: raw.model || "" };
      if (!x.title) continue;
      x._why = undefined; revGuess(x);
      REV.items.push(x); have.add(x.url); n++;
    }
    revSave();
    return n;
  }
  const noEmoji = s => String(s || "").replace(/[\u{1F1E6}-\u{1F1FF}]|\p{Extended_Pictographic}|[\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]|[•▪-◿☀-➿⬀-⯿]/gu, " ").replace(/\s{2,}/g, " ").trim();
  const revRow = (x, k) => {
    const blocked = x.currency === "USD" || !(Number(x.price) > 0);
    return `<div class="pc-caprow${x._sel ? "" : " off"}" data-k="${k}">
      <input type="checkbox" aria-label="Guardar este auto" ${x._sel ? "checked" : ""} ${blocked ? "disabled" : ""} onchange="PrecioCalle.revSet(${k},'_sel',this.checked);this.closest('.pc-caprow').classList.toggle('off',!this.checked)">
      <span class="pc-capph" tabindex="0" title="Agregar fotos: haz clic y pega (Ctrl + V), o arrastra una imagen"
        onpaste="PrecioCalle.pastePhotos(event, this)" ondragover="event.preventDefault()" ondrop="event.preventDefault();PrecioCalle.dropPhotos(event, this)"
        data-call="PrecioCalle.revPhotos(${k}, %F)">${x.photos && x.photos[0] ? `<img src="${h(x.photos[0])}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span class="pc-capimg"></span>`}
        <label class="pc-capadd">${(x.photos || []).length ? `${x.photos.length} foto${x.photos.length > 1 ? "s" : ""} · ` : ""}+ foto<input type="file" accept="image/*" multiple hidden onchange="PrecioCalle.revPhotos(${k}, this.files)"></label></span>
      <span class="pc-captxt"><b>${x.url ? `<a href="${h(x.url)}" target="_blank" rel="noopener">${h(x.title)}</a>` : h(x.title)}</b>
        <span>${[x.year, x.km ? `${nf.format(Number(x.km))} ${x.km_unit === "mi" ? "millas" : "km"}` : null, x.city, x.published_on ? `publicado ${fmtDate(x.published_on)}` : null].filter(Boolean).map(h).join(" · ") || "Sin año ni km"}</span>
        <span class="pc-capmm"><input class="ctrl" value="${h(x.make || "")}" placeholder="Marca" aria-label="Marca" oninput="PrecioCalle.revSet(${k},'make',this.value)">
          <input class="ctrl" value="${h(x.model || "")}" placeholder="Modelo" aria-label="Modelo" oninput="PrecioCalle.revSet(${k},'model',this.value)">${x._sure && !x._edited ? `<small title="Marca y modelo reconocidos">✓</small>` : ""}</span>
        ${x._why ? `<small class="pc-capwhy">${h(x._why)}</small>` : ""}</span>
      <span class="pc-capprice"><input class="ctrl pc-capp" inputmode="decimal" value="${Number(x.price) > 0 ? h(nf.format(Number(x.price))) : ""}" placeholder="Precio en pesos"
          aria-label="Precio" title="Corrige el precio si está mal (en pesos: 1,650,000 o 1.65 mdp)" onchange="PrecioCalle.revPrice(${k},this.value)">
        ${x.currency === "USD" && Number(x.price) > 0 ? `<small>Estaba en dólares</small>` : ""}${x._priceEdited ? `<small>corregido</small>` : ""}${x.list_price ? `<small>antes ${h(money({ price: x.list_price, currency: x.currency || "MXN" }))}</small>` : ""}</span>
    </div>`;
  };
  // "1,650,000" · "1650000" · "1.65 mdp" · "1.65 millones" · "850 mil" · "850k" → pesos
  function parsePesos(v) {
    const t = unacc(v).replace(/\s+/g, " ").trim(), m = t.match(/(\d[\d.,']*)\s*(mdp|millones?|mill?|m\b|mil|k)?/);
    if (!m) return null;
    let n;
    if (/^(mdp|millon|mill|m$)/.test(m[2] || "")) n = Number(m[1].replace(/,/g, ".").replace(/'/g, "")) * 1e6;
    else if (/^(mil|k)$/.test(m[2] || "")) n = Number(m[1].replace(/,/g, ".")) * 1e3;
    else n = Number(m[1].replace(/[.,'](?=\d{3}(\D|$))/g, "").replace(/,/g, "."));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }
  PC.revPhotos = async function (k, files) {
    const x = REV.items[k]; if (!x) return;
    const row = document.querySelector(`.pc-caprow[data-k="${k}"]`), lab = row && row.querySelector(".pc-capadd");
    if (lab) lab.firstChild.textContent = "Subiendo… ";
    const urls = await uploadPhotos(files, null);
    x.photos = [...urls, ...(x.photos || [])].slice(0, 30);   // las tuyas primero (portada)
    if (row) row.outerHTML = revRow(x, k);
    revSave();
  };
  PC.revPrice = function (k, v) {
    const x = REV.items[k]; if (!x) return;
    const n = parsePesos(v);
    x.price = n; x.currency = n ? "MXN" : x.currency; x._priceEdited = true; x.list_price = null;
    // se vuelve a evaluar: con precio, uno "sin precio" o "muy barato" puede ir marcado (o al revés)
    const why = junkWhy(x) || (!String(x.make).trim() || !String(x.model).trim() ? MISSING : null);
    x._why = why; x._sel = !why;
    const row = document.querySelector(`.pc-caprow[data-k="${k}"]`);
    if (row) row.outerHTML = revRow(x, k);
    revSave(); revCount();
  };
  PC.revSet = function (k, f, v) {
    const x = REV.items[k]; if (!x) return;
    x[f] = v;
    if (f === "make" || f === "model") {
      x._edited = true;
      // completaste la marca y el modelo de uno incompleto: ya puede ir marcado
      if (x._why === MISSING && String(x.make).trim() && String(x.model).trim()) {
        x._why = null; x._sel = true;
        const row = document.querySelector(`.pc-caprow[data-k="${k}"]`);
        if (row) { row.classList.remove("off"); const c = row.querySelector('input[type="checkbox"]'); if (c) c.checked = true; const w = row.querySelector(".pc-capwhy"); if (w) w.remove(); }
      }
    }
    revSave(); revCount();
  };
  function revCount() {
    const el = document.getElementById("pcRevCount"), n = REV.items.filter(x => x._sel).length;
    const sure = REV.items.filter(x => !x._why).length;
    if (el) el.textContent = `${nf.format(REV.items.length)} por revisar · ${nf.format(sure)} con marca y modelo · ${nf.format(n)} marcados`;
    const b = document.getElementById("pcCapSave"); if (b) b.textContent = `Guardar los ${nf.format(n)} marcados y descartar los demás`;
  }
  let revOpen = false;
  PC.openRevision = async function () {
    if (!canEdit()) { capModal(`<p>Para revisar y guardar autos inicia sesión con tu cuenta de admin en esta ventana.</p>`); return; }
    if (!REV.items.length) { capModal(`<p>No hay autos por revisar.</p><p class="pc-foot">Dale clic al botón en un anuncio, una página de resultados, un grupo o una búsqueda de Facebook.</p>`); return; }
    if (!CAT) { capModal(`<p>Cargando el catálogo de modelos…</p>`); await loadCat(); }
    REV.items.forEach(revGuess);   // con el catálogo (y la lógica actual) los que no has corregido a mano
    revSort(); revSave();
    revOpen = true;
    capModal(`<p class="pc-foot" style="margin-top:0"><b id="pcRevCount"></b><br>Arriba van los que ya traen marca y modelo (✓ = reconocidos del catálogo). Revísalos (si el modelo no lo teníamos, se crea)
        y quita la palomita a los que no quieras. Sin palomita llegan los incompletos (complétalos si sirven), los que no funcionan o son para piezas, los muy baratos y los sin precio.</p>
      <div class="pc-caplist" id="pcRevList">${REV.items.map(revRow).join("")}</div>
      <p class="pc-formmsg" id="pcCapMsg" role="status"></p>
      <div class="pc-formbtns"><button class="btn primary sm" id="pcCapSave" onclick="PrecioCalle.saveRevision()">Guardar</button>
        <button class="btn ghost sm" onclick="document.getElementById('pcScrim').classList.remove('show')">Seguir después</button></div>
      <p class="pc-foot">Los guardados entran en unos 10 a 20 minutos: se revisan contra todo lo que ya tenemos (los repetidos se juntan) y se suman a Precio de Calle.</p>`);
    revCount();
  };
  // los que llegan con la lista abierta: se reordena todo, salvo si estás escribiendo en la lista (entonces van abajo)
  function revAppend(from) {
    const list = document.getElementById("pcRevList");
    if (!list || !document.getElementById("pcScrim")?.classList.contains("show")) return PC.openRevision();
    if (list.contains(document.activeElement)) {
      list.insertAdjacentHTML("beforeend", REV.items.slice(from).map((x, i) => revRow(x, from + i)).join(""));
    } else {
      const y = list.scrollTop;
      revSort(); revSave();
      list.innerHTML = REV.items.map(revRow).join("");
      list.scrollTop = y;
    }
    revCount();
  }
  PC.saveRevision = async function () {
    const msg = document.getElementById("pcCapMsg"), btn = document.getElementById("pcCapSave");
    const pick = REV.items.filter(x => x._sel && x.currency !== "USD" && Number(x.price) > 0);
    if (pick.some(x => !String(x.make || "").trim() || !String(x.model || "").trim())) { msg.textContent = "Falta la marca o el modelo en alguno de los marcados."; return; }
    if (!pick.length && !confirm("No marcaste ningún auto. ¿Descartar toda la lista?")) return;
    btn.disabled = true; msg.textContent = "Guardando…";
    // una captura por fuente y página, de 40 en 40 (cada captura admite hasta 512 KB con descripciones y fotos)
    const groups = new Map();
    for (const x of pick) { const k = x._src + "\n" + x._page; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    let saved = 0;
    for (const [k, xs] of groups) {
      const [src, page] = k.split("\n");
      for (let i = 0; i < xs.length; i += 40) {
        const items = xs.slice(i, i + 40).map(x => ({ ...capClean(x), make: String(x.make).trim().slice(0, 60), model: String(x.model).trim().slice(0, 80), revisado: true }));
        const { error } = await client().from("mx_capturas").insert({ source_id: src, page_url: /^https:\/\//.test(page) ? page : "https://carcollection.app/", items });
        if (error) { btn.disabled = false; msg.textContent = `Se guardaron ${saved}; los demás siguen en la lista: ${error.message}`; revSave(); return; }
        const done = new Set(items.map(y => y.url));
        REV.items = REV.items.filter(x => !done.has(x.url));
        saved += items.length;
      }
    }
    const descartados = REV.items.length;
    REV.items = []; revSave(); revOpen = false;
    capModal(`<p><b>Listo: ${saved === 1 ? "1 auto guardado" : `${nf.format(saved)} autos guardados`}</b>${descartados ? ` · ${nf.format(descartados)} descartados` : ""}.</p>
      <p class="pc-foot" style="margin-top:0">En unos 10 a 20 minutos aparecen en Precio de Calle. Si la otra pestaña sigue bajando, los nuevos vuelven a llegar a esta lista.</p>`);
    PC.loadCapturas();
  };

  let capWait = null;
  PC.openCaptura = function () {
    const d = window.pcCaptura;
    if (!canEdit()) { capModal(`<p>Para guardar autos inicia sesión con tu cuenta de admin en esta ventana y vuelve a darle clic al botón.</p>`); return; }
    if (!d) {
      capModal(`<p>Esperando los autos de la otra pestaña…</p><div id="pcPaste" hidden>
        <p class="pc-foot">¿No llegan? El botón también los copió. Haz clic en el cuadro y pega (Ctrl + V).</p>
        <textarea class="ctrl" rows="3" style="width:100%" placeholder="Pega aquí" oninput="PrecioCalle.pasteCaptura(this.value)"></textarea></div>`);
      clearTimeout(capWait); capWait = setTimeout(() => { const p = document.getElementById("pcPaste"); if (p) p.hidden = false; }, 5000);
      return;
    }
    clearTimeout(capWait);
    revAdd(d.items, d);
    window.pcCaptura = null;
    PC.openRevision();
  };
  PC.pasteCaptura = function (v) {
    try { const d = JSON.parse(v); if (d && d.type === "pc-captura" && Array.isArray(d.items)) { window.pcCaptura = d; PC.openCaptura(); } } catch (e) { /* aún no es el texto completo */ }
  };

  // Modo grupo / búsqueda (Facebook): las tandas llegan a la lista "Por revisar" (no se guardan solas)
  // y se le confirma cada una a la otra pestaña; si no hay sesión de admin, se le dice y la reenvía.
  const grupoHechas = new Set();
  PC.saveGrupo = function () {
    const cola = window.pcGrupoCola || [];
    if (!CAT && canEdit()) loadCat().then(() => { if (CAT) { REV.items.forEach(revGuess); revSave(); } });
    while (cola.length) {
      const { d, src, origin } = cola.shift();
      const reply = m => { try { src.postMessage({ type: "pc-captura-guardada", batch: d.batch, ...m }, origin); } catch (e) {} };
      if (grupoHechas.has(d.batch)) { reply({ ok: true }); continue; }
      if (!canEdit()) { reply({ ok: false, error: "Inicia sesión con tu cuenta de admin en la ventana de carcollection.app (la tanda se reenvía sola)." }); continue; }
      const from = REV.items.length;
      revAdd(d.items, d);
      grupoHechas.add(d.batch); reply({ ok: true });
      if (REV.items.length > from) { if (revOpen) revAppend(from); else PC.openRevision(); }
    }
  };
  if ((window.pcGrupoCola || []).length) setTimeout(PC.saveGrupo, 0);

  // Panel de admin: instalar el botón y ver cómo quedaron las capturas.
  let marcadorHref = null;
  async function ensureMarcador() {
    if (marcadorHref) return marcadorHref;
    try { const r = await fetch("captura-marcador.js?v=11", { cache: "no-cache" }); if (r.ok) marcadorHref = "javascript:" + encodeURIComponent(await r.text()); } catch (e) {}
    return marcadorHref;
  }
  function adminPanel() {
    if (!canEdit()) return "";
    return `<section class="pc-section pc-admin"><div class="home-sechead"><h2>Agregar autos</h2></div>
      ${dupPanel()}
      <div class="pc-addrow">
        <div class="pc-addbtn"><a class="btn primary sm pc-marcador" id="pcMarcador" href="#" onclick="event.preventDefault();alert('Arrástralo a tu barra de favoritos; no se usa aquí.')">Guardar en Precio de Calle</a>
          <p class="pc-foot">Arrástralo a tu barra de favoritos (Ctrl + Shift + B si no la ves) y dale clic en Mercado Libre o Facebook Marketplace: en resultados guarda los autos que se ven; dentro de un anuncio, ese auto con todas sus fotos. <b>En un grupo o una búsqueda de Facebook</b> baja solo por la página (hasta 30 min, a ritmo pausado) y guarda las publicaciones de venta con su fecha; deja abiertas las dos ventanas. <b>Si cambia el botón</b>, bórralo de la barra y vuelve a arrastrarlo.</p></div>
        <div class="pc-addlast">${REV.items.length ? `<p style="margin:0 0 10px"><button class="btn primary sm" onclick="PrecioCalle.openRevision()">Por revisar (${nf.format(REV.items.length)})</button></p>` : ""}<h4 class="pc-h4">Últimas capturas</h4><div id="pcCapturas"><p class="pc-foot">Cargando…</p></div></div>
      </div>
      <div class="pc-sub"><h4 class="pc-h4">Buscar más autos por ciudad</h4>
        <p class="pc-foot" style="margin-top:0">Elige un modelo: se abre la búsqueda en cada ciudad. Ahí da clic en el botón de tu barra para guardar lo que veas. Arriba van los modelos con menos autos para comparar.</p>
        <div class="toolbar"><select class="ctrl grow" id="pcBuscaModelo" aria-label="Modelo a buscar" onchange="PrecioCalle.renderBusqueda()"><option>Cargando modelos…</option></select></div>
        <div id="pcBuscaLigas"></div></div>
      ${S.owner ? `<div class="pc-sub"><h4 class="pc-h4">Borrados (${(S.deleted || []).length})</h4>
        ${(S.deleted || []).length ? `<table class="pc-table"><tbody>${S.deleted.slice().sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt))).map(x => `<tr>
          <th scope="row">${h(x.name || x.listings[0].title)}${x.year ? ` · ${x.year}` : ""}<br><span class="pc-foot">${h(fmtDate(String(x.deletedAt).slice(0, 10)))}${x.deleteReason ? ` · ${h(x.deleteReason)}` : ""}</span></th>
          <td class="num"><button class="btn sm" onclick="PrecioCalle.restoreCar('${x.id}')">Restaurar</button></td></tr>`).join("")}</tbody></table>`
        : `<p class="pc-foot">No has borrado ningún auto. Para borrar uno, ábrelo y usa "Borrar este auto" (solo tu cuenta lo ve).</p>`}</div>` : ""}
      </section>`;
  }
  // Búsquedas listas para abrir (las abre la persona; nosotros no entramos a Facebook ni a Mercado Libre).
  // Ciudades con el nombre que Facebook usa en sus direcciones (verificadas 2026-11-12).
  const FB_CITIES = [["mexicocity", "CDMX"], ["guadalajara", "Guadalajara"], ["monterrey", "Monterrey"], ["queretaro", "Querétaro"],
    ["puebla", "Puebla"], ["merida", "Mérida"], ["cancun", "Cancún"]];
  const slugify = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  // minPrice: fuera los anuncios gancho de "$1"
  const fbSearch = (q, city) => `https://www.facebook.com/marketplace/${city ? city + "/" : ""}search?query=${encodeURIComponent(q)}&minPrice=100000&exact=false`;
  const mlSearch = q => `https://autos.mercadolibre.com.mx/${slugify(q)}/`;
  let busqModels = null;
  PC.loadBusqueda = async function () {
    const sel = document.getElementById("pcBuscaModelo");
    if (!sel) return;
    if (!busqModels) {
      const { data, error } = await client().from("mx_models").select("name,make:mx_makes(name)");
      if (error) { sel.innerHTML = `<option>No se pudieron leer los modelos</option>`; return; }
      busqModels = (data || []).map(m => modelLabel(m.make && m.make.name, m.name));
    }
    const priced = new Map();
    for (const x of S.vehicles.filter(v => v.active && v.price && v.price.price != null)) {
      const k = modelLabel(x.make, x.model); priced.set(k, (priced.get(k) || 0) + 1);
    }
    const minN = Number(S.settings.min_n_for_stats ?? 5);
    const prev = sel.value;
    const rows = [...new Set(busqModels)].map(k => [k, priced.get(k) || 0]).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], "es"));
    sel.innerHTML = `<option value="">Elige un modelo…</option>` + rows.map(([k, n]) =>
      `<option value="${h(k)}"${k === prev ? " selected" : ""}>${h(k)} · ${n >= minN ? `${n} con precio` : `faltan ${minN - n}`}</option>`).join("");
    PC.renderBusqueda();
  };
  PC.renderBusqueda = function () {
    const sel = document.getElementById("pcBuscaModelo"), box = document.getElementById("pcBuscaLigas");
    if (!sel || !box) return;
    const q = sel.value;
    if (!q) { box.innerHTML = ""; return; }
    const link = (href, label) => `<a class="btn sm" href="${h(href)}" target="_blank" rel="noopener">${h(label)}</a>`;
    box.innerHTML = `<p class="pc-foot">Facebook Marketplace (desde $100,000):</p>
      <div class="pc-ligas">${FB_CITIES.map(([slug, name]) => link(fbSearch(q, slug), name)).join("")}${link(fbSearch(q, ""), "Cerca de mí")}</div>
      <p class="pc-foot">Mercado Libre, todo el país (ahí puedes filtrar por estado): ${link(mlSearch(q), q)}</p>`;
  };
  PC.loadCapturas = async function () {
    const box = document.getElementById("pcCapturas");
    const a = document.getElementById("pcMarcador");
    if (a) ensureMarcador().then(href => { if (href) a.href = href; });
    PC.loadBusqueda();
    if (!box) return;
    const { data, error } = await client().from("mx_capturas").select("id,captured_at,source_id,items,status,result").order("id", { ascending: false }).limit(3);
    if (error) { box.innerHTML = `<p class="pc-foot">No se pudieron leer las capturas (${h(error.message)}).</p>`; return; }
    if (!data.length) { box.innerHTML = `<p class="pc-foot">Todavía no guardas ninguna.</p>`; return; }
    // los 3 autos más recientes que guardaste y, abajo, en qué quedó la última captura
    const ST = { pendiente: "en espera (unos minutos)", procesando: "procesándose ahora", procesada: "procesada", error: "con error" };
    const cars = data.flatMap(c => (c.items || []).map(it => ({ ...it, st: c.status }))).slice(0, 3);
    const c0 = data[0], r = c0.result || {};
    const res = c0.status === "procesada" ? ` · ${r.nuevos ?? 0} nuevos, ${(r.sin_cambio ?? 0) + (r.actualizados ?? 0)} ya estaban` : c0.status === "error" ? ` · ${h(r.error || "")}` : "";
    box.innerHTML = `<div class="pc-lastcars">${cars.map(it => `<div class="pc-lastcar">${it.photos && it.photos[0] ? `<img src="${h(it.photos[0])}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span class="pc-capimg"></span>`}
      <span><b>${h(it.title || "Sin título")}</b><br><small>${it.price ? h(money({ price: it.price, currency: it.currency || "MXN" })) : "Sin precio"}${it.year ? ` · ${h(it.year)}` : ""}</small></span></div>`).join("")}</div>
      <p class="pc-foot" style="margin-top:6px">Última: ${h(S.sources[c0.source_id] ? S.sources[c0.source_id].name : sourceName(c0.source_id))} · ${h(fmtDate(String(c0.captured_at).slice(0, 10)))} · ${c0.items.length} autos · ${h(ST[c0.status] || c0.status)}${res}</p>`;
  };

  // ── acciones ───────────────────────────────────────────────────────────
  const root = () => document.getElementById("tab-calle");
  let qTimer = null;
  PC.set = (k, v) => {
    S.f[k] = v; if (k === "make") S.f.model = ""; if (k === "make" || k === "model") { S.f.variant = ""; S.f.gen = ""; } if (k === "gen") S.f.variant = ""; S.limit = 48;
    if (k === "q") { clearTimeout(qTimer); qTimer = setTimeout(() => { draw(root()); const i = root().querySelector(".pc-filters input"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 220); return; }
    draw(root());
  };
  PC.setUsd = on => { S.usd = !!on && !!S.fx; draw(root()); };
  PC.more = () => { S.limit += 48; draw(root()); };
  PC.reload = () => { S.loaded = false; S.loading = null; PC.render(root()); };

  // ── estilos (solo tokens del tema: funciona en los 5 temas) ────────────
  function injectCss() {
    if (document.getElementById("pc-css")) return;
    const st = document.createElement("style"); st.id = "pc-css";
    st.textContent = `
    .pc-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin:28px 0 22px}
    .pc-lead{color:var(--ink-dim);margin:8px 0 0;max-width:60ch}
    .pc-cur{display:inline-flex;border:1px solid var(--line);border-radius:var(--radius,2px);overflow:hidden}
    .pc-cur button{background:transparent;border:0;color:var(--ink-dim);font-family:var(--mono);font-size:12px;letter-spacing:.08em;padding:8px 14px;cursor:pointer}
    .pc-cur button.on{background:var(--accent);color:var(--on-accent)}
    .pc-cur button:disabled{opacity:.45;cursor:not-allowed}
    .pc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;margin:0 0 26px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
    .pc-stats div{padding:14px 16px 14px 0}
    .pc-stats dt{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-faint)}
    .pc-stats dd{margin:4px 0 0;font-family:var(--display);font-size:clamp(24px,3vw,34px);color:var(--ink)}
    .pc-filters select.ctrl{max-width:220px}
    .pc-count{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-faint);margin:0 0 14px}
    .pc-card{cursor:pointer}
    .pc-card:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
    .pc-card .ph img{width:100%;height:100%;object-fit:cover}
    .pc-badges{position:absolute;left:10px;top:10px;display:flex;flex-direction:column;align-items:flex-start;gap:4px}
    .pc-badge{background:rgba(var(--shade),.78);color:var(--ink);font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:4px 8px}
    .pc-dup{background:var(--accent);color:var(--on-accent)}
    .pc-demo{background:var(--accent);color:var(--on-accent)}
    .pc-price{font-family:var(--display);font-size:22px;color:var(--ink);margin-top:6px}
    .pc-price small{font-family:var(--mono);font-size:11px;color:var(--ink-faint)}
    .pc-price.big{font-size:clamp(28px,4vw,40px);margin:0}
    .pc-note{display:inline-block;font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);margin-top:6px}
    .pc-none{color:var(--ink-faint)}
    .pc-section{margin-top:56px}
    .pc-tablewrap{overflow-x:auto}
    .pc-table{width:100%;border-collapse:collapse;font-size:14px}
    .pc-table th,.pc-table td{text-align:left;padding:10px 12px 10px 0;border-bottom:1px solid var(--line);vertical-align:top}
    .pc-table thead th{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-faint);font-weight:500}
    .pc-table tbody th{font-weight:500;color:var(--ink)}
    .pc-table .num{text-align:right}
    .pc-insuf,.pc-unk{color:var(--ink-faint);font-style:italic}
    .pc-foot{color:var(--ink-faint);font-size:12px;margin:12px 0 0;max-width:70ch}
    .pc-foot b{color:var(--ink-dim)}
    .pc-photos{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 0 14px;-webkit-overflow-scrolling:touch}
    .pc-photos{min-height:min(42vh,320px)}
    .pc-photos img{height:min(42vh,320px);width:auto;min-width:min(60vw,420px);max-width:88%;object-fit:cover;scroll-snap-align:start;background:var(--card2);flex:0 0 auto;opacity:1!important}
    .pc-path{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-dim);margin:0 0 16px}
    .pc-ficha{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px}
    .pc-specs{margin-top:14px}
    .pc-specs tbody th{color:var(--ink-dim);font-weight:400;width:46%}
    .pc-ligas{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
    .pc-h4{font-family:var(--mono);font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-faint);font-weight:500;margin:0 0 10px}
    .pc-listing{border-top:1px solid var(--line);padding:12px 0}
    .pc-l1{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
    .pc-l2{color:var(--ink-faint);font-size:12px;margin:4px 0 8px}
    .pc-st{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-dim)}
    .pc-st-activo{color:var(--good)}
    .pc-hist{list-style:none;margin:0 0 8px;padding:0;font-size:13px}
    .pc-hist li{display:flex;justify-content:space-between;gap:10px;padding:3px 0;color:var(--ink-dim)}
    .pc-hist b{color:var(--ink);font-weight:500}
    .pc-tiles{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;margin:16px 0 0;border-top:1px solid var(--line)}
    .pc-tiles div{padding:12px 0 0}
    .pc-tiles dt{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-faint)}
    .pc-tiles dd{margin:4px 0 2px;font-size:20px;color:var(--ink)}
    .pc-tiles p{margin:0;font-size:12px;color:var(--ink-faint)}
    .pc-man{display:inline-block;font-family:var(--mono);font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);border:1px solid var(--accent);padding:0 4px;vertical-align:1px;margin-left:4px}
    .pc-notes{font-size:13px;color:var(--ink-dim);margin:10px 0 0;white-space:pre-wrap}
    .pc-editbtn{margin-top:14px}
    .pc-cfrow{display:grid;grid-template-columns:120px minmax(0,1fr);gap:14px;padding:14px 0;border-top:1px solid var(--line)}
    .pc-cfrow.pc-cfdone{opacity:.55}
    .pc-cfph{display:block;position:relative;aspect-ratio:4/3;overflow:hidden;background:var(--card2)}
    .pc-cfph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .pc-cfbody{display:flex;flex-direction:column;gap:6px;min-width:0}
    .pc-cfbody b{font-weight:500;color:var(--ink)}
    .pc-cfbody small{color:var(--ink-faint);font-size:12px}
    .pc-cfdesc{margin:0;font-size:13px;color:var(--ink-dim);line-height:1.45}
    .pc-cfctl{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .pc-cfctl select{max-width:100%;flex:1 1 220px}
    .pc-cfwhy{color:var(--accent)!important}
    .pc-verbtn{margin-left:8px;padding:2px 10px;font-size:11px;vertical-align:middle}
    .pc-verform{border:1px solid var(--line);padding:12px 14px;margin:0 0 16px;max-width:560px}
    .pc-verform .pc-field{margin-top:0;margin-bottom:10px}
    .pc-form{margin-top:16px}
    .pc-formgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
    .pc-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--ink-dim);margin-top:10px}
    .pc-formgrid .pc-field{margin-top:0}
    .pc-field .ctrl{width:100%;max-width:none;box-sizing:border-box}
    .pc-formmsg{font-size:12px;color:var(--ink-dim);min-height:1em;margin:8px 0}
    .pc-formbtns{display:flex;gap:8px}
    .pc-sub{margin-top:28px;position:relative}
    .pc-section{position:relative}
    .pc-split{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:28px}
    .pc-chart{width:100%;height:auto;display:block;overflow:visible}
    .pc-chart text{font-family:var(--mono);font-size:10px}
    .pc-ax{fill:var(--ink-faint);font-variant-numeric:tabular-nums}
    .pc-lab{fill:var(--ink-dim)}
    .pc-grid{stroke:var(--line);stroke-width:1}
    .pc-base{stroke:var(--ink-faint);stroke-width:1}
    .pc-med{stroke:var(--ink-dim);stroke-width:1}
    .pc-line{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round}
    .pc-line.alt{stroke:var(--ink-dim)}
    .pc-dot{fill:var(--accent);stroke:var(--bg2,var(--bg));stroke-width:2}
    .pc-dot.alt,.pc-dot.peer{fill:var(--ink-faint)}
    .pc-bar{fill:var(--accent)}
    .pc-hit{fill:transparent;cursor:pointer}
    .pc-tip{position:absolute;z-index:5;pointer-events:none;background:var(--ink);color:var(--bg);font-size:12px;line-height:1.4;padding:6px 9px;white-space:pre;max-width:260px;box-shadow:0 4px 14px rgba(0,0,0,.25)}
    .pc-tip img{display:block;width:220px;max-width:100%;aspect-ratio:4/3;object-fit:cover;margin:-2px 0 6px;background:var(--bg2)}
    .pc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
    .pc-chip{font:inherit;font-size:12px;padding:5px 10px;border:1px solid var(--line);background:transparent;color:var(--ink-dim);cursor:pointer;border-radius:999px}
    .pc-chip:hover{color:var(--ink);border-color:var(--ink-faint)}
    .pc-chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
    .pc-chipn{opacity:.6;margin-left:2px;font-variant-numeric:tabular-nums}
    .pc-chip:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .pc-was{color:var(--ink-faint);font-weight:400;margin-right:4px}
    .pc-delbtn{margin-left:8px;color:var(--ink-dim)}
    .pc-legend{font-size:12px;color:var(--ink-dim);margin:8px 0 0;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .pc-key{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--accent)}
    .pc-key.peer{background:var(--ink-faint);margin-left:10px}
    .pc-details{margin-top:10px;font-size:13px}
    .pc-details summary{cursor:pointer;color:var(--ink-dim);font-family:var(--mono);font-size:11px;letter-spacing:.06em;text-transform:uppercase}
    .pc-rowlink{cursor:pointer}
    .pc-rowlink:hover th{color:var(--accent)}
    #pcModal{position:relative}
    .pc-admin{margin-top:8px;margin-bottom:36px}
    .pc-marcador{cursor:grab}
    .pc-caplist{max-height:min(52vh,460px);overflow:auto;border-top:1px solid var(--line);margin:10px 0}
    .pc-caprow{display:grid;grid-template-columns:20px 84px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);cursor:pointer}
    .pc-caprow.off{opacity:.55;cursor:default}
    .pc-caprow.off .pc-capmm input{opacity:1}
    .pc-capmm{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
    .pc-capmm .ctrl{flex:1 1 110px;min-width:0;padding:4px 8px;font-size:13px}
    .pc-capwhy{display:block;margin-top:4px;color:var(--warn,#b45309)}
    .pc-captxt a{color:inherit}
    .pc-caprow img,.pc-capimg{width:64px;height:48px;object-fit:cover;background:var(--card2);display:block}
    .pc-capph{display:flex;flex-direction:column;gap:3px;align-items:flex-start;outline-offset:2px}
    .pc-capadd{font-size:11px;color:var(--ink-faint);cursor:pointer;white-space:nowrap}
    .pc-capadd:hover{color:var(--ink)}
    .pc-phdrop{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:10px 0 4px;padding:10px 12px;border:1px dashed var(--line);font-size:13px;color:var(--ink-faint)}
    .pc-phdrop.on,.pc-phdrop:focus{border-color:var(--ink);outline:none}
    .pc-phmsg{font-weight:500;color:var(--ink)}
    .pc-captxt{display:flex;flex-direction:column;gap:2px;min-width:0}
    .pc-captxt b{font-weight:500;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pc-captxt span{font-size:12px;color:var(--ink-faint)}
    .pc-capprice{text-align:right;font-size:14px;color:var(--ink);white-space:nowrap}
    .pc-capprice small{display:block;font-size:11px;color:var(--ink-faint)}
    .pc-capprice .pc-capp{width:130px;text-align:right;padding:4px 8px;font-size:14px}
    .pc-addrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:start}
    .pc-addbtn .pc-foot{margin-top:10px}
    .pc-lastcars{display:flex;flex-direction:column;gap:8px}
    .pc-lastcar{display:flex;gap:10px;align-items:center;font-size:13px;min-width:0}
    .pc-lastcar img,.pc-lastcar .pc-capimg{width:56px;height:42px;object-fit:cover;flex:0 0 auto;background:var(--card2)}
    .pc-lastcar b{font-weight:500;color:var(--ink);display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}
    .pc-lastcar span{min-width:0}
    .pc-lastcar small{color:var(--ink-faint)}
    .pc-dupalert{border:1px solid var(--accent);padding:12px 14px;margin:0 0 20px}
    .pc-dupalert summary{cursor:pointer;color:var(--ink);list-style-position:inside}
    .pc-dupalert summary b{color:var(--accent);font-weight:700}
    .pc-dupalert summary span{color:var(--ink-faint);font-size:12px}
    .pc-dupalert .pc-duplist{margin-top:10px}
    .pc-modes{display:flex;gap:0;border-bottom:1px solid var(--line);margin:8px 0 18px}
    .pc-modes button{background:transparent;border:0;border-bottom:2px solid transparent;color:var(--ink-dim);font-family:var(--mono);font-size:12px;letter-spacing:.1em;text-transform:uppercase;padding:12px 16px 10px;cursor:pointer}
    .pc-modes button.on{color:var(--ink);border-bottom-color:var(--accent)}
    .pc-mgroup{margin:22px 0 0}
    .pc-mgh{font-family:var(--display);font-size:22px;font-weight:400;color:var(--ink);margin:0 0 10px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
    .pc-mgh span{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-faint)}
    .pc-mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
    .pc-mcard{display:flex;flex-direction:column;text-align:left;border:1px solid var(--line);background:var(--card,transparent);color:inherit;font:inherit;padding:0;cursor:pointer;overflow:hidden}
    .pc-mcard:hover{border-color:var(--ink-faint)}
    .pc-mcard:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .pc-mph{display:block;position:relative;overflow:hidden;aspect-ratio:16/10;background:var(--card2)}
    .pc-mph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
    .pc-mtx{display:flex;flex-direction:column;gap:3px;padding:10px 12px 12px}
    .pc-mtx b{font-weight:500;color:var(--ink);font-size:15px}
    .pc-mtx small{color:var(--ink-faint);font-size:12px}
    .pc-mprice{font-family:var(--display);font-size:18px;color:var(--ink);margin-top:2px}
    .pc-back{margin:0 0 12px}
    .pc-mhead{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:16px;align-items:center;margin:0 0 16px}
    .pc-mhead img{width:100%;aspect-ratio:16/10;height:auto;max-height:240px;object-fit:cover;display:block;background:var(--card2)}
    .pc-mhead .pc-path{margin:0}
    .pc-mtitle{font-family:var(--display);font-size:clamp(24px,3.4vw,34px);font-weight:400;margin:4px 0 0;color:var(--ink)}
    .pc-wins{margin-bottom:8px}
    .pc-wins .pc-chip.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
    .pc-mtxsel{height:30px;padding:0 8px;font-size:12px;max-width:180px}
    .pc-mstats{margin:12px 0 18px;max-width:560px}
    .pc-mstats th{color:var(--ink-dim);font-weight:400}
    .pc-mstats td{font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
    .pc-mstats small{font-weight:400;color:var(--ink-faint)}
    .pc-mtabs{display:flex;overflow-x:auto;gap:0;border-bottom:1px solid var(--line);margin:0 0 12px;-webkit-overflow-scrolling:touch}
    .pc-mtabs button{flex:0 0 auto;background:transparent;border:0;border-bottom:3px solid transparent;color:var(--ink-dim);font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;padding:10px 14px 8px;cursor:pointer}
    .pc-mtabs button.on{color:var(--accent);border-bottom-color:var(--accent)}
    .pc-hbars{display:flex;flex-direction:column;gap:8px;max-width:640px}
    .pc-hbar{display:grid;grid-template-columns:minmax(90px,30%) minmax(0,1fr) 32px;gap:10px;align-items:center;font-size:13px;color:var(--ink-dim)}
    .pc-hbar i{display:block;height:14px;background:var(--accent);border-radius:0 3px 3px 0}
    .pc-hbar b{color:var(--ink);font-weight:500;text-align:right;font-variant-numeric:tabular-nums}
    .pc-lcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;margin-top:8px}
    .pc-lcard{border:1px solid var(--line);background:var(--card,transparent);cursor:pointer;overflow:hidden}
    .pc-lcard:hover{border-color:var(--ink-faint)}
    .pc-lcard:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .pc-lph{position:relative;overflow:hidden;aspect-ratio:4/3;background:var(--card2)}
    .pc-lph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
    .pc-lloc,.pc-lnum{position:absolute;bottom:0;background:rgba(0,0,0,.62);color:#fff;font-size:12px;padding:5px 9px}
    .pc-lloc{left:0;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pc-lnum{right:0}
    .pc-lbody{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px}
    .pc-lbody h5{margin:0;font-family:var(--display);font-size:19px;font-weight:400;color:var(--ink);line-height:1.2}
    .pc-lmeta{margin:0;color:var(--ink-dim);font-size:13px}
    .pc-lrow{display:flex;justify-content:space-between;align-items:center;gap:10px}
    .pc-lst{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:4px 7px;border:1px solid var(--line);color:var(--ink-dim)}
    .pc-lst-venta{background:var(--ink);color:var(--bg);border-color:var(--ink)}
    .pc-lprice{font-family:var(--display);font-size:20px;font-weight:400;color:var(--ink)}
    .pc-lsrc{font-size:13px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pc-lrow small{color:var(--ink-faint);font-size:12px;white-space:nowrap}
    .pc-duplist{display:flex;flex-direction:column;border-top:1px solid var(--line)}
    .pc-duprow{display:grid;grid-template-columns:minmax(0,1fr) 28px minmax(0,1fr);gap:8px 12px;align-items:center;padding:10px 0;border:0;border-bottom:1px solid var(--line);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
    .pc-duprow:hover b{color:var(--accent)}
    .pc-duprow:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .pc-dupcar{display:flex;gap:10px;align-items:center;min-width:0;font-size:13px}
    .pc-dupcar img,.pc-dupcar .pc-capimg{width:72px;height:54px;object-fit:cover;flex:0 0 auto;background:var(--card2)}
    .pc-dupcar b{font-weight:500;color:var(--ink)}
    .pc-dupcar small,.pc-dupwhy{color:var(--ink-faint);font-size:12px}
    .pc-dupvs{font-family:var(--mono);color:var(--ink-faint);text-align:center}
    .pc-dupwhy{grid-column:1/-1}
    .pc-dupbox{border-top:1px solid var(--accent);padding-top:12px}
    .pc-dupline{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:6px 0;font-size:13px}
    .pc-dupline small{color:var(--ink-faint)}
    .pc-mergebox summary{cursor:pointer;margin-bottom:0}
    .pc-mergebox .pc-dupline{border-top:1px solid var(--line);padding:8px 0}
    .pc-mergebtns{display:flex;gap:6px;flex:0 0 auto}
    .pc-pair{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:12px 0}
    .pc-pairside{min-width:0}
    .pc-pairphotos{display:flex;gap:6px;overflow-x:auto;scroll-snap-type:x mandatory;margin-bottom:8px}
    .pc-pairphotos img{height:min(30vh,240px);width:auto;max-width:92%;object-fit:cover;scroll-snap-align:start;flex:0 0 auto;background:var(--card2)}
    .pc-pairtbl td{width:38%}
    .pc-diff td{color:var(--bad,#c0392b)}
    .pc-dot.stale{fill:var(--bg2,var(--bg));stroke:var(--ink-faint);stroke-width:1.5}
    .pc-trend{fill:none;stroke:var(--accent);stroke-width:1.5;stroke-dasharray:6 4}
    .pc-band{fill:var(--accent);opacity:.09}
    .pc-out{fill:var(--ink-dim)}
    .pc-key.stale{background:transparent;border:1.5px solid var(--ink-faint);margin-left:10px}
    .pc-key.trend{width:18px;height:0;border-radius:0;border-top:2px dashed var(--accent);background:transparent;margin-left:10px}
    .pc-axis{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 10px;font-size:12px;color:var(--ink-faint)}
    .pc-charttools{margin:14px 0 2px;padding-top:10px;border-top:1px solid var(--line)}
    .pc-chiplab{font-family:var(--mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-faint);margin-right:2px}
    .pc-sep{margin-left:12px}
    .pc-chip.pc-more{border-style:dashed;color:var(--ink-faint)}
    .pc-chips{align-items:center}
    .pc-out{cursor:pointer}
    @media (max-width:720px){
      .pc-pair,.pc-addrow{grid-template-columns:1fr}
      .pc-mgrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .pc-cfrow{grid-template-columns:84px minmax(0,1fr);gap:10px}
      .pc-mtx{padding:8px 10px 10px}
      .pc-mtx b{font-size:14px}
      .pc-mprice{font-size:16px}
      .pc-mhead{grid-template-columns:1fr;gap:10px}
      .pc-lcards{grid-template-columns:1fr}
      .pc-hbar{grid-template-columns:minmax(80px,38%) minmax(0,1fr) 28px}
      .pc-wins{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}
      .pc-wins .pc-chip{flex:0 0 auto}
      .pc-mchart .pc-chart text{font-size:12px}
      .pc-duprow{grid-template-columns:1fr}
      .pc-dupvs{text-align:left}
      .pc-split,.pc-formgrid,.pc-tiles{grid-template-columns:1fr}
      .pc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
      .pc-filters select.ctrl{max-width:none;flex:1 1 45%}
      .pc-ficha{grid-template-columns:1fr;gap:18px}
    }`;
    document.head.appendChild(st);
  }
})();
