"""Detalla el Jetta Mk5 (CC BY, Plate Models): ruedas, líneas de puertas, manijas, interior, pasos de rueda y placas.
  pip install trimesh numpy scipy rtree ;  python modelos/detallar_jetta.py jetta.glb rin.glb salida.glb
Medidas reales del Jetta Mk5: 4.554 m de largo, 2.578 m entre ejes, llanta 205/55 R16."""
import sys, numpy as np, trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
ent, rin, sal = sys.argv[1:4]
K = 4.554 / 357.0; CX = (108.29 + 253.92) / 2; BASE = 16.25 - 0.155 / K  # la carrocería empieza a 15.5 cm del piso
def mat(n, c, m=0., r=.5, a=255): return PBRMaterial(name=n, baseColorFactor=[*c, a], metallicFactor=m, roughnessFactor=r, alphaMode="BLEND" if a < 255 else "OPAQUE", doubleSided=True)
M = {"pint": mat("body_paint", (150, 155, 160), .5, .3), "crom": mat("chrome", (215, 218, 222), 1, .12), "neg": mat("trim_black", (9, 9, 10), 0, .55), "vid": mat("glass_dark", (7, 9, 11), 0, .05, 238),
     "faro": mat("lamp", (150, 154, 158), 1, .1), "faro_n": mat("lamp_housing", (52, 55, 58), .6, .3), "mica": mat("glass_clear", (150, 160, 168), 0, .03, 38), "roja": mat("tail_red", (150, 6, 8), 0, .12), "blanca": mat("tail_white", (225, 215, 215), .2, .15),
     "linea": mat("shutline", (4, 4, 5), 0, .9), "tire": mat("tire", (17, 17, 18), 0, .88), "rim": mat("rim", (190, 193, 198), .9, .28), "int": mat("interior", (22, 22, 24), 0, .9), "placa": mat("plate", (225, 226, 222), 0, .5)}
CUAL = {"Material": "pint", "Material.001": "crom", "Material.002": "neg", "Material.003": "vid", "Material.005": "faro", "Material.006": "blanca", "Material.007": "roja", "Material.008": "roja"}
S = trimesh.Scene(); n = [0]
def pon(m, k, T=None):
    m = m.copy()
    if T is not None: m.apply_transform(T)
    v = m.vertex_normals.copy(); m = trimesh.Trimesh(m.vertices, m.faces, vertex_normals=v, process=False); m.visual = TextureVisuals(material=M[k]); n[0] += 1; S.add_geometry(m, node_name=f"{k}_{n[0]}", geom_name=f"{k}_{n[0]}")
src = trimesh.load(ent); cuerpo = None
for nodo in src.graph.nodes_geometry:
    T, g = src.graph[nodo]; m = src.geometry[g]; vn = m.vertex_normals @ np.linalg.inv(T[:3, :3]); vn /= np.linalg.norm(vn, axis=1)[:, None] + 1e-9
    v = trimesh.transform_points(m.vertices, T); v = (v - [CX, BASE, -178.5]) * K; q = trimesh.Trimesh(v, m.faces, vertex_normals=vn, process=False)
    k = CUAL[m.visual.material.name]
    if "Headlight_glass" in nodo: k = "mica"
    if "floor" in nodo: k = "faro_n"
    if "Headlight_light" in nodo or "Foglight_P" in nodo: k = "faro"
    if "logo" in nodo.lower() or "Text" in nodo: k = "crom"
    if nodo.startswith("Grill_2"): q.vertices = q.vertices + [0, 0, .022]  # la boca negra se encimaba con el cromo
    if "body" in nodo: cuerpo = q
    q.visual = TextureVisuals(material=M[k]); n[0] += 1; S.add_geometry(q, node_name=f"{k}_{n[0]}", geom_name=f"{k}_{n[0]}")
U = lambda y, z: ((y - BASE) * K, (z + 178.5) * K)      # de unidades del archivo a metros
# --- arcos: huecos en el borde inferior de la carrocería
ejes = [1.387 - 2.578, 1.387]                          # centro del arco delantero del modelo y distancia real entre ejes
def lado(y, z, s):
    p, _, t = cuerpo.ray.intersects_location([[s * 3, y, z]], [[-s, 0, 0]], multiple_hits=False); return (p[0], cuerpo.face_normals[t[0]]) if len(p) else None
