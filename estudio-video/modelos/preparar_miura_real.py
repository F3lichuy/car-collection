"""Miura realista a partir de los modelos leídos con modelos/yft.py: en metros, frente a -Y, piso en z = 0, con ruedas, puertas, cofre, tapa, volante y motor aparte.
   python -I modelos/preparar_miura_real.py CARPETA/nombre SALIDA.blend [sv|espada]"""
import bpy, sys, json, os, re, math
import numpy as np
from mathutils import Matrix, Vector
f, sal = sys.argv[1:3]; SV = "sv" in sys.argv; ESP = "espada" in sys.argv; J = json.load(open(f + ".json")); A = np.load(f + ".npz"); T = os.path.dirname(f) + "/tex/"; H = J["huesos"]; MH = A["huesos"]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene.collection; IM = {}
def img(n, nc=False):
    if (n, nc) not in IM:
        if not os.path.exists(T + n + ".dds"): return None
        i = bpy.data.images.load(T + n + ".dds", check_existing=False); i.name = n + ("_nc" if nc else ""); nc and setattr(i.colorspace_settings, "name", "Non-Color"); i.pack(); IM[n, nc] = i
    return IM[n, nc]
lin = lambda c: tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)
def base(n, col, me=0, ro=.5, **x):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro; [setattr(b.inputs[q.replace("_", " ")], "default_value", v) for q, v in x.items()]; return m
def normal(m, n, k=.8, esc=1):
    i = img(n, True)
    if not i: return m
    N, L = m.node_tree.nodes, m.node_tree.links; t = N.new("ShaderNodeTexImage"); t.image = i; s = N.new("ShaderNodeSeparateColor"); c = N.new("ShaderNodeCombineColor"); v = N.new("ShaderNodeMath"); v.operation = "SUBTRACT"; v.inputs[0].default_value = 1; L.new(t.outputs[0], s.inputs[0]); L.new(s.outputs[0], c.inputs[0]); L.new(s.outputs[1], v.inputs[1]); L.new(v.outputs[0], c.inputs[1]); c.inputs[2].default_value = 1
    q = N.new("ShaderNodeNormalMap"); q.inputs[0].default_value = k; L.new(c.outputs[0], q.inputs[1]); L.new(q.outputs[0], N["Principled BSDF"].inputs["Normal"]); return m
def textura(m, n, alfa=False, tinte=None):
    i = img(n)
    if not i: return m
    N, L = m.node_tree.nodes, m.node_tree.links; t = N.new("ShaderNodeTexImage"); t.image = i; b = N["Principled BSDF"]
    if tinte: x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*tinte, 1); L.new(t.outputs[0], x.inputs[6]); L.new(x.outputs[2], b.inputs["Base Color"])
    else: L.new(t.outputs[0], b.inputs["Base Color"])
    if alfa: L.new(t.outputs[1], b.inputs["Alpha"])
    return m
