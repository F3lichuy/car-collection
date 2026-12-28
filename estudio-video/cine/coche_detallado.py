"""Prepara un coche muy detallado (.glb de Sketchfab/Objaverse) para cine/calca.py: frente hacia -Y, piso en z=0, ruedas sueltas y materiales con nombre corto.
   python cine/coche_detallado.py ENTRADA.glb SALIDA.blend LARGO SUBE_CARROCERIA emblema.png [gta] [barras]
   Corrige las proporciones a las de fábrica: 4.08 x 1.58 x 1.315 m, 2.35 entre ejes, llanta 155-15 (el modelo venía 9 cm ancho, 4 bajo y con llantas chicas)."""
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix
ent, sal, L, dz, emb = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]; GTA = "gta" in sys.argv; BARRAS = "barras" in sys.argv
import numpy as np
SX, YA, YB, RADIO, VIA, ANL = .948, [-2.04, -1.351, 1.041, 2.04], [-2.04, -1.335, 1.015, 2.04], (.305 if GTA else .308), .65, (.84 if GTA else .72)
def tuerce(o, cx=None):  # cx: piezas redondas (faros, escudo) que se recorren sin aplastarse
    n = len(o.data.vertices); c = np.empty(n * 3); o.data.vertices.foreach_get("co", c); c = c.reshape(-1, 3)
    if cx is None: c[:, 0] *= SX
    else: q = np.sign(c[:, 0]) * cx; c[:, 0] += q * (SX - 1)
    c[:, 1] = np.interp(c[:, 1], YA, YB); c[:, 2] += dz; o.data.vertices.foreach_set("co", c.ravel()); o.data.update()
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ent); bpy.context.view_layer.update(); esc = bpy.context.scene
ms = [o for o in bpy.data.objects if o.type == "MESH"]; P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; lo = Vector([min(q[i] for q in P) for i in range(3)]); hi = Vector([max(q[i] for q in P) for i in range(3)]); k = L / (hi.y - lo.y); aj = Matrix.Scale(k, 4) @ Matrix.Translation(-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
for o in ms: m = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(aj @ m); o.matrix_world = Matrix()
for o in list(bpy.data.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
caja = lambda o: ([min(v.co[i] for v in o.data.vertices) for i in range(3)], [max(v.co[i] for v in o.data.vertices) for i in range(3)])
ll = [o for o in ms if o.data.materials[0].name.startswith("tire")]; ej = []
for o in ll: a, b = caja(o); ej.append(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (b[2] - a[2]) / 2))
print("ruedas", [[round(x, 3) for x in e] for e in ej]); grupos = [[o] for o in ll]
for o in ms:
    if o in ll or o.data.materials[0].name.startswith("brake-caliper"): continue
    dentro = all(any(abs(v.co.x - e[0]) < .2 and math.hypot(v.co.y - e[1], v.co.z - e[2]) < e[3] * .97 for e in ej) for v in o.data.vertices)
    if not dentro:
        n_ = o.name.split(".")[0]
        if GTA and n_ in ("Object_64", "Object_66"): bpy.data.objects.remove(o); continue  # el GTA no llevaba defensas
        tuerce(o, .465 if n_ in ("Object_32", "Object_33", "Object_35", "Object_36", "Object_47", "Object_49", "Object_71") else 0 if n_ in ("Object_40", "Object_42") else None); continue
    for g, e in enumerate(ej):
        c = o.copy(); c.data = o.data.copy(); esc.collection.objects.link(c); bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.co.x > 0) != (e[0] > 0) or abs(v.co.y - e[1]) > .5], context="VERTS"); bm.to_mesh(c.data); bm.free()
        if len(c.data.vertices): grupos[g].append(c)
        else: bpy.data.objects.remove(c)
    bpy.data.objects.remove(o)
for g in grupos:
    with bpy.context.temp_override(active_object=g[0], selected_editable_objects=g): bpy.ops.object.join()
for o, e in zip(ll, ej): f = RADIO / e[3]; o.data.transform(Matrix.Translation((math.copysign(VIA, e[0]), float(np.interp(e[1], YA, YB)), RADIO)) @ Matrix.Diagonal((f * ANL, f, f, 1)) @ Matrix.Translation((-e[0], -e[1], -e[2])))
N = {"Car_Paint": "body", "Glass_ext": "glass", "Metal_-_Chrome": "chrome", "Metal_-_Chrome_-_Rough": "chrome", "tire": "tire"}
for m in bpy.data.materials:
    for a_, b_ in N.items():
        if m.name.startswith(a_) and "Dark" not in m.name: m.name = b_; break
osc = bpy.data.materials.new("malla"); osc.use_nodes = True; b = osc.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (.03, .03, .03, 1); b.inputs["Metallic"].default_value = .6; b.inputs["Roughness"].default_value = .4
if BARRAS:  # 1963: barras cromadas en vez de malla
    cr = next(m for m in bpy.data.materials if m.name.startswith("chrome")); fy = lambda x: -2.352 + .035 * (x / .48) ** 2
    def tubo(pts, r, vert):
        vs, fs = [], []
        for q in pts: vs += [aj @ Vector((q[0] + (dx if vert else 0), q[1] + dy, q[2] + (0 if vert else dz_))) for dy, dz_, dx in ((-r, -r * .6, -r * .5), (-r, r * .6, r * .5), (r, r * .6, r * .5), (r, -r * .6, -r * .5))]
        for i in range(len(pts) - 1): fs += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
        me = bpy.data.meshes.new("barra"); me.from_pydata(vs, [], fs); me.materials.append(cr); o = bpy.data.objects.new("barra", me); esc.collection.objects.link(o); tuerce(o)
    for j in range(9): z = -.182 + j * .0235; X = .43 if z < -.02 else .47; tubo([(k_ * X / 12, fy(k_ * X / 12), z) for k_ in range(-12, 13)], .0038, False)
    for x_ in (-.37, -.27, -.17, .17, .27, .37): tubo([(x_, fy(x_) + .006, -.188), (x_, fy(x_) + .006, .012)], .003, True)
    for o in list(bpy.data.objects):
        if o.name.split(".")[0] in ("Object_51", "Object_52", "Object_53", "Object_54"): bpy.data.objects.remove(o)
for o in list(bpy.data.objects):
    if o.name.split(".")[0] in ("Object_51", "Object_52", "Object_53", "Object_54", "Object_56", "Object_57", "Object_58"): o.data.materials[0] = osc
    if o.data.materials[0].name.startswith("Mirror"): bpy.data.objects.remove(o)
vs = [(0, 0, 0)] + [(.0285 * math.cos(t * math.pi / 32), 0, .0285 * math.sin(t * math.pi / 32)) for t in range(64)]; me = bpy.data.meshes.new("emblema"); me.from_pydata([aj @ Vector((x, -2.4125, z - .0155)) + Vector((0, 0, dz)) for x, _, z in vs], [], [(0, 1 + (t + 1) % 64, 1 + t) for t in range(64)]); m = bpy.data.materials.new("emblema"); m.use_nodes = True; me.materials.append(m); ul = me.uv_layers.new()
for l in me.loops: ul.data[l.index].uv = (.5 + vs[l.vertex_index][0] / .0285 * .485, .5 + vs[l.vertex_index][2] / .0285 * .485)
t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(emb); m.node_tree.links.new(t.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); esc.collection.objects.link(bpy.data.objects.new("emblema", me))
print("objetos", len(bpy.data.objects)); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=sal, compress=True)
