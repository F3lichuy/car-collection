"""El Lamborghini Countach LP400 (1974) leído con modelos/beam.py, listo para las escenas: frente a -Y, piso en z = 0, pintura "body" y cuatro ruedas aparte con llantas de su época.
   python -I modelos/preparar_countach.py lp400.npz SALIDA.blend"""
import bpy, sys, os, math, numpy as np
from mathutils import Matrix, Vector
ent, sal = sys.argv[1:3]; Z = np.load(ent); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def base(n, col, me=0, ro=.5, **x):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
def vidrio(n, tinte):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); t = N.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (*tinte, 1); g = N.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .015; x = N.new("ShaderNodeMixShader"); f = N.new("ShaderNodeFresnel"); f.inputs[0].default_value = 1.45; ge = N.new("ShaderNodeNewGeometry"); u = N.new("ShaderNodeMath"); u.operation = "SUBTRACT"; u.inputs[0].default_value = 1; L.new(ge.outputs["Backfacing"], u.inputs[1]); k = N.new("ShaderNodeMath"); k.operation = "MULTIPLY"; L.new(f.outputs[0], k.inputs[0]); L.new(u.outputs[0], k.inputs[1]); L.new(k.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m
ne = base("negro", (.012, .012, .013), 0, .5); pl = base("plastico", (.016, .016, .017), 0, .45); pi = base("piel", (.42, .30, .17), 0, .55); al = base("alcantara", (.030, .028, .026), 0, .9); mt = base("metal", (.45, .45, .44), 1, .38)
M = {"countach": base("body", (.8, .5, 0), 0, .35, Coat_Weight=.7, Coat_Roughness=.05), "Plastic": pl, "H_Interlight": base("cromo", (.75, .75, .74), 1, .14), "engine1": base("motor", (.36, .36, .35), .9, .42), "engine2": ne, "engine3": base("tapas", (.05, .05, .05), .2, .5), "interior": pi, "interior_4": mt, "chassis_mid": mt, "LP400_wheel": base("rin", (.62, .62, .61), .85, .30), "wheels_s": base("maza", (.55, .55, .54), 1, .28), "hub_rf": mt, "alcantara": al, "screw": mt, "signal_R": base("mica_ambar", (.72, .20, .01), 0, .12, Coat_Weight=.8), "taillight": base("mica_roja", (.48, .010, .008), 0, .12, Coat_Weight=.8), "reversel": base("mica_blanca", (.8, .8, .78), 0, .15), "reflector": base("reflector", (.85, .85, .84), 1, .14), "cristal": vidrio("cristal", (.80, .85, .84)), "mica_clara": vidrio("mica_clara", (.95, .95, .95)), "escudo": base("escudo", (.62, .45, .14), .8, .3), "tred": base("marco", (.10, .006, .005), 0, .3)}
def cual(m, nm):
    q = m.replace("-material", "").replace("countach_", "")
    if q in ("glass",): return None if "_int" in nm else M["cristal"]
    if q in ("glass_int", "tailp_opt", "in_lowbeam"): return None
    if q == "lights": return M["mica_clara"]
    if q in ("h_lights_glass", "windscreen_light"): return M["mica_clara"]
    if q in ("headlight", "highbeam", "lowbeam", "foglight", "Interlight_light", "reflector", "mirror_F_"): return M["reflector"]
    if q in ("signal_L", "signal_R", "Interlight_signal_R", "Interlight_signal_L"): return M["signal_R"]
    if q == "reverselight": return M["reversel"]
    if "logo" in q: return M["escudo"]
    return M.get(q, ne)
C3 = ("body", "door_L", "door_R", "fender_L", "fender_R", "headlightframe_L", "headlightframe_R", "hood", "nosecone", "tailgate", "trunk"); FUERA = ("dash_light", "hub", "coilover", "wheel"); K = {}; aros = {}
for k in Z.files:
    if not k.endswith("|v"): continue
    nm, m, _ = k.rsplit("|", 2); m = m.rstrip("+"); v, f, n = Z[k], Z[k[:-1] + "f"], Z[k[:-1] + "n"]; c = nm.replace("countach400_", "").replace("countach_", "")
    if nm.startswith("LP400_wheel"): aros.setdefault("del" if "15x8" in nm else "tra", []).append((v, f, n, M["LP400_wheel" if "LP400" in m else "wheels_s"])); continue
    if any(q in c for q in FUERA): continue
    q = cual(m, nm)
    if q is None: continue
    dx = 3. if c in C3 else 4.2138 if v[np.unique(f)][:, 0].max() > 2 else 0; K.setdefault("carroceria", []).append((v - [dx, 0, 0], f, n, q))
def objeto(n, L):
    V, F, N, I, ms, b = [], [], [], [], [], 0
    for v, f, no, m in L:
        u, r = np.unique(f, return_inverse=True); V.append(v[u]); F.append(r.reshape(-1, 3) + b); N.append(no); b += len(u); ms.append(m) if m not in ms else 0; I.append(np.full(len(f), ms.index(m)))
    V, F, N, I = map(np.concatenate, (V, F, N, I)); me = bpy.data.meshes.new(n); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 3, dtype=np.int32)); [me.materials.append(m) for m in ms]; me.polygons.foreach_set("material_index", I.astype(np.int32)); me.update(); ok = np.linalg.norm(N, axis=1) > .5; me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.normals_split_custom_set(np.where(ok[:, None], N, [0, 0, 1]).tolist()) if ok.all() else None; o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