def cinta(rayos, ancho=.0055, k="linea", sube=.0016):
    """tira pegada a la superficie que sigue los puntos donde pegan los rayos"""
    P = [x for x in rayos if x is not None]
    if len(P) < 3: return
    p = np.array([a for a, _ in P]); nn = np.array([b for _, b in P])
    for _ in range(3): nn[1:-1] = (nn[:-2] + nn[1:-1] * 2 + nn[2:]) / 4
    nn /= np.linalg.norm(nn, axis=1)[:, None]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; b = np.cross(t, nn); b /= np.linalg.norm(b, axis=1)[:, None] + 1e-9
    v = np.vstack([p + b * ancho / 2 + nn * sube, p - b * ancho / 2 + nn * sube]); N = len(p); f = [q for i in range(N - 1) for q in ([i, i + 1, N + i], [i + 1, N + i + 1, N + i])]
    m = trimesh.Trimesh(v, f, vertex_normals=np.vstack([nn, nn]), process=False); pon(m, k)
def curva(pts, paso=.012):
    p = np.array(pts, float); o = []
    P = np.vstack([p[0], p, p[-1]])
    for i in range(1, len(P) - 2):
        m = max(2, int(np.linalg.norm(P[i + 1] - P[i]) * (K if np.abs(p).max() > 10 else 1) / paso))
        for u in np.linspace(0, 1, m, endpoint=False):
            a, b, c, e = P[i - 1], P[i], P[i + 1], P[i + 2]; r = .35; o.append((1 - u) * b + u * c if False else b + u * (c - a) * r + u * u * (-2 * r * -a * 0 + (3 * (c - b) - 2 * r * (c - a) - r * (e - b))) + u ** 3 * (2 * (b - c) + r * (c - a) + r * (e - b)))
    return np.array(o + [p[-1]])
# puntos (y, z) en unidades del archivo, vistos de lado
PUERTAS = [[(77, -96), (60, -101), (40, -103), (27, -104), (22.5, -108), (22, -118), (22, -188)], [(80, -189.5), (60, -189.5), (40, -189.5), (22, -189.5)],
           [(22, -189.5), (22, -232), (24, -238), (32, -243), (45, -247), (55, -254), (63, -262), (81, -266)]]
DEFENSA = [[(50, -34), (46, -40), (42, -48)], [(63, -338), (56, -330), (50, -322)]]
for s in (-1, 1):
    for c in PUERTAS + DEFENSA: cinta([lado(*U(y, z), s) for y, z in curva(c)])
    for z in (-178, -254):
        r = lado(*U(71, z), s)
        if r is None: continue
        a = np.arctan2(r[1][1], abs(r[1][0])); T = trimesh.transformations.rotation_matrix(s * a, [0, 0, 1]); T[:3, 3] = r[0]
        h = trimesh.creation.capsule(height=.14, radius=.013, count=[12, 12]); h.apply_translation([0, 0, 0]); h.apply_scale([.9, 1.1, 1]); h.apply_translation([s * .017, 0, 0]); pon(h, "pint", T)
        h = trimesh.creation.capsule(height=.11, radius=.02, count=[12, 12]); h.apply_scale([.12, 1.15, 1]); pon(h, "neg", T)
# cofre y cajuela, vistos desde arriba y desde atrás
def arriba(x, z): 
    p, _, t = cuerpo.ray.intersects_location([[x, 3, z]], [[0, -1, 0]], multiple_hits=False); return (p[0], cuerpo.face_normals[t[0]]) if len(p) else None
def atras(x, y):
    p, _, t = cuerpo.ray.intersects_location([[x, y, -4]], [[0, 0, 1]], multiple_hits=False); return (p[0], cuerpo.face_normals[t[0]]) if len(p) else None
zz = lambda z: (z + 178.5) * K
for s in (-1, 1):
    cinta([arriba(s * x, z) for x, z in curva([(.50, zz(-24)), (.57, zz(-40)), (.63, zz(-62)), (.665, zz(-84))])])
    cinta([arriba(s * x, z) for x, z in curva([(.60, zz(-318)), (.60, zz(-330)), (.585, zz(-338))])]); cinta([atras(s * x, y) for x, y in curva([(.585, 1.0), (.50, .90), (.44, .78), (.40, .70), (.36, .66)])])
