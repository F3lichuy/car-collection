"""Montaje horizontal largo: 3D, fotos, videos y utilería (tele, revista, proyector), todo amarrado a las palabras de la voz.
   python cine/largo.py MONTAJE.json CARPETA VOZ.wav SALIDA.mp4 [--letras | --audio | --hoja 40 | --tramo 0,300 | --lista] [--paginas DIR]
   "en": [renglón, palabra] = la toma entra cuando se dice esa palabra. Tipos: 3d, foto, video, set (tele|revista|proyector con otra toma adentro)."""
import sys, json, os, subprocess, wave, glob, threading, numpy as np, cv2
from functools import lru_cache; from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from lienzo import Set
cv2.setNumThreads(1); M = json.load(open(sys.argv[1], encoding="utf-8")); C, voz, sal = sys.argv[2:5]; F, W, H = M["fps"], *M.get("lienzo", [1920, 1080]); VE = H > W; LE = C + "/letras"; X = sys.argv[5:]; op = lambda k: X[X.index(k) + 1] if k in X else None
V = json.load(open(voz + ".tramos.json", encoding="utf-8")); TR = V["tramos"]; limpia = lambda s: "".join(c for c in s.lower() if c.isalnum())
def cuando(e):
    x = TR[e[0]]; w = [limpia(q) for q in x[2].split()]
    if len(e) == 1 or e[1] == 0: k = 0
    elif e[1] == "fin": return x[0] + x[3][-1] + (e[2] if len(e) > 2 else 0)
    else: k = next((i for i, q in enumerate(w) if q.startswith(limpia(e[1]))), None); assert k is not None, (e, x[2])
    return x[0] + x[3][k] + (e[2] if len(e) > 2 else 0)
T = M["tomas"]; ini = [0 if i == 0 else round((cuando(t["en"]) - .12) * F) for i, t in enumerate(T)]; N = round((TR[-1][0] + TR[-1][3][-1] + M.get("cola", 3)) * F); fin = ini[1:] + [N]; assert all(b - a > 12 for a, b in zip(ini, fin)), [(i, T[i]["en"], b - a) for i, (a, b) in enumerate(zip(ini, fin)) if b - a <= 12]
if "--lista" in X: [print(i, a, f"{(b - a) / F:.1f}s", t["t"], t.get("d") or t.get("f") or (t["set"], t["c"].get("f") or t["c"].get("pagina"))) for i, (a, b, t) in enumerate(zip(ini, fin, T))]; print("total", N / F); print(json.dumps(dict(ini=ini, fin=fin))); sys.exit()
if "--letras" in X:
    os.makedirs(LE, exist_ok=True); subs = []
    for x in TR:
        w = x[2].split(); g = []
        for k, p in enumerate(w):
            g.append((p, x[0] + x[3][k], x[0] + x[3][k + 1])); la = sum(len(y[0]) + 1 for y in g)
            if p[-1] in ".?!" or (p[-1] in ",:;" and la > 16) or la > (17 if M.get("lienzo") else 34) and len(w) - k > (1 if M.get("lienzo") else 2) or k == len(w) - 1: subs.append(g); g = []
    json.dump(dict(subs=subs, pies=[t.get("pie", "") for t in T], marca=M["marca"], titulo=M.get("titulo"), lienzo=[W, H]), open(LE + "/letras.json", "w"), ensure_ascii=False); sys.exit()
