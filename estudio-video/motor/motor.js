// Motor de render: arma las escenas 3D y los textos de cada toma y dibuja el cuadro del segundo que le pidan.
// render.mjs lo maneja desde Chromium: llama __preparar(datos) una vez y __cuadro(t) para cada cuadro.
import * as THREE from "three";
import { abultar, ensancharRueda, medirFitment, cuatroFaros, taparParrilla, pintarRines } from "./ensanchar.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { sombraContacto, crearEstudio, crearTaller, crearBoceto, cocheEnLineas, colocarEnEstudio, lerp, suave, suaveLargo } from "./mundos.js";
import { SETS } from "./sets.js";
import { medidor, computadora, mesaDibujo } from "./objetos.js";
import { dibujada, estudioDibujado, pistaDibujada, telefono, calle, silverdome, humoDibujado } from "./caricatura.js";
import { SETS_ZERO } from "./sets_zero.js";
Object.assign(SETS, { computadora, mesaDibujo, ...SETS_ZERO, telefono, calle, silverdome });
import { conPintura, crearLugar, crearCarretera, crearRevelado } from "./lugares.js";
import { crearCapas } from "./capas.js";

const TIPOS_3D = new Set(["estudio", "pista", "comparar", "cierre", "boceto", "lugar"]);
let renderer, camara, ep, W, H, capas;
const autos = {};          // id -> { plantilla, largo, ancho, alto }
let estudio = null, boceto = null, lineasActuales = null;
const lineas = {};    // id -> líneas del coche para el boceto
const pistas = {}, lugares = {};  // carreteras en movimiento y lugares fijos
let revelar = null, claveMundo = null;
let tomaActual = null, cocheEnPista = null;
const rad = THREE.MathUtils.degToRad;

async function cargarCoche(id, def) {
  const draco = new DRACOLoader().setDecoderPath("../node_modules/three/examples/jsm/libs/draco/gltf/");
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco).loadAsync(def.modelo);
  const raiz = def.parte != null ? separarParte(gltf.scene, def.parte) : gltf.scene;
  let caja = new THREE.Box3().setFromObject(raiz), t = caja.getSize(new THREE.Vector3());
  const g = new THREE.Group(); g.add(raiz);
  // el largo del coche queda sobre el eje z con el frente hacia +z
  if (t.x > t.z) raiz.rotation.y = Math.PI / 2;
  raiz.rotation.y += rad(def.girar || 0);
  g.updateMatrixWorld(true);
  caja = new THREE.Box3().setFromObject(g); t = caja.getSize(new THREE.Vector3());
  const escala = (def.largo || 4.3) / t.z;
  g.scale.setScalar(escala);
  g.updateMatrixWorld(true);
  // medidas de fábrica: "ancho_real" (carrocería, sin espejos) y "alto_real" (techo, sin antena), en metros
  const med = medirCarroceria(g), rx = def.ajuste?.[0] ?? (def.ancho_real ? def.ancho_real / med.ancho : 1), ry = def.ajuste?.[1] ?? (def.alto_real ? def.alto_real / med.alto : 1); // "ajuste": [ancho, alto] directo, si va con las puertas abiertas
  console.info(`Medidas "${id}": modelo ${(def.largo || 4.3).toFixed(3)} × ${med.ancho.toFixed(3)} × ${med.alto.toFixed(3)} m · ajuste ancho ×${rx.toFixed(3)}, alto ×${ry.toFixed(3)}`);
  if (Math.abs(rx - 1) > 0.15 || Math.abs(ry - 1) > 0.15) console.warn(`Medidas "${id}": el ajuste pasa de 15 %, revisa el modelo`);
  g.scale.set(escala * rx, escala * ry, escala); g.updateMatrixWorld(true);
  caja = new THREE.Box3().setFromObject(g);
  const centro = caja.getCenter(new THREE.Vector3());
  g.position.set(-centro.x, -caja.min.y, -centro.z);
  const envoltura = new THREE.Group(); envoltura.add(g);
  t = caja.getSize(new THREE.Vector3());

  const pintura = new RegExp(def.pintura || "body|paint|carroc|pintura", "i");
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m?.transmission > 0) { // el vidrio con transmisión dibuja la escena dos veces: se usa cristal ahumado
      o.material = new THREE.MeshStandardMaterial({ name: m.name, color: "#0b0f12", metalness: 0, roughness: 0.04, transparent: true, opacity: 0.42, depthWrite: false });
      return;
    }
    if (m && pintura.test(m.name || "") && m.isMeshStandardMaterial) {
      const nuevo = new THREE.MeshPhysicalMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(nuevo, m);
      if (def.color) { nuevo.color.set(def.color); nuevo.map = def.conTextura ? m.map : null; }
      nuevo.clearcoat = 1; nuevo.clearcoatRoughness = 0.06;
      nuevo.metalness = def.metalico != null ? def.metalico : Math.min(m.metalness, 0.5);
      nuevo.roughness = def.aspereza != null ? def.aspereza : Math.min(m.roughness, 0.35);
      if (def.colorDibujo) nuevo.userData.dibujo = def.colorDibujo;
      o.material = nuevo;
    }
  });
  envoltura.updateMatrixWorld(true);
  const ruedas = def.ruedasGiran === false ? 0 : separarRuedas(envoltura, def);
  if (ruedas && ry !== 1) envoltura.children.forEach((w) => { // las ruedas siguen redondas y apoyadas en el piso
    if (!w.name.startsWith("rueda-")) return;
    const caja0 = new THREE.Box3().setFromObject(w), r = (caja0.max.z - caja0.min.z) / 2;
    w.traverse((o) => { if (o.isMesh) { o.geometry.scale(1, 1 / ry, 1); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere(); } });
    w.position.y = r; w.userData.radio = r; w.userData.y0 = r;
  });
  if (def.abre) { // pieza con bisagra: "abre": {"material": "parabrisas"}; en la toma "abre": [0, 55] (grados, de → a)
    const ms = []; envoltura.updateMatrixWorld(true); envoltura.traverse((o) => { if (o.isMesh && o.material?.name === def.abre.material) ms.push(o); });
    if (ms.length) {
      const b = new THREE.Box3(); ms.forEach((m) => b.expandByObject(m)); const q = new THREE.Group(); q.name = "bisagra"; q.position.set((b.min.x + b.max.x) / 2, b.max.y, b.min.z); (envoltura.getObjectByName("chasis") || envoltura).add(q); q.updateMatrixWorld(true);
      ms.forEach((m) => q.attach(m)); // la orilla de atrás se queda; la del frente sube
      const mar = new THREE.MeshStandardMaterial({ name: "marco", color: "#b9bcc0", metalness: 0.85, roughness: 0.28 }), y1 = b.min.y - b.max.y, z1 = b.max.z - b.min.z;
      for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, Math.hypot(y1, z1)), mar); t.position.set(sx * (b.max.x - b.min.x) * 0.47, y1 / 2, z1 / 2); t.rotation.x = -Math.atan2(y1, z1); q.add(t); }
      const orilla = new THREE.Mesh(new THREE.BoxGeometry((b.max.x - b.min.x) * 0.94, 0.018, 0.018), mar); orilla.position.set(0, y1, z1); q.add(orilla); // orilla del frente
    }
  }
  envoltura.traverse((o) => { // vidrio entintado (detallar_jetta.py): refleja menos el cielo
    if (o.isMesh && o.material?.name === "glass_dark") o.material = new THREE.MeshPhysicalMaterial({ name: "glass_dark", color: "#06080a", roughness: 0.05, metalness: 0, specularIntensity: 0.3, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  });
  if (def.farosVidrio && (ep.cine || ep.estilo === "caricatura")) separarFaros(envoltura, t.z, def.farosVidrio);
  if (def.calaveras && (ep.cine || ep.estilo === "caricatura")) separarFaros(envoltura, t.z, 0, { cual: new RegExp(def.calaveras), atras: true, nombre: "luz_roja", color: "#d3141b" });
  if (def.placas) ponerPlacas(envoltura, def.placas);
  envoltura.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = !/glass|vidrio|cristal|window/i.test(o.material?.name || ""); } });
  if (def.rines && ruedas) pintarRines(envoltura, def.rines, def.rinHasta, def.rinCepillado);
  if (def.parrilla) taparParrilla(envoltura, def.parrilla.map(([x, y, z, a, h]) => [x * rx, y * ry, z, a * rx, h * ry]));
  if (def.emblema) ponerEmblema(envoltura, def.emblema, id);
  if (def.faros4 && ruedas) cuatroFaros(envoltura, { ...def.faros4, x: def.faros4.x * rx, y: def.faros4.y * ry });
  if (def.ancho && ruedas) t.x += 2 * def.ancho.frente;
  if (def.ancho && ruedas) console.info(`Coche "${id}" fitment: ` + medirFitment(envoltura));
  autos[id] = { plantilla: envoltura, largo: t.z, ancho: t.x, alto: t.y, ruedas };
  console.info(`Coche "${id}": ${t.z.toFixed(2)} m de largo · ruedas que giran: ${ruedas ? "sí" : "no (no encontré las llantas; usa \"llantas\": \"nombre-del-material\")"}`);
}

