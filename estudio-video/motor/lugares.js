// Escenarios reales: panorámicas CC0 de Poly Haven (circuito, calles italianas, taller) donde se para o corre el coche.
// La foto se proyecta sobre el piso, ilumina la pintura y da la dirección del sol para la sombra.
import * as THREE from "three";
import { matLinea, fragLinea } from "./caricatura.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

// fondo: hacia qué punto de la panorámica (0–1) mira +z · sol: [u, v] en la foto · alto: metros a los que se tomó
// luz: fuerza del sol · amb: fuerza del reflejo · gan: brillo de la foto
export const LUGARES = {
  "circuito-recta":     { fondo: 0.507, sol: [0.6, 0.47], luz: 3.0, color: "#ffc793", amb: 1.0, gan: 1.25, alto: 1.7, radio: 70 },
  "circuito-recta-dia": { fondo: 0.297, sol: [0.6, 0.206], luz: 4.2, color: "#fff3e0", amb: 0.9, gan: 1.15, alto: 1.7, radio: 70 },
  "circuito-curva":     { fondo: 0.12, sol: [0.6, 0.45], luz: 3.0, color: "#ffc793", amb: 1.0, gan: 1.25, alto: 1.7, radio: 60 },
  "circuito-salida":    { fondo: 0.7, sol: [0.6, 0.444], luz: 3.0, color: "#ffd0a0", amb: 1.0, gan: 1.2, alto: 1.7, radio: 60 },
  "palermo":            { fondo: 0.25, sol: null, luz: 1.6, color: "#ffffff", amb: 0.85, gan: 1.05, alto: 1.7, radio: 34 },
  "venecia":            { fondo: 0.8, sol: null, luz: 2.6, color: "#ffe9cc", amb: 1.7, gan: 1.15, alto: 1.7, radio: 34 },
  "taller":             { fondo: 0.35, sol: null, luz: 1.2, color: "#fff0dd", amb: 1.7, gan: 1.05, alto: 1.7, radio: 16 },
  "laboratorio":        { fondo: 0.53, sol: null, luz: 1.8, color: "#f4f8ff", amb: 1.1, gan: 0.95, alto: 1.7, radio: 24 },
  "estacionamiento":    { fondo: 0.1, sol: [0.6, 0.37], luz: 3.4, color: "#fff0dc", amb: 1.0, gan: 1.0, alto: 1.7, radio: 70 },
  "estadio":            { fondo: 0.383, sol: null, luz: 1.8, color: "#ffffff", amb: 1.0, gan: 0.95, alto: 1.7, radio: 60 },
  "colonia":            { fondo: 0.6, sol: null, luz: 1.6, color: "#fff2e6", amb: 0.95, gan: 1.0, alto: 1.7, radio: 34 },
  "california":         { fondo: 0.76, sol: null, luz: 1.6, color: "#ffe9e0", amb: 1.0, gan: 1.05, alto: 1.7, radio: 50 },
  "patio":              { fondo: 0.5, sol: [0.6, 0.38], luz: 3.6, color: "#fff4e2", amb: 1.0, gan: 1.0, alto: 1.7, radio: 70 },
  "carretera-seca":     { fondo: 0.13, sol: [0.6, 0.41], luz: 3.4, color: "#ffe2b8", amb: 1.0, gan: 1.15, alto: 1.7, radio: 70, via: "calle" }, // camino abierto, tipo California
  "carretera-campo":    { fondo: 0.47, sol: [0.6, 0.244], luz: 3.8, color: "#fff6e6", amb: 0.95, gan: 1.0, alto: 1.7, radio: 70, via: "calle", verde: true },
  "liguria":            { fondo: 0.62, sol: null, luz: 1.8, color: "#ffffff", amb: 0.95, gan: 1.0, alto: 2.3, radio: 40 },
  "roma":               { fondo: 0.33, sol: [0.6, 0.37], luz: 2.6, color: "#ffe8c4", amb: 0.95, gan: 1.05, alto: 1.7, radio: 45 },
  "plaza":              { fondo: 0.6, sol: null, luz: 2.2, color: "#fff6ea", amb: 0.9, gan: 1.0, alto: 1.7, radio: 60 },
  "hangar":             { fondo: 0.7, sol: null, luz: 1.8, color: "#fff4e6", amb: 0.85, gan: 0.72, alto: 1.7, radio: 24 },
};

