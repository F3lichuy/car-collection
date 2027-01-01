#!/usr/bin/env node
// Renderiza un episodio (episodios/*.json) a MP4.
//
//   node render.mjs episodios/alfa-giulia.json                     vertical 1080x1920 (Reels/TikTok)
//   node render.mjs episodios/alfa-giulia.json --formato horizontal  1920x1080 (YouTube)
//   node render.mjs episodios/alfa-giulia.json --borrador           mitad de tamaño y 15 fps, para revisar rápido
//   node render.mjs episodios/alfa-giulia.json --miniaturas         una imagen con un cuadro de cada toma
//   node render.mjs episodios/alfa-giulia.json --toma 5             solo la toma 5
//   node render.mjs episodios/alfa-giulia.json --voz voz.m4a        acomoda las tomas a tu grabación
//   node render.mjs episodios/alfa-giulia.json --musica pista.mp3   música de fondo (baja sola bajo la voz)
//   node render.mjs episodios/alfa-giulia.json --voz v.m4a --solo-audio salida/video.mp4   rehace solo el audio
//   node render.mjs episodios/alfa-giulia.json --solo-guion         solo escribe el guion, subtítulos y descripción
//
// Otras opciones: --fps 30, --hilos 2, --silencio 0.55 (pausa mínima entre tomas en la voz, en segundos).

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // require respeta NODE_PATH (Playwright global)

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..");            // el servidor sirve el repo completo (para usar models/)
const SALIDA = path.join(AQUI, "salida");

// ---------- opciones ----------
const args = process.argv.slice(2);
const opt = { formato: "vertical", fps: 30, hilos: 2, silencio: 0.55 };
let archivo = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith("--")) { archivo = a; continue; }
  const k = a.slice(2);
  if (["borrador", "miniaturas", "solo-guion", "rapido", "normal"].includes(k)) opt[k] = true;
  else opt[k] = args[++i];
}
if (!archivo) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 15).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(1); }
opt.fps = Number(opt.fps); opt.hilos = Math.max(1, Number(opt.hilos));
if (opt.borrador) opt.fps = 15;

const rutaEp = path.resolve(archivo);
const dirEp = path.dirname(rutaEp);
const nombre = path.basename(rutaEp, ".json");
const ep = JSON.parse(fs.readFileSync(rutaEp, "utf8"));
if (opt.normal) for (const c of Object.values(ep.coches || {})) if (!c.siempreAncho) delete c.ancho; // --normal: sin salpicaderas anchas
const url = (abs) => "/" + path.relative(RAIZ, abs).split(path.sep).map(encodeURIComponent).join("/");
fs.mkdirSync(SALIDA, { recursive: true });

// ---------- coches y créditos ----------
const creditos = [];
for (const [id, c] of Object.entries(ep.coches)) {
  const abs = path.resolve(dirEp, c.modelo);
  if (!fs.existsSync(abs)) { if (opt["solo-guion"]) { console.warn(`⚠ Falta el modelo de '${id}': ${path.relative(RAIZ, abs)}`); continue; } throw new Error(`No encuentro el modelo de '${id}': ${abs}\nDescárgalo (.glb) y ponlo en esa ruta.`); }
  c.modelo = url(abs);
  try { // el crédito viene dentro del .glb (Sketchfab lo pone en asset.extras)
    const b = fs.readFileSync(abs), largo = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + largo).toString());
    const x = j.asset?.extras;
    if (x?.title) { const cr = `Modelo 3D: "${x.title}" por ${String(x.author).replace(/\s*\(.*\)/, "")} (${x.license?.split(" ")[0] || "ver licencia"}) ${x.source || ""}`.trim(); if (!creditos.includes(cr)) creditos.push(cr); }
  } catch {}
}
ep.cocheDefault = ep.cocheDefault || Object.keys(ep.coches)[0];
ep.base = url(dirEp) + "/";
for (const t of ep.tomas) if (t.foto && !fs.existsSync(path.resolve(dirEp, t.foto))) { console.warn(`⚠ Falta la foto ${t.foto} (toma "${t.titulo || t.texto?.slice(0, 30) || t.tipo}"): sale un recuadro gris.`); t.fotoFalta = t.foto; delete t.foto; }
for (const t of ep.tomas) for (const f of t.fotos || []) {
  if (!fs.existsSync(path.resolve(dirEp, f.src))) throw new Error(`No encuentro la foto ${f.src} (toma "${t.texto?.slice(0, 40)}")`);
  const d = ep.fotosReales?.[path.basename(f.src, ".jpg")];
  if (d) { f.credito ??= ["Foto: " + d.autor, d.licencia].filter(Boolean).join(" · "); const c = `Foto: "${d.titulo}" por ${d.autor}${d.licencia ? ` (${d.licencia})` : ""} ${d.pagina || ""}`.trim(); if (!creditos.includes(c)) creditos.push(c); }
}
for (const f of ep.creditosFotos || []) creditos.push("Foto: " + f);

