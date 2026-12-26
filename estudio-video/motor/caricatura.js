// Estilo caricatura ("estilo": "caricatura" en el episodio): sombras en tonos planos, contorno negro, sin reflejos y entorno pintado.
// Sirve con cualquier modelo o escenario: aquí se cambian los materiales y las luces, no los archivos.
import * as THREE from "three";
import { azar, lienzo, caja, cil, terminar } from "./sets.js";

const tonos = (l) => { const t = new THREE.DataTexture(new Uint8Array(l.map((v) => Math.round(v * 255))), l.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
const RAMPA = tonos([0, 0, 0, 0, 0, 0, 0.1, 0.5, 0.5, 0.78, 0.78, 0.78, 0.78, 0.78, 1, 1]);
const hechos = new WeakMap(); let folio = 1;
const VIDRIO = /glass|vidrio|cristal|window|parabrisas/i;

// texturas con manchas suaves o grano de foto → manchas planas
function aplanar(t) {
  const c = t.image; if (!(c instanceof HTMLCanvasElement) || t.wrapS !== THREE.RepeatWrapping) return t; if (hechos.has(t)) return hechos.get(t);
  const d = document.createElement("canvas"); d.width = c.width; d.height = c.height; const g = d.getContext("2d", { willReadFrequently: true }); g.filter = `blur(${c.width / 340}px)`; g.drawImage(c, 0, 0);
  const im = g.getImageData(0, 0, d.width, d.height), a = im.data; for (let i = 0; i < a.length; i += 4) { const l = Math.max(a[i], a[i + 1], a[i + 2], 1), k = Math.round(l / 17) * 17 / l; a[i] *= k; a[i + 1] *= k; a[i + 2] *= k; } g.putImageData(im, 0, 0);
  const n = t.clone(); n.source = new THREE.Source(d); n.needsUpdate = true; hechos.set(t, n); return n;
}
function brilloVidrio(m) { // dos franjas claras en diagonal, como se dibuja un cristal
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `{ float q=dot(vViewPosition.xy,vec2(.8,.6)); float f=fract(q*.9+.2); outgoingLight=mix(outgoingLight,vec3(.10,.145,.20),max(step(.18,f)*step(f,.40),step(.47,f)*step(f,.53))); }
      #include <opaque_fragment>`); }; return m;
}
export const coloresDibujo = {}; // color de la carrocería en caricatura, por nombre de material y color original
function plano(m) { // material realista → material de dibujo
  if (hechos.has(m)) return hechos.get(m);
  let n = m;
  if (m.isMeshStandardMaterial) {
    const vid = VIDRIO.test(m.name) && !/mica|luz|faro/i.test(m.name), c = m.color.clone(), h = {}; c.getHSL(h);
    if (vid) c.set("#1b232e"); else if (!m.map) { if (m.metalness > 0.6) c.multiplyScalar(0.8); else if (h.s > 0.12) c.setHSL(h.h, Math.min(1, h.s * 1.12), h.l); c.r = Math.max(c.r, 0.013); c.g = Math.max(c.g, 0.014); c.b = Math.max(c.b, 0.018); }
    n = new THREE.MeshToonMaterial({ name: m.name, color: c, map: vid || !m.map ? null : aplanar(m.map), gradientMap: RAMPA, side: m.side, alphaTest: m.alphaTest, transparent: !vid && m.transparent, opacity: vid ? 1 : m.opacity, depthWrite: vid || m.depthWrite, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: Math.min(0.8, m.emissiveIntensity) });
    if (m.color.r === 1 && m.map && !vid) n.color.setScalar(1); if (vid) brilloVidrio(n); if (m.userData.dibujo) n.color.set(m.userData.dibujo);
  } else if (m.isMeshBasicMaterial && Math.max(m.color.r, m.color.g, m.color.b) > 1) { n = m.clone(); n.color.multiplyScalar(1 / Math.max(m.color.r, m.color.g, m.color.b)); }
  n.userData.folio = folio = (folio % 61) + 1; hechos.set(m, n); hechos.set(n, n); return n;
}

