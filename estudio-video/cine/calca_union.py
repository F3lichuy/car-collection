"""Une calle (foto proyectada en 3D) + coche 3D, lo iguala a la foto en tono y forma, y lo disuelve en la foto real.
   python cine/calca_union.py ESCENA.json CARPETA CAMARAS.json SALIDA [--cuadros 0,30] [--hasta N]"""
import cv2, numpy as np, json, sys, os, argparse
from scipy.interpolate import RBFInterpolator
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from calca_camino import camino
ap = argparse.ArgumentParser(); [ap.add_argument(x) for x in ("escena", "carpeta", "camaras", "salida")]; ap.add_argument("--cuadros"); ap.add_argument("--foto", type=int, default=75, help="cuadros que se queda la foto"); a = ap.parse_args(); cv2.setNumThreads(1)
E = json.load(open(a.escena)); V = json.load(open(a.camaras))[E["sol"]]; D = a.carpeta; m = E["mueve"]; N = m["cuadros"]; W, H = V["tam"]; f = V["f"]; ar, ab, iz, de = E["lienzo"]; fondo = cv2.imread(D + "/fondo.png"); foto = cv2.imread(D + "/foto.png"); AN, AL = 1080, 1920; os.makedirs(a.salida, exist_ok=True)
RT0 = np.array(V["RT"], float); C0, R0 = RT0[:3, 3], RT0[:3, :3]
def suelo(px, py): d = R0 @ np.array([(px - W / 2) / f, -(py - H / 2) / f, -1]); return C0 - d * C0[2] / d[2]
q1, q2 = suelo(*E["muro"][0]), suelo(*E["muro"][1]); dm = (q2 - q1) / np.linalg.norm(q2 - q1); NW = np.array([-dm[1], dm[0], 0])
Y, X = np.mgrid[0:AL, 0:AN].astype(np.float32); X += .5; Y += .5
def rayos(p): RT = np.array(p["RT"]); e = p["ancho"] / AN; d = np.stack([((X - AN / 2) * e + p["cx"] - W / 2) / f, -((Y - AL / 2) * e + p["cy"] - H / 2) / f, -np.ones_like(X)], -1); return RT[:3, 3], d @ RT[:3, :3].T
def calle(p, im):
    C, d = rayos(p); tg = np.where(d[..., 2] < -1e-6, -C[2] / np.minimum(d[..., 2], -1e-6), 1e9); den = d @ NW; tw = ((q1 - C) @ NW) / np.where(abs(den) < 1e-9, 1e-9, den); tw = np.where(tw <= 0, 1e9, tw); k = np.minimum(tg, tw)[..., None]; q = (C + d * k - C0) @ R0; z = -q[..., 2]
    return cv2.remap(im, (q[..., 0] / z * f + W / 2 + iz - .5).astype(np.float32), (-q[..., 1] / z * f + H / 2 + ar - .5).astype(np.float32), cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT_101)
def plano(p, im): e = p["ancho"] / AN; return cv2.remap(im, ((X - AN / 2) * e + p["cx"] + iz - .5).astype(np.float32), ((Y - AL / 2) * e + p["cy"] + ar - .5).astype(np.float32), cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT_101)
fin = camino(E, V, N - 1); e = fin["ancho"] / AN; aS = lambda q: np.array([(q[:, 0] - fin["cx"]) / e + AN / 2, (q[:, 1] - fin["cy"]) / e + AL / 2]).T
# ajuste de forma: los puntos del modelo caen exactamente en los de la foto
g = json.load(open(D + "/puntos.json")); pm, pf = aS(np.array(g["modelo"])), aS(np.array(g["foto"])); 
if E.get('extra'): x_ = np.array(E['extra'], float); pm = np.r_[pm, aS(x_[:, :2])]; pf = np.r_[pf, aS(x_[:, 2:])]
dd = pf - pm; bue = np.linalg.norm(dd, axis=1) < 45; mar = np.array([[x, y] for x in (0, AN / 2, AN) for y in (0, AL / 2, AL) if not (x == AN / 2 and y == AL / 2)], float); mar = mar[np.min(np.linalg.norm(mar[:, None] - pf[None], axis=2), 1) > 200]
rb = RBFInterpolator(np.r_[pf[bue], mar], np.r_[-dd[bue], mar * 0], smoothing=E.get("suave", 20), kernel="thin_plate_spline"); s = 30; gx, gy = np.meshgrid(np.arange(0, AN + s, s), np.arange(0, AL + s, s)); w = rb(np.c_[gx.ravel(), gy.ravel()].astype(float)).reshape(*gx.shape, 2).astype(np.float32); FL = cv2.resize(w, (gx.shape[1] * s, gx.shape[0] * s), interpolation=cv2.INTER_CUBIC)[:AL, :AN]
def coche(i):
    c = cv2.imread(f"{D}/coche/{i:04d}.png", -1); c = c.astype(np.float32) / 65535; c = c if c.shape[1] == AN else cv2.resize(c, (AN, AL), interpolation=cv2.INTER_CUBIC); c[..., :3] *= c[..., 3:]  # el png va sin premultiplicar
    k = np.clip((i - (N - 34)) / 26, 0, 1); k = np.float32(k * k * (3 - 2 * k))
    return cv2.remap(c, np.float32(X - .5 + FL[..., 0] * k), np.float32(Y - .5 + FL[..., 1] * k), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE) if k > 0 else c
