"""Corrige el largo de un coche .blend a su distancia real entre ejes, sin aplastar las ruedas.
   python cine/proporcion.py ENTRADA.blend SALIDA.blend ENTRE_EJES_REAL [ALTO=1] [ANCHO_LLANTA=1]"""
import bpy, sys
from mathutils import Vector, Matrix
ent, sal, real = sys.argv[1], sys.argv[2], float(sys.argv[3]); sz = float(sys.argv[4]) if len(sys.argv) > 4 else 1; an = float(sys.argv[5]) if len(sys.argv) > 5 else 1
bpy.ops.wm.open_mainfile(filepath=ent)
ms = [o for o in bpy.data.objects if o.type == "MESH" and min((o.matrix_world @ Vector(c)).z for c in o.bound_box) > -.03]
cen = lambda o: sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector()) / 8
ru = [o for o in ms if o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith("tire")]; ys = [cen(o).y for o in ru]; med = (min(ys) + max(ys)) / 2; k = real / (max(ys) - min(ys)); print("entre ejes %.3f -> %.3f, factor de largo %.3f" % (max(ys) - min(ys), real, k))
for o in list(bpy.data.objects):
    if o.type != "MESH" or o not in ms: bpy.data.objects.remove(o)
M = Matrix.Translation((0, med, 0)) @ Matrix.Diagonal((1, k, sz, 1)) @ Matrix.Translation((0, -med, 0))
for o in ms:
    w = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy()
    if o in ru: z = cen(o); r = z.z; T = Matrix.Translation((z.x, med + (z.y - med) * k, r * k)) @ Matrix.Diagonal((k * an, k, k, 1)) @ Matrix.Translation(-z)
    else: T = M
    o.data.transform(T @ w); o.matrix_world = Matrix(); o.rotation_mode = "QUATERNION"
bpy.ops.wm.save_as_mainfile(filepath=sal, compress=True)
