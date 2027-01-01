// Mundos 3D: el estudio blanco con piso espejo y la pista (día o atardecer).
// Todo se calcula a partir del tiempo, sin animaciones propias, para que cada cuadro salga igual siempre.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// ---------- utilidades ----------
export function lerp(a, b, t) { return a + (b - a) * t; }
export function suave(t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
export function suaveLargo(t) { t = Math.min(1, Math.max(0, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function azar(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function texturaLienzo(w, h, dibujar, repetir = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  dibujar(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8;
  return t;
}

export function sombraContacto() {
  // mancha oscura difusa bajo el coche
  return texturaLienzo(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, "rgba(0,0,0,0.85)"); r.addColorStop(0.45, "rgba(0,0,0,0.45)"); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }, false);
}

// ---------- ESTUDIO ----------
// Fondo gris claro sin horizonte, piso que refleja el coche (copia en espejo bajo un piso semitransparente).
export function crearEstudio(renderer, opciones = {}) {
  const fondo = new THREE.Color(opciones.fondo || "#e6e7e9");
  const escena = new THREE.Scene();
  escena.background = fondo;
  escena.fog = new THREE.Fog(fondo, 14, 46);

  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 1.0;

  const piso = new THREE.Mesh(
    new THREE.CircleGeometry(80, 64),
    new THREE.MeshBasicMaterial({ color: fondo.clone().offsetHSL(0, 0, 0.015), transparent: true, opacity: opciones.reflejo != null ? 1 - opciones.reflejo : 0.8, depthWrite: false })
  );
  piso.rotation.x = -Math.PI / 2; piso.renderOrder = 1;
  escena.add(piso);

  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraContacto(), transparent: true, opacity: 0.55, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.004; sombra.renderOrder = 2;
  escena.add(sombra);

  const clave = new THREE.DirectionalLight(0xffffff, 1.4); clave.position.set(4, 9, 5); escena.add(clave);
  const relleno = new THREE.HemisphereLight(0xffffff, 0xcfd2d6, 0.6); escena.add(relleno);

  const coches = new THREE.Group(); escena.add(coches);
  return { escena, piso, sombra, coches, tipo: "estudio" };
}

// Pone en el estudio los coches de la toma: cada uno con su copia en espejo.
export function colocarEnEstudio(estudio, lista) {
  estudio.coches.clear();
  let minX = Infinity, maxX = -Infinity, maxL = 0, maxA = 0;
  for (const c of lista) {
    const g = new THREE.Group();
    g.add(c.objeto);
    if (c.y) { // sobre una repisa: sin reflejo en el piso
      const rep = new THREE.Mesh(new THREE.BoxGeometry(c.ancho + 0.7, 0.035, c.largo + 0.5), new THREE.MeshStandardMaterial({ color: "#15171b", roughness: 0.35, metalness: 0.6 })); rep.position.y = -0.02; rep.receiveShadow = true; g.add(rep);
      const luz = new THREE.SpotLight("#fff4e6", 110, 14, 0.75, 0.9, 2); luz.position.set(2.6, 3.4, 4.6); luz.target.position.set(0, 0.6, 0.6); g.add(luz, luz.target);
    } else if (!estudio.sinReflejo) { const espejo = c.objeto.clone(); espejo.scale.y *= -1; espejo.position.y = -espejo.position.y; g.add(espejo); }
    g.position.set(c.x || 0, c.y || 0, c.z || 0);
    g.rotation.y = c.giro || 0;
    estudio.coches.add(g);
    minX = Math.min(minX, (c.x || 0) - c.ancho / 2); maxX = Math.max(maxX, (c.x || 0) + c.ancho / 2);
    maxL = Math.max(maxL, c.largo); maxA = Math.max(maxA, c.ancho);
  }
  estudio.sombra.scale.set((maxX - minX) * 1.25, 1, maxL * 1.15);
  estudio.sombra.position.x = (minX + maxX) / 2;
}

// ---------- PISTA ----------
const CIELOS = {
  dia:       { alto: "#5d8fd6", horizonte: "#dfe9f3", sol: "#fff6e0", solAltura: 0.55, suelo: "#55773f", luz: "#ffffff", luzI: 2.2, niebla: [60, 420], asfalto: 74, exposicion: 1.0 },
  atardecer: { alto: "#3b3f73", horizonte: "#f59a5a", sol: "#ffcf8a", solAltura: 0.06, suelo: "#3b4a2c", luz: "#ffb070", luzI: 2.6, niebla: [40, 360], asfalto: 48, exposicion: 1.05 },
  nublado:   { alto: "#8a9099", horizonte: "#d2d5d9", sol: "#ffffff", solAltura: 0.4, suelo: "#4d6340", luz: "#f2f4f7", luzI: 1.4, niebla: [30, 300], asfalto: 62, exposicion: 1.0 },
  noche:     { alto: "#05070f", horizonte: "#1b2440", sol: "#cfd8ff", solAltura: 0.3, suelo: "#141a12", luz: "#a9b8ff", luzI: 0.6, niebla: [20, 200], asfalto: 30, exposicion: 1.1 },
};

function cieloShader(c) {
  const sol = new THREE.Vector3(-0.35, c.solAltura, 1).normalize();
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { alto: { value: new THREE.Color(c.alto) }, horiz: { value: new THREE.Color(c.horizonte) }, colSol: { value: new THREE.Color(c.sol) }, dirSol: { value: sol } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 alto; uniform vec3 horiz; uniform vec3 colSol; uniform vec3 dirSol; varying vec3 vDir;
      void main(){ float h = max(vDir.y, 0.0); vec3 col = mix(horiz, alto, pow(h, 0.55));
        float s = max(dot(normalize(vDir), dirSol), 0.0);
        col += colSol * (smoothstep(0.9993, 0.9996, s) * 1.6 + pow(s, 60.0) * 0.35 + pow(s, 8.0) * 0.18);
        if (vDir.y < 0.0) col = horiz;
        gl_FragColor = vec4(col, 1.0); }`,
  });
}

export function crearPista(renderer, cieloNombre = "dia") {
  const c = CIELOS[cieloNombre] || CIELOS.dia;
  const escena = new THREE.Scene();
  const horizonte = new THREE.Color(c.horizonte);
  escena.fog = new THREE.Fog(horizonte, c.niebla[0], c.niebla[1]);

  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), cieloShader(c));
  escena.add(cielo);

  // reflejos del coche: el mismo cielo convertido en mapa de entorno
  const pmrem = new THREE.PMREMGenerator(renderer);
  const escenaCielo = new THREE.Scene(); escenaCielo.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), cieloShader(c)));
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: c.suelo })); piso.rotation.x = -Math.PI / 2; piso.position.y = -1; escenaCielo.add(piso);
  escena.environment = pmrem.fromScene(escenaCielo, 0.02).texture;

  const sol = new THREE.DirectionalLight(c.luz, c.luzI);
  sol.position.set(-30, 10 + c.solAltura * 60, 80); escena.add(sol); escena.add(sol.target);
  escena.add(new THREE.HemisphereLight(c.alto, c.suelo, 0.5));

  // pasto
  const pasto = texturaLienzo(256, 256, (g, w, h) => {
    g.fillStyle = c.suelo; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { const v = azar(i) * 30 - 15; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 200 : 0},${Math.abs(v) / 300})`; g.fillRect(azar(i + 1) * w, azar(i + 2) * h, 2, 2); }
  });
  pasto.repeat.set(60, 60);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ map: pasto, roughness: 1 }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.02; escena.add(suelo);

  // asfalto con líneas: la textura se repite cada 20 m
  const ANCHO = 13, TRAMO = 20;
  const asf = texturaLienzo(512, 512, (g, w, h) => {
    const b = c.asfalto; g.fillStyle = `rgb(${b + 2},${b},${b - 2})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = azar(i * 3) ; g.fillStyle = `rgba(${v > .5 ? 255 : 0},${v > .5 ? 255 : 0},${v > .5 ? 255 : 0},${0.05 + azar(i) * 0.06})`; g.fillRect(azar(i + 5) * w, azar(i + 9) * h, 1.5, 1.5); }
    // marcas de llanta oscuras
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(w * 0.27, 0, w * 0.06, h); g.fillRect(w * 0.67, 0, w * 0.06, h);
    g.fillStyle = "rgba(245,245,245,0.92)";
    g.fillRect(w * 0.035, 0, w * 0.018, h); g.fillRect(w * (1 - 0.053), 0, w * 0.018, h); // orillas
    g.fillRect(w * 0.494, 0, w * 0.012, h * 0.45); // línea central discontinua
  });
  asf.repeat.set(1, 6);
  const camino = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, TRAMO * 6), new THREE.MeshStandardMaterial({ map: asf, roughness: 0.85, metalness: 0 }));
  camino.rotation.x = -Math.PI / 2; camino.position.y = 0; escena.add(camino);

  // pianos rojo y blanco
  const piano = texturaLienzo(64, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f2f2f2" : "#c8202a"; g.fillRect(0, i * h / 8, w, h / 8); } });
  piano.repeat.set(1, 30);
  const pianos = [];
  for (const lado of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, TRAMO * 6), new THREE.MeshStandardMaterial({ map: piano, roughness: 0.7 }));
    p.rotation.x = -Math.PI / 2; p.position.set(lado * (ANCHO / 2 + 0.55), 0.01, 0); escena.add(p); pianos.push(p);
  }

  // postes y barrera, árboles: se reacomodan alrededor del coche cada cuadro
  const N_POSTES = 60, SEP = 12;
  const postes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), new THREE.MeshStandardMaterial({ color: "#e9e9e9", roughness: 0.6 }), N_POSTES * 2);
  escena.add(postes);
  const barrera = [];
  for (const lado of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, TRAMO * 30), new THREE.MeshStandardMaterial({ color: "#b9bec4", metalness: 0.8, roughness: 0.35 }));
    b.position.set(lado * (ANCHO / 2 + 3.2), 0.6, 0); escena.add(b); barrera.push(b);
  }
  const N_ARB = 140, SEP_ARB = 9;
  const arbolGeo = new THREE.ConeGeometry(1.6, 6, 7); arbolGeo.translate(0, 3, 0);
  const arboles = new THREE.InstancedMesh(arbolGeo, new THREE.MeshStandardMaterial({ color: cieloNombre === "atardecer" ? "#2b3a24" : "#2f5a2a", roughness: 1, flatShading: true }), N_ARB);
  escena.add(arboles);

  // montañas lejanas
  const montes = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = 520 + azar(i) * 80, alto = 40 + azar(i + 40) * 90;
    const m = new THREE.Mesh(new THREE.ConeGeometry(90 + azar(i + 7) * 90, alto, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.suelo).lerp(horizonte, 0.45 + azar(i + 21) * 0.2), fog: false }));
    m.position.set(Math.cos(a) * r, alto / 2 - 4, Math.sin(a) * r); m.rotation.y = azar(i + 3) * 3; montes.add(m);
  }
  escena.add(montes);

  const coches = new THREE.Group(); escena.add(coches);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();

  function seguir(z) {
    camino.position.z = z; asf.offset.y = -z / TRAMO; // la textura queda fija en el mundo
    for (const pi of pianos) { pi.position.z = z; piano.offset.y = -z / (TRAMO * 6 / 30); }
    for (const b of barrera) b.position.z = z;
    const base = Math.floor(z / SEP) - N_POSTES / 2;
    for (let i = 0; i < N_POSTES; i++) for (let l = 0; l < 2; l++) {
      p.set((l ? 1 : -1) * (ANCHO / 2 + 3.2), 0.45, (base + i) * SEP); m4.compose(p, q, s); postes.setMatrixAt(i * 2 + l, m4);
    }
    postes.instanceMatrix.needsUpdate = true;
    const baseA = Math.floor(z / SEP_ARB) - N_ARB / 3;
    for (let i = 0; i < N_ARB; i++) {
      const k = baseA + i, lado = azar(k) > 0.5 ? 1 : -1, d = 14 + azar(k + 11) * 60, e = 0.7 + azar(k + 5) * 0.9;
      p.set(lado * (ANCHO / 2 + d), 0, k * SEP_ARB + azar(k + 2) * 6); m4.compose(p, q, new THREE.Vector3(e, e * (0.8 + azar(k + 8) * 0.6), e)); arboles.setMatrixAt(i, m4);
    }
    arboles.instanceMatrix.needsUpdate = true;
    montes.position.z = z; cielo.position.z = z;
    sol.position.set(-30, 10 + c.solAltura * 60, z + 80); sol.target.position.set(0, 0, z);
  }
  seguir(0);

  return { escena, coches, seguir, tipo: "pista", cielo: cieloNombre, exposicion: c.exposicion };
}

// ---------- TALLER ----------
// Estudio oscuro de carrocero: piso negro brillante, una franja de luz arriba que dibuja líneas en la pintura
// y un círculo de luz bajo el coche. Mismo formato que el estudio blanco (piso, sombra, coches).
export function crearTaller(renderer, opciones = {}) {
  const fondo = new THREE.Color(opciones.fondo || "#0c0d10");
  const escena = new THREE.Scene();
  escena.background = fondo;
  escena.fog = new THREE.Fog(fondo, 9, 26);

  // reflejos: caja negra con tiras de luz (como un estudio de fotografía de coches)
  const cuarto = new THREE.Scene();
  cuarto.add(new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: "#050506", side: THREE.BackSide })));
  const tira = (w, h, x, y, z, rx, ry, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); cuarto.add(m); };
  tira(2.2, 18, 0, 6.5, 0, Math.PI / 2, 0, 6);          // franja larga arriba, a lo largo del coche
  tira(1.2, 4, -9, 2.5, 3, 0, Math.PI / 2, 2.2);        // caja lateral izquierda
  tira(1.2, 4, 9, 2.5, -3, 0, -Math.PI / 2, 2.2);       // caja lateral derecha
  tira(10, 0.5, 0, 1.2, -13, 0, 0, 1.5);                // línea de contraluz al fondo
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(cuarto, 0.02).texture;
  escena.environmentIntensity = 1.15;

  const piso = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshBasicMaterial({ color: fondo, transparent: true, opacity: opciones.reflejo != null ? 1 - opciones.reflejo : 0.86, depthWrite: false }));
  piso.rotation.x = -Math.PI / 2; piso.renderOrder = 1; escena.add(piso);

  // círculo de luz en el piso
  const charco = texturaLienzo(512, 512, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, "rgba(120,124,132,0.55)"); r.addColorStop(0.5, "rgba(70,72,78,0.25)"); r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }, false);
  const luzPiso = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: charco, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  luzPiso.rotation.x = -Math.PI / 2; luzPiso.position.y = 0.002; luzPiso.renderOrder = 2; escena.add(luzPiso);

  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraContacto(), transparent: true, opacity: 0.9, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.004; sombra.renderOrder = 3; escena.add(sombra);

  const arriba = new THREE.SpotLight(0xffffff, 60, 20, Math.PI / 5, 0.8, 1.2); arriba.position.set(0, 7, 0); escena.add(arriba); escena.add(arriba.target);
  const contra = new THREE.DirectionalLight(opciones.contraluz || "#9fb4ff", 0.8); contra.position.set(-3, 3, -8); escena.add(contra);

  const coches = new THREE.Group(); escena.add(coches);
  return { escena, piso, sombra, coches, tipo: "taller" };
}

// ---------- BOCETO ----------
// Plano de diseño: el coche dibujado solo con líneas blancas sobre papel azul grafito, que se van trazando.
export function crearBoceto(opciones = {}) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(opciones.papel || "#121a26");
  const rejilla = new THREE.GridHelper(40, 80, "#2a3a52", "#1c2738");
  escena.add(rejilla);
  const coches = new THREE.Group(); escena.add(coches);
  return { escena, coches, tipo: "boceto" };
}

// Convierte un coche en líneas (aristas marcadas); el plano de corte las va revelando de adelante hacia atrás.
export function cocheEnLineas(plantilla, color = "#e8edf5") {
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 10);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75, clippingPlanes: [plano] });
  const grupo = new THREE.Group();
  plantilla.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(plantilla.matrixWorld).invert();
  plantilla.traverse((o) => {
    if (!o.isMesh || /^(interior|disc)/.test(o.material?.name || o.name || "")) return;
    const l = new THREE.LineSegments(aristas(o.geometry, 24), mat);
    l.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    grupo.add(l);
  });
  return { grupo, plano };
}

// Aristas vivas aunque el modelo traiga caras volteadas o repetidas (EdgesGeometry las dibujaría todas).
function aristas(g, grados) {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, ids = new Map(), id = new Int32Array(p.count), lim = Math.cos((grados * Math.PI) / 180);
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; if (!ids.has(k)) ids.set(k, i); id[i] = ids.get(k); }
  const E = new Map(), vistas = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    const t = [0, 1, 2].map((k) => id[ix ? ix.getX(i + k) : i + k]), llave = [...t].sort((x, y) => x - y).join();
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2] || vistas.has(llave)) continue; vistas.add(llave);
    a.fromBufferAttribute(p, t[0]); b.fromBufferAttribute(p, t[1]).sub(a); c.fromBufferAttribute(p, t[2]).sub(a); const nn = b.clone().cross(c).normalize(); if (!nn.lengthSq()) continue;
    for (let k = 0; k < 3; k++) { const u = Math.min(t[k], t[(k + 1) % 3]), v = Math.max(t[k], t[(k + 1) % 3]), q = u * 1e7 + v; if (!E.has(q)) E.set(q, { u, v, ns: [] }); E.get(q).ns.push(nn); }
  }
  const out = [];
  for (const { u, v, ns } of E.values()) if (ns.length === 1 || ns.some((x) => Math.abs(x.dot(ns[0])) < lim)) out.push(p.getX(u), p.getY(u), p.getZ(u), p.getX(v), p.getY(v), p.getZ(v));
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
}
