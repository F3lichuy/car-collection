"""Pone una foto, una página o un video dentro de la tele, la revista o el proyector ya renderizados por cine/archivo.py."""
import os
import cv2, numpy as np, json, glob, threading
from functools import lru_cache
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4).astype(np.float32); LIN = lin(np.arange(256) / 255.)
def pantalla(x):  # luz lineal -> imagen, con hombro suave en lo claro
    x = np.maximum(x, 0); k = .62; y = np.where(x < k, x, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k)))); return np.where(y <= .0031308, y * 12.92, 1.055 * y ** (1 / 2.4) - .055) * 255
class Set:
    def __init__(s, carpeta, nombre, an, al):
        s.r = f"{carpeta}/{nombre}"; J = json.load(open(s.r + ".json")); s.n = J["cuadros"]; s.p = np.array(J["puntos"], float); s.c = J["camaras"]; s.k = an / J["lienzo"][0]; s.an, s.al = an, al; s.hay = sorted(int(f[-8:-4]) for f in glob.glob(s.r + "-b-*.png")); s.lee = lru_cache(12)(s._lee); s.flu = lru_cache(6)(s._flu); s.tipo = nombre.split("_")[0]; s.lock = threading.Lock()
    def _lee(s, k, i): return cv2.resize(cv2.imread(f"{s.r}-{k}-{i:04d}.png", -1)[..., :3].astype(np.float32) * (4 / 65535), (s.an, s.al), interpolation=cv2.INTER_CUBIC)
    def _flu(s, i, j): g = lambda q: cv2.resize(np.clip(pantalla(s.lee("b", q) * .5), 0, 255).astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA).mean(2).astype(np.uint8); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); A, B = g(i), g(j); return [cv2.resize(d.calc(p, q, None), (s.an, s.al)) * 2 for p, q in ((A, B), (B, A))]
    def pases(s, t):
        t = min(max(t, s.hay[0]), s.hay[-1]); i = max(q for q in s.hay if q <= t); j = min(q for q in s.hay if q >= t)
        with s.lock:
            if i == j: return s.lee("n", i), s.lee("b", i)
            f, b = s.flu(i, j); A = [(s.lee(k, i), s.lee(k, j)) for k in "nb"]
        u = (t - i) / (j - i); X, Y = np.meshgrid(np.arange(s.an, dtype=np.float32), np.arange(s.al, dtype=np.float32)); m = lambda im, fl, w: cv2.remap(im, X + fl[..., 0] * w, Y + fl[..., 1] * w, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return [m(p, b, u) * (1 - u) + m(q, f, 1 - u) * u for p, q in A]
    def uv(s, t):
        t = min(max(t, 0), s.n - 1); i = int(t); j = min(i + 1, s.n - 1); u = t - i; q = [np.array(s.c[k][1]) * w for k, w in ((i, 1 - u), (j, u))]; M = q[0] + q[1]; f = (s.c[i][0] * (1 - u) + s.c[j][0] * u) * s.k; P = np.c_[s.p[:, 2:], np.ones(len(s.p))] @ M.T; px = np.c_[s.an / 2 - f * P[:, 0] / P[:, 2], s.al / 2 + f * P[:, 1] / P[:, 2]]; H, _ = cv2.findHomography(px, s.p[:, :2]); h = lambda q: (lambda r: r[..., :2] / r[..., 2:])(np.concatenate([q, np.ones((*q.shape[:-1], 1))], -1) @ H.T); a = h(px)
        ba = lambda q: np.stack([(2 * q[..., 0] - 1) ** m * (2 * q[..., 1] - 1) ** n for m in range(9) for n in range(5)], -1); w = np.linalg.lstsq(ba(a), s.p[:, :2] - a, rcond=1e-5)[0]; Y, X = np.mgrid[0:s.al // 4 + 1, 0:s.an // 4 + 1]; g = np.stack([X, Y], -1) * 4.; v = h(g); c = np.clip(v, -.03, 1.03); v = (v + ba(c) @ w).astype(np.float32); X, Y = np.meshgrid(np.arange(s.an, dtype=np.float32) / 4, np.arange(s.al, dtype=np.float32) / 4); return cv2.remap(v, X, Y, cv2.INTER_LINEAR)
    def pon(s, t, im, brillo=1.):  # im: BGR 0-255, ya con la proporción del lienzo
        n, b = s.pases(t); U = s.uv(t); h, w = im.shape[:2]; e = max(1., np.hypot(*(np.gradient(U[..., 0] * w, axis=1)[s.al // 2, s.an // 2], 0.))); im = cv2.GaussianBlur(im, (0, 0), .42 * e) if e > 1.3 else im
        L = LIN[np.clip(im, 0, 255).astype(np.uint8)]; C = cv2.remap(L, (U[..., 0] * w - .5).astype(np.float32), ((1 - U[..., 1]) * h - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); fu = np.maximum(np.maximum(-U, U - 1).max(2), 0); a = np.clip(1 - fu / .012, 0, 1)[..., None].astype(np.float32); C = C * a + L.mean((0, 1)) * (1 - a); x = n + np.maximum(b - n, 0) * C * brillo
        if s.tipo != "revista": q = cv2.GaussianBlur(cv2.resize(np.maximum(b - n, 0) * C * a, (s.an // 8, s.al // 8), interpolation=cv2.INTER_AREA), (0, 0), 5); x = x + cv2.resize(q, (s.an, s.al)) * .10  # resplandor
        return pantalla(x)