def llanta(r, aro, an, m):  # perfil girado: costado, hombro y piso con canales
    h = an / 2; p = [(-h * .80, aro - .004), (-h * .86, aro + .012), (-h * .97, aro + .35 * (r - aro)), (-h, aro + .55 * (r - aro)), (-h * .97, aro + .74 * (r - aro)), (-h * .88, r - .012), (-h * .78, r - .003)]; ca = [-.62, -.28, .06, .40]; d = []
    for q in ca: x = q * h + h * .11; d += [(x - .006, r), (x - .0045, r - .008), (x + .0045, r - .008), (x + .006, r)]
    p = p + d + [(-x, y) for x, y in p[::-1]]; n = 128; t = np.linspace(0, math.tau, n, endpoint=False); V = np.array([(x, y * math.cos(a), y * math.sin(a)) for a in t for x, y in p]); w = len(p); F = []
    for i in range(n):
        for j in range(w - 1): a, b, c, e = i * w + j, i * w + j + 1, (i + 1) % n * w + j + 1, (i + 1) % n * w + j; F += [(a, c, b), (a, e, c)]
    F = np.array(F); g = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], g) for i in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None]; return V, F, N[F.ravel()], m
go = base("llanta", (.018, .018, .018), 0, .82); S = [objeto("carroceria", K["carroceria"])]
for i, (x, y, k, r, an) in enumerate(((-.752, -1.222, "del", .3214, .205), (-.765, 1.228, "tra", .3283, .222), (.752, -1.222, "del", .3214, .205), (.765, 1.228, "tra", .3283, .222))):
    e = .3556 / 2 * 1.075 / .2075; s = -1 if x < 0 else 1; ax = (an * .92) / max(np.ptp(v[:, 0]) for v, *_ in aros[k]); L = []
    for v, f, n, m in aros[k]:
        g = np.array([s * (1 if "-izq" not in sys.argv else -1), 1, 1.]); f = f[:, ::-1] if g[0] < 0 else f; nn = n * g; nn = nn.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3) if g[0] < 0 else nn; L.append((v * [ax, e, e] * g, f, nn, m))
    L.append(llanta(r, .1778, an, go)); o = objeto(f"rueda{i}", L); o.location = (x, y, r); S.append(o)
bpy.context.view_layer.update(); Q = np.array([o.matrix_world @ v.co for o in S for v in o.data.vertices]); print("medidas (real 4.14 × 1.89 × 1.07)", np.ptp(Q, 0).round(3), "bajo", Q[:, 2].min().round(3)); bpy.data.libraries.write(sal, set(S), fake_user=False, compress=True); print("listo", os.path.getsize(sal) // 1000, "kB")
