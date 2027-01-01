"""Miura SVJ / Jota a partir del SV: faros fijos bajo acrílico, salida de aire detrás de la rueda delantera, spoiler, tapón de gasolina en el cofre, entradas abiertas, remaches y rines más anchos.
   python -I modelos/preparar_jota.py miura-sv.blend SALIDA.blend [jota]   (jota: sin rejilla lateral negra, como la de Bob Wallace; sin la palabra: SVJ)"""
import bpy, sys, math, bmesh
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
ent, sal = sys.argv[1:3]; JO = "jota" in sys.argv; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene.collection
with bpy.data.libraries.load(ent) as (de, al): al.objects = list(de.objects)
O = {o.name: o for o in al.objects}; [S.objects.link(o) for o in al.objects]; bpy.context.view_layer.update(); M = bpy.data.materials; NU = []
def mat(n, col, me=0, ro=.5, **x):
    m = M.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
body, neg = M["body"], M["negro_sat"]; hoyo = mat("hoyo", (.004, .004, .004), 0, .9); alu = M.get("aluminio") or mat("aluminio", (.62, .62, .63), 1, .28); refl = mat("reflector", (.80, .80, .78), .9, .22)
def malla(n, V, F, m, padre=None, suave=True):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(m); suave and me.shade_smooth(); o = bpy.data.objects.new(n, me); S.objects.link(o); NU.append(o); return o
def arbol(obs, mats):  # superficie de la pintura, para apoyar piezas encima
    V, F = [], []
    for o in obs:
        k = {i for i, m in enumerate(o.data.materials) if m and m.name.split(".")[0] in mats}; b = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[b + q for q in p.vertices] for p in o.data.polygons if p.material_index in k]
    return BVHTree.FromPolygons(V, F)
cof = O["cofre"]; B = arbol([cof, O["carroceria"], O["puerta_i"], O["puerta_d"]], ("body",)); T = arbol([cof], ("body", "negro_sat", "luz_faro", "negro"))
baja = lambda x, y: (lambda h: h[0].z if h[0] else None)(B.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1))))
# ---- faros: el óvalo completo tapado con acrílico; debajo, faro redondo y fondo del color de la carrocería
me = cof.data; ib = {i for i, m in enumerate(me.materials) if m and m.name.split(".")[0] in ("negro_sat", "luz_faro", "negro", "mica_clara")}; w = cof.matrix_world
C = np.array([w @ p.center for p in me.polygons]); mi = np.array([p.material_index for p in me.polygons]); sel = np.isin(mi, list(ib)) & (np.abs(C[:, 0]) > .42) & (np.abs(C[:, 0]) < .80) & (C[:, 1] < -1.45) & (C[:, 1] > -2.02) & (C[:, 2] > .44)
Tt = BVHTree.FromPolygons([w @ v.co for v in me.vertices], [list(p.vertices) for p in me.polygons]); P = []
for x in np.arange(.40, .82, .006):  # lo que se ve desde arriba y no es pintura
    for y in np.arange(-2.05, -1.42, .006):
        h = Tt.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)))
        if h[0] and mi[h[2]] in ib and h[0].z > .46: P.append(tuple(h[0]))