// ---------- tiempos ----------
const palabrasDe = (s) => String(s || "").trim().split(/\s+/).filter(Boolean);
const PPS = ep.palabrasPorSegundo || 2.6;   // ritmo de lectura para calcular tiempos sin voz
for (const t of ep.tomas) {
  const n = palabrasDe(t.texto).length;
  t._durTexto = n ? n / PPS + 0.5 : 0;
  t.duracion = Math.max(t.duracion || 0, t._durTexto, t.texto ? 0 : 2.5);
}

let segmentosVoz = null, vozCorrida = false;
if (opt.voz) {
  const voz = path.resolve(opt.voz);
  const total = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voz]).toString());
  // si la voz la armó audio/montar_voz.py, ya trae el tramo exacto de cada toma; si no, se parte por silencios
  const tramos = voz + ".tramos.json";
  let segs = [];
  let corrida = false;
  if (fs.existsSync(tramos)) { const j = JSON.parse(fs.readFileSync(tramos, "utf8")); corrida = !!j.corrida; segs = j.tramos || j; }
  else {
    const err = spawnSync("ffmpeg", ["-hide_banner", "-i", voz, "-af", `silencedetect=noise=${opt.ruido || "-35dB"}:d=${opt.silencio}`, "-f", "null", "-"]).stderr.toString();
    const sil = [...err.matchAll(/silence_(start|end): ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]);
    let ini = 0;
    for (const [k, v] of sil) { if (k === "start") { if (v - ini > 0.2) segs.push([ini, v]); } else ini = v; }
    if (total - ini > 0.2) segs.push([ini, total]);
  }
  const conTexto = ep.tomas.filter((t) => t.texto);
  if (segs.length !== conTexto.length) {
    console.error(`\nLa voz tiene ${segs.length} partes separadas por pausas y el guion tiene ${conTexto.length} tomas con texto.`);
    console.error(`Graba cada toma con una pausa de ~1 segundo entre una y otra, o ajusta --silencio (ahora ${opt.silencio}).`);
    segs.forEach((s, i) => console.error(`  parte ${i + 1}: ${s[0].toFixed(2)}–${s[1].toFixed(2)} s   ${conTexto[i] ? "→ " + conTexto[i].texto.slice(0, 50) : "(sobra)"}`));
    process.exit(2);
  }
  conTexto.forEach((t, i) => { t._voz = segs[i]; t.duracion = Math.max(t.duracionMinima || 0, segs[i][1] - segs[i][0] + 0.45 + (t.pausa || 0)); });
  // narración corrida (audio/narrador.py): las tomas cambian donde empieza cada frase y la voz suena sin cortes
  if (corrida) conTexto.forEach((t, i) => { if (segs[i + 1]) t.duracion = segs[i + 1][0] - segs[i][0] + (t.pausa || 0); });
  vozCorrida = corrida && conTexto.every((t, i) => t === ep.tomas[i] && !t.pausa);
  // "en" con palabras: fotos, anios y luego pueden empezar en una palabra de la voz (p. ej. "en": ["2600", "Esta"])
  const pelar = (w) => String(w).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  for (const t of conTexto) {
    const seg = (x, antes) => { if (typeof x !== "string") return null; const k = palabrasDe(t.texto).findIndex((w) => pelar(w) === pelar(x)); if (k < 0) { console.error(`No encontré la palabra "${x}" en: ${t.texto}`); process.exit(2); } return Math.max(0, 0.15 + t._voz[3][k] - antes); };
    for (const f of t.fotos || []) if (f.en) f.en = f.en.map((x) => { const q = seg(x, 0.1); return q == null ? x : q / t.duracion; });
    if (typeof t.luego?.en === "string") t.luego.en = seg(t.luego.en, 0.1) / t.duracion;
    for (const a of [...(t.anios || []), ...(t.chequeo?.filas || []), ...(t.chequeo?.fin ? [t.chequeo.fin] : []), ...(t.comparativa?.filas || [])]) { const q = seg(a.en, 0.05); if (q != null) a.en = q; }
  }
  segmentosVoz = voz;
}

