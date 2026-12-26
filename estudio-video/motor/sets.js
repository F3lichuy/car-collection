// Escenarios construidos en 3D cuando no hay una foto del lugar correcto. Se usan igual que un lugar real:
//   {"tipo": "lugar", "lugar": "rodillos"}   laboratorio de emisiones con banco de rodillos
//   {"tipo": "lugar", "lugar": "taller3d"}  taller actual con elevador, herramienta y equipo de medición
//   {"tipo": "lugar", "lugar": "terreno"}    terreno del desierto lleno de coches estacionados
//   {"tipo": "lugar", "lugar": "suburbio"}   calle residencial de Estados Unidos; el coche queda en la entrada de la cochera
//   {"tipo": "lugar", "lugar": "fabrica60"}  línea de producción italiana de los 60
//   {"tipo": "lugar", "lugar": "carreras60"} taller de un equipo de carreras de los 60
// El coche va cerca de (0, 0, 5.4) y la cámara cerca del origen, viendo hacia +z.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const azar = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
export const lienzo = (w, h, f, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h, azar(w * 7 + h)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
export const M = (color, roughness = 0.8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const caja = (e, m, w, h, d, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = h < 3; o.receiveShadow = true; e.add(o); return o; };
export const cil = (e, m, r, h, x, y, z, eje = "y", n = 24) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n), m); if (eje === "x") o.rotation.z = Math.PI / 2; if (eje === "z") o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; e.add(o); return o; };
export const luzPlana = (color, f) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(f), toneMapped: false });
const manchas = (g, w, h, r, n, color, a, tam) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = tam * (0.3 + r()); const d = g.createRadialGradient(x, y, 0, x, y, s); d.addColorStop(0, `rgba(${color},${a * r()})`); d.addColorStop(1, `rgba(${color},0)`); g.fillStyle = d; g.fillRect(x - s, y - s, s * 2, s * 2); } };
const concreto = (base, rep, juntas = true) => lienzo(1024, 1024, (g, w, h, r) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); manchas(g, w, h, r, 300, "0,0,0", 0.07, 90); manchas(g, w, h, r, 160, "255,255,255", 0.09, 110); manchas(g, w, h, r, 40, "15,10,5", 0.2, 16);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.09})`; g.fillRect(r() * w, r() * h, 2, 2); }
  if (juntas) { g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }
}, rep);

// el reflejo sale del mismo set: se fotografía desde donde está el coche
export function terminar(renderer, escena, { amb = 1, sol, dir = [0.25, 1, -0.2], ancho = 6, exposicion = 1, lejos = 60, centro = [0, 1, 5.4] }) {
  const cub = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), ojo = new THREE.CubeCamera(0.1, 400, cub); ojo.position.set(...centro);
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; ojo.update(renderer, escena); renderer.toneMapping = tm;
  const p = new THREE.PMREMGenerator(renderer); escena.environment = p.fromCubemap(cub.texture).texture; escena.environmentIntensity = amb; p.dispose();
  const d = new THREE.Vector3(...dir).normalize();
  if (sol) { sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; const c = sol.shadow.camera; c.left = c.bottom = -ancho; c.right = c.top = ancho; c.near = 1; c.far = lejos + 20; escena.add(sol, sol.target); }
  const coches = new THREE.Group(); escena.add(coches);
  return { escena, coches, def: {}, tipo: "lugar", exposicion, seguirSol(q) { if (!sol) return; sol.target.position.copy(q); sol.position.copy(q).addScaledVector(d, lejos * 0.6); } };
}
const cuarto = (e, w, h, l, z0, pared, piso, techo) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, l), piso); p.rotation.x = -Math.PI / 2; p.position.set(0, 0, z0 + l / 2); p.receiveShadow = true; e.add(p);
  if (techo) { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, l), techo); t.rotation.x = Math.PI / 2; t.position.set(0, h, z0 + l / 2); e.add(t); }
  for (const [x, z, ry, a] of [[-w / 2, z0 + l / 2, Math.PI / 2, l], [w / 2, z0 + l / 2, -Math.PI / 2, l], [0, z0 + l, Math.PI, w], [0, z0, 0, w]]) { const m = pared.clone(); if (m.map) { m.map = m.map.clone(); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(a / (pared.userData.paso || 4), h / (pared.userData.alto || h)); m.map.needsUpdate = true; } const o = new THREE.Mesh(new THREE.PlaneGeometry(a, h), m); o.position.set(x, h / 2, z); o.rotation.y = ry; o.receiveShadow = true; e.add(o); }
};

async function rodillos(R) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#0c0f12");
  const pared = M("#ffffff", 0.85, 0, { map: lienzo(512, 512, (g, w, h, r) => { g.fillStyle = "#c9d0d3"; g.fillRect(0, 0, w, h); g.fillStyle = "#3f5b66"; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = "#e2e6e7"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 128 + 4, j * 100 + 6, 120, 92); g.fillStyle = "rgba(0,0,0,.16)"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let a = 0; a < 14; a++) for (let b = 0; b < 10; b++) { g.beginPath(); g.arc(i * 128 + 12 + a * 8, j * 100 + 14 + b * 8.4, 1.5, 0, 7); g.fill(); } manchas(g, w, h, r, 20, "0,0,0", 0.08, 90); }) }); pared.userData.paso = 4.4;
  cuarto(e, 13, 4.6, 24, -7, pared, M("#ffffff", 0.32, 0, { map: concreto("#8c9599", [3, 5]) }), M("#d5d8d8", 0.9));
  for (let i = 0; i < 6; i++) for (const x of [-3.6, 0, 3.6]) caja(e, luzPlana("#f2f8ff", 5), 0.34, 0.05, 2.4, x, 4.55, -4.5 + i * 3.6).castShadow = false;
  // foso metálico con rodillos: eje delantero y trasero del Passat
  const acero = M("#9aa0a4", 0.35, 0.85), osc = M("#15181a", 0.6, 0.5), ama = M("#ffffff", 0.6, 0, { map: lienzo(256, 32, (g) => { g.fillStyle = "#e3b51c"; g.fillRect(0, 0, 256, 32); g.fillStyle = "#17181a"; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 16, 32); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } }, [5, 1]) });
  const banco = new THREE.Group(); banco.position.set(0, 0, 5.4); e.add(banco); const giran = [];
  caja(banco, M("#6d7478", 0.45, 0.7, { map: lienzo(256, 256, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#8d8d8d"; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 32, y = j * 64 + 32, s = (i + j) % 2 ? 1 : -1; g.beginPath(); g.moveTo(x - 14, y - 14 * s); g.lineTo(x + 14, y + 14 * s); g.stroke(); } }, [9, 16]) }), 3.3, 0.02, 6.0, 0, -0.004, 0);
  for (const s of [-1, 1]) caja(banco, ama, 6.0, 0.012, 0.14, s * 1.72, 0.006, 0, Math.PI / 2).castShadow = false;
  for (const z of [1.41, -1.284]) { caja(banco, osc, 2.5, 0.012, 0.8, 0, 0.008, z); for (const d of [-0.25, 0.25]) { const c = cil(banco, M("#ffffff", 0.4, 0.75, { map: lienzo(128, 64, (g) => { g.fillStyle = "#b9bec1"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#5b6063"; for (let i = 0; i < 16; i++) g.fillRect(i * 8, 0, 3, 64); }) }), 0.2, 2.4, 0, -0.145, z + d, "x", 40); giran.push(c); } }
  // ventilador enfrente del coche, ductos, consola con monitor y manguera del escape
  const v = new THREE.Group(); v.position.set(0, 0, 9.3); banco.add(v); v.position.set(0, 0, 3.9); caja(v, M("#2e5f86", 0.5, 0.3), 1.9, 1.35, 0.9, 0, 0.8, 0.5); caja(v, osc, 1.7, 1.15, 0.02, 0, 0.8, 0.045);
  for (let i = 0; i < 12; i++) caja(v, acero, 1.72, 0.018, 0.05, 0, 0.28 + i * 0.095, 0.02); for (const x of [-0.75, 0.75]) cil(v, osc, 0.09, 0.08, x, 0.09, 0.5, "x");
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.55, 0.27, -2.35], [-0.6, 0.2, -2.9], [-1.4, 0.13, -3.5], [-3.2, 0.13, -3.2], [-5.4, 0.3, -2.6], [-6.1, 1.6, -2.5], [-6.15, 4.4, -2.5]].map((q) => new THREE.Vector3(...q))), 160, 0.085, 12), M("#c4c8ca", 0.45, 0.8, { map: lienzo(64, 16, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 16); g.fillStyle = "#666"; g.fillRect(0, 0, 20, 16); }, [160, 1]) })); tubo.castShadow = true; banco.add(tubo);
  for (const y of [3.7, 4.1]) cil(e, acero, 0.16, 24, -6.1 + (y - 3.7) * 0.6, y, 5, "z"); caja(e, M("#d8dcde", 0.5, 0.2), 0.9, 2.1, 2.6, -5.9, 1.05, 9); caja(e, M("#d8dcde", 0.5, 0.2), 0.9, 1.9, 1.7, -5.9, 0.95, 6.4);
  for (let i = 0; i < 5; i++) cil(e, M(["#4f7d5a", "#c9ccce", "#4f7d5a", "#a8392f", "#c9ccce"][i], 0.4, 0.4), 0.12, 1.45, -5.9 + i * 0.3, 0.72, 11.4);
  const pant = (f) => { const t = lienzo(640, 380, f); return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); };
  const ciclo = pant((g, w, h) => { g.fillStyle = "#07131b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#173443"; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 42); g.lineTo(w, i * 42); g.stroke(); } g.strokeStyle = "#8fe07a"; g.lineWidth = 5; g.beginPath(); [[0, 0], [30, 0], [60, 90], [85, 70], [110, 150], [140, 140], [165, 0], [185, 0], [215, 230], [290, 235], [330, 200], [360, 0], [385, 0], [420, 120], [450, 100], [475, 0], [500, 0], [530, 140], [570, 110], [600, 0], [640, 0]].forEach(([x, y], i) => i ? g.lineTo(x, 330 - y) : g.moveTo(x, 330 - y)); g.stroke(); g.fillStyle = "#cfe6ee"; g.font = "500 26px Inter"; g.fillText("km/h", 14, 34); });
  const mesa = new THREE.Group(); mesa.position.set(3.9, 0, 8.6); mesa.rotation.y = -2.2; e.add(mesa); caja(mesa, M("#e3e5e6", 0.5), 1.9, 0.05, 0.75, 0, 0.92, 0); caja(mesa, M("#4b565c", 0.6), 1.8, 0.9, 0.6, 0, 0.45, -0.03); for (const x of [-0.46, 0.46]) { caja(mesa, osc, 0.84, 0.52, 0.05, x, 1.34, -0.1); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.79, 0.47), ciclo); q.position.set(x, 1.34, -0.07); mesa.add(q); caja(mesa, osc, 0.05, 0.2, 0.05, x, 1.03, -0.12); }
  const gde = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.55), ciclo); gde.position.set(2.7, 2.9, 16.9); gde.rotation.y = Math.PI; e.add(gde); caja(e, osc, 2.75, 1.7, 0.06, 2.7, 2.9, 16.96);
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const a = new THREE.Vector3(x * 0.45, 0.22, z > 0 ? 2.05 : -2.1), b = new THREE.Vector3(x * 1.5, 0.02, z > 0 ? 2.75 : -2.8), t = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.006, a.distanceTo(b)), M("#d9591e", 0.7)); t.position.copy(a).lerp(b, 0.5); t.lookAt(b.clone().add(banco.position)); banco.add(t); }
  e.add(new THREE.HemisphereLight("#eef5ff", "#7d8588", 1.5)); const s = new THREE.DirectionalLight("#ffffff", 1.6); s.shadow.radius = 9;
  const m = terminar(R, e, { sol: s, amb: 0.95, exposicion: 0.95 });
  m.alMover = (tl, metros) => giran.forEach((c) => (c.rotation.x = -metros / 0.2)); return m;
}

const mBruma = (e, c, a, b) => { e.fog = new THREE.Fog(c, a, b); };
async function terreno(R, opc) {
  const e = new THREE.Scene();
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, map: lienzo(1024, 512, (g, w, h, r) => { const d = g.createLinearGradient(0, 0, 0, h * 0.52); d.addColorStop(0, "#2f6fb0"); d.addColorStop(0.55, "#7fb0d8"); d.addColorStop(1, "#e7ddc9"); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = "#c9b18c"; g.fillRect(0, h * 0.503, w, h); for (let i = 0; i < 60; i++) { const x = r() * w, y = h * (0.2 + 0.18 * r()); g.fillStyle = `rgba(255,255,255,${0.05 * r()})`; g.beginPath(); g.ellipse(x, y, 90 * r() + 30, 4 + 5 * r(), 0, 0, 7); g.fill(); }
    for (const [c, a, y] of [["#a9a6ad", 16, 0], ["#8f8279", 11, 3]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h * 0.505); let q = 0; for (let x = 0; x <= w; x += 6) { q = 0.8 * q + (r() - 0.5) * a * 0.5; g.lineTo(x, h * 0.5 - Math.abs(a * (0.45 + 0.4 * Math.sin(x * 2 * Math.PI / w * 5 + y) + 0.25 * Math.sin(x * 2 * Math.PI / w * 13))) - q * 0.4 + 2); } g.lineTo(w, h * 0.505); g.fill(); } }) })); e.add(cielo);
  cielo.material.color.setScalar(1.5);
  const tierra = concreto("#b8a58a", [70, 70], false), suelo = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), M("#ffffff", 0.95, 0, { map: tierra })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; e.add(suelo); mBruma(e, "#d9cdb6", 90, 520);
  // coches de relleno: misma carrocería, versión ligera, en filas; a cada uno le toca un color común de 2009–2015
  const traer = async (u) => { const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(u), ps = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) ps.push(o); }); return ps; };
  const [cerca1, medio1, lejos1] = await Promise.all(["passat-b6", "jetta-tdi-cerca", "jetta-mk5-lejos"].map((n) => traer(`../../models/${n}.glb`))); // detalle enfrente, ligeros al fondo
  const r = azar(5), sitios = [], colores = ["#c9ccce", "#e9e9e6", "#17181a", "#5d6266", "#1c2f4a", "#7e1a1c", "#8f9396", "#2c3136", "#e9e9e6", "#b9b3a4"];
  for (let b = 0; b < 4; b++) for (let c = -13; c <= 13; c++) for (let k = 0; k < 2; k++) { const x = c * 2.55, z = 5.4 + b * 17 + k * 5.0 + (b || k ? 0 : 0); if (b === 0 && k === 0 && c === 0) continue; if (r() < 0.03) continue; sitios.push([x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.5, Math.PI + (r() - 0.5) * 0.05]); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), uno = new THREE.Vector3(1, 1, 1);
  const todos = sitios.map((x, i) => [...x, i]);
  for (const [piezas, sitios] of [[cerca1, todos.filter((x) => x[1] < 8 && Math.abs(x[0]) < 9)], [medio1, todos.filter((x) => x[1] < 12 && !(x[1] < 8 && Math.abs(x[0]) < 9))], [lejos1, todos.filter((x) => x[1] >= 12)]]) for (const o of piezas) { const pint = /paint/.test(o.material.name), mat = o.material.clone(); if (pint) { mat.color.set("#ffffff"); mat.metalness = 0.35; mat.roughness = 0.42; } const I = new THREE.InstancedMesh(o.geometry, mat, sitios.length); sitios.forEach(([x, z, ry, n], i) => { m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(Y, ry), uno).multiply(o.matrixWorld); I.setMatrixAt(i, m4); if (pint) I.setColorAt(i, new THREE.Color(colores[(n * 7 + (n >> 3)) % colores.length])); ; }); I.frustumCulled = false; I.castShadow = /paint|tire/.test(o.material.name); I.receiveShadow = true; e.add(I); }
  const poste = M("#8b8f91", 0.5, 0.7), malla = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, alphaTest: 0.2, map: lienzo(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = "rgba(150,152,152,.8)"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 64); c.moveTo(64, 0); c.lineTo(0, 64); c.stroke(); }, [600, 14]) });
  const cerca = new THREE.Mesh(new THREE.PlaneGeometry(90, 2.2), malla); cerca.position.set(0, 1.1, 74); e.add(cerca); for (let i = -15; i <= 15; i++) cil(e, poste, 0.035, 2.4, i * 3, 1.2, 74);
  e.add(new THREE.HemisphereLight("#cfe2f5", "#b99c70", 1.2)); const s = new THREE.DirectionalLight("#fff0d6", 3.4); s.shadow.radius = 2;
  return terminar(R, e, { sol: s, dir: [-0.75, 0.62, -0.5], ancho: 16, lejos: 90, amb: 1.15, exposicion: 1.12, centro: [0, 2.2, 1] });
}

const ventanal = (e, x, y, z, w, h, ry, f = 3.2) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false, map: lienzo(256, 256, (g, W, H, r) => { g.fillStyle = "#2b3230"; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = 205 + r() * 50; g.fillStyle = `rgb(${v},${v},${v * 0.94})`; g.fillRect(i * 42.6 + 3, j * 42.6 + 3, 37, 37); } }) }); m.color.setScalar(f); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; e.add(o); return o; };
const muro60 = (zoc) => { const m = M("#ffffff", 0.9, 0, { map: lienzo(512, 512, (g, w, h, r) => { g.fillStyle = "#cfc6ae"; g.fillRect(0, 0, w, h); manchas(g, w, h, r, 60, "70,50,20", 0.14, 120); g.fillStyle = zoc; g.fillRect(0, h * 0.74, w, h * 0.26); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, h * 0.737, w, 3); manchas(g, w, h, r, 40, "0,0,0", 0.16, 60); }) }); m.userData.paso = 6; return m; };
async function fabrica60(R) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#b9b5a4"); mBruma(e, "#c2beae", 22, 85);
  cuarto(e, 22, 7.5, 80, -14, muro60("#5d7563"), M("#ffffff", 0.5, 0, { map: concreto("#86837a", [5, 18]) }), M("#8f8d82", 0.95));
  const col = M("#5d7563", 0.7), gris = M("#6f716c", 0.6, 0.5), viga = M("#4d5551", 0.7, 0.4);
  for (let i = 0; i < 12; i++) { const z = -11 + i * 6.4; for (const x of [-5.6, 5.6]) { caja(e, col, 0.42, 7.5, 0.42, x, 3.75, z); caja(e, M("#c9a227", 0.7), 0.44, 0.3, 0.44, x, 1.1, z); } caja(e, viga, 22, 0.35, 0.25, 0, 6.7, z).castShadow = false; for (const s of [-1, 1]) ventanal(e, s * 10.95, 4.6, z + 3.2, 5.2, 3.4, -s * Math.PI / 2); const d = new THREE.Mesh(new THREE.PlaneGeometry(20, 1.7), luzPlana("#fff6e2", 3.6)); d.rotation.x = Math.PI / 2 + 0.75; d.position.set(0, 7.3, z + 3); e.add(d); for (const x of [-2.9, 2.9]) { cil(e, viga, 0.012, 1.4, x, 5.9, z + 1.6); const p = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 24, 1, true), M("#2f4a3b", 0.5, 0.2, { side: THREE.DoubleSide })); p.position.set(x, 5.2, z + 1.6); e.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1), luzPlana("#ffe3b0", 7)); b.position.set(x, 5.08, z + 1.6); e.add(b); } }
  // rieles de la línea, líneas amarillas, racks con piezas y transportador aéreo
  for (const x of [-1.75, 1.75]) caja(e, M("#c9a227", 0.7), 0.1, 0.006, 78, x, 0.004, 25).castShadow = false; for (const x of [-0.62, 0.62]) caja(e, gris, 0.09, 0.012, 78, x, 0.007, 25);
  for (const x of [-3.6, 3.6]) { caja(e, viga, 0.12, 0.2, 78, x, 4.3, 25).castShadow = false; for (let i = 0; i < 16; i++) { const z = -9 + i * 4.6, c = M(["#8a0d10", "#e8e4d8", "#35577a"][i % 3], 0.35, 0.2); cil(e, gris, 0.015, 0.9, x, 3.85, z); const o = caja(e, c, 0.09, 0.62, 1.0, x, 3.1, z, 0); o.geometry = new THREE.CylinderGeometry(1.6, 1.6, 1.0, 24, 1, true, 0, 0.45); o.material.side = THREE.DoubleSide; o.position.x += -1.55; o.position.y = 3.0; o.rotation.x = Math.PI / 2; } }
  const r = azar(9); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const z = -8 + i * 6.4, x = s * 8.2; for (const y of [0.35, 1.0, 1.65]) { caja(e, gris, 1.1, 0.04, 2.6, x, y, z); for (let k = 0; k < 5; k++) { const h = 0.16 + r() * 0.25; caja(e, M(["#6b4a2b", "#777a78", "#3c4744", "#8e7a55"][(k + i) % 4], 0.8), 0.7, h, 0.3 + r() * 0.15, x, y + 0.02 + h / 2, z - 1 + k * 0.5); } } for (const a of [-1.28, 1.28]) for (const b of [-0.52, 0.52]) caja(e, gris, 0.05, 2.1, 0.05, x + b, 1.05, z + a); }
  e.add(new THREE.HemisphereLight("#fff7e6", "#79746a", 1.3)); const s = new THREE.DirectionalLight("#fff2dc", 1.8); s.shadow.radius = 7;
  return terminar(R, e, { sol: s, dir: [0.45, 1, -0.35], ancho: 9, amb: 0.95, exposicion: 0.9 });
}
async function carreras60(R) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#3a342b");
  cuarto(e, 12, 4.8, 20, -7, muro60("#7a2a22"), M("#ffffff", 0.45, 0, { map: concreto("#77726a", [3, 4]) }), M("#9c9484", 0.95));
  const mad = M("#7b5630", 0.75), gris = M("#80837f", 0.4, 0.75), hule = M("#141414", 0.9), viga = M("#454b48", 0.7, 0.4); const r = azar(4);
  for (let i = 0; i < 5; i++) { caja(e, viga, 12, 0.3, 0.2, 0, 4.5, -4 + i * 4).castShadow = false; for (const x of [-2.4, 2.4]) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.26, 24, 1, true), M("#26352d", 0.5, 0.2, { side: THREE.DoubleSide })); p.position.set(x, 3.75, -3 + i * 4); e.add(p); cil(e, viga, 0.012, 0.7, x, 4.15, -3 + i * 4); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1), luzPlana("#ffdca0", 9)); b.position.set(x, 3.64, -3 + i * 4); e.add(b); } }
  for (const z of [3, 8.5]) for (const s of [-1, 1]) ventanal(e, s * 5.97, 3.1, z, 3.4, 1.9, -s * Math.PI / 2, 2.8); 
  caja(e, mad, 7.6, 0.08, 0.8, -1.2, 0.95, 12.4); for (let i = 0; i < 6; i++) caja(e, mad, 0.1, 0.92, 0.7, -4.8 + i * 1.45, 0.46, 12.4);
  caja(e, M("#9a8a68", 0.85), 5.4, 1.5, 0.05, -1.4, 2.1, 12.93); // tablero con siluetas de herramienta
  for (let i = 0; i < 26; i++) { const x = -3.9 + i * 0.2, h = 0.22 + 0.5 * r(), y = 2.68 - h / 2; caja(e, i % 5 === 4 ? M("#a8241d", 0.5) : gris, 0.035, h, 0.02, x, y, 12.88); const c = cil(e, gris, 0.045, 0.02, x, y - h / 2, 12.88, "z", 12); c.scale.x = 1; }
  for (let i = 0; i < 7; i++) { const h = 0.12 + 0.25 * r(); caja(e, M(["#a8241d", "#4c5a55", "#807a6a", "#c8b27a"][i % 4], 0.6, 0.2), 0.25 + r() * 0.25, h, 0.3, -4.4 + i * 1.0, 0.99 + h / 2, 12.35); }
  for (const [x, z, n] of [[4.6, 11.6, 4], [3.8, 12.2, 3], [-5.1, 9.6, 4], [5.1, 6.6, 3]]) for (let k = 0; k < n; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.085, 14, 32), hule); t.rotation.x = Math.PI / 2; t.position.set(x + (r() - 0.5) * 0.05, 0.085 + k * 0.17, z); t.castShadow = t.receiveShadow = true; e.add(t); }
  for (const [x, z, c] of [[-5.2, 7.6, "#1f4f7a"], [-5.2, 7.0, "#a8241d"], [5.2, 9.2, "#b98d1e"]]) { cil(e, M(c, 0.45, 0.3), 0.28, 0.88, x, 0.44, z, "y", 32); for (const y of [0.3, 0.6]) cil(e, M(c, 0.45, 0.3), 0.29, 0.02, x, y, z, "y", 32); }
  const mot = new THREE.Group(); mot.position.set(3.0, 0, 10.2); mot.rotation.y = 0.7; e.add(mot); // motor en su soporte
  caja(mot, gris, 0.36, 0.42, 0.62, 0, 0.95, 0); caja(mot, M("#b9bcb8", 0.35, 0.8), 0.44, 0.12, 0.64, 0, 1.22, 0); for (const x of [-0.12, 0.12]) cil(mot, M("#c9ccc8", 0.3, 0.8), 0.06, 0.62, x, 1.3, 0, "z"); for (let i = 0; i < 4; i++) cil(mot, M("#c9ccc8", 0.3, 0.8), 0.035, 0.2, 0.28, 1.12, -0.24 + i * 0.16, "x"); for (const z of [-0.35, 0.35]) { caja(mot, viga, 0.05, 0.75, 0.05, 0, 0.38, z); caja(mot, viga, 0.7, 0.05, 0.05, 0, 0.03, z); }
  e.add(new THREE.HemisphereLight("#ffe9c8", "#6b5f50", 1.35)); const s = new THREE.DirectionalLight("#ffe6bf", 1.9); s.shadow.radius = 7;
  return terminar(R, e, { sol: s, dir: [-0.35, 1, -0.3], amb: 1.05, exposicion: 0.95 });
}

async function suburbio(R) {
  const e = new THREE.Scene(), r = azar(21), carga = (u, rep) => new THREE.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, map: lienzo(2048, 1024, (g, w, h, r) => {
    const d = g.createLinearGradient(0, 0, 0, h * 0.5); d.addColorStop(0, "#3d78b8"); d.addColorStop(0.6, "#8fbbe0"); d.addColorStop(1, "#f1e3cd"); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 15; i++) { const x = r() * w, y = h * (0.2 + 0.25 * r()), a = 60 + r() * 170; for (let k = 0; k < 26; k++) { const s = a * (0.12 + 0.2 * r()), px = x + (r() - 0.5) * a * 2, py = y + (r() - 0.5) * a * 0.22, q = g.createRadialGradient(px, py, 0, px, py, s); q.addColorStop(0, "rgba(255,250,242,.16)"); q.addColorStop(1, "rgba(255,250,242,0)"); g.fillStyle = q; g.fillRect(px - s, py - s, 2 * s, 2 * s); } } }) })); cielo.material.color.setScalar(0.82); e.add(cielo); mBruma(e, "#dfe0d8", 45, 260);
  const plano = (m, w, l, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; e.add(o); return o; };
  const pasto = M("#b9c48c", 1, 0, { map: await carga("../escenarios/pasto.jpg", [90, 60]) }), asf = M("#a3a3a3", 0.95, 0, { map: await carga("../escenarios/asfalto.jpg", [70, 3]) });
  plano(pasto, 260, 160, 0, -0.02, 60); plano(asf, 260, 9.5, 0, -0.005, -2.9); plano(pasto, 260, 60, 0, -0.02, -38);
  const cem = (rep, c = "#8f8b82") => M("#ffffff", 0.9, 0, { map: concreto(c, rep) });
  caja(e, cem([170, 1]), 260, 0.1, 1.5, 0, -0.035, 2.75); caja(e, cem([170, 1], "#7d7a73"), 260, 0.12, 0.18, 0, -0.045, 1.92); plano(cem([3, 6]), 6.4, 12.6, 0, 0.004, 8.6);
  // casas de madera con cochera al frente
  const teja = (c) => M("#ffffff", 0.95, 0, { side: THREE.DoubleSide, map: lienzo(512, 512, (g, w, h, r) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 12; x++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.28 * r()})` : `rgba(255,255,255,${0.12 * r()})`; g.fillRect(x * 46 + (y % 2) * 23, y * 32, 44, 30); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, y * 32 + 29, w, 3); } }, [0.32, 0.32]) });
  const tabla = (c, a, h) => M("#ffffff", 0.8, 0, { map: lienzo(256, 256, (g, w, hh) => { g.fillStyle = c; g.fillRect(0, 0, w, hh); for (let y = 0; y < 8; y++) { g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(0, y * 32 + 28, w, 4); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(0, y * 32, w, 5); } }, [a / 1.4, h / 1.4]) });
  const blanco = M("#dcd8cd", 0.6), vid = M("#26333d", 0.06, 0.55), cobre = M("#3a3a38", 0.4, 0.6);
  const techo = (G, m, w, l, y, alto, z, sobre = 0.45) => { // dos aguas con la cumbrera hacia el frente o a lo ancho
    const a = Math.atan2(alto, w / 2), L = Math.hypot(alto, w / 2) + sobre; for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, l + 0.7), m); const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * l, u.getX(i) * L); o.position.set(s * (L / 2) * Math.cos(a), y + alto - (L / 2) * Math.sin(a) + 0.07, z); o.rotation.z = -s * a; o.castShadow = o.receiveShadow = true; G.add(o); } };
  const pico = (G, m, w, y, alto, z) => { const f = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, alto)]), g = new THREE.ShapeGeometry(f), o = new THREE.Mesh(g, m.clone()); o.material.side = THREE.DoubleSide; o.material.map = m.map.clone(); o.material.map.repeat.set(1 / 1.4, 1 / 1.4); o.position.set(0, y, z); o.receiveShadow = true; G.add(o); };
  const ventana = (G, x, y, z, w, h, post) => { caja(G, blanco, w + 0.2, h + 0.2, 0.08, x, y, z - 0.03); caja(G, vid, w, h, 0.06, x, y, z - 0.06); caja(G, blanco, 0.05, h, 0.05, x, y, z - 0.09); caja(G, blanco, w, 0.05, 0.05, x, y, z - 0.09); if (post) for (const s of [-1, 1]) { caja(G, post, 0.36, h + 0.12, 0.05, x + s * (w / 2 + 0.32), y, z - 0.03); for (let k = 0; k < 9; k++) caja(G, post, 0.29, 0.03, 0.03, x + s * (w / 2 + 0.32), y - h / 2 + 0.1 + k * (h / 9), z - 0.065); } };
  const casa = (x, z, espejo, cp, ct, cpost, ry = 0) => {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; G.scale.x = 1; e.add(G); const p = tabla(cp, 9, 5.6), t = teja(ct), post = M(cpost, 0.7), s = espejo ? -1 : 1;
    const C = new THREE.Group(); G.add(C); caja(C, tabla(cp, 6.6, 3), 6.6, 3.0, 8, 0, 1.5, 4); techo(C, t, 6.6, 8, 3.0, 2.1, 4); pico(C, p, 6.6, 3.0, 2.1, -0.01); // cochera
    caja(C, blanco, 5.2, 2.5, 0.06, 0, 1.25, -0.02); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const o = caja(C, i === 3 ? vid : M("#dedad0", 0.6), 0.7, 0.42, 0.05, -2.1 + k * 0.84, 0.36 + i * 0.6, -0.055); o.castShadow = false; } for (let i = 1; i < 4; i++) caja(C, M("#8f8c85", 0.8), 5.0, 0.02, 0.05, 0, 0.06 + i * 0.6, -0.04);
    for (const a of [-2.95, 2.95]) { caja(C, cobre, 0.16, 0.34, 0.16, a, 2.05, -0.1); caja(C, luzPlana("#ffdca0", 1.6), 0.1, 0.18, 0.1, a, 2.05, -0.13); } ventana(C, 0, 3.75, 0, 0.8, 0.8);
    const B = new THREE.Group(); B.position.set(s * 8, 0, 1.6); G.add(B); caja(B, tabla(cp, 9.6, 5.6), 9.6, 5.6, 8, 0, 2.8, 4); const H = new THREE.Group(); H.rotation.y = Math.PI / 2; H.position.set(0, 0, 4); B.add(H); techo(H, t, 8, 9.6, 5.6, 2.4, 0); // cuerpo de dos pisos
    for (const a of [-3, 0, 3]) ventana(B, a, 4.25, 0, 1.15, 1.35, post); ventana(B, s * 2.4, 1.6, 0, 1.9, 1.5, post); caja(B, blanco, 1.35, 2.4, 0.08, -s * 1.7, 1.3, -0.02); caja(B, post, 1.0, 2.1, 0.08, -s * 1.7, 1.15, -0.06);
    caja(B, cem([3, 1]), 9.2, 0.2, 1.9, 0, 0.06, -0.95); caja(B, t, 9.6, 0.1, 2.2, 0, 2.95, -1.0).rotation.x = -0.12; caja(B, blanco, 9.5, 0.18, 0.12, 0, 2.72, -1.95); for (const a of [-4.6, -1.55, 1.55, 4.6]) caja(B, blanco, 0.15, 2.6, 0.15, a, 1.4, -1.85);
    caja(B, M("#8a4a3a", 0.9), 0.9, 3.2, 0.7, s * 3.4, 7.3, 5.2); };
  casa(0, 15, false, "#c9d2d6", "#4b4a4c", "#27394a"); casa(-23, 16, false, "#e2d8bf", "#5a4a40", "#3f4d3a"); casa(26, 15.5, false, "#a9b7a2", "#4a4744", "#2d2d2d"); casa(48, 16, true, "#d9d6cf", "#5a4a40", "#6b2a24"); casa(-46, 15.5, false, "#b7c4cf", "#4b4a4c", "#22303c");
  for (const x of [-23, 26, 48, -46]) plano(cem([2, 5]), 5.6, 13, x, 0.003, 9.6);
  // árboles y arbustos: muchas hojas recortadas, con sombra
  const hoja = lienzo(256, 256, (g, w, h, r) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 210; i++) { const x = w / 2 + (r() - 0.5) * w * 0.86, y = h / 2 + (r() - 0.5) * h * 0.86; if (Math.hypot(x - w / 2, y - h / 2) > w * 0.44) continue; const v = 0.55 + r() * 0.6; g.fillStyle = `rgb(${78 * v},${108 * v},${44 * v})`; g.beginPath(); g.ellipse(x, y, 12, 5.5, r() * 6.3, 0, 6.3); g.fill(); } });
  const mh = new THREE.MeshStandardMaterial({ map: hoja, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), puntos = [], Y = new THREE.Vector3(0, 1, 0);
  const bola = (x, y, z, rx, ry, rz, n, s) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), k = 0.55 + 0.45 * Math.cbrt(r()); const d = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); puntos.push([x + d.x * rx * k, y + d.y * ry * k, z + d.z * rz * k, s * (0.7 + 0.6 * r()), d, 0.55 + 0.45 * k * (0.65 + 0.35 * d.y)]); } };
  const arbol = (x, z, h) => { const c = cil(e, M("#5a4736", 1), 0.16 * h / 7, h * 0.55, x, h * 0.27, z, "y", 10); c.scale.x = 1.1; for (let k = 0; k < 7; k++) { const a = k * 0.9, q = k ? 0.2 * h : 0; bola(x + Math.cos(a) * q, h * (0.62 + 0.14 * r() + (k ? 0 : 0.16)), z + Math.sin(a) * q, h * 0.2, h * 0.17, h * 0.2, 95, 0.13 * h); } };
  for (const [x, z, h] of [[-6.8, 7.5, 7], [15.5, 6.2, 8], [-15.5, 7.2, 8.5], [34, 7, 7.5], [-33, 6.8, 8], [-10, 34, 14], [6, 36, 13], [20, 35, 15], [-26, 36, 14], [40, 34, 14], [-44, 34, 15], [58, 30, 13], [-62, 28, 13], [30, 40, 16], [-2, 42, 16], [-17, 40, 16]]) arbol(x, z, h);
  for (let i = 0; i < 9; i++) bola(4.4 + i * 1.0, 0.42, 14.1 - (i > 3 ? 0.4 : 0), 0.6, 0.5, 0.5, 34, 0.42); for (const x of [-3.9, -4.6, 22, 21, -27]) bola(x, 0.45, 14.4, 0.55, 0.55, 0.55, 34, 0.42);
  const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mh, puntos.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); const nor = I.geometry.attributes.normal; for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 0.8, 0.6);
  puntos.forEach(([x, y, z, s, d, v], i) => { q.setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); I.setMatrixAt(i, m4); I.setColorAt(i, c.setRGB(v * (1 + r() * 0.25), v * 1.05, v * 0.9)); }); I.castShadow = true; I.receiveShadow = true; e.add(I);
  // buzón en la banqueta y bote de basura
  caja(e, M("#6d5137", 0.9), 0.1, 1.05, 0.1, -3.9, 0.5, 3.9); const bz = cil(e, M("#e8e6e0", 0.5, 0.2), 0.12, 0.48, -3.9, 1.16, 3.85, "z"); bz.scale.y = 1; caja(e, M("#a3211d", 0.6), 0.02, 0.18, 0.05, -3.77, 1.27, 3.9);
  e.add(new THREE.HemisphereLight("#cfe0f2", "#7d8262", 1.15)); const s = new THREE.DirectionalLight("#ffdba6", 3.4); s.shadow.radius = 3;
  return terminar(R, e, { sol: s, dir: [-0.62, 0.62, -0.55], ancho: 17, lejos: 90, amb: 0.95, exposicion: 0.88, centro: [0, 1.4, 3] });
}
// taller universitario: todo es geometría (nada de foto), así la cámara puede girar lo que quiera
async function taller3d(R) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#0b0d0f");
  const lamina = M("#ffffff", 0.6, 0.15, { map: lienzo(512, 512, (g, w, h, r) => { for (let i = 0; i < 32; i++) { const d = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); d.addColorStop(0, "#77828a"); d.addColorStop(0.45, "#a3adb3"); d.addColorStop(0.75, "#8d979e"); d.addColorStop(1, "#5d676e"); g.fillStyle = d; g.fillRect(i * 16, 0, 16, h); } g.fillStyle = "#26333c"; g.fillRect(0, h * 0.76, w, h * 0.24); g.fillStyle = "#c9a227"; g.fillRect(0, h * 0.75, w, 5); manchas(g, w, h, r, 26, "0,0,0", 0.12, 110); }) }); lamina.userData.paso = 4.8;
  cuarto(e, 16, 5.2, 26, -9, lamina, M("#ffffff", 0.3, 0, { map: concreto("#4d4f4e", [5, 8]) }), M("#3a4045", 0.95));
  const acero = M("#8f979c", 0.4, 0.8), osc = M("#17191b", 0.55, 0.4), viga = M("#2c3338", 0.6, 0.5), rojo = M("#a3201c", 0.42, 0.25), azul = M("#27567c", 0.45, 0.25), blanco = M("#dfe2e2", 0.6), hule = M("#101112", 0.9);
  for (let i = 0; i < 6; i++) { const z = -7 + i * 4.6; caja(e, viga, 16, 0.34, 0.2, 0, 4.95, z).castShadow = false; for (const x of [-7.85, 7.85]) caja(e, viga, 0.28, 5.2, 0.28, x, 2.6, z); for (const x of [-4.4, 0, 4.4]) { caja(e, osc, 0.42, 0.07, 2.6, x, 4.62, z + 2.3).castShadow = false; caja(e, luzPlana("#f3f7ff", 5.5), 0.32, 0.04, 2.5, x, 4.57, z + 2.3).castShadow = false; } }
  // fondo: cortina metálica, banco de trabajo con tablero, gabinetes, llantas
  const cortina = M("#ffffff", 0.5, 0.35, { map: lienzo(64, 512, (g, w, h) => { for (let i = 0; i < 26; i++) { const d = g.createLinearGradient(0, i * 20, 0, i * 20 + 20); d.addColorStop(0, "#c3c8ca"); d.addColorStop(0.8, "#8b9296"); d.addColorStop(1, "#4c5256"); g.fillStyle = d; g.fillRect(0, i * 20, w, 20); } }) });
  caja(e, viga, 4.6, 4.0, 0.12, 4.0, 2.0, 16.9); caja(e, cortina, 4.2, 3.7, 0.1, 4.0, 1.85, 16.8);
  const banco = (x, z, ry, w) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; e.add(b); caja(b, M("#6b4c30", 0.65), w, 0.07, 0.75, 0, 0.93, 0); caja(b, azul, w - 0.1, 0.86, 0.62, 0, 0.46, -0.03); for (let i = 0; i < w / 0.6 - 1; i++) for (let j = 0; j < 3; j++) { caja(b, M("#306791", 0.45, 0.25), 0.54, 0.24, 0.02, -w / 2 + 0.4 + i * 0.6, 0.2 + j * 0.27, 0.29); caja(b, acero, 0.3, 0.02, 0.03, -w / 2 + 0.4 + i * 0.6, 0.27 + j * 0.27, 0.31); }
    const tab = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.25), new THREE.MeshStandardMaterial({ roughness: 0.8, map: lienzo(1024, 400, (g, W, H, r) => { g.fillStyle = "#3a4247"; g.fillRect(0, 0, W, H); g.fillStyle = "#23292c"; for (let i = 0; i < 64; i++) for (let j = 0; j < 25; j++) g.fillRect(i * 16 + 6, j * 16 + 6, 3, 3); for (let i = 0; i < 22; i++) { const x0 = 30 + i * 45, y0 = 50 + (i % 3) * 14, l = 110 + r() * 150; g.fillStyle = ["#c5cacc", "#b32a22", "#c5cacc", "#d9a520"][i % 4]; g.fillRect(x0, y0 + 40, 9, l); g.fillStyle = "#c5cacc"; g.beginPath(); g.arc(x0 + 4, y0 + 34, 15, 0, 7); g.fill(); g.fillStyle = "#3a4247"; g.beginPath(); g.arc(x0 + 4, y0 + 28, 8, 0, 7); g.fill(); } }) })); tab.position.set(0, 1.75, -0.36); b.add(tab);
    caja(b, osc, 0.5, 0.36, 0.05, w * 0.22, 1.24, -0.1); const q = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.31), new THREE.MeshBasicMaterial({ toneMapped: false, map: lienzo(256, 176, (g, W, H) => { g.fillStyle = "#07131b"; g.fillRect(0, 0, W, H); g.strokeStyle = "#8fe07a"; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 64; i++) g.lineTo(i * 4, 120 - 50 * Math.abs(Math.sin(i * 0.21) * Math.sin(i * 0.05))); g.stroke(); }) })); q.position.set(w * 0.22, 1.24, -0.07); b.add(q); };
  banco(-2.6, 16.45, Math.PI, 5.4); banco(-7.35, 8.6, Math.PI / 2, 4.8);
  for (let i = 0; i < 3; i++) { const c = new THREE.Group(); c.position.set(7.3, 0, 4.6 + i * 1.15); c.rotation.y = -Math.PI / 2; e.add(c); caja(c, i === 1 ? blanco : rojo, 1.05, 1.95, 0.6, 0, 1.0, 0); for (let j = 0; j < 6; j++) { caja(c, osc, 1.0, 0.012, 0.01, 0, 0.35 + j * 0.28, 0.303); caja(c, acero, 0.6, 0.025, 0.03, 0, 0.52 + j * 0.28, 0.315); } }
  for (const [x, z, n] of [[0.95, 16.3, 4], [7.1, 10.4, 5], [7.1, 11.2, 3]]) for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.1, 14, 36), hule); t.rotation.x = Math.PI / 2; t.position.set(x, 0.11 + i * 0.205, z); t.castShadow = true; e.add(t); }
  // elevador de dos postes detrás del coche y equipo portátil de medición
  for (const x of [-3.3, 3.3]) { caja(e, rojo, 0.34, 3.6, 0.3, x, 1.8, 12.4); caja(e, osc, 0.6, 0.05, 0.8, x, 0.025, 12.4); caja(e, acero, 0.2, 0.5, 0.36, x, 0.6, 12.4); for (const d of [-1, 1]) { const b = caja(e, rojo, 1.5, 0.1, 0.12, x - Math.sign(x) * 0.72, 0.2, 12.4 + d * 0.5, d * Math.sign(x) * 0.6); b.castShadow = true; } } caja(e, rojo, 6.9, 0.2, 0.24, 0, 3.6, 12.4);
  const carro = (x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; e.add(c); for (const y of [0.18, 0.55, 0.92]) caja(c, acero, 0.95, 0.03, 0.55, 0, y, 0); for (const a of [-0.45, 0.45]) for (const b of [-0.25, 0.25]) { caja(c, acero, 0.03, 0.85, 0.03, a, 0.5, b); cil(c, hule, 0.05, 0.04, a, 0.05, b, "x"); } caja(c, blanco, 0.5, 0.3, 0.42, -0.18, 1.09, 0); caja(c, osc, 0.4, 0.2, 0.01, -0.18, 1.1, 0.215); caja(c, azul, 0.6, 0.26, 0.4, 0, 0.7, 0); cil(c, M("#4f7d5a", 0.4, 0.4), 0.08, 0.5, 0.32, 1.18, 0); };
  carro(2.75, 8.6, -2.5); carro(-3.2, 9.8, 2.6);
  e.add(new THREE.HemisphereLight("#e9f1fb", "#6d6a66", 0.9)); const s = new THREE.DirectionalLight("#ffffff", 1.7); s.shadow.radius = 9;
  return terminar(R, e, { sol: s, amb: 1.7, exposicion: 1.05 });
}

export const SETS = { taller3d, rodillos, terreno, suburbio, fabrica60, carreras60 };