// PISO: dónde termina el piso en cada foto, [u, v]. De ahí para arriba (paredes, rejas, columnas, coches) todo se levanta vertical a su distancia
// real; así no se deforma al mover la cámara. Para un lugar nuevo se marca el borde con modelos/borde_piso.py, al menos en la zona que se ve.
export const PISO = {
  "laboratorio": [[0.33,0.535],[0.36,0.546],[0.375,0.544],[0.389,0.553],[0.4,0.563],[0.42,0.56],[0.44,0.555],[0.46,0.55],[0.48,0.543],[0.5,0.541],[0.514,0.541],[0.515,0.546],[0.54,0.55],[0.553,0.546],[0.555,0.551],[0.585,0.552],[0.5875,0.54],[0.59,0.535],[0.63,0.535],[0.645,0.539],[0.668,0.541],[0.669,0.552],[0.68,0.552],[0.6815,0.537],[0.7,0.535],[0.73,0.538],[0.745,0.53]],
  "california": [[0.55,0.525],[0.605,0.527],[0.612,0.517],[0.66,0.517],[0.7,0.518],[0.72,0.508],[0.74,0.505],[0.76,0.508],[0.8,0.512],[0.815,0.52],[0.84,0.53],[0.88,0.538],[0.92,0.541],[0.97,0.545]],
  "estadio": [[0.18,0.507],[0.22,0.51],[0.26,0.515],[0.31,0.518],[0.38,0.52],[0.44,0.518],[0.5,0.513],[0.53,0.508],[0.6,0.507]],
  "plaza": [[0.22,0.51],[0.3,0.525],[0.333,0.53],[0.334,0.553],[0.35,0.553],[0.352,0.53],[0.38,0.53],[0.381,0.543],[0.45,0.548],[0.55,0.549],[0.65,0.547],[0.715,0.543],[0.72,0.53],[0.76,0.532],[0.787,0.535],[0.79,0.558],[0.81,0.558]],
  "liguria": [[0.44,0.637],[0.5,0.625],[0.54,0.617],[0.56,0.608],[0.575,0.597],[0.59,0.578],[0.6,0.565],[0.63,0.55],[0.637,0.548],[0.64,0.53],[0.66,0.527],[0.68,0.545],[0.7,0.555],[0.72,0.565],[0.75,0.577],[0.78,0.587],[0.8,0.589],[0.86,0.589],[0.9,0.582],[0.94,0.57]],
  "roma": [[0,0.551],[0.02,0.54],[0.04,0.53],[0.06,0.52],[0.08,0.512],[0.1,0.504],[0.12,0.503],[0.14,0.505],[0.15,0.52],[0.16,0.537],[0.18,0.542],[0.25,0.543],[0.32,0.54],[0.335,0.538],[0.9,0.565],[0.94,0.567],[0.96,0.56],[0.9999,0.551]],
  "circuito-salida": [[0.5,0.552],[0.56,0.55],[0.6,0.543],[0.64,0.534],[0.68,0.522],[0.7,0.51],[0.75,0.512],[0.8,0.513],[0.86,0.521],[0.9,0.527]],
};
export const bordePiso = (pts, u) => { // altura (v) del borde en la dirección u, cerrando la vuelta
  if (!pts) return 0.5; const n = pts.length; for (let i = 0; i < n - 1; i++) if (u >= pts[i][0] && u <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (u - pts[i][0]) / (pts[i + 1][0] - pts[i][0]));
  const a = pts[n - 1], b = pts[0], hueco = b[0] + 1 - a[0]; return lerp(a[1], b[1], (u < b[0] ? u + 1 - a[0] : u - a[0]) / hueco);
};
const lerp = (a, b, t) => a + (b - a) * t;
function fondoPlantado(foto, def, id) {
  const NU = 1024, R1 = 24, R2 = 14, R3 = 14, h = def.alto, pos = [], ind = [], filas = R1 + R2 + R3 + 1;
  for (let i = 0; i <= NU; i++) {
    const u = (i % NU) / NU, f = (u - 0.5) * 2 * Math.PI, cx = Math.cos(f), cz = Math.sin(f), dep = Math.max((bordePiso(PISO[id], u) - 0.5) * Math.PI, 0.001), d = Math.min(h / Math.tan(dep), def.radio), T = 1.05;
    for (let j = 0; j < R1; j++) { const r = d * (j / R1); pos.push(cx * r, -h, cz * r); }                                       // piso
    for (let j = 0; j < R2; j++) { const y = lerp(-h, d * Math.tan(T), (j / R2) ** 2); pos.push(cx * d, y, cz * d); }            // lo que está parado sobre el piso
    for (let j = 0; j <= R3; j++) { const e = lerp(T, Math.PI / 2, j / R3), q = d / Math.cos(T); pos.push(cx * q * Math.cos(e), q * Math.sin(e), cz * q * Math.cos(e)); } // techo o cielo
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < filas - 1; j++) { const a = i * filas + j, b = a + filas; ind.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { t: { value: foto }, gan: { value: def.gan } }, vertexShader: "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform sampler2D t; uniform float gan; varying vec3 p; void main(){ vec3 d=normalize(p); vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5, .5+asin(clamp(d.y,-1.,1.))/3.14159265); vec2 a=dFdx(q), b=dFdy(q); a.x-=floor(a.x+.5); b.x-=floor(b.x+.5); gl_FragColor=vec4(textureGrad(t,q,a*.8,b*.8).rgb*gan,1.); }" });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.onAfterRender = (r) => r.clearDepth(); return o; // el coche siempre queda delante del fondo
}