def audio(s):
    SR = 48000; n = int(N / F * SR); r = np.random.default_rng(5)
    def leer(f, *ex, d=N / F): x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *ex, "-i", f, "-ac", "2", "-ar", str(SR), "-t", str(d), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float); return x
    def banda(x, a, b): Y = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); Y[(f < a) | (f > b)] = 0; return np.fft.irfft(Y, len(x))
    fx = np.zeros((n, 2))
    def pon(t, x, g): x = x if x.ndim == 2 else np.repeat(x[:, None], 2, 1); i = max(0, int(t * SR)); x = x[:max(0, n - i)] * g; fx[i:i + len(x)] += x
    k = int(.22 * SR); q = np.arange(k) / SR; cl = r.normal(0, 1, k); cl = banda(cl, 1200, 7000) * (np.exp(-q * 260) + .8 * np.exp(-np.abs(q - .085) * 240) * (q > .08)); k = int(.35 * SR); q = np.arange(k) / k; pa = banda(r.normal(0, 1, k), 500, 6000) * np.sin(np.pi * q) ** 3 * (1 + .6 * np.sin(q * 60)); k = int(.42 * SR); q = np.arange(k) / k; es = banda(r.normal(0, 1, k), 300, 9000) * np.clip(q * 30, 0, 1) * (1 - q) ** 1.5; k = int(.3 * SR); q = np.arange(k) / SR; di = banda(r.normal(0, 1, k), 150, 3500) * (np.exp(-q * 70) + .9 * np.exp(-np.abs(q - .16) * 120))
    ruido = dict(foto=(cl, .20), revista=(pa, .10), tele=(es, .07), proyector=(di, .28))
    for a, t in zip(ini, T):
        k = t.get("ruido"); [pon(a / F, *ruido[k])] if k else None
    for a, b, t in zip(ini, fin, T):
        c = t.get("c", t)
        if c.get("son") and c["t"] == "video": x = leer(c.get("fa", c["f"]), "-ss", str(c.get("sa", c["s"])), d=c.get("sd", (b - a) / F)); u = np.arange(len(x)) / SR; x *= (np.clip(u / .25, 0, 1) * np.clip((len(x) / SR - u) / .35, 0, 1))[:, None]; pon(a / F, x * .05 / max(1e-4, np.sqrt((x ** 2).mean())), c["son"])
    Vz = leer(voz); Vz = np.pad(Vz, ((0, max(0, n - len(Vz))), (0, 0)))[:n]; MU = np.zeros((n, 2)); ca = M["canciones"]; ts = [0 if i == 0 else cuando(c["en"]) for i, c in enumerate(ca)] + [n / SR + 9]
    for c, t0, t1 in zip(ca, ts, ts[1:]):
        fu = c.get("cruza", 1.6); t0 = max(0, t0 - fu / 2); x = leer(c["f"], "-ss", str(c["s"]), d=min(t1 + fu / 2, n / SR) - t0); x *= .10 / np.sqrt((x ** 2).mean()) * c.get("g", 1); u = np.arange(len(x)) / SR; x *= (np.clip(u / fu, 0, 1) ** .5 * np.clip((t1 + fu / 2 - t0 - u) / fu, 0, 1) ** .5)[:, None]; i = int(t0 * SR); x = x[:n - i]; MU[i:i + len(x)] += x
    h = SR // 100; e = np.abs(Vz).max(1); e = np.array([e[i:i + h].max() for i in range(0, n, h)]) > .02; e = np.convolve(np.pad(e.astype(float), 25, "edge"), np.ones(51), "valid") > 0; g = np.where(e, .34, 1.); so = np.zeros(len(g)); [so.__setitem__(slice(int(a / F * 100), int((a / F + c.get("sd", (b - a) / F)) * 100)), 1) for a, b, t in zip(ini, fin, T) for c in (t.get("c", t),) if c.get("solo")]; w = np.hanning(41); so = np.interp(np.arange(n), np.arange(len(so)) * h, np.convolve(np.pad(so, 20, "edge"), w / w.sum(), "valid"));  w = np.hanning(61); g = np.convolve(np.pad(g, 30, "edge"), w / w.sum(), "valid"); g = np.interp(np.arange(n), np.arange(len(g)) * h, g); ff_ = np.clip((n - np.arange(n)) / (2.5 * SR), 0, 1); fxg = .45 + .55 * g; Y = Vz + (MU * (g * (1 - so))[:, None] + fx * (fxg + (1 - fxg) * so)[:, None]) * ff_[:, None]
    with wave.open(s + ".t.wav", "wb") as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(Y * .8, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", s + ".t.wav", "-af", "loudnorm=I=-15.5:TP=-2:LRA=9", "-ar", str(SR), s], check=True); os.remove(s + ".t.wav")
if "--audio" in X: audio(C + "/mezcla.wav"); print("mezcla lista"); sys.exit()
XX, YY = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); sm = lambda u: u * u * (3 - 2 * u)
class Tresd:  # cuadros salteados de un render; lo que falta se completa con flujo óptico
    def __init__(s, r): s.r = r; s.hay = sorted(int(f[-8:-4]) for f in glob.glob(r + "-????.png")); assert s.hay, r; s.lee = lru_cache(8)(lambda i: cv2.imread(f"{r}-{i:04d}.png")); s.flu = lru_cache(4)(s._f); s.l = threading.Lock()
    def _f(s, i, j): A, B = (cv2.cvtColor(s.lee(k), cv2.COLOR_BGR2GRAY) for k in (i, j)); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); return d.calc(A, B, None), d.calc(B, A, None)
    def __call__(s, t):
        t = min(max(t, s.hay[0]), s.hay[-1]); i = max(q for q in s.hay if q <= t); j = min(q for q in s.hay if q >= t)
        with s.l:
            A, B = s.lee(i), s.lee(j)
            if i != j: f, b = s.flu(i, j)
        if i != j: u = (t - i) / (j - i); h, w = A.shape[:2]; m = lambda im, fl, k: cv2.remap(im, XX[:h, :w] + fl[..., 0] * k, YY[:h, :w] + fl[..., 1] * k, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); A = cv2.addWeighted(m(A, b, u), 1 - u, m(B, f, 1 - u), u, 0)
        return A if A.shape[1] == W else cv2.resize(A, (W, H), interpolation=cv2.INTER_LANCZOS4)
