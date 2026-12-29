"""Pone juntos el 3D (cine/empalme.py) y la foto o el video real, con corte directo. A la imagen real no se le toca el coche: solo se le agrega cielo y piso para llenar el vertical.
   python cine/empalme_une.py ID DIR3D CARPETA_CALCA SALIDA --fotos N [--bn] [--cuadros 0,30]"""
import cv2, numpy as np, json, os, argparse; from concurrent.futures import ThreadPoolExecutor
ap = argparse.ArgumentParser(); [ap.add_argument(x) for x in ("id", "tresd", "calca", "salida")]; ap.add_argument("--fotos", type=int); ap.add_argument("--bn", action="store_true"); ap.add_argument("--cuadros"); ap.add_argument("--fuerza", type=float, default=.7); a = ap.parse_args(); cv2.setNumThreads(1); B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/episodios/"
T = next(t for t in json.load(open(B + "giulia-empalmes.json"))["escenas"] if t["id"] == a.id); E = json.load(open(f"{B}calcas/{T['sol']}.json")); N = T["cuadros"]; AN, AL = 1080, 1920; ar, ab, iz, de = E["lienzo"]; VI = E.get("video"); foto = cv2.imread(a.calca + "/foto.png"); os.makedirs(a.salida, exist_ok=True); Y, X = np.mgrid[0:AL, 0:AN].astype(np.float32); X += .5; Y += .5
def corta(im, an, cx, cy): e = an / AN; return cv2.remap(im, ((X - AN / 2) * e + cx - .5).astype(np.float32), ((Y - AL / 2) * e + cy - .5).astype(np.float32), cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
def real(j):
    if VI:
        q = cv2.imread(f"{a.calca}/video/{min(j, 1e9) + VI['previo'] + 1:04d}.png"); h, w = q.shape[:2]; r, t = 460, 200; k = (r + t) / t; y = np.arange(-r, h + r, dtype=np.float32); y = np.where(y < t, t * np.clip((y + r) / (r + t), 0, 1) ** k, y); b = h - 1 - y; y = np.where(b < t, h - 1 - t * np.clip((b + r) / (r + t), 0, 1) ** k, y).astype(np.float32)
        q = cv2.remap(q, np.tile(np.arange(w, dtype=np.float32), (len(y), 1)), np.tile(y[:, None], (1, w)), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); v = np.array(VI["ventanas"], float); return corta(q, *[np.interp(j, v[:, 0], v[:, i]) if i != 2 else np.interp(j, v[:, 0], v[:, 2]) for i in (1, 2)], np.interp(j, v[:, 0], v[:, 3]) + r)
    an, cx, cy = T["ventana"]; t = j / a.fotos; z = 1 - .05 * (t * t * (3 - 2 * t) * .6 + t * .4); return corta(foto, an * z, cx + iz, cy + ar)
def lee(i): q = cv2.imread(f"{a.tresd}/{a.id}-{i:04d}.png").astype(np.float32); q = cv2.resize(q, (AN, AL), interpolation=cv2.INTER_LANCZOS4) if q.shape[1] != AN else q; return np.repeat((q @ np.float32([.114, .587, .299]))[..., None], 3, 2) if a.bn else q
u = lee(N - 1); r = real(0).astype(np.float32); p = np.linspace(2, 98, 17); L_ = np.float32([.114, .587, .299]); z = slice(330, 1500); xa, ya = [np.maximum.accumulate(np.percentile(q[z] @ L_, p) + np.arange(17) * 1e-2) for q in (u, r)]; id_ = np.arange(256.); cu = np.interp(id_, np.r_[0, xa, 255], np.r_[0, ya, 255]) * a.fuerza + id_ * (1 - a.fuerza)  # luz pareja con la foto: solo brillo
cu = np.convolve(np.pad(cu, 12, mode="edge"), np.ones(25) / 25, "valid")
def cuadro(i):
    if i < N: q = np.clip(lee(i), 0, 255); l = (q @ L_)[..., None]; g = np.interp(l, id_, cu) / np.maximum(l, 1); x = q * np.clip(g, .3, 2.2)
    else: x = real(i - N).astype(np.float32)
    cv2.imwrite(f"{a.salida}/{i:04d}.png", np.clip(x + np.random.default_rng(i).uniform(-.5, .5, x.shape), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])
Q = [int(x) for x in a.cuadros.split(",")] if a.cuadros else range(N + a.fotos)
with ThreadPoolExecutor(4) as ex: list(ex.map(cuadro, Q))
print("listo", len(Q))
