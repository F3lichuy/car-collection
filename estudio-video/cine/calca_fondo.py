"""Prepara la foto para cine/calca.py: borra el coche con LaMa y agranda el lienzo para que alcance en vertical.
   python cine/calca_fondo.py ESCENA.json CARPETA LAMA.onnx     (LaMa: huggingface.co/Carve/LaMa-ONNX, Apache 2.0)"""
import cv2, numpy as np, json, sys, os, onnxruntime as ort
E = json.load(open(sys.argv[1])); D = sys.argv[2]; os.makedirs(D, exist_ok=True); ses = ort.InferenceSession(sys.argv[3]); r = np.random.default_rng(1)
im = cv2.imread(E["foto"]); H, W = im.shape[:2]; ar, ab, iz, de = E["lienzo"]; T = np.zeros((H + ar + ab, W + iz + de, 3), np.uint8); T[ar:ar + H, iz:iz + W] = im; falta = np.full(T.shape[:2], 255, np.uint8); falta[ar + 9 * (ar > 0):ar + H - 9 * (ab > 0), iz + 9 * (iz > 0):iz + W - 9 * (de > 0)] = 0  # 9 px hacia dentro: el borde del escaneo es oscuro
def lama(x, m):  # x, m de cualquier tamaño
    h, w = x.shape[:2]; a = cv2.resize(x, (512, 512), interpolation=cv2.INTER_AREA)[..., ::-1]; b = (cv2.resize(m, (512, 512), interpolation=cv2.INTER_NEAREST) > 0).astype(np.float32)
    y = ses.run(None, {"image": (a.astype(np.float32) / 255).transpose(2, 0, 1)[None], "mask": b[None, None]})[0][0].transpose(1, 2, 0)[..., ::-1]; y = np.clip(y if y.max() > 2 else y * 255, 0, 255); return cv2.resize(np.ascontiguousarray(y), (w, h), interpolation=cv2.INTER_CUBIC)