// Ancho de la carrocería (por debajo de los espejos) y alto del techo (al centro, sin antena trasera).
function medirCarroceria(g) {
  const c = new THREE.Box3().setFromObject(g), L = c.max.z - c.min.z, H = c.max.y - c.min.y, cx = (c.min.x + c.max.x) / 2, cz = (c.min.z + c.max.z) / 2, v = new THREE.Vector3();
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  g.traverse((o) => {
    if (!o.isMesh) return; const a = o.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
      if (v.y < c.min.y + H * 0.55) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); }
      if (Math.abs(v.x - cx) < 0.25 * L * 0.4 && v.z > cz - 0.12 * L && v.z < cz + 0.15 * L) y1 = Math.max(y1, v.y);
    }
  });
  return { ancho: x1 - x0, alto: y1 - c.min.y };
}

// Algunos archivos traen dos coches juntos en las mismas mallas (p. ej. alfa-pair.glb: uno de carreras
// y otro con cofre y puertas abiertas). Busca el hueco más grande entre ellos sobre el piso y se queda
// con un lado: "parte": 1 es el de coordenada menor, 2 el de mayor.
// Emblema del frente: lo recorta de la textura del propio modelo ("uv": [u0, v0, u1, v1]) y lo pone en un disco delante del original,
// que quedaba tapado visto de frente. "adelanta" en metros, "escala" sobre el tamaño original.
function ponerEmblema(g, { material = "misc", uv, adelanta = 0.006, escala = 1, voltear = true }, id) {
  g.updateMatrixWorld(true); const v = new THREE.Vector3(), ts = []; let mapa = null;
  g.traverse((o) => {
    if (!o.isMesh || o.material?.name !== material || !o.geometry.attributes.uv) return; const a = o.geometry.attributes.position, t = o.geometry.attributes.uv, ix = o.geometry.index, n = ix ? ix.count : a.count;
    for (let i = 0; i < n; i += 3) {
      const k = [0, 1, 2].map((q) => (ix ? ix.getX(i + q) : i + q)); if (!k.every((q) => t.getX(q) >= uv[0] && t.getX(q) <= uv[2] && t.getY(q) >= uv[1] && t.getY(q) <= uv[3])) continue;
      ts.push(k.map((q) => v.fromBufferAttribute(a, q).applyMatrix4(o.matrixWorld).clone())); mapa = o.material.map;
    }
  });
  if (!ts.length) { console.warn(`Coche "${id}": no encontré el emblema`); return; }
  const zf = Math.max(...ts.flat().map((q) => q.z)), fr = ts.filter((t) => t[0].z > zf - 0.12), b = new THREE.Box3(), nor = new THREE.Vector3();
  fr.forEach((t) => { t.forEach((q) => b.expandByPoint(q)); const c = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])); nor.add(c.z < 0 ? c.negate() : c); }); nor.normalize();
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), im = mapa.image, W = im.width, H = im.height;
  x.translate(0, voltear ? 512 : 0); x.scale(1, voltear ? -1 : 1); x.imageSmoothingQuality = "high"; x.filter = "brightness(1.35) saturate(1.25)"; x.drawImage(im, uv[0] * W, uv[1] * H, (uv[2] - uv[0]) * W, (uv[3] - uv[1]) * H, 0, 0, 512, 512);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 * escala, d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ name: "emblema", map: tx, roughness: 0.35 }));
  b.getCenter(d.position).addScaledVector(nor, adelanta); d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nor); g.attach(d);
  console.info(`Coche "${id}": emblema r ${r.toFixed(3)} en ${d.position.toArray().map((q) => q.toFixed(3))} · normal ${nor.toArray().map((q) => q.toFixed(2))} · ${fr.length} triángulos`);
}

// en caricatura, el vidrio de los faros (lo que queda más adelante que "farosVidrio" × largo) se pinta claro y no como ventana
function separarFaros(g, largo, desde, { cual = /glass|vidrio/i, atras = false, nombre = "luz_faro", color = "#fbf1cf" } = {}) {
  g.updateMatrixWorld(true); const l = []; g.traverse((o) => { if (o.isMesh && cual.test(o.material?.name || "")) l.push(o); }); const v = new THREE.Vector3();
  for (const o of l) {
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = geo.attributes.position, L = [[], []];
    for (let i = 0; i < a.count; i += 3) { let z = 0; for (let k = 0; k < 3; k++) z += v.fromBufferAttribute(a, i + k).applyMatrix4(o.matrixWorld).z / 3; L[(atras ? z < -largo * desde : z > largo * desde) ? 1 : 0].push(i); }
    if (!L[1].length) continue;
    const parte = (idx) => { const n = new THREE.BufferGeometry(); for (const [k, q] of Object.entries(geo.attributes)) { const c = q.itemSize, arr = new Float32Array(idx.length * 3 * c); idx.forEach((i, j) => { for (let m = 0; m < 3; m++) for (let d = 0; d < c; d++) arr[(j * 3 + m) * c + d] = q.getComponent(i + m, d); }); n.setAttribute(k, new THREE.BufferAttribute(arr, c)); } return n; };
    const f = new THREE.Mesh(parte(L[1]), new THREE.MeshStandardMaterial({ name: nombre, color, transparent: atras, opacity: atras ? 0.72 : 1, side: THREE.DoubleSide })); f.position.copy(o.position); f.quaternion.copy(o.quaternion); f.scale.copy(o.scale); o.parent.add(f); o.geometry = parte(L[0]);
  }
}