class Video:  # lee por bloques con ffmpeg
    def __init__(s, t, n): v = t.get("v", 1); fi = f"setpts=PTS/{v},fps={F}" + (",bwdif" if t.get("entre") else ""); q = cv2.VideoCapture(t["f"]); s.w, s.h = int(q.get(3)), int(q.get(4)); q.release(); s.t, s.n, s.fi = t, n, fi; s.d = None; s.l = threading.Lock()
    def __call__(s, j):
        with s.l:
            if s.d is None: b = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(s.t["s"]), "-t", str(s.n / F * s.t.get("v", 1) + .3), "-i", s.t["f"], "-vf", s.fi, "-frames:v", str(s.n), "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], capture_output=True).stdout; s.d = np.frombuffer(b, np.uint8).reshape(-1, s.h * 3 // 2, s.w)
        return cv2.cvtColor(s.d[min(int(j), len(s.d) - 1)], cv2.COLOR_YUV2BGR_I420)
@lru_cache(8)
def foto(f): im = cv2.imread(f); assert im is not None, f; return im
MR = json.load(open(op("--paginas") + "/marcas.json")) if op("--paginas") else {}
def pagina(t, j, a):
    im = foto(f"{op('--paginas')}/{t['pagina']}.png"); q = None
    for k, e in t.get("marca", []):
        rs = MR[t["pagina"]][k]; u = ((a + j) / F - cuando(e)) / .45
        for i, (x, y, w, h) in enumerate(rs):
            p = min(max(u - i, 0), 1)
            if p > 0: q = im.copy() if q is None else q; z = q[int(y + h * .08):int(y + h * .97), int(x - 8):int(x + (w + 8) * p)]; z[:] = (z * np.array([.42, .90, 1.0])).astype(np.uint8)
    return im if q is None else q
