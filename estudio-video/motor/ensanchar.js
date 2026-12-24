// Salpicaderas anchas estilo Autodelta: abulta la carrocería alrededor de cada rueda y ensancha las llantas.
import * as THREE from "three";
const paso = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10); };

// cuánto sale hacia afuera (m) el punto (x,y,z) de la lámina
function salida(ruedas, def, x, y, z) {
  const media = Math.max(...ruedas.map((w) => Math.abs(w.c.x))) + 0.1; let s = 0;
  for (const w of ruedas) {
    if (Math.sign(w.c.x) !== Math.sign(x)) continue;
    const atras = w.c.z < 0, dy = y - w.c.y, dz = z - w.c.z;
    // el bulto se alarga hacia atrás de cada rueda y casi no sube al filo del cofre
    const q = Math.hypot(dy / (dy > 0 ? 1.02 : 1.0), dz / (dz < 0 ? 1.28 : 1.08)) / w.r;
    s = Math.max(s, (atras ? def.atras : def.frente) * (1 - paso(1.1, 2.05, q)));
  }
  return s * paso(media * 0.62, media * 0.86, Math.abs(x)) * Math.sign(x);
}

// parte las aristas largas cerca de las ruedas; la decisión depende solo de la arista, así no se abren grietas
function subdividir(geo, cerca, limite) {
  const nombres = Object.keys(geo.attributes); let datos = Object.fromEntries(nombres.map((n) => [n, Array.from(geo.attributes[n].array)]));
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    const p = datos.position, n = p.length / 9, sal = Object.fromEntries(nombres.map((k) => [k, []])); let partidas = 0;
    const larga = (i, j) => {
      const d = Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]);
      return d > limite && cerca((p[i * 3] + p[j * 3]) / 2, (p[i * 3 + 1] + p[j * 3 + 1]) / 2, (p[i * 3 + 2] + p[j * 3 + 2]) / 2, d);
    };
    const mete = (v) => { for (const k of nombres) { const m = geo.attributes[k].itemSize, a = datos[k]; for (let c = 0; c < m; c++) sal[k].push(v.length === 1 ? a[v[0] * m + c] : (a[v[0] * m + c] + a[v[1] * m + c]) / 2); } };
    const tri = (a, b, c) => { mete(a); mete(b); mete(c); };
    for (let t = 0; t < n; t++) {
      let v = [t * 3, t * 3 + 1, t * 3 + 2], e = [larga(v[0], v[1]), larga(v[1], v[2]), larga(v[2], v[0])]; const c = e.filter(Boolean).length;
      if (!c) { tri([v[0]], [v[1]], [v[2]]); continue; }
      partidas++;
      while (!(c === 3 || (c === 1 && e[0]) || (c === 2 && !e[2]))) { v = [v[1], v[2], v[0]]; e = [e[1], e[2], e[0]]; }
      const [a, b, d] = v, ab = [a, b], bd = [b, d], da = [d, a];
      if (c === 3) { tri([a], ab, da); tri(ab, [b], bd); tri(da, bd, [d]); tri(ab, bd, da); }
      else if (c === 1) { tri([a], ab, [d]); tri(ab, [b], [d]); }
      else { tri(ab, [b], bd); tri([a], ab, bd); tri([a], bd, [d]); }
    }
    datos = sal; if (!partidas) break;
  }
  const g = new THREE.BufferGeometry();
  for (const k of nombres) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(datos[k]), geo.attributes[k].itemSize));
  return g;
}

export function abultar(geo, ruedas, def) {
  const cerca = (x, y, z, d) => ruedas.some((w) => Math.sign(w.c.x) === Math.sign(x) && Math.abs(x) > Math.abs(w.c.x) * 0.6 && Math.hypot(y - w.c.y, z - w.c.z) < w.r * 2.7 + d / 2);
  const g = subdividir(geo, cerca, 0.045), p = g.attributes.position, n = g.attributes.normal, h = 1e-3, f = (x, y, z) => salida(ruedas, def, x, y, z);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = f(x, y, z);
    if (Math.abs(s) < 1e-6) continue;
    if (n) { // la normal gira con la lámina: así el reflejo dibuja el bulto
      const fx = 1 + (f(x + h, y, z) - f(x - h, y, z)) / (2 * h), fy = (f(x, y + h, z) - f(x, y - h, z)) / (2 * h), fz = (f(x, y, z + h) - f(x, y, z - h)) / (2 * h);
      const nx = n.getX(i) / fx, v = new THREE.Vector3(nx, n.getY(i) - fy * nx, n.getZ(i) - fz * nx).normalize(); n.setXYZ(i, v.x, v.y, v.z);
    }
    p.setX(i, x + s);
  }
  return g;
}

// llanta más ancha: crece hacia afuera hasta quedar al ras de la salpicadera
export function ensancharRueda(geo, w, def) {
  const s = w.c.z < 0 ? def.atras : def.frente, lado = Math.sign(w.c.x), a = w.x1 - w.x0, k = (a + s * 0.9) / a;
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * k + lado * s * (def.saque ?? 0.88));
  return geo;
}

