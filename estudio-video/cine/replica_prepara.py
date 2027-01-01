"""Separa una foto real en capas para poder recrearla en 3D: recorta a cada persona u objeto (SAM), rellena lo que tapaban (LaMa) y calcula dónde pisa cada quien con la cámara de la foto.
   python cine/replica_prepara.py REPLICA.json CARPETA_MODELOS_ONNX SALIDA   (los .onnx: sam/vision_encoder, sam/prompt_encoder_mask_decoder, lama)"""
import json, sys, os, cv2, numpy as np, onnxruntime as ort
J = json.load(open(sys.argv[1])); J.get("sin_silueta") and J.pop("silueta"); MO, SA = sys.argv[2:4]; os.makedirs(SA, exist_ok=True); im = cv2.imread(J["foto"]); H, W = im.shape[:2]; so = ort.SessionOptions(); so.intra_op_num_threads = 4
sesion = lambda: (ort.InferenceSession(f"{MO}/sam/vision_encoder.onnx", so), ort.InferenceSession(f"{MO}/sam/prompt_encoder_mask_decoder.onnx", so)); E = De = None; cache = {}
def sam(caja, si, no):  # caja en px de la foto: el recorte se agranda para tener buen filo
    global E, De
    if E is None: E, De = sesion()
    x0, y0, x1, y1 = [int(v) for v in caja]; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1); s = 1024 / max(x1 - x0, y1 - y0); k = (x0, y0, x1, y1)
    if k not in cache:
        r = cv2.resize(im[y0:y1, x0:x1], None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)[:1024, :1024, ::-1].astype(np.float32); r = (r - [123.675, 116.28, 103.53]) / [58.395, 57.12, 57.375]; p = np.zeros((1024, 1024, 3), np.float32); p[:r.shape[0], :r.shape[1]] = r; cache[k] = E.run(None, {"pixel_values": p.transpose(2, 0, 1)[None]})
    e, pe = cache[k]; P = np.array([[(x - x0) * s, (y - y0) * s] for x, y in si + no], np.float32)[None, None]; L = np.array([1] * len(si) + [0] * len(no), np.int64)[None, None]
    q, m = De.run(None, dict(input_points=P, input_labels=L, image_embeddings=e, image_positional_embeddings=pe)); m = m[0, 0]; j = int(np.argmax(q[0, 0]))
    g = cv2.resize(m[j], (1024, 1024), interpolation=cv2.INTER_CUBIC)[:int(round((y1 - y0) * s)), :int(round((x1 - x0) * s))]; g = cv2.resize(g, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA); o = np.zeros((H, W), np.float32); o[y0:y1, x0:x1] = 1 / (1 + np.exp(-np.clip(g, -30, 30))); return o, float(q[0, 0, j])
def limpia(m):  # se queda con los pedazos grandes y tapa hoyitos
    b = (m > .5).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(b); g = st[1:, 4].max() if n > 1 else 0; ok = np.isin(l, [i for i in range(1, n) if st[i, 4] > .06 * g]).astype(np.uint8); return np.where(cv2.dilate(ok, np.ones((5, 5), np.uint8)) > 0, m, 0)
LA = ort.InferenceSession(f"{MO}/lama.onnx", so)
def rellena(a, m):  # a: foto; m: 0/1 — por ventanas alrededor de cada hueco; de grueso a fino
    a = a.copy(); m = (m > 0).astype(np.uint8)
    if not m.any(): return a
    f = max(W, H) / 512; d = lambda q, i: cv2.resize(q, (512, 512), interpolation=i); r = LA.run(None, {"image": (d(a, cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255).transpose(2, 0, 1)[None], "mask": (d(m, cv2.INTER_NEAREST) > 0).astype(np.float32)[None, None]})[0][0].transpose(1, 2, 0)[..., ::-1]
    r = r * (255 if r.max() <= 1.5 else 1); g = cv2.resize(np.ascontiguousarray(r), (W, H), interpolation=cv2.INTER_CUBIC); s = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)[..., None]; s = np.where(m[..., None] > 0, 1, s * 0); return np.clip(a * (1 - s) + g * s, 0, 255).astype(np.uint8)
