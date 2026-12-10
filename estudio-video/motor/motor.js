// Motor de render: arma las escenas 3D y los textos de cada toma y dibuja el cuadro del segundo que le pidan.
// render.mjs lo maneja desde Chromium: llama __preparar(datos) una vez y __cuadro(t) para cada cuadro.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { crearEstudio, crearTaller, crearBoceto, cocheEnLineas, colocarEnEstudio, crearPista, lerp, suave, suaveLargo } from "./mundos.js";
import { crearCapas } from "./capas.js";

const TIPOS_3D = new Set(["estudio", "pista", "comparar", "cierre", "boceto"]);
let renderer, camara, ep, W, H, capas;
const autos = {};          // id -> { plantilla, largo, ancho, alto }
let estudio = null, boceto = null, lineasActuales = null;
const lineas = {};    // id -> líneas del coche para el boceto
const pistas = {};         // cielo -> mundo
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
  caja = new THREE.Box3().setFromObject(g);
  const centro = caja.getCenter(new THREE.Vector3());
  g.position.set(-centro.x, -caja.min.y, -centro.z);
  const envoltura = new THREE.Group(); envoltura.add(g);
  t = caja.getSize(new THREE.Vector3());

  const pintura = new RegExp(def.pintura || "body|paint|carroc|pintura", "i");
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m && pintura.test(m.name || "") && m.isMeshStandardMaterial) {
      const nuevo = new THREE.MeshPhysicalMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(nuevo, m);
      if (def.color) { nuevo.color.set(def.color); nuevo.map = def.conTextura ? m.map : null; }
      nuevo.clearcoat = 1; nuevo.clearcoatRoughness = 0.06;
      nuevo.metalness = def.metalico != null ? def.metalico : Math.min(m.metalness, 0.5);
      nuevo.roughness = def.aspereza != null ? def.aspereza : Math.min(m.roughness, 0.35);
      o.material = nuevo;
    }
  });
  envoltura.updateMatrixWorld(true);
  const ruedas = def.ruedasGiran === false ? 0 : separarRuedas(envoltura, def);
  autos[id] = { plantilla: envoltura, largo: t.z, ancho: t.x, alto: t.y, ruedas };
  console.info(`Coche "${id}": ${t.z.toFixed(2)} m de largo · ruedas que giran: ${ruedas ? "sí" : "no (no encontré las llantas; usa \"llantas\": \"nombre-del-material\")"}`);
}

// Algunos archivos traen dos coches juntos en las mismas mallas (p. ej. alfa-pair.glb: uno de carreras
// y otro con cofre y puertas abiertas). Busca el hueco más grande entre ellos sobre el piso y se queda
// con un lado: "parte": 1 es el de coordenada menor, 2 el de mayor.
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
  const pivotes = ruedas.map((w, k) => { const g = new THREE.Group(); g.name = "rueda-" + k; g.position.copy(w.c); g.userData.radio = w.r; envoltura.add(g); return g; });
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
      const geo = new THREE.BufferGeometry();
      for (const [nombre, attr] of Object.entries(p.geo.attributes)) {
        const n = attr.itemSize, arr = new attr.array.constructor(tris.length * 3 * n);
        tris.forEach((t, i) => arr.set(attr.array.subarray(t * 3 * n, t * 3 * n + 3 * n), i * 3 * n));
        geo.setAttribute(nombre, new THREE.BufferAttribute(arr, n, attr.normalized));
      }
      const malla = new THREE.Mesh(geo, p.material);
      if (k < 0) envoltura.add(malla);
      else { geo.translate(-ruedas[k].c.x, -ruedas[k].c.y, -ruedas[k].c.z); pivotes[k].add(malla); }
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
  } else if (toma.tipo === "pista") {
    const mundo = pistas[toma.cielo || "dia"];
    mundo.coches.clear();
    const c = instancia(toma.coche || ep.cocheDefault);
    const g = new THREE.Group(); g.add(c.objeto);
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(c.ancho * 1.3, c.largo * 1.12), estudio.sombra.material.clone());
    sombra.material.opacity = 0.75; sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.02; g.add(sombra);
    mundo.coches.add(g); cocheEnPista = g;
    Object.assign(info, { largo: c.largo, alto: c.alto, ancho: c.ancho, v: (toma.velocidad ?? 110) / 3.6 });
  }
  return info;
}

