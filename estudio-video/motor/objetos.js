// Objetos 3D que cuentan parte de la historia. Dos clases:
//   mesas (se usan como lugar, sin coche):  {"tipo": "lugar", "lugar": "computadora", "sinCoche": true}  computadora del motor abierta
//                                           {"tipo": "lugar", "lugar": "mesaDibujo", "sinCoche": true}   plano a lápiz del coche del episodio
//   equipo montado en el coche:             "equipo": "medidor" en cualquier toma de pista o lugar
// Las mesas están a escala grande (1 unidad = 10 cm) y centradas en z = 5.4, para usar las mismas cámaras que los lugares.
import * as THREE from "three";
import { lienzo, M, caja, cil, luzPlana, terminar } from "./sets.js";

const grupo = (e, x, y, z, ry = 0, rx = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); e.add(g); return g; };
const manguera = (e, m, pts, r, n = 120) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, r, 14), m); t.castShadow = t.receiveShadow = true; e.add(t); return t; };
const cinta = (g, w, h, a, b) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(0, 0, w * 0.35, h); };

// ---------- medidor portátil de emisiones, colgado atrás del coche y conectado al escape ----------
export function medidor(c) {
  const g = new THREE.Group(), z = -c.largo / 2, alu = M("#b4babd", 0.35, 0.85), osc = M("#1b1e20", 0.5, 0.3), hue = M("#101112", 0.85);
  const flex = M("#ffffff", 0.35, 0.8, { map: lienzo(64, 16, (k, w, h) => cinta(k, w, h, "#d3d7d9", "#6b7073"), [70, 1]) });
  for (const x of [-0.42, 0.42]) caja(g, osc, 0.05, 0.05, 0.75, x, 0.42, z - 0.22); caja(g, alu, 1.16, 0.03, 0.52, 0, 0.45, z - 0.34); // parrilla de carga
  for (const y of [0.6, 0.75]) for (const s of [-1, 1]) caja(g, alu, 0.025, 0.02, 0.52, s * 0.57, y, z - 0.34); for (const s of [-1, 1]) for (const d of [-0.59, -0.09]) caja(g, alu, 0.025, 0.32, 0.025, s * 0.57, 0.6, z + d);
  caja(g, M("#e4e6e5", 0.45, 0.1), 0.56, 0.36, 0.4, -0.22, 0.645, z - 0.34); caja(g, osc, 0.5, 0.3, 0.012, -0.22, 0.645, z - 0.545);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.17), new THREE.MeshBasicMaterial({ toneMapped: false, map: lienzo(540, 340, (k, w, h) => { k.fillStyle = "#06120c"; k.fillRect(0, 0, w, h); k.fillStyle = "#8fe07a"; k.font = "600 64px Inter"; k.fillText("NOx", 26, 78); k.strokeStyle = "#1f3a28"; k.lineWidth = 2; for (let i = 1; i < 6; i++) { k.beginPath(); k.moveTo(0, 100 + i * 40); k.lineTo(w, 100 + i * 40); k.stroke(); } k.strokeStyle = "#ff5a45"; k.lineWidth = 9; k.beginPath(); [[20, 300], [90, 292], [140, 240], [190, 262], [250, 170], [300, 205], [360, 128], [420, 150], [520, 112]].forEach(([x, y]) => k.lineTo(x, y)); k.stroke(); }) }));
  p.rotation.y = Math.PI; p.position.set(-0.13, 0.68, z - 0.553); g.add(p);
  for (let i = 0; i < 3; i++) cil(g, M(["#c33a2a", "#d7a51e", "#3f8f5c"][i], 0.4, 0.3), 0.022, 0.02, -0.33 - i * 0.055, 0.73, z - 0.556, "z", 20); for (let i = 0; i < 2; i++) cil(g, alu, 0.03, 0.03, -0.35 - i * 0.075, 0.6, z - 0.556, "z", 20);
  caja(g, M("#23567f", 0.45, 0.2), 0.42, 0.24, 0.36, 0.32, 0.585, z - 0.34); caja(g, osc, 0.36, 0.05, 0.3, 0.32, 0.73, z - 0.34); for (let i = 0; i < 5; i++) caja(g, osc, 0.3, 0.012, 0.01, 0.32, 0.52 + i * 0.03, z - 0.523);
  manguera(g, flex, [[-0.52, 0.27, z + 0.1], [-0.53, 0.265, z - 0.12], [-0.6, 0.25, z - 0.36], [-0.5, 0.23, z - 0.64], [-0.1, 0.26, z - 0.76], [0.28, 0.36, z - 0.72], [0.36, 0.56, z - 0.6], [0.33, 0.6, z - 0.5]], 0.042); // del escape al analizador
  cil(g, M("#c8431f", 0.5, 0.3), 0.055, 0.07, -0.525, 0.268, z - 0.07, "z", 24); // abrazadera
  manguera(g, hue, [[0.2, 0.72, z - 0.2], [0.1, 0.95, z - 0.1], [-0.05, 0.92, z - 0.15], [-0.12, 0.8, z - 0.25]], 0.014, 40);
  return g;
}

