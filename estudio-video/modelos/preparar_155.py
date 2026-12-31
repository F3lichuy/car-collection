"""Alfa Romeo 155 (calle o DTM) desde lo leído con modelos/yft.py: en metros, frente a -Y, piso en z = 0, con cofre, tapa, puertas, alerón y ruedas aparte.
   python -I modelos/preparar_155.py CARPETA/nombre_hi SALIDA.blend [dtm|calle]  (también sirve para otros coches de GTA V: generico)"""
import bpy, sys, json, os, re, math
import numpy as np
from mathutils import Matrix, Vector
f, sal = sys.argv[1:3]; DTM = "dtm" in sys.argv; GEN = "generico" in sys.argv; J = json.load(open(f + ".json")); A = np.load(f + ".npz"); T = os.path.dirname(f) + "/tex/"; H = J["huesos"]; MH = A["huesos"]
opc = lambda k, d="": next((x.split("=", 1)[1] for x in sys.argv if x.startswith(k + "=")), d); SIGN = opc("signo"); RIN = opc("rin", ""); QUITA = [x for x in opc("quita").split(",") if x]; extra = [x for x in opc("mas").split(",") if x]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene.collection; IM = {}
def img(n, nc=False):
    if (n, nc) not in IM:
        r = n if n.startswith("/") else T + n + ".dds"
        if not os.path.exists(r): return None
        i = bpy.data.images.load(r, check_existing=False); i.name = os.path.basename(n) + ("_nc" if nc else ""); nc and setattr(i.colorspace_settings, "name", "Non-Color"); i.pack(); IM[n, nc] = i
    return IM[n, nc]
lin = lambda c: tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)
def base(n, col, me=0, ro=.5, **x):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
def nodo_tex(m, n, uv=None, nc=False):
    N, L = m.node_tree.nodes, m.node_tree.links; t = N.new("ShaderNodeTexImage"); t.image = img(n, nc)
    if uv: u = N.new("ShaderNodeUVMap"); u.uv_map = uv; L.new(u.outputs[0], t.inputs[0])
    return t
def normal(m, n, k=.7):
    if not n or not img(n, True) or m.get("nm"): return m
    m["nm"] = 1; N, L = m.node_tree.nodes, m.node_tree.links; t = nodo_tex(m, n, nc=True); s = N.new("ShaderNodeSeparateColor"); c = N.new("ShaderNodeCombineColor"); L.new(t.outputs[0], s.inputs[0]); v = N.new("ShaderNodeMath"); v.operation = "SUBTRACT"; v.inputs[0].default_value = 1; L.new(s.outputs[1], v.inputs[1]); L.new(s.outputs[0], c.inputs[0]); L.new(v.outputs[0], c.inputs[1]); c.inputs[2].default_value = 1; q = N.new("ShaderNodeNormalMap"); q.inputs[0].default_value = k; L.new(c.outputs[0], q.inputs[1]); L.new(q.outputs[0], N["Principled BSDF"].inputs["Normal"]); return m
def textura(m, n, alfa=False):
    if not img(n) or m.get("tx"): return m
    m["tx"] = 1; L = m.node_tree.links; t = nodo_tex(m, n); b = m.node_tree.nodes["Principled BSDF"]; L.new(t.outputs[0], b.inputs["Base Color"]); alfa and L.new(t.outputs[1], b.inputs["Alpha"]); return m
