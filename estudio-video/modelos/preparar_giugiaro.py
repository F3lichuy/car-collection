"""Prepara los dos coches de Giugiaro que acompañan al Giulia: DeLorean DMC-12 (DedRam) y Golf 1974 (YunaOthmer), los dos de Sketchfab. Materiales reales y malla más ligera.
  python modelos/preparar_giugiaro.py delorean|golf entrada.glb salida.glb        (pide trimesh y fast-simplification)"""
import sys, json, struct, numpy as np, trimesh, fast_simplification as fs
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
cual, ent, sal = sys.argv[1:4]
def mat(n, c, m=0., r=.5, a=255): return PBRMaterial(name=n, baseColorFactor=[*c, a], metallicFactor=m, roughnessFactor=r, alphaMode="BLEND" if a < 255 else "OPAQUE", doubleSided=True)
C = dict(acero=mat("acero", (178, 180, 181), .92, .33), plas=mat("plastico", (16, 16, 17), 0, .55), tire=mat("tire", (15, 15, 16), 0, .85), rim=mat("rim", (178, 181, 185), .9, .28), vid=mat("vidrio", (7, 9, 11), 0, .04), faro=mat("lamp", (222, 226, 230), .3, .12), rojo=mat("tail_red", (120, 5, 8), 0, .12),
         ambar=mat("ambar", (205, 82, 6), 0, .15), blanco=mat("blanco", (205, 205, 200), 0, .15), placa=mat("plate", (222, 222, 218), 0, .45), crom=mat("chrome", (205, 208, 212), 1, .1), pint=mat("body_paint", (190, 120, 10), .1, .3), int_=mat("interior", (26, 25, 24), 0, .85), gris=mat("gris", (70, 72, 74), .5, .4), mica=mat("mica", (230, 235, 238), 0, .03, 60), vt=mat("vidrio", (9, 12, 14), 0, .03, 170))
D = {"material_0": "gris", "Material.010": "plas", "Material.009": "plas", "Material.001": "gris", "Material.008": "placa", "Material.007": "plas", "Material.030": "ambar", "Material.034": "plas", "Material.016": "vid", "Material.003": "rojo", "Material.014": "rojo", "Material.015": "ambar", "Material.018": "rojo", "Material.023": "blanco", "Material.024": "plas",
     "Material.025": "crom", "Material.026": "plas", "Material.032": "plas", "Material.028": "vid", "Material.033": "acero", "Material.031": "faro", "Material.035": "tire", "Material.036": "rim"}
G = {"Material_38": "crom", "Material_44": "plas", "Material_49": "rojo", "Material_51": "rojo", "Material_53": "rojo", "Box005__0": "int_", "Material_46": "mica", "Material_39": "plas", "Material_43": "rim", "Material_50": "plas", "Material_47": "vt", "Material_52": "faro", "Material_35": "pint"}
K, larg, tope = (D, 4.267, 60000) if cual == "delorean" else (G, 3.705, 70000)
s = trimesh.load(ent); P = {}
for nd in s.graph.nodes_geometry:
    T, g = s.graph[nd]; q = s.geometry[g]; A = T[:3, :3]; v = q.vertices @ A.T + T[:3, 3]; nn = q.vertex_normals @ np.linalg.inv(A); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-12; P.setdefault(K[q.visual.material.name], []).append((v, q.faces if np.linalg.det(A) > 0 else q.faces[:, ::-1], nn, q.visual.material.name))
V = np.vstack([v for L in P.values() for v, *_ in L]); lo, hi = V.min(0), V.max(0); e = larg / (hi - lo).max(); c = (lo + hi) / 2; c[1] = lo[1]; S = trimesh.Scene(); tot = 0
if cual == "golf":                                                     # las llantas vienen junto con los plásticos: se apartan por su lugar
    L = []; W = []
    for v, f, nn, n in P["plas"]:
        if n != "Material_44": L.append((v, f, nn, n)); continue
        w = (v - c) * e; t = w[f]; r = np.minimum(*[np.hypot(t[..., 0] - x0, t[..., 1] - .29).max(1) for x0 in (-1.262, 1.140)]) 
        es = (r < .31) & (abs(t[..., 2]).min(1) > .5); W.append((v, f[es], nn, n)); L.append((v, f[~es], nn, n))
    P["plas"], P["tire"] = L, [x for x in W if len(x[1])]
    R = []
    for v, f, nn, n in P["rojo"]: d = v[f][..., 0].mean(1) > 0; R.append((v, f[~d], nn, n)); P.setdefault("ambar", []).append((v, f[d], nn, n))   # adelante van ámbar
    P["rojo"] = R
for k, L in P.items():
    o = np.cumsum([0] + [len(x[0]) for x in L]); v = np.vstack([x[0] for x in L]); f = np.vstack([x[1] + a for x, a in zip(L, o)]); nn = np.vstack([x[2] for x in L]); v = (v - c) * e
    if len(f) > tope and k not in ("acero", "pint"):
        m = trimesh.Trimesh(v, f, process=True); m.merge_vertices(digits_vertex=5, merge_norm=True, merge_tex=True); a, b = fs.simplify(m.vertices.astype(np.float32), m.faces.astype(np.int32), target_count=tope, agg=3); m = trimesh.graph.smooth_shade(trimesh.Trimesh(a, b, process=False), angle=np.radians(35)); v, f, nn = np.array(m.vertices), np.array(m.faces), np.array(m.vertex_normals)
    m = trimesh.Trimesh(v, f, vertex_normals=nn, process=False); m.remove_unreferenced_vertices(); m.visual = TextureVisuals(material=C[k]); S.add_geometry(m, node_name=k, geom_name=k); tot += len(f)
b = open(ent, "rb").read(); ex = json.loads(b[20:20 + struct.unpack("<I", b[12:16])[0]])["asset"]["extras"]; d = S.export(file_type="glb"); n2 = struct.unpack("<I", d[12:16])[0]; J = json.loads(d[20:20 + n2]); J["asset"]["extras"] = ex; t = json.dumps(J).encode(); t += b" " * (-len(t) % 4)
d = struct.pack("<II", len(t), 0x4E4F534A) + t + d[20 + n2:]; open(sal, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(sal, tot, round(len(d) / 1e6, 1), "MB", np.round(S.bounds, 2).tolist())
