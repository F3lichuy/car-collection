"""Render y armado del video largo en una computadora con tarjeta gráfica (Windows, Mac o Linux).
   python en_tu_compu.py prueba  -> cuadros de muestra en la carpeta prueba/ y cuánto tardaría todo
   python en_tu_compu.py borrador -> el video completo en baja calidad (carpeta borrador/), para revisar
   python en_tu_compu.py todo    -> dibuja lo que falte (se puede cortar y repetir) y arma NOMBRE.mp4 (lo dice datos/montaje.json)"""
import sys, os, json, shutil, subprocess, time, glob
B = os.path.dirname(os.path.abspath(__file__)); os.chdir(B); E = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1", UMBRAL=os.environ.get("UMBRAL", ".04")); BIN = os.path.join(B, "bin"); os.makedirs(BIN, exist_ok=True); PY = [sys.executable, "-W", "ignore"]
if not shutil.which("ffmpeg"):
    import imageio_ffmpeg; f = os.path.join(BIN, "ffmpeg.exe" if os.name == "nt" else "ffmpeg")
    if not os.path.exists(f): shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(), f)
    E["PATH"] = BIN + os.pathsep + E["PATH"]
que = sys.argv[1] if len(sys.argv) > 1 else "prueba"; M = sys.argv[2] if len(sys.argv) > 2 else "64"; BO = que == "borrador"; M = "24" if BO and len(sys.argv) < 3 else M; C = "borrador" if BO else "datos"; RAP = ("monza", "campeon", "goodwood", "curva", "autodelta", "monza_b", "transam", "mustangs", "solo", "campeon2", "rueda", "rueda_b", "costa", "tarde", "fuga", "persecucion", "rodaje", "peralte", "motor1", "bujias", "pistones", "robo", "quinientos", "letras", "llegada", "aire", "aire2", "alpes", "tunel", "obra", "obra2", "doce", "fuego", "gotas", "gira", "abre", "cierra", "noche2", "capas", "tacometro", "cajuela1", "cajuela2", "pasa", "podio", "rep-press", "rep-proto", "rep-larini"); MUY = ("llanta", "seis", "ring1", "ring2", "ring3", "ring4", "ring5", "zolder1", "zolder2", "zolder3", "zolder4", "siete", "rally", "calle", "bosque35", "bosque35b"); paso = lambda t: 2 if BO and t in MUY and t not in ("llanta", "ring3") else 1 if t in ("llanta", "ring3") else (8 if BO else 4) if t in UT else (3 if t in RAP else 6) if BO else 1; GPU = [] if "--cpu" in sys.argv else ["--gpu"]; ESC = sys.argv[sys.argv.index("--esc") + 1] if "--esc" in sys.argv else ".5" if BO else "1"; CU = json.load(open("datos/cuadros.json"))
F = {"salon": "salon", "epoca": "epoca", "empalmes": "empalme"}; donde = {t["id"]: f for f in F for t in (lambda G: G.get("escenas", G.get("tomas")))(json.load(open(f"episodios/{f}.json")))}; UT = [t["id"] for t in json.load(open("episodios/utileria.json"))["utileria"]]
def dibuja(t, salida, *ex):
    if t in UT: c = ["cine/archivo.py", "episodios/utileria.json", salida, "modelos", "escenarios"]
    else: f = donde[t]; c = [f"cine/{F[f]}.py", f"episodios/{f}.json", salida, "modelos"] + ([] if f == "salon" else ["escenarios"])
    return subprocess.run([*PY, *c, "--tomas", t, "--muestras", M, "--esc", ESC, *GPU, *ex], env=E, stdout=subprocess.DEVNULL, stderr=open("registro.txt", "a")).returncode
def tarjeta():
    import bpy; p = bpy.context.preferences.addons["cycles"].preferences
    for q in ("OPTIX", "CUDA", "HIP", "METAL"):
        try: p.compute_device_type = q; p.get_devices(); d = [x.name for x in p.devices if x.type != "CPU"]
        except TypeError: continue
        if d: return f"{q}: {d}"
    return "NINGUNA (se usaría el procesador, no conviene)"
