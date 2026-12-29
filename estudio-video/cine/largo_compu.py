"""Render y armado del video largo del Giulia en una computadora con tarjeta gráfica (Windows, Mac o Linux).
   python en_tu_compu.py prueba  -> cinco cuadros de muestra en la carpeta prueba/
   python en_tu_compu.py todo    -> dibuja lo que falte (se puede cortar y repetir) y arma giulia-larga.mp4"""
import sys, os, json, shutil, subprocess, time, glob
B = os.path.dirname(os.path.abspath(__file__)); os.chdir(B); E = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1"); BIN = os.path.join(B, "bin"); os.makedirs(BIN, exist_ok=True); PY = [sys.executable, "-W", "ignore"]
if not shutil.which("ffmpeg"):
    import imageio_ffmpeg; f = os.path.join(BIN, "ffmpeg.exe" if os.name == "nt" else "ffmpeg")
    if not os.path.exists(f): shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(), f)
    E["PATH"] = BIN + os.pathsep + E["PATH"]
que = sys.argv[1] if len(sys.argv) > 1 else "prueba"; M = sys.argv[2] if len(sys.argv) > 2 else "160"; GPU = [] if "--cpu" in sys.argv else ["--gpu"]; ESC = sys.argv[sys.argv.index("--esc") + 1] if "--esc" in sys.argv else "1"; CU = json.load(open("datos/cuadros.json"))
F = {"salon": "salon", "epoca": "epoca", "empalmes": "empalme"}; donde = {t["id"]: f for f in F for t in (lambda G: G.get("escenas", G.get("tomas")))(json.load(open(f"episodios/{f}.json")))}; UT = [t["id"] for t in json.load(open("episodios/utileria.json"))["utileria"]]
def dibuja(t, salida, *ex):
    if t in UT: c = ["cine/archivo.py", "episodios/utileria.json", salida, "modelos", "escenarios"]
    else: f = donde[t]; c = [f"cine/{F[f]}.py", f"episodios/{f}.json", salida, "modelos"] + ([] if f == "salon" else ["escenarios"])
    return subprocess.run([*PY, *c, "--tomas", t, "--muestras", M, "--esc", ESC, *GPU, *ex], env=E, stdout=subprocess.DEVNULL if que == "todo" else None).returncode
def tarjeta():
    import bpy; p = bpy.context.preferences.addons["cycles"].preferences
    for q in ("OPTIX", "CUDA", "HIP", "METAL"):
        try: p.compute_device_type = q; p.get_devices(); d = [x.name for x in p.devices if x.type != "CPU"]
        except TypeError: continue
        if d: return f"{q}: {d}"
    return "NINGUNA (se usaría el procesador, no conviene)"
if que == "prueba":
    print("tarjeta:", tarjeta(), flush=True); shutil.rmtree("prueba", ignore_errors=True)
    for t, k in (("abre", 110), ("monza", 60), ("calle", 50), ("cuartel", 200), ("goodwood", CU["goodwood"] - 1)): a = time.time(); dibuja(t, "prueba", "--cuadros", str(k)); print(f"== {t}: {time.time() - a:.0f} s (incluye abrir la escena)", flush=True)
    sys.exit()
def falta():
    q = {t: n - len(glob.glob(f"datos/v3/{t}-????.png")) for t, n in CU.items()}; q.update({t: 1 for t in UT if len(glob.glob(f"datos/ut/{t}-?-????.png")) < 2 * len(set(range(0, json.load(open(f"datos/ut/{t}.json"))["cuadros"], 4)) | {json.load(open(f"datos/ut/{t}.json"))["cuadros"] - 1})} if os.path.isdir("datos/ut") and all(os.path.exists(f"datos/ut/{t}.json") for t in UT) else {t: 1 for t in UT}); return {t: n for t, n in q.items() if n > 0}
for vuelta in range(4):
    q = falta()
    if not q: break
    for k, t in enumerate(q): print(time.strftime("%H:%M"), f"vuelta {vuelta + 1}, escena {k + 1} de {len(q)}: {t}", flush=True); dibuja(t, "datos/ut" if t in UT else "datos/v3", *(["--paso", "4"] if t in UT else []))
if falta(): sys.exit(f"faltan cuadros: {falta()}; vuelve a correrlo")
L = json.loads(subprocess.run([*PY, "cine/largo.py", "datos/montaje.json", "datos", "datos/voz.wav", "x", "--lista", "--json"], capture_output=True, text=True, encoding="utf-8", errors="replace", env=E, check=True).stdout.splitlines()[-1]); N = L["fin"][-1]; n = 9; os.makedirs("partes", exist_ok=True); print(time.strftime("%H:%M"), "armando el video", flush=True)
subprocess.run([*PY, "cine/largo.py", "datos/montaje.json", "datos", "datos/voz.wav", "hoja.jpg", "--hoja", "7", "--paginas", "datos/pag"], env=E, check=True); P = []
for k in range(n):
    if os.path.exists(f"partes/{k}.ok"): continue
    P.append((k, subprocess.Popen([*PY, "cine/largo.py", "datos/montaje.json", "datos", "datos/voz.wav", f"partes/{k}.mp4", "--tramo", f"{N * k // n},{N * (k + 1) // n}", "--paginas", "datos/pag"], env=E)))
    if len(P) >= 3 or k == n - 1:
        for j, p in P:
            if p.wait(): sys.exit(f"falló la parte {j}")
            open(f"partes/{j}.ok", "w").close()
        P = []
for j, p in P:
    if p.wait(): sys.exit(f"falló la parte {j}")
    open(f"partes/{j}.ok", "w").close()
open("partes/l.txt", "w").write("".join(f"file '{k}.mp4'\n" for k in range(n))); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "partes/l.txt", "-i", "datos/mezcla.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "giulia-larga.mp4"], env=E, check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "giulia-larga.mp4", "-c:v", "libx264", "-preset", "medium", "-b:v", "480k", "-maxrate", "900k", "-bufsize", "2M", "-vf", "scale=1280:-2", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", "giulia-larga-celular.mp4"], env=E, check=True); shutil.rmtree("partes"); print("listo: giulia-larga.mp4 (el bueno) y giulia-larga-celular.mp4 (ligero, para mandar)")