// placas: "placas": {"texto": "TDI 09", "frente": 0.5, "atras": 0.85} (alturas en metros); busca la lámina y las pega encima
function ponerPlacas(g, { texto = "", frente, atras, arriba = "CALIFORNIA" }) {
  g.updateMatrixWorld(true); const ray = new THREE.Raycaster(), t = lienzoPlaca(texto, arriba);
  for (const [y, s] of [[frente, 1], [atras, -1]]) {
    if (y == null) continue; const z = [-0.12, 0, 0.12].flatMap((x) => [-0.06, 0.06].map((dy) => { ray.set(new THREE.Vector3(x, y + dy, s * 6), new THREE.Vector3(0, 0, -s)); return { dy, z: ray.intersectObject(g, true)[0]?.point.z ?? 0 }; }));
    const f = (d) => { const l = z.filter((q) => q.dy === d).map((q) => q.z * s); return Math.max(...l); }, a = f(-0.06), b = f(0.06), m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.012), [0, 0, 0, 0, 1, 0].map((k) => new THREE.MeshStandardMaterial({ name: "placa", color: k ? "#ffffff" : "#d9d5c8", map: k ? t : null })));
    m.position.set(0, y, s * (Math.max(a, b) + 0.012)); m.rotation.set(Math.atan2(a - b, 0.12) * -s, s > 0 ? 0 : Math.PI, 0, "YXZ"); g.attach(m); console.info(`Placa en y ${y}, z ${m.position.z.toFixed(3)}, dif ${(a - b).toFixed(3)}`);
  }
}
const lienzoPlaca = (texto, arriba) => { const c = document.createElement("canvas"); c.width = 680; c.height = 340; const k = c.getContext("2d"); k.fillStyle = "#fffdf4"; k.fillRect(0, 0, 680, 340); k.strokeStyle = "#1c3f8f"; k.lineWidth = 14; k.strokeRect(12, 12, 656, 316); k.textAlign = "center"; k.fillStyle = "#c3202a"; k.font = "italic 900 62px Montserrat"; k.fillText(arriba, 340, 88); k.fillStyle = "#1c3f8f"; k.font = "900 190px Montserrat"; k.fillText(texto, 340, 268); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function separarParte(escena, parte) {
  escena.updateMatrixWorld(true);
  const planas = [];
  escena.traverse((o) => {
    if (!o.isMesh) return;
    const geo = aFlotantes(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    planas.push({ geo, material: o.material, nombre: o.name });
  });
  const centros = { x: [], z: [] };
  const cen = (a, t, eje) => (a.getComponent(t * 3, eje) + a.getComponent(t * 3 + 1, eje) + a.getComponent(t * 3 + 2, eje)) / 3;
  for (const p of planas) {
    const a = p.geo.attributes.position;
    for (let t = 0; t < a.count / 3; t++) { centros.x.push(cen(a, t, 0)); centros.z.push(cen(a, t, 2)); }
  }
  let mejor = { hueco: -1 };
  for (const [eje, lista] of Object.entries(centros)) {
    const s = Float32Array.from(lista).sort();
    for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > mejor.hueco) mejor = { eje, hueco: s[i] - s[i - 1], corte: (s[i] + s[i - 1]) / 2 };
  }
  const k = mejor.eje === "x" ? 0 : 2;
  const salida = new THREE.Group();
  for (const p of planas) {
    const a = p.geo.attributes.position, tris = [];
    for (let t = 0; t < a.count / 3; t++) if ((cen(a, t, k) < mejor.corte) === (Number(parte) === 1)) tris.push(t);
    if (!tris.length) continue;
    const geo = new THREE.BufferGeometry();
    for (const [nombre, attr] of Object.entries(p.geo.attributes)) {
      const n = attr.itemSize, arr = new attr.array.constructor(tris.length * 3 * n);
      tris.forEach((t, i) => arr.set(attr.array.subarray(t * 3 * n, t * 3 * n + 3 * n), i * 3 * n));
      geo.setAttribute(nombre, new THREE.BufferAttribute(arr, n, attr.normalized));
    }
    const m = new THREE.Mesh(geo, p.material); m.name = p.nombre; salida.add(m);
  }
  console.info(`Separé la parte ${parte} del archivo (hueco de ${mejor.hueco.toFixed(2)} en ${mejor.eje})`);
  return salida;
}

// Para que las ruedas giren: busca las llantas, calcula el centro de cada una y separa en su propio
// pivote todos los triángulos que caen dentro de ese cilindro (llanta, rin, tapón).
function separarRuedas(envoltura, def) {
  const patron = new RegExp(def.llantas || "tire|tyre|wheel|rueda|llanta|neum", "i");
  const inv = new THREE.Matrix4().copy(envoltura.matrixWorld).invert();
  const mallas = [];
  envoltura.traverse((o) => { if (o.isMesh) mallas.push(o); });
  // pasa todo a coordenadas del coche, sin jerarquía
  const planas = mallas.map((m) => {
    const geo = aFlotantes(m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    return { geo, material: m.material, esLlanta: patron.test(m.name) || patron.test(m.material?.name || "") };
  });
  const pts = [];
  for (const p of planas) if (p.esLlanta) { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(a, i)); }
  if (pts.length < 12) return 0;
  const ruedas = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const caja = new THREE.Box3();
    for (const v of pts) if (Math.sign(v.x) === sx && Math.sign(v.z) === sz) caja.expandByPoint(v);
    if (caja.isEmpty()) continue;
    const c = caja.getCenter(new THREE.Vector3()), s = caja.getSize(new THREE.Vector3());
    ruedas.push({ c, r: Math.max(s.y, s.z) / 2, x0: caja.min.x - 0.02, x1: caja.max.x + 0.02 });
  }
  if (ruedas.length !== 4) return 0;
  const dentro = (v, w) => v.x >= w.x0 && v.x <= w.x1 && Math.hypot(v.y - w.c.y, v.z - w.c.z) <= w.r * 1.04;
  // arma la nueva jerarquía
  for (const m of mallas) m.removeFromParent();
  envoltura.clear();
  const chasis = new THREE.Group(); chasis.name = "chasis"; envoltura.add(chasis);
  const pivotes = ruedas.map((w, k) => { const g = new THREE.Group(); g.name = "rueda-" + k; g.position.copy(w.c); g.rotation.order = "YXZ"; g.userData.radio = w.r; g.userData.y0 = w.c.y; envoltura.add(g); return g; });
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const p of planas) {
    const a = p.geo.attributes.position, nTri = a.count / 3;
    const destino = new Int8Array(nTri).fill(-1);
    for (let t = 0; t < nTri; t++) {
      for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(a, t * 3 + j);
      for (let k = 0; k < 4; k++) if (v.every((q) => dentro(q, ruedas[k]))) { destino[t] = k; break; }
    }
    for (let k = -1; k < 4; k++) {
      const tris = []; for (let t = 0; t < nTri; t++) if (destino[t] === k) tris.push(t);
      if (!tris.length) continue;
      let geo = new THREE.BufferGeometry();
      for (const [nombre, attr] of Object.entries(p.geo.attributes)) {
        const n = attr.itemSize, arr = new attr.array.constructor(tris.length * 3 * n);
        tris.forEach((t, i) => arr.set(attr.array.subarray(t * 3 * n, t * 3 * n + 3 * n), i * 3 * n));
        geo.setAttribute(nombre, new THREE.BufferAttribute(arr, n, attr.normalized));
      }
      if (k >= 0) geo.translate(-ruedas[k].c.x, -ruedas[k].c.y, -ruedas[k].c.z);
      if (def.ancho) { if (k < 0) geo = abultar(geo, ruedas, def.ancho); else ensancharRueda(geo, ruedas[k], def.ancho); }
      const malla = new THREE.Mesh(mergeVertices(geo, 1e-5), p.material); // con índice se dibuja mucho más rápido
      (k < 0 ? chasis : pivotes[k]).add(malla);
    }
  }
  return 4;
}