// ---------- computadora del motor, abierta sobre la mesa ----------
export async function computadora(R) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#07090b");
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M("#ffffff", 0.55, 0.1, { map: lienzo(1024, 1024, (k, w, h) => { k.fillStyle = "#20292c"; k.fillRect(0, 0, w, h); k.strokeStyle = "#33413f"; for (let i = 0; i <= 16; i++) { k.lineWidth = i % 4 ? 1.5 : 4; k.beginPath(); k.moveTo(i * 64, 0); k.lineTo(i * 64, h); k.moveTo(0, i * 64); k.lineTo(w, i * 64); k.stroke(); } }, [8, 8]) })); mesa.rotation.x = -Math.PI / 2; mesa.receiveShadow = true; e.add(mesa);
  const g = grupo(e, 0, 0, 5.4), alu = M("#8d9498", 0.42, 0.85), neg = M("#121415", 0.45, 0.1), oro = M("#d2a545", 0.3, 0.9), est = M("#c9ced1", 0.3, 0.85);
  caja(g, alu, 3.5, 0.1, 2.5, 0, 0.06, 0); for (const s of [-1, 1]) { caja(g, alu, 0.1, 0.42, 2.5, s * 1.72, 0.26, 0); caja(g, alu, 3.5, 0.42, 0.1, 0, 0.26, s * 1.22); for (const t of [-1, 1]) { cil(g, alu, 0.17, 0.42, s * 1.72, 0.26, t * 1.22); cil(g, est, 0.09, 0.05, s * 1.72, 0.49, t * 1.22, "y", 6); } }
  const pista = lienzo(2048, 1440, (k, w, h, r) => { k.fillStyle = "#0d4a37"; k.fillRect(0, 0, w, h); k.strokeStyle = "#1c7458"; k.lineCap = "round"; for (let i = 0; i < 420; i++) { let x = r() * w, y = r() * h; k.lineWidth = 2 + r() * 3; k.beginPath(); k.moveTo(x, y); for (let j = 0; j < 3; j++) { const l = 40 + r() * 170, a = Math.floor(r() * 8) * Math.PI / 4; x += Math.cos(a) * l; y += Math.sin(a) * l; k.lineTo(x, y); } k.stroke(); k.fillStyle = "#c79a45"; k.beginPath(); k.arc(x, y, 5, 0, 7); k.fill(); k.fillStyle = "#0a2b20"; k.beginPath(); k.arc(x, y, 2, 0, 7); k.fill(); } k.strokeStyle = "rgba(225,235,228,.55)"; k.lineWidth = 2; for (let i = 0; i < 60; i++) k.strokeRect(r() * w, r() * h, 26 + r() * 40, 16 + r() * 30); });
  const pl = caja(g, M("#ffffff", 0.38, 0.05, { map: pista }), 3.24, 0.05, 2.24, 0, 0.2, 0); pl.castShadow = false;
  const chip = (x, z, w, d, h, txt, patas = 16) => { caja(g, neg, w, h, d, x, 0.24 + h / 2, z); for (let i = 0; i < patas; i++) for (const s of [-1, 1]) { const a = (i + 0.5) / patas - 0.5; caja(g, est, w * 0.5 / patas, 0.025, 0.07, x + a * w * 0.94, 0.24, z + s * (d / 2 + 0.03)); caja(g, est, 0.07, 0.025, d * 0.5 / patas, x + s * (w / 2 + 0.03), 0.24, z + a * d * 0.94); }
    const t = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, d * 0.86), M("#ffffff", 0.5, 0, { transparent: true, map: lienzo(256, 256, (k) => { k.clearRect(0, 0, 256, 256); k.fillStyle = "#aeb4b4"; k.font = "600 40px 'JetBrains Mono'"; txt.forEach((q, i) => k.fillText(q, 22, 100 + i * 52)); k.beginPath(); k.arc(32, 34, 9, 0, 7); k.fill(); }) })); t.rotation.x = -Math.PI / 2; t.rotation.z = Math.PI; t.position.set(x, 0.243 + h, z); g.add(t); };
  chip(-0.15, -0.1, 0.78, 0.78, 0.09, ["CONTROL", "MOTOR TDI"], 20); chip(0.85, 0.1, 0.42, 0.62, 0.07, ["MEMORIA"], 12); chip(-1.05, 0.25, 0.46, 0.46, 0.07, ["CAN"], 10); chip(0.75, -0.72, 0.36, 0.3, 0.06, [""], 8);
  for (let i = 0; i < 7; i++) { cil(g, M("#24282b", 0.4, 0.2), 0.105, 0.24, -1.4 + i * 0.27, 0.35, 0.86); cil(g, est, 0.098, 0.012, -1.4 + i * 0.27, 0.475, 0.86); }
  for (let i = 0; i < 46; i++) { const a = (i * 0.618) % 1, b = (i * 0.381 + 0.13) % 1, x = -1.45 + a * 2.9, z = -0.6 + b * 1.25; if (Math.hypot(x + 0.15, z + 0.1) < 0.66 || (x > 0.55 && x < 1.15 && z > -0.95 && z < 0.5) || (x < -0.7 && x > -1.4 && z > -0.1 && z < 0.6)) continue; caja(g, i % 3 ? M("#8a6a45", 0.5) : neg, 0.09, 0.035, 0.05, x, 0.245, z, i % 2 ? Math.PI / 2 : 0); for (const s of [-1, 1]) caja(g, est, 0.018, 0.037, 0.052, x + (i % 2 ? 0 : s * 0.045), 0.245, z + (i % 2 ? s * 0.045 : 0), i % 2 ? Math.PI / 2 : 0); }
  cil(g, est, 0.09, 0.09, 0.35, 0.28, 0.62); caja(g, est, 0.3, 0.1, 0.12, 1.2, 0.28, 0.8); // cristal y bobina
  caja(g, neg, 2.5, 0.34, 0.5, 0, 0.36, -1.12); for (let j = 0; j < 2; j++) { caja(g, M("#1d2022", 0.6), 1.12, 0.3, 0.34, -0.62 + j * 1.24, 0.36, -1.5); for (let i = 0; i < 15; i++) for (let q = 0; q < 3; q++) caja(g, oro, 0.028, 0.028, 0.12, -1.1 + j * 1.24 + i * 0.068, 0.28 + q * 0.08, -1.7); } // conector
  const tapa = grupo(e, 2.9, 0.34, 6.6, 0.5); caja(tapa, alu, 3.5, 0.08, 2.5, 0, 0, 0); for (let i = 0; i < 9; i++) caja(tapa, alu, 0.1, 0.12, 2.2, -1.4 + i * 0.35, 0.09, 0);
  const d = grupo(e, -2.7, 0.14, 4.6, 0.9); cil(d, M("#b3281f", 0.35), 0.13, 1.1, 0, 0, 0.9, "z", 8); cil(d, est, 0.04, 1.6, 0, 0, -0.4, "z", 12); // desarmador
  const foco = new THREE.PointLight("#7dffb0", 0, 2.6, 2); foco.position.set(-0.15, 0.9, 5.3); e.add(foco); const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), luzPlana("#7dff9a", 1)); led.position.set(0.42, 0.27, 4.98); e.add(led);
  for (const [x, z, w] of [[-4, 9, 3], [5, 3, 2.4]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, 3), luzPlana("#e8f1ff", 5)); l.position.set(x, 6.5, z); l.lookAt(0, 0, 5.4); e.add(l); }
  e.add(new THREE.HemisphereLight("#dfe9f5", "#20262a", 0.55)); const s = new THREE.DirectionalLight("#fff3e2", 2.6); s.shadow.radius = 5;
  const m = terminar(R, e, { sol: s, dir: [-0.6, 1, 0.35], ancho: 5, amb: 1.1, lejos: 40, centro: [0, 1.4, 5.4] });
  m.alMover = (tl) => { const k = 0.5 + 0.5 * Math.sin(tl * 7); foco.intensity = 0.5 + k * 1.6; led.material.color.set("#7dff9a").multiplyScalar(1 + k * 7); }; return m;
}

