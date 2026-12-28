"""Monta tomas ya renderizadas con voz, música, subtítulos y marca.
   python cine/montaje.py MONTAJE.json CARPETA VOZ.wav SALIDA.mp4 [--letras | --audio]   (--letras escribe CARPETA/letras/letras.json para garaje_letras.mjs)
   Toma: [ruta, cuadro inicial, cuadro final, primer cuadro propio]; las rutas con guion traen cuadros salteados que se completan con flujo óptico."""
import sys, json, os, subprocess, wave, glob, numpy as np
M = json.load(open(sys.argv[1])); C, voz, sal = sys.argv[2:5]; F = M["fps"]; T = M["tomas"]; N = T[-1][2]; LE = C + "/letras"
if "--letras" in sys.argv:
    os.makedirs(LE, exist_ok=True); subs = []
    for x in json.load(open(voz + ".tramos.json"))["tramos"]:
        w = x[2].split(); g = []
        for k, p in enumerate(w):
            g.append((p, x[0] + x[3][k], x[0] + x[3][k + 1]))
            if len(g) >= 4 or p[-1] in ",.:;?" or sum(len(y[0]) + 1 for y in g) > 22 or k == len(w) - 1: subs.append(g); g = []
    json.dump(dict(fps=F, N=N, letras=[], subs=subs, alto=M.get("alto_subtitulo", 1262)), open(LE + "/letras.json", "w"), ensure_ascii=False); sys.exit()
def audio(s):
    SR = 48000; n = int(N / F * SR); r = np.random.default_rng(5)
    def leer(f, *ex): x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *ex, "-i", f, "-ac", "2", "-ar", str(SR), "-t", str(N / F), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2); return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n].astype(float)
    def banda(x, a, b): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < a) | (f > b)] = 0; return np.fft.irfft(X, len(x))
    fx = np.zeros(n)
    def pon(c, x, g): i = max(0, int(c / F * SR)); x = x[:max(0, n - i)] * g; fx[i:i + len(x)] += x
    k = int(.45 * SR); q = np.arange(k) / k; z = r.normal(0, 1, k); ba = (banda(z, 250, 1200) * (1 - q) + banda(z, 900, 5000) * q) * np.sin(np.pi * q) ** 2; [pon(c - 7, ba, .10) for c in M["barrido"]]
    k = int(.22 * SR); q = np.arange(k) / SR; cl = r.normal(0, 1, k); cl = banda(cl, 1200, 7000) * (np.exp(-q * 260) + .8 * np.exp(-np.abs(q - .085) * 240) * (q > .08)); [pon(c, cl, .30) for c in M["clic"]]  # obturador de cámara cuando llega la foto
    V = leer(voz); MU = leer(M["cancion"][0], "-ss", str(M["cancion"][1])); MU *= .10 / np.sqrt((MU ** 2).mean()); h = SR // 100; e = np.abs(V).max(1); e = np.array([e[i:i + h].max() for i in range(0, n, h)]) > .02; e = np.convolve(np.pad(e.astype(float), 25, "edge"), np.ones(51), "valid") > 0; g = np.where(e, .36, 1.); w = np.hanning(41); g = np.convolve(np.pad(g, 20, "edge"), w / w.sum(), "valid"); g = np.interp(np.arange(n), np.arange(len(g)) * h, g); fin = np.clip((n - np.arange(n)) / (1.8 * SR), 0, 1); X = V + (MU * g[:, None] + fx[:, None]) * fin[:, None]
    with wave.open(s + ".t.wav", "wb") as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(X * .8, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", s + ".t.wav", "-af", "loudnorm=I=-15.5:TP=-2:LRA=9", "-ar", str(SR), s], check=True); os.remove(s + ".t.wav")
audio(C + "/mezcla.wav"); print("mezcla lista")
if "--audio" in sys.argv: sys.exit()
import cv2; from concurrent.futures import ThreadPoolExecutor
cv2.setNumThreads(1); W, H = 1080, 1920; lz = lambda im: im if im.shape[1] == W else cv2.resize(im, (W, H), interpolation=cv2.INTER_LANCZOS4)
def fuente(c):
    t = next(t for t in T if t[1] <= c < t[2]); i = c - t[1]
    if len(t) > 3: return cv2.imread(f"{C}/{t[0]}/{i + t[3]:04d}.png")
    r = lambda k: f"{C}/{t[0]}-{k:04d}.png"
    if os.path.exists(r(i)): return cv2.imread(r(i))
    A, B = cv2.imread(r(i - 1)), cv2.imread(r(i + 1))
    if B is None: return A
    ga, gb = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (A, B)); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f, b = d.calc(ga, gb, None), d.calc(gb, ga, None); h, w = ga.shape; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); m = lambda im, fl: cv2.remap(im, X + fl[..., 0] * .5, Y + fl[..., 1] * .5, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(m(A, b), .5, m(B, f), .5, 0)
subprocess.run(["convert", "-size", f"{W}x{H}", "xc:none", "-font", "node_modules/@fontsource/inter/files/x" if 0 else M.get("fuente", "DejaVu-Sans"), "-fill", "white", "-pointsize", "46", "-kerning", "14", "-gravity", "North", "-annotate", "+0+330", M["marca"][1], C + "/marca.png"], check=True); MA = cv2.imread(C + "/marca.png", -1).astype(np.float32)
def cuadro(c):
    x = lz(fuente(c)).astype(np.float32); cap = cv2.imread(f"{LE}/capas/{c:05d}.png", -1)
    if cap is not None and cap.shape[2] == 4:
        al = cap[..., 3:].astype(np.float32) / 255; z = slice(H * 58 // 100, H * 80 // 100); so = cv2.GaussianBlur(cv2.resize(al[z, :, 0], (W // 4, (z.stop - z.start) // 4), interpolation=cv2.INTER_AREA), (0, 0), 11); x[z] *= 1 - .5 * np.clip(cv2.resize(so, (W, z.stop - z.start))[..., None] * 3.2, 0, 1); x = x * (1 - al) + cap[..., :3] * al
    k = np.clip((c - M["marca"][0]) / 14, 0, 1); al = MA[..., 3:] / 255 * k; x = x * (1 - al) + MA[..., :3] * al; x *= np.clip(c / 8, 0, 1) * np.clip((N - c) / 16, 0, 1); return np.clip(x + np.random.default_rng(c % 7).uniform(-.5, .5, x.shape), 0, 255).astype(np.uint8).tobytes()
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(F), "-i", "-", "-i", C + "/mezcla.wav", "-map", "0:v", "-map", "1:a", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", M.get("crf", "15"), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", sal], stdin=subprocess.PIPE)
with ThreadPoolExecutor(4) as ex:
    for k in range(0, N, 16): [ff.stdin.write(b) for b in ex.map(cuadro, range(k, min(k + 16, N)))]
ff.stdin.close(); print(sal, N / F, "s", ff.wait())