// ---------- API para render.mjs ----------
window.__preparar = async (datos) => {
  ep = datos.episodio; W = datos.ancho; H = datos.alto;
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById("lienzo").appendChild(renderer.domElement);
  const vertical = H > W;
  camara = new THREE.PerspectiveCamera(30, W / H, 0.05, 2500);
  // mismo encuadre horizontal en los dos formatos: en vertical sobra cielo y piso para los textos
  const hfov = vertical ? 54 : 44;
  camara.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(rad(hfov / 2)) / camara.aspect));
  if (!vertical) camara.fov = 26;
  camara.updateProjectionMatrix();

  for (const [id, def] of Object.entries(ep.coches)) await cargarCoche(id, def);
  estudio = ep.tema === "taller" ? crearTaller(renderer, ep.estudio || {}) : crearEstudio(renderer, ep.estudio || {});
  boceto = crearBoceto(ep.boceto || {});
  for (const t of ep.tomas) if (t.tipo === "pista" && !pistas[t.cielo || "dia"]) pistas[t.cielo || "dia"] = crearPista(renderer, t.cielo || "dia");

  capas = crearCapas(document.getElementById("capas"), ep, { W, H, vertical });
  await capas.listo;
  await Promise.all(["200 20px Inter", "300 20px Inter", "400 20px Inter", "600 20px Inter", "20px \"Instrument Serif\"", "italic 20px \"Instrument Serif\"", "400 20px \"JetBrains Mono\"", "500 20px \"JetBrains Mono\""].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  return true;
};

let infoToma = null;
const salidaSuave = (t) => 1 - Math.pow(1 - t, 3);
window.__cuadro = (t) => {
  const i = ep.tomas.findIndex((x) => t >= x.inicio && t < x.inicio + x.duracion);
  const toma = ep.tomas[i < 0 ? ep.tomas.length - 1 : i];
  if (toma !== tomaActual) { tomaActual = toma; infoToma = TIPOS_3D.has(toma.tipo) ? prepararToma(toma) : null; }
  const tl = t - toma.inicio, p = Math.min(1, tl / toma.duracion);

  let proyectar = null;
  if (infoToma) {
    let mundo, cam;
    if (toma.tipo === "pista") {
      mundo = pistas[toma.cielo || "dia"];
      const z = infoToma.v * t;
      cocheEnPista.position.set(0, Math.sin(t * 9) * 0.004, z);
      rodar(cocheEnPista, z);
      mundo.seguir(z);
      cam = camaraPista(toma, p, infoToma, z, tl, toma.duracion);
      renderer.toneMappingExposure = mundo.exposicion;
    } else if (toma.tipo === "boceto") {
      mundo = boceto;
      const L = infoToma.largo;
      lineasActuales.plano.constant = lerp(-L / 2 - 0.05, L / 2 + 0.05, suaveLargo(tl / Math.max(1, toma.duracion * 0.75)));
      cam = camaraEstudio(toma, p, infoToma);
      renderer.toneMappingExposure = 1.0;
    } else {
      mundo = estudio;
      // "rodando": el coche entra al estudio y se detiene; las ruedas giran lo que avanza
      let zc = 0;
      if (toma.camara === "rodando") zc = -(1 - salidaSuave(Math.min(1, tl / Math.max(1.2, toma.duracion * 0.8)))) * infoToma.largo * 2.2;
      estudio.coches.position.z = zc; estudio.sombra.position.z = zc; rodar(estudio.coches, zc);
      cam = camaraEstudio(toma, p, infoToma);
      renderer.toneMappingExposure = (ep.tema === "taller" ? 1.1 : 1.0) * (toma.camara === "revelar" ? lerp(0.04, 1, suave(tl / 2)) : 1);
    }
    camara.position.copy(cam.pos); camara.lookAt(cam.mira);
    renderer.domElement.style.visibility = "visible";
    renderer.render(mundo.escena, camara);
    proyectar = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camara); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  } else {
    renderer.domElement.style.visibility = "hidden";
  }
  capas.actualizar(toma, tl, t, { proyectar, info: infoToma });
};
window.__listo = true;