// los .glb comprimidos guardan coordenadas como enteros normalizados: se pasan a decimales antes de transformarlas
function aFlotantes(geo) {
  for (const [nombre, attr] of Object.entries(geo.attributes)) {
    if (attr.array instanceof Float32Array && !attr.isInterleavedBufferAttribute) continue;
    const n = attr.itemSize, arr = new Float32Array(attr.count * n);
    for (let i = 0; i < attr.count; i++) for (let j = 0; j < n; j++) arr[i * n + j] = attr.getComponent ? attr.getComponent(i, j) : [attr.getX(i), attr.getY(i), attr.getZ(i), attr.getW(i)][j];
    geo.setAttribute(nombre, new THREE.BufferAttribute(arr, n));
  }
  return geo;
}

// gira las ruedas según los metros recorridos
function rodar(objeto, metros) {
  objeto.traverse((o) => { if (o.name.startsWith("rueda-")) o.rotation.x = metros / o.userData.radio; });
}

// postura de carrera: ladeo (rad, + sube el lado izquierdo), cabeceo, volante (rad, + a la izquierda) y
// cuánto levanta la rueda delantera interior (m)
function postura(objeto, { ladeo = 0, cabeceo = 0, volante = 0, alza = 0 }) {
  const izq = ladeo >= 0 ? 3 : 1;
  objeto.traverse((o) => {
    if (o.name === "chasis") { o.rotation.set(cabeceo, 0, ladeo); o.position.y = alza * 0.42; }
    const m = /^rueda-(\d)$/.exec(o.name); if (!m) return;
    const k = Number(m[1]), del = k % 2 === 1;
    o.position.y = o.userData.y0 + (k === izq ? alza : 0);
    o.rotation.y = del ? volante : 0; o.rotation.z = ladeo * 0.55;
  });
}

function instancia(id) {
  const a = autos[id];
  if (!a) throw new Error("No existe el coche '" + id + "' en el episodio");
  return { objeto: a.plantilla.clone(true), ...a };
}

// ---------- cámaras ----------
function orbital(c, th, r, h) { return new THREE.Vector3(c.x + Math.sin(rad(th)) * r, h, c.z + Math.cos(rad(th)) * r); }

function camaraEstudio(toma, p, info) {
  const L = info.escala, A = info.alto, cx = info.cx || 0;
  const c = new THREE.Vector3(cx, 0, 0);
  const mira = new THREE.Vector3(cx, A * 0.42, 0);
  const e = suave(p), d = toma.distancia || 1, alt = toma.altura;
  let pos;
  switch (toma.camara || "orbita") {
    case "acercamiento": pos = orbital(c, toma.angulo ?? 32, lerp(1.95, 1.12, suaveLargo(p)) * L * d, (alt ?? 0.2) * L); break;
    case "alejamiento": pos = orbital(c, toma.angulo ?? 32, lerp(1.1, 1.9, suaveLargo(p)) * L * d, (alt ?? 0.2) * L); break;
    case "frente": pos = orbital(c, lerp(-10, 10, e) + (toma.angulo || 0), lerp(1.35, 1.15, e) * L * d, (alt ?? 0.09) * L); mira.y = A * 0.38; break;
    case "trasera": pos = orbital(c, 180 + lerp(-14, 14, e) + (toma.angulo || 0), 1.3 * L * d, (alt ?? 0.13) * L); break;
    case "lateral": {
      const lado = toma.lado === "izquierdo" ? -1 : 1;
      pos = new THREE.Vector3(cx + lado * 1.25 * L * d, (alt ?? 0.1) * L, lerp(0.55, -0.55, e) * L);
      mira.z = pos.z * 0.55; break;
    }
    case "cenital": {
      const th = (toma.angulo ?? 20) + (toma.giro ?? 50) * e;
      pos = orbital(c, th, 0.22 * L, (alt ?? 1.75) * L * d); mira.y = 0; break;
    }
    case "detalle": {
      const punto = toma.punto || "frente";
      if (punto === "rueda") { mira.set(cx + info.ancho * 0.5, A * 0.25, info.largo * 0.32); pos = new THREE.Vector3(cx + info.ancho * 0.5 + 1.4 * d, A * 0.32, lerp(info.largo * 0.32 + 1.3, info.largo * 0.32 + 0.4, e)); }
      else if (punto === "trasera") { mira.set(cx, A * 0.55, -info.largo * 0.45); pos = orbital(c, 180 + lerp(-35, -10, e), info.largo * 0.85 * d, A * 0.62); }
      else if (punto === "escalon") { const x = cx + info.ancho * lerp(0.34, 0.12, e); mira.set(x - info.ancho * 0.06, A * 0.54, info.largo * 0.44); pos = new THREE.Vector3(x + 0.62 * d, A * lerp(0.6, 0.68, e), info.largo * 0.5 + 0.95 * d); } // el borde del cofre, casi a su altura
      else if (punto === "perfil") { mira.set(cx, A * 0.5, lerp(0.3, -0.3, e) * info.largo); pos = new THREE.Vector3(cx + info.ancho * 0.5 + 1.6 * d, A * 0.55, lerp(0.42, -0.42, e) * info.largo); }
      else { mira.set(cx, A * 0.45, info.largo * 0.45); pos = orbital(c, lerp(-28, -6, e) + (toma.angulo || 0), info.largo * 0.82 * d, A * 0.6); }
      break;
    }
    case "barrido": { // pasada baja y cerca a lo largo del costado, de adelante hacia atrás
      const lado = toma.lado === "izquierdo" ? -1 : 1;
      pos = new THREE.Vector3(cx + lado * (info.ancho * 0.5 + 2.1 * d), (alt ?? 0.1) * L, lerp(0.65, -0.65, e) * info.largo);
      mira.set(cx, A * 0.42, pos.z * 0.6); break;
    }
    case "giro360": pos = orbital(c, (toma.angulo ?? 0) + 360 * suaveLargo(p), 1.3 * L * d, (alt ?? 0.22) * L); break;
    case "descenso": pos = orbital(c, (toma.angulo ?? 40) + 25 * e, lerp(1.0, 1.3, e) * L * d, lerp(1.6, 0.12, suaveLargo(p)) * L); break;
    case "faros": { mira.set(cx - info.ancho * 0.3, A * 0.5, info.largo * 0.46); pos = orbital(c, lerp(-48, -30, e), info.largo * 0.68 * d, A * 0.55); break; }
    case "rodando": pos = orbital(c, toma.angulo ?? 28, 1.35 * L * d, (alt ?? 0.14) * L); break;
    case "revelar": pos = orbital(c, (toma.angulo ?? 20) + (toma.giro ?? 30) * e, lerp(1.5, 1.25, e) * L * d, (alt ?? 0.18) * L); break;
    default: { // orbita
      const th = (toma.angulo ?? 35) + (toma.giro ?? 55) * e;
      pos = orbital(c, th, 1.28 * L * d, (alt ?? 0.2) * L);
    }
  }
  if (info.vitrina) { pos = orbital(c, lerp(toma.angulo ?? 28, (toma.angulo ?? 28) + (toma.giro ?? 14), e), lerp(6.3, 6.0, e) * L * d, toma.altoCamara ?? 3.4); mira.set(0, toma.miraY ?? 1.05, 0); }
  return { pos, mira };
}

