"""Prepara "Volkswagen Passat 3D Scan" (grafi, Sketchfab): repinta la textura a 4K (pintura pareja con brillo, vidrio limpio, bordes nítidos), quita la matrícula y separa las ruedas.
  python modelos/preparar_passat.py ps.glb ../models/passat-b6.glb        (pide numpy, pillow, scipy)"""
import sys, json, struct, io, numpy as np
from PIL import Image
from scipy import ndimage as nd
ent, sal = sys.argv[1:3]; N = 4096
b = open(ent, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = J["accessors"][i]; v = J["bufferViews"][a["bufferView"]]; t = {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]]; k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]; o = v.get("byteOffset", 0) + a.get("byteOffset", 0); w = np.dtype(t).itemsize * k; s = v.get("byteStride", w)
    r = np.frombuffer(B, np.uint8, s * (a["count"] - 1) + w, o); return np.lib.stride_tricks.as_strided(r, (a["count"], w), (s, 1)).copy().view(t).reshape(-1, k)
def img(i): v = J["bufferViews"][J["images"][i]["bufferView"]]; o = v.get("byteOffset", 0); return Image.open(io.BytesIO(B[o:o + v["byteLength"]])).convert("RGB")
# --- malla: frente a +z, centrada; las ruedas aparte
P, U, Nn, F = [], [], [], []; k = 0
s = 4.774 / 4.789; R = np.eye(3)
import trimesh; esce = trimesh.load(ent); Ts = {g_: T for nd_ in esce.graph.nodes_geometry for T, g_ in [esce.graph[nd_]]}; T = list(Ts.values())[0]
for me in J["meshes"]:
    for p in me["primitives"]:
        A = p["attributes"]; v = acc(A["POSITION"]); P.append(v); U.append(acc(A["TEXCOORD_0"])); Nn.append(acc(A["NORMAL"])); F.append(acc(p["indices"]).reshape(-1, 3).astype(np.int64) + k); k += len(v)
P, U, Nn, F = map(np.vstack, (P, U, Nn, F)); P = P @ T[:3, :3].T; Nn = Nn @ T[:3, :3].T; Nn /= np.linalg.norm(Nn, axis=1)[:, None] + 1e-9
lo, hi = P.min(0), P.max(0); P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
rue = np.zeros(len(F), bool); cen = P[F].mean(1); info = []
for sx in (-1, 1):
    for z0 in (1.38, -1.32):
        q = (np.sign(P[:, 0]) == sx) & (abs(P[:, 2] - z0) < .16) & (P[:, 1] < .05); zc = np.median(P[q & (P[:, 1] < .012)][:, 2]); xs = P[q][:, 0]; ra = .328
        d = np.hypot(P[F][:, :, 1] - ra, P[F][:, :, 2] - zc).max(1); w = (d < ra * 1.03) & (np.sign(cen[:, 0]) == sx) & (abs(cen[:, 0]) > abs(xs).min() - .03); rue |= w; info.append((sx, round(float(zc), 3), round(float(abs(xs).min()), 2), round(float(abs(xs).max()), 2), int(w.sum())))
print("ruedas", info)
# --- textura a 4K: cada punto recibe su material según el color del escaneo Y su lugar en el coche
M = 2048; rng = np.random.default_rng(1); mapa = np.full((M, M, 3), np.nan, np.float32); rada = np.zeros((M, M), np.float32)
for _ in range(60):
    w = rng.dirichlet((1, 1, 1), len(F)).astype(np.float32); q = np.einsum("ij,ijk->ik", w, P[F]); u = np.einsum("ij,ijk->ik", w, U[F]) % 1; mapa[(u[:, 1] * M).astype(int) % M, (u[:, 0] * M).astype(int) % M] = q; rada[(u[:, 1] * M).astype(int) % M, (u[:, 0] * M).astype(int) % M] = rue + 1
