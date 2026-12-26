// Escenarios del Stratos Zero:
//   "porton"    entrada de una fábrica italiana de los 70, con caseta, vigilante y barrera a 1.02 m (en z = 5.6)
//   "callejon"  callejón de noche, piso mojado, faroles y vapor
//   "comedor"   piso de estudio con una mesa y sillas reales de tamaño (0.75 m) y una línea a la altura que se pida
import * as THREE from "three";
import { azar, lienzo, M, caja, cil, luzPlana, terminar } from "./sets.js";

const ladrillo = (base, junta, rep) => lienzo(512, 512, (g, w, h, r) => {
  g.fillStyle = junta; g.fillRect(0, 0, w, h);
  for (let f = 0; f < 16; f++) for (let c = -1; c < 8; c++) { const k = 0.78 + r() * 0.36; g.fillStyle = `rgb(${base.map((v) => Math.min(255, v * k) | 0)})`; g.fillRect(c * 64 + (f % 2) * 32 + 2, f * 32 + 2, 60, 28); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${r() * 0.1})`; g.fillRect(r() * w, r() * h, 3, 3); }
}, rep);
const asfalto = (rep) => lienzo(1024, 1024, (g, w, h, r) => { g.fillStyle = "#63635f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = r() < 0.55 ? 30 + r() * 50 : 120 + r() * 70; g.fillStyle = `rgba(${v},${v},${v * 0.97},.35)`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, s = 40 + r() * 120, d = g.createRadialGradient(x, y, 0, x, y, s); d.addColorStop(0, "rgba(15,14,12,.28)"); d.addColorStop(1, "rgba(15,14,12,0)"); g.fillStyle = d; g.fillRect(x - s, y - s, 2 * s, 2 * s); } g.strokeStyle = "rgba(20,20,18,.5)"; g.lineWidth = 2; for (let i = 0; i < 5; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo(x += (r() - 0.5) * 70, y += r() * 40); g.stroke(); } }, rep);
const plano = (e, m, w, l, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; e.add(o); return o; };
const letrero = (txt, w, h, letra, fondo, fuente, luz = 0) => { const t = lienzo(1024, Math.round(1024 * h / w), (g, W, H) => { if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, W, H); } g.fillStyle = letra; g.font = fuente.replace("PX", H * 0.72 + "px"); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, W / 2, H * 0.54, W * 0.94); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const m = luz ? new THREE.MeshBasicMaterial({ map: t, transparent: !fondo, toneMapped: false, color: new THREE.Color(luz, luz, luz) }) : M("#ffffff", 0.6, 0, { map: t, transparent: !fondo }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); };

async function porton(R) {
  const e = new THREE.Scene(), r = azar(17); e.fog = new THREE.Fog("#c3c7c9", 24, 120);
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false, map: lienzo(1024, 512, (g, w, h, r) => { const d = g.createLinearGradient(0, 0, 0, h * 0.52); d.addColorStop(0, "#7f8d99"); d.addColorStop(0.7, "#b9c1c6"); d.addColorStop(1, "#d9d6cd"); g.fillStyle = d; g.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { const x = r() * w, y = r() * h * 0.46, s = 20 + r() * 70, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(${r() < 0.5 ? "240,240,238" : "110,120,130"},.10)`); q.addColorStop(1, "rgba(200,200,200,0)"); g.fillStyle = q; g.fillRect(x - s, y - s, 2 * s, 2 * s); } }) })); e.add(cielo);
  plano(e, M("#ffffff", 0.88, 0, { map: asfalto([22, 22]) }), 160, 160, 0, 0, 20);
  const muro = (w, h, x, z, ry = 0) => { const m = M("#ffffff", 0.92, 0, { map: ladrillo([164, 92, 66], "#a69a8a", [w / 1.9, h / 1.2]) }); return caja(e, m, w, h, 0.4, x, h / 2, z, ry); };
  const crema = M("#d8cfb6", 0.85), osc = M("#23282a", 0.5, 0.4), verde = M("#2f4d40", 0.6, 0.2);
  // barda con remate y postes del portón
  for (const s of [-1, 1]) { muro(15, 2.3, s * 11.6, 6.6); caja(e, crema, 15.2, 0.14, 0.56, s * 11.6, 2.37, 6.6); caja(e, crema, 0.8, 3.1, 0.8, s * 3.9, 1.55, 6.6); caja(e, crema, 1.0, 0.16, 1.0, s * 3.9, 3.18, 6.6);
    const g = new THREE.Group(); g.position.set(s * 3.5, 0, 6.9); g.rotation.y = s * 1.35; e.add(g); for (let i = 0; i < 15; i++) cil(g, verde, 0.016, 2.3, -s * (0.1 + i * 0.22), 1.25, 0, "y", 8); for (const y of [0.18, 1.3, 2.3]) caja(g, verde, 3.3, 0.06, 0.05, -s * 1.65, y, 0); }
  const arco = caja(e, verde, 8.8, 0.62, 0.16, 0, 3.75, 6.6); arco.castShadow = false; const L = letrero("LANCIA", 3.4, 0.5, "#f1ead6", null, "700 PX Inter"); L.position.set(0, 3.75, 6.51); L.rotation.y = Math.PI; e.add(L);
  for (const s of [-1, 1]) cil(e, verde, 0.06, 0.9, s * 3.9, 3.4, 6.6);
  // caseta del vigilante
  const c = new THREE.Group(); c.position.set(2.75, 0, 5.3); e.add(c); caja(c, crema, 1.5, 0.95, 1.5, 0, 0.475, 0); caja(c, verde, 1.75, 0.12, 1.75, 0, 2.42, 0);
  for (const x of [-0.71, 0.71]) for (const z of [-0.71, 0.71]) caja(c, verde, 0.08, 1.45, 0.08, x, 1.66, z); const vid = new THREE.MeshPhysicalMaterial({ color: "#9fb4b8", roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false }); for (const [w, d, x, z] of [[1.4, 0.02, 0, -0.72], [0.02, 1.4, -0.72, 0], [0.02, 1.4, 0.72, 0]]) caja(c, vid, w, 1.4, d, x, 1.66, z).castShadow = false;
  const u = M("#27364d", 0.85), piel = M("#b98a6c", 0.7); caja(c, u, 0.42, 0.62, 0.24, -0.1, 1.2, 0.05).geometry = new THREE.CapsuleGeometry(0.2, 0.34, 8, 16); const cab = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 18), piel); cab.scale.y = 1.2; cab.position.set(-0.1, 1.68, 0.03); c.add(cab); cil(c, piel, 0.05, 0.12, -0.1, 1.53, 0.04); cil(c, u, 0.135, 0.07, -0.1, 1.79, 0.03); caja(c, M("#0d0f12", 0.3), 0.17, 0.015, 0.1, -0.16, 1.755, -0.08, 0.5);
  // barrera: tubo rojo y blanco cerrado, con contrapeso
  const raya = M("#ffffff", 0.45, 0.1, { map: lienzo(1024, 32, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#eeeae0" : "#b51f1b"; g.fillRect(i * 64, 0, 64, 32); } }) }); const by = 1.02;
  const tubo = cil(e, raya, 0.045, 5.6, -0.75, by, 5.6, "x"); raya.map.rotation = Math.PI / 2; raya.map.center.set(0.5, 0.5); tubo.castShadow = true; caja(e, M("#b51f1b", 0.5), 0.26, 1.1, 0.3, 1.88, 0.55, 5.6); caja(e, osc, 0.42, 0.3, 0.22, 2.12, by, 5.6); caja(e, osc, 0.12, by - 0.04, 0.12, -3.3, (by - 0.04) / 2, 5.6); caja(e, osc, 0.2, 0.05, 0.16, -3.3, by - 0.06, 5.6);
  const alto = letrero("ALT", 0.52, 0.3, "#ffffff", "#b51f1b", "700 PX Inter"); alto.position.set(-1.1, by, 5.54); alto.rotation.y = Math.PI; e.add(alto);
  for (let i = 0; i < 10; i++) caja(e, M("#d9d5c8", 0.9), 0.42, 0.006, 0.12, -2.9 + i * 0.55, 0.004, 4.7).castShadow = false; for (const s of [-1, 1]) caja(e, M("#a8a498", 0.95), 12, 0.13, 1.7, s * 9.6, 0.065, 5.1);
  // la fábrica al fondo: naves con ventanas, techos de sierra y chimenea
  const vent = lienzo(512, 512, (g, w, h, r) => { g.fillStyle = "#cbbf9f"; g.fillRect(0, 0, w, h); g.fillStyle = "#3c4a4c"; g.fillRect(46, 70, w - 92, h - 150); for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const v = 70 + r() * 95; g.fillStyle = `rgb(${v},${v + 14},${v + 16})`; g.fillRect(52 + i * 69, 76 + k * 59, 62, 52); } g.fillStyle = "rgba(60,45,30,.18)"; g.fillRect(0, h - 60, w, 60); }, [1, 1]);
  const nave = (w, h, d, x, z, p) => { const t = vent.clone(); t.repeat.set(Math.round(w / 3.4), p); t.needsUpdate = true; caja(e, M("#ffffff", 0.9, 0, { map: t }), w, h, d, x, h / 2, z).castShadow = false; caja(e, crema, w + 0.4, 0.4, d + 0.4, x, h + 0.2, z).castShadow = false; };
  nave(34, 10.5, 12, -13, 34, 3); nave(30, 7.2, 14, 21, 30, 2); for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 14, 3), M("#77706a", 0.9)); t.rotation.x = Math.PI / 2; t.position.set(8.5 + i * 4.1, 7.7, 30); e.add(t); }
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 21, 24), M("#ffffff", 0.92, 0, { map: ladrillo([150, 84, 62], "#94887a", [5, 16]) })); ch.position.set(6, 10.5, 44); e.add(ch);
  for (const [x, z] of [[-6.8, 13], [7.4, 16], [-7.6, 22]]) { cil(e, osc, 0.06, 6, x, 3, z); caja(e, osc, 1.1, 0.06, 0.1, x + 0.5 * Math.sign(-x), 6, z); caja(e, M("#d9d6cc", 0.4), 0.5, 0.1, 0.22, x + 1.0 * Math.sign(-x), 5.95, z); }
  e.add(new THREE.HemisphereLight("#dfe7ee", "#5e574d", 1.15)); const s = new THREE.DirectionalLight("#fff1dc", 2.1); s.shadow.radius = 6;
  return terminar(R, e, { sol: s, dir: [-0.55, 0.9, -0.75], ancho: 8, amb: 0.85, exposicion: 0.68, centro: [0, 1, 4] });
}