function camaraPista(toma, p, info, z, tLocal, dur) {
  const L = info.largo, e = suave(p);
  const c = new THREE.Vector3(0, 0, z), mira = new THREE.Vector3(0, info.alto * 0.45, z);
  let pos;
  const vaiven = Math.sin(tLocal * 1.3) * 0.08;
  switch (toma.camara || "persecucion") {
    case "lateral": pos = new THREE.Vector3((toma.lado === "izquierdo" ? -1 : 1) * 5.2, 0.85 + vaiven, z + lerp(1.2, -1.2, e)); break;
    case "frontal": pos = new THREE.Vector3(-1.1 + lerp(0, 0.6, e), 0.75, z + lerp(1.75, 2.1, e) * L); break;
    case "baja": pos = new THREE.Vector3(1.9, 0.32, z + lerp(1.4, 0.7, e) * L); mira.set(0, 0.35, z - 0.2 * L); break;
    case "aerea": pos = new THREE.Vector3(lerp(-3, 3, e), lerp(9, 13, e), z + 7); mira.set(0, 0, z + 2); break;
    case "paso": { // cámara fija a un lado: el coche pasa de lejos a cerca
      const v = info.v, zMedio = z - v * tLocal + v * dur * 0.62;
      pos = new THREE.Vector3(6.5, 1.05, zMedio); break;
    }
    case "dron": pos = new THREE.Vector3(lerp(-1.2, 1.2, e), 9, z + 1.2); mira.set(0, 0, z + 1.6); break;
    case "rasante": pos = new THREE.Vector3(0.55, 0.22, z + lerp(1.05, 0.85, e) * L + 1.2); mira.set(0, 0.45, z); break;
    case "helicoptero": pos = orbital(c, (toma.angulo ?? 60) + (toma.giro ?? 120) * e, 16, 9); mira.set(0, 0.4, z); break;
    case "curva": { // al ras del piso, por dentro de la curva: se ve la rueda en el aire
      const lado = (toma.radio || 1) > 0 ? 1 : -1;
      pos = new THREE.Vector3(lado * lerp(2.3, 1.75, e), lerp(0.3, 0.24, e), lerp(3.9, 2.9, e)); mira.set(lado * 0.25, 0.5, lerp(0.2, 0.75, e)); break;
    }
    case "giro": pos = orbital(c, (toma.angulo ?? 140) + (toma.giro ?? -80) * e, 1.45 * L, 0.28 * L + vaiven); break;
    default: // persecucion
      pos = new THREE.Vector3(0.6 + Math.sin(tLocal * 0.6) * 0.35, 1.3 + vaiven, z - 1.55 * L);
      mira.set(0, 0.6, z + 1.6 * L);
  }
  return { pos, mira };
}

// ---------- preparar una toma ----------
function prepararToma(toma) {
  const info = { escala: 4.3, alto: 1.3, largo: 4.3, ancho: 1.8, cx: 0 };
  if (toma.tipo === "estudio" || toma.tipo === "cierre") {
    const c = instancia(toma.coche || ep.cocheDefault);
    colocarEnEstudio(estudio, [c]);
    Object.assign(info, { escala: c.largo, alto: c.alto, largo: c.largo, ancho: c.ancho });
    if (toma.tipo === "cierre") Object.assign(toma, { camara: toma.camara || "orbita", distancia: toma.distancia || 1.45, altura: toma.altura ?? 0.32 });
  } else if (toma.tipo === "comparar" && toma.enFila) { // tres o más, uno al lado del otro
    const l = toma.coches.map((c) => instancia(c)), n = l.length, sep = toma.sep ?? 2.35;
    l.forEach((a, i) => { a.x = (i - (n - 1) / 2) * sep; });
    colocarEnEstudio(estudio, l);
    Object.assign(info, { escala: toma.escala ?? sep * n, alto: Math.max(...l.map((a) => a.alto)), largo: l[0].largo, ancho: sep * n, columnas: l.map((a) => [a.x, a.alto, 0]) });
    toma.camara = toma.camara || "frente"; toma.angulo = toma.angulo ?? 14; toma.altura = toma.altura ?? 0.22; toma.distancia = toma.distancia || 1.3;
  } else if (toma.tipo === "comparar" && toma.coches?.length > 2) { // vitrina: uno sobre otro, el primero hasta arriba
    const l = toma.coches.map((c) => instancia(c)), n = l.length, piso = toma.piso ?? 1.8;
    l.forEach((a, i) => { a.x = 0; a.y = (n - 1 - i) * piso; });
    colocarEnEstudio(estudio, l);
    info.niebla = toma.niebla ?? [20, 30]; // penumbra: el fondo del coche se pierde en lo oscuro
    Object.assign(info, { escala: l[0].largo, alto: l[0].alto, largo: l[0].largo, ancho: l[0].ancho, vitrina: true, puestos: l.map((a) => [0, a.y + a.alto, 0]) });
  } else if (toma.tipo === "comparar") {
    const ids = toma.coches || [ep.cocheDefault, ep.cocheDefault];
    const a = instancia(ids[0]), b = instancia(ids[1]);
    const sep = Math.max(a.ancho, b.ancho) * 0.62 + 0.35;
    a.x = -sep; b.x = sep;
    colocarEnEstudio(estudio, [a, b]);
    Object.assign(info, { escala: Math.max(a.largo, b.largo) * 1.25, alto: Math.max(a.alto, b.alto), largo: Math.max(a.largo, b.largo), ancho: sep * 2 + a.ancho, sep });
    toma.camara = toma.camara || "frente"; toma.angulo = toma.angulo ?? 14; toma.altura = toma.altura ?? 0.22; toma.distancia = toma.distancia || 1.3;
  } else if (toma.tipo === "boceto") {
    const id = toma.coche || ep.cocheDefault, a = autos[id];
    if (!lineas[id]) lineas[id] = cocheEnLineas(a.plantilla, toma.color || ep.colorLineas);
    boceto.coches.clear(); boceto.coches.add(lineas[id].grupo); lineasActuales = lineas[id];
    Object.assign(info, { escala: a.largo, alto: a.alto, largo: a.largo, ancho: a.ancho });
    toma.camara = toma.camara || "orbita"; toma.angulo = toma.angulo ?? 72; toma.giro = toma.giro ?? 22; toma.altura = toma.altura ?? 0.16; toma.distancia = toma.distancia || 0.85;
  } else if (toma.tipo === "pista" || toma.tipo === "lugar") {
    const mundo = toma.tipo === "pista" ? pistas[toma.fondo || "circuito-recta"] : lugares[toma.sitio];
    mundo.coches.clear();
    const c = instancia(toma.coche || ep.cocheDefault);
    const g = new THREE.Group(); g.add(c.objeto);
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(c.ancho * 1.75, c.largo * 1.38), estudio.sombra.material.clone());
    sombra.material.opacity = 0.85; sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.012; sombra.renderOrder = 2; g.add(sombra);
    if (toma.equipo === "medidor") c.objeto.add(medidor(c));
    if (toma.humo && ep.estilo === "caricatura") { const h = humoDibujado(c.largo, toma.humo === true ? {} : toma.humo); h.name = "humo"; g.add(h); }
    mundo.coches.add(g); cocheEnPista = g; g.visible = !toma.sinCoche;
    // "fila": más coches formados detrás, como recién salidos de la fábrica
    for (let i = 1; i < (toma.fila || 1); i++) {
      const cf = Array.isArray(toma.cocheFila) ? toma.cocheFila[(i - 1) % toma.cocheFila.length] : toma.cocheFila, o = (cf ? instancia(cf).objeto : g).clone(true), lado = i % 2 ? 1 : -1, n = Math.ceil(i / 2);
      const gr = rad(toma.giroCoche ?? 0), x = lado * n * (toma.sepX ?? 2.5), z = n * (toma.sepZ ?? 0);
      if (toma.parrilla) o.position.set((toma.x ?? 0) + (i % 2 ? toma.sepX ?? 3 : 0), 0, (toma.z ?? 5.4) + i * (toma.sepZ ?? 3.4)); // formación de salida, dos filas
      else o.position.set((toma.x ?? 0) + x, 0, (toma.z ?? 5.4) + z); o.rotation.y = gr; mundo.coches.add(o);
    }
    Object.assign(info, { largo: c.largo, escala: c.largo, alto: c.alto, ancho: c.ancho, v: (toma.velocidad ?? 110) / 3.6 });
  }
  return info;
}

