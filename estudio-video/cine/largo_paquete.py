"""Prepara el paquete para renderizar y armar el video largo en una computadora con tarjeta gráfica.
   python cine/largo_paquete.py MONTAJE.json VOZ.wav CARPETA_MEZCLA(letras/, mezcla.wav) PAGINAS MODELOS SALIDA
   Cada escena 3D recibe exactamente los cuadros que dura en el video: así ninguno se inventa a partir de sus vecinos."""
import sys, os, json, shutil, subprocess, re
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); mo, voz, mez, pag, mods, sal = sys.argv[1:7]; D = sal + "/datos"; L = json.loads(subprocess.run([sys.executable, "-W", "ignore", B + "/cine/largo.py", mo, "x", voz, "x", "--lista", "--json"], capture_output=True, text=True, check=True).stdout.splitlines()[-1]); ini, fin = L["ini"], L["fin"]
M = json.load(open(mo)); T = M["tomas"]; [os.makedirs(f"{sal}/{q}", exist_ok=True) for q in ("cine", "episodios/calcas", "escenarios", "modelos", "datos/media")]; cu = {}; rit = {}
for t, a, b in zip(T, ini, fin):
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
    G = json.load(open(f"{B}/episodios/giulia-larga-{f}.json"))
    if k:
        G[k] = [t for t in G[k] if t["id"] in cu]
        for t in G[k]:
            n = cu[t["id"]]
            if "pela" in t: t["pela"] = [round(q * n / t["cuadros"]) for q in t["pela"]]
            t["cuadros"] = n; usa.add(t["id"])
    if "fuente" in G: G["fuente"] = "modelos/letrero.ttf"
    json.dump(G, open(f"{sal}/episodios/{f}.json", "w"), indent=1)
assert usa == set(cu), set(cu) - usa
for f in ("utileria", "piezas", "epoca", "salon", "empalme", "archivo", "lienzo", "largo"): shutil.copy(f"{B}/cine/{f}.py", sal + "/cine")
shutil.copy(B + "/cine/largo_compu.py", sal + "/en_tu_compu.py"); [shutil.copy(f"{B}/episodios/calcas/{f}", sal + "/episodios/calcas") for f in os.listdir(B + "/episodios/calcas") if f.endswith(".json")]
codigo = "".join(open(f"{B}/cine/{f}.py").read() for f in ("epoca", "empalme", "salon")); [shutil.copy(f"{B}/escenarios/{f}", sal + "/escenarios") for f in os.listdir(B + "/escenarios") if os.path.isfile(f"{B}/escenarios/{f}") and re.search(rf'["/]{re.escape(f.rsplit(".", 1)[0])}["./]', codigo)]
[shutil.copy(f"{mods}/{f}", sal + "/modelos") for f in ("dibujo.png", "emblema.png", "emblema-r.png", "fiat500.glb", "mini.glb", "giulia-corregido.blend", "letrero.ttf")]
json.dump(cu, open(D + "/cuadros.json", "w")); print("cuadros 3D:", sum(cu.values()), cu); print("total", fin[-1] / M["fps"], "s")