// distancia (mm) entre el filo de la salpicadera y la cara de la llanta arriba de cada rueda: positivo = llanta metida
export function medirFitment(envoltura) {
  envoltura.updateMatrixWorld(true); const v = new THREE.Vector3(), sal = [];
  const puntos = (g, fn) => g.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), o); });
  for (const g of envoltura.children.filter((o) => o.name.startsWith("rueda-"))) {
    const c = g.position, r = g.userData.radio; let llanta = 0, arriba = 0, filo = 0, alto = 9;
    puntos(g, (q) => { llanta = Math.max(llanta, Math.abs(q.x)); if (q.y - c.y > r * 0.75) arriba = Math.max(arriba, Math.abs(q.x)); });
    puntos(envoltura.getObjectByName("chasis"), (q) => { if (Math.sign(q.x) === Math.sign(c.x) && Math.abs(q.z - c.z) < r * 0.3 && q.y > c.y + r * 0.8 && q.y < c.y + r * 1.25 && Math.abs(q.x) > Math.abs(c.x) * 0.8) { filo = Math.max(filo, Math.abs(q.x)); alto = Math.min(alto, q.y); } });
    sal.push(`${g.name} ${Math.round((filo - llanta) * 1000)} mm (arriba ${Math.round((filo - arriba) * 1000)}, hueco ${Math.round((alto - c.y - r) * 1000)})`);
  }
  return sal.join(" · ");
}

// cara de GTAm: copia los dos faros hacia adentro (quedan cuatro)
export function cuatroFaros(envoltura, def) {
  const chasis = envoltura.getObjectByName("chasis"), nuevas = [];
  chasis.traverse((o) => {
    if (!o.isMesh || /body/i.test(o.material.name || "")) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position;
    for (const lado of [-1, 1]) {
      const tris = [], cx = lado * def.x;
      for (let t = 0; t < p.count / 3; t++) if ([0, 1, 2].every((j) => { const i = t * 3 + j; return p.getZ(i) > def.z && Math.hypot(p.getX(i) - cx, p.getY(i) - def.y) < def.r; })) tris.push(t);
      if (!tris.length) continue;
      const q = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(g.attributes)) { const n = a.itemSize, arr = new Float32Array(tris.length * 3 * n); tris.forEach((t, i) => arr.set(a.array.subarray(t * 3 * n, (t + 1) * 3 * n), i * 3 * n)); q.setAttribute(k, new THREE.BufferAttribute(arr, n)); }
      const e = def.escala ?? 0.88, m = new THREE.Mesh(q, o.material);
      m.scale.set(e, e, 1); m.position.set(lado * def.x - lado * def.adentro - cx * e, def.y * (1 - e), 0.012); nuevas.push(m);
    }
  });
  for (const m of nuevas) { m.castShadow = false; chasis.add(m); }
  return nuevas.length;
}

// parrilla opaca: malla de alambre sobre fondo negro, para que no se vea el motor a través
let telaMalla = null;
export function taparParrilla(envoltura, zonas) {
  if (!telaMalla) {
    const n = 64, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d");
    g.fillStyle = "#030304"; g.fillRect(0, 0, n, n); g.lineCap = "round";
    for (const [color, ancho] of [["#1d1f22", 13], ["#5b5e63", 6]]) { g.strokeStyle = color; g.lineWidth = ancho; g.beginPath(); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.moveTo(n / 2, 0); g.lineTo(n / 2, n); g.stroke(); }
    telaMalla = new THREE.CanvasTexture(c); telaMalla.colorSpace = THREE.SRGBColorSpace; telaMalla.wrapS = telaMalla.wrapT = THREE.RepeatWrapping; telaMalla.anisotropy = 8;
  }
  const chasis = envoltura.getObjectByName("chasis") || envoltura;
  const mat = new THREE.MeshStandardMaterial({ name: "parrilla", map: telaMalla, roughness: 0.75, metalness: 0.2, envMapIntensity: 0.4 });
  // medido desde las ruedas: con puertas o cofre abiertos la caja del coche queda corrida
  const r = envoltura.children.filter((o) => o.name.startsWith("rueda-")).map((o) => o.position), x0 = r.reduce((n, v) => n + v.x, 0) / (r.length || 1), z0 = Math.max(...r.map((v) => v.z)), y0 = Math.min(...r.map((v) => v.y));
  for (const [x, y, z, ancho, alto] of zonas) {
    const q = new THREE.PlaneGeometry(ancho, alto), uv = q.attributes.uv, paso = 0.0115; // un cuadro cada 11.5 mm
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ancho / paso, uv.getY(i) * alto / paso);
    const m = new THREE.Mesh(q, mat); m.position.set(x0 + x, y0 + y, z0 + z); chasis.add(m);
  }
}

// deja la textura en grises con líneas finas de cepillado, para que el color sea parejo
function grisear(tex) {
  const im = tex.image, c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data; let azar = 7;
  for (let y = 0; y < c.height; y++) { azar = (azar * 16807) % 2147483647; const raya = 0.93 + 0.14 * (azar / 2147483647); for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4, v = Math.min(255, (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) * raya); a[i] = a[i + 1] = a[i + 2] = v; } }
  g.putImageData(d, 0, 0); const t = tex.clone(); t.image = c; t.needsUpdate = true; return t;
}

// pinta los rines (lo que está dentro del radio del rin) sin tocar el hule
export function pintarRines(envoltura, color, limite = 0.7, cepillado = false) {
  for (const g of envoltura.children.filter((o) => o.name.startsWith("rueda-"))) for (const o of [...g.children]) {
    if (!o.isMesh || !o.geometry.index) continue;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, R = g.userData.radio * limite, rin = [], resto = [];
    for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; (t.every((k) => Math.hypot(p.getY(k), p.getZ(k)) < R) ? rin : resto).push(...t); }
    if (!rin.length) continue;
    const m = o.material.clone(); m.name = "rin"; m.color.set(color); if (cepillado && m.map) m.map = grisear(m.map); m.metalness = cepillado ? 0.35 : 0.5; m.roughness = cepillado ? 0.72 : 0.32; m.metalnessMap = m.roughnessMap = null; if (cepillado) m.envMapIntensity = 0.7;
    const q = o.geometry.clone(); q.setIndex(rin); g.add(new THREE.Mesh(q, m)); o.geometry.setIndex(resto);
  }
}
