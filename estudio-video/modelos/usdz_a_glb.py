"""Pasa un .usdz (o .glb con nombres repetidos) de Sketchfab a .glb limpio, con la trompa hacia -Y y todo aplicado.
   python modelos/usdz_a_glb.py ENTRADA.usdz SALIDA.glb [--quita MATERIAL,PREFIJO*] [--gira] [--puerta 38-47:48-56]
   --puerta: borra los Object_N del primer rango (puerta abierta) y pone en su lugar el espejo del segundo (la cerrada)"""
import bpy, argparse
from mathutils import Matrix
A = argparse.ArgumentParser(); A.add_argument("entrada"); A.add_argument("salida"); A.add_argument("--quita", default=""); A.add_argument("--gira", action="store_true"); A.add_argument("--puerta"); a = A.parse_args()
bpy.ops.wm.read_factory_settings(use_empty=True); (bpy.ops.import_scene.gltf if a.entrada.endswith(".glb") else bpy.ops.wm.usd_import)(filepath=a.entrada); dg = bpy.context.evaluated_depsgraph_get(); col = bpy.context.scene.collection
Q = [q for q in a.quita.split(",") if q]; fuera = lambda n: any(n.startswith(q[:-1]) if q.endswith("*") else n == q for q in Q)
rango = lambda t: {f"Object_{i}" for i in range(int(t.split("-")[0]), int(t.split("-")[1]) + 1)}
borra, espejo = map(rango, a.puerta.split(":")) if a.puerta else (set(), set()); G = Matrix.Rotation(3.14159265, 4, "Z") if a.gira else Matrix(); nuevos = []
def pieza(o, M, voltea=False):
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(M @ o.matrix_world)
    if voltea ^ ((M @ o.matrix_world).determinant() < 0) and not voltea or voltea: me.flip_normals()
    n = bpy.data.objects.new(f"p{len(nuevos)}", me); nuevos.append(n)
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    if o.name in borra or (o.material_slots and all(s.material and fuera(s.material.name) for s in o.material_slots)): continue
    pieza(o, G)
    if o.name in espejo: pieza(o, Matrix.Scale(-1, 4, (1, 0, 0)), True)
for o in list(bpy.data.objects):
    if o not in nuevos: bpy.data.objects.remove(o)
for n in nuevos: col.objects.link(n)
bpy.ops.export_scene.gltf(filepath=a.salida, export_format="GLB", export_image_format="JPEG", export_animations=False, export_skins=False); print("listo", a.salida, len(nuevos), "piezas")
