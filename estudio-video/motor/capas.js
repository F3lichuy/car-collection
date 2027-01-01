// Textos y tarjetas encima del 3D: títulos, subtítulos palabra por palabra, datos, velocímetro,
// producción, fotos, fichas técnicas y comparativas. Todo depende solo del tiempo.

const suave = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const salida = (t) => { t = Math.min(1, Math.max(0, t)); return 1 - Math.pow(1 - t, 3); };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const OSCUROS = new Set(["pista"]);

// silueta de coupé para la cuadrícula de producción
const ICONO = `<svg viewBox="0 0 48 20" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M3 14.5c-1.2 0-2-.8-2-1.9V11c0-1 .6-1.7 1.6-2l7.4-1.6 6.2-4.1c1-.6 2-.9 3.1-.9h9.6c1.2 0 2.3.4 3.2 1.2l4.2 3.6 6.2 1.1c1.6.3 2.5 1.5 2.5 3v2.1c0 1.2-.9 2.1-2 2.1h-2.3a4.4 4.4 0 0 0-8.6 0H15.8a4.4 4.4 0 0 0-8.6 0zm8.4-3.4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm24.4 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>`;

const COPA = `<svg class="copa" viewBox="0 0 100 110"><g stroke="#0d1016" stroke-width="5" stroke-linejoin="round"><path d="M22 16H8c0 26 10 36 26 38M78 16h14c0 26-10 36-26 38" fill="none" stroke-width="15"/><path d="M22 16H8c0 26 10 36 26 38M78 16h14c0 26-10 36-26 38" fill="none" stroke="#e08a1c" stroke-width="7"/><path d="M20 6h60c0 36-8 56-30 60C28 62 20 42 20 6z" fill="#ffc21a"/><path d="M44 64h12v16H44z" fill="#e08a1c"/><path d="M28 80h44v12H28z" fill="#ffc21a"/><path d="M22 92h56v13H22z" fill="#27303f"/></g><path d="M29 13h10c0 20 2 32 7 42-11-6-17-20-17-42z" fill="#fff0b8"/></svg>`;
export function crearCapas(raiz, ep, { W, H, vertical }) {
  const u = Math.min(W, H) / 100;
  const taller = ep.tema === "taller";
  const dib = ep.estilo === "caricatura", trazo = (n) => `-webkit-text-stroke:calc(var(--u)*${n}) #0d1016; paint-order:stroke fill; text-shadow:0 calc(var(--u)*.45) 0 #0d1016;`;
  if (taller) raiz.classList.add("tema-taller"); if (dib) raiz.classList.add("dibujo");
  raiz.style.setProperty("--acento", ep.acento || (taller ? "#e8b04a" : "#c8202a"));
  const css = document.createElement("style");
  css.textContent = `
    #capas { --u: ${u}px; }
    .t-bloque { position:absolute; left:0; right:0; top:${vertical ? 8.5 : 7}%; text-align:center; }
    .t-titulo { font-weight:200; font-size:calc(var(--u)*${vertical ? 10.5 : 8}); letter-spacing:-0.02em; line-height:1.02; padding:0 6%; }
    .t-sub { margin-top:calc(var(--u)*1.8); font-weight:400; font-size:calc(var(--u)*2.9); letter-spacing:0.32em; text-transform:uppercase; opacity:.75; }
    .claro { color:#4a4c50; } .oscuro { color:#fff; text-shadow:0 2px 18px rgba(0,0,0,.35); }
    .papel { position:absolute; inset:0; background: radial-gradient(120% 80% at 50% 38%, #fbfbfc 0%, #eceef0 55%, #dcdee1 100%); }
    .sub-palabra { position:absolute; left:0; right:0; top:${vertical ? 70 : 80}%; text-align:center; font-weight:300; font-size:calc(var(--u)*${vertical ? 9.5 : 7}); letter-spacing:-0.01em; }
    .sub-frase { position:absolute; left:8%; right:8%; top:${vertical ? 69 : 82}%; text-align:center; font-weight:400; font-size:calc(var(--u)*${vertical ? 5.2 : 4.4}); line-height:1.25; }
    .sub-frase b { font-weight:600; }
    .sub-claro { color:#8c8e92; text-shadow:0 0 calc(var(--u)*2) rgba(255,255,255,.9); }
    .sub-oscuro { color:rgba(255,255,255,.92); text-shadow:0 2px calc(var(--u)*2) rgba(0,0,0,.55); }
    .centro { position:absolute; left:0; right:0; display:flex; flex-direction:column; align-items:center; }
    .d-valor { font-weight:200; font-size:calc(var(--u)*${vertical ? 21 : 17}); letter-spacing:-0.04em; color:#3c3e42; line-height:1; }
    .d-unidad { font-size:.38em; letter-spacing:0; margin-left:.12em; font-weight:300; }
    .d-etq { margin-top:calc(var(--u)*1.8); font-size:calc(var(--u)*2.8); text-align:center; padding:0 6%; letter-spacing:.3em; text-transform:uppercase; color:#7b7e83; }
    .barras { width:${vertical ? 80 : 60}%; margin-top:calc(var(--u)*5); }
    .barra { margin:calc(var(--u)*2.4) 0; font-size:calc(var(--u)*2.4); color:#55585d; }
    .barra-fila { display:flex; justify-content:space-between; margin-bottom:calc(var(--u)*.8); }
    .barra-pista { height:calc(var(--u)*1.6); background:#d6d8dc; border-radius:99px; overflow:hidden; }
    .barra-lleno { height:100%; border-radius:99px; background:#44474c; }
    .barra.dest .barra-lleno { background:#c8202a; } .barra.dest { color:#c8202a; }
    .vel svg { width:calc(var(--u)*${vertical ? 78 : 58}); height:auto; }
    .prod-num { font-weight:200; font-size:calc(var(--u)*${vertical ? 12 : 9}); color:#3c3e42; line-height:1; }
    .prod-etq { font-size:calc(var(--u)*2.8); letter-spacing:.28em; text-transform:uppercase; color:#7b7e83; margin:calc(var(--u)*1) 0 calc(var(--u)*3); }
    .rejilla { display:grid; gap:calc(var(--u)*1.1) calc(var(--u)*1.4); }
    .rejilla span { display:block; width:calc(var(--u)*${vertical ? 7.4 : 5}); color:#2f3135; }
    .rejilla svg { display:block; width:100%; height:auto; }
    .foto-marco { position:relative; background:#fff; padding:calc(var(--u)*1.2); box-shadow:0 calc(var(--u)*1.5) calc(var(--u)*5) rgba(0,0,0,.18); }
    .foto-vent { overflow:hidden; position:relative; background:#c9ccd0; }
    .foto-vent img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
    .foto-falta { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; text-align:center; color:#6b6e73; font-size:calc(var(--u)*2.6); padding:8%; background:repeating-linear-gradient(45deg,#d4d7db 0 12px,#ccd0d4 12px 24px); }
    .foto-pie { margin-top:calc(var(--u)*1.8); font-size:calc(var(--u)*2.3); color:#8a8d92; letter-spacing:.05em; text-align:center; }
    .ficha { position:absolute; left:6%; top:${vertical ? 24 : 20}%; min-width:${vertical ? 52 : 30}%; background:rgba(255,255,255,.88); border-radius:calc(var(--u)*1.2); padding:calc(var(--u)*2.4) calc(var(--u)*3); box-shadow:0 calc(var(--u)*1) calc(var(--u)*4) rgba(0,0,0,.18); color:#3b3d41; }
    .ficha h3 { margin:0 0 calc(var(--u)*1.8); font-weight:600; font-size:calc(var(--u)*2.6); letter-spacing:.24em; text-transform:uppercase; color:#8a8d92; }
    .ficha-fila { display:flex; justify-content:space-between; gap:calc(var(--u)*5); font-size:calc(var(--u)*3.6); padding:calc(var(--u)*1.2) 0; border-top:1px solid rgba(0,0,0,.08); }
    .ficha-fila span:first-child { color:#8a8d92; } .ficha-fila span:last-child { font-weight:400; }
    .etq-coche { position:absolute; transform:translate(-50%,-100%); text-align:center; white-space:nowrap; }
    .etq-coche .a { font-size:calc(var(--u)*2.6); letter-spacing:.25em; text-transform:uppercase; color:#85888d; }
    .etq-coche .v { font-weight:200; font-size:calc(var(--u)*${vertical ? 7 : 6}); color:#3c3e42; }
    .etq-coche.dest .v { color:#c8202a; }
    .cierre-marca { font-weight:200; font-size:calc(var(--u)*${vertical ? 11 : 9}); letter-spacing:.06em; color:#3c3e42; }
    .cierre-linea { width:calc(var(--u)*10); height:1px; background:#9a9da2; margin:calc(var(--u)*2.4) 0; }
    .cierre-txt { font-size:calc(var(--u)*2.8); letter-spacing:.3em; text-transform:uppercase; color:#7b7e83; }
    .viñeta { position:absolute; inset:0; background:radial-gradient(130% 95% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,.18) 100%); }
    .fundido { position:absolute; inset:0; opacity:0; }
    .t-kicker { font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.9); letter-spacing:.16em; text-transform:uppercase; color:var(--acento); display:flex; align-items:center; gap:calc(var(--u)*1.6); margin-bottom:calc(var(--u)*1.8); }
    .t-kicker::before { content:""; width:calc(var(--u)*6); height:1px; background:var(--acento); }
    .cap { position:absolute; left:8%; right:8%; top:${vertical ? 34 : 28}%; }
    .cap-num { font-family:"Instrument Serif", serif; font-size:calc(var(--u)*${vertical ? 30 : 24}); line-height:.8; color:transparent; -webkit-text-stroke:1.5px var(--acento); }
    .cap-linea { height:1px; background:var(--acento); margin:calc(var(--u)*3) 0 calc(var(--u)*2.4); transform-origin:left; }
    .cap-tit { font-family:"Instrument Serif", serif; font-size:calc(var(--u)*${vertical ? 12 : 9}); line-height:1; color:#3c3e42; }
    .cap-sub { margin-top:calc(var(--u)*2); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.9); letter-spacing:.16em; text-transform:uppercase; color:#8a8d92; }
    .cita { position:absolute; left:9%; right:9%; top:${vertical ? 26 : 22}%; }
    .cita-txt { font-family:"Instrument Serif", serif; font-style:italic; font-size:calc(var(--u)*${vertical ? 8.4 : 6.4}); line-height:1.12; color:#3c3e42; }
    .cita-txt::before { content:"“"; display:block; font-style:normal; font-size:2.2em; line-height:.6; color:var(--acento); margin-bottom:calc(var(--u)*1); }
    .cita-autor { margin-top:calc(var(--u)*4); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.5); letter-spacing:.14em; text-transform:uppercase; color:var(--acento); }
    .cita-rol { margin-top:calc(var(--u)*.8); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.1); letter-spacing:.1em; color:#8a8d92; }
    .crono { position:absolute; left:12%; right:8%; top:${vertical ? 26 : 22}%; }
    .crono-eje { position:absolute; left:0; top:calc(var(--u)*1.6); width:1px; background:rgba(128,128,128,.35); transform-origin:top; }
    .crono-ev { position:relative; padding-left:calc(var(--u)*6); margin-bottom:calc(var(--u)*${vertical ? 5 : 3}); }
    .crono-ev::before { content:""; position:absolute; left:calc(var(--u)*-1.1); top:calc(var(--u)*3.4); width:calc(var(--u)*2.2); height:calc(var(--u)*2.2); border-radius:50%; background:#8a8d92; }
    .crono-ev.dest::before { background:var(--acento); box-shadow:0 0 0 calc(var(--u)*.9) color-mix(in srgb, var(--acento) 30%, transparent); }
    .crono-año { font-family:"Instrument Serif", serif; font-size:calc(var(--u)*${vertical ? 12 : 8}); line-height:1; color:#3c3e42; }
    .crono-ev.dest .crono-año { color:var(--acento); }
    .crono-txt { margin-top:calc(var(--u)*.6); font-size:calc(var(--u)*${vertical ? 4 : 3}); color:#6b6e73; }
    .tablero { position:absolute; left:7%; right:7%; top:${vertical ? 24 : 20}%; font-family:"JetBrains Mono", monospace; }
    .tab-tit { font-size:calc(var(--u)*2.4); letter-spacing:.16em; text-transform:uppercase; color:var(--acento); margin-bottom:calc(var(--u)*2.4); }
    .tab-fila { display:grid; grid-template-columns:calc(var(--u)*7) 1fr auto; align-items:center; gap:calc(var(--u)*2); padding:calc(var(--u)*1.7) calc(var(--u)*2); margin-bottom:calc(var(--u)*.8); background:rgba(128,128,128,.12); font-size:calc(var(--u)*${vertical ? 3.2 : 2.6}); color:#55585d; }
    .tab-fila .pos { font-weight:500; text-align:center; }
    .tab-fila .det { color:#8a8d92; font-size:.8em; }
    .tab-fila.dest { background:var(--acento); color:#111; } .tab-fila.dest .det { color:#111; opacity:.75; }
    .plano-etq { position:absolute; left:7%; bottom:${vertical ? 20 : 9}%; font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.8); letter-spacing:.14em; text-transform:uppercase; color:#7f93b3; }
    .grano { position:absolute; inset:-60px; opacity:0; pointer-events:none; mix-blend-mode:overlay;
      background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1.6 -.3'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>"); }
    .img-archivo { filter: grayscale(1) contrast(1.18) brightness(.93) sepia(.18); }
    /* ---- tema taller: oscuro, serif, acentos ---- */
    .valor { position:absolute; left:7%; right:7%; top:${vertical ? 24 : 22}%; }
    .valor-num { font-family:"Instrument Serif", serif; font-size:calc(var(--u)*${vertical ? 17 : 12}); line-height:1; color:#3c3e42; }
    .valor-etq { margin-top:calc(var(--u)*1); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.8); letter-spacing:.14em; text-transform:uppercase; color:var(--acento); }
    .valor-svg { display:block; width:100%; height:calc(var(--u)*${vertical ? 52 : 26}); margin-top:calc(var(--u)*4); overflow:visible; }
    .valor-ejes { position:relative; height:calc(var(--u)*9); }
    .valor-ejes span { position:absolute; transform:translateX(-50%); text-align:center; font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.3); color:#8a8d92; white-space:nowrap; }
    .valor-ejes b { display:block; font-weight:500; color:#55585d; margin-bottom:calc(var(--u)*.5); }
    .valor-nota { margin-top:calc(var(--u)*2); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.2); color:#8a8d92; }
    .tema-taller .valor-num { color:#f3f1ec; } .tema-taller .valor-ejes b { color:#e6e3dc; }
    .tema-taller .papel { background: radial-gradient(120% 80% at 50% 35%, #1b1d22 0%, #0f1013 58%, #08090b 100%); }
    .tema-taller .t-bloque { left:7%; right:7%; text-align:left; top:${vertical ? 7.5 : 7}%; }
    .tema-taller .t-titulo { font-family:"Instrument Serif", serif; font-weight:400; font-size:calc(var(--u)*${vertical ? 14 : 10}); line-height:.95; letter-spacing:-0.01em; padding:0; color:#f3f1ec; text-shadow:0 2px 24px rgba(0,0,0,.4); }
    .tema-taller .t-titulo i { color:var(--acento); }
    .tema-taller .sub-frase { font-family:"Inter", sans-serif; font-weight:600; color:#fff; font-size:calc(var(--u)*${vertical ? 5.6 : 4.2}); letter-spacing:-0.01em; text-shadow:0 2px calc(var(--u)*2.5) rgba(0,0,0,.7); top:${vertical ? 66 : 80}%; }
    .tema-taller .sub-frase b { color:var(--acento); font-weight:600; }
    .tema-taller .sub-frase span { opacity:.55; }
    .tema-taller .d-valor, .tema-taller .prod-num, .tema-taller .cap-tit, .tema-taller .crono-año, .tema-taller .cita-txt { color:#f3f1ec; font-family:"Instrument Serif", serif; font-weight:400; }
    .tema-taller .d-etq, .tema-taller .prod-etq, .tema-taller .foto-pie, .tema-taller .cap-sub, .tema-taller .cita-rol, .tema-taller .etq-coche .a, .tema-taller .cierre-txt { color:#9a9ca3; font-family:"JetBrains Mono", monospace; letter-spacing:.14em; }
    .tema-taller .crono-txt { color:#b5b3ad; } .tema-taller .tab-fila { color:#e6e3dc; background:rgba(255,255,255,.06); } .tema-taller .tab-fila.dest { color:#111; background:var(--acento); }
    .tema-taller .barra { color:#d9d6cf; } .tema-taller .barra-pista { background:#2a2c31; } .tema-taller .barra-lleno { background:#d9d6cf; } .tema-taller .barra.dest .barra-lleno { background:var(--acento); } .tema-taller .barra.dest { color:var(--acento); }
    .tema-taller .rejilla span { color:#d9d6cf; }
    .tema-taller .foto-marco { background:#16171a; box-shadow:0 calc(var(--u)*2) calc(var(--u)*7) rgba(0,0,0,.7); }
    .tema-taller .ficha { background:rgba(12,13,16,.8); color:#eceae4; border:1px solid rgba(255,255,255,.08); }
    .tema-taller .ficha h3 { color:var(--acento); font-family:"JetBrains Mono", monospace; font-weight:500; }
    .tema-taller .ficha-fila { border-top-color:rgba(255,255,255,.08); } .tema-taller .ficha-fila span:first-child { color:#9a9ca3; }
    .tema-taller .etq-coche .v { color:#f3f1ec; font-family:"Instrument Serif", serif; font-weight:400; } .tema-taller .etq-coche.dest .v { color:var(--acento); }
    .tema-taller .cierre-marca { color:#f3f1ec; font-family:"Instrument Serif", serif; font-weight:400; letter-spacing:.01em; font-size:calc(var(--u)*${vertical ? 12.5 : 10}); }
    .tema-taller .cierre-linea { background:var(--acento); }
    .tema-taller .viñeta { background:radial-gradient(130% 95% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%); }
    .tema-taller .grano { opacity:.1; }
    .tema-taller .t-titulo i, .tema-taller .t-kicker { text-shadow:none; }
    .dibujo .t-titulo, .dibujo .cierre-marca, .dibujo .d-valor { font-family:"Montserrat", sans-serif; font-weight:900; font-style:normal; font-size:calc(var(--u)*${vertical ? 10.6 : 8}); letter-spacing:-.02em; line-height:1; text-transform:uppercase; color:#fffdf6; ${trazo(1.5)} }
    .dibujo .t-titulo i { font-style:normal; ${trazo(1.5)} } .dibujo .t-kicker, .dibujo .d-etq, .dibujo .cierre-txt { font-family:"Montserrat", sans-serif; font-weight:800; font-size:calc(var(--u)*3.7); letter-spacing:.02em; color:#fffdf6; opacity:1; ${trazo(0.9)} }
    .dibujo .cifra-n, .dibujo .anio, .dibujo .valor-num { font-family:"Montserrat", sans-serif; font-style:italic; font-weight:900; letter-spacing:-.03em; color:#fffdf6; ${trazo(1.6)} } .dibujo .cifra-n { font-size:calc(var(--u)*24); }
    .dibujo .anio { font-size:calc(var(--u)*8.4); text-align:center; } .dibujo .copa { display:block; width:calc(var(--u)*21); margin:0 auto calc(var(--u)*1.2); } .dibujo .velo { display:none; }
    .dibujo .cifra-t, .dibujo .plano-etq { font-family:"Montserrat", sans-serif; font-weight:800; font-size:calc(var(--u)*3.7); letter-spacing:.02em; color:#fffdf6; ${trazo(0.9)} } .dibujo .plano-etq { bottom:auto; top:9%; }
    .dibujo .etq-coche .v { font-family:"Montserrat", sans-serif; font-weight:900; font-size:calc(var(--u)*5); letter-spacing:-.02em; color:#fffdf6; ${trazo(1.1)} } .dibujo .etq-coche .a { font-family:"Montserrat", sans-serif; font-weight:800; font-size:calc(var(--u)*3); letter-spacing:.02em; color:#fffdf6; ${trazo(0.8)} }
    .dibujo .real-fondo { background:repeating-linear-gradient(112deg, #0b7f8c 0 18%, #0a6c79 18% 36%); }
    .dibujo .real-vent { left:4%; right:4%; border:calc(var(--u)*1.1) solid #fffdf6; outline:calc(var(--u)*.7) solid #0e1118; box-sizing:border-box; box-shadow:none; }
    .dibujo .real-pie { top:11.5%; font-family:"Montserrat", sans-serif; font-weight:900; font-size:calc(var(--u)*7); color:#fffdf6; ${trazo(1.2)} }
    .dibujo .chq, .dibujo .cmpb { left:5%; right:5%; box-sizing:border-box; background:#fffdf6; color:#0e1118; border:calc(var(--u)*.9) solid #0e1118; border-radius:calc(var(--u)*3); padding:calc(var(--u)*3) calc(var(--u)*3.6); box-shadow:calc(var(--u)*1.2) calc(var(--u)*1.2) 0 #0e1118; font-family:"Montserrat", sans-serif; }
    .dibujo .chq h4, .dibujo .cmpb h4 { font:900 calc(var(--u)*4) "Montserrat", sans-serif; letter-spacing:0; color:#0e1118; margin:0 0 calc(var(--u)*1.6); }
    .dibujo .chq-f { font-family:"Montserrat", sans-serif; font-weight:800; font-size:calc(var(--u)*4.7); text-shadow:none; border-top:calc(var(--u)*.4) solid #d8d3c4; } .dibujo .chq-f i { width:calc(var(--u)*5.4); height:calc(var(--u)*5.4); border:calc(var(--u)*.6) solid #0e1118; box-sizing:border-box; }
    .dibujo .chq-fin { font-family:"Montserrat", sans-serif; font-weight:900; font-size:calc(var(--u)*7); letter-spacing:-.02em; border-radius:calc(var(--u)*2); border:calc(var(--u)*.8) solid #0e1118; margin-top:0; } .dibujo .chq-fin.mal { background:#ff5a3c; color:#fffdf6; }
    .dibujo .cmpb-t { font:800 calc(var(--u)*4.4) "Montserrat", sans-serif; text-shadow:none; } .dibujo .cmpb-t b, .dibujo .cmpb-f.dest b { font:900 calc(var(--u)*7.4) "Montserrat", sans-serif; color:#0e1118; letter-spacing:-.03em; } .dibujo .cmpb-f.dest b { color:#e2401f; }
    .dibujo .cmpb-r { height:calc(var(--u)*4); background:#e6e1d2; border:calc(var(--u)*.6) solid #0e1118; box-sizing:border-box; } .dibujo .cmpb-r div { background:#4fae3a; } .dibujo .cmpb-f.dest .cmpb-r div { background:#ff5a3c; }
    .dibujo .sub-frase { left:4%; right:4%; font-family:"Montserrat", sans-serif; font-weight:900; font-size:calc(var(--u)*${vertical ? 7 : 5}); letter-spacing:-.015em; line-height:1.12; text-transform:uppercase; color:#fffdf6; top:${vertical ? 65 : 80}%; ${trazo(1.35)} }
    .dibujo .sub-frase b { font-weight:900; color:var(--acento); } .dibujo .sub-frase span { opacity:1; } .dibujo .viñeta, .dibujo .grano { display:none; }
    .velo { position:absolute; left:0; right:0; top:0; height:46%; background:linear-gradient(rgba(6,8,12,.72), rgba(6,8,12,.45) 45%, transparent); }
    .real { position:absolute; inset:0; overflow:hidden; background:#08090b; }
/* fondo de la serie para las fotos: el mismo estudio oscuro con piso iluminado en todos los episodios ("fondoFotos" en el episodio lo cambia) */
    .real-fondo { position:absolute; inset:0; background:${ep.fondoFotos || `radial-gradient(120% 15% at 50% 70%, rgba(92,98,116,.50) 0%, rgba(58,62,76,.30) 38%, rgba(20,22,28,0) 100%), linear-gradient(180deg, #050608 0%, #0a0b0e 40%, #0d0e12 66%, #15171c 71%, #0b0c0f 84%, #050607 100%)`}; }
    .real-vent { position:absolute; left:0; right:0; top:${vertical ? 19 : 0}%; height:${vertical ? 45 : 100}%; overflow:hidden; box-shadow:0 calc(var(--u)*2) calc(var(--u)*7) rgba(0,0,0,.7); }
    .real-vent img { position:absolute; left:50%; top:50%; transform-origin:0 0; filter:contrast(1.06) saturate(1.05); }
    .real-luz { position:absolute; inset:0; background:linear-gradient(100deg, transparent 42%, rgba(255,255,255,.28) 50%, transparent 58%); mix-blend-mode:screen; }
    .real-pie { position:absolute; left:6%; right:6%; top:${vertical ? 15.4 : 5}%; color:#f3f1ec; font-family:"Instrument Serif", serif; font-size:calc(var(--u)*5.2); line-height:1; }
    .real-cred { position:absolute; right:3%; top:${vertical ? 62.2 : 96}%; color:rgba(255,255,255,.72); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*1.75); text-shadow:0 1px 6px #000; }
    .cifra { position:absolute; left:6.5%; right:6.5%; top:${vertical ? 9 : 8}%; color:#f3f1ec; text-shadow:0 2px 26px rgba(0,0,0,.55); }
    .cifra-n { font-family:"Instrument Serif", serif; font-size:calc(var(--u)*26); line-height:.86; letter-spacing:-.03em; }
    .cifra-n small { font-size:.3em; margin-left:.14em; color:var(--acento); letter-spacing:0; text-shadow:none; }
    .chq { position:absolute; left:6.5%; right:6.5%; top:${vertical ? 8.5 : 8}%; color:#f3f1ec; font-family:"JetBrains Mono", monospace; }
    .chq h4 { margin:0 0 calc(var(--u)*2.2); font-weight:500; font-size:calc(var(--u)*2.5); letter-spacing:.18em; text-transform:uppercase; color:var(--acento); }
    .chq-f { display:flex; align-items:center; gap:calc(var(--u)*2.4); padding:calc(var(--u)*1.7) 0; border-top:1px solid rgba(255,255,255,.16); font-family:Inter, sans-serif; font-size:calc(var(--u)*4.3); text-shadow:0 2px 18px rgba(0,0,0,.6); }
    .chq-f i { width:calc(var(--u)*4.4); height:calc(var(--u)*4.4); border-radius:50%; background:var(--acento); flex:none; position:relative; }
    .chq-f i::after { content:""; position:absolute; left:33%; top:18%; width:22%; height:44%; border:solid #0b0c0e; border-width:0 calc(var(--u)*.55) calc(var(--u)*.55) 0; transform:rotate(42deg); }
    .chq-fin { display:inline-block; margin-top:calc(var(--u)*2.2); padding:calc(var(--u)*1.3) calc(var(--u)*2.6); border-radius:99px; background:var(--acento); color:#0b0c0e; font-weight:500; font-size:calc(var(--u)*3); letter-spacing:.1em; text-transform:uppercase; }
    .cmpb { position:absolute; left:6.5%; right:6.5%; top:${vertical ? 8.5 : 8}%; color:#f3f1ec; }
    .cmpb h4 { margin:0 0 calc(var(--u)*2.4); font:500 calc(var(--u)*2.5) "JetBrains Mono", monospace; letter-spacing:.18em; text-transform:uppercase; color:var(--acento); }
    .cmpb-f { margin-bottom:calc(var(--u)*3); } .cmpb-t { display:flex; justify-content:space-between; align-items:baseline; font:400 calc(var(--u)*3.7) Inter, sans-serif; margin-bottom:calc(var(--u)*1.1); text-shadow:0 2px 18px rgba(0,0,0,.6); }
    .cmpb-t b { font:400 calc(var(--u)*8) "Instrument Serif", serif; line-height:.9; } .cmpb-r { height:calc(var(--u)*2.2); border-radius:99px; background:rgba(255,255,255,.12); overflow:hidden; } .cmpb-r div { height:100%; width:0; border-radius:99px; background:#d9d7d0; } .cmpb-f.dest b { color:var(--acento); } .cmpb-f.dest .cmpb-r div { background:var(--acento); }
    .cifra-t { margin-top:calc(var(--u)*1.6); font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.5); letter-spacing:.14em; text-transform:uppercase; }
    .anios { position:absolute; left:6.5%; right:6.5%; top:${vertical ? 9 : 8}%; display:flex; justify-content:space-between; color:#f3f1ec; text-shadow:0 2px 22px rgba(0,0,0,.6); }
    .anio { font-family:"Instrument Serif", serif; font-size:calc(var(--u)*14.5); line-height:.95; } .anio div { font-family:"JetBrains Mono", monospace; font-size:calc(var(--u)*2.2); letter-spacing:.16em; text-transform:uppercase; color:var(--acento); margin-top:calc(var(--u)*1); }
    .sello { display:block; height:calc(var(--u)*.5); background:var(--acento); margin-bottom:calc(var(--u)*1.6); transform-origin:left; }
  `;
  document.head.appendChild(css);

  const imagenes = [];
  const capas = ep.tomas.map((toma, i) => {
    const el = document.createElement("div"); el.className = "capa"; el.style.display = "none";
    const tono = taller || OSCUROS.has(toma.tipo) || toma.tipo === "boceto" ? "oscuro" : "claro";
    let html = "";
    if (["dato", "velocimetro", "produccion", "foto", "capitulo", "cita", "cronologia", "tablero", "valor"].includes(toma.tipo)) html += `<div class="papel"></div>`;
    const conTitulo = (toma.titulo || toma.subtitulo) && toma.tipo !== "capitulo";
    // *palabra* en el título sale en itálica de color acento (en el tema taller)
    const tit = (x) => esc(x).replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/\s*\|\s*/g, "<br>");
    if (conTitulo && taller) html += `<div class="t-bloque" data-a="0">${toma.subtitulo ? `<div class="t-kicker">${esc(toma.subtitulo)}</div>` : ""}${toma.titulo ? `<div class="t-titulo">${tit(toma.titulo)}</div>` : ""}</div>`;
    else if (conTitulo) html += `<div class="t-bloque ${tono}" data-a="0">${toma.titulo ? `<div class="t-titulo">${tit(toma.titulo)}</div>` : ""}${toma.subtitulo ? `<div class="t-sub">${esc(toma.subtitulo)}</div>` : ""}</div>`;

    if (toma.tipo === "capitulo") {
      html += `<div class="cap"><div class="cap-num" data-a=".05">${esc(toma.numero ?? "")}</div><div class="cap-linea" data-linea=".3"></div><div class="cap-tit" data-a=".45">${tit(toma.titulo || "")}</div>${toma.subtitulo ? `<div class="cap-sub" data-a=".7">${esc(toma.subtitulo)}</div>` : ""}</div>`;
    }
    if (toma.tipo === "cita") {
      html += `<div class="cita"><div class="cita-txt" data-a=".1">${esc(toma.cita)}</div><div class="cita-autor" data-a=".6">${esc(toma.autor || "")}</div>${toma.rol ? `<div class="cita-rol" data-a=".8">${esc(toma.rol)}</div>` : ""}</div>`;
    }
    if (["pista", "lugar"].includes(toma.tipo) && (toma.titulo || toma.cifra || toma.anios || toma.chequeo || toma.comparativa)) html = `<div class="velo"></div>` + html;
    if (toma.fotos) html += toma.fotos.map((f, k) => `<div class="real" data-real="${k}"><div class="real-fondo"></div><div class="real-vent"><img src="${esc(ep.base + f.src)}"><div class="real-luz"></div></div>${f.pie ? `<div class="real-pie">${esc(f.pie)}</div>` : ""}<div class="real-cred">${esc(f.credito || "")}</div></div>`).join("");
    if (toma.cifra) html += `<div class="cifra"><div class="cifra-n" data-golpe=".1"><span data-cifra="${esc(toma.cifra.valor)}">${esc(toma.cifra.valor)}</span><small>${esc(toma.cifra.unidad || "")}</small></div>${toma.cifra.etiqueta ? `<div class="cifra-t" data-a=".45">${esc(toma.cifra.etiqueta)}</div>` : ""}</div>`;
    // lista que se va palomeando con la voz, y barras que comparan dos valores
    if (toma.chequeo) html += `<div class="chq"><h4 data-a=".1">${esc(toma.chequeo.titulo)}</h4>${toma.chequeo.filas.map((f) => `<div class="chq-f" data-a="${f.en ?? 0.4}"><i></i>${esc(f.t)}</div>`).join("")}${toma.chequeo.fin ? `<div class="chq-fin ${toma.chequeo.fin.mal ? "mal" : ""}" data-golpe="${toma.chequeo.fin.en}">${esc(toma.chequeo.fin.t)}</div>` : ""}</div>`;
    if (toma.comparativa) { const mx = Math.max(...toma.comparativa.filas.map((f) => f.v)); html += `<div class="cmpb"><h4 data-a=".1">${esc(toma.comparativa.titulo)}</h4>${toma.comparativa.filas.map((f) => `<div class="cmpb-f ${f.destacar ? "dest" : ""}" data-a="${f.en ?? 0.3}"><div class="cmpb-t"><span>${esc(f.t)}</span><b>${esc(f.valor)}</b></div><div class="cmpb-r"><div data-barra="${f.v / mx}" data-d="${f.en ?? 0.3}"></div></div></div>`).join("")}</div>`; }
    if (toma.anios) html += `<div class="anios">${toma.anios.map((a, k) => `<div class="anio" data-golpe="${a.en ?? 0.3 + k * 0.6}">${dib ? COPA : `<span class="sello"></span>`}${esc(a.n)}<div>${esc(a.t || "")}</div></div>`).join("")}</div>`;
    if (toma.tipo === "cronologia") {
      const ev = toma.eventos || [], paso = Math.max(0.35, (toma.duracion - 1) / Math.max(1, ev.length));
      html += `<div class="crono"><div class="crono-eje" data-eje="1"></div>${ev.map((e, k) => `<div class="crono-ev ${e.destacar ? "dest" : ""}" data-a="${0.2 + k * paso}"><div class="crono-año">${esc(e.año)}</div><div class="crono-txt">${esc(e.texto || "")}</div></div>`).join("")}</div>`;
    }
    if (toma.tipo === "tablero") {
      html += `<div class="tablero">${toma.encabezado ? `<div class="tab-tit" data-a=".05">${esc(toma.encabezado)}</div>` : ""}${(toma.filas || []).map((f, k) => `<div class="tab-fila ${toma.destacar === k ? "dest" : ""}" data-a="${0.25 + k * 0.18}"><span class="pos">${esc(f[0])}</span><span>${esc(f[1])}</span><span class="det">${esc(f[2] || "")}</span></div>`).join("")}</div>`;
    }
    if (toma.tipo === "valor") {
      // gráfica del precio en el tiempo: [[año, valor], ...]
      const pts = toma.puntos || [], max = Math.max(...pts.map((q) => q[1])) * 1.12, n = pts.length;
      const X = (k) => 8 + (k / Math.max(1, n - 1)) * 84, Y = (v) => 92 - (v / max) * 80;
      const fmt = (v) => `${toma.prefijo ?? "$"}${String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${toma.sufijo ?? ""}`;
      const d = pts.map((q, k) => `${k ? "L" : "M"} ${X(k).toFixed(2)} ${Y(q[1]).toFixed(2)}`).join(" ");
      const ult = pts[n - 1] || [0, 0];
      html += `<div class="valor"><div class="valor-num" data-a=".2" data-contar="${ult[1]}" data-d=".3" data-fmt="1">${fmt(0)}</div>
        <div class="valor-etq" data-a=".35">${esc(toma.etiqueta || "")}</div>
        <svg class="valor-svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="var(--acento)" stroke-width="0.9" vector-effect="non-scaling-stroke" pathLength="1" data-trazo="1" style="stroke-dasharray:1;stroke-dashoffset:1"/>
        <path d="${d} L ${X(n - 1)} 92 L ${X(0)} 92 Z" fill="var(--acento)" opacity=".10" data-area="1"/></svg>
        <div class="valor-ejes">${pts.map((q, k) => `<span style="left:${X(k)}%" data-a="${0.4 + (k / n) * 1.6}"><b>${esc(fmt(q[1]))}</b>${esc(q[0])}</span>`).join("")}</div>
        ${toma.nota ? `<div class="valor-nota" data-a="1.2">${esc(toma.nota)}</div>` : ""}</div>`;
      toma._fmt = fmt;
    }
    if (toma.tipo === "boceto" && toma.plano) html += `<div class="plano-etq" data-a=".4">${esc(toma.plano)}</div>`;

    if (toma.tipo === "dato") {
      html += `<div class="centro" style="top:${vertical ? 30 : 30}%"><div class="d-valor" data-a=".15" data-cuenta="${esc(toma.valor)}">${esc(toma.valor)}<span class="d-unidad">${esc(toma.unidad || "")}</span></div>
        ${toma.etiqueta ? `<div class="d-etq" data-a=".3">${esc(toma.etiqueta)}</div>` : ""}
        ${toma.barras ? `<div class="barras">${toma.barras.map((b, k) => `<div class="barra ${b.destacar ? "dest" : ""}" data-a="${0.45 + k * 0.15}"><div class="barra-fila"><span>${esc(b.etiqueta)}</span><span>${esc(b.texto ?? b.valor)}</span></div><div class="barra-pista"><div class="barra-lleno" data-barra="${b.valor / Math.max(...toma.barras.map((x) => x.valor))}" data-d="${0.45 + k * 0.15}"></div></div></div>`).join("")}</div>` : ""}
      </div>`;
    }
    if (toma.tipo === "velocimetro") {
      const max = toma.maximo || Math.ceil((toma.valor * 1.25) / 20) * 20;
      let marcas = "";
      const paso = [10, 20, 25, 40, 50, 100, 200].find((x) => max / x <= 12) || 50, nM = Math.round(max / paso);
      for (let k = 0; k <= nM; k++) {
        const a = (-225 + (k / nM) * 270) * Math.PI / 180, x1 = 100 + Math.cos(a) * 80, y1 = 100 + Math.sin(a) * 80, x2 = 100 + Math.cos(a) * 70, y2 = 100 + Math.sin(a) * 70;
        const xt = 100 + Math.cos(a) * 58, yt = 100 + Math.sin(a) * 58;
        marcas += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5d6066" stroke-width="1.6"/><text x="${xt}" y="${yt + 3}" font-size="8" text-anchor="middle" fill="#6d7075" font-family="Inter" font-weight="300">${k * paso}</text>`;
        if (k < nM) for (let m = 1; m < 5; m++) { const b = (-225 + ((k + m / 5) / nM) * 270) * Math.PI / 180; marcas += `<line x1="${100 + Math.cos(b) * 80}" y1="${100 + Math.sin(b) * 80}" x2="${100 + Math.cos(b) * 75}" y2="${100 + Math.sin(b) * 75}" stroke="#9a9da2" stroke-width=".8"/>`; }
      }
      html += `<div class="centro vel" style="top:${vertical ? 27 : 24}%" data-a=".1"><svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="92" fill="#1d1f23"/><circle cx="100" cy="100" r="88" fill="#f4f5f6"/>
        <path d="M ${100 + Math.cos(-225 * Math.PI / 180) * 84} ${100 + Math.sin(-225 * Math.PI / 180) * 84} A 84 84 0 1 1 ${100 + Math.cos(45 * Math.PI / 180) * 84} ${100 + Math.sin(45 * Math.PI / 180) * 84}" fill="none" stroke="#e1e3e6" stroke-width="5"/>
        <path class="vel-arco" fill="none" stroke="#c8202a" stroke-width="5" stroke-linecap="round"/>
        ${marcas}
        <g class="vel-aguja"><line x1="100" y1="100" x2="100" y2="30" stroke="#c8202a" stroke-width="2.4" stroke-linecap="round"/></g>
        <circle cx="100" cy="100" r="7" fill="#1d1f23"/>
        <text class="vel-num" x="100" y="146" font-size="22" text-anchor="middle" fill="#2f3135" font-family="Inter" font-weight="200">0</text>
        <text x="100" y="160" font-size="7" text-anchor="middle" fill="#7b7e83" font-family="Inter" letter-spacing="2">${esc((toma.unidad || "km/h").toUpperCase())}</text>
      </svg></div>`;
      toma._max = max;
    }
    if (toma.tipo === "produccion") {
      const grupos = toma.grupos || [{ cantidad: toma.cantidad, etiqueta: toma.etiqueta || "unidades" }];
      const porIcono = toma.porIcono || Math.max(1, Math.ceil(grupos.reduce((s, g) => s + g.cantidad, 0) / (vertical ? 80 : 60)));
      const cols = vertical ? 10 : 15;
      html += `<div class="centro" style="top:${vertical ? 27 : 26}%">`;
      grupos.forEach((g, k) => {
        const n = Math.max(1, Math.round(g.cantidad / porIcono));
        html += `<div class="prod-num" data-a="${0.1 + k * 0.5}" data-contar="${g.cantidad}" data-d="${0.1 + k * 0.5}">${g.prefijo || ""}0</div><div class="prod-etq" data-a="${0.2 + k * 0.5}">${esc(g.etiqueta)}</div>
          <div class="rejilla" style="grid-template-columns:repeat(${Math.min(cols, n)},auto)">${Array.from({ length: n }, (_, j) => `<span data-icono="${(0.2 + k * 0.5) + (j / n) * 1.4}" style="${g.color ? "color:" + g.color : ""}">${ICONO}</span>`).join("")}</div>`;
      });
      if (porIcono > 1) html += `<div class="prod-etq" style="margin-top:calc(var(--u)*3);letter-spacing:.15em;opacity:.7" data-a=".6">cada icono = ${porIcono} coches</div>`;
      html += `</div>`;
    }
    if (toma.tipo === "foto") {
      const ancho = vertical ? 82 : 52, alto = ancho / (toma.proporcion || 1.5);
      const src = toma.foto ? ep.base + toma.foto : null;
      html += `<div class="centro" style="top:${vertical ? 27 : 24}%" data-a=".05"><div class="foto-marco"><div class="foto-vent" style="width:calc(var(--u)*${ancho});height:calc(var(--u)*${alto})">
        ${src ? `<img data-ken="1" class="${toma.filtro === "archivo" ? "img-archivo" : ""}" src="${esc(src)}">` : ""}<div class="foto-falta" style="display:${src ? "none" : "flex"}">Falta la foto<br>${esc(toma.fotoFalta || "(pon \"foto\": \"fotos/archivo.jpg\")")}</div></div></div>
        ${toma.pie ? `<div class="foto-pie" data-a=".35">${esc(toma.pie)}</div>` : ""}</div>`;
      if (src) imagenes.push({ i, src });
    }
    if (toma.ficha) {
      html += `<div class="ficha" data-a=".25">${toma.ficha.titulo ? `<h3>${esc(toma.ficha.titulo)}</h3>` : ""}${toma.ficha.filas.map((f, k) => `<div class="ficha-fila" data-a="${0.45 + k * 0.22}"><span>${esc(f[0])}</span><span>${esc(f[1])}</span></div>`).join("")}</div>`;
    }
    if (toma.tipo === "comparar" && toma.etiquetas) {
      html += toma.etiquetas.map((e, k) => `<div class="etq-coche ${e.destacar ? "dest" : ""}" data-lado="${k}" data-a="${0.3 + k * 0.35}"><div class="a">${esc(e.arriba || "")}</div><div class="v">${esc(e.valor || "")}</div></div>`).join("");
    }
    if (toma.tipo === "cierre") {
      html += `<div class="centro" style="top:${vertical ? 12 : 9}%"><div class="cierre-marca" data-a=".1">${esc(toma.marca || ep.marca || "")}</div><div class="cierre-linea" data-a=".3"></div><div class="cierre-txt" data-a=".5">${esc(toma.lema || "")}</div></div>`;
    }
    html += `<div class="viñeta"></div><div class="fundido"></div>`;
    el.innerHTML = html;
    raiz.appendChild(el);
    const reales = [...el.querySelectorAll("[data-real]")].map((e, k) => { const n = toma.fotos.length, f = toma.fotos[k]; const img = e.querySelector("img"); imagenes.push({ i, src: img.src, img }); return { e, img, f, a: (f.en?.[0] ?? k / n) * toma.duracion, b: (f.en?.[1] ?? (k + 1) / n) * toma.duracion, vent: e.querySelector(".real-vent"), luz: e.querySelector(".real-luz"), pie: e.querySelector(".real-pie"), cred: e.querySelector(".real-cred") }; });
    return { reales, golpes: [...el.querySelectorAll("[data-golpe]")], cifra: el.querySelector("[data-cifra]"), el, tono, lineas: [...el.querySelectorAll("[data-linea]")], eje: el.querySelector("[data-eje]"), anim: [...el.querySelectorAll("[data-a]")], barras: [...el.querySelectorAll("[data-barra]")], iconos: [...el.querySelectorAll("[data-icono]")], contar: [...el.querySelectorAll("[data-contar]")], ken: el.querySelector("[data-ken]"), fundido: el.querySelector(".fundido"), etqs: [...el.querySelectorAll("[data-lado]")], vel: el.querySelector(".vel svg") };
  });

  const grano = document.createElement("div"); grano.className = "grano"; raiz.appendChild(grano);
  if (ep.grano != null) grano.style.opacity = ep.grano;
  // subtítulos
  const sub = document.createElement("div"); raiz.appendChild(sub);
  const modo = ep.subtitulos || (vertical && !taller ? "palabra" : "frase");
  sub.className = modo === "frase" ? "sub-frase" : "sub-palabra";
  const palabras = ep.palabras || [];
  // frases de hasta 6 palabras sin cruzar de una toma a otra
  const frases = []; let actual = null;
  palabras.forEach((p, k) => {
    if (!actual || actual.toma !== p.toma || actual.idx.length >= (vertical ? (dib ? 3 : 4) : 7) || /[.!?]$/.test(palabras[k - 1]?.w || "")) { actual = { toma: p.toma, idx: [] }; frases.push(actual); }
    actual.idx.push(k); p.frase = frases.length - 1;
  });

  const listo = Promise.all(imagenes.map(({ i, src, img: suya }) => new Promise((ok) => {
    const img = suya || capas[i].el.querySelector("img");
    const fin = () => ok();
    img.onload = fin; img.onerror = () => { if (suya) { console.error("No abrió la foto " + src); return fin(); } img.remove(); capas[i].el.querySelector(".foto-falta").style.display = "flex"; fin(); };
    if (img.complete) fin();
  })));

  let visible = -1;
  function actualizar(toma, tl, t, { proyectar, info }) {
    const idx = ep.tomas.indexOf(toma);
    if (idx !== visible) { if (visible >= 0) capas[visible].el.style.display = "none"; capas[idx].el.style.display = "block"; visible = idx; }
    const c = capas[idx];
    for (const a of c.anim) { const d = parseFloat(a.dataset.a), k = salida((tl - d) / 0.45); a.style.opacity = k; a.style.transform = `translateY(${(1 - k) * u * 2}px)`; }
    for (const x of c.reales) {
      const ve = tl >= x.a - 1e-6 && (tl < x.b || x.b >= toma.duracion - 0.01);
      x.e.style.display = ve ? "block" : "none"; if (!ve) continue;
      const q = tl - x.a, k = q / Math.max(0.1, x.b - x.a), en = 1 - Math.pow(1 - Math.min(1, q / 0.38), 4);
      // entra barriendo de un lado, y luego el paneo recorre el coche
      const lado = x.f.lado === "izq" ? -1 : 1;
      x.e.style.clipPath = x.a > 0.01 || !toma.entrada ? (lado > 0 ? `inset(0 0 0 ${(1 - en) * 100}%)` : `inset(0 ${(1 - en) * 100}% 0 0)`) : "none";
      const vw = W, vh = x.vent.clientHeight, iw = x.img.naturalWidth || 3, ih = x.img.naturalHeight || 2;
      const z = (x.f.z?.[0] ?? 1.0) + ((x.f.z?.[1] ?? 1.1) - (x.f.z?.[0] ?? 1.0)) * k + 0.12 * (1 - en), esc0 = Math.max(vw / iw, vh / ih) * z;
      const de = x.f.de || [0.4, 0.5], a = x.f.a || [0.6, 0.5], m = k * 0.75 + suave(k) * 0.25;
      let fx = de[0] + (a[0] - de[0]) * m, fy = de[1] + (a[1] - de[1]) * m; // punto de la foto que queda al centro
      const mx = vw / 2 / (iw * esc0), my = vh / 2 / (ih * esc0); fx = Math.min(1 - mx, Math.max(mx, fx)); fy = Math.min(1 - my, Math.max(my, fy));
      x.img.style.transform = `scale(${esc0}) translate(${-fx * iw}px, ${-fy * ih}px)`;
      x.luz.style.transform = `translateX(${-110 + 260 * suave((q - 0.15) / 0.9)}%)`;
      if (x.pie) { const kp = salida((q - 0.25) / 0.5); x.pie.style.opacity = kp; x.pie.style.transform = `translateX(${(1 - kp) * -u * 5}px)`; }
    }
    for (const g of c.golpes) { const q = (tl - parseFloat(g.dataset.golpe)) / 0.5, k = salida(q); g.style.opacity = Math.min(1, k * 1.6); g.style.transform = `translateY(${(1 - k) * u * 5}px) scale(${1.25 - 0.25 * k})`; g.style.transformOrigin = "left bottom"; const s = g.querySelector(".sello"); if (s) s.style.transform = `scaleX(${salida(q * 0.6)})`; }
    if (c.cifra) { const m = /^(\D*)([\d.]+)(.*)$/.exec(c.cifra.dataset.cifra), k = salida((tl - 0.15) / 1.1); if (m) { const dec = (m[2].split(".")[1] || "").length; c.cifra.textContent = m[1] + (parseFloat(m[2]) * k).toFixed(dec) + m[3]; } }
    for (const l of c.lineas) l.style.transform = `scaleX(${salida((tl - parseFloat(l.dataset.linea)) / 0.8)})`;
    if (c.eje) { const evs = c.el.querySelectorAll(".crono-ev"); const ult = evs[evs.length - 1]; const alto = ult ? ult.offsetTop : 0; c.eje.style.height = alto * salida((tl - 0.2) / Math.max(0.5, toma.duracion - 1.2)) + "px"; }
    { const r = (k) => { const x = Math.sin(Math.floor(t * 24) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; grano.style.transform = `translate(${(r(1) - 0.5) * 60}px, ${(r(2) - 0.5) * 60}px)`; }
    for (const b of c.barras) b.style.width = salida((tl - parseFloat(b.dataset.d) - 0.15) / 1.1) * parseFloat(b.dataset.barra) * 100 + "%";
    for (const s of c.iconos) s.style.opacity = tl >= parseFloat(s.dataset.icono) ? 1 : 0.08;
    for (const n of c.contar) { const k = salida((tl - parseFloat(n.dataset.d)) / 1.6), v = parseFloat(n.dataset.contar) * k; n.textContent = n.dataset.fmt ? toma._fmt(Number.isInteger(parseFloat(n.dataset.contar)) ? Math.round(v) : v.toFixed(1)) : Math.round(v).toLocaleString("es-MX"); }
    const trazo = c.el.querySelector("[data-trazo]"); if (trazo) { const k = suave((tl - 0.4) / Math.max(1, toma.duracion * 0.65)); trazo.style.strokeDashoffset = 1 - k; c.el.querySelector("[data-area]").style.opacity = 0.1 * k; }
    if (c.ken) { const k = tl / toma.duracion; c.ken.style.transform = `scale(${1.02 + k * 0.08}) translate(${(k - 0.5) * -1.5}%, ${(k - 0.5) * -0.8}%)`; }
    if (c.vel) {
      const k = suave((tl - 0.3) / Math.max(0.8, toma.duracion * 0.6)), v = toma.valor * k, frac = v / toma._max, ang = -225 + frac * 270;
      c.vel.querySelector(".vel-aguja").setAttribute("transform", `rotate(${ang + 90} 100 100)`);
      c.vel.querySelector(".vel-num").textContent = Math.round(v);
      const a0 = -225 * Math.PI / 180, a1 = ang * Math.PI / 180;
      c.vel.querySelector(".vel-arco").setAttribute("d", frac > 0.001 ? `M ${100 + Math.cos(a0) * 84} ${100 + Math.sin(a0) * 84} A 84 84 0 ${frac * 270 > 180 ? 1 : 0} 1 ${100 + Math.cos(a1) * 84} ${100 + Math.sin(a1) * 84}` : "");
    }
    if (c.etqs.length && proyectar && info) {
      c.etqs.forEach((e, k) => { if (info.puestos) { const q = proyectar(...info.puestos[k]); e.style.transform = "translate(0,-50%)"; e.style.textAlign = "left"; e.style.left = W * 0.065 + "px"; e.style.top = q.y - u * 1.6 + "px"; return; } if (info.columnas) { e.style.transform = "translate(-50%,0)"; e.style.textAlign = "center"; const n = c.etqs.length, q = info.columnas.map((v) => proyectar(...v)); e.style.left = W * (0.5 + (k - (n - 1) / 2) * 0.275) + "px"; e.style.top = Math.min(...q.map((v) => v.y)) - u * 12 + "px"; return; } const q = proyectar((k ? 1 : -1) * info.sep, info.alto, 0); e.style.left = Math.min(W * 0.8, Math.max(W * 0.2, q.x)) + "px"; e.style.top = Math.min(q.y - u * 4, H * (vertical ? 0.36 : 0.3)) + "px"; });
    }
    // fundidos de entrada y salida
    let f = 0, color = "#fff";
    if (toma.entrada) { f = Math.max(f, 1 - salida(tl / 0.4)); color = toma.entrada === "negro" ? "#000" : "#fff"; }
    if (toma.salida) { const r = toma.duracion - tl; const k = 1 - Math.min(1, r / 0.6); if (k > f) { f = k; color = toma.salida === "blanco" ? "#fff" : "#000"; } }
    c.fundido.style.opacity = f; c.fundido.style.background = color;

    // subtítulos
    let k = -1;
    for (let j = 0; j < palabras.length; j++) { if (palabras[j].t0 <= t) k = j; else break; }
    const p = palabras[k];
    const tonoSub = c.tono === "oscuro" ? "sub-oscuro" : "sub-claro";
    sub.classList.remove("sub-oscuro", "sub-claro"); sub.classList.add(tonoSub);
    if (!p || t > p.t1 + 0.35 || toma.sinSubtitulos) { sub.textContent = ""; return; }
    if (modo === "frase") {
      const fr = frases[p.frase];
      sub.innerHTML = fr.idx.map((j) => (j === k ? `<b>${esc(palabras[j].w)}</b>` : j > k && taller ? `<span>${esc(palabras[j].w)}</span>` : esc(palabras[j].w))).join(" ");
      sub.style.opacity = 1;
    } else {
      sub.textContent = p.w.replace(/[.,;:!?¿¡"“”]/g, "").toLowerCase();
      const a = salida((t - p.t0) / 0.12); sub.style.opacity = a; sub.style.transform = `translateY(${(1 - a) * u}px)`;
    }
  }

  return { actualizar, listo };
}