async function callejon(R) {
  const e = new THREE.Scene(), r = azar(33); e.background = new THREE.Color("#04060b"); e.fog = new THREE.Fog("#0a1220", 7, 34);
  const mojado = M("#8a8f98", 0.2, 0.15, { map: asfalto([5, 14]) }); mojado.roughnessMap = lienzo(512, 512, (g, w, h, r) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, s = 14 + r() * 70, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, "rgba(40,40,40,.85)"); q.addColorStop(1, "rgba(40,40,40,0)"); g.fillStyle = q; g.fillRect(x - s, y - s, 2 * s, 2 * s); } }, [3, 8]); mojado.roughnessMap.colorSpace = THREE.NoColorSpace; mojado.roughness = 0.55; plano(e, mojado, 16, 60, 0, 0, 18);
  for (const s of [-1, 1]) { const m = M("#ffffff", 0.85, 0, { map: ladrillo([92, 58, 50], "#3a3634", [20, 7]) }); const p = new THREE.Mesh(new THREE.PlaneGeometry(56, 13), m); p.rotation.y = -s * Math.PI / 2; p.position.set(s * 4.7, 6.5, 18); p.receiveShadow = true; e.add(p); caja(e, M("#5a5a58", 0.9), 1.1, 0.14, 56, s * 4.15, 0.07, 18);
    for (let i = 0; i < 9; i++) for (const y of [3.4, 6.4]) { const z = -5 + i * 5.2 + (s > 0 ? 1.6 : 0), on = r() < 0.3; caja(e, M("#8b8375", 0.9), 0.16, 0.14, 1.5, s * 4.65, y - 0.95, z); const v = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), on ? luzPlana("#ffb45c", 1.5) : M("#0c1118", 0.15, 0.3)); v.rotation.y = -s * Math.PI / 2; v.position.set(s * 4.66, y, z); e.add(v); for (const d of [-0.02, 0.02]) caja(e, M("#2a2623", 0.8), 0.06, 1.7, 0.05, s * 4.63, y, z + d); }
    for (const [i, z] of [1.5, 9.5, 17.5, 25.5].entries()) { if ((i + (s > 0)) % 2) continue; cil(e, M("#15181a", 0.5, 0.6), 0.05, 3.7, s * 3.85, 1.85, z); cil(e, M("#15181a", 0.5, 0.6), 0.11, 0.35, s * 3.85, 0.18, z); const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), luzPlana("#ffd08a", 7)); b.position.set(s * 3.85, 3.85, z); e.add(b); const l = new THREE.PointLight("#ffb765", 26, 13, 1.7); l.position.set(s * 3.7, 3.7, z); e.add(l); } }
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(12, 13), M("#ffffff", 0.9, 0, { map: ladrillo([70, 50, 48], "#2a2726", [5, 6]) })); fin.position.set(0, 6.5, 32); fin.rotation.y = Math.PI; e.add(fin);
  const ne = letrero("CLUB 30", 2.0, 0.5, "#ff5a4a", null, "italic 400 PX Instrument Serif", 3.2); ne.position.set(-4.3, 3.2, 12.5); ne.rotation.y = Math.PI * 0.62; e.add(ne); const ln = new THREE.PointLight("#ff4a3a", 14, 8, 1.8); ln.position.set(-3.8, 3, 12.2); e.add(ln);
  const tapa = M("#2d3032", 0.5, 0.7); for (const [x, z] of [[1.9, 7.8], [-2.2, 3.1]]) cil(e, tapa, 0.36, 0.012, x, 0.01, z, "y", 32); // vapor y basura del callejón
  const humo = lienzo(256, 256, (g, w) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, "rgba(255,255,255,.5)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, w, w); }); const nubes = [];
  for (let i = 0; i < 26; i++) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: humo, color: i % 3 ? "#7f95b8" : "#d9a878", transparent: true, opacity: 0.1, depthWrite: false })); const f = r(); o.userData = { x: i < 14 ? 1.9 + (r() - 0.5) * 0.4 : (r() - 0.5) * 7, z: i < 14 ? 7.8 : 9 + r() * 14, f, alto: i < 14 ? 3.2 : 1.6 }; nubes.push(o); e.add(o); }
  for (const [x, z, c] of [[-3.95, 6.9, "#39424a"], [3.95, 11.4, "#4b3a2c"], [-3.9, 7.6, "#394a42"]]) { cil(e, M(c, 0.5, 0.5), 0.29, 0.85, x, 0.56, z, "y", 28); cil(e, M(c, 0.5, 0.5), 0.31, 0.05, x, 1.0, z, "y", 28); }
  const contra = new THREE.SpotLight("#7fa8ff", 130, 40, 0.5, 0.6, 1.4); contra.position.set(0.8, 6.5, 22); contra.target.position.set(0, 0.4, 5.4); e.add(contra, contra.target);
  e.add(new THREE.HemisphereLight("#4a6799", "#15100c", 0.7)); const s = new THREE.DirectionalLight("#8fb0ff", 1.0); s.shadow.radius = 6;
  const m = terminar(R, e, { sol: s, dir: [-0.4, 1, 0.5], ancho: 7, amb: 1.25, exposicion: 1.6, centro: [0, 1, 4.5] });
  const mover = (t) => nubes.forEach((o) => { const u = o.userData, k = (u.f + t * 0.09) % 1; o.position.set(u.x + Math.sin(t * 0.5 + u.f * 9) * 0.25, 0.15 + k * u.alto, u.z); o.scale.setScalar(0.7 + k * 2.4); o.material.opacity = 0.13 * Math.sin(k * Math.PI); }); mover(0); m.alMover = (tl) => mover(tl); return m;
}