if que == "prueba":
    tj = tarjeta(); print("tarjeta:", tj, flush=True); "NINGUNA" in tj and GPU and sys.exit("no veo la tarjeta gráfica; actualiza el controlador de NVIDIA"); shutil.rmtree("prueba", ignore_errors=True)
    ts = []
    for t in ("abre", "transam", "llegada", "peralte", "calle"):
        if t not in CU: continue
        k = CU[t] // 2; a = time.time(); mal = dibuja(t, "prueba", "--cuadros", f"{k},{k + 1},{k + 2}"); f = sorted(glob.glob(f"prueba/{t}-????.png"), key=os.path.getmtime)
        if mal or len(f) < 3: sys.exit(f"falló {t}: mira registro.txt")
        g = (os.path.getmtime(f[-1]) - os.path.getmtime(f[0])) / 2; ts.append(g); print(f"== {t}: {time.time() - a:.0f} s en total, {g:.1f} s por cuadro", flush=True)
    n = sum(CU.values()) + 630; print(f"todo el video: {n} cuadros, unas {(n * sum(ts) / len(ts) + 60 * 50) / 3600:.1f} horas; libres en el disco: {shutil.disk_usage(B).free / 1e9:.0f} GB (conviene tener 25)")
    sys.exit()
if BO: os.makedirs(C, exist_ok=True); shutil.copytree("datos/letras", C + "/letras", dirs_exist_ok=True); shutil.copy("datos/mezcla.wav", C)
if os.name == "nt": import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)  # que Windows no se duerma mientras dibuja
def falta():
    q = {}
    for t in list(CU) + UT:
        n = CU[t] if t in CU else next(u["cuadros"] for u in json.load(open("episodios/utileria.json"))["utileria"] if u["id"] == t); d = len(set(range(0, n, paso(t))) | {n - 1}); h = len(glob.glob(f"{C}/v3/{t}-????.png")) if t in CU else (len(glob.glob(f"{C}/ut/{t}-?-????.png")) // 2 if os.path.exists(f"{C}/ut/{t}.json") else 0)
        if h < d: q[t] = d - h
    return q
def enfria():  # las laptops se calientan: si la tarjeta pasa de 84 grados, espera a que baje a 70 antes de la siguiente escena
    for i in range(20):
        try: g = int(subprocess.run(["nvidia-smi", "--query-gpu=temperature.gpu", "--format=csv,noheader"], capture_output=True, text=True, timeout=20).stdout.split()[0])
        except (OSError, ValueError, IndexError, subprocess.TimeoutExpired): return
        if g < (84 if i == 0 else 71): return
        print(f"tarjeta a {g} grados, la dejo descansar", flush=True); time.sleep(30)
for vuelta in range(4):
    q = falta()
    if not q: break
    for k, t in enumerate(q): print(time.strftime("%H:%M"), f"vuelta {vuelta + 1}, escena {k + 1} de {len(q)}: {t}", flush=True); enfria(); dibuja(t, C + ("/ut" if t in UT else "/v3"), "--paso", str(paso(t)))
if falta(): sys.exit(f"faltan cuadros: {falta()}; vuelve a correrlo")
L = json.loads(subprocess.run([*PY, "cine/largo.py", "datos/montaje.json", C, "datos/voz.wav", "x", "--lista", "--json"], capture_output=True, text=True, encoding="utf-8", errors="replace", env=E, check=True).stdout.splitlines()[-1]); N = L["fin"][-1]; n = 9; PA = "partes-" + C; NO = json.load(open("datos/montaje.json", encoding="utf-8")).get("nombre", "giulia-larga"); SA = NO + ("-borrador.mp4" if BO else ".mp4"); os.makedirs(PA, exist_ok=True); print(time.strftime("%H:%M"), "armando el video", flush=True)
subprocess.run([*PY, "cine/largo.py", "datos/montaje.json", C, "datos/voz.wav", C + "-hoja.jpg", "--hoja", "7", "--paginas", "datos/pag"], env=E, check=True); P = []
for k in range(n):
    if os.path.exists(f"{PA}/{k}.ok"): continue
    P.append((k, subprocess.Popen([*PY, "cine/largo.py", "datos/montaje.json", C, "datos/voz.wav", f"{PA}/{k}.mp4", "--tramo", f"{N * k // n},{N * (k + 1) // n}", "--paginas", "datos/pag"], env=E)))
    if len(P) >= (os.cpu_count() or 4) // 4 + 2 or k == n - 1:
        for j, p in P:
            if p.wait(): sys.exit(f"falló la parte {j}")
            open(f"{PA}/{j}.ok", "w").close()
        P = []
for j, p in P:
    if p.wait(): sys.exit(f"falló la parte {j}")
    open(f"{PA}/{j}.ok", "w").close()
open(PA + "/l.txt", "w").write("".join(f"file '{k}.mp4'\n" for k in range(n))); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", PA + "/l.txt", "-i", "datos/mezcla.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", SA], env=E, check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SA, "-c:v", "libx264", "-preset", "medium", "-b:v", "480k", "-maxrate", "900k", "-bufsize", "2M", "-vf", "scale=1280:-2", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", SA[:-4] + "-celular.mp4"], env=E, check=True); shutil.rmtree(PA); print("listo:", SA, "y", SA[:-4] + "-celular.mp4 (ligero, para mandar al celular)")