// deja la escena lista; se puede llamar en cada toma (solo convierte lo nuevo)
export function dibujada(mundo, { noche = false } = {}) {
  const e = mundo.escena; e.environment = null; if (mundo.fondoDibujo) { e.background = new THREE.Color(mundo.fondoDibujo); if (e.fog) e.fog.color.set(mundo.fondoDibujo); } mundo.sinLinea = [];
  e.traverse((o) => {
    if (o.isLight) return;
    if (!o.isMesh && !o.isSprite && !o.isLine) return;
    if (o.userData.cielo && !o.userData.listo) { o.userData.listo = true; const c = cieloDibujado(...o.userData.cielo); o.material = c.material; o.geometry = c.geometry; o.geometry.scale(0.4, 0.4, 0.4); o.userData.sinLinea = true; }
    if (o.userData.dibujo && !o.userData.listo) { o.userData.listo = true; o.material = new THREE.MeshStandardMaterial({ color: o.userData.dibujo }); }
    if (o.userData.soloDibujo) o.material.opacity = o.userData.soloDibujo;
    if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(plano) : plano(o.material);
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.isSprite || o.isLine || o.userData.sinLinea || m.isShaderMaterial || m.isShadowMaterial || (m.transparent && !VIDRIO.test(m.name)) || m.depthWrite === false) mundo.sinLinea.push(o);
    else if (!o.userData.folio) { o.userData.folio = m.userData.folio || 1; o.onBeforeRender = (r, s, c, g, mat) => { if (mat.uniforms?.folio) { mat.uniforms.folio.value = o.userData.folio; mat.uniformsNeedUpdate = true; } }; }
  });
  if (!mundo.luzDibujo) { // luces parejas: una de ambiente y una de sol, siempre con la misma fuerza
    mundo.luzDibujo = true; const quitar = []; let sol = null;
    e.traverse((o) => { if (o.isDirectionalLight && !sol) sol = o; else if (o.isLight && !(noche && o.isPointLight)) quitar.push(o); });
    quitar.forEach((o) => { o.visible = false; });
    if (!sol) { sol = new THREE.DirectionalLight(); sol.position.set(-6, 9, 7); e.add(sol, sol.target); }
    sol.color.set(noche ? "#9db8ff" : "#fffaf0"); sol.intensity = noche ? 1.1 : 2.1; sol.castShadow = true; if (sol.shadow.mapSize.x < 2048) { sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; const c = sol.shadow.camera; c.left = c.bottom = -6; c.right = c.top = 6; c.near = 0.5; c.far = 60; } sol.shadow.radius = 1.2;
    e.add(new THREE.HemisphereLight(noche ? "#a7a6ea" : "#eaf1fb", noche ? "#6a5590" : "#9a97a0", noche ? 1.9 : 1.75));
    if (noche) e.traverse((o) => { if (o.isPointLight) o.intensity *= 0.9; });
  }
}

// segunda pasada: normal, pieza y distancia de cada punto, para encontrar dónde va la línea
export const matLinea = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { folio: { value: 0 } },
  vertexShader: `varying vec3 n; varying float d; void main(){ vec4 p=vec4(position,1.); vec3 m=normal;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p; m=mat3(instanceMatrix)*m;
    #endif
    vec4 q=modelViewMatrix*p; n=normalMatrix*m; d=-q.z; gl_Position=projectionMatrix*q; }`,
  fragmentShader: "uniform float folio; varying vec3 n; varying float d; void main(){ vec3 m=normalize(n); if(!gl_FrontFacing) m=-m; gl_FragColor=vec4(m.xy*.5+.5, folio/64., d); }" });
export const fragLinea = `uniform sampler2D t, g; uniform vec2 px; uniform float p, grosor; varying vec2 v; vec4 lee(vec2 q){ vec4 r=texture2D(g,q); if(r.a<=0.) r.a=900.; return r; }
  void main(){ vec3 c=min(texture2D(t,v).rgb,vec3(4.)); vec4 o=lee(v); float e=0.; float cerca=o.a;
    for(int i=0;i<4;i++){ vec2 k=(i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(.7,.7):vec2(.7,-.7))*px*grosor;
      vec4 a=lee(v+k), b=lee(v-k); cerca=min(cerca,min(a.a,b.a)); float z=min(o.a,min(a.a,b.a));
      e=max(e, smoothstep(.012,.03,abs(a.a+b.a-2.*o.a)/z));
      e=max(e, .85*smoothstep(.42,.75,length(a.rg-b.rg)*2.));
      e=max(e, .9*step(.008,abs(a.b-b.b))*step(.001,min(a.b,b.b))); }
    e*=1.-smoothstep(16.,48.,cerca); c=mix(c,vec3(.006,.007,.011),clamp(e,0.,1.)); gl_FragColor=vec4(c*p,1.); }`;

