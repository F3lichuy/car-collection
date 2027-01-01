"""Deja listos los coches de compañía: el Mustang 1965 (sin el faldón moderno) y el Giulia sedán (de oxidado a patrulla). Salen en metros, frente a -Y, con cada rueda aparte.
   python -I modelos/preparar_epoca.py mustang|sedan ENTRADA.glb SALIDA.blend      (modelos de David_Holiday y mimekiru, CC BY)"""
import bpy, sys, math, numpy as np
from mathutils import Vector, Matrix
que, ent, sal = sys.argv[1:4]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ent); S = bpy.context.scene.collection; bpy.context.view_layer.update()
ms = [o for o in bpy.context.scene.objects if o.type == "MESH"]; giro = Matrix.Rotation(math.pi / 2, 4, "Z") if que == "sedan" else Matrix()
for o in ms: w = giro @ o.matrix_world; o.data = o.data.copy(); o.data.transform(w); o.parent = None; o.matrix_world = Matrix(); (w.determinant() < 0) and o.data.flip_normals()
caja = lambda o: (np.array([v.co for v in o.data.vertices]).min(0), np.array([v.co for v in o.data.vertices]).max(0)); B = {o: caja(o) for o in ms}; lo = np.min([b[0] for b in B.values()], 0); hi = np.max([b[1] for b in B.values()], 0); k = {"mustang": 4.61, "sedan": 4.14}[que] / (hi[1] - lo[1]); aj = Matrix.Scale(k, 4) @ Matrix.Translation(-Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2])))
def mat(n, col, me, ro, **x):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
negro, cromo, pint, vid, rin = mat("negro", (.012, .012, .012), 0, .55), mat("chrome", (.75, .75, .76), 1, .16), mat("body", (.5, .5, .5), 0, .35, Coat_Weight=.6, Coat_Roughness=.06), mat("glass", (.02, .025, .025), 0, .03, Alpha=.72), mat("rin", (.33, .34, .35), .9, .4)
llan = mat("llanta", (.02, .02, .021), 0, .8)
if que == "mustang":
    fuera = {"Object_%d" % n for n in (206, 202, 237, 238, 205, 207, 203, 236, 200, 209, 347, 319, 318, 320, 321, 140, 141, 142, 260, 261, 262)}; CR = {"Object_%d" % n for n in (275, 286, 283, 294, 337)}
    for o in list(ms):
        m = o.data.materials[0].name; l, h = B[o]
        if o.name in fuera or m == "Foregrou" and not (h[2] - l[2] > .1 and h[1] - l[1] < .3): bpy.data.objects.remove(o); ms.remove(o); continue
        nu = {"Color_04": pint, "Color_01": cromo if o.name in CR else negro, "Transluc": vid, "chrome1": cromo, "misc2": cromo, "Color_00": rin if h[2] - l[2] < .25 and h[2] < .3 else negro, "Color_02": negro, "Color_03": negro, "2011_06": llan, "bfgoodri": llan, "material": rin, "0045_Gol": rin, "frame2": cromo}.get(m)
        if m == "2011_06" or nu: o.data.materials[0] = nu
        if o.name == "Object_334":  # antena
            import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z > .555 or (v.co.z > .40 and v.co.y < -.4)], context="VERTS"); b.to_mesh(o.data); b.free()
    esrueda = lambda o: (lambda l, h: h[2] - l[2] < .29 and h[1] - l[1] < .29 and (l[0] > .2 or h[0] < -.2) and min(abs((l[1] + h[1]) / 2 + .6), abs((l[1] + h[1]) / 2 - .54)) < .05 and h[2] < .29)(*caja(o)); ru = [o for o in ms if esrueda(o)]
    cen = lambda o: (lambda l, h: ((l[0] + h[0]) > 0, (l[1] + h[1]) > 0))(*caja(o))
else:
    import bmesh
    for o in list(ms):
        o.data = o.data.copy(); m0 = o.data.materials[0]; uv = np.zeros(len(o.data.loops) * 2); o.data.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2); n = m0.name; tex = m0.copy(); [o.data.materials.append(q) for q in (pint, negro, cromo, vid, rin, mat("faro", (.85, .84, .78), .55, .12, Coat_Weight=1.))]
        for p in o.data.polygons:
            u, v = uv[list(p.loop_indices)].mean(0); u, v = u % 1 * 640, (1 - v % 1) * 640
            if n == "windows": p.material_index = 4
            elif n == "alfa2": p.material_index = 2 if (345 < u and 190 < v < 352) else 3 if v < 192 else 1
            elif n == "alfa1": p.material_index = 2 if (u < 95 and 25 < v < 90) or (u > 470 and v < 40 and u < 540) or (180 < u < 268 and 315 < v < 398) or (372 < u < 612 and 150 < v < 195) else 3 if (u > 380 and v < 108) or (268 <= u < 350 and 315 < v < 398) or (u < 40 and v < 130) else 1
            else: p.material_index = 6 if (160 < u < 415 and 355 < v < 505) else 0 if v < 165 or (425 < u < 535 and 180 < v < 250) or (425 < u < 470 and 255 < v < 365) or (u < 58 and v > 380) else 2 if (u > 535 and 350 < v < 485) or (590 < u and 295 < v < 340) or (70 < u < 142 and 395 < v < 582) or (442 < u < 602 and 485 < v < 582) else 3 if v > 378 else 5
        if n == "alfa3":  # llantas y faros: la textura limpia, sin tanto café
            for q in tex.node_tree.nodes:
                if q.type == "TEX_IMAGE": q.interpolation = "Cubic"
    ru = []; w = next(o for o in ms if o.name.startswith("wheels")); ms.remove(w)
    for sx in (0, 1):
        for sy in (0, 1): o = w.copy(); o.data = w.data.copy(); S.objects.link(o); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if (f.calc_center_median().x > (lo[0] + hi[0]) / 2) != bool(sx) or (f.calc_center_median().y > (lo[1] + hi[1]) / 2) != bool(sy)], context="FACES"); b.to_mesh(o.data); b.free(); ru.append(o)
    bpy.data.objects.remove(w); ms += ru; cen = lambda o: (lambda l, h: ((l[0] + h[0]) > lo[0] + hi[0], (l[1] + h[1]) > lo[1] + hi[1]))(*caja(o))
def une(L, n):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); o = bpy.context.object if len(L) > 1 else L[0]; o.name = n; o.data.transform(aj); return o
gr = {}; [gr.setdefault(cen(o), []).append(o) for o in ru]; print("ruedas", {q: len(v) for q, v in gr.items()}); F = [une([o for o in ms if o not in ru], "carroceria")]
for i, L in enumerate(gr.values()): o = une(L, f"rueda{i}"); l, h = caja(o); c = Vector((l + h) / 2); o.data.transform(Matrix.Translation(-c)); o.location = c; F.append(o); print("rueda", [round(q, 3) for q in c], [round(q, 3) for q in h - l])
[setattr(p, "use_smooth", True) for o in F for p in o.data.polygons] if que == "sedan" else 0; [im.pack() for im in bpy.data.images if im.users and not im.packed_file]; l, h = caja(F[0]); print("medidas", [round(q, 2) for q in h - l]); bpy.data.libraries.write(sal, set(F), fake_user=False, compress=True)
