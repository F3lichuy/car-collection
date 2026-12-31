"""Prepara el paquete para renderizar y armar el video largo en una computadora con tarjeta gráfica.
   python cine/largo_paquete.py MONTAJE.json VOZ.wav CARPETA_MEZCLA(letras/, mezcla.wav) PAGINAS MODELOS SALIDA
   Cada escena 3D recibe exactamente los cuadros que dura en el video: así ninguno se inventa a partir de sus vecinos."""
import sys, os, json, shutil, subprocess, re
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); mo, voz, mez, pag, mods, sal = sys.argv[1:7]; D = sal + "/datos"; L = json.loads(subprocess.run([sys.executable, "-W", "ignore", B + "/cine/largo.py", mo, "x", voz, "x", "--lista", "--json"], capture_output=True, text=True, check=True).stdout.splitlines()[-1]); ini, fin = L["ini"], L["fin"]
M = json.load(open(mo)); PRE = os.path.basename(mo).replace("-montaje.json", ""); T = M["tomas"]; [os.makedirs(f"{sal}/{q}", exist_ok=True) for q in ("cine", "episodios/calcas", "escenarios", "modelos", "datos/media")]; cu = {}; rit = {}
for t, a, b in zip(T, ini, fin):
    t = t.get("c", t)  # lo nuestro también puede verse dentro de una tele o un proyector
    if t["t"] == "3d": k = t["d"].split("/")[-1]; r0 = cu.get(k, 0); cu[k] = r0 + b - a; t["r"] = [r0, r0 + b - a - 1]
nom = {}
def trae(c, dur):
    if c["t"] == "video":
        k = f"c{len(nom):02d}.mp4"; nom[k] = 1; r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(c["s"]), "-t", str(dur * c.get("v", 1) + .8), "-i", c["f"], *([] if c.get("son") else ["-an"]), "-c:v", "libx264", "-crf", "12", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", f"{D}/media/{k}"]); assert r.returncode == 0; c["f"], c["s"] = "datos/media/" + k, 0
    elif c.get("f"): k = re.sub(r"[^\w.]", "-", "-".join(c["f"].split("/")[-2:])); shutil.copy(c["f"], f"{D}/media/{k}"); c["f"] = "datos/media/" + k
for t, a, b in zip(T, ini, fin): trae(t.get("c", t), (b - a) / M["fps"])
M["canciones"] = []; json.dump(M, open(D + "/montaje.json", "w"), ensure_ascii=False, indent=1); shutil.copy(voz + ".tramos.json", D + "/voz.wav.tramos.json"); shutil.copy(mez + "/mezcla.wav", D); [shutil.copytree(q, f"{D}/{n}", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.html", "m")) for q, n in ((mez + "/letras", "letras"), (pag, "pag"))]
usa = set()
for f, k in (("epoca", "escenas"), ("salon", "tomas"), ("empalmes", "escenas"), ("utileria", None)):
    G = json.load(open(f"{B}/episodios/{PRE}-{f}.json"))
    if k:
        G[k] = [t for t in G[k] if t["id"] in cu]
        for t in G[k]:
            n = cu[t["id"]]
            for z in ("pela", "cae", "flash", "prende"):
                if z in t: q = t[z]; t[z] = [round(e * n / t["cuadros"]) for e in q] if isinstance(q, list) else round(q * n / t["cuadros"])
            if t.get("tipo") in ("salon", "fantasma", "aire", "webers"):  # los movimientos del Miura también se estiran a lo que dura la toma
                e = n / t["cuadros"]; [t.__setitem__(z, [round(q * e) if i < 2 else q for i, q in enumerate(t[z])]) for z in ("abre", "gira", "cuando") if z in t]; [t.__setitem__(z, max(1, round(t[z] * e)) if t[z] > 0 else t[z]) for z in ("fuego", "desde") if z in t]
            q_ = {"plataforma": {"sube": (0, 1), "baja": (0, 1), "pasa": (0, 1)}, "capas": {"abre": (0, 1)}, "tacometro": {"sube": (0, 1)}, "balanza": {"sube": (0, 1)}, "cajuela": {"abre": (2, 3), "sube": (0, 1)}, "veinte": {"cuando": (0, 1)}}.get(t.get("tipo"), {}) if PRE.startswith("alfa155") else {}  # y los del 155
            for z, I_ in q_.items():
                if z in t: t[z] = [round(v * n / t["cuadros"]) if i in I_ else v for i, v in enumerate(t[z])]
            t["cuadros"] = n; usa.add(t["id"])
    if "fuente" in G: G["fuente"] = "modelos/letrero.ttf"
    json.dump(G, open(f"{sal}/episodios/{f}.json", "w"), indent=1)
assert usa == set(cu), set(cu) - usa
for f in ("utileria", "piezas", "propias", "replica", "fabrica", "miura", "alfa155", "epoca", "salon", "empalme", "archivo", "lienzo", "largo"): shutil.copy(f"{B}/cine/{f}.py", sal + "/cine")
shutil.copy(B + "/cine/largo_compu.py", sal + "/en_tu_compu.py"); shutil.copy(B + "/CLAUDE.md", sal); shutil.copy(B + "/cine/hacer_render.bat", sal + "/HACER RENDER.bat"); [shutil.copy(f"{B}/episodios/calcas/{f}", sal + "/episodios/calcas") for f in os.listdir(B + "/episodios/calcas") if f.endswith(".json")]
codigo = "".join(open(f"{B}/cine/{f}.py").read() for f in ("epoca", "propias", "replica", "fabrica", "miura", "alfa155", "empalme", "salon")); [shutil.copy(f"{B}/escenarios/{f}", sal + "/escenarios") for f in os.listdir(B + "/escenarios") if os.path.isfile(f"{B}/escenarios/{f}") and re.search(rf'["/]{re.escape(f.rsplit(".", 1)[0])}["./]', codigo)]
[shutil.copy(f"{mods}/{f}", sal + "/modelos") for f in ("dibujo.png", "emblema.png", "emblema-r.png", "fiat500.glb", "mini.glb", "giulia-corregido.blend", "letrero.ttf", *(("mustang.blend", "sedan.blend", "camara.glb") if "prensa" in cu or "transam" in cu else ()), *(("dibujo-miura.png", "miura.blend", "miura-sv.blend", "miura-svj.blend", "miura-jota.blend", "espada.blend", "gt400.blend", "gente.blend", "countach.blend") if PRE == "miura" else ()), *(("a155.blend", "a155dtm0.blend", "a155dtm7.blend", "a155dtm8.blend", "tempra.blend", "delta.blend", "m190-12.blend", "m190-2.blend", "gente.blend") if PRE == "alfa155" else ()))]
for q in {t["foto"] for t in json.load(open(f"{sal}/episodios/epoca.json"))["escenas"] if t.get("tipo") == "replica"}: shutil.copytree(f"{mods}/replicas/{q}", f"{sal}/modelos/replicas/{q}", dirs_exist_ok=True, ignore=shutil.ignore_patterns("tapado.jpg"))
json.dump(cu, open(D + "/cuadros.json", "w")); print("cuadros 3D:", sum(cu.values()), cu); print("total", fin[-1] / M["fps"], "s")