const base = "../escenarios/";
export const dirDe = (u, v) => { // punto de la panorámica -> dirección en el mundo
  const f = (u - 0.5) * 2 * Math.PI, e = (0.5 - v) * Math.PI;
  return new THREE.Vector3(Math.cos(f) * Math.cos(e), Math.sin(e), Math.sin(f) * Math.cos(e));
};
export const giroPara = (u) => (u - 0.5) * 2 * Math.PI - Math.PI / 2; // giro que deja ese punto sobre +z

const fotos = {}, luces = {};
let pintados = false; export const conPintura = (v) => { pintados = v; }; // fondos pintados: escenarios/caricatura (modelos/pintar_fondos.py)
async function cargar(renderer, id) {
  fotos[id] ??= new THREE.TextureLoader().loadAsync(base + (pintados ? "caricatura/" : "") + id + ".jpg").then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; t.wrapS = THREE.RepeatWrapping; return t; });
  luces[id] ??= new RGBELoader().loadAsync(base + id + ".hdr").then((h) => {
    h.mapping = THREE.EquirectangularReflectionMapping;
    const d = h.image.data, tope = THREE.DataUtils.toHalfFloat(7); // el sol directo lo pone la luz, no el mapa
    for (let i = 0; i < d.length; i++) if (d[i] > tope && d[i] < 0x7c01) d[i] = tope;
    const p = new THREE.PMREMGenerator(renderer), rt = p.fromEquirectangular(h); h.dispose(); return rt.texture;
  });
  return { foto: await fotos[id], luz: await luces[id] };
}

function luzSol(def, sombraAncho = 5) {
  const sol = new THREE.DirectionalLight(def.color, def.luz);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  const c = sol.shadow.camera; c.left = c.bottom = -sombraAncho; c.right = c.top = sombraAncho; c.near = 1; c.far = 80; 
  sol.shadow.radius = def.sol ? 3 : 9;
  return sol;
}
function dirSol(def, giro) {
  const d = def.sol ? dirDe(def.sol[0], def.sol[1]).applyAxisAngle(new THREE.Vector3(0, 1, 0), giro) : new THREE.Vector3(0.25, 1, -0.2);
  if (def.sol) d.y = Math.max(d.y, 0.32); // el atardecer real daría sombras infinitas: se levanta un poco
  return d.normalize();
}

