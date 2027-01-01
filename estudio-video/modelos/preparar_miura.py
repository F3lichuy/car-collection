"""Deja listo el Miura P400 (modelo de jpo1703, CC BY): en metros, frente a -Y, a la altura de fábrica (1.05 m), con cada rueda aparte y la tapa trasera que abre.
   python -I modelos/preparar_miura.py ENTRADA.glb SALIDA.blend [sv]   (sv: sin pestañas, trasera más ancha, rines dorados)"""
import bpy, bmesh, sys, math, numpy as np
from mathutils import Vector, Matrix
ent, sal = sys.argv[1:3]; SV = 'sv' in sys.argv; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ent); S = bpy.context.scene.collection; bpy.context.view_layer.update()
def mat(n, col, me, ro, **x):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
ORO = (.50, .34, .12)
M = dict(body=mat("body", (.5, .5, .5), 0, .35, Coat_Weight=.6, Coat_Roughness=.06), chrome=mat("chrome", (.75, .75, .76), 1, .16), negro=mat("negro", (.012, .012, .013), 0, .5), acero=mat("acero", (.42, .42, .43), .9, .38), roja=mat("mica", (.35, .008, .006), 0, .1, Coat_Weight=1.), ambar=mat("ambar", (.65, .20, .01), 0, .1, Coat_Weight=1.), faro=mat("luz_faro", (.86, .86, .83), .4, .16, Coat_Weight=1., Coat_Roughness=.02), cristal=mat("cristal", (.012, .015, .017), 0, .03, Alpha=.86), tire=mat("llanta", (.02, .02, .021), 0, .8), rin=mat("rin", ORO if SV else (.40, .41, .42), .9, .34), dorado=mat("dorado", (.7, .5, .14), .9, .28))
Q = {"logo_front": "dorado", "red_glass": "roja", "orange_gla": "ambar", "glass_clea": "cristal", "emblems": "chrome", "body_trim": "chrome", "Main_Body": "body", "body_rubbe": "negro", "body_plast": "negro", "body_chrom": "chrome", "Body_Black": "negro", "body_steel": "acero", "wheel_tire": "tire", "wheel__0": "tire", "inner": "rin"}
k = 4.36 / 435.8; piso = -16.9; BAJA = .046; RR = .326  # el modelo viene alto: la carrocería baja casi 5 cm
car, tapa, ru = [], [], {}
for o in [q for q in bpy.context.scene.objects if q.type == "MESH"]:
    w = o.matrix_world.copy(); o.data = o.data.copy(); o.data.transform(w); o.parent = None; o.matrix_world = Matrix(); (w.determinant() < 0) and o.data.flip_normals(); n = next(v for p, v in Q.items() if o.name.startswith(p)); o.data.materials.clear(); o.data.materials.append(M[n]); o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((0, -.4, -piso)))
    if n in ("tire", "rin"):
        for sx in (-1, 1):
            c = o.copy(); c.data = o.data.copy(); S.objects.link(c); b = bmesh.new(); b.from_mesh(c.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.calc_center_median().x * sx < 0], context="FACES"); b.to_mesh(c.data); b.free(); ru.setdefault((sx, c.data.vertices[0].co.y > 0), []).append(c)
        bpy.data.objects.remove(o); continue
    o.data.transform(Matrix.Translation((0, 0, -BAJA)) @ Matrix.Scale(.985, 4, (0, 0, 1))); car.append(o)
    if n == "cristal": o.data.materials.append(M["faro"]); [setattr(f, "material_index", 1) for f in o.data.polygons if f.center.y < -1.3]  # los faros no son ventana
def une(L, n):
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); o = bpy.context.object if len(L) > 1 else L[0]; o.name = n; [setattr(p, "use_smooth", True) for p in o.data.polygons]; return o
F = []
for i, (q, L) in enumerate(sorted(ru.items())):
    o = une(L, f"rueda{i}"); V = np.array([v.co for v in o.data.vertices]); l, h = V.min(0), V.max(0); c = Vector((l + h) / 2); o.data.transform(Matrix.Scale(RR / ((h[2] - l[2]) / 2), 4) @ Matrix.Translation(-c)); c.z = RR; c.x -= .014 * q[0] * (not q[1]); o.location = c; F.append(o); print("rueda", q, [round(x, 3) for x in c], "ancho", round(h[0] - l[0], 3))
def parte(o, y0):  # separa la tapa trasera (todo lo que queda detrás de la puerta)
    c = o.copy(); c.data = o.data.copy(); S.objects.link(c)
    for ob, det in ((o, False), (c, True)):
        b = bmesh.new(); b.from_mesh(ob.data)
        if o.data.materials[0].name == "body": bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y0, 0), plane_no=(0, 1, 0))
        bmesh.ops.delete(b, geom=[f for f in b.faces if (f.calc_center_median().y > y0) != det], context="FACES"); b.to_mesh(ob.data); b.free()
    return o, c
Y0 = .62; del_, det = [], []
for o in car: a, b = parte(o, Y0); [(L.append(x) if len(x.data.polygons) else bpy.data.objects.remove(x)) for x, L in ((a, del_), (b, det))]
car = une(del_, "carroceria"); tap = une(det, "tapa"); F += [car, tap]
if SV:  # sin pestañas: cada una es una laminita suelta de 6 caras y 2 mm de ancho junto al faro
    b = bmesh.new(); b.from_mesh(car.data); bmesh.ops.remove_doubles(b, verts=[v for v in b.verts if .35 < abs(v.co.x) < .95 and -2.1 < v.co.y < -1.3 and v.co.z > .42], dist=1e-5); ya, fuera = set(), []
    for f in b.faces:
        if f in ya: continue
        L, st = [], [f]; ya.add(f)
        while st: g = st.pop(); L.append(g); [(ya.add(h), st.append(h)) for e in g.edges for h in e.link_faces if h not in ya]
        P = [v.co for g in L for v in g.verts]; x0, x1 = min(p.x for p in P), max(p.x for p in P); y1 = max(p.y for p in P)
        if len(L) <= 8 and x1 - x0 < .004 and .35 < abs(x0) < .95 and y1 < -1.3 and min(p.z for p in P) > .42: fuera += L
    print("pestañas fuera:", len(fuera) // 6); bmesh.ops.delete(b, geom=fuera, context="FACES"); b.to_mesh(car.data); b.free()
V = np.array([v.co for o in (car, tap) for v in o.data.vertices]); print("medidas", (V.max(0) - V.min(0)).round(3), "alto", V[:, 2].max().round(3), "libre", V[:, 2].min().round(3)); bpy.data.libraries.write(sal, set(F), fake_user=False, compress=True)
