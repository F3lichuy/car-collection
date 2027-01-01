"""Acabado de película: completa los cuadros intermedios, color, halo, grano y letreros encima.
   python cine/acabado.py CARPETA AUDIO SALIDA.mp4 [--desde 0 --hasta 360]   (CARPETA trae poses.json, cuadros/ y capas/)"""
import cv2, numpy as np, json, os, sys, subprocess, argparse
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from plan import plan
A = argparse.ArgumentParser(); A.add_argument("carpeta"); A.add_argument("audio"); A.add_argument("salida"); A.add_argument("--desde", type=int, default=0); A.add_argument("--hasta", type=int, default=0); A.add_argument("--grano", type=float, default=1.0, help="0 = imagen limpia, sin grano"); A.add_argument("--caricatura", action="store_true", help="sin grano, halo ni color de película; los barridos se difuminan aquí"); a = A.parse_args()
if os.path.exists(f"{a.carpeta}/plan.json"): D = json.load(open(f"{a.carpeta}/plan.json")); tramos, N, fps = D["tramos"], D["N"], D["fps"]
else: D = json.load(open(f"{a.carpeta}/poses.json")); _, tramos, N = plan(D); fps = D["fps"] // 2
W, H = 1080, 1920; hasta = a.hasta or N; cv2.setNumThreads(1)
de = {}
for i0, i1, q in tramos:
    for i in range(i0, i1): de[i] = q
CU = f"{a.carpeta}/" + ("cuadros-pro" if os.path.isdir(f"{a.carpeta}/cuadros-pro") else "cuadros")
EXT = "png" if any(x.endswith("png") for x in os.listdir(CU)) else "jpg"
leer = lambda i: cv2.imread(f"{CU}/{i:05d}.{EXT}")
CAM = json.load(open(f"{a.carpeta}/camino.json"))["cuadros"] if a.caricatura else []
def barrido(i):  # cuánto se corre la imagen hacia el siguiente cuadro, en píxeles (medio obturador)
    if i + 1 >= len(CAM) or CAM[i]["toma"] != CAM[i + 1]["toma"]: return 0
    p, q = CAM[i], CAM[i + 1]; return int(abs(q["m"][0] - p["m"][0]) / (2 * abs(p["m"][1] - p["c"][1]) * np.tan(np.radians(p["fov"]) / 2)) * H * 0.5)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); VIN = (1 - 0.34 * np.clip((np.hypot((xx - W / 2) / W * 1.15, (yy - H * 0.45) / H * 1.25) - 0.32) / 0.6, 0, 1) ** 1.4)[..., None]
r0 = np.random.default_rng(3); GR = []
for k in range(9):
    g = cv2.GaussianBlur(r0.normal(0, 1, (H + 64, W + 64)).astype(np.float32), (0, 0), 0.85); GR.append(g / g.std())
TRAMA = [(r0.random((H, W, 1)).astype(np.float32) - 0.5) / 255 for _ in range(9)]
def intermedio(i, q):
    if i in q: return leer(i)
    p = [x for x in q if x < i]; s = [x for x in q if x > i]
    if not p or not s: return None if not p else (leer(p[-1]) if i - p[-1] < 3 else None)
    A0, B0 = leer(p[-1]), leer(s[0])
    if A0 is None or B0 is None: return A0
    t = (i - p[-1]) / (s[0] - p[-1]); g0, g1 = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (A0, B0)); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); f, b = d.calc(g0, g1, None), d.calc(g1, g0, None); h, w = g0.shape; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    m = lambda im, fl, k: cv2.remap(im, X + fl[..., 0] * k, Y + fl[..., 1] * k, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(m(A0, b, t), 1 - t, m(B0, f, 1 - t), t, 0)
def curva(x): return x + 0.16 * (x - 0.42) * x * (1 - x) * 4 * 0.9
def cuadro(i):
    im = intermedio(i, de.get(i, [])); capa = cv2.imread(f"{a.carpeta}/capas/{i:05d}.png", cv2.IMREAD_UNCHANGED)
    if im is None: x = np.zeros((H, W, 3), np.float32)
    elif a.caricatura:
        x = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; b = barrido(i)
        if b > 14: x = cv2.blur(x, (b | 1, 1))
    else:
        x = cv2.resize(im, (W, H), interpolation=cv2.INTER_LANCZOS4).astype(np.float32) / 255; x = x + (0.45 if a.grano else 0.18) * (x - cv2.GaussianBlur(x, (0, 0), 1.3))
        ch = cv2.resize(np.clip(x, 0, 1), (W // 4, H // 4), interpolation=cv2.INTER_AREA); l = np.clip((ch.max(-1, keepdims=True) - 0.72) / 0.28, 0, 1) * ch; h1, h2 = cv2.GaussianBlur(l, (0, 0), 5), cv2.GaussianBlur(l, (0, 0), 26); halo = cv2.resize(h1 * np.float32([0.03, 0.07, 0.2]) + h2 * np.float32([0.1, 0.1, 0.12]), (W, H)); x = 1 - (1 - np.clip(x, 0, 1)) * (1 - halo)
        x = curva(x); y = (x @ np.float32([0.0722, 0.7152, 0.2126]))[..., None]; x = y + (x - y) * 1.1; s = np.clip(y / 0.5, 0, 1); x = x + (1 - s) * np.float32([0.018, 0.008, -0.006]) + s * np.float32([-0.022, 0.0, 0.016]); x = x * VIN
        dx, dy = (i * 37) % 64, (i * 23) % 64; gr = GR[(i * 5) % 9][dy:dy + H, dx:dx + W][..., None]; y = np.clip(y, 0, 1); x = x + a.grano * gr * (0.009 + 0.021 * np.sqrt(y) * (1 - y))
    if capa is not None and capa.shape[2] == 3: x = capa.astype(np.float32) / 255  # fundido completo: la captura sale sin transparencia
    elif capa is not None:
        al = capa[..., 3:].astype(np.float32) / 255; z = slice(H * 58 // 100, H * 80 // 100)  # sombra suave detrás del subtítulo, para que se lea sobre pisos claros
        so = cv2.GaussianBlur(cv2.resize(al[z, :, 0], (W // 4, (z.stop - z.start) // 4), interpolation=cv2.INTER_AREA), (0, 0), 11); x[z] *= 1 - 0.55 * np.clip(cv2.resize(so, (W, z.stop - z.start))[..., None] * 3.2, 0, 1)
        x = x * (1 - al) + capa[..., :3].astype(np.float32) / 255 * al
    if not a.grano: x = x + TRAMA[(i * 5) % 9]  # medio nivel de trama: invisible, evita escalones en los degradados
    return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes()
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-ss", str(a.desde / fps), "-i", a.audio, "-map", "0:v", "-map", "1:a", "-t", str((hasta - a.desde) / fps), "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "medium", "-crf", "20" if a.grano else "12", "-maxrate", "12M" if a.grano else "60M", "-bufsize", "24M" if a.grano else "120M", "-pix_fmt", "yuv420p", "-af", "volume=-1.5dB,alimiter=limit=0.8:level=false:attack=2:release=60", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a.salida], stdin=subprocess.PIPE)
with ThreadPoolExecutor(4) as ex:
    for k in range(a.desde, hasta, 24):
        for b in ex.map(cuadro, range(k, min(k + 24, hasta))): ff.stdin.write(b)
ff.stdin.close(); sys.exit(ff.wait())