def vidrio(n, tinte=(.86, .90, .89), ior=1.45, extra=0):  # vidrio delgado: deja ver el interior y refleja según el ángulo
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); t = N.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (*tinte, 1); g = N.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .015; x = N.new("ShaderNodeMixShader"); fr = N.new("ShaderNodeFresnel"); fr.inputs[0].default_value = ior; a = N.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = .9; a.inputs[2].default_value = extra; L.new(fr.outputs[0], a.inputs[0]); L.new(a.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m
GRIS = (.34, .35, .36)
def hace(k, m):
    t = [x for x in m["tex"]]; d = t[0] if t else ""; nm = next((x for x in t if re.search(r"(nrm|nrml|_nm|_n|normal)$", x) and "blank" not in x and "psfix" not in x and "generic" not in x), None); h = f"{m['archivo']:08x}"; n = f"j{k}_{d}"[:60]
    if ESP:
        if h == "fe0dfcf6": return base("body", (.5, .5, .5), 0, .35, Coat_Weight=.7, Coat_Roughness=.05)
        if h in ("2315a09a", "b88dc892"): return vidrio("cristal") if d.startswith(("vehicle", "defrost")) else vidrio("mica_clara", (.95, .95, .95), extra=.02)
        if h == "15c02012" or d == "glass_lights": return base("mica", (.42, .010, .006), 0, .12, Coat_Weight=1., Transmission_Weight=.3) if d in ("emissive_rear",) else vidrio("luz_faro", (.96, .96, .95), 1.5, .05)
        if d == "chrome0": return base("cromo", (.72, .72, .73), 1, .13)
        if d == "vehicle_generic_smallspecmap": return base("rin", (.42, .43, .44), .95, .33) if h == "80e16bee" else base("satin", (.45, .45, .46), .9, .35)
        if d.startswith("tyre"): return base("llanta", (.012, .012, .013), 0, .78)
        if d == "brakedisc": return base("disco", (.30, .30, .31), .95, .35)
        if h == "a9218c5d" or d == "carpet": return base("alfombra", (.03, .022, .016), 0, .95)
        if d in ("apc_black",): return base("cuero_asiento", (.07, .035, .018), 0, .5)
        if d in ("alu_grey_001", "black_titanium", "specmap_grey01"): return base(d, (.30, .30, .31) if d != "black_titanium" else (.08, .08, .085), .9, .4)
        if d in ("black", "plastic", "0097", ""): return base("negro", (.010, .010, .011), 0, .46)
    if h in ("fe0dfcf6",) or (h == "79ee0741" and k == 6): return base("body", (.5, .5, .5), 0, .35, Coat_Weight=.7, Coat_Roughness=.05)
    if h == "c333cc82" or (h == "79ee0741"): return base("faldon", (.50, .51, .52), .7, .42, Coat_Weight=.3)
    if h in ("2315a09a", "b88dc892") and d != "ext_light_glass": return vidrio("cristal")
    if d == "ext_light_glass": return vidrio("mica_clara", (.95, .95, .95), extra=.02)
    if h == "15c02012" or d.startswith("bmw_507_59_gls_ridges_001"):
        q = vidrio("luz_faro", (.96, .96, .95), 1.5, .05) if SV or d.startswith("bmw") else vidrio("mica_clara", (.95, .95, .95), extra=.02); return q
    if "red" in d and "honey" in d: return base("mica", (.42, .010, .006), 0, .12, Coat_Weight=1., Transmission_Weight=.3)
    if "orange" in d: return base("ambar", (.75, .22, .01), 0, .12, Coat_Weight=1., Transmission_Weight=.3)
    if h == "f8191de8": return base("agujas", (.5, .5, .5), 0, .5, Alpha=0)
    if h == "8f5e680f": return base("portaplaca", (.02, .02, .02), 0, .6)
    if d == "tirediff": return normal(textura(base("llanta", (.02, .02, .021), 0, .78), d, tinte=(.42, .42, .42)), "tirenorm", 1.)
    if h == "80e16bee" and d in ("chrome", "rims_clr", "vehicle_generic_smallspecmap"): return normal(base("rin" if m["cubo"] == 0 and d != "vehicle_generic_smallspecmap" and "ext_rim_nrm" not in t[2:3] + ["_"] * (not SV) or d in ("chrome",) else "maza", GRIS if not SV else (.42, .43, .44), .95, .33), "ext_rim_nrm" if SV else "", .5)
    if d == "disk_color": return normal(base("disco", (.30, .30, .31), .95, .35), "disk_nm", .6)
    if re.match(r"rgba[0-9a-f]{8}$", d):
        c = lin([int(d[4 + 2 * i:6 + 2 * i], 16) / 255 for i in range(3)]); al = t[-1]
        if h == "8bdf721": return base("detalle_neg", (.02, .02, .02), 0, .5, Alpha=int(d[10:12], 16) / 255 if d != "rgbaffffffff" else .0)
        return base(n, c, .0, .32 if "shiny" in al else .45 if "leather" in al else .55)
    if d == "dark_chrome": return base("negro_sat", (.014, .014, .015), 0, .3)
    if d == "chrome": return base("cromo", (.72, .72, .73), 1, .13)
    if d in ("alu", "alu_s2", "cup"): return base("aluminio", (.62, .62, .63), 1, .28 if d != "cup" else .08)
    if d.startswith("org_grain") or d in ("00a2e800", "leather_new_002w"): return normal(base("cuero" if not d.startswith("leather") else "cuero_asiento", (.022, .021, .021), 0, .48, Sheen_Weight=.05), nm or "org_grain_001_nrml", .55)
    if d.startswith("carpet") or d == "002b4000": return normal(base("alfombra", (.012, .012, .013), 0, .95), nm or "carpet_nrm", .8)
    if d.startswith("roughness_fine") or d in ("dinghyblack", "black", "common_black70"): return base("negro", (.010, .010, .011), 0, .46)
    if h == "08bdf721": return (lambda q: normal(q, nm, .8) if nm else q)(textura(base(n, (.1, .1, .1), .85 if re.search("lam_|badge|emblem|loghi|bertone|screw|lug|lock", d) else 0, .32), d, alfa=True))
    q = textura(base(n, (.2, .2, .2), .75 if d in ("engine_chassis", "rims_clr", "ext_caliper_occ") else 0, .42), d); return normal(q, nm, .7) if nm else q
MIC = dict(ambar=len(J["mats"]), mica=len(J["mats"]) + 1, mica_clara=len(J["mats"]) + 2)
MA = [hace(k, m) for k, m in enumerate(J["mats"])] + [base("ambar", (.75, .22, .01), 0, .12, Coat_Weight=1., Transmission_Weight=.3), base("mica", (.42, .010, .006), 0, .12, Coat_Weight=1., Transmission_Weight=.3), vidrio("mica_clara", (.95, .95, .95), extra=.02)]
GIRO = Matrix.Rotation(math.pi, 4, "Z"); GR = {}; ru = {}
FIJO = lambda n: "tapa" if n in ("boot", "taillight_l", "taillight_r", "indicator_lr", "indicator_rr", "reversinglight_l", "reversinglight_r") else "cofre" if n in ("bonnet", "headlight_l", "headlight_r", "light_cover", "misc_a") and not (SV and n == "misc_a") else "puerta_i" if n in ("door_dside_f", "window_lf") else "puerta_d" if n in ("door_pside_f", "window_rf") else "volante" if n == "steeringwheel" else None if n.startswith("wheelmesh") or n in ("extra_1", "extra_11") else "carroceria"
if ESP: FIJO = lambda n: None if n.startswith(("wheelmesh", "hub", "exhaust_", "extra_", "bobble", "interiorlight", "dashglow", "overheat", "slip", "neon")) else "carroceria"
MOT = () if ESP else ("engine_chassis", "rims_clr", "ext_decal", "undercarriage_001_diff")
def agrega(g, P, N, uv, I, mi): g = GR.setdefault(g, dict(P=[], N=[], U=[], I=[], M=[], n=0)); g["P"].append(P); g["N"].append(N); g["U"].append(uv); g["I"].append(I.astype("i8") + g["n"]); g["M"].append(np.full(len(I), mi)); g["n"] += len(P)
fi = {}
for i, g in enumerate(J["geos"]):
    P = A[f"{i}_pos"][:, :3].astype("f8"); N = A[f"{i}_nor"][:, :3].astype("f8"); uv = A[f"{i}_uv0"].astype("f8") if f"{i}_uv0" in A else np.zeros((len(P), 2)); I = A[f"{i}_I"]; d = (J["mats"][g["mat"]]["tex"] or [""])[0]
    if f"{J['mats'][g['mat']]['archivo']:08x}" == "2315a09a": continue  # segunda capa del parabrisas (la que se estrella en el juego)
    if ESP and d in ("phone_basecolor", "buttons_basecolor", "pb01", "pb02", "speaker_002_diff", "jaeger"): continue
    if g["pre"]: fi.setdefault("r", []).append((P, N, uv, I, g["mat"])); continue
    if g["skin"]:
        h = A[f"{i}_hueso"]; k = np.take_along_axis(h, A[f"{i}_peso"].argmax(1)[:, None], 1)[:, 0]
    else: k = np.full(len(P), H.index(g["hueso"]))
    kt = k[I[:, 0]]
    for b in np.unique(kt):
        q = FIJO(H[b]); 
        if q is None or (SV and d in ("rims_clr", "tirediff", "disk_color") and H[b] == "bonnet"): q = q if q and d not in ("tirediff", "disk_color", "rims_clr") else ("refaccion" if q else None)
        if q is None: continue
        It = I[kt == b]
        if q == "carroceria" and d in MOT:
            c = P[It].mean(1); mo = c[:, 1] < -.70; agrega("motor", P, N, uv, It[mo], g["mat"]); It = It[~mo]
        if d == "ext_light_glass" and q == "tapa":
            c = np.abs(P[It].mean(1)); z = P[It].mean(1)[:, 2] > .27
            for zz, mm in ((z & (c[:, 0] > .59), "ambar"), (z & (c[:, 0] <= .59) & (c[:, 0] > .49), "mica"), (z & (c[:, 0] <= .49), "mica_clara"), (~z, "mica")):
                if zz.any(): agrega(q, P, N, uv, It[zz], MIC[mm])
            continue
        if len(It): agrega(q, P, N, uv, It, g["mat"])
R4 = {n: MH[H.index(n)][:3, 3] for n in ("wheel_lf", "wheel_rf", "wheel_lr", "wheel_rr")}; rr = max(np.abs(p[0][:, 2]).max() for p in fi["r"]); piso = -(np.mean([v[2] for v in R4.values()]) - rr); OB = []
def objeto(n, g, M=None, centro=None):
    P = np.concatenate(g["P"]); N = np.concatenate(g["N"]); U = np.concatenate(g["U"]); I = np.concatenate(g["I"]); mi = np.concatenate(g["M"]); us, I = np.unique(I, return_inverse=True); I = I.reshape(-1, 3); P, N, U = P[us], N[us], U[us]
    ok = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I, mi = I[ok], mi[ok]
    M = np.array(M if M is not None else Matrix.Translation((0, 0, piso))); G4 = np.array(GIRO) @ M; P = P @ G4[:3, :3].T + G4[:3, 3]; N = N @ G4[:3, :3].T; c = np.zeros(3) if centro is None else np.array(centro); P = P - c
    me = bpy.data.meshes.new(n); me.from_pydata(P.tolist(), [], I.tolist()); ms = []; me.polygons.foreach_set("material_index", [ms.index(MA[q]) if MA[q] in ms else (ms.append(MA[q]), len(ms) - 1)[1] for q in mi]); [me.materials.append(m) for m in ms]
    l = me.uv_layers.new(name="uv"); q = U[I.ravel()]; q = np.stack([q[:, 0], 1 - q[:, 1]], 1); l.data.foreach_set("uv", q.ravel().astype("f4")); me.shade_smooth(); assert len(me.polygons) == len(I); me.normals_split_custom_set_from_vertices(N.tolist())
    o = bpy.data.objects.new(n, me); S.objects.link(o); o.location = c; OB.append(o); return o
for n, g in GR.items(): objeto(n, g)
for i, n in enumerate(("wheel_rf", "wheel_rr", "wheel_lf", "wheel_lr")):  # rueda0..3: igual que en el modelo anterior (lado -X adelante y atrás, lado +X adelante y atrás)
    p = R4[n]; GR = {}; [agrega("r", *q) for q in fi["r"]]; lado = Matrix.Rotation(math.pi, 4, "Z") if p[0] > 0 else Matrix(); an = 1.18 if SV and n.endswith("r") else 1.; c = np.array(GIRO)[:3, :3] @ (p + [0, 0, piso]); objeto(f"rueda{i}", GR["r"], Matrix.Translation(tuple(p + [0, 0, piso])) @ Matrix.Diagonal((an, 1, 1, 1)) @ lado, c)
V = np.array([o.matrix_world @ Vector(c) for o in OB for c in o.bound_box]) if bpy.context.view_layer.update() is None else 0; print("medidas", (V.max(0) - V.min(0)).round(3), "alto", V[:, 2].max().round(3), "bajo", V[:, 2].min().round(3), "radio", round(float(rr), 3))
for o in OB: print(o.name, len(o.data.polygons), [m.name for m in o.data.materials][:40] if o.name in ("carroceria", "rueda0") else "")
bpy.data.libraries.write(sal, set(OB), fake_user=False, compress=True); print("listo", sal, os.path.getsize(sal) // 1000, "kB")