// ---------- API para render.mjs ----------
window.__preparar = async (datos) => {
  ep = datos.episodio; W = datos.ancho; H = datos.alto;
  renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  revelar = crearRevelado(renderer, W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById("lienzo").appendChild(renderer.domElement);
  const vertical = H > W;
  camara = new THREE.PerspectiveCamera(30, W / H, 0.05, 2500);
  // mismo encuadre horizontal en los dos formatos: en vertical sobra cielo y piso para los textos
  const hfov = vertical ? 54 : 44;
  camara.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(rad(hfov / 2)) / camara.aspect));
  if (!vertical) camara.fov = 26;
  camara.updateProjectionMatrix();

  await Promise.all(["900 20px Montserrat", "italic 900 20px Montserrat"].map((f) => document.fonts.load(f)));
  for (const [id, def] of Object.entries(ep.coches)) await cargarCoche(id, def);
  if (ep.estilo === "caricatura") conPintura(true);
  estudio = ep.estilo === "caricatura" ? estudioDibujado(sombraContacto(), W, H) : ep.tema === "taller" ? crearTaller(renderer, ep.estudio || {}) : crearEstudio(renderer, ep.estudio || {});
  boceto = crearBoceto(ep.boceto || {});
  // "luego": segundo plano dentro de la misma toma (corte a otro ángulo mientras sigue la misma frase)
  for (const t of ep.tomas) if (t.luego) { const en = t.luego.en ?? 0.5; t.sub = { ...t.luego, inicio: t.inicio + en * t.duracion, duracion: (1 - en) * t.duracion }; }
  for (const t of ep.tomas.flatMap((x) => (x.sub ? [x, x.sub] : [x]))) {
    if (t.tipo === "pista") { t.fondo ??= t.cielo === "dia" ? "circuito-recta-dia" : "circuito-recta"; pistas[t.fondo] ??= ep.estilo === "caricatura" ? pistaDibujada(t.fondo === "desierto" ? "desierto" : t.fondo === "campo") : await crearCarretera(renderer, t.fondo); }
    if (t.tipo === "lugar") { t.sitio = t.lugar + (t.hacia ?? ""); lugares[t.sitio] ??= SETS[t.lugar] ? await SETS[t.lugar](renderer, ep, null, autos) : await crearLugar(renderer, t.lugar, t.hacia); }
  }

  capas = crearCapas(document.getElementById("capas"), ep, { W, H, vertical });
  await capas.listo;
  await Promise.all(["800 20px Montserrat", "900 20px Montserrat", "200 20px Inter", "300 20px Inter", "400 20px Inter", "600 20px Inter", "20px \"Instrument Serif\"", "italic 20px \"Instrument Serif\"", "400 20px \"JetBrains Mono\"", "500 20px \"JetBrains Mono\""].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  return true;
};

let infoToma = null;
const salidaSuave = (t) => 1 - Math.pow(1 - t, 3);
const onda = (t, a, b, c) => Math.sin(t * a) * 0.5 + Math.sin(t * b + 1.7) * 0.3 + Math.sin(t * c + 4.1) * 0.2; // pulso de cámara en mano

// deja la escena y la cámara de esta toma como están en el instante tl; devuelve qué mundo dibujar
function posar(toma, tl, i) {
  const p = Math.min(1, Math.max(0, tl / toma.duracion)), t = toma.inicio + tl;
  let mundo, cam, exp = 1, mano = 0.004;
  if (toma.tipo === "pista") {
    mundo = pistas[toma.fondo];
    const L = infoToma, v = L.v, s = v * t, radio = toma.radio ? 1 / toma.radio : 0;
    // la curva entra y sale con el tiempo de la toma
    const ent = radio ? suave(tl / 0.7) : 0, k = radio * ent, fuerza = Math.min(1, Math.abs(v * v * radio) / 9) * ent * Math.sign(radio || 1);
    const rumbo = v * radio * Math.max(0, tl - 0.35) + rad(toma.rumbo || 0);
    mundo.seguir(s, k, rumbo);
    const alza = toma.tresRuedas ? toma.tresRuedas * suave((tl - toma.duracion * 0.22) / 0.55) * (1 + 0.12 * Math.sin(t * 7)) : 0;
    cocheEnPista.position.set((toma.carril || 0) + onda(t, 1.1, 0.7, 1.9) * 0.05, 0, 0);
    cocheEnPista.rotation.y = fuerza * -0.05 + onda(t, 1.3, 2.1, 0.6) * 0.004;
    rodar(cocheEnPista, s);
    postura(cocheEnPista, { ladeo: fuerza * 0.05 + (alza ? 0.022 * Math.sign(fuerza || 1) : 0) + onda(t, 9, 13, 21) * 0.0035, cabeceo: -alza * 0.16 + onda(t, 8, 14.5, 23) * 0.0035, volante: k * 2.35 * 1.6 - fuerza * 0.03, alza });
    cocheEnPista.getObjectByName("humo")?.userData.mover(t);
    cam = camaraPista(toma, p, infoToma, 0, tl, toma.duracion);
    mano = 0.012;
  } else if (toma.tipo === "lugar") {
    mundo = lugares[toma.sitio];
    const r = recorrido(toma, tl, p);
    cocheEnPista.position.set(r.x, 0, r.z); cocheEnPista.rotation.y = r.rumbo;
    rodar(cocheEnPista, r.metros); mundo.alMover?.(tl, r.metros);
    postura(cocheEnPista, r);
    mundo.seguirSol(cocheEnPista.position); cocheEnPista.getObjectByName("humo")?.userData.mover(t);
    cam = camaraLugar(toma, p, tl, infoToma, r);
    mano = r.metros ? 0.012 : 0.005;
  } else if (toma.tipo === "boceto") {
    mundo = boceto;
    const L = infoToma.largo;
    lineasActuales.plano.constant = lerp(-L * 0.3, L / 2 + 0.05, suave(tl / Math.max(1, toma.duracion * 0.6)));
    cam = camaraEstudio(toma, p, infoToma);
  } else {
    mundo = estudio;
    // "rodando": el coche entra al estudio y se detiene; las ruedas giran lo que avanza
    let zc = 0;
    if (toma.camara === "rodando") zc = -(1 - salidaSuave(Math.min(1, tl / Math.max(1.2, toma.duracion * 0.8)))) * infoToma.largo * 2.2;
    estudio.coches.position.z = zc; estudio.sombra.position.z = zc; rodar(estudio.coches, zc);
    // las luces del estudio se mueven: el brillo recorre la carrocería
    estudio.escena.environmentRotation.set(lerp(-0.55, 0.55, suave(p)), (toma.luz ?? 0) + lerp(-0.35, 0.35, p), 0);
    cam = camaraEstudio(toma, p, infoToma);
    exp = (ep.tema === "taller" ? 1.5 : 1.0) * (toma.camara === "revelar" ? lerp(0.03, 1, suave(tl / 1.6)) : 1);
  }
  if (toma.abre) mundo.coches?.traverse((o) => { if (o.name === "bisagra") o.rotation.x = -rad(lerp(toma.abre[0], toma.abre[1], suave(Math.min(1, Math.max(0, (tl - (toma.abreEn ?? 0.3)) / (toma.abreDura ?? 1.6)))))); });
  camara.position.copy(cam.pos);
  camara.position.x += onda(t, 1.7, 2.9, 4.3) * mano; camara.position.y += onda(t + 9, 1.9, 3.1, 4.7) * mano;
  camara.lookAt(cam.mira);
  // cada corte entra con un pequeño empujón de lente
  if (estudio?.escena.fog) { const n = estudio.escena.fog; n.lejos ??= [n.near, n.far, n.density]; if (infoToma?.niebla) [n.near, n.far] = infoToma.niebla; else [n.near, n.far, n.density] = n.lejos; }
  camara.zoom = (cam.zoom || 1) * (toma.zoom || 1) * (1 + (toma.golpe ?? 0.07) * Math.exp(-tl * 7));
  camara.updateProjectionMatrix();
  // foco: mueve la cámara dentro del lente alrededor del punto enfocado
  if (toma.desenfoque && i != null) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / MUESTRAS_FOCO) * toma.desenfoque * 0.012;
    const der = new THREE.Vector3(1, 0, 0).applyQuaternion(camara.quaternion), arr = new THREE.Vector3(0, 1, 0).applyQuaternion(camara.quaternion);
    camara.position.addScaledVector(der, Math.cos(a) * r).addScaledVector(arr, Math.sin(a) * r); camara.lookAt(cam.mira);
  }
  camara.updateMatrixWorld(true);
  return { mundo, exp };
}
const MUESTRAS_FOCO = 10;

