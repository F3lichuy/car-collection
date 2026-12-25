"""Pule "Volkswagen jetta 2.0 TDI" (giuffridamassimino, Sketchfab): quita la malla dibujada encima y las piezas dobles, y le da materiales reales.
  python modelos/pulir_jetta.py jettaTDI.glb ../models/jetta-tdi.glb ../models/jetta-tdi-cerca.glb"""
import sys, json, struct, numpy as np, trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
ent, sal, ligero = sys.argv[1:4]
b = open(ent, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[20 + n + 8:]
def acc(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a["componentType"]]; k = {"VEC3": 3, "SCALAR": 1, "VEC2": 2, "VEC4": 4}[a["type"]]
    o = v.get("byteOffset", 0) + a.get("byteOffset", 0); s = v.get("byteStride", 0); w = np.dtype(t).itemsize * k
    if s and s != w: return np.lib.stride_tricks.as_strided(np.frombuffer(B, np.uint8, s * (a["count"] - 1) + w, o), (a["count"], w), (s, 1)).copy().view(t).reshape(-1, k)
    return np.frombuffer(B, t, a["count"] * k, o).reshape(-1, k)
def mat(n, c, m=0., r=.5, a=255): return PBRMaterial(name=n, baseColorFactor=[*c, a], metallicFactor=m, roughnessFactor=r, alphaMode="BLEND" if a < 255 else "OPAQUE", doubleSided=True)
M = {"pint": mat("body_paint", (28, 47, 74), .5, .3), "crom": mat("chrome", (205, 208, 212), 1, .14), "neg": mat("trim_black", (10, 10, 11), 0, .6), "vid": mat("glass_dark", (8, 11, 13), 0, .05, 170), "mica": mat("glass_clear", (200, 208, 212), 0, .03, 40),
     "roja": mat("tail_red", (140, 5, 7), 0, .1), "blanca": mat("lamp", (190, 194, 198), .9, .15), "ambar": mat("amber", (196, 92, 10), 0, .15), "int": mat("interior", (44, 43, 42), 0, .9), "int2": mat("interior_dark", (18, 18, 19), 0, .85), "techo": mat("interior_techo", (120, 117, 110), 0, .95),
     "plata": mat("interior_plata", (120, 122, 124), .6, .4), "placa": mat("plate", (222, 223, 219), 0, .5), "tire": mat("tire", (17, 17, 18), 0, .9), "rim": mat("rim", (188, 191, 196), .85, .28), "disco": mat("disc", (120, 122, 125), .9, .35)}
K = {0: "pint", 4: "pint", 2: "ambar", 5: "ambar", 6: "crom", 9: "placa", 10: "neg", 11: "crom", 12: "neg", 15: "int", 24: "blanca", 25: "roja", 43: "roja", 23: "techo", 30: "pint", 77: "pint", 29: "neg", 76: "neg", 46: "mica", 41: "crom", 42: "crom", 44: "crom", 13: "mica",
     36: "vid", 39: "vid", 60: "vid", 61: "vid", 75: "vid", 80: "vid", 81: "rim", 82: "tire", 83: "disco", 84: "disco", 85: "disco", 86: "neg"}
SOBRA = set(range(62, 75)) | {51}                       # interior repetido
P = {}
def pon(k, v, f, nn):
    if len(f): P.setdefault(k, []).append((v, f, nn))
R = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]], float); R[2] *= -1; R[0] *= -1     # archivo: x atrás, z arriba  ->  z al frente, y arriba
for me in j["meshes"]:
    for q in me["primitives"]:
        i = q.get("material")
        if q.get("mode", 4) != 4 or i in SOBRA: continue
        v = acc(q["attributes"]["POSITION"]).astype(float) @ R.T; nn = acc(q["attributes"]["NORMAL"]).astype(float) @ R.T; f = (acc(q["indices"]) if "indices" in q else np.arange(len(v))).reshape(-1, 3).astype(int)
        c = v[f].mean(1); k = K.get(i, "int2" if i in (17, 20, 21, 22, 19, 18, 52, 58, 48) else "plata")
        if i == 38: h = c[:, 2] < 1.45; pon("pint", v, f[h], nn); pon("blanca", v, f[~h], nn); continue     # manijas / interior de los faros
        pon(k, v, f, nn)
def junta(L): o = np.cumsum([0] + [len(a) for a, _, _ in L]); m = trimesh.Trimesh(np.vstack([a for a, _, _ in L]), np.vstack([f + x for (_, f, _), x in zip(L, o)]), vertex_normals=np.vstack([c for *_, c in L]), process=False); m.remove_unreferenced_vertices(); return m
def alisar(m, grados=38):
    """normales pesadas por área: los paneles grandes mandan y la lámina refleja sin arrugas"""
    _, pos = np.unique(np.round(m.vertices, 4), axis=0, return_inverse=True); pos = pos.ravel(); cr = np.cross(*(m.vertices[m.faces[:, k]] - m.vertices[m.faces[:, 0]] for k in (1, 2))); ar = np.linalg.norm(cr, axis=1); ok = ar > 1e-10; F = m.faces[ok]; cr = cr[ok]; ar = ar[ok]; fn = cr / ar[:, None]
    ref = m.vertex_normals[F].mean(1); g = np.sign((fn * ref).sum(1)); g[g == 0] = 1; fn *= g[:, None]          # caras volteadas: se orientan con la normal original
    esq = pos[F].ravel(); cara = np.repeat(np.arange(len(F)), 3); o = np.argsort(esq, kind="stable"); cor = np.split(o, np.flatnonzero(np.diff(esq[o])) + 1); N = np.zeros((len(esq), 3)); lim = np.cos(np.radians(grados))
    for h in cor: fs = cara[h]; A = fn[fs]; W = (A @ A.T > lim) * (ar[fs] ** 1.0)[None]; N[h] = W @ A
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; return trimesh.Trimesh(m.vertices[F.ravel()], np.arange(len(esq)).reshape(-1, 3), vertex_normals=N, process=False)
for nom, fuera in ((sal, ()), (ligero, ("int", "int2", "plata", "techo", "disco"))):
    S = trimesh.Scene()
    for k, L in P.items():
        if k in fuera: continue
        m = junta(L)
        if k == "crom":   # la insignia de atrás dice TSI y este es un TDI: se quita
            c = m.vertices[m.faces].mean(1); m.update_faces(~((c[:, 2] < -2.0) & (c[:, 0] < -.33) & (c[:, 1] < 1.0))); m.remove_unreferenced_vertices()
        if k in ("pint", "neg", "vid", "rim", "tire", "crom"): m = alisar(m)
        vn = np.array(m.vertex_normals); m = trimesh.Trimesh(m.vertices, m.faces, vertex_normals=vn, process=False); m.visual = TextureVisuals(material=M[k]); S.add_geometry(m, node_name=k, geom_name=k)
    d = S.export(file_type="glb"); n2 = struct.unpack("<I", d[12:16])[0]; J = json.loads(d[20:20 + n2]); J["asset"]["extras"] = j["asset"]["extras"]; t = json.dumps(J).encode(); t += b" " * (-len(t) % 4); d = struct.pack("<II", len(t), 0x4E4F534A) + t + d[20 + n2:]
    open(nom, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(nom, sum(len(g.faces) for g in S.geometry.values()), np.round(S.bounds, 2).tolist())