// ---------- cartel: fondo de color con franjas en diagonal y, si se pide, un nombre gigante detrás del coche ----------
const CARTELES = { azul: ["#17306e", "#1d3b85", "#122658"], verde: ["#0f5a43", "#137052", "#0b4635"], rojo: ["#9c2019", "#b52a20", "#7f1712"], noche: ["#1a2036", "#232b48", "#121728"], crema: ["#e9d9b4", "#f3e7c9", "#dcc794"], naranja: ["#c9501a", "#dc6326", "#aa3f12"], morado: ["#35235f", "#442d79", "#271a49"], turquesa: ["#0e6170", "#13788a", "#0a4a56"] };
export function estudioDibujado(sombraContacto, W, H) {
  const e = new THREE.Scene(), telas = {};
  const som = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: "#05070d", opacity: 0.5, depthWrite: false })); som.rotation.x = -Math.PI / 2; som.position.y = 0.002; som.receiveShadow = true; e.add(som);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraContacto, transparent: true, opacity: 0.85, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.004; e.add(sombra);
  const sol = new THREE.DirectionalLight(); sol.position.set(-5, 10, 6); e.add(sol, sol.target); const coches = new THREE.Group(); e.add(coches);
  const poner = (toma) => { const [b, claro, osc] = CARTELES[toma.cartel || "azul"], k = (toma.cartel || "azul") + (toma.letrero || "") + (toma.letreroY || "");
    e.background = telas[k] ??= lienzo(1080, Math.round(1080 * H / W), (g, w, h) => { g.fillStyle = b; g.fillRect(0, 0, w, h); const fr = (x, a, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + a, 0); g.lineTo(x + a - h * 0.34, h); g.lineTo(x - h * 0.34, h); g.fill(); }; fr(w * 0.32, w * 0.34, claro); fr(w * 0.98, w * 0.3, claro); fr(w * 1.42, w * 0.4, osc); fr(-w * 0.1, w * 0.12, osc);
      const p = h * 0.505; const d = g.createLinearGradient(0, p, 0, h); d.addColorStop(0, "rgba(4,6,14,.0)"); d.addColorStop(0.12, "rgba(4,6,14,.20)"); d.addColorStop(1, "rgba(4,6,14,.42)"); g.fillStyle = d; g.fillRect(0, p, w, h - p);
      if (toma.letrero) { let t = 500; g.textAlign = "center"; g.lineJoin = "round"; do { t -= 4; g.font = `italic 900 ${t}px Montserrat`; } while (g.measureText(toma.letrero).width > w * 0.88); const y = h * (toma.letreroY ?? 0.40), x = w * 0.49; const cl = toma.cartel === "crema"; g.strokeStyle = cl ? "#7f1712" : "#0a0f1e"; g.lineWidth = t * 0.13; g.fillStyle = g.strokeStyle; g.strokeText(toma.letrero, x + t * 0.035, y + t * 0.05); g.strokeText(toma.letrero, x, y); g.fillStyle = cl ? "#c22a1f" : "#fdeccb"; g.fillText(toma.letrero, x, y); } }); };
  return { escena: e, piso: som, sombra, coches, tipo: "taller", sinReflejo: true, poner };
}