# tono: el coche 3D copia la curva de brillo y color del coche de la foto
cf = np.clip(coche(N - 1), 0, 1); rf = plano(fin, foto); poli = np.zeros((AL, AN), np.uint8); cv2.fillPoly(poli, [np.int32(aS(np.array(E["silueta"], float)))], 255); mk = (poli > 0) & (cf[..., 3] > .97)
BGR = np.array([.114, .587, .299], np.float32); lz = lambda x: x @ BGR; pc = np.linspace(1, 99, 25)
xa = np.percentile(lz(cf[..., :3][mk] / cf[..., 3][mk][:, None]) * 255, pc); ya = np.percentile(lz(rf[mk].astype(np.float32)), pc); xa = np.maximum.accumulate(xa + np.arange(25) * 1e-3); fu = E.get("tono", .85); id_ = np.arange(256.); xa[0] = max(xa[0], 14); xa = np.maximum.accumulate(xa + np.arange(25) * 1e-3); cu = np.interp(id_, np.r_[0, xa, 255], np.r_[min(max(0, ya[0] - 4), 8), ya, 255]) * fu + id_ * (1 - fu)
def tono(rgb):  # solo brillo: el color de la pintura lo pone el 3D, así el cromo queda neutro
    x = rgb * 255; l = lz(x)[..., None]; x = l * np.ones(3) if E.get('bn') else x; return np.clip(l + (x - l) * E.get("satura", 1.), 0, 255) * (np.interp(l, id_, cu) + 1) / (l + 1)
VI = E.get("video")  # {previo: cuadros antes del empalme, ventanas: [[cuadro, ancho, cx, cy], …]}; cuadros en CARPETA/video/0001.png…
def real(i, p):
    q = cv2.imread(f"{D}/video/{i - (N - 1) + VI['previo'] + 1:04d}.png"); h_, w_ = q.shape[:2]; r_, T_ = 460, 200; k_ = (r_ + T_) / T_; y_ = np.arange(-r_, h_ + r_, dtype=np.float32)  # arriba y abajo se estira la orilla (nada de espejo: se notaba la raya de la pista al revés)
    y_ = np.where(y_ < T_, T_ * np.clip((y_ + r_) / (r_ + T_), 0, 1) ** k_, y_); b_ = h_ - 1 - y_; y_ = np.where(b_ < T_, h_ - 1 - T_ * np.clip((b_ + r_) / (r_ + T_), 0, 1) ** k_, y_).astype(np.float32)
    q = cv2.remap(q, np.tile(np.arange(w_, dtype=np.float32), (len(y_), 1)), np.tile(y_[:, None], (1, w_)), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); return plano(dict(p, cx=p["cx"] - iz, cy=p["cy"] - ar + r_), q)
def video_ventana(j): q = np.array(VI["ventanas"], float); return dict(fin, ancho=np.interp(j, q[:, 0], q[:, 1]), cx=np.interp(j, q[:, 0], q[:, 2]), cy=np.interp(j, q[:, 0], q[:, 3]))
def textura(i): r = np.random.default_rng(i); n = cv2.GaussianBlur(r.normal(0, 1, (AL // 2, AN // 2)).astype(np.float32), (0, 0), .9); return cv2.resize(n, (AN, AL))[..., None] * E.get("grano_foto", 5)
def cuadro(i):
    if i < N:
        p = camino(E, V, i); ns = E.get('barrido', 1); b = calle(p, fondo).astype(np.float32) if ns == 1 else sum(calle(camino(E, V, i + (j / ns - .5) * E.get('obturador', .6)), fondo).astype(np.float32) for j in range(ns)) / ns; c = np.clip(coche(i), 0, 1); al = c[..., 3:]; pin = tono(np.clip(c[..., :3] / np.maximum(al, 1e-3), 0, 1)); som = np.clip(1 - c[..., :3].max(-1, keepdims=True) / np.maximum(al, 1e-3) * 12, 0, 1); pin = pin * (1 - som) + np.array(E.get("negro", [14, 10, 12])) * som; u = np.clip((i - (N - 26)) / 18, 0, 1); des = cv2.GaussianBlur(pin.astype(np.float32), (0, 0), .4 + E.get("desenfoque", 1.) * u); pin = des + textura(i) * u * (1 - som)
        al = np.where(som > .5, 1 - (1 - al) ** E.get('sombra', 1.9), al); x = b * (1 - al) + pin * al; k = np.clip((i - (N - E.get("disuelve", 9))) / E.get("disuelve", 9), 0, 1); x = x * (1 - k) + (real(i, dict(fin, ancho=p['ancho'])) if VI else plano(p, foto)) * k if k > 0 else x
    else:
        p = dict(fin); t = (i - N) / a.foto; z = 1 - E.get("acerca", .05) * (t * t * (3 - 2 * t) * .6 + t * .4); p["ancho"] *= z; p["cy"] += E.get("acerca_y", 60) * (1 - z) / max(E.get("acerca", .05), 1e-6) * .3; x = plano(p, foto) if not VI else real(i, video_ventana(i - N))
    cv2.imwrite(f"{a.salida}/{i:04d}.png", np.clip(x + np.random.default_rng(i).uniform(-.5, .5, x.shape), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])
L = [int(x) for x in a.cuadros.split(",")] if a.cuadros else range(N + (VI['ventanas'][-1][0] if VI else a.foto))
with ThreadPoolExecutor(4) as ex: list(ex.map(cuadro, L))
print("puntos", len(pm), "usados", int(bue.sum()), "error medio px", np.linalg.norm(dd, axis=1).mean().round(1), "listo", len(L))