P = np.array(P); from scipy import ndimage; gx = np.round((P[:, 0] - .40) / .006).astype(int); gy = np.round((P[:, 1] + 2.05) / .006).astype(int); Gm = np.zeros((80, 120), bool); Gm[gx, gy] = 1; Lb, nl = ndimage.label(ndimage.binary_opening(Gm, iterations=2)); big = 1 + np.argmax(ndimage.sum(Gm, Lb, range(1, nl + 1))); P = P[Lb[gx, gy] == big]; print("óvalo del faro", P.min(0).round(3), P.max(0).round(3))
q = P[:, :2]; c0 = (q.min(0) + q.max(0)) / 2; ev, R = np.linalg.eigh(np.cov((q - q.mean(0)).T)); L = (q - c0) @ R; c0 = c0 + R @ ((L.min(0) + L.max(0)) / 2); L = (q - c0) @ R; sa = np.abs(L).max(0); print("centro", c0.round(3), "semiejes", sa.round(3))
LL = (np.stack([np.abs(C[:, 0]), C[:, 1]], 1) - c0) @ R / (sa * 1.03); sel &= (LL ** 2).sum(1) < 1
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.where(sel)[0]], context="FACES"); bm.to_mesh(me); bm.free()
B = arbol([cof, O["carroceria"], O["puerta_i"], O["puerta_d"]], ("body",))
aco = M.new("acrilico"); aco.use_nodes = True; N, LK = aco.node_tree.nodes, aco.node_tree.links; N.clear(); o_ = N.new("ShaderNodeOutputMaterial"); t = N.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.93, .94, .94, 1); g = N.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .03; dfu = N.new("ShaderNodeBsdfDiffuse"); dfu.inputs[0].default_value = (.8, .8, .78, 1); x1 = N.new("ShaderNodeMixShader"); x1.inputs[0].default_value = .30; fr = N.new("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.5; x2 = N.new("ShaderNodeMixShader"); LK.new(t.outputs[0], x1.inputs[1]); LK.new(dfu.outputs[0], x1.inputs[2]); LK.new(fr.outputs[0], x2.inputs[0]); LK.new(x1.outputs[0], x2.inputs[1]); LK.new(g.outputs[0], x2.inputs[2]); LK.new(x2.outputs[0], o_.inputs[0])
lente = mat("luz_faro", (.92, .92, .90), .1, .08, Coat_Weight=1., Coat_Roughness=.02)
for s in (-1, 1):
    A = []
    for k in range(72):  # altura de la carrocería alrededor del óvalo
        a = math.tau * k / 72
        for e in (1.14, 1.2, 1.28, 1.36):
            p = c0 + R @ (sa * e * np.array([math.cos(a), math.sin(a)])); z = baja(s * p[0], p[1])
            if z and z > .42: A.append((p[0], p[1], z))
    A = np.array(A); ce = c0; D = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3], -1); co = np.linalg.lstsq(D(A[:, 0] - ce[0], A[:, 1] - ce[1]), A[:, 2], rcond=None)[0]
    for _ in range(8): e_ = np.abs(D(A[:, 0] - ce[0], A[:, 1] - ce[1]) @ co - A[:, 2]); k_ = e_ <= max(.006, np.quantile(e_, .9)); A = A[k_]; co = np.linalg.lstsq(D(A[:, 0] - ce[0], A[:, 1] - ce[1]), A[:, 2], rcond=None)[0]
    res = np.abs(D(A[:, 0] - ce[0], A[:, 1] - ce[1]) @ co - A[:, 2]); print("ajuste", res.max().round(4), len(A))
    def parche(dz, m, n, e=1.0, hondo=0):
        V, F = [], []; K, Q = 14, 64
        for j in range(K + 1):
            for k in range(Q): a = math.tau * k / Q; r = j / K; p = ce + R @ (sa * e * r * np.array([math.cos(a), math.sin(a)])); z = float((D(np.array([p[0] - ce[0]]), np.array([p[1] - ce[1]])) @ co)[0]) + dz - hondo * (1 - r ** 4); V.append((s * p[0], p[1], z))
        for j in range(K):
            for k in range(Q): f = (Q * j + k, Q * j + (k + 1) % Q, Q * j + Q + (k + 1) % Q, Q * j + Q + k); F.append(f if s > 0 else f[::-1])
        o = malla(n, V, F, m); o.data.validate(); return o
    parche(.0025, aco, "acrilico", 1.07); parche(-.006, body, "cubeta", 1.10, .085)
    ob = parche(.0035, neg, "filo", 1.085); b = bmesh.new(); b.from_mesh(ob.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.index < 64 * 13], context="VERTS"); [v.co.__setitem__(slice(None), v.co) for v in b.verts]; b.to_mesh(ob.data); b.free()
    p = ce + R @ (np.array([0, 0])); z = float((D(np.zeros(1), np.zeros(1)) @ co)[0]); d = Vector((s * .10, -1, .20)).normalized(); cen = Vector((s * p[0], p[1] + .045, z - .075)); eje = d.to_track_quat("Z", "Y").to_matrix()
    V, F = [], []  # reflector redondo con su vidrio abombado
    for j, (r, h) in enumerate(((.0, .022), (.03, .021), (.06, .016), (.082, .006), (.086, .0), (.092, .001), (.094, -.02))):
        for k in range(40): V.append(cen + eje @ Vector((r * math.cos(math.tau * k / 40), r * math.sin(math.tau * k / 40), h)))
    F = [(40 * j + k, 40 * j + (k + 1) % 40, 40 * j + 40 + (k + 1) % 40, 40 * j + 40 + k) for j in range(6) for k in range(40)]; o = malla("faro", V, F, lente); o.data.materials.append(M["cromo"] if "cromo" in M else alu); [setattr(f, "material_index", 1) for f in o.data.polygons if f.index >= 160]; o.data.validate()
# ---- salida de aire detrás de la rueda delantera
def calca(pts, m, n, dx, borde=0):  # polígono en (y, z) apoyado en el costado
    for s in (-1, 1):
        K = 14; V, F = [], []
        a, b, c, d = [Vector(p) for p in pts]
        for i in range(K + 1):
            for j in range(K + 1):
                u, v = i / K, j / K; p = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v; h = B.ray_cast(Vector((s * 2, p.x, p.y)), Vector((-s, 0, 0))); x = h[0].x if h[0] else s * .8; V.append((x + s * dx, p.x, p.y))
        for i in range(K):
            for j in range(K): f = (i * (K + 1) + j, (i + 1) * (K + 1) + j, (i + 1) * (K + 1) + j + 1, i * (K + 1) + j + 1); F.append(f if s < 0 else f[::-1])
        malla(n, V, F, m)