function texRuido() {
  const n = 256, d = new Uint8Array(n * n * 4); let x = 1234567;
  for (let i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = (x >> 16) & 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// lugar fijo: la cámara se queda cerca del centro de la foto y el coche se mueve
export async function crearLugar(renderer, id, hacia) {
  const def = LUGARES[id] && { ...LUGARES[id], ...(hacia != null ? { fondo: hacia } : {}) }; if (!def) throw new Error("No existe el lugar '" + id + "'");
  const { foto, luz } = await cargar(renderer, id);
  const escena = new THREE.Scene();
  const giro = giroPara(def.fondo);
  const cielo = fondoPlantado(foto, def, id);
  cielo.position.y = def.alto; cielo.rotation.y = giro; cielo.renderOrder = -10; escena.add(cielo);
  escena.environment = luz; escena.environmentIntensity = def.amb; escena.environmentRotation.y = giro;
  const sol = luzSol(def); escena.add(sol, sol.target);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: def.sol ? 0.62 : 0.5, depthWrite: false }));
  piso.rotation.x = -Math.PI / 2; piso.position.y = 0.004; piso.receiveShadow = true; escena.add(piso);
  const coches = new THREE.Group(); escena.add(coches);
  const d = dirSol(def, giro);
  return { escena, coches, def, tipo: "lugar", exposicion: 1, seguirSol(p) { sol.target.position.copy(p); sol.position.copy(p).addScaledVector(d, 40); } };
}

