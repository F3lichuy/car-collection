/* Car Collection — service worker.
   Abre al instante: todo lo propio se sirve de la copia guardada y se actualiza por detrás ("stale-while-revalidate").
   Si llegó un index.html distinto, avisa a la página para ofrecer "Actualizar". Supabase y las fotos van a la red normal. */
const CACHE = "carcollection-v8";
const SHELL = ["./", "./js/base.js", "./js/i18n.js", "./js/reglas.js", "./js/autos.js", "./js/generaciones.js", "./js/clasificador.js", "./js/alta.js", "./js/orden.js", "./js/registro.js", "./js/banco-retos.js", "./js/zonas.js", "./js/app.js", "./js/salas.js", "./js/movimiento.js", "./js/gestos.js", "./precio-calle.js", "./vendor/supabase.js", "./vendor/motion.js",
  "./fonts/archivo.woff2", "./fonts/bodoni.woff2", "./fonts/bodoni-i.woff2", "./fonts/plex-400.woff2", "./fonts/plex-500.woff2",
  "./models/alfa-poster-wide.jpg", "./models/alfa-poster-m.jpg", "./manifest.json", "./icon-192.png", "./favicon.svg"];
// pesados y que casi nunca cambian: de la copia, sin volver a preguntar
const FIXED = /\/(fonts|models)\//;

const scoped = u => new URL(u, self.registration.scope).href;
/* GitHub Pages marca todo como válido 10 min y el navegador lo reutiliza de memoria sin pasar por aquí: tras una
   actualización quedaban archivos viejos con nuevos. Con "no-cache" siempre pregunta, y la respuesta sale de esta copia. */
async function save(cache, key, r) {
  const h = new Headers(r.headers);
  h.set("cache-control", "no-cache"); h.delete("content-encoding"); h.delete("content-length");
  await cache.put(key, new Response(await r.clone().blob(), { status: r.status, statusText: r.statusText, headers: h }));
}
self.addEventListener("install", e => {
  self.skipWaiting();
  // uno por uno: si un archivo falla, los demás quedan guardados
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => fetch(u, { cache: "no-cache" }).then(r => r.ok ? save(c, scoped(u), r) : null).catch(() => {})))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const SHELL_URLS = new Set(SHELL.map(scoped));
const same = async (a, b) => {
  const x = a.headers.get("etag"), y = b.headers.get("etag");
  return x && y ? x.replace(/^W\//, "") === y.replace(/^W\//, "") : (await a.clone().text()) === (await b.clone().text());
};
/* En cada visita, ya con la página en pantalla, pregunta si cambió algún archivo (304 = casi gratis).
   La versión nueva se guarda completa o no se guarda: nunca queda media página vieja y media nueva. */
let updating = null;
function update() {
  return updating || (updating = (async () => {
    const cache = await caches.open(CACHE), fresh = [];
    const res = await Promise.all([...SHELL_URLS].map(async u => [u, await fetch(u, { cache: "no-cache" }), await cache.match(u)]));
    if (res.some(([, r]) => !r.ok)) return;                    // se está publicando justo ahora: mejor a la próxima
    for (const [u, r, old] of res) if (!old || !(await same(old, r))) fresh.push([u, r, !!old]);
    await Promise.all(fresh.map(([u, r]) => save(cache, u, r)));
    if (fresh.some(x => x[2])) for (const c of await self.clients.matchAll({ type: "window" })) c.postMessage({ type: "version-nueva" });
  })().catch(() => {}).finally(() => { updating = null; }));
}
async function fromNet(cache, key, req) {
  const r = await fetch(req, { cache: "no-cache" });
  if (r.ok && r.type !== "opaque") await save(cache, key, r);
  return r;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || req.headers.has("range")) return;
  const isPage = req.mode === "navigate";
  // la app vive en una sola página: cualquier entrada usa la misma copia
  const page = isPage && /\/(index\.html)?$/.test(url.pathname);
  if (isPage && !page) return;
  const key = page ? scoped("./") : url.origin + url.pathname;   // sin ?v=: una copia por archivo
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(key);
    if (page && hit) e.waitUntil(new Promise(ok => setTimeout(ok, 1500)).then(update));
    if (!hit) return fromNet(cache, key, page ? key : req);
    if (!SHELL_URLS.has(key) && !FIXED.test(url.pathname)) e.waitUntil(fromNet(cache, key, req).catch(() => {}));
    return hit;
  })());
});