// ---------- teléfono de disco que suena ----------
export async function telefono() {
  const e = new THREE.Scene(), M = (c) => new THREE.MeshStandardMaterial({ color: c }); e.background = new THREE.Color("#17306e"); const est = estudioDibujado(null, 9, 16); est.poner({ cartel: "rojo" }); e.background = est.escena.background;
  const mesa = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 72), M("#8a5128")); mesa.position.set(0, 0.70, 5.4); mesa.receiveShadow = true; e.add(mesa); const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.7, 24), M("#6b3d1d")); pata.position.set(0, 0.34, 5.4); e.add(pata);
  const f = new THREE.Group(); f.position.set(0, 0.725, 5.4); f.rotation.y = Math.PI + 0.35; f.scale.setScalar(1.45); e.add(f); const neg = M("#e8dfc8"), osc = M("#22252c"), oro = M("#d9a441");
  const per = new THREE.Shape(); [[-0.11, 0], [0.11, 0], [0.105, 0.035], [0.02, 0.105], [-0.075, 0.105], [-0.11, 0.05]].forEach(([x, y], i) => (i ? per.lineTo(x, y) : per.moveTo(x, y))); per.closePath();
  const cu = new THREE.Mesh(new THREE.ExtrudeGeometry(per, { depth: 0.19, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 }).translate(0, 0, -0.095).rotateY(-Math.PI / 2), neg); f.add(cu);
  const disco = new THREE.Group(); disco.position.set(0, 0.078, 0.069); disco.rotation.x = Math.PI / 2 - 0.69; f.add(disco); const ci = (r, h, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), m); o.position.set(x, y, z); disco.add(o); return o; }; ci(0.062, 0.012, osc); ci(0.057, 0.018, neg); ci(0.022, 0.024, oro); for (let i = 0; i < 10; i++) { const a = -0.5 + i * 0.54; ci(0.0088, 0.021, osc, Math.cos(a) * 0.042, 0, Math.sin(a) * 0.042); }
  const au = new THREE.Group(); f.add(au); const mango = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.115, 0.145, -0.03], [-0.07, 0.178, -0.03], [0.07, 0.178, -0.03], [0.115, 0.145, -0.03]].map((q) => new THREE.Vector3(...q))), 40, 0.017, 16), neg); au.add(mango); for (const x of [-0.118, 0.118]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.042, 32), neg); o.position.set(x, 0.13, -0.03); o.rotation.z = x * 2.5; au.add(o); } for (const x of [-0.055, 0.055]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.06, 0.03), osc); o.position.set(x, 0.13, -0.03); f.add(o); }
  const cable = []; for (let i = 0; i <= 260; i++) { const k = i / 260, a = k * 150; cable.push(new THREE.Vector3(-0.12 - 0.13 * Math.sin(k * 3.14) + Math.cos(a) * 0.0085, 0.11 * (1 - k) + 0.016 + Math.sin(a) * 0.0085, -0.02 - k * 0.07)); } f.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cable), 1200, 0.0032, 6), osc));
  f.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } }); const ond = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.34 + i * 0.085, 0.011, 10, 40, 0.75), new THREE.MeshBasicMaterial({ color: "#ffc21a" })); o.position.set(0, 0.95, 5.55); o.rotation.z = (s > 0 ? 0 : Math.PI) - 0.375 + s * 0.25; o.userData.sinLinea = true; o.userData.i = i; ond.push(o); e.add(o); }
  const sol = new THREE.DirectionalLight(); sol.position.set(-3, 7, 0); sol.target.position.set(0, 0.7, 5.4); e.add(sol, sol.target); const coches = new THREE.Group(); e.add(coches);
  return { escena: e, coches, def: {}, tipo: "lugar", exposicion: 1, seguirSol() {}, alMover(t) { const son = (t % 1.5) < 0.95; au.position.y = son ? Math.abs(Math.sin(t * 38)) * 0.011 : 0; au.rotation.z = son ? Math.sin(t * 47) * 0.035 : 0; f.rotation.z = son ? Math.sin(t * 52) * 0.012 : 0; ond.forEach((o) => { o.visible = son && (t % 1.5) > o.userData.i * 0.13; }); } };
}