async function comedor(R) {
  const e = new THREE.Scene(); e.background = new THREE.Color("#08090b"); e.fog = new THREE.Fog("#08090b", 9, 24);
  plano(e, M("#2a2d31", 0.3, 0.2, { map: asfalto([14, 14]) }), 60, 60, 0, 0, 8); const mad = M("#ffffff", 0.45, 0, { map: lienzo(512, 256, (g, w, h, r) => { g.fillStyle = "#8a5a32"; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? "50,26,10" : "200,150,95"},${0.06 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 2.4; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 16, w * 0.6, y + (r() - 0.5) * 16, w, y); g.stroke(); } }) });
  const t = new THREE.Group(); t.position.set(1.62, 0, 5.4); e.add(t); caja(t, mad, 1.05, 0.045, 1.5, 0, 0.7275, 0); caja(t, mad, 0.9, 0.09, 1.34, 0, 0.66, 0); for (const x of [-0.44, 0.44]) for (const z of [-0.66, 0.66]) caja(t, mad, 0.065, 0.71, 0.065, x, 0.355, z);
  const silla = (x, z, ry) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; t.add(s); caja(s, M("#b8934f", 0.9), 0.4, 0.04, 0.4, 0, 0.46, 0); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) caja(s, mad, 0.035, b > 0 ? 0.9 : 0.45, 0.035, a, b > 0 ? 0.45 : 0.225, b); for (const y of [0.62, 0.74, 0.86]) caja(s, mad, 0.36, 0.05, 0.02, 0, y, 0.18); }; silla(0, 1.0, 0); silla(0, -1.05, Math.PI);
  const loza = M("#f0ece2", 0.25); for (const z of [-0.45, 0.45]) { cil(t, loza, 0.13, 0.014, 0, 0.757, z, "y", 40); cil(t, M("#d9e2e4", 0.05, 0, { transparent: true, opacity: 0.45 }), 0.032, 0.11, 0.24, 0.805, z - 0.1); } cil(t, M("#1c3a22", 0.12, 0, { transparent: true, opacity: 0.88 }), 0.037, 0.2, -0.05, 0.85, 0, "y", 28); cil(t, M("#1c3a22", 0.12), 0.013, 0.09, -0.05, 0.99, 0);
  const paneles = [];
  for (const [x, z, w, l, f] of [[0, 3.2, 6, 0.9, 11], [-4.6, 5.4, 0.6, 5, 7], [4.8, 5.4, 0.6, 5, 7], [0, -1.5, 6, 1.2, 9]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, l), luzPlana("#fff4e4", f)); p.rotation.x = Math.PI / 2; p.position.set(x, x ? 5.2 : 4.4, z); paneles.push(p); e.add(p); }
  e.add(new THREE.HemisphereLight("#dfe6f0", "#3a332b", 1.5)); const s = new THREE.DirectionalLight("#fff3e0", 3.6); s.shadow.radius = 8;
  // línea de medida: atraviesa a la altura del techo del coche
  const oro = new THREE.MeshBasicMaterial({ color: "#e8b04a", toneMapped: false }), lin = caja(e, oro, 5.0, 0.008, 0.008, -0.1, 0.846, 4.4); lin.castShadow = false; const lin2 = caja(e, oro, 0.008, 0.846, 0.008, -2.6, 0.423, 4.4); lin2.castShadow = false; for (const y of [0.004, 0.846]) caja(e, oro, 0.16, 0.008, 0.008, -2.6, y, 4.4).castShadow = false;
  const m = terminar(R, e, { sol: s, dir: [0.3, 1, -0.55], ancho: 6, amb: 1.5, exposicion: 1.25 }); paneles.forEach((p) => (p.visible = false)); // solo cuentan en los reflejos
  m.alMover = (tl) => { const k = Math.min(1, Math.max(0, (tl - 0.5) / 1.3)), q = 1 - Math.pow(1 - k, 3); lin.scale.x = Math.max(0.001, q); lin.position.x = -2.6 + 2.5 * q; }; return m;
}
export const SETS_ZERO = { porton, callejon, comedor };