def rellena(T, m, zona, muestra):
    x0, y0, x1, y1 = zona; q = T[y0:y1, x0:x1]; k = m[y0:y1, x0:x1]
    if not k.any(): return
    y = lama(q, cv2.dilate(k, np.ones((7, 7)))); a, b, c, d = [int(v) for v in muestra]; ref = im[b:d, a:c].astype(np.float32); ref = ref - cv2.GaussianBlur(ref, (0, 0), 3)  # al agrandar se pierde el grano: se repone con el de una zona parecida
    n = np.tile(np.concatenate([np.concatenate([ref, ref[:, ::-1]], 1), np.concatenate([ref[::-1], ref[::-1, ::-1]], 1)], 0), (k.shape[0] // ref.shape[0] // 2 + 1, k.shape[1] // ref.shape[1] // 2 + 1, 1))[:k.shape[0], :k.shape[1]]
    al = cv2.GaussianBlur((k > 0).astype(np.float32), (0, 0), 2.5)[..., None]; al = np.maximum(al, (k > 0)[..., None] * 1.0); T[y0:y1, x0:x1] = np.clip(np.where(k[..., None] > 0, y + n * E.get('grano', 0.6), q) * al + q * (1 - al), 0, 255).astype(np.uint8); m[y0:y1, x0:x1] = 0
foto = T.copy(); mf = falta.copy(); mc = np.zeros_like(falta)
for p in E["borra"]: cv2.fillPoly(mc, [np.int32(p) + np.int32([iz, ar])], 255)
fondo = T.copy()
if E.get("fuga"):  # calle y muro siguen hacia el punto de fuga: lo tapado se copia de lo visible más cerca de la fuga (o más lejos), con la perspectiva exacta
    fx, fy = E["fuga"][0] + iz, E["fuga"][1] + ar; Y, X = np.mgrid[0:T.shape[0], 0:T.shape[1]].astype(np.float32); pend = mc > 0; ok0 = ((mc == 0) & (falta == 0)).astype(np.uint8) * 255; ok0 = cv2.erode(ok0, np.ones((9, 9))); peso = cv2.GaussianBlur((mc > 0).astype(np.float32), (0, 0), 3)[..., None]; cap = T.copy()
    zona = np.zeros_like(mc); cv2.fillPoly(zona, [np.int32(E["fuga_zona"]) + np.int32([iz, ar])], 255); pend &= zona > 0; hecho = pend.copy(); dist = np.minimum(cv2.distanceTransform(ok0, cv2.DIST_L2, 5), 45) / 45; sw = np.zeros(mc.shape, np.float32); sc = np.zeros(T.shape, np.float32)
    # el tono grueso se empareja: cada copia lleva solo su textura sobre un tono promedio de su misma línea de fuga
    for i, e in enumerate(E["fuga_escalas"]):
        a, b = fx + (X - fx) * e, fy + (Y - fy) * e; w = cv2.remap(dist, a, b, cv2.INTER_LINEAR, borderValue=0) ** 2 * 0.03 ** i; sc += cv2.remap(T, a, b, cv2.INTER_LANCZOS4).astype(np.float32) * w[..., None]; sw += w
    pend &= sw <= 1e-14; q = hecho & ~pend; todo = sw > 1e-14; cap[todo] = np.clip(sc[todo] / sw[todo][:, None], 0, 255)
    q8 = (q * 255).astype(np.uint8); mm = cv2.GaussianBlur((ok0 > 0).astype(np.float32), (0, 0), 60)[..., None]; lisa = cv2.GaussianBlur(T.astype(np.float32) * (ok0 > 0)[..., None], (0, 0), 60) / np.maximum(mm, 1e-4)
    calle = np.zeros_like(mc); cv2.fillPoly(calle, [np.int32(E["calle"]) + np.int32([iz, ar])], 255); kc = cv2.GaussianBlur(calle.astype(np.float32) / 255, (0, 0), 6)[..., None]; mc2 = ((calle > 0) & (ok0 > 0)).astype(np.float32); mm = cv2.GaussianBlur(mc2, (0, 0), 70)[..., None]; lisa = cv2.GaussianBlur(T.astype(np.float32) * mc2[..., None], (0, 0), 70) / np.maximum(mm, 1e-4)
    mq = cv2.GaussianBlur((calle > 0).astype(np.float32), (0, 0), 25)[..., None]; bc = cv2.GaussianBlur(cap.astype(np.float32) * (calle > 0)[..., None], (0, 0), 25) / np.maximum(mq, 1e-4); cap = np.clip(cap + (lisa - bc) * kc * 0.85, 0, 255).astype(np.uint8)
    hecho &= ~pend; sua = cv2.GaussianBlur(cv2.dilate(hecho.astype(np.float32), np.ones((41, 41))), (0, 0), 14) * kc[..., 0] * todo * (falta == 0); sua[hecho] = 1; fondo = np.clip(fondo * (1 - sua[..., None]) + cap.astype(np.float32) * sua[..., None], 0, 255).astype(np.uint8); mc[hecho] = 0; print("por perspectiva", int(hecho.sum()), "faltan", int(pend.sum()))
m = np.maximum(falta, mc)
if E.get("refleja"):  # arriba y abajo se continúa en espejo (así también se puede hacer con cada cuadro de un video)
    a0, a1 = iz + 9, iz + W - 9; cc = mc.copy(); mc0 = np.maximum(mc, 0); rellena(fondo, mc0, [iz, ar, iz + W, ar + H], E["zonas"][0][1]); fondo[:ar + 2, a0:a1] = fondo[ar + 2:2 * ar + 4, a0:a1][::-1]; fondo[ar + H - 2:, a0:a1] = fondo[ar + H - 4 - ab:ar + H - 2, a0:a1][::-1]
    T[:ar + 2, a0:a1] = T[ar + 2:2 * ar + 4, a0:a1][::-1]; T[ar + H - 2:, a0:a1] = T[ar + H - 4 - ab:ar + H - 2, a0:a1][::-1]; m[:, a0:a1] = 0; mf[:, a0:a1] = 0; foto = T
    if de > 100: fondo[:, a1 - 2:a1 - 2 + de] = fondo[:, a1 - 4 - de:a1 - 4][:, ::-1]; m[:, a1 - 2:a1 - 2 + de] = 0
for z in E["zonas"]:  # [x0,y0,x1,y1 del lienzo], [muestra de grano en la foto]
    rellena(fondo, m, z[0], z[1])
if E.get("cielo"):  # el cielo inventado conserva el tono del real
    y1 = ar + 10; c = T[ar + 10:ar + 90, iz + 10:iz + W - 10].reshape(-1, 3).mean(0); b = cv2.GaussianBlur(cv2.medianBlur(cv2.resize(fondo[:ar + 40], None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA), 5), (0, 0), 6).astype(np.float32); b = cv2.resize(b, (fondo.shape[1], ar + 40)); k = np.clip((ar + 30 - np.arange(ar + 40)) / 60, 0, 1)[:, None, None]; k = np.minimum(k, 1)
    fondo[:ar + 40] = np.clip(fondo[:ar + 40] + (c - b) * k, 0, 255)
if E.get("bn"): fondo = cv2.merge([cv2.cvtColor(fondo, cv2.COLOR_BGR2GRAY)] * 3); T = cv2.merge([cv2.cvtColor(T, cv2.COLOR_BGR2GRAY)] * 3)
cv2.imwrite(f"{D}/fondo.png", fondo)
g = np.where(mf[..., None] > 0, fondo, T); cv2.imwrite(f"{D}/foto.png", g); print("lienzo", fondo.shape, "sin llenar", int((m > 0).sum()))