let reloj = 0;
ep.palabras = [];
ep.tomas.forEach((t, i) => {
  t.inicio = reloj; reloj += t.duracion;
  const ws = palabrasDe(t.texto);
  if (!ws.length) return;
  const a = t.inicio + (t._voz ? 0.15 : 0.2), b = t._voz ? a + (t._voz[1] - t._voz[0]) : t.inicio + t.duracion - 0.3;
  const pesos = ws.map((w) => w.length + 2 + (/[.,;:]$/.test(w) ? 3 : 0)), suma = pesos.reduce((x, y) => x + y, 0);
  let c = a;
  if (t._voz?.[3]?.length === ws.length + 1) { const q = t._voz[3]; ws.forEach((w, k) => ep.palabras.push({ w, t0: t.inicio + 0.15 + q[k], t1: t.inicio + 0.15 + Math.max(q[k + 1], q[k] + 0.08), toma: i })); return; }
  ws.forEach((w, k) => { const d = ((b - a) * pesos[k]) / suma; ep.palabras.push({ w, t0: c, t1: c + d, toma: i }); c += d; });
});
const DURACION = reloj;

for (const t of ep.tomas) { // sin voz grabada, las anclas de palabra se calculan con el tiempo estimado
  const ps = ep.palabras.filter((p) => ep.tomas[p.toma] === t), pel = (w) => String(w).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""), en = (x) => (ps.find((p) => pel(p.w) === pel(x))?.t0 ?? t.inicio + 0.3) - t.inicio;
  for (const f of t.fotos || []) if (f.en) f.en = f.en.map((x) => (typeof x === "string" ? en(x) / t.duracion : x));
  if (typeof t.luego?.en === "string") t.luego.en = en(t.luego.en) / t.duracion;
  for (const a of [...(t.anios || []), ...(t.chequeo?.filas || []), ...(t.chequeo?.fin ? [t.chequeo.fin] : []), ...(t.comparativa?.filas || [])]) if (typeof a.en === "string") a.en = en(a.en);
}

// ---------- guion, subtítulos y descripción ----------
const tc = (s) => { const m = Math.floor(s / 60), x = s - m * 60; return `${m}:${x.toFixed(1).padStart(4, "0")}`; };
const srtT = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s % 60), ms = Math.round((s % 1) * 1000); return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")},${String(ms).padStart(3, "0")}`; };
let guion = `${ep.titulo}\nDuración: ${tc(DURACION)} · ${ep.tomas.length} tomas\n\nPara grabar la voz: lee cada bloque y deja ~1 segundo de silencio entre uno y otro.\nLuego: node render.mjs ${path.relative(AQUI, rutaEp)} --voz tu-voz.m4a\n\n`;
ep.tomas.forEach((t, i) => { guion += `[${String(i + 1).padStart(2, "0")}] ${tc(t.inicio)}  ${t.mueve === "pasa" ? "pista · paso" : t.tipo + (t.camara ? " · " + t.camara : "")}${t.titulo ? " · «" + t.titulo + "»" : ""}\n${t.texto ? "     " + t.texto + "\n" : "     (sin voz)\n"}\n`; });
fs.writeFileSync(path.join(SALIDA, `${nombre}-guion.txt`), guion);
let srt = "", n = 1;
const grupos = []; let g = null;
for (const p of ep.palabras) { if (!g || g.toma !== p.toma || g.ws.length >= 7) { g = { toma: p.toma, ws: [] }; grupos.push(g); } g.ws.push(p); }
for (const x of grupos) srt += `${n++}\n${srtT(x.ws[0].t0)} --> ${srtT(x.ws.at(-1).t1)}\n${x.ws.map((w) => w.w).join(" ")}\n\n`;
fs.writeFileSync(path.join(SALIDA, `${nombre}.srt`), srt);
fs.writeFileSync(path.join(SALIDA, `${nombre}-descripcion.txt`), [ep.descripcion || ep.titulo, "", (ep.hashtags || []).join(" "), "", ...(creditos.length ? ["Créditos:", ...creditos] : [])].join("\n") + "\n");
console.log(`Guion: salida/${nombre}-guion.txt  ·  duración ${tc(DURACION)}`);
if (opt["solo-guion"]) process.exit(0);