// por dónde va el coche en un lugar fijo
function recorrido(toma, tl, p) {
  const v = infoToma.v, x0 = toma.x ?? 0, z0 = toma.z ?? 5.4, giro = rad(toma.giroCoche ?? 0);
  if (toma.mueve === "pasa") { // cruza frente a la cámara a lo largo de z
    const s = toma.haciaFondo ? 1 : -1, paso = toma.paso ?? 0.6, z = s * v * (tl - toma.duracion * paso);
    return { x: x0, z, rumbo: s > 0 ? 0 : Math.PI, metros: v * tl + 0.001, ladeo: onda(tl, 9, 13, 21) * 0.004, cabeceo: onda(tl, 8, 14, 23) * 0.004 };
  }
  if (toma.mueve === "curva") { // arco alrededor de un centro: entra lejos, pasa cerca, sale
    const R = toma.radio ?? 22, sen = toma.sentido ?? 1, th = sen * (v / R) * (tl - toma.duracion * (toma.paso ?? 0.5));
    const cx = toma.cx ?? 0, cz = toma.cz ?? (5 + R), al = (toma.tresRuedas || 0) * suave((tl - toma.duracion * 0.12) / 0.5);
    return { x: cx + Math.sin(th) * R, z: cz - Math.cos(th) * R, rumbo: Math.PI / 2 * sen - th, metros: v * tl + 0.001, ladeo: -sen * (0.05 + (al ? 0.022 : 0)), cabeceo: -al * 0.16, volante: -sen * 0.09, alza: al };
  }
  if (toma.mueve === "llega") {
    const f = salidaSuave(Math.min(1, tl / (toma.duracion * 0.7))), d = (1 - f) * (toma.desde ?? 9);
    return { x: x0 - Math.sin(giro) * d, z: z0 - Math.cos(giro) * d, rumbo: giro, metros: -d, cabeceo: 0.012 * Math.sin(Math.min(1, tl / (toma.duracion * 0.7)) * Math.PI) };
  }
  if (toma.mueve === "avanza") { // velocidad pareja en línea recta: "tramo": [desde, hasta] en metros respecto a x, z
    const [d0, d1] = toma.tramo || [-4, 2], d = lerp(d0, d1, Math.min(1, tl / toma.duracion)); return { x: x0 + Math.sin(giro) * d, z: z0 + Math.cos(giro) * d, rumbo: giro, metros: d, cabeceo: onda(tl, 8, 14, 23) * 0.002, ladeo: onda(tl, 9, 13, 21) * 0.002 };
  }
  if (toma.mueve === "rodillos") return { x: x0, z: z0, rumbo: giro, metros: v * tl, cabeceo: onda(tl, 9, 15, 22) * 0.0012, ladeo: onda(tl, 8, 13, 21) * 0.001 }; // rueda sin avanzar
  return { x: x0, z: z0, rumbo: giro, metros: 0 };
}

function camaraLugar(toma, p, tl, info, r) {
  const e = suave(p), c = new THREE.Vector3(r.x, info.alto * (toma.miraAlto ?? 0.45), r.z);
  if (toma.mira) { const m = toma.mira, q = toma.miraA || m; c.set(lerp(m[0], q[0], e), lerp(m[1], q[1], e), lerp(m[2], q[2], e)); } // mirada fija: el coche cruza el cuadro
  c.x += Math.sin(r.rumbo) * info.largo * (toma.miraLargo || 0); c.z += Math.cos(r.rumbo) * info.largo * (toma.miraLargo || 0);
  const de = toma.de || [-0.8, 1.15, 0], a = toma.a || [0.8, 0.95, 0.4];
  const pos = new THREE.Vector3(lerp(de[0], a[0], e), lerp(de[1], a[1], e), lerp(de[2], a[2], e));
  if (toma.mueve === "pasa" || toma.mueve === "curva") { // persigue al coche y cierra el lente cuando está lejos
    const d = pos.distanceTo(c); c.y += Math.min(0.25, d * 0.01);
    return { pos, mira: c, zoom: Math.min(toma.zoomMax ?? 3.2, Math.max(1, d / (toma.encuadre ?? 7))) };
  }
  return { pos, mira: c };
}