ix = nd.distance_transform_edt(np.isnan(mapa[..., 0]), return_distances=False, return_indices=True); mapa = mapa[ix[0], ix[1]]; rada = rada[ix[0], ix[1]] == 2
gr = lambda x: np.repeat(np.repeat(x, N // M, 0), N // M, 1)
xx, yy, zz = (gr(mapa[..., k]) for k in range(3)); ax = abs(xx); rueda = gr(rada)
c0 = np.asarray(img(0), np.float32) / 255
g = lambda x, s: nd.gaussian_filter(x, s); esc = lambda x: np.asarray(Image.fromarray(x.astype(np.float32), "F").resize((N, N), Image.BICUBIC))
paso = lambda x, a, z: np.clip((x - a) / (z - a), 0, 1); suave = lambda m: paso(g(m.astype(np.float32), 1.8), .3, .7)
c = np.stack([esc(c0[..., k]) for k in range(3)], -1); lum = c.mean(-1); sat = c.max(-1) - c.min(-1)
col = np.clip(c + .8 * (c - np.stack([g(c[..., k], 5) for k in range(3)], -1)), 0, 1); r = np.full((N, N), .5, np.float32); met = np.zeros((N, N), np.float32)
def pon(m, a=None, ru=None, me=0.):
    global col, r, met
    if a is not None: a = np.asarray(a, np.float32); col = col * (1 - m[..., None]) + (a if a.ndim == 3 else a[None, None]) * m[..., None]
    if ru is not None: r = r * (1 - m) + ru * m; met = met * (1 - m) + me * m
rc = np.minimum(*[np.hypot(yy - .328, zz - z0) for z0 in (1.41, -1.295)])
def poli(px, py, pts):
    d = np.zeros(px.shape, bool); pts = np.array(pts)
    for (x1, y1), (x2, y2) in zip(pts, np.roll(pts, -1, 0)):
        if y1 != y2: d ^= ((py > y1) != (py > y2)) & (px < (x2 - x1) * (py - y1) / (y2 - y1) + x1)
    return d
faro = poli(zz, yy, [(1.872, .735), (1.885, .68), (1.905, .627), (2.02, .617), (2.10, .578), (2.30, .575), (2.30, .70), (2.12, .752), (1.90, .747)]) & (ax > .462 + (yy - .6) * .33) & (yy < .705 + (ax - .49) * .24)
roja = nd.binary_closing((zz < -1.95) & (yy > .82) & (c[..., 0] > c[..., 1] + .14), iterations=8); cala = nd.binary_fill_holes(roja) & (zz < -1.9) | (zz < -2.0) & (np.hypot(ax - .66, yy - .932) < .078)
cab = (yy > .93) & (ax < .78)                                             # cabina
pint = (lum > np.where(yy > 1.3, .27, .345)) & (sat < .17) & (yy > .27) & ~((zz < -1.6) & (yy < .487)) & ~faro & ~cala & ~rueda & ~((rc < .385) & (ax < .87)) & ~((yy < .32) & (zz < 1.5))
pint &= ~((zz > 2.05) & (ax < .36) & (yy < .70) & (lum < .42))             # parrilla
vid = (lum < .27) & (yy > .90) & ((ax < .80)) & ~((yy > 1.36) & (ax > .5)) & (sat < .2) & ~((zz < -2.0) & (yy < 1.0))
vid = nd.binary_opening(nd.binary_closing(vid, iterations=10), iterations=5); pint &= ~vid; pint = nd.binary_opening(nd.binary_closing(pint, iterations=3), iterations=4)
bajo = (yy < .30) | ((zz < -1.6) & (yy < .487)) | ((rc < .385) & (ax < .87)); mrueda = rueda
rel = np.clip(lum / np.maximum(g(lum, 22), .05), .3, 1.1); rel = np.where(rel > .9, 1, rel / .9)      # uniones entre láminas
pon(suave(bajo & ~rueda), np.stack([lum * .16] * 3, -1), .85); osc = suave((lum < .345) & ~vid & ~bajo & ~rueda & ~faro & ~cala & (sat < .15)); pon(osc, np.stack([lum * .32] * 3, -1), .55)
pon(suave(pint), np.array([.66, .675, .69]) * rel[..., None], .27, .5); pon(suave(vid), [.012, .015, .017], .03)
pon(suave(faro), np.clip((col - .30) * 1.5 + .34, 0, 1), .06, .25); pon(suave(cala), np.clip((col - .1) * 1.15, 0, 1), .08)
lla = rueda & (rc > .232); pon(suave(lla), np.stack([.02 + lum * .16] * 3, -1), .88); rin = rueda & (rc <= .232); pon(suave(rin & (lum > .36)), np.stack([.62 * rel] * 3, -1), .28, .85); pon(suave(rin & (lum <= .36)), np.stack([lum * .4] * 3, -1), .6)
for q in ((zz > 2.1) & (ax < .262) & (yy > .385) & (yy < .505), (zz < -2.1) & (ax < .243) & (yy > .668) & (yy < .797)): pon(suave(q), [.8, .8, .78], .5)
def png(a, f, **k): z = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(z, f, **k); return z.getvalue()
T1 = png(col, "JPEG", quality=93); T2 = png(np.stack([np.ones_like(r), np.clip(r, .03, 1), met], -1), "JPEG", quality=92)
def parte(f): u, i = np.unique(f, return_inverse=True); return P[u].astype("<f4"), Nn[u].astype("<f4"), U[u].astype("<f4"), i.reshape(-1).astype("<u4")
bin_, bv, ac, prims = b"", [], [], []
def mete(d, **x):
    global bin_; bv.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(d))); bin_ += d + b"\0" * (-len(d) % 4); return len(bv) - 1