// ---------- pista dibujada: asfalto a brochazos, pianos, valla, árboles de hojas planas y nubes ----------
const hoja = (g, x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-s, 0); g.lineTo(-s * 0.2, -s * 0.55); g.lineTo(s * 0.9, -s * 0.25); g.lineTo(s * 0.7, s * 0.45); g.lineTo(-s * 0.35, s * 0.5); g.fill(); g.restore(); };
export const arbol = (semilla) => lienzo(768, 768, (g, w, h) => {
  const r = azar(semilla * 977 + 13); g.clearRect(0, 0, w, h); g.strokeStyle = "#3a3128"; g.lineCap = "round";
  for (const [x, a] of [[0.5, 0], [0.5, -0.2], [0.5, 0.22]]) { g.lineWidth = a ? 13 : 26; g.beginPath(); g.moveTo(w * x, h); g.quadraticCurveTo(w * x, h * 0.72, w * (x + a), h * 0.45); g.stroke(); }
  const copas = Array.from({ length: 9 }, () => [w * (0.24 + 0.52 * r()), h * (0.2 + 0.34 * r()), w * (0.13 + 0.09 * r())]); copas.push([w / 2, h * 0.32, w * 0.24]);
  for (const [col, dx, dy, k, n] of [["#22361f", 0, 34, 1.08, 95], ["#33502a", 0, 12, 1, 85], ["#4b7033", -10, -14, 0.88, 62], ["#6b9340", -22, -34, 0.7, 34], ["#8db354", -30, -48, 0.5, 13]]) { g.fillStyle = col; for (const [x, y, s] of copas) for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * s * k; hoja(g, x + dx + Math.cos(a) * q, y + dy + Math.sin(a) * q * 0.8, 9 + r() * 16, r() * 6.28); } }
});
const cipres = (n) => lienzo(512, 768, (g, w, h) => { const r = azar(n * 311 + 5); g.fillStyle = "#3a3128"; g.fillRect(w / 2 - 9, h * 0.9, 18, h * 0.1); for (const [c, dx, k, q] of [["#1f3a2a", 10, 1, 520], ["#2c5236", 0, 0.86, 300], ["#417146", -14, 0.6, 130], ["#6b9654", -24, 0.36, 40]]) { g.fillStyle = c; for (let i = 0; i < q; i++) { const v = r(), an = Math.sin(Math.PI * Math.pow(v, 0.72)) * w * 0.17 * k + 3; hoja(g, w / 2 + dx + (r() - 0.5) * 2 * an, h * (0.05 + v * 0.88), 8 + r() * 12, 1.2 + r() * 0.8); } } });
const casona = (n) => lienzo(768, 768, (g, w, h) => { const c = n === 1 ? ["#dba86a", "#b98549"] : ["#e6cfa4", "#c4a873"]; g.fillStyle = c[0]; g.fillRect(w * 0.12, h * 0.5, w * 0.5, h * 0.5); g.fillStyle = c[1]; g.fillRect(w * 0.62, h * 0.58, w * 0.26, h * 0.42); g.fillStyle = "#b5532f"; g.beginPath(); g.moveTo(w * 0.07, h * 0.51); g.lineTo(w * 0.37, h * 0.37); g.lineTo(w * 0.67, h * 0.51); g.fill(); g.fillStyle = "#934023"; g.beginPath(); g.moveTo(w * 0.62, h * 0.59); g.lineTo(w * 0.62, h * 0.51); g.lineTo(w * 0.92, h * 0.59); g.fill(); for (const [x, y] of [[0.2, 0.6], [0.34, 0.6], [0.48, 0.6], [0.2, 0.78], [0.48, 0.78], [0.7, 0.68]]) { g.fillStyle = "#3f6a52"; g.fillRect(w * x - 14, h * y, 74, 72); g.fillStyle = "#2a3440"; g.fillRect(w * x + 6, h * y, 34, 72); } g.fillStyle = "#6d4327"; g.fillRect(w * 0.33, h * 0.84, 66, h * 0.16); });
export const cieloDibujado = (alto = "#8ea3b0", bajo = "#c9d3d4", nube = ["#a9b7bd", "#bac6ca", "#dbe1e0"]) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 32), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: lienzo(4096, 2048, (g, w, h, r) => {
    const d = g.createLinearGradient(0, 0, 0, h / 2); d.addColorStop(0, alto); d.addColorStop(1, bajo); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = r() * w, y = h * (0.14 + 0.3 * r()), s = 60 + r() * 190, bl = Array.from({ length: 9 }, () => [(r() - 0.5) * 2.6, (r() - 0.5) * 0.42, 0.24 + r() * 0.3]); nube.forEach((c, k) => { g.fillStyle = c; for (const ox of [0, w, -w]) for (const [a, b, q] of bl) { g.beginPath(); g.ellipse(x + ox + a * s - k * 9, y + b * s - k * s * 0.09, q * s * (1.5 - k * 0.22), q * s * (0.55 - k * 0.1), 0, 0, 7); g.fill(); } }); } }) }));
  m.userData.sinLinea = true; m.renderOrder = -10; return m;
};
export function pistaDibujada(campo = false) {
  const e = new THREE.Scene(), u = { s: { value: 0 }, k: { value: 0 }, campo: { value: campo ? 1 : 0 } }, r = azar(71); const cielo = cieloDibujado(); e.add(cielo);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(700, 700, 1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: "varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }",
    fragmentShader: `uniform float s,k; uniform float campo; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
      vec3 hx(float a,float b,float c){ return pow(vec3(a,b,c)/255.,vec3(2.2)); }
      void main(){ vec2 q=vec2(w.x-k*w.z*w.z*.5, w.z+s); float a=abs(q.x), le=length(w.xz), g=1.-smoothstep(25.,110.,le);
        float b=n(q*vec2(3.2,.10))*.6+n(q*vec2(8.,.22)+9.)*.4; vec3 as=mix(hx(82.,88.,98.),hx(98.,104.,113.),step(.47,b)); as=mix(as,hx(66.,72.,83.),step(.66,b)*g); as=mix(as,hx(88.,94.,103.),1.-g);
        float t=n(q*vec2(.55,.3)); float t2=n(q*vec2(2.6,1.7)+3.); vec3 pa=mix(hx(92.,118.,58.),hx(106.,133.,66.),step(.5,t)); pa=mix(pa,hx(78.,101.,51.),step(.69,t2)*g); pa=mix(pa,hx(133.,156.,82.),step(.86,n(q*vec2(9.,3.5)))*(1.-smoothstep(6.,30.,le)));
        vec3 c=as; c=mix(c,hx(236.,236.,230.),step(5.25,a)*step(a,5.4)); float pi=step(5.5,a)*step(a,6.5); c=mix(c,mix(hx(238.,236.,228.),hx(205.,58.,40.),step(.5,fract(q.y/3.2))),pi); if(campo>.5){ c=mix(as,hx(238.,234.,220.),step(abs(q.x-1.9),.07)*step(.45,fract(q.y/7.))); c=mix(c,hx(236.,232.,220.),step(abs(abs(q.x-1.9)-3.5),.07)); float bo=abs(q.x-1.9); vec3 ti=mix(hx(186.,158.,108.),hx(168.,140.,94.),step(.5,t2)); c=mix(c,ti,step(3.95,bo)); c=mix(c,mix(pa,hx(178.,168.,82.),step(.56,t)*.8),step(4.7+.5*t2,bo)); } else c=mix(c,pa,step(6.5,a)); if(campo<.5) c=mix(c,hx(120.,112.,80.),step(6.5,a)*step(a,6.62));
        c=mix(c,hx(176.,190.,186.),.72*smoothstep(60.,300.,le)); gl_FragColor=vec4(c,1.); }` })); suelo.rotation.x = -Math.PI / 2; e.add(suelo);
  const som = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: "#10141c", opacity: 0.5, depthWrite: false })); som.rotation.x = -Math.PI / 2; som.position.y = 0.006; som.receiveShadow = true; e.add(som);
  const N = 56, P = 4, riel = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.3, P + 0.05), new THREE.MeshBasicMaterial({ color: "#c3cacc" }), N * 2), raya = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.05, P + 0.05), new THREE.MeshBasicMaterial({ color: "#7d888e" }), N * 2), poste = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.85, 0.14), new THREE.MeshBasicMaterial({ color: "#6d777d" }), N * 2);
  for (const o of [riel, raya, poste]) { o.frustumCulled = false; e.add(o); }
  const L = 420, ar = [], tex = campo ? [1, 3, cipres(1), cipres(2), casona(1), casona(2)] .map((x) => typeof x === "number" ? arbol(x) : x) : [1, 2, 3, 4].map(arbol); if (campo) riel.visible = raya.visible = poste.visible = false; // bosque en tres filas, cada árbol siempre de frente a la cámara
  const loma = new THREE.Mesh(new THREE.CylinderGeometry(330, 330, 46, 64, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, map: lienzo(4096, 256, (g, w, h, r) => { for (const [c, y, a] of [["#94a89f", 0.4, 34], ["#7f9685", 0.62, 26]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * y + Math.sin(x / w * 6.283 * 5) * a + Math.sin(x / w * 6.283 * 13 + 2) * a * 0.4 + r() * 7); g.lineTo(w, h); g.fill(); } }) })); loma.position.y = 21; e.add(loma);
  for (let i = 0; i < 150; i++) { const f = i % 3, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.46, 0), new THREE.MeshBasicMaterial({ map: tex[campo ? (i % 13 === 5 ? 4 + i % 2 : i % 4) : i % 4], transparent: true, alphaTest: 0.5, color: new THREE.Color().lerpColors(new THREE.Color("#ffffff"), new THREE.Color("#9fb3a8"), f * 0.32) })); m.userData = { sinLinea: true, z: r() * L, x: (i % 2 ? 1 : -1) * (15 + f * 8 + r() * 6), t: 8 + r() * 5 + f * 1.5 }; if (campo) { m.userData.x += (i % 2 ? 1 : -1) * -3 + 2; if (i % 13 === 5) { m.userData.x = (i % 2 ? 1 : -1) * 34; m.userData.t = 13; } } m.scale.set(m.userData.t * (r() < 0.5 ? -1 : 1) * 1.15, m.userData.t, 1); m.material.side = THREE.DoubleSide; ar.push(m); e.add(m); }
  const vi = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false })); m.userData = { x: (r() - 0.5) * 2.3, y: 0.35 + r() * 1.05, f: r(), l: 1 + r() * 2 }; e.add(m); return m; });
  const sol = new THREE.DirectionalLight(); sol.position.set(-14, 26, -10); e.add(sol, sol.target); const coches = new THREE.Group(); e.add(coches);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), uno = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  function seguir(s, k = 0, rumbo = 0) {
    u.s.value = s % 4800; u.k.value = k; const off = s - Math.floor(s / P) * P;
    for (let i = 0; i < N; i++) { const z = (i - N / 2) * P - off; q.setFromEuler(eu.set(0, Math.atan(k * z), 0)); for (let l = 0; l < 2; l++) { const x = (l ? 10.5 : -10.5) + k * z * z * 0.5; riel.setMatrixAt(i * 2 + l, m4.compose(p.set(x, 0.62, z), q, uno)); raya.setMatrixAt(i * 2 + l, m4.compose(p.set(x, 0.62, z), q, uno)); poste.setMatrixAt(i * 2 + l, m4.compose(p.set(x + (l ? 0.1 : -0.1), 0.42, z), q, uno)); } }
    riel.instanceMatrix.needsUpdate = raya.instanceMatrix.needsUpdate = poste.instanceMatrix.needsUpdate = true;
    for (const m of ar) { const z = ((m.userData.z - s) % L + L * 1.5) % L - L / 2; m.position.set(m.userData.x + k * z * z * 0.5, 0, z); }
    for (const m of vi) { const d = m.userData; m.position.set(d.x, d.y, 3.4 - ((d.f * 9 + s * 0.45) % 9)); m.scale.z = d.l; }
    cielo.rotation.y = loma.rotation.y = -rumbo;
  }
  return { escena: e, coches, seguir, def: {}, cielo, tipo: "carretera", exposicion: 1, mirarA(c) { for (const m of ar) m.rotation.y = Math.atan2(c.x - m.position.x, c.z - m.position.z); } };
}