// ---------- servidor local ----------
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
const servidor = http.createServer((req, res) => {
  const p = path.join(RAIZ, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(RAIZ) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(p).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const PUERTO = servidor.address().port;

const [W0, H0] = opt.formato === "horizontal" ? [1920, 1080] : [1080, 1920];
const ESC = opt.borrador || opt.miniaturas ? 0.5 : 1;
const W = Math.round(W0 * ESC / 2) * 2, H = Math.round(H0 * ESC / 2) * 2;

async function abrir() {
  const flags = { args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-angle=swiftshader"] };
  // si el Chromium de esta versión de Playwright no está instalado, usa CHROMIUM_PATH o el de /opt/pw-browsers
  const otro = process.env.CHROMIUM_PATH || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : null);
  const nav = await chromium.launch(flags).catch((e) => { if (!otro) throw e; return chromium.launch({ ...flags, executablePath: otro }); });
  const pag = await nav.newPage({ viewport: { width: W, height: H } });
  pag.on("pageerror", (e) => console.error("Error en la página:", e.message));
  pag.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) console.error("Consola:", m.text()); else if (m.type() === "info" && !abrir.dicho?.has(m.text())) { (abrir.dicho ??= new Set()).add(m.text()); console.log(m.text()); } });
  await pag.goto(`http://127.0.0.1:${PUERTO}/estudio-video/motor/index.html`);
  await pag.waitForFunction(() => window.__listo === true);
  await pag.evaluate((d) => window.__preparar(d), { episodio: Object.assign(ep, { fps: opt.fps, rapido: !!opt.rapido }), ancho: W, alto: H });
  return { nav, pag };
}

const sufijo = opt.formato === "horizontal" ? "horizontal" : "vertical";

if (opt.medir) { const { nav, pag } = await abrir(); console.log(await pag.evaluate((x) => window.__medir(x), Number(opt.medir))); await nav.close(); process.exit(0); }

// ---------- solo letreros y subtítulos, con fondo transparente: --capas carpeta (se ponen sobre el render de Blender) ----------
if (opt.capas) {
  const dir = path.resolve(opt.capas), fps = Number(opt.fps || 24), N = Math.round(DURACION * fps); fs.mkdirSync(dir, { recursive: true }); let sig = 0;
  await Promise.all(Array.from({ length: opt.hilos }, async () => { const { nav, pag } = await abrir(); await pag.evaluate(() => { window.__soloCapas = true; document.head.insertAdjacentHTML("beforeend", "<style>.grano, .viñeta { display:none !important; }</style>"); for (const e of [document.documentElement, document.body]) e.style.background = "transparent"; });
    while (sig < N) { const i = sig++, r = path.join(dir, String(i).padStart(5, "0") + ".png"); if (fs.existsSync(r)) continue; await pag.evaluate((t) => window.__cuadro(t), i / fps + 1e-4); fs.writeFileSync(r, await pag.screenshot({ omitBackground: true })); } await nav.close(); }));
  console.log(`Listo: ${N} capas`); servidor.close(); process.exit(0);
}

// ---------- para Blender (cine/): --exportar carpeta ----------
if (opt.exportar) {
  const { nav, pag } = await abrir(), dir = path.resolve(opt.exportar), fps = Number(opt.fps || 24); fs.mkdirSync(path.join(dir, "capas"), { recursive: true });
  const N = Math.round(DURACION * fps), poses = []; for (let i = 0; i < N; i++) poses.push(await pag.evaluate((t) => window.__pose(t), i / fps + 1e-4));
  fs.writeFileSync(path.join(dir, "poses.json"), JSON.stringify({ fps, episodio: nombre, tomas: ep.tomas, poses }));
  fs.writeFileSync(path.join(dir, "piezas.glb"), Buffer.from(await pag.evaluate(() => window.__piezas()), "base64"));
  for (const l of new Set(poses.filter((p) => p?.tipo === "lugar").map((p) => p.fondo))) { const b = await pag.evaluate((x) => window.__lugar(x), l).catch((e) => console.error(l, e.message)); if (b) fs.writeFileSync(path.join(dir, `lugar-${l}.glb`), Buffer.from(b, "base64")); }
  console.log(`Listo: ${N} cuadros, ${fs.readdirSync(dir).join(" ")}`); await nav.close(); servidor.close(); process.exit(0);
}