C = J["camara"]; R = np.array(C["R"]); Cc = np.array(C["C"]); rayo = lambda x, y: R.T @ np.array([(x - C["cx"]) / C["f"], (y - C["cy"]) / C["f"], 1.])
M = {}
for c in J["capas"]:
    m = np.zeros((H, W), np.float32)
    for k in c["partes"]:
        if "poligono" in k: q = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(q, [np.int32(np.array(k["poligono"]) * 4)], 255); m = np.maximum(m, cv2.resize(q, (W, H), interpolation=cv2.INTER_AREA) / 255.); continue
        q, s = sam(k["caja"], k["si"], k.get("no", [])); m = np.maximum(m, limpia(q)); print(c["id"], "confianza", round(s, 3), "área", int((q > .5).sum()))
    for x0, y0, x1, y1 in c.get("quita", []): m[y0:y1, x0:x1] = 0
    M[c["id"]] = m
if J.get("silueta"): s = cv2.imread(J["silueta"], cv2.IMREAD_UNCHANGED); s = cv2.resize(s[..., 3], (W, H)) > 60
ker = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); coche = (M["coche"] > .4) | (s if J.get("silueta") else False); tapa = cv2.dilate(coche.astype(np.uint8), ker(2 * int(W / 130) + 1))
for x0, y0, x1, y1 in J.get("borra", []): tapa[y0:y1, x0:x1] = 1
sal = []
for i, c in enumerate([c for c in J["capas"] if c["id"] != "coche"]):  # de la más cercana a la más lejana
    m = M[c["id"]]; pr = m.copy(); a = im
    if c.get("completa"):  # detrás había más de esto: se rellena
        b = (m > .5).astype(np.uint8); pt = cv2.findNonZero(b); hu = cv2.fillConvexPoly(np.zeros_like(b), cv2.convexHull(pt), 1); ex = hu & tapa if not c.get("completa") == "todo" else b & tapa; a = rellena(im, tapa); pr = np.maximum(m, cv2.GaussianBlur(ex.astype(np.float32), (0, 0), 1))
    al = np.clip((cv2.GaussianBlur(pr, (0, 0), .7) - .35) / .5, 0, 1)
    bo = cv2.erode((pr > .5).astype(np.uint8), ker(5)); fu = cv2.inpaint(a, ((1 - bo) & cv2.dilate((pr > .3).astype(np.uint8), ker(9))).astype(np.uint8), 4, cv2.INPAINT_TELEA) if not c.get("completa") else a  # el filo toma el color de adentro: sin halo del fondo
    ys, xs = np.where(al > .02); x0, x1, y0, y1 = max(0, xs.min() - 3), min(W, xs.max() + 4), max(0, ys.min() - 3), min(H, ys.max() + 4); cv2.imwrite(f"{SA}/{c['id']}.png", np.dstack([fu, (al * 255).astype(np.uint8)])[y0:y1, x0:x1])
    if "dist" in c: z = c["dist"]
    else: d = rayo(*c["pisa"]); t = -Cc[2] / d[2]; z = t  # profundidad a lo largo del eje de la cámara
    sal.append(dict(id=c["id"], px=[int(x0), int(y0), int(x1), int(y1)], z=float(z))); tapa |= cv2.dilate((m > .3).astype(np.uint8), ker(2 * int(W / c.get('orilla', 110)) + 1)); print(c["id"], "profundidad", round(float(z), 2), "m")
cv2.imwrite(f"{SA}/fondo.png", rellena(im, tapa)); cv2.imwrite(f"{SA}/original.png", im); x = im.copy(); x[tapa > 0] = (x[tapa > 0] * .3 + np.array([255, 0, 255]) * .7).astype(np.uint8); cv2.imwrite(f"{SA}/tapado.jpg", x)
piso = [];
for x, y in J["horizonte"]: d = rayo(x, y); t = -Cc[2] / d[2]; piso.append((Cc + d * t)[:2].tolist()) if t > 0 else print("no toca el piso", x, y)
json.dump(dict(w=W, h=H, camara=C, capas=sal, pared=piso, **{k: J[k] for k in J if k not in ("foto", "camara", "capas", "horizonte", "silueta")}), open(f"{SA}/mundo.json", "w"), indent=1); print("listo", piso)