// ---------- calle de Turín dibujada: fachadas con arcos, contraventanas, toldos y empedrado ----------
export async function calle(R) {
  const e = new THREE.Scene(), r = azar(29), basico = (c) => new THREE.MeshStandardMaterial({ color: c }); e.fog = new THREE.Fog("#e4d3b8", 26, 120); e.add(cieloDibujado("#5f9cc4", "#f0dfc0", ["#c9d9dd", "#e2e8e2", "#fbf6e8"]));
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(9, 150), new THREE.MeshStandardMaterial({ map: lienzo(1024, 1024, (g, w, h, r) => { g.fillStyle = "#6d6a72"; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 12; x++) { const k = r(); g.fillStyle = k < 0.12 ? "#837f86" : k < 0.3 ? "#64616a" : k < 0.38 ? "#8f8a8c" : "#75727a"; g.fillRect(x * 92 + (y % 2) * 46 + 3, y * 64 + 3, 86, 58); } }) })); piso.material.map.wrapS = piso.material.map.wrapT = THREE.MirroredRepeatWrapping; piso.material.map.repeat.set(2, 34); piso.rotation.x = -Math.PI / 2; piso.position.z = 55; piso.receiveShadow = true; piso.userData.sinLinea = true; e.add(piso);
  const fachada = (muro, sombra, contra, n) => lienzo(1024, 1024, (g, w, h, r) => { // 4 ejes de ventana, tres pisos y planta baja con arcos
    g.fillStyle = muro; g.fillRect(0, 0, w, h); g.fillStyle = sombra; for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h * 0.7; g.beginPath(); g.ellipse(x, y, 50 + r() * 90, 14 + r() * 26, 0, 0, 7); g.fill(); }
    g.fillStyle = sombra; g.fillRect(0, h * 0.665, w, h * 0.335); g.fillStyle = "#efe3c8"; g.fillRect(0, h * 0.65, w, 20); g.fillRect(0, h * 0.335, w, 9); g.fillRect(0, 0, w, 26); g.fillStyle = "rgba(40,25,30,.4)"; g.fillRect(0, h * 0.65 + 20, w, 9); g.fillRect(0, 26, w, 12);
    for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; for (const [y, a] of [[0.075, 0.19], [0.375, 0.215]]) { g.fillStyle = "#efe3c8"; g.fillRect(x - 47, h * y - 12, 94, h * a + 22); g.fillStyle = "#26303d"; g.fillRect(x - 36, h * y, 72, h * a); g.fillStyle = "#4d6374"; g.beginPath(); g.moveTo(x - 36, h * y + 90); g.lineTo(x + 20, h * y); g.lineTo(x + 36, h * y); g.lineTo(x - 36, h * y + 130); g.fill(); g.fillStyle = "#efe3c8"; g.fillRect(x - 3, h * y, 6, h * a); const abi = r() < 0.75; g.fillStyle = contra; for (const s of [-1, 1]) g.fillRect(abi ? x + s * 66 - 21 : x + s * 18 - 18, h * y, abi ? 42 : 36, h * a); g.fillStyle = "rgba(10,20,20,.35)"; for (const s of [-1, 1]) for (let k = 0; k < 12; k++) g.fillRect(abi ? x + s * 66 - 17 : x + s * 18 - 15, h * y + 6 + k * h * a / 12, abi ? 34 : 30, 4); if (y > 0.3) { g.fillStyle = "#1d2027"; g.fillRect(x - 74, h * (y + a) - 4, 148, 7); for (let k = 0; k < 15; k++) g.fillRect(x - 72 + k * 10, h * (y + a) - 42, 3, 42); g.fillRect(x - 74, h * (y + a) - 45, 148, 6); if (r() < 0.6) for (let k = 0; k < 7; k++) { g.fillStyle = ["#4b7033", "#6b9340", "#d8432f"][k % 3]; g.beginPath(); g.arc(x - 56 + k * 18, h * (y + a) - 46 + (k % 2) * 6, 13, 0, 7); g.fill(); } } }
      g.fillStyle = "#efe3c8"; g.beginPath(); g.arc(x, h * 0.81, 92, Math.PI, 0); g.lineTo(x + 92, h); g.lineTo(x - 92, h); g.fill(); g.fillStyle = "#2b2630"; g.beginPath(); g.arc(x, h * 0.81, 76, Math.PI, 0); g.lineTo(x + 76, h); g.lineTo(x - 76, h); g.fill(); if ((i + n) % 2) { g.fillStyle = "#e9b45c"; g.fillRect(x - 60, h * 0.83, 120, h * 0.13); g.fillStyle = "#2b2630"; g.fillRect(x - 3, h * 0.83, 6, h * 0.13); g.fillRect(x - 60, h * 0.895, 120, 5); } else { g.fillStyle = "#6b3f28"; g.fillRect(x - 58, h * 0.82, 116, h * 0.18); g.fillStyle = "#4a2a1c"; g.fillRect(x - 3, h * 0.82, 6, h * 0.18); } } });
  const F = [["#e0a45f", "#c8894a", "#3f6a52"], ["#e8c98e", "#d1ae70", "#7a3b2a"], ["#d98668", "#bd6c52", "#3d5a6b"], ["#ecdcb8", "#d3c095", "#4a6b4f"], ["#cf9a4e", "#b17f3a", "#6b3a2c"]].map((c, i) => fachada(...c, i));
  for (const s of [-1, 1]) { let z = -14, i = s > 0 ? 0 : 2; caja(e, basico("#b9b0a4"), 2.6, 0.16, 150, s * 5.6, 0.08, 55); while (z < 110) { const l = 9 + r() * 3.5, h = 10 + r() * 3.5, t = F[i % 5]; const m = new THREE.MeshStandardMaterial({ map: t }); const o = new THREE.Mesh(new THREE.BoxGeometry(6, h, l), [m, m, basico("#a5532f"), basico("#a5532f"), m, m]); o.position.set(s * 9.8, h / 2, z + l / 2); o.receiveShadow = true; e.add(o); caja(e, basico("#a5502c"), 7.2, 0.35, l + 0.5, s * 9.7, h + 0.15, z + l / 2).castShadow = false; if (r() < 0.75) { const a = caja(e, basico(["#c0392b", "#2f6d57", "#e0a030"][i % 3]), 1.5, 0.05, 3.0, s * 6.15, 2.95, z + l * 0.4); a.rotation.z = s * 0.38; a.castShadow = false; for (let k = 0; k < 5; k += 2) { const b = caja(e, basico("#f4ead2"), 1.51, 0.052, 0.5, s * 6.15, 2.956, z + l * 0.4 - 1.0 + k * 0.5); b.rotation.z = s * 0.38; b.castShadow = false; } } z += l; i++; }
    for (let k = 0; k < 6; k++) { const z2 = 3 + k * 9 + (s > 0 ? 4 : 0); cil(e, basico("#23303a"), 0.05, 3.6, s * 4.6, 1.8, z2); cil(e, basico("#23303a"), 0.12, 0.4, s * 4.6, 0.3, z2); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.38, 8), basico("#ffe9b0")); b.position.set(s * 4.6, 3.75, z2); e.add(b); const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.2, 8), basico("#23303a")); c.position.set(s * 4.6, 4.04, z2); e.add(c); } }
  const sol = new THREE.DirectionalLight("#fff0d8", 2); return terminar(R, e, { sol, dir: [-0.42, 0.8, -0.55], ancho: 7, exposicion: 1 });
}