for mt, f in ((0, F[~rue]), (1, F[rue])):
    v, nn, u, i = parte(f); a = {}
    for nom, d, t in (("POSITION", v, "VEC3"), ("NORMAL", nn, "VEC3"), ("TEXCOORD_0", u, "VEC2")): ac.append(dict(bufferView=mete(d.tobytes()), componentType=5126, count=len(d), type=t, **({"min": v.min(0).tolist(), "max": v.max(0).tolist()} if t == "VEC3" and nom == "POSITION" else {}))); a[nom] = len(ac) - 1
    ac.append(dict(bufferView=mete(i.tobytes()), componentType=5125, count=len(i), type="SCALAR")); prims.append(dict(attributes=a, indices=len(ac) - 1, material=mt))
i1, i2 = mete(T1), mete(T2); pb = dict(baseColorTexture={"index": 0}, metallicRoughnessTexture={"index": 1})
G = dict(asset=dict(version="2.0", extras=J["asset"]["extras"]), scene=0, scenes=[{"nodes": [0, 1]}], nodes=[{"mesh": 0, "name": "carroceria"}, {"mesh": 1, "name": "ruedas"}], meshes=[{"primitives": [prims[0]]}, {"primitives": [prims[1]]}], accessors=ac, bufferViews=bv, buffers=[{"byteLength": len(bin_)}],
         images=[dict(bufferView=i1, mimeType="image/jpeg"), dict(bufferView=i2, mimeType="image/jpeg")], samplers=[dict(magFilter=9729, minFilter=9987)], textures=[dict(source=0, sampler=0), dict(source=1, sampler=0)], extensionsUsed=["KHR_materials_clearcoat"],
         materials=[dict(name="escaneo", doubleSided=True, pbrMetallicRoughness=pb, extensions={"KHR_materials_clearcoat": dict(clearcoatFactor=.8, clearcoatRoughnessFactor=.06)}), dict(name="tire", doubleSided=True, pbrMetallicRoughness=pb)])
t = json.dumps(G).encode(); t += b" " * (-len(t) % 4); d = struct.pack("<II", len(t), 0x4E4F534A) + t + struct.pack("<II", len(bin_), 0x004E4942) + bin_; open(sal, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(sal, len(F), round(len(d) / 1e6, 1), "MB", "pintura", round(float(pint.mean()), 3), "vidrio", round(float(vid.mean()), 3))
