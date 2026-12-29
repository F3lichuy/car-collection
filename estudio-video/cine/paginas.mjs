// Dobles páginas de la revista Bespoke Icons para cine/archivo.py:  node cine/paginas.mjs PAGINAS.json CARPETA_FOTOS SALIDA
// Cada página trae {id, izq, der} en HTML; <mark> es lo que se subraya con marcador mientras se narra (sale aparte, con sus posiciones).
import { chromium } from "playwright"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [arch, fotos, sal] = process.argv.slice(2).map((x) => path.resolve(x)), J = JSON.parse(fs.readFileSync(arch)); fs.mkdirSync(sal, { recursive: true });
const f = (n) => pathToFileURL(path.resolve("node_modules/@fontsource/" + n)).href, W = 2720, H = 1800;
const css = `@font-face{font-family:I;font-weight:600;src:url(${f("inter/files/inter-latin-600-normal.woff2")})}@font-face{font-family:S;src:url(${f("instrument-serif/files/instrument-serif-latin-400-normal.woff2")})}@font-face{font-family:S;font-style:italic;src:url(${f("instrument-serif/files/instrument-serif-latin-400-italic.woff2")})}
*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:#f1e9d8;color:#1c1714;font-family:S;display:flex}.p{width:50%;height:100%;padding:110px 120px 90px;position:relative;display:flex;flex-direction:column;gap:34px;overflow:hidden}.p.sin{padding:0}
.cab{display:flex;justify-content:space-between;font:600 25px I;letter-spacing:.2em;text-transform:uppercase;border-bottom:4px solid;padding-bottom:16px}h1{font:400 176px/.94 S;letter-spacing:-.02em}h2{font:italic 400 76px/1.12 S;color:#8d1c16}p{font:400 66px/1.32 S}.q{font:italic 400 122px/1.12 S}.q.g{font-size:150px}.f{font:600 25px/1.4 I;color:#6d6154}
img{width:100%;object-fit:cover;display:block;filter:sepia(.12) contrast(.96)}.lle{flex:1;min-height:0}.col{columns:2;column-gap:50px}.pie{margin-top:auto}mark{background:none;color:inherit}table{width:100%;border-collapse:collapse;font:400 66px/1 S}td{padding:34px 0;border-bottom:2px solid #1c171455}td:last-child{text-align:right}tr.a td{color:#8d1c16}b{font-weight:400;color:#8d1c16}`;
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined) }), p = await nav.newPage({ viewport: { width: W, height: H } }), pos = {};
for (const x of J.paginas) {
  const h = `${sal}/${x.id}.html`, cab = (a, b) => `<div class=cab><span>${a}</span><span>${b}</span></div>`;
  fs.writeFileSync(h, `<!doctype html><meta charset=utf-8><style>${css}</style>` + [x.izq, x.der].map((t, i) => `<div class="p ${t.startsWith("<img") ? "sin" : ""}">${t.startsWith("<img") ? "" : cab(...(i ? [x.tema, "Bespoke Icons"] : ["Bespoke Icons", x.tema]))}${t.replaceAll("FOTOS", pathToFileURL(fotos).href)}</div>`).join(""));
  await p.goto(pathToFileURL(h).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
  const r = await p.evaluate(() => { const o = [...document.querySelectorAll("mark")].map((m) => [...m.getClientRects()].map((q) => [q.x, q.y, q.width, q.height])); const des = [...document.querySelectorAll(".p")].map((q) => q.scrollHeight - q.clientHeight); return { o, des, rotas: [...document.images].filter((i) => !i.naturalWidth).length }; });
  pos[x.id] = r.o; if (r.des.some((d) => d > 2) || r.rotas) console.log("OJO", x.id, r.des, r.rotas); await p.screenshot({ path: `${sal}/${x.id}.png` });
}
fs.writeFileSync(`${sal}/marcas.json`, JSON.stringify(pos)); await nav.close(); console.log("páginas:", J.paginas.length);
