"""Saca de un episodio exportado (piezas.glb + poses.json) un coche solo, en reposo, y lo guarda como .blend para cine/calca.py.
   python cine/coche_suelto.py CARPETA TOMA SALIDA.blend [--cuadro N]   Queda con el frente hacia -Y, el piso en z = 0 y colecciones carro / rueda0..3."""
import bpy, sys, json, os, argparse
from mathutils import Matrix, Vector
A = argparse.ArgumentParser(); A.add_argument("carpeta"); A.add_argument("toma", type=int); A.add_argument("salida"); A.add_argument("--cuadro", type=int, default=10); a = A.parse_args()
bpy.ops.wm.read_factory_settings(use_empty=True); D = json.load(open(os.path.join(a.carpeta, "poses.json"))); q = [p for p in D["poses"] if p and p["toma"] == a.toma][a.cuadro]
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted(); mat4 = lambda e: C @ Matrix([[e[c * 4 + f] for c in range(4)] for f in range(4)]) @ Ci
bpy.ops.import_scene.gltf(filepath=os.path.abspath(os.path.join(a.carpeta, "piezas.glb"))); ME = {o.name.split(".")[0]: o.data for o in bpy.data.objects if o.type == "MESH"}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
obs = []
for idd, k in q["P"]:
    if idd not in ME: continue
    o = bpy.data.objects.new(idd, ME[idd]); bpy.context.scene.collection.objects.link(o); o.matrix_world = mat4(q["M"][k]); o["k"] = k; obs.append(o)
for o in obs:
    b = [o.matrix_world @ Vector(c) for c in o.bound_box]; lo = [min(v[i] for v in b) for i in range(3)]; hi = [max(v[i] for v in b) for i in range(3)]
    print(o["k"], o.name, [m.name for m in o.data.materials], len(o.data.vertices), [round(x, 2) for x in lo], [round(x, 2) for x in hi])
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.salida), compress=True)