def encuadra(im, t, u, an, al):  # recorte con movimiento: "de" y "a" = [cx, cy, acercamiento]
    h, w = im.shape[:2]; d = t.get("de", [.5, .5, 1]); a = t.get("a", [*d[:2], d[2] * 1.06]); s = sm(u) * .35 + u * .65; cx, cy, z = (p + (q - p) * s for p, q in zip(d, a)); e = min(w / an, h / al) / z; mx, my = an * e / 2, al * e / 2; cx = min(max(cx * w, mx), w - mx); cy = min(max(cy * h, my), h - my)
    if e > 1.25: im = cv2.GaussianBlur(im, (0, 0), .42 * e)
    o = cv2.warpAffine(im, np.float32([[e, 0, cx - mx + (e - 1) / 2], [0, e, cy - my + (e - 1) / 2]]), (an, al), flags=(cv2.INTER_LANCZOS4 if e < 1 else cv2.INTER_LINEAR) | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    if e < .8: o = cv2.addWeighted(o, 1.35, cv2.GaussianBlur(o, (0, 0), 1.1 / e), -.35, 0)
    if t.get("papel"): o = (o * np.array([.76, .87, .93])).astype(np.uint8)
    if t.get("bn"): o = cv2.cvtColor(cv2.cvtColor(o, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
    return o
GR = np.float32([.114, .587, .299])
def luces(i, t):  # el 3D toma la luz de la foto a la que llega (solo brillo), para que el corte no salte
    u = Tresd(f"{C}/{t['d']}")(1e9).astype(np.float32); r = contenido(i + 1, T[i + 1], 0, max(2, fin[i + 1] - ini[i + 1]), ini[i + 1], W, H).astype(np.float32); VI.pop(i + 1, None); p = np.linspace(2, 98, 17); x, y = [np.maximum.accumulate(np.percentile(q[60:1000] @ GR, p) + np.arange(17) * 1e-2) for q in (u, r)]; n = np.arange(256.); c = np.interp(n, np.r_[0, x, 255], np.r_[0, y, 255]) * t["iguala"] + n * (1 - t["iguala"]); return np.convolve(np.pad(c, 12, mode="edge"), np.ones(25) / 25, "valid")
def ajusta(x, t):
    if t.get("bn"): x = np.repeat((x.astype(np.float32) @ GR)[..., None], 3, 2)
    if "_l" in t: x = x.astype(np.float32); l = (x @ GR)[..., None]; x = np.clip(x * np.clip(np.interp(l, np.arange(256), t["_l"]) / np.maximum(l, 1), .3, 2.2), 0, 255)
    return x
D3, VI, SE = {}, {}, {}; PR = {"tele": (1040, 768), "revista": None, "proyector": (1440, 960)}; cand = threading.Lock()
def hace(d, k, f):
    with cand:
        if k not in d: d[k] = f()
    return d[k]
def contenido(i, t, j, n, a, an, al):
    u = j / max(1, n - 1)
    if t["t"] == "3d":
        if t.get("iguala") and "_l" not in t: t["_l"] = luces(i, t)
        o = hace(D3, t["d"], lambda: Tresd(f"{C}/{t['d']}")); r = t.get("r", [o.hay[0], o.hay[-1]]); k = r[0] + j * t["v"] if t.get("v") else r[0] + (r[1] - r[0]) * u
        if t.get("llega"): k = r[1] - (n - 1 - j)  # termina justo en el cuadro que empata con la foto
        x = ajusta(o(k), t)
        if t.get("tine"): a_, b_ = t["tine"]; q = min(max((j / F - a_) / (b_ - a_), 0), 1); q = q * q * (3 - 2 * q); x = x.astype(np.float32); x = x * q + (x @ GR)[..., None] * (1 - q)  # del blanco y negro de la foto al color
        return x if (an, al) == (W, H) else encuadra(x, t, u, an or W, al or H)
    if t["t"] == "foto": return encuadra(foto(t["f"]), t, u, an, al)
    if t["t"] == "video": return encuadra(hace(VI, i, lambda: Video(t, n))(j), t, u, an, al)
    if t["t"] == "pagina": return pagina(t, j, a)
def fuente(c):
    i = next(k for k, b in enumerate(fin) if c < b); t = T[i]; a, n = ini[i], fin[i] - ini[i]; j = c - a
    if t["t"] != "set": x = contenido(i, t, j, n, a, W, H); [VI.pop(k, None) for k in list(VI) if k < i - 1]; return x.astype(np.float32), i, j, n
    s = hace(SE, t["set"], lambda: Set(C + "/ut", t["set"], W, H)); q = t["set"].split("_")[0]; im = contenido(i, t["c"], j, n, a, *(PR[q] or (0, 0)))
    if q == "tele":  # cinescopio: líneas, viñeta y nieve al prender
        h, w = im.shape[:2]; im = im.astype(np.float32); im = cv2.addWeighted(im, .86, cv2.GaussianBlur(im, (0, 0), 6), .14, 4); im *= (1 - .16 * (np.arange(h) % 4 < 2))[:, None, None]; y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; im *= (1 - .34 * np.clip((x ** 2 + y ** 2) / 2, 0, 1) ** 1.6)[..., None]
        if t.get("prende") and j < 11: r = np.random.default_rng(c); ni = np.repeat(cv2.resize(r.uniform(0, 210, (h // 4, w // 4)).astype(np.float32), (w, h))[..., None], 3, 2); k = max(0, 1 - j / 11); im = im * (1 - k) + ni * k
    r = t.get("u", [0, 1]); u = r[0] + (r[1] - r[0]) * j / max(1, n - 1); return s.pon(u * (s.n - 1), im, t.get("brillo", 1.)).astype(np.float32), i, j, n
def capa(x, f, x0, y0, k, sombra=0.):
    im = capas(f)
    if im is None or k <= 0: return
    h, w = im.shape[:2]; z = x[y0:y0 + h, x0:x0 + w]; al = im[..., 3:] * k
    if sombra: g, a, b = velo(f, y0); x[a:b, x0:x0 + w] *= 1 - g * sombra * k  # sombra suave que se sale del recorte: sin orilla visible
    z *= 1 - al; z += im[..., :3] * 255 * al
@lru_cache(16)
def velo(f, y0, m=120): im = capas(f); h, w = im.shape[:2]; a, b = max(0, y0 - m), min(H, y0 + h + m); g = np.zeros((b - a, w), np.float32); g[y0 - a:y0 - a + h] = im[..., 3]; g = cv2.GaussianBlur(cv2.resize(g, (w // 8, (b - a) // 8), interpolation=cv2.INTER_AREA), (0, 0), 6); return cv2.resize(1 - np.exp(-g * 4.5), (w, b - a), interpolation=cv2.INTER_CUBIC).clip(0, 1)[..., None], a, b
@lru_cache(64)
def capas(f): im = cv2.imread(f"{LE}/{f}.png", -1); return None if im is None else im.astype(np.float32) / 255
SU = json.load(open(LE + "/letras.json", encoding="utf-8"))["subs"] if os.path.exists(LE + "/letras.json") else []
def cuadro(c, crudo=False):
    x, i, j, n = fuente(c); x = np.ascontiguousarray(x); t = c / F
    for g, w in enumerate(SU):
        z = min(w[-1][2] + .35, SU[g + 1][0][1] - .04 if g + 1 < len(SU) else 1e9)
        if w[0][1] - .04 <= t < z: k = max([q for q, p in enumerate(w) if t >= p[1] - .03] or [0]); capa(x, f"s-{g:03d}-{k}", 0, 1270 if VE else 880, min(1, (t - w[0][1] + .04) / .08), .66); break
    if T[i].get("pie"): capa(x, f"p-{i:03d}", 0, 190 if VE else 0, sm(min(1, max(0, (j - 5) / 10))) * min(1, max(0, (n - j) / 5)), 1.1 if VE else .62)
    if M.get("titulo") and (a := cuando(M["titulo"]["en"])) <= t < a + M["titulo"]["dura"]: capa(x, "titulo", 0, 0, sm(min(1, (t - a) / .5)) * min(1, (a + M["titulo"]["dura"] - t) / .4), .35)
    capa(x, "marca", 0, 110 if VE else 0, .8, .5 * VE); x *= np.clip((N - c) / 24, 0, 1); x = np.clip(x + np.random.default_rng(c % 7).uniform(-.5, .5, x.shape), 0, 255).astype(np.uint8); return x if crudo else x.tobytes()
if __name__ == "__main__":
    if op("--hoja"):  # hoja de contacto: un cuadro a la mitad de cada toma
        with ThreadPoolExecutor(4) as ex: q = list(ex.map(lambda i: cv2.resize(cuadro((ini[i] * 2 + fin[i] * 3) // 5, True), (270, 480) if VE else (480, 270), interpolation=cv2.INTER_AREA), range(len(T))))
        k = int(op("--hoja")); q += [np.zeros_like(q[0])] * (-len(q) % k); [cv2.putText(im, f"{i} {ini[i] / F:.0f}s", (6, 18), 0, .5, (0, 255, 255), 1, cv2.LINE_AA) for i, im in enumerate(q) if i < len(T) and "--limpia" not in X]; cv2.imwrite(sal, np.vstack([np.hstack(q[i:i + k]) for i in range(0, len(q), k)]), [cv2.IMWRITE_JPEG_QUALITY, 90]); sys.exit()
    a, b = map(int, op("--tramo").split(",")) if op("--tramo") else (0, N); b = min(b, N); son = [] if op("--tramo") else ["-i", C + "/mezcla.wav", "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "192k"]
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(F), "-i", "-", *son, "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", str(M.get("crf", 17)), "-pix_fmt", "yuv420p", "-movflags", "+faststart", sal], stdin=subprocess.PIPE)
    with ThreadPoolExecutor(4) as ex:
        for k in range(a, b, 16): [ff.stdin.write(q) for q in ex.map(cuadro, range(k, min(k + 16, b)))]
    ff.stdin.close(); print(sal, (b - a) / F, "s", ff.wait())