// carretera en movimiento: el coche queda en el origen y el asfalto real corre debajo; "curva" dobla el camino
export async function crearCarretera(renderer, id) {
  const def = LUGARES[id];
  const { foto, luz } = await cargar(renderer, id);
  const T = new THREE.TextureLoader(), rep = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [asf, asfN, pasto] = await Promise.all([T.loadAsync(base + "asfalto.jpg"), T.loadAsync(base + "asfalto-normal.jpg"), T.loadAsync(base + "pasto.jpg")]);
  rep(asf, true); rep(asfN); rep(pasto, true);
  const escena = new THREE.Scene();
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 96, 64).scale(1, 1, -1), new THREE.MeshBasicMaterial({ map: foto, depthWrite: false, fog: false }));
  cielo.material.color.setScalar(def.gan); cielo.renderOrder = -0.5; escena.add(cielo);
  escena.environment = luz; escena.environmentIntensity = def.amb;
  const sol = luzSol(def); escena.add(sol, sol.target);

  const u = { s: { value: 0 }, k: { value: 0 }, uVia: { value: def.via === "calle" ? 1 : 0 }, uSeco: { value: def.verde ? 0 : 1 }, tPasto: { value: pasto }, tRuido: { value: texRuido() } };
  const mat = new THREE.MeshStandardMaterial({ map: asf, normalMap: asfN, roughness: 0.82, metalness: 0, transparent: true });
  mat.normalScale.set(0.7, 0.7);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uS: u.s, uK: u.k, uVia: u.uVia, uSeco: u.uSeco, tPasto: u.tPasto, tRuido: u.tRuido });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uK; varying vec2 vC;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvC = vec2(position.x, -position.y); transformed.x += uK * position.y * position.y * 0.5;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uS, uVia, uSeco; uniform sampler2D tPasto; varying vec2 vC;
      uniform sampler2D tRuido; float ruido(vec2 p){ return texture2D(tRuido, (p + 0.5) / 256.0).r; }`)
      .replace("#include <map_fragment>", `
      vec2 w = vec2(vC.x, vC.y + uS); float ax = abs(w.x);
      vec3 a = texture2D(map, w / 4.0).rgb * 0.34;
      a *= 0.82 + 0.36 * ruido(w * vec2(0.5, 0.06));
      float goma = exp(-pow((ax - 0.95) / 0.42, 2.0)) + 0.8 * exp(-pow((w.x - 2.6 + 0.8 * sin(w.y * 0.013)) / 0.7, 2.0));
      a *= 1.0 - 0.42 * clamp(goma, 0.0, 1.0) * (0.65 + 0.35 * ruido(vec2(w.x * 9.0, w.y * 0.05)));
      float g = max(fwidth(w.x), 0.004);
      float gasto = 0.78 + 0.22 * ruido(w * vec2(14.0, 5.0));
      a = mix(a, vec3(0.78) * gasto, (smoothstep(5.55 - g, 5.55 + g, ax) - smoothstep(5.7 - g, 5.7 + g, ax)) * 0.9);
      float banda = smoothstep(0.47, 0.53, abs(fract(w.y / 2.4) - 0.5) * 2.0);
      vec3 piano = mix(vec3(0.42, 0.035, 0.03), vec3(0.72), banda) * gasto;
      a = mix(a, piano, smoothstep(6.0 - g, 6.0 + g, ax));
      vec3 p = texture2D(tPasto, w / 5.0).rgb * vec3(0.55, 0.72, 0.32) * (0.65 + 0.7 * ruido(w * vec2(0.12, 0.09)));
      a = mix(a, p, smoothstep(6.95, 7.1, ax + 0.12 * ruido(w * 3.0)));
      if (uVia > 0.5) { // camino de dos carriles: el coche va por el derecho (−x a su derecha)
        a = texture2D(map, w / 4.0).rgb * 0.42 * (0.84 + 0.32 * ruido(w * vec2(0.5, 0.06)));
        float hu = exp(-pow((ax - 0.78) / 0.3, 2.0)) + exp(-pow((abs(w.x - 3.75) - 0.78) / 0.3, 2.0)); a *= 1.0 - 0.2 * clamp(hu, 0.0, 1.0);
        float ama = 1.0 - smoothstep(0.055 - g * 0.5, 0.055 + g, abs(abs(w.x - 1.88) - 0.13)); a = mix(a, vec3(0.72, 0.43, 0.05) * gasto, ama * 0.9);
        float bla = 1.0 - smoothstep(0.06 - g * 0.5, 0.06 + g, min(abs(w.x + 1.9), abs(w.x - 5.65))); a = mix(a, vec3(0.72) * gasto, bla * 0.85);
        float orilla = smoothstep(4.55, 4.85, abs(w.x - 1.88) + 0.35 * ruido(w * 1.6));
        vec3 tie = mix(p, vec3(0.30, 0.21, 0.115) * (0.6 + 0.8 * ruido(w * 2.3)) * (0.75 + 0.5 * ruido(w * vec2(0.2, 0.13))), uSeco * (0.72 + 0.28 * ruido(w * 0.31)));
        a = mix(a, tie, orilla);
      }
      diffuseColor.rgb = a;
      diffuseColor.a = 1.0 - smoothstep(90.0, 165.0, length(vC));`)
      .replace("#include <normal_fragment_maps>", `
      { vec2 wn = vec2(vC.x, vC.y + uS); vec3 mapN = texture2D(normalMap, wn / 4.0).xyz * 2.0 - 1.0; mapN.xy *= normalScale * (1.0 - smoothstep(6.0, 40.0, length(vC)));
        normal = normalize(normal + (viewMatrix * vec4(mapN.x, 0.0, -mapN.y, 0.0)).xyz * 0.8); }`);
  };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 40, 170), mat);
  suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; suelo.frustumCulled = false; escena.add(suelo);

  // barrera de metal y tableros de distancia, doblados con la curva
  const N = 84, PASO = 4;
  const metal = new THREE.MeshStandardMaterial({ color: "#aeb4ba", metalness: 0.75, roughness: 0.42 });
  const perfil = new THREE.Shape(); [[0, 0], [0.05, 0.06], [0, 0.12], [0, 0.18], [0.05, 0.24], [0, 0.3], [-0.03, 0.3], [-0.03, 0]].forEach(([x, y], i) => i ? perfil.lineTo(x, y) : perfil.moveTo(x, y));
  const riel = new THREE.ExtrudeGeometry(perfil, { depth: PASO + 0.05, bevelEnabled: false }).translate(0, 0, -PASO / 2);
  const rieles = new THREE.InstancedMesh(riel, metal, N * 4), postes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.95, 0.14).translate(0, 0.47, 0), metal, N * 2);
  rieles.frustumCulled = postes.frustumCulled = false; escena.add(rieles, postes); if (def.via === "calle") rieles.visible = postes.visible = false;
  const tab = document.createElement("canvas"); tab.width = 256; tab.height = 128;
  const pint = (txt) => { const c = tab.cloneNode(), g = c.getContext("2d"); g.fillStyle = "#f3f1ea"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#b3161c"; g.fillRect(0, 0, 256, 14); g.fillRect(0, 114, 256, 14); g.fillStyle = "#16171a"; g.font = "600 84px Inter"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tableros = ["150", "100", "50"].map((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.05), new THREE.MeshStandardMaterial({ map: pint(x), roughness: 0.6 })); m.castShadow = false; m.visible = def.via !== "calle"; escena.add(m); return m; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), uno = new THREE.Vector3(1, 1, 1), esp = new THREE.Vector3(-1, 1, 1), p = new THREE.Vector3();
  const coches = new THREE.Group(); escena.add(coches);
  const giro0 = giroPara(def.fondo);

  // s: metros recorridos · k: curvatura (1/radio, + a la izquierda) · rumbo: radianes que ya giró el camino
  function seguir(s, k = 0, rumbo = 0) {
    u.s.value = s % 4800; u.k.value = k;
    const x = (z, l) => l + k * z * z * 0.5, off = s - Math.floor(s / PASO) * PASO;
    for (let i = 0; i < N; i++) { const z = (i - N / 2) * PASO - off, ang = Math.atan(k * z); q.setFromEuler(e.set(0, ang, 0));
      for (let l = 0; l < 2; l++) { const la = l ? 11.5 : -11.5; p.set(x(z, la), 0, z);
        for (let r = 0; r < 2; r++) { p.y = 0.22 + r * 0.38; rieles.setMatrixAt((i * 2 + l) * 2 + r, m4.compose(p, q, l ? esp : uno)); }
        p.y = 0; p.x += l ? 0.1 : -0.1; postes.setMatrixAt(i * 2 + l, m4.compose(p, q, uno)); } }
    rieles.instanceMatrix.needsUpdate = postes.instanceMatrix.needsUpdate = true;
    tableros.forEach((t, i) => { const z = 120 - ((s + 200 - i * 50) % 240); t.position.set(x(z, -9.2), 1.0, z); t.rotation.y = Math.atan(k * z) + Math.PI; });
    const giro = giro0 - rumbo;
    cielo.rotation.y = giro; escena.environmentRotation.y = giro;
    sol.position.copy(dirSol(def, giro)).multiplyScalar(40);
  }
  return { escena, coches, seguir, def, cielo, tipo: "carretera", exposicion: 1 };
}

// ---------- posproceso: varias pasadas por cuadro (movimiento y foco reales), brillo y color de cine ----------
export function crearRevelado(renderer, W, H) {
  const HF = { type: THREE.HalfFloatType, depthBuffer: false };
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const rtSin = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); // con varias pasadas el borde se suaviza solo
  const suma = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const w4 = W >> 2, h4 = H >> 2, b1 = new THREE.WebGLRenderTarget(w4, h4, HF), b2 = new THREE.WebGLRenderTarget(w4, h4, HF);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene(), cuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); esc.add(cuad); cuad.frustumCulled = false;
  const V = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }";
  const mat = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  const mSuma = mat("uniform sampler2D t; uniform float p; varying vec2 v; void main(){ gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(30.))*p,1.); }", { t: { value: rt.texture }, p: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const mBri = mat("uniform sampler2D t; varying vec2 v; void main(){ vec3 c=min(texture2D(t,v).rgb,vec3(8.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.95,2.2,l),1.); }", { t: { value: suma.texture } });
  const mBlur = mat("uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ vec3 c=vec3(0.); float s=0.; for(int i=-10;i<=10;i++){ float f=float(i), w=exp(-f*f/40.); c+=texture2D(t,v+d*f).rgb*w; s+=w; } gl_FragColor=vec4(c/s,1.); }", { t: { value: null }, d: { value: new THREE.Vector2() } });
  const mFin = mat(`uniform sampler2D t, b; uniform float ex, br, vin, sat; uniform vec2 asp; varying vec2 v;
    vec3 aces(vec3 x){ x*=0.8; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*br; c*=ex; c=aces(c);
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,sat);
      vec3 som=vec3(.97,1.,1.035), luz=vec3(1.025,1.,.965); c*=mix(som,luz,smoothstep(.05,.7,dot(c,vec3(.33))));
      vec2 q=(v-.5)*asp; c*=1.-vin*smoothstep(.35,1.15,length(q)*1.35);
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`,
    { t: { value: suma.texture }, b: { value: b1.texture }, ex: { value: 1 }, br: { value: 0.35 }, vin: { value: 0.45 }, sat: { value: 1.06 }, asp: { value: new THREE.Vector2(0.8, 1) } });
  const rtG = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), blanco = new THREE.Color(0, 0, 0);
  const mLin = mat(fragLinea, { t: { value: null }, g: { value: rtG.texture }, p: { value: 1 }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, grosor: { value: 1.25 * Math.min(W, H) / 1080 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const mFinDib = mat(`uniform sampler2D t; uniform float ex, vin; uniform vec2 asp; varying vec2 v; void main(){ vec3 c=clamp(texture2D(t,v).rgb*ex,0.,1.); float l=dot(c,vec3(.2126,.7152,.0722)); c=clamp(mix(vec3(l),c,1.1),0.,1.); vec2 q=(v-.5)*asp; c*=1.-vin*smoothstep(.5,1.2,length(q)*1.35);
    c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`, { t: { value: suma.texture }, ex: { value: 1 }, vin: { value: 0.2 }, asp: { value: new THREE.Vector2(0.8, 1) } });
  const pase = (m, destino) => { cuad.material = m; renderer.setRenderTarget(destino); renderer.render(esc, cam); };
  const negro = new THREE.Color(0), cron = (k) => { if (!window.__cron) return; const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)); const a = performance.now(); window.__cron[k] = Math.round((window.__cron[k] || 0) + a - (cron.t || a)); cron.t = a; };
  // dibujar(i, n) deja lista la escena y la cámara para la pasada i y las devuelve
  return function revelar(n, dibujar, { exposicion = 1, brillo = 0.35, vineta = 0.45, saturacion = 1.06, dibujo = null } = {}) {
    if (dibujo) n = Math.max(n, 4); // el contorno se suaviza con las pasadas
    renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
    renderer.setRenderTarget(suma); renderer.setClearColor(negro, 1); renderer.clear();
    mSuma.uniforms.p.value = mLin.uniforms.p.value = 1 / n;
    for (let i = 0; i < n; i++) {
      const { escena, camara } = dibujar(i, n), d = n >= 4 ? rtSin : rt;
      if (n >= 4) camara.setViewOffset(W, H, ((i * 0.7549) % 1) - 0.5, ((i * 0.5698) % 1) - 0.5, W, H);
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = i === 0;
      renderer.autoClear = true; renderer.setRenderTarget(d); renderer.render(escena, camara);
      cron("color"); if (dibujo) { const ver = dibujo.sinLinea.filter((o) => o.visible), f = escena.background; ver.forEach((o) => { o.visible = false; }); escena.background = null; escena.overrideMaterial = matLinea;
        renderer.shadowMap.needsUpdate = false; renderer.setClearColor(blanco, 0); renderer.setRenderTarget(rtG); renderer.render(escena, camara); escena.overrideMaterial = null; escena.background = f; ver.forEach((o) => { o.visible = true; }); renderer.setClearColor(negro, 1); cron("linea"); }
      if (n >= 4) camara.clearViewOffset();
      const ms = dibujo ? mLin : mSuma; ms.uniforms.t.value = d.texture;
      renderer.autoClear = false; pase(ms, suma); cron("suma");
    }
    renderer.autoClear = true;
    if (dibujo) { mFinDib.uniforms.ex.value = dibujo.ex ?? 1; pase(mFinDib, null); return; }
    pase(mBri, b1); 
    for (const k of [1, 2.2]) { mBlur.uniforms.t.value = b1.texture; mBlur.uniforms.d.value.set(k / w4, 0); pase(mBlur, b2); mBlur.uniforms.t.value = b2.texture; mBlur.uniforms.d.value.set(0, k / h4); pase(mBlur, b1); }
    Object.assign(mFin.uniforms.ex, { value: exposicion }); mFin.uniforms.br.value = brillo; mFin.uniforms.vin.value = vineta; mFin.uniforms.sat.value = saturacion;
    pase(mFin, null);
  };
}