cinta([atras(x, .655) for x in np.linspace(-.36, .36, 60)])
r = [lado(U(74, -292)[0] + .085 * np.sin(a), U(74, -292)[1] + .085 * np.cos(a), -1) for a in np.linspace(0, 2 * np.pi, 48)]; cinta(r, .004)
# --- ruedas
R, W = .316, .205
perfil = np.array([[.205, -W / 2 + .012], [.225, -W / 2 + .003], [.262, -W / 2 - .004], [.292, -W / 2 + .004], [.308, -W / 2 + .018], [R - .002, -W / 2 + .036], [R, -W / 4], [R - .006, -W / 4 + .003], [R - .006, -W / 4 + .010], [R, -W / 4 + .013], [R, -.012], [R - .006, -.009], [R - .006, -.001], [R, .002]])
perfil = np.vstack([perfil, (perfil * [1, -1])[::-1]]); perfil = perfil[np.r_[True, np.linalg.norm(np.diff(perfil, axis=0), axis=1) > 1e-6]]
llanta = trimesh.creation.revolve(perfil, sections=72); aX = trimesh.transformations.rotation_matrix(np.pi / 2, [0, 1, 0]); llanta.apply_transform(aX)
rs = trimesh.load(rin); piezas = []
for nodo in rs.graph.nodes_geometry: T, g = rs.graph[nodo]; m = rs.geometry[g].copy(); vv = m.vertex_normals; m.apply_transform(aX @ T); piezas.append(m)
al = np.vstack([p.bounds for p in piezas]); lo, hi = al.min(0), al.max(0); c = (lo + hi) / 2; e = .428 / (hi[1] - lo[1]); print("rin", np.round(hi - lo, 2), [len(p.faces) for p in piezas])
for z in ejes:
    for s in (-1, 1):
        x = s * (.888 - W / 2 - .012); G = trimesh.transformations.rotation_matrix(0 if s > 0 else np.pi, [0, 1, 0]); G[:3, 3] = [x, R, z]
        pon(llanta, "tire", G)
        for p in piezas: q = p.copy(); q.apply_translation(-c); q.apply_scale(e); q.apply_translation([.004, 0, 0]); pon(q, "rim", G)
        di = trimesh.creation.cylinder(radius=.14, height=.022, sections=48); di.apply_transform(aX); di.apply_translation([-.03, 0, 0]); pon(di, "faro", G)
        # paso de rueda: medio cilindro oscuro
        a = np.linspace(-.25, np.pi + .25, 30); v = np.array([[s * xx, R + .03 + .365 * np.sin(t), z + .365 * np.cos(t)] for t in a for xx in (.52, .80)]); f = [q for i in range(29) for q in ([2 * i, 2 * i + 1, 2 * i + 2], [2 * i + 1, 2 * i + 3, 2 * i + 2])]; pon(trimesh.Trimesh(v, f, process=False), "neg")
        t = trimesh.creation.cylinder(radius=.33, height=.01, sections=40); t.apply_transform(aX); t.apply_translation([s * .52, R + .03, z]); pon(t, "neg")
# --- interior y piso
def caja(ex, c, k): b = trimesh.creation.box(ex); b.apply_translation(c); b = b.subdivide().subdivide(); pon(b, k)
caja([1.2, .04, 2.6], [0, .22, .1], "neg"); caja([1.3, .5, .12], [0, .62, 1.02], "int"); caja([1.36, .04, 2.4], [0, .3, -.2], "int")
for x, z in ((-.36, .15), (.36, .15)): caja([.5, .16, .5], [x, .5, z], "int"); caja([.48, .62, .13], [x, .82, z - .28], "int"); caja([.25, .15, .08], [x, 1.2, z - .32], "int")
caja([1.24, .16, .48], [0, .5, -.68], "int"); caja([1.24, .58, .14], [0, .8, -.96], "int"); caja([1.3, .03, .5], [0, .95, -1.28], "int")
vol = trimesh.creation.torus(.18, .014); T = trimesh.transformations.rotation_matrix(.35, [1, 0, 0]); T[:3, 3] = [.36, .9, .66]; pon(vol, "int", T)
r = atras(0, .60)
if r is not None: caja([.305, .152, .006], [0, .56, r[0][2] - .012], "placa")
S.export(sal)
# versión ligera para llenar estacionamientos: sin rines de alta, interior ni letras; una malla por material
L = {}
for g in S.geometry.values():
    k = g.visual.material.name
    if k in ("interior", "shutline", "lamp_housing", "tire", "rim") or len(g.faces) > 6000: continue
    if k == "chrome" and len(g.faces) > 700: continue
    L.setdefault(k, []).append(g)
for z in ejes:
    for s in (-1, 1):
        for r, w, x, k in ((R, .2, .79, "tire"), (.2, .206, .792, "rim")): c = trimesh.creation.cylinder(radius=r, height=w, sections=18); c.apply_transform(aX); c.apply_translation([s * x, R, z]); c.visual = TextureVisuals(material=M[k]); L.setdefault(k, []).append(c)
Q = trimesh.Scene()
for k, gs in L.items():
    v = np.vstack([g.vertices for g in gs]); nn = np.vstack([g.vertex_normals for g in gs]); o = np.cumsum([0] + [len(g.vertices) for g in gs]); m = trimesh.Trimesh(v, np.vstack([g.faces + a for g, a in zip(gs, o)]), vertex_normals=nn, process=False); m.visual = TextureVisuals(material=gs[0].visual.material); Q.add_geometry(m, node_name=k)
Q.export(sal.replace("-tdi", "-lejos")); print("ligero", sum(len(g.faces) for g in Q.geometry.values()), "triángulos"); print("listo", sal, len(S.geometry), "piezas")
