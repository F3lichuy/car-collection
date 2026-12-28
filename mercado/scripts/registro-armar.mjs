// Arma el registro de coches (registro/*.json) con lo que bajó registro-bajar.sh.
// Fuentes abiertas: Wikidata (CC0) y DBpedia (datos de Wikipedia, CC BY-SA). Fotos: Wikimedia Commons, cada una con liga a su autor y licencia.
//   node scripts/registro-armar.mjs <carpeta con los .tsv> [archivo con fotos que ya no existen]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
const D = process.argv[2], RAIZ = new URL('../../', import.meta.url).pathname, HOY = new Date().getUTCFullYear();
const ctx = vm.createContext({ URL }); vm.runInContext(readFileSync(RAIZ + 'js/reglas.js', 'utf8') + ';globalThis.R={marcaOficial,reglaNorm,MARCAS_CATALOGO,MARCA_ALIAS}', ctx); const { marcaOficial, reglaNorm, MARCAS_CATALOGO, MARCA_ALIAS } = ctx.R;
const val = s => { if (s === undefined) return ''; s = s.trim(); if (s[0] === '<') return s.slice(1, -1); const m = s.match(/^"([\s\S]*)"(?:@[\w-]+|\^\^<[^>]+>)?$/); return (m ? m[1] : s).replace(/\\u([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\"/g, '"').replace(/\\[nt]/g, ' ').trim(); };
const tsv = f => readFileSync(`${D}/${f}.tsv`, 'utf8').split('\n').filter(l => l && l[0] !== '?').map(l => l.split('\t').map(val));
const q = u => u.replace('http://www.wikidata.org/entity/', ''), r = u => u.replace('http://dbpedia.org/resource/', '');
const junta = (f, k, v = x => x[1]) => { const m = new Map(); for (const x of tsv(f)) { const a = k(x[0]), b = v(x); if (!b) continue; if (!m.has(a)) m.set(a, []); m.get(a).push(b); } return m; };
const anios = t => [...String(t).matchAll(/\b(1[89]\d\d|20[0-3]\d)\b/g)].map(m => +m[1]).filter(y => y >= 1885 && y <= HOY + 2);

// ---------- Wikidata ----------
const W = { tipo: junta('tipo', q, x => q(x[1])), en: junta('en', q), mul: junta('mul', q), foto: junta('foto', q), marca: junta('marca', q, x => q(x[1])), fab: junta('fab', q, x => q(x[1])), ini: junta('ini', q, x => anios(x[2])[0]), fin: junta('fin', q, x => anios(x[2])[0]), desc: junta('desc', q), fama: junta('fama', q), marcas: junta('marcas', q), dis: junta('dis', q) };
// ---------- DBpedia ----------
const B = {}; for (const k of ['nombre', 'fname', 'ini', 'fin', 'fab', 'mod', 'prod', 'marca', 'motor', 'carr', 'clase', 'thumb', 'wd', 'img', 'dis', 'caja', 'aka', 'var', 'cil', 'conf']) B[k] = junta('db_' + k, r);

// ---------- marca ----------
const bonito = u => decodeURIComponent(String(u).replace(/^http:\/\/dbpedia\.org\/resource\//, '')).replace(/_/g, ' ').replace(/ \(.*\)$/, '');
const corta = t => bonito(t).replace(/,? (Motor Company|Motor Car Company|Motor Corporation|Motors? Limited|Motors Corporation|Automobile Company|Automobiles? S\.?A\.?|Car Company|Cars|Company|Corporation|Corp\.?|Limited|Ltd\.?|GmbH|AG|S\.p\.A\.|Inc\.?|Group|plc|Co\.?)$/i, '').replace(/^(Automobili|Officine|Automobiles) /, '').trim();
const conocidas = [...new Set([...MARCAS_CATALOGO, ...Object.keys(MARCA_ALIAS)])].map(m => [reglaNorm(m), marcaOficial(m) || m]).sort((a, b) => b[0].length - a[0].length);
const cuentaMarca = new Map(); for (const l of [...W.marca.values(), ...W.fab.values()]) for (const b of l) cuentaMarca.set(b, (cuentaMarca.get(b) || 0) + 1);
const otras = new Map(); for (const [b, n] of cuentaMarca) for (const l of W.marcas.get(b) || []) { const c = corta(l), k = reglaNorm(c); if (n >= 1 && k.length > 1 && !otras.has(k)) otras.set(k, c); }
const todas = [...conocidas, ...[...otras].filter(([k]) => !conocidas.some(c => c[0] === k)).sort((a, b) => b[0].length - a[0].length)];
const porPrimera = new Map(); for (const t of todas) { const p = t[0].split(' ')[0]; if (!porPrimera.has(p)) porPrimera.set(p, []); porPrimera.get(p).push(t); } for (const l of porPrimera.values()) l.sort((a, b) => b[0].length - a[0].length);
// "BMW M3 (E36)" → ["BMW","M3 (E36)"]
function parte(nombre) {
  const n = reglaNorm(nombre), l = porPrimera.get(n.split(' ')[0]) || [];
  for (const [k, m] of l) if (n === k || n.startsWith(k + ' ')) { let i = 0, vistos = ''; const w = nombre.split(/(\s+|-)/); while (i < w.length && reglaNorm(vistos).length < k.length) vistos += w[i++]; if (reglaNorm(vistos) !== k) continue; return [m, w.slice(i).join('').replace(/^[\s-]+/, '')]; }
  return null;
}
const marcaDe = l => { for (const x of l || []) { const c = corta(x), o = marcaOficial(c); if (o) return o; } const c = l && l[0] && corta(l[0]); return c && c.length < 40 ? c : ''; };

// ---------- limpieza ----------
const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, '1st': 1, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5, '6th': 6 };
const ordinal = s => s.replace(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|1st|2nd|3rd|4th|5th|6th)[- ]generation\b/gi, (m, o) => ORD[o.toLowerCase()] + '.ª generación').replace(/\bgeneration (\d+)\b/gi, '$1.ª generación');
const limpia = s => ordinal(String(s).replace(/<[^>]+>/g, ' ').replace(/'{2,}/g, '').replace(/\((automobile|car|auto|vehicle|automóvil|concept car|racing car|race car|model|vehículo)\)/gi, '').replace(/\s+/g, ' ').trim());
const NOCARRO = /\b(motorcycle|motorbike|moped|scooter|bus|buses|coach|minibus|midibus|trolleybus|tractor|lorry|semi-trailer|heavy (duty )?truck|medium[- ]duty|heavy truck|fire (engine|truck)|tram|locomotive|tank|armou?red|military (vehicle|truck)|bicycle|tricycle|rickshaw|forklift|snowmobile|aircraft|engine family|car platform|automobile platform|lunar|rover used|hovercraft|submarine|toy|video game|go-kart|kart|ambulance|excavator|trailer|motorhome|minelayer|half-track|amphibious assault|transmission|powertrain|gearbox|hydramatic|drivetrain)\b| platform$/i;
// quienes hacen autobuses, camiones pesados o piezas, no coches
const NOMARCA = /\b(bus(es)?|autobus|trucks?|coachbuilders|coachcraft|agricultural|tractors?|transmission|seiki|dennis|plaxton|wrightbus|optare)\b|^(various|unknown|kenworth|peterbilt|freightliner|mack|scania|neoplan|ikarus|setra|prevost|irizar|higer|king long|yutong|western star|belaz|kraz|maz|kamaz|jelcz|oshkosh|caterpillar|allis-chalmers|rosenbauer|leyland bus|liaz|karosa|mcv bus and coach|volvo buses|bedford vehicles|volvo trucks|northern counties|14\. oktobar|autosan|solaris|tedom|crown coach|blue bird|thomas|wayne|van hool|vdl.*|walter alexander.*|marshall bus|duple.*|salvador caetano|212)$|https?:/i;
const NOFOTO = /\.(svg|pdf|ogg|ogv|webm|gif|tiff?|djvu|stl)$|logo|emblem|badge|wordmark|\bmap\b|drawing|blueprint|diagram|dashboard|interior|engine[ _]bay|\bmotor\b|brochure|\blogotipo\b|advert|(^|[\s_])(engine|ad)[\s_.]/i;
const muertas = new Set(process.argv[3] && existsSync(process.argv[3]) ? readFileSync(process.argv[3], 'utf8').split('\n').filter(Boolean) : []);
const archivo = u => { let f = String(u).replace(/^.*Special:FilePath\//, '').replace(/\?.*$/, ''); try { f = decodeURIComponent(f); } catch { } f = f.replace(/^(File|Image):/i, '').replace(/ /g, '_').trim(); return f && /\.(jpe?g|png|webp)$/i.test(f) && !NOFOTO.test(f.replace(/_/g, ' ')) ? f[0].toUpperCase() + f.slice(1) : ''; };
const CARR = [['Coupé', /coup[eé]|berlinetta|fastback/i], ['Convertible', /convertible|cabriolet|roadster|spyder|spider|targa|drophead|torpedo|barchetta|speedster/i], ['Sedán', /sedan|saloon|limousine|berlina/i], ['Hatchback', /hatchback|liftback/i], ['Vagoneta', /wagon|estate|shooting|kombi|touring/i], ['SUV', /suv|sport utility|crossover|off-road/i], ['Pickup', /pick-?up|utility|ute\b/i], ['Van', /van\b|mpv|multi-purpose/i]];
const buenMotor = m => /\d(\.\d+)?\s?(L|cc|litre|liter)\b|\bV\d{1,2}\b|\b[IL]\d\b|flat|boxer|electric|rotary|straight|inline|W\d{2}/i.test(m) && !/^\d+$/.test(m);
const motorDe = l => [...new Set((l || []).map(m => m.replace(/\(petrol\)|petrol:|gasoline|\bpetrol\b/gi, '').replace(/[{}[\]|*]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s:,–-]+|[\s:,–-]+$/g, '')).filter(m => m.length > 2 && m.length < 60 && buenMotor(m)))].sort((a, b) => /\d\.\d/.test(b) - /\d\.\d/.test(a) || a.length - b.length).slice(0, 2).join(' · ');
// cilindrada y configuración de la ficha propia: "3.2 L I6", "1.6–3.0 L"
const NUM = { single: 1, twin: 2, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, twelve: 12, sixteen: 16 };
const confi = v => { v = String(v).toLowerCase(); let m = v.match(/^(straight|inline|flat|boxer)[- ]?(\w+)$/); if (m && NUM[m[2]]) return (/^(flat|boxer)$/.test(m[1]) ? 'H' : 'I') + NUM[m[2]]; m = v.match(/^([ivwhl])(\d{1,2})$/); return m ? (m[1] === 'l' ? 'I' : m[1].toUpperCase()) + m[2] : ''; };
const fichaMotor = x => { const c = [...new Set((B.cil.get(x) || []).map(v => Math.round(+v * 1e4) / 10).filter(v => v >= .3 && v <= 20))].sort((a, b) => a - b), k = [...new Set((B.conf.get(x) || []).map(confi).filter(Boolean))];
  if (!k.length && c.some(v => v > 7)) return '';   // sin configuración, una cifra tan grande suele ser otra cosa
  const l = c.length ? (c.length > 2 ? c[0].toFixed(1) + '–' + c.at(-1).toFixed(1) : c.map(v => v.toFixed(1)).join(' / ')) + ' L' : ''; return [l, k.length <= 3 ? k.join(' / ') : ''].filter(Boolean).join(' '); };
const persona = l => [...new Set((l || []).map(x => x.startsWith('http') ? bonito(x) : x).map(x => x.replace(/\(.*?\)|:.*$/g, '').replace(/ (at|of|under|for|from|with|by) .*$/, '').trim()).filter(x => /^[A-ZÁÉÍÓÚÖÜŠČ][^\d,;]{4,34}$/.test(x) && / /.test(x)))].slice(0, 2).join(', ');

// la foto de un Buick no sirve para un Packard: si el archivo nombra otra marca y ni la suya ni su modelo, no es
const grandes = conocidas.filter(([k]) => k.length >= 4 && !/^(mini|seat|smart|lister|ultima|nota|mega|noble|saturn|spirit|martin)$/.test(k));
const deOtra = (f, marca, n) => { const t = ' ' + reglaNorm(f.replace(/_/g, ' ')) + ' ', tiene = k => k && t.includes(' ' + k + ' '); if (tiene(reglaNorm(marca)) || tiene(reglaNorm(marca).split(' ')[0]) || reglaNorm(n).split(' ').some(w => w.length > 1 && t.includes(w))) return false; return grandes.some(([k, m]) => m !== marca && tiene(k)); };
const out = []; let fuera = { marca: 0, nocarro: 0, foto: 0, nombre: 0 };
function mete({ nombre, marcas, foto, desde, hasta, tipo, fama, motor, cil, carr, dis, desc, clase }) {
  nombre = limpia(nombre); const texto = nombre + ' ' + (desc || []).join(' ') + ' ' + (clase || []).map(bonito).join(' ');
  if (!nombre || nombre.length > 70 || /^Q\d+$/.test(nombre) || /^(list|template)\b/i.test(nombre)) { fuera.nombre++; return; }
  if ((NOCARRO.test(texto) && !/pickup|racing|sports car|concept/i.test(texto)) || (clase || []).some(c => /^(truck|bus|tractor)$/i.test(bonito(c))) || /collection|kept at|museum/i.test((desc || []).join(' '))) { fuera.nocarro++; return; }
  const p = parte(nombre); let marca = p ? p[0] : marcaDe(marcas), n = p ? p[1] : nombre;
  if (p && !n) n = nombre;
  marca = marca.replace(/\s*&$/, '').replace(/^Mahindra & Mahindra$/, 'Mahindra');
  if (NOMARCA.test(marca) || (marca === 'Volvo' && /^B\d+[A-Z]*$/.test(n))) { fuera.nocarro++; return; }
  // "Mahindra / Mahindra Maxximo", "GM / GM EV1": la marca no va dos veces
  if (!p && n.includes(' ') && reglaNorm(n).split(' ')[0] === reglaNorm(marca).split(' ')[0]) n = n.replace(/^\S+\s+/, '');
  if (!marca) { fuera.marca++; return; }
  n = n.replace(/\s*\(([^()]{1,24})\)/g, ' $1').replace(/\s+/g, ' ').trim(); if (!n || reglaNorm(n) === reglaNorm(marca)) { fuera.nombre++; return; }
  const f = (foto || []).map(archivo).find(x => x && !muertas.has(x) && enCommons.has(x) && !deOtra(x, marca, n));
  if (!f) { fuera.foto++; return; }
  if (desde && hasta && hasta < desde) hasta = 0;
  const t = (tipo || []).includes('Q850270') || ((clase || []).length && clase.every(c => /concept/i.test(bonito(c)))) ? 'c' : (tipo || []).some(x => x === 'Q90834785' || x === 'Q673687') || (clase || []).some(c => /racing|formula|race car|prototype|group [abc]\b/i.test(bonito(c))) ? 'r' : '';
  out.push({ marca, n, f, a: desde || 0, z: hasta || 0, t, fama: fama || 0, m: motorDe(motor) || cil || '', c: CARR.filter(([, re]) => (carr || []).some(x => re.test(bonito(x)))).map(x => x[0]).slice(0, 3), d: persona(dis) });
}
const min = l => l && l.length ? Math.min(...l) : 0, max = l => l && l.length ? Math.max(...l) : 0;
// fotos que sí están en Commons: las de Wikidata y las que DBpedia pudo reducir. Un nombre suelto en una ficha puede no existir
const enCommons = new Set([...W.foto.values(), ...B.thumb.values()].flat().map(archivo));
const usadas = new Set();
const ids = new Set(); for (const k of ['nombre', 'fname', 'ini', 'img', 'thumb', 'prod', 'motor']) for (const x of B[k].keys()) ids.add(x);
const presente = x => [...(B.prod.get(x) || []), ...(B.mod.get(x) || [])].some(t => /present|current/i.test(t));
const anio = x => { const s = [...(B.ini.get(x) || []).flatMap(anios)], m = (B.mod.get(x) || []).flatMap(anios), p = (B.prod.get(x) || []).flatMap(anios), e = (B.fin.get(x) || []).flatMap(anios); const a = min(s.length ? s : p.length ? p : m); return [a, presente(x) ? 9999 : max(e.length ? e : p.length > 1 || m.length > 1 ? [...p, ...m] : [])]; };
// artículo sin años propios ("Porsche Panamera"): los de sus generaciones
const hijos = new Map(); for (const x of ids) { const [p, ...s] = x.split('__'); if (s.length) { if (!hijos.has(p)) hijos.set(p, []); hijos.get(p).push(anio(x)); } }

for (const x of ids) {
  const [padre, ...sub] = x.split('__'), esSub = sub.length > 0, Q = (B.wd.get(x) || []).map(q)[0], Qp = esSub ? (B.wd.get(padre) || []).map(q)[0] : Q;
  const base = (B.nombre.get(padre) || [bonito(padre)])[0]; let nombre = (esSub ? B.fname.get(x) : B.nombre.get(x) || B.fname.get(x))?.[0] || bonito(x);
  if (esSub) { const corto = limpia(base).replace(/ \(.*\)$/, ''), pp = parte(corto), mod = reglaNorm(pp ? pp[1] : corto), nn = reglaNorm(limpia(nombre)); if (mod && !(' ' + nn + ' ').includes(' ' + mod + ' ')) nombre = corto + ' ' + nombre; }
  let [a, z] = anio(x); if (Q) { a ||= min(W.ini.get(Q)); z ||= max(W.fin.get(Q)); usadas.add(Q); }
  if (!esSub && !a && hijos.has(x)) { const h = hijos.get(x).filter(y => y[0]); if (h.length) { a = min(h.map(y => y[0])); z = h.every(y => y[1]) ? max(h.map(y => y[1])) : 0; } }
  // foto: la de su propia ficha; la de Wikidata para el artículo. Una generación sin foto propia no toma la de otra.
  const foto = esSub ? B.img.get(x) : [...(W.foto.get(Q) || []), ...(B.thumb.get(x) || []), ...(B.img.get(x) || [])];
  mete({ nombre, marcas: [...(W.marca.get(Qp) || []).flatMap(b => W.marcas.get(b) || []), ...(B.fab.get(x) || B.fab.get(padre) || []), ...(B.marca.get(x) || []), ...(W.fab.get(Qp) || []).flatMap(b => W.marcas.get(b) || [])], foto, desde: a, hasta: z, tipo: W.tipo.get(Qp), fama: +(W.fama.get(Qp)?.[0] || 0) * (esSub ? .7 : 1), motor: B.motor.get(x), cil: fichaMotor(x), carr: B.carr.get(x), dis: [...(B.dis.get(x) || []), ...(Q && W.dis.get(Q) || [])], desc: W.desc.get(Qp), clase: B.clase.get(x) || (esSub ? B.clase.get(padre) : []) });
}
for (const [Q, tipo] of W.tipo) {
  if (usadas.has(Q)) continue; const nombre = W.en.get(Q)?.[0] || W.mul.get(Q)?.[0]; if (!nombre) { fuera.nombre++; continue; }
  const enNombre = anios(nombre), enDesc = anios((W.desc.get(Q) || []).join(' '));
  mete({ nombre, marcas: [...(W.marca.get(Q) || []), ...(W.fab.get(Q) || [])].flatMap(b => W.marcas.get(b) || []), foto: W.foto.get(Q), desde: min(W.ini.get(Q)) || min(enNombre) || min(enDesc), hasta: max(W.fin.get(Q)) || (enDesc.length > 1 ? max(enDesc) : 0), tipo, fama: +(W.fama.get(Q)?.[0] || 0), dis: W.dis.get(Q), desc: W.desc.get(Q) });
}
// repetidos: misma marca y nombre (se queda el más completo y se rellenan huecos)
const peso = o => (o.a ? 3 : 0) + (o.z ? 1 : 0) + (o.m ? 2 : 0) + o.c.length + (o.d ? 1 : 0), U = new Map();
for (const o of out) { const k = reglaNorm(o.marca) + '|' + reglaNorm(o.n).replace(/ /g, ''), y = U.get(k); if (!y) { U.set(k, o); continue; } if (y.a && o.a && Math.abs(y.a - o.a) > 6) { const k2 = k + o.a; if (!U.has(k2)) { U.set(k2, o); continue; } } const [g, p] = peso(o) > peso(y) ? [o, y] : [y, o]; U.set(k, { ...g, a: g.a || p.a, z: g.z || p.z, m: g.m || p.m, c: g.c.length ? g.c : p.c, d: g.d || p.d, fama: Math.max(g.fama, p.fama) }); }
// la misma marca con apellido ("MG Motor", "Seres Auto") se junta con la corta si existe
const nombres = new Map(); for (const o of U.values()) nombres.set(reglaNorm(o.marca), (nombres.get(reglaNorm(o.marca)) || 0) + 1);
for (const o of U.values()) { const c = o.marca.replace(/\s+(Motors?|Autos?|Automobiles?|Automotive|Engineering|Cars?|Vehicles|Car and Engineering|Lagonda|Sport|Racing|Programme|Performance Vehicles)$/i, ''); if (c !== o.marca && nombres.has(reglaNorm(c))) o.marca = marcaOficial(c) || c; }
// años que faltan: los de la base de generaciones de la página
const gx = vm.createContext({ URL }); vm.runInContext(['reglas', 'autos', 'generaciones', 'clasificador'].map(f => readFileSync(`${RAIZ}js/${f}.js`, 'utf8')).join('\n') + ';globalThis.clasificar=clasificar', gx);
const V = new Map(); for (const o of U.values()) { const k = reglaNorm(o.marca) + '|' + reglaNorm(o.n).replace(/ /g, '') + '|' + (o.a || ''); if (!V.has(k) || peso(o) > peso(V.get(k))) V.set(k, o); }
const L = [...V.values()]; for (const o of L) if (!o.a || (o.a === o.z && !o.t)) { const g = gx.clasificar({ brand: o.marca, name: o.n }); if (g && g.gen && g.certeza === 'alta') { o.a = g.gen.desde; o.z = g.gen.hasta; } else if (g && !g.gen && !o.t && reglaNorm(g.nombre) === reglaNorm(o.n) && g.opciones.some(x => x.desde)) { o.a = Math.min(...g.opciones.map(x => x.desde).filter(Boolean)); o.z = g.opciones.length < 6 ? Math.max(...g.opciones.map(x => x.hasta || 0)) : 0; } else if (o.a && !o.t) o.z = 0; }   // "2004–2004" en un auto de calle suele ser un dato a medias: solo se dice desde cuándo
// "2.ª generación" con el año de la 1.ª: el dato es del modelo entero, no de esa generación; mejor sin año
const orden = n => n.match(/^(.*?) (\d+)\.ª generación$/), primeras = new Map(); for (const o of L) { const g = orden(o.n); if (g && g[2] === '1' && o.a) primeras.set(o.marca + g[1], o.a); }
for (const o of L) { const g = orden(o.n); if (g && +g[2] > 1 && o.a && o.a <= (primeras.get(o.marca + g[1]) || 0)) { o.a = 0; o.z = 0; } }
// ---------- salida ----------
// marcas con un solo coche sí entran; el archivo de cada marca se baja solo al abrirla. Fila: [nombre, foto, desde, hasta(9999=hoy), tipo, motor, carrocerías, diseño]
const md = f => { const h = createHash('md5').update(f).digest('hex'); return h.slice(0, 2); };
const S = RAIZ + 'registro/'; mkdirSync(S + 'm', { recursive: true }); for (const f of readdirSync(S + 'm')) unlinkSync(S + 'm/' + f);
const G = new Map(); for (const o of L) { if (!G.has(o.marca)) G.set(o.marca, []); G.get(o.marca).push(o); }
const slug = m => reglaNorm(m).replace(/ /g, '-') || 'x' + md(m), vistos = new Map(); const indice = [];
for (const [m, l] of [...G].sort((a, b) => a[0].localeCompare(b[0], 'es'))) {
  l.sort((a, b) => b.fama - a.fama || a.a - b.a); let s = slug(m); while (vistos.has(s)) s += '-2'; vistos.set(s, 1);
  const fila = o => { const x = [o.n, md(o.f) + '/' + o.f, o.a, o.z, o.t, o.m, o.c.join(','), o.d]; while (x.length > 2 && !x.at(-1)) x.pop(); return x; };
  writeFileSync(`${S}m/${s}.json`, JSON.stringify(l.map(fila))); const an = l.map(o => o.a).filter(Boolean);
  indice.push([m, s, l.length, an.length ? Math.min(...an) : 0, md(l[0].f) + '/' + l[0].f, Math.round(l.slice(0, 5).reduce((t, o) => t + o.fama, 0))]);
}
writeFileSync(S + 'indice.json', JSON.stringify({ hecho: new Date().toISOString().slice(0, 10), total: L.length, marcas: indice }));
// para buscar entre todas: una línea por coche
writeFileSync(S + 'buscar.json', JSON.stringify(indice.map(([, s]) => JSON.parse(readFileSync(`${S}m/${s}.json`, 'utf8')).map(x => x[4] ? [x[0], x[2] || 0, x[3] || 0, x[4]] : [x[0], x[2] || 0, x[3] || 0]))));
console.log('entran', L.length, 'marcas', G.size, 'con año', L.filter(o => o.a).length, 'con motor', L.filter(o => o.m).length, 'prototipos', L.filter(o => o.t === 'c').length, 'carreras', L.filter(o => o.t === 'r').length, 'fuera', JSON.stringify(fuera));