// ---------- mesa de dibujo con el plano del coche: los contornos salen del modelo 3D ----------
function contornos(R, plantilla, dir, W, H, ancho, centroY) { // vista plana; donde cambia la dirección de la lámina va una línea
  const e = new THREE.Scene(), o = plantilla.clone(true); e.add(o); e.background = new THREE.Color(0, 0, 0); e.overrideMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  const a = ancho / 2, b = a * H / W, c = new THREE.OrthographicCamera(-a, a, b, -b, 0.1, 40); c.position.set(dir[0] * 15, centroY, dir[2] * 15); c.lookAt(0, centroY, 0);
  const t = new THREE.WebGLRenderTarget(W, H, { samples: 0 }), px = new Uint8Array(W * H * 4), tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(t); R.setClearColor(0x000000, 1); R.clear(); R.render(e, c); R.readRenderTargetPixels(t, 0, 0, W, H, px); R.setRenderTarget(null); R.toneMapping = tm; t.dispose();
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"), im = g.createImageData(W, H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = (y * W + x) * 4; let d = 0; for (const j of [4, W * 4]) d += Math.abs(px[i + j] - px[i - j]) + Math.abs(px[i + j + 1] - px[i - j + 1]) + Math.abs(px[i + j + 2] - px[i - j + 2]); const k = ((H - 1 - y) * W + x) * 4; im.data[k] = 34; im.data[k + 1] = 36; im.data[k + 2] = 44; im.data[k + 3] = Math.max(0, Math.min(225, (d - 45) * 2)); }
  g.putImageData(im, 0, 0); return cv;
}
export async function mesaDibujo(R, ep, _, autos) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#0d0a07"); const a = autos[ep.cocheDefault];
  const lado = contornos(R, a.plantilla, [1, 0, 0], 2000, 700, a.largo * 1.06, a.alto / 2), frente = contornos(R, a.plantilla, [0, 0, 1], 900, 700, a.largo * 1.06 * 0.45, a.alto / 2), atras = contornos(R, a.plantilla, [0, 0, -1], 900, 700, a.largo * 1.06 * 0.45, a.alto / 2);
  const papel = lienzo(3000, 2000, (g, w, h, r) => {
    g.fillStyle = "#cfc3a6"; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,70,40" : "255,250,235"},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.strokeStyle = "rgba(70,95,125,.16)"; g.lineWidth = 2; for (let i = 0; i <= 60; i++) { g.beginPath(); g.moveTo(i * 50, 0); g.lineTo(i * 50, h); g.moveTo(0, i * 50); g.lineTo(w, i * 50); g.stroke(); }
    g.strokeStyle = "rgba(40,40,48,.75)"; g.lineWidth = 6; g.strokeRect(70, 70, w - 140, h - 140); for (const [x, y] of [[0, 0], [2, 1], [-2, 1], [0, -2], [1, 2]]) { g.drawImage(lado, 380 + x, 170 + y, 2240, 784); g.drawImage(frente, 330 + x, 1080 + y, 900, 700); g.drawImage(atras, 1230 + x, 1080 + y, 900, 700); }
    g.strokeStyle = "rgba(165,45,35,.65)"; g.lineWidth = 4; for (const y of [938, 1764]) { g.beginPath(); g.moveTo(200, y); g.lineTo(y > 1000 ? 2200 : w - 200, y); g.stroke(); }
    g.setLineDash([26, 14]); g.beginPath(); g.moveTo(300, 480); g.quadraticCurveTo(1500, 440, 2720, 505); g.stroke(); g.setLineDash([]); // la línea que recorre el costado
    g.strokeStyle = "rgba(40,40,48,.75)"; g.lineWidth = 4; g.strokeRect(2250, 1400, 680, 530); g.fillStyle = "#2b2c34"; g.font = "italic 104px 'Instrument Serif'"; g.fillText(ep.dibujo?.titulo ?? "Giulia Sprint GT", 2285, 1530); g.font = "400 44px 'JetBrains Mono'"; (ep.dibujo?.lineas ?? ["Bertone · Torino", "G. Giugiaro", "Scala 1:10"]).forEach((q, i) => g.fillText(q, 2290, 1640 + i * 90));
    manchasPapel(g, w, h, r); });
  papel.anisotropy = 8;
  const mad = M("#5d3a20", 0.55), madC = M("#8a6336", 0.6), acero = M("#a9aeb0", 0.3, 0.9);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), M("#ffffff", 0.5, 0, { map: lienzo(1024, 1024, (g, w, h, r) => { for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${24 + r() * 5},42%,${13 + r() * 5}%)`; g.fillRect(i * 128, 0, 126, h); g.strokeStyle = "rgba(0,0,0,.22)"; for (let j = 0; j < 14; j++) { const x = i * 128 + r() * 126; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + 4, h); g.stroke(); } } }, [6, 6]) })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; e.add(piso);
  const t = grupo(e, 0, 0.75, 5.4, Math.PI, 0); t.rotation.x = -0.0; const tab = grupo(t, 0, 0, 0, 0, 0.2); caja(tab, madC, 7.4, 0.2, 5.2, 0, 0, 0);
  const h = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.4), M("#ffffff", 0.9, 0, { map: papel })); h.rotation.x = -Math.PI / 2; h.position.y = 0.106; h.receiveShadow = true; tab.add(h);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const c = caja(tab, M("#d8cfae", 0.8), 0.42, 0.008, 0.16, x * 3.22, 0.114, z * 2.12, x * z * 0.8); c.castShadow = false; }
  caja(tab, M("#a97a42", 0.45), 7.2, 0.06, 0.3, 0, 0.16, 1.92); caja(tab, acero, 7.2, 0.02, 0.04, 0, 0.2, 1.78); // regla paralela
  const lapiz = (x, z, ry, col) => { const l = grupo(tab, x, 0.17, z, ry); cil(l, M(col, 0.35), 0.055, 1.5, 0, 0, 0, "x", 6); const p = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), madC); p.rotation.z = -Math.PI / 2; p.position.x = 0.85; p.castShadow = true; l.add(p); const q = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), M("#1c1c1e", 0.5)); q.rotation.z = -Math.PI / 2; q.position.x = 0.925; l.add(q); cil(l, acero, 0.058, 0.12, -0.77, 0, 0, "x", 16); cil(l, M("#c56a63", 0.8), 0.05, 0.1, -0.87, 0, 0, "x", 16); };
  lapiz(2.35, 0.1, 0.6, "#1f5134"); lapiz(-2.6, 1.35, -0.25, "#b0271f"); caja(tab, M("#e8e4da", 0.85), 0.5, 0.18, 0.26, 2.9, 0.2, 0.9, 0.5);
  const esc = new THREE.Shape(); esc.moveTo(0, 0); esc.lineTo(1.7, 0); esc.lineTo(0, 1.7); esc.closePath(); const hu = new THREE.Path(); hu.moveTo(0.32, 0.32); hu.lineTo(0.92, 0.32); hu.lineTo(0.32, 0.92); hu.closePath(); esc.holes.push(hu);
  const eg = new THREE.Mesh(new THREE.ExtrudeGeometry(esc, { depth: 0.025, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#d99a3c", transparent: true, opacity: 0.45, roughness: 0.1 })); eg.rotation.set(-Math.PI / 2, 0, 0.35); eg.position.set(-3.5, 0.12, -0.5); eg.castShadow = true; tab.add(eg);
  // lámpara de brazo
  const la = grupo(e, 3.3, 0, 7.9); cil(la, M("#1d2320", 0.4, 0.4), 0.5, 0.14, 0, 0.07, 0, "y", 36); const bra = (p, q) => { const u = new THREE.Vector3(...p), v = new THREE.Vector3(...q), o = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, u.distanceTo(v), 12), M("#1d2320", 0.4, 0.4)); o.position.copy(u).lerp(v, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.sub(u).normalize()); o.castShadow = true; la.add(o); }; bra([0, 0.1, 0], [0.5, 2.3, 0.5]); bra([0.5, 2.3, 0.5], [-1.3, 3.5, -0.5]);
  const pan = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.7, 36, 1, true), M("#1f4634", 0.35, 0.3, { side: THREE.DoubleSide })); pan.position.set(-1.45, 3.35, -0.6); pan.rotation.z = -0.35; la.add(pan); const bo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), luzPlana("#ffd79a", 9)); bo.position.set(-1.5, 3.12, -0.62); la.add(bo);
  const pt = new THREE.PointLight("#ffcf8f", 11, 16, 2); pt.position.set(1.7, 2.9, 7.2); e.add(pt);
  const l = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), luzPlana("#cfe0ff", 2.2)); l.position.set(-7, 5, 4); l.lookAt(0, 0, 5.4); e.add(l);
  for (let i = 0; i < 3; i++) { const r = grupo(e, -4.9 + i * 0.3, 0.2 + (i === 2 ? 0.36 : 0), 7.6 - i * 0.12, 0.35); cil(r, M("#ddd2b8", 0.9), 0.2, 4.4, 0, 0, 0, "x", 24); }
  e.add(new THREE.HemisphereLight("#ffe9cc", "#2a2018", 0.5)); const s = new THREE.DirectionalLight("#ffe2b5", 1.7); s.shadow.radius = 6;
  const m = terminar(R, e, { sol: s, dir: [0.7, 1, 0.5], ancho: 6, amb: 0.8, lejos: 40, centro: [0, 2.6, 5.4] }); m.alMover = () => {}; return m;
}
const manchasPapel = (g, w, h, r) => { for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 200 + r() * 400, d = g.createRadialGradient(x, y, 0, x, y, s); d.addColorStop(0, "rgba(120,85,40,.09)"); d.addColorStop(1, "rgba(120,85,40,0)"); g.fillStyle = d; g.fillRect(0, 0, w, h); } };
