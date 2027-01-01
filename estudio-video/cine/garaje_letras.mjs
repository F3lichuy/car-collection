// Letreros y subtítulos de los garajes, con fondo transparente:  node cine/garaje_letras.mjs CARPETA [cuadro,cuadro…]
import { chromium } from "playwright"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const dir = path.resolve(process.argv[2]), J = JSON.parse(fs.readFileSync(dir + "/letras.json")), solo = process.argv[3]?.split(",").map(Number); fs.mkdirSync(dir + "/capas", { recursive: true });
const f = (n) => pathToFileURL(path.resolve("node_modules/@fontsource/" + n)).href;
const html = `<style>@font-face{font-family:I;font-weight:600;src:url(${f("inter/files/inter-latin-600-normal.woff2")})}@font-face{font-family:S;src:url(${f("instrument-serif/files/instrument-serif-latin-400-normal.woff2")})}@font-face{font-family:S;font-style:italic;src:url(${f("instrument-serif/files/instrument-serif-latin-400-italic.woff2")})}@font-face{font-family:J;src:url(${f("jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2")})}
*{margin:0}body{width:1080px;height:1920px;overflow:hidden;background:transparent;color:#f4f2ec;position:relative}
#sub{position:absolute;left:60px;right:60px;top:${J.alto || 1262}px;text-align:center;font:600 60px/1.25 I;letter-spacing:-.01em;text-shadow:0 2px 14px #000c}#sub b{font-weight:600;color:#8ccf5f}#sub i{font-style:normal;opacity:.62}
#som{position:absolute;inset:0 0 auto;height:640px;background:linear-gradient(#000d,#000a 45%,#0000)}#car{position:absolute;left:76px;top:170px;width:900px}#kic{font:32px J;letter-spacing:.14em;color:#8ccf5f;text-transform:uppercase}#nom{font:118px/.98 S;margin-top:18px;letter-spacing:-.01em}#nom em{color:#8ccf5f}
#ton{font:600 44px I;margin-top:30px;display:flex;align-items:center;gap:20px}#ton u{width:46px;height:46px;border-radius:50%;border:3px solid #f4f2ec}#gan{position:absolute;left:0;right:0;top:1390px}#fin{position:absolute;inset:0;text-align:center}#fin .p{position:absolute;left:0;right:0;top:300px;font:150px/1 S}#fin .p em{color:#8ccf5f}#fin .n{position:absolute;top:1130px;font:600 0px I}#fin .m{position:absolute;left:0;right:0;top:1560px;font:32px J;letter-spacing:.14em;color:#cfcdc6}</style>
<div id=som></div><div id=car><div id=kic></div><div id=nom></div><div id=ton></div></div><div id=sub></div><div id=fin><div class=p>¿<em>1, 2</em> o <em>3</em>?</div><div class=m>BESPOKE ICONS</div></div>`;
fs.writeFileSync(dir + "/letras.html", "<!doctype html><meta charset=utf-8>" + html);
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || (fs.existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined) }), lista = solo || [...Array(J.N).keys()]; let sig = 0;
await Promise.all([0, 1, 2].map(async () => {
  const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto(pathToFileURL(dir + "/letras.html").href); await p.evaluate(async () => { for (const x of ["600 60px I", "118px S", "italic 118px S", "32px J"]) await document.fonts.load(x); });
  while (sig < lista.length) {
    const i = lista[sig++], sal = `${dir}/capas/${String(i).padStart(5, "0")}.png`; if (!solo && fs.existsSync(sal)) continue;
    await p.evaluate(({ t, letras, subs }) => {
      const $ = (q) => document.getElementById(q), s1 = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
      const c = letras.find((x) => x.tipo === "coche" && t >= x.a && t < x.z), f = letras.find((x) => x.tipo === "final" && t >= x.a);
      $("som").style.opacity = $("car").style.opacity = c ? s1((t - c.a - 0.05) / 0.3) * s1((c.z - t) / 0.12) : 0;
      if (c) { $("car").style.transform = `translateY(${(1 - s1((t - c.a) / 0.45)) * 26}px)`; $("kic").textContent = `Garaje ${c.g} · ${c.pais} · ${c.anio}`; const w = c.nombre.split(" "), k = w[0] === "Alfa" ? 2 : 1; $("nom").innerHTML = w.slice(0, k).join(" ") + "<br><em>" + w.slice(k).join(" ") + "</em>"; $("ton").innerHTML = c.tono ? `<u style="background:${c.color}"></u>${c.tono}` : ""; }
      $("fin").style.opacity = f ? s1((t - f.a) / 0.35) : 0; if (f) $("fin").style.transform = `scale(${0.94 + 0.06 * s1((t - f.a) / 0.5)})`;
      const n = subs.findIndex((g, k) => t >= g[0][1] - 0.05 && t < Math.min(g.at(-1)[2] + 0.35, subs[k + 1] ? subs[k + 1][0][1] - 0.05 : 1e9));
      $("sub").innerHTML = n < 0 ? "" : subs[n].map(([w, a, z], k, g) => (t < a - 0.03 ? `<i>${w}</i>` : t < (g[k + 1] ? g[k + 1][1] - 0.03 : z) ? `<b>${w}</b>` : w)).join(" ");
    }, { t: i / J.fps, letras: J.letras, subs: J.subs });
    await p.screenshot({ path: sal, omitBackground: true });
  }
}));
await nav.close(); console.log("capas:", lista.length);
