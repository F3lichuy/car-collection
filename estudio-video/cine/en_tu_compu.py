"""Render de los garajes en una computadora con tarjeta gráfica (Windows, Mac o Linux). Va dentro del paquete, junto a cine/, modelos/ y datos/.
   python en_tu_compu.py prueba   -> un cuadro: dice qué tarjeta usa y cuánto tarda
   python en_tu_compu.py todo     -> dibuja lo que falte (se puede cortar y repetir) y arma garaje-tres-autos.mp4"""
import sys, os, json, shutil, subprocess, time
B = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(B, "datos"); os.chdir(B)
E = dict(os.environ, LETRA_GARAJE=os.path.join(B, "datos", "Inter-ExtraBold.otf"), PYTHONIOENCODING="utf-8", PYTHONUTF8="1"); BIN = os.path.join(B, "bin"); os.makedirs(BIN, exist_ok=True)
if not shutil.which("ffmpeg"):
    import imageio_ffmpeg; f = os.path.join(BIN, "ffmpeg.exe" if os.name == "nt" else "ffmpeg")
    if not os.path.exists(f): shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(), f)
    E["PATH"] = BIN + os.pathsep + E["PATH"]; os.environ["PATH"] = E["PATH"]
def dibuja(salida, camino, muestras): return subprocess.run([sys.executable, "-W", "ignore", "cine/garaje.py", salida, "--garajes", "garaje-tres-autos.json", "--modelos", "modelos", "--camino", camino, "--ancho", "1080", "--muestras", str(muestras), "--pro", "--gpu"], env=E).returncode
J = json.load(open(os.path.join(D, "camino.json"))); PL = json.load(open(os.path.join(D, "plan.json"))); que = sys.argv[1] if len(sys.argv) > 1 else "prueba"; M = int(sys.argv[2]) if len(sys.argv) > 2 else 256
# se dibujan TODOS los cuadros: ninguno se inventa a partir de sus vecinos
PL["tramos"] = [[i, j, list(range(i, j))] for i, j, _ in PL["tramos"]]; J["dibuja"] = sorted(i for t in PL["tramos"] for i in t[2])
json.dump(PL, open(os.path.join(D, "plan.json"), "w")); json.dump(J, open(os.path.join(D, "camino-todo.json"), "w"))
if que == "prueba":
    shutil.rmtree("prueba", ignore_errors=True); q = [272, 672, 1102]; json.dump(dict(cuadros=J["cuadros"], dibuja=q), open(os.path.join(D, "prueba.json"), "w")); sys.exit(dibuja("prueba", "datos/prueba.json", M))
faltan = lambda: [i for i in J["dibuja"] if not os.path.exists(os.path.join(D, "cuadros-pro", f"{i:05d}.png"))]
for _ in range(5):
    if not faltan(): break
    dibuja("datos/cuadros-pro", "datos/camino-todo.json", M)
if faltan(): sys.exit(f"faltan {len(faltan())} cuadros: vuelve a correrlo")
N = PL["N"]; n = 4; P = []; os.makedirs("partes", exist_ok=True)
for k in range(n): P.append(subprocess.Popen([sys.executable, "cine/acabado.py", "datos", "datos/mezcla.wav", f"partes/{k}.mp4", "--grano", "0", "--desde", str(N * k // n), "--hasta", str(N * (k + 1) // n)], env=E))
if any([p.wait() for p in P]): sys.exit("falló el acabado")
open("partes/l.txt", "w").write("".join(f"file '{k}.mp4'\n" for k in range(n)))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "partes/l.txt", "-i", "datos/mezcla.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-maxrate", "30M", "-bufsize", "60M", "-pix_fmt", "yuv420p", "-af", "alimiter=limit=0.78:level=disabled", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", "garaje-tres-autos.mp4"], env=E, check=True); print("listo: garaje-tres-autos.mp4")