// ---------- cuadros sueltos a tamaño real: --ver 21:0.8,24:0.6 (toma:fracción) ----------
if (opt.ver) {
  const { nav, pag } = await abrir();
  for (const q of opt.ver.split(",")) {
    const [n, f] = q.split(":").map(Number), t = ep.tomas[n - 1], r0 = Date.now();
    await pag.evaluate((x) => window.__cuadro(x), t.inicio + t.duracion * f);
    await pag.screenshot({ path: path.join(SALIDA, `ver-${n}-${f}.jpg`), type: "jpeg", quality: 93 });
    console.log(`salida/ver-${n}-${f}.jpg · ${Date.now() - r0} ms`);
  }
  await nav.close(); servidor.close(); process.exit(0);
}

// ---------- cuadros sueltos a tamaño real: --fijo 3.2,41 (segundos) ----------
if (opt.fijo) {
  const { nav, pag } = await abrir();
  for (const x of String(opt.fijo).split(",").map(Number)) { await pag.evaluate((q) => window.__cuadro(q), x); const a = Date.now(); const cr = await pag.evaluate((q) => { window.__cron = {}; window.__cuadro(q); const c = document.querySelector("#lienzo canvas"); c.getContext("webgl2").readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); return JSON.stringify(window.__cron) + " " + document.querySelectorAll("canvas").length; }, x + 0.033); const ms = Date.now() - a; const f = path.join(SALIDA, `${nombre}-fijo-${x}.jpg`); await pag.screenshot({ path: f, type: "jpeg", quality: 90 }); console.log("Listo:", path.basename(f), ms, "ms", cr); }
  await nav.close(); servidor.close(); process.exit(0);
}