def vidrio(n, tinte=(.86, .90, .89), extra=0):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); t = N.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (*tinte, 1); g = N.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .02; fr = N.new("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.45; a = N.new("ShaderNodeMath"); a.inputs[1].default_value = extra; L.new(fr.outputs[0], a.inputs[0]); x = N.new("ShaderNodeMixShader"); L.new(a.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m
def rotulo(m, n):  # calcas de carreras sobre la pintura, por su segundo mapa
    if not n or not img(n) or m.get("ro"): return m
    m["ro"] = 1; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; t = nodo_tex(m, n, "uv1"); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.name = "rotulo"; x.inputs[6].default_value = b.inputs["Base Color"].default_value; L.new(t.outputs[1], x.inputs[0]); L.new(t.outputs[0], x.inputs[7]); L.new(x.outputs[2], b.inputs["Base Color"]); return m
PINT = dict(Coat_Weight=.7, Coat_Roughness=.05)
def hace(k, m):
    t = m["tex"]; d = t[0] if t else ""; h = f"{m['archivo']:08x}"; n = f"j{k}_{d}"[:60]; nm = next((x for x in t if re.search(r"(nrm|nrml|_nm|_n|_norm|_normal|_nrm)$", x) and "blank" not in x and "plate" not in x), None)
    if h == "79ee0741": return rotulo(base("body", (.5, .5, .5), 0, .35, **PINT), SIGN)
    if h in ("fe0dfcf6",): return base("body", (.5, .5, .5), 0, .35, **PINT)
    if h == "2315a09a": return vidrio("cristal")
    if h == "b88dc892": return vidrio("cristal" if not d.startswith("glass_d") else "mica_clara", (.86, .90, .89) if not d.startswith("glass_d") else (.95, .95, .95), 0 if not d.startswith("glass_d") else .02)
    if h == "c333cc82" and opc("pinta") == "2": return base("body", (.5, .5, .5), 0, .35, **PINT)
    if h == "c333cc82": return base("pintura2", (.10, .10, .11), .2, .45)
    if h == "f8191de8": return base("agujas", (.5, .5, .5), 0, .5, Alpha=0)
    if h == "8f5e680f": return base("portaplaca", (.60, .60, .58), 0, .5)
    if h in ("15c02012", "84b70f7f"): return textura(base(n, (.4, .4, .4), 0, .15, Coat_Weight=.8), d)
    if h == "80e16bee" and re.search("tyre|tire|gomma", d): return normal(base("llanta", (.014, .014, .015), 0, .80), nm, .8)
    if h == "80e16bee" and ("dis" in d): return normal(textura(base("disco", (.30, .30, .31), .9, .35), d), nm, .6)
    if h == "80e16bee" and DTM: return textura(base("rin", (.42, .43, .44), .75, .35), d)
    if h == "80e16bee": return base("negro", (.010, .010, .011), 0, .46) if d.startswith("rgba01") else base("rin", (.44, .45, .46), .85, .32)
    if re.match(r"rgba[0-9a-f]{8}$", d): return base(n, lin([int(d[4 + 2 * i:6 + 2 * i], 16) / 255 for i in range(3)]), .5 if d.startswith(("rgba72", "rgba8c")) else 0, .45, Alpha=int(d[10:12], 16) / 255 if h == "08bdf721" else 1)
    if d == "chrome": return normal(base(n if nm else "cromo", (.70, .70, .71), 1, .14), nm)
    if d in ("alu", "alu_s2"): return base("aluminio", (.60, .60, .61), 1, .30)
    if d.startswith("common_carbon"): return normal(textura(base(n, (.02, .02, .02), 0, .32, Coat_Weight=.5), d), nm, .3)
    if h in ("a9218c5d",) or d in ("dinghyblack", "black", ""): return normal(base("negro" if not nm else n, (.010, .010, .011), 0, .48), nm, .5)
    if d == "vehicle_generic_smallspecmap": return base("gris_" + ("tela" if "alcnt" in str(nm) else "met"), (.05, .05, .055) if "alcnt" in str(nm) else (.30, .30, .31), 0 if "alcnt" in str(nm) else .8, .6 if "alcnt" in str(nm) else .4)
    al = h in ("08bdf721", "3e184728"); return normal(textura(base(n, (.2, .2, .2), .8 if re.search("badge|screw|rivet|lock|mechanicals|155_001", d) else 0, .42), d, alfa=al), nm)
MA = [hace(k, m) for k, m in enumerate(J["mats"])]; GIRO = Matrix.Rotation(math.pi, 4, "Z"); GR = {}; fi = []
TAPA = ("boot", "taillight_l", "taillight_r", "reversinglight_l", "reversinglight_r", "windscreen_r") if GEN is False and not DTM else ("boot",)
FIJO = lambda n: None if n.startswith(("wheelmesh", "neon", "slip", "overheat", "interiorlight", "dashglow")) or n in QUITA else "tapa" if n in TAPA[:1] else "cofre" if n == "bonnet" else "motor" if n == "engineblock" else "puerta_i" if n in ("door_dside_f", "window_lf", "handle_dside_f") else "puerta_d" if n in ("door_pside_f", "window_rf", "handle_pside_f") else "volante" if n == "steeringwheel" else n if n in extra else "carroceria"
def agrega(g, P, N, uv, u1, I, mi): g = GR.setdefault(g, dict(P=[], N=[], U=[], V=[], I=[], M=[], n=0)); g["P"].append(P); g["N"].append(N); g["U"].append(uv); g["V"].append(u1); g["I"].append(I.astype("i8") + g["n"]); g["M"].append(np.full(len(I), mi)); g["n"] += len(P)
for i, g in enumerate(J["geos"]):
    P = A[f"{i}_pos"][:, :3].astype("f8"); N = A[f"{i}_nor"][:, :3].astype("f8"); z = np.zeros((len(P), 2)); uv = A[f"{i}_uv0"].astype("f8") if f"{i}_uv0" in A else z; u1 = A[f"{i}_uv1"].astype("f8") if f"{i}_uv1" in A else z; I = A[f"{i}_I"]
    if f"{J['mats'][g['mat']]['archivo']:08x}" == "2315a09a" and any(f"{m['archivo']:08x}" == "b88dc892" for m in J["mats"]) and "parabrisas" not in sys.argv: continue
    if f"{J['mats'][g['mat']]['archivo']:08x}" == "8f5e680f" and "sinplaca" in sys.argv: continue
    if f"{J['mats'][g['mat']]['archivo']:08x}" in ("2315a09a", "b88dc892") and GEN and len(P) < 6000: q = np.exp(-((P[:, None] - P[None]) ** 2).sum(2) / .02) * (N @ N.T > .6); N = q @ N; N /= np.linalg.norm(N, axis=1)[:, None]  # el parabrisas viene en pedazos: se alisa
    if opc("borra"): bo = [float(x) for x in opc("borra").split(",")]; dentro = (g["mat"] == bo[0]) & (P > bo[1:4]).all(1) & (P < bo[4:7]).all(1); I = I[~dentro[I].any(1)]
    if g["pre"]: fi.append((P, N, uv, u1, I, g["mat"])); continue
    if g["skin"]: h = A[f"{i}_hueso"]; k = np.take_along_axis(h, A[f"{i}_peso"].argmax(1)[:, None], 1)[:, 0]
    else: k = np.full(len(P), H.index(g["hueso"]))
    kt = k[I[:, 0]]
    for b in np.unique(kt):
        q = FIJO(H[b])
        if q: agrega(q, P, N, uv, u1, I[kt == b], g["mat"])
R4 = {n: MH[H.index(n)][:3, 3] for n in ("wheel_lf", "wheel_rf", "wheel_lr", "wheel_rr")}; rr = max(np.abs(p[0][:, 2]).max() for p in fi) if fi else .3; piso = -(np.mean([v[2] for v in R4.values()]) - rr); OB = []
def objeto(n, g, M=None, centro=None):
    P, N, U, V1, I, mi = (np.concatenate(g[k]) for k in "PNUVIM"); us, I = np.unique(I, return_inverse=True); I = I.reshape(-1, 3); P, N, U, V1 = P[us], N[us], U[us], V1[us]; ok = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I, mi = I[ok], mi[ok]
    M = np.array(M if M is not None else Matrix.Translation((0, 0, piso))); G4 = np.array(GIRO) @ M; P = P @ G4[:3, :3].T + G4[:3, 3]; N = N @ G4[:3, :3].T; c = np.zeros(3) if centro is None else np.array(centro); P = P - c
    me = bpy.data.meshes.new(n); me.from_pydata(P.tolist(), [], I.tolist()); ms = []; me.polygons.foreach_set("material_index", [ms.index(MA[q]) if MA[q] in ms else (ms.append(MA[q]), len(ms) - 1)[1] for q in mi]); [me.materials.append(m) for m in ms]
    for nu, W in (("uv", U), ("uv1", V1)): l = me.uv_layers.new(name=nu); q = W[I.ravel()]; l.data.foreach_set("uv", np.stack([q[:, 0], 1 - q[:, 1]], 1).ravel().astype("f4"))
    me.shade_smooth(); me.normals_split_custom_set_from_vertices(N.tolist()); o = bpy.data.objects.new(n, me); S.objects.link(o); o.location = c; OB.append(o); return o
for n, g in list(GR.items()): objeto(n, g)
for i, n in enumerate(("wheel_rf", "wheel_rr", "wheel_lf", "wheel_lr")):
    p = R4[n]; GR = {}; [agrega("r", *q) for q in fi]; lado = Matrix.Rotation(math.pi, 4, "Z") if p[0] > 0 else Matrix(); c = np.array(GIRO)[:3, :3] @ (p + [0, 0, piso]); fi and objeto(f"rueda{i}", GR["r"], Matrix.Translation(tuple(p + [0, 0, piso])) @ lado, c)
bpy.context.view_layer.update(); V = np.array([o.matrix_world @ Vector(c) for o in OB for c in o.bound_box]); print("medidas", (V.max(0) - V.min(0)).round(3), "bajo", V[:, 2].min().round(3), "radio", round(float(rr), 3), "ejes", {n: v.round(2).tolist() for n, v in R4.items()})
for o in OB: b = np.array([o.matrix_world @ Vector(c) for c in o.bound_box]); print(o.name, len(o.data.polygons), b.min(0).round(2), b.max(0).round(2))
bpy.data.libraries.write(sal, set(OB), fake_user=False, compress=True); print("listo", os.path.getsize(sal) // 1000, "kB")