rueda = O["rueda0"].location.y; y0 = rueda + .405
if not JO:
    calca([(y0, .60), (y0 + .165, .60), (y0 + .150, .285), (y0 + .085, .285)], body, "marco_salida", .0045); calca([(y0 + .012, .590), (y0 + .155, .590), (y0 + .142, .296), (y0 + .092, .296)], hoyo, "salida", .006)
    for k in range(9): z = .575 - .031 * k; calca([(y0 + .016 + .0095 * k * 1., z), (y0 + .152 - .001 * k, z), (y0 + .152 - .001 * k, z - .006), (y0 + .016 + .0095 * k, z - .006)], neg, "malla_salida", .0085)
# ---- spoiler delantero
per = []
for k in range(41):
    a = -1 + 2 * k / 40; x = .80 * math.copysign(abs(a) ** .85, a); h = None
    for z in (.20, .23, .26):
        h = B.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))
        if h[0]: break
    per.append((x, h[0].y if h and h[0] else None))
per = [(x, y) for x, y in per if y is not None and y < -1.3]; V, F = [], []
for x, y in per:
    n = 1 - (abs(x) / .82) ** 4; V += [(x, y + .03, .225), (x * 1.005, y - .004, .205), (x * 1.015, y - .020 - .018 * n, .162), (x * 1.015, y - .018 - .018 * n, .152), (x, y + .05, .156)]
for i in range(len(per) - 1): F += [(5 * i + j, 5 * i + 5 + j, 5 * i + 6 + j, 5 * i + 1 + j) for j in range(4)]
sp = None if JO else malla("spoiler", V, F, mat("spoiler_neg", (.010, .010, .010), 0, .62) if not JO else body); print("spoiler", len(per), [round(v, 3) for v in (per[0] + per[len(per) // 2])] if per else "")
# ---- tapón de gasolina de competencia en el cofre, a un lado de las entradas
z = baja(-.30, -1.06) or .7; V, F = [], []
for r, h in ((0, .022), (.03, .021), (.044, .016), (.048, .006), (.056, .004), (.058, -.004)):
    for k in range(36): V.append((-.30 + r * math.cos(math.tau * k / 36), -1.06 + r * math.sin(math.tau * k / 36), z + h + .10 * r * math.sin(math.tau * k / 36)))
malla("tapon", V, [(36 * j + k, 36 * j + 36 + k, 36 * j + 36 + (k + 1) % 36, 36 * j + (k + 1) % 36) for j in range(5) for k in range(36)], alu).data.validate()
# ---- remaches
rem = mat("remache", (.5, .5, .5), .9, .3); V, F = [], []
def remache(p, n):
    b = len(V); e = n.to_track_quat("Z", "Y").to_matrix()
    for r, h in ((.0, .0022), (.0028, .0016), (.0036, 0)): [V.append(p + e @ Vector((r * math.cos(math.tau * k / 8), r * math.sin(math.tau * k / 8), h))) for k in range(8)]
    F.extend((b + 8 * j + k, b + 8 * j + 8 + k, b + 8 * j + 8 + (k + 1) % 8, b + 8 * j + (k + 1) % 8) for j in range(2) for k in range(8))
for s in (-1, 1):
    for k in range(26):
        h = B.ray_cast(Vector((s * .06 + s * .43 * k / 25, -1.30 if k % 1 == 0 else 0, 2)), Vector((0, 0, -1))); 
    for k in range(40):  # alrededor del arco delantero
        a = math.radians(-8 + 196 * k / 39); h = B.ray_cast(Vector((s * 2, rueda + .375 * math.cos(a), O["rueda0"].location.z + .375 * math.sin(a))), Vector((-s, 0, 0)))
        if h[0]: remache(h[0], h[1] if h[1].x * s > 0 else -h[1])
malla("remaches", V, F, body).data.validate()
# ---- entradas del cofre: abiertas (hueco negro) — la rejilla ya es negra; rines anchos atrás
for n, an in (("rueda1", 1.12), ("rueda3", 1.12), ("rueda0", 1.06), ("rueda2", 1.06)):
    o = O[n]; o.data = o.data.copy(); [setattr(v, "co", Vector((v.co.x * an, v.co.y, v.co.z))) for v in o.data.vertices]
for o in list(NU): o.parent = None
L_ = {"acrilico", "cubeta", "filo", "faro", "tapon", "spoiler"}; ctx = [o for o in NU]
def une(L, n, dest):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in L + [dest]]; bpy.context.view_layer.objects.active = dest; bpy.ops.object.join(); return dest
une([o for o in ctx if o.name.split(".")[0] in L_], "cofre", cof); une([o for o in ctx if o.name.split(".")[0] not in L_] if False else [o for o in S.objects if o.name.split(".")[0] in ("marco_salida", "salida", "malla_salida", "remaches")], "carroceria", O["carroceria"])
for o in S.objects:  # un poco más baja
    if not o.name.startswith("rueda"): o.location.z -= .018
bpy.data.libraries.write(sal, set(S.objects), fake_user=False, compress=True); print("listo", [o.name for o in S.objects])