// ---------- miniaturas ----------
if (opt.miniaturas) {
  const { nav, pag } = await abrir();
  const dir = path.join(SALIDA, `${nombre}-miniaturas`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (const [i, t] of ep.tomas.entries()) {
    await pag.evaluate((x) => window.__cuadro(x), t.inicio + Math.min(t.duracion * Number(opt.en || 0.7), t.duracion - 0.05));
    await pag.screenshot({ path: path.join(dir, `${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 85 });
  }
  await nav.close(); servidor.close();
  const cols = opt.formato === "horizontal" ? 4 : 6;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-pattern_type", "glob", "-i", path.join(dir, "*.jpg"), "-vf", `scale=${opt.formato === "horizontal" ? 480 : 270}:-1,tile=${cols}x${Math.ceil(ep.tomas.length / cols)}:padding=6:color=white`, "-frames:v", "1", path.join(SALIDA, `${nombre}-miniaturas-${sufijo}.jpg`)]);
  console.log(`Listo: salida/${nombre}-miniaturas-${sufijo}.jpg`);
  process.exit(0);
}

// ---------- video ----------
let t0 = 0, t1 = DURACION;
if (opt.toma) { const t = ep.tomas[Number(opt.toma) - 1]; t0 = t.inicio; t1 = t.inicio + t.duracion; }
const totalCuadros = Math.round((t1 - t0) * opt.fps);
const hilos = Math.min(opt.hilos, Math.max(1, Math.floor(totalCuadros / 30)));
// por bloques: cada proceso toma el siguiente que falte; con --seguir carpeta se retoma un render cortado
const tmp = opt.seguir ? path.resolve(opt.seguir) : fs.mkdtempSync(path.join(SALIDA, ".tmp-")); fs.mkdirSync(tmp, { recursive: true });
const BLOQUE = 60, bloques = Array.from({ length: Math.ceil(totalCuadros / BLOQUE) }, (_, b) => b);
const inicioReloj = Date.now();
let hechos = 0;

async function trabajar(cola) {
  let nav, pag;
  for (let b; (b = cola.shift()) != null;) {
    const seg = path.join(tmp, `parte-${String(b).padStart(4, "0")}.mp4`), desde = b * BLOQUE, hasta = Math.min(totalCuadros, desde + BLOQUE);
    if (fs.existsSync(seg)) { hechos += hasta - desde; continue; }
    if (!pag) ({ nav, pag } = await abrir());
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(opt.fps), "-i", "-", "-c:v", "libx264", "-preset", opt.borrador ? "veryfast" : "medium", "-crf", opt.borrador ? "24" : "17", "-pix_fmt", "yuv420p", "-f", "mp4", seg + ".haciendo"], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = desde; f < hasta; f++) {
      await pag.evaluate((x) => window.__cuadro(x), t0 + f / opt.fps);
      const img = await pag.screenshot({ type: "jpeg", quality: 93 });
      if (!ff.stdin.write(img)) await new Promise((ok) => ff.stdin.once("drain", ok));
      hechos++;
    }
    const fin = new Promise((ok) => ff.on("close", ok)); ff.stdin.end();
    if (await fin) throw new Error("ffmpeg falló en el bloque " + b);
    fs.renameSync(seg + ".haciendo", seg);
    console.log(`${hechos}/${totalCuadros} cuadros · ${Math.round((Date.now() - inicioReloj) / 1000)} s`);
  }
  await nav?.close();
}

// --solo-audio video.mp4: no vuelve a dibujar, solo rehace la mezcla de audio sobre ese video
let mudo;
if (opt["solo-audio"]) {
  servidor.close();
  mudo = path.join(tmp, "mudo.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.resolve(opt["solo-audio"]), "-map", "0:v", "-c", "copy", mudo]);
} else {
  const cola = [...bloques]; await Promise.all(Array.from({ length: hilos }, () => trabajar(cola)));
  const partes = bloques.map((b) => path.join(tmp, `parte-${String(b).padStart(4, "0")}.mp4`));
  servidor.close();
  const lista = path.join(tmp, "lista.txt");
  fs.writeFileSync(lista, partes.map((p) => `file '${p}'`).join("\n"));
  mudo = path.join(tmp, "mudo.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lista, "-c", "copy", mudo]);
}

const final = path.join(SALIDA, `${nombre}-${sufijo}${opt.toma ? "-toma" + opt.toma : ""}${opt.borrador ? "-borrador" : ""}.mp4`);
const entradas = ["-i", mudo], filtros = []; let mezcla = [];
if (segmentosVoz && !opt.toma) {
  entradas.push("-i", segmentosVoz);
  if (vozCorrida) { const d = 0.15 - ep.tomas[0]._voz[0]; filtros.push(d >= 0 ? `[1:a]adelay=${Math.round(d * 1000)}:all=1[v0]` : `[1:a]atrim=start=${-d},asetpts=PTS-STARTPTS[v0]`); mezcla.push("[v0]"); }
  else ep.tomas.filter((t) => t._voz).forEach((t, k) => {
    const ms = Math.round((t.inicio + 0.15) * 1000);
    filtros.push(`[1:a]atrim=start=${t._voz[0]}:end=${t._voz[1]},asetpts=PTS-STARTPTS,adelay=${ms}|${ms}[v${k}]`);
    mezcla.push(`[v${k}]`);
  });
  filtros.push(`${mezcla.join("")}amix=inputs=${mezcla.length}:normalize=0,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,apad,asplit[voz][clave]`);
  mezcla = ["[voz]"];
}
if (opt.musica && !opt.toma) {
  const idx = entradas.length / 2;
  entradas.push("-stream_loop", "-1", "-i", path.resolve(opt.musica));
  // con voz, la música baja sola cuando hablas (sidechain) y vuelve a subir en las pausas
  const conVoz = mezcla.length > 0;
  filtros.push(`[${idx}:a]volume=${conVoz ? 0.45 : 0.6},atrim=0:${DURACION},afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, DURACION - 2.5)}:d=2.5${conVoz ? "[musb]" : "[mus]"}`);
  if (conVoz) filtros.push(`[musb][clave]sidechaincompress=threshold=0.02:ratio=8:attack=40:release=600:makeup=1[mus]`);
  mezcla.push("[mus]");
}
if (mezcla.length) {
  if (segmentosVoz && !opt.musica) filtros.push("[clave]anullsink");
  filtros.push(`${mezcla.join("")}amix=inputs=${mezcla.length}:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[aout]`);
  const salidaAudio = "[aout]";
  execFileSync("ffmpeg", ["-v", "error", "-y", ...entradas, "-filter_complex", filtros.join(";"), "-map", "0:v", "-map", salidaAudio, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(DURACION), "-movflags", "+faststart", final]);
} else {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", mudo, "-c", "copy", "-movflags", "+faststart", final]);
}
if (!opt.seguir) fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nListo: ${path.relative(process.cwd(), final)} · ${tc(t1 - t0)} · ${Math.round((Date.now() - inicioReloj) / 1000)} s de render`);