window.__cuadro = (t) => {
  const i = ep.tomas.findIndex((x) => t >= x.inicio && t < x.inicio + x.duracion);
  const entera = ep.tomas[i < 0 ? ep.tomas.length - 1 : i], toma = entera.sub && t >= entera.sub.inicio ? entera.sub : entera;
  // si una foto tapa toda la pantalla no hace falta dibujar el 3D
  const tapa = entera.fotos?.some((f, k) => { const n = entera.fotos.length, a = (f.en?.[0] ?? k / n) * entera.duracion, b = (f.en?.[1] ?? (k + 1) / n) * entera.duracion, x = t - entera.inicio; return x > a + 0.42 && (x < b || b >= entera.duracion - 0.01); });
  if (toma !== tomaActual) { tomaActual = toma; infoToma = TIPOS_3D.has(toma.tipo) ? prepararToma(toma) : null; if (infoToma) estudio.poner?.(toma); if (infoToma && ep.estilo === "caricatura" && toma.tipo !== "boceto") dibujada(posar(toma, 0, null).mundo, { noche: toma.lugar === "callejon" }); }
  const tl = t - toma.inicio;

  let proyectar = null;
  if (infoToma && !tapa) {
    const corre = toma.tipo === "pista" || (toma.tipo === "lugar" && (toma.mueve === "pasa" || toma.mueve === "curva"));
    const n = Math.max(1, ep.rapido ? 1 : corre ? (toma.muestras ?? 5) : toma.desenfoque ? MUESTRAS_FOCO : 1);
    const { exp, mundo: mun } = posar(toma, tl, null), dibujo = ep.estilo === "caricatura" && toma.tipo !== "boceto" ? { sinLinea: mun.sinLinea, ex: toma.luzDibujo ?? 1 } : null;
    const obturador = corre ? 0.55 / (ep.fps || 30) : 0;
    if (!window.__soloCapas) revelar(n, (k) => { const m = dibujo ? Math.max(n, 4) : n, r = posar(toma, tl + (m > 1 ? (k / m - 0.5) * obturador : 0), n > 1 ? k : null); r.mundo.mirarA?.(camara.position); return { escena: r.mundo.escena, camara }; },
      { exposicion: exp * (toma.exposicion ?? 1), brillo: toma.brillo ?? (toma.tipo === "boceto" ? 0.5 : toma.tipo === "lugar" ? 0.16 : 0.28), vineta: ep.vineta ?? 0.45, dibujo });
    posar(toma, tl, null);
    renderer.domElement.style.visibility = window.__soloCapas ? "hidden" : "visible";
    proyectar = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camara); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  } else {
    renderer.domElement.style.visibility = "hidden";
  }
  capas.actualizar(entera, t - entera.inicio, t, { proyectar, info: infoToma });
};
window.__listo = true;

// medición: cuánto cuesta cada parte (render.mjs --medir <segundo>)
window.__medir = (t) => {
  window.__cuadro(t); const gl = renderer.getContext(), px = new Uint8Array(4), mundo = posar(tomaActual, t - tomaActual.inicio, null).mundo, r = {};
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const cron = (n) => { const a = performance.now(); for (let i = 0; i < 2; i++) { renderer.setRenderTarget(rt); renderer.render(mundo.escena, camara); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.HALF_FLOAT, new Uint16Array(4)); gl.finish(); } r[n] = Math.round((performance.now() - a) / 2) + " ms · " + renderer.info.render.triangles + " tri · " + renderer.info.render.calls; };
  renderer.shadowMap.autoUpdate = false; cron("todo");
  mundo.escena.children.forEach((o, i) => { if (!o.visible) return; o.visible = false; cron("sin " + (o.name || o.type) + i); o.visible = true; });
  return r;
};

// ---------- puente a Blender (render.mjs --exportar carpeta): poses por cuadro y piezas en GLB ----------
const vistas = new Map();
window.__pose = (t) => {
  const i = ep.tomas.findIndex((x) => t >= x.inicio && t < x.inicio + x.duracion), entera = ep.tomas[i < 0 ? ep.tomas.length - 1 : i], esSub = !!(entera.sub && t >= entera.sub.inicio), toma = esSub ? entera.sub : entera;
  if (!TIPOS_3D.has(toma.tipo)) return null;
  if (toma !== tomaActual) { tomaActual = toma; infoToma = prepararToma(toma); estudio.poner?.(toma); }
  const tl = t - toma.inicio, { mundo } = posar(toma, tl, null), M = [], P = [], ix = new Map(); mundo.escena.updateMatrixWorld(true);
  mundo.coches?.traverseVisible((o) => { if (!o.isMesh || (o.material.type === "MeshBasicMaterial" && o.geometry.type === "PlaneGeometry")) return; const id = o.geometry.uuid.slice(0, 8) + [].concat(o.material)[0].uuid.slice(0, 8); if (!vistas.has(id)) vistas.set(id, o); const m = o.matrixWorld.elements.map((x) => +x.toFixed(5)), c = m.join(); if (!ix.has(c)) { ix.set(c, M.length); M.push(m); } P.push([id, ix.get(c)]); });
  const v = infoToma.v ?? 0, radio = toma.tipo === "pista" && toma.radio ? 1 / toma.radio : 0;
  return { toma: ep.tomas.indexOf(entera), sub: esSub, tipo: toma.tipo, fondo: toma.fondo ?? toma.lugar ?? null, tl, dur: toma.duracion, cam: camara.matrixWorld.elements.map((x) => +x.toFixed(5)), fov: camara.getEffectiveFOV(), M, P, s: v * t, k: radio * (radio ? suave(tl / 0.7) : 0), rumbo: v * radio * Math.max(0, tl - 0.35) + rad(toma.rumbo || 0) };
};
const aGLB = async (raiz) => { const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js"); const b = await new GLTFExporter().parseAsync(raiz, { binary: true, onlyVisible: false, maxTextureSize: 2048 }); const u = new Uint8Array(b); let q = ""; for (let i = 0; i < u.length; i += 32768) q += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(q); };
const paraGLB = (m) => { const n = new THREE.MeshPhysicalMaterial(); n.name = m.name || m.type; if (m.color) n.color.copy(m.color); for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "alphaMap", "roughness", "metalness", "opacity", "transparent", "alphaTest", "side", "emissive", "emissiveMap", "emissiveIntensity", "clearcoat"]) if (m[k] != null) { if (m[k].isColor) n[k].copy(m[k]); else n[k] = m[k]; } if (m.isMeshBasicMaterial) { n.emissive.copy(m.color); n.emissiveMap = m.map; n.color.set(0); n.map = m.transparent ? m.map : null; n.name = "luz_" + n.name; } return n; };
window.__piezas = async () => { const g = new THREE.Group(), mats = new Map(); const mt = (m) => { if (!mats.has(m)) mats.set(m, paraGLB(m)); return mats.get(m); }; for (const [id, o] of vistas) { const m = new THREE.Mesh(o.geometry, Array.isArray(o.material) ? o.material.map(mt) : mt(o.material)); m.name = id; g.add(m); } return aGLB(g); };
window.__lugar = async (nombre) => {
  const L = lugares[nombre]; if (!L) return null; const g = new THREE.Group(), mats = new Map(); L.escena.updateMatrixWorld(true);
  const v = (o) => { if (o === L.coches || o.isLight || !o.visible) return; if (o.isMesh && o.material.type !== "ShaderMaterial" && o.material.type !== "ShadowMaterial" && !(o.geometry.type === "SphereGeometry" && o.geometry.parameters.radius > 100)) { if (!mats.has(o.material)) mats.set(o.material, paraGLB(o.material)); const n = o.clone(false); n.material = mats.get(o.material); n.matrixAutoUpdate = false; n.matrix.copy(o.matrixWorld); g.add(n); } o.children.forEach(v); };
  L.escena.children.forEach(v); return aGLB(g);
};
