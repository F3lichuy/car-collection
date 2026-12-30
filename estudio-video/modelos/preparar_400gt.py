"""El Lamborghini 400 GT leído con modelos/kn5.py, listo para las escenas: frente a -Y, piso en z = 0, pintura "body" y cuatro ruedas aparte.
   python -I modelos/preparar_400gt.py crudo.blend SALIDA.blend"""
import bpy, sys, os
import numpy as np
from mathutils import Matrix, Vector
ent, sal = sys.argv[1:3]; bpy.ops.wm.open_mainfile(filepath=ent); sc = bpy.context.scene
def base(n, col, me=0, ro=.5, alfa=None, **x):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
def vidrio(n, tinte):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); t = N.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (*tinte, 1); g = N.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .015; x = N.new("ShaderNodeMixShader"); f = N.new("ShaderNodeFresnel"); f.inputs[0].default_value = 1.45; ge = N.new("ShaderNodeNewGeometry"); u = N.new("ShaderNodeMath"); u.operation = "SUBTRACT"; u.inputs[0].default_value = 1; L.new(ge.outputs["Backfacing"], u.inputs[1]); k = N.new("ShaderNodeMath"); k.operation = "MULTIPLY"; L.new(f.outputs[0], k.inputs[0]); L.new(u.outputs[0], k.inputs[1]); L.new(k.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m
def con(m, viejo, tinte=None, ro=.6):  # se queda con su textura, sin brillo de plástico
    t = next((n for n in viejo.node_tree.nodes if n.type == "TEX_IMAGE"), None)
    if t: N, L = m.node_tree.nodes, m.node_tree.links; i = N.new("ShaderNodeTexImage"); i.image = t.image; L.new(i.outputs[0], N["Principled BSDF"].inputs["Base Color"])
    return m
V = {m.name: m for m in bpy.data.materials}; cr = base("cromo", (.80, .80, .79), 1, .10); go = base("goma", (.014, .014, .015), 0, .75); ne = base("negro", (.012, .012, .013), 0, .55); cu = lambda n: con(base("piel_" + n[:9], (.1, .1, .1), 0, .55), V[n])
M = dict(carpaint=base("body", (.5, .5, .5), 0, .35, Coat_Weight=.7, Coat_Roughness=.05), rim=base("rin", (.70, .70, .69), 1, .20), ext_glass=vidrio("cristal", (.86, .90, .89)), exhaust_grey=base("escape", (.30, .29, .27), .9, .4), Tyre=con(base("llanta", (.02, .02, .02), 0, .85), V["Tyre"]), redglass=base("mica_roja", (.42, .008, .006), 0, .15, Coat_Weight=.6), orangeglass=base("mica_ambar", (.65, .16, .01), 0, .15, Coat_Weight=.6), whiteglass=vidrio("mica_clara", (.93, .93, .93)), headglass=vidrio("faro", (.94, .95, .95)), headlights=base("reflector", (.85, .85, .84), 1, .16), clearglass=base("bulbo", (.8, .78, .72), 0, .2), metal=base("metal", (.5, .5, .5), 1, .35), mirrorMiddle=base("espejo", (.8, .8, .8), 1, .03))
for n in V:
    l = n.lower()
    if n in M: continue
    M[n] = cr if "chrome" in l or n in ("SW_metal", "INT_metal_misc") else go if "gomma" in l else cu(n) if any(q in l for q in ("leather", "carpet", "wood", "loghi", "badge", "#2", "gauge_e", "needle", "lamps", "disc")) else ne
FUERA = ("INT_glass", "INT_gauge_glass", "INT_dashboard_radio_glass", "EXT_rivet", "INT_gauge_emissive")
G = {}; RU = ("wheel_rf", "wheel_rr", "wheel_lf", "wheel_lr"); C = {}
for o in list(sc.collection.objects):
    p = o["padres"].lower()
    if not o["visible"] or o.name.startswith(FUERA) or o.data.materials[0].name == "windowglass" or "plate" in o.data.materials[0].name.lower(): bpy.data.objects.remove(o); continue
    o.data.materials[0] = M[o.data.materials[0].name]; k = next((f"rueda{i}" for i, r in enumerate(RU) if f"/{r}" in p), "carroceria"); G.setdefault(k, []).append(o)
    if "tyre" in o.name.lower() and k != "carroceria": b = np.array([v.co for v in o.data.vertices]); C[k] = ((b.max(0) + b.min(0)) / 2, np.ptp(b[:, 2]) / 2)
SA = []; r = np.mean([c[1] for c in C.values()]); piso = {k: c[0][2] - c[1] for k, c in C.items()}; print("piso de cada rueda", piso)
baja = np.mean(list(piso.values())); cx = np.mean([c[0][0] for c in C.values()]); my = np.mean([c[0][1] for c in C.values()])
for k, L in sorted(G.items()):
    with bpy.context.temp_override(active_object=L[0], selected_editable_objects=L, selected_objects=L, object=L[0]): bpy.ops.object.join()
    o = L[0]; o.name = o.data.name = k; [o.__delitem__(q) for q in list(o.keys())]; d = Vector((-cx, -my, -baja)) if k == "carroceria" else Vector(-C[k][0]); o.data.transform(Matrix.Translation(d)); SA.append(o)
    if k != "carroceria": o.location = C[k][0] - np.array([cx, my, 0]); o.location.z = C[k][1]
bpy.context.view_layer.update(); Q = np.array([o.matrix_world @ Vector(c) for o in SA for c in o.bound_box]); print("medidas", np.ptp(Q, 0).round(3), "bajo", Q[:, 2].min().round(3), [(o.name, len(o.data.polygons)) for o in SA])
bpy.data.libraries.write(sal, set(SA), fake_user=False, compress=True); print("listo", os.path.getsize(sal) // 1000, "kB")
