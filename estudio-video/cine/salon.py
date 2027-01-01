"""El salón de 1963: el Giulia de calle en su plataforma, cortinas, letrero y otros coches de la época al fondo.
   python cine/salon.py GUION.json SALIDA MODELOS --tomas a,b --cuadros 0,40 [--muestras 64] [--esc 1] [--gpu]"""
import bpy, sys, json, math, os, argparse, random
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); [ap.add_argument(x) for x in ("guion", "salida", "modelos")]; ap.add_argument("--tomas", default=""); ap.add_argument("--cuadros", default=""); ap.add_argument("--paso", type=int, default=1); ap.add_argument("--muestras", type=int, default=64); ap.add_argument("--esc", type=float, default=1); ap.add_argument("--gpu", action="store_true"); a = ap.parse_args()
G = json.load(open(a.guion)); bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; R = esc.render; cy = esc.cycles; random.seed(3)
def mat(n, col, met=0., rug=.5, emite=0., **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = met; b.inputs["Roughness"].default_value = rug
    if emite: b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emite
    for q, v in k.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
def ruido(m, esc_, r0, r1, bulto=.02):
    n, L = m.node_tree.nodes, m.node_tree.links; b = n["Principled BSDF"]; t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = esc_; t.inputs["Detail"].default_value = 8; r = n.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value = r0; r.inputs["To Max"].default_value = r1; L.new(t.outputs[0], r.inputs["Value"]); L.new(r.outputs[0], b.inputs["Roughness"]); q = n.new("ShaderNodeBump"); q.inputs["Strength"].default_value = bulto; L.new(t.outputs[0], q.inputs["Height"]); L.new(q.outputs[0], b.inputs["Normal"]); return m
def malla(n, vs, fs, m, suave=False):
    me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs); me.materials.append(m); [setattr(p, "use_smooth", suave) for p in me.polygons]; o = bpy.data.objects.new(n, me); esc.collection.objects.link(o); return o
def cilindro(p, r, h, m, n=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=(p[0], p[1], p[2] + h / 2)); o = bpy.context.object; o.data.materials.append(m); b = o.modifiers.new("b", "BEVEL"); b.width = .012; b.segments = 3; b.limit_method = "ANGLE"; [setattr(q, "use_smooth", True) for q in o.data.polygons]; return o
def caja(x0, x1, y0, y1, z0, z1, m): return malla("caja", [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
def coche(ruta, largo, pos, giro, limpia=True):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ruta); nu = [o for o in bpy.data.objects if o not in antes]; bpy.context.view_layer.update(); ms = [o for o in nu if o.type == "MESH"]; P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; lo = Vector([min(q[i] for q in P) for i in range(3)]); hi = Vector([max(q[i] for q in P) for i in range(3)]); k = largo / (hi.y - lo.y)
    base = bpy.data.objects.new("base", None); esc.collection.objects.link(base); aj = Matrix.Scale(k, 4) @ Matrix.Translation(-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
    for o in ms: m = o.matrix_world.copy(); o.parent = base; o.matrix_parent_inverse = Matrix(); o.matrix_basis = aj @ m
    base.location = pos; base.rotation_euler = (0, 0, math.radians(giro)); base['k'] = k; coche.aj = aj; return base, ms
piso = ruido(mat("piso", (.05, .045, .04), 0, .3), 3, .16, .38, .015); caja(-30, 30, -25, 30, -.1, 0, piso)
H = .16; cilindro((0, 0, 0), 3.35, H, ruido(mat("tarima", (.62, .58, .52), 0, .5), 14, .42, .6, .03)); cilindro((0, 0, H - .035), 3.375, .03, mat("filo", (.75, .6, .34), 1, .28))
rojo = mat("tela", (.13, .012, .016), 0, .85, Sheen_Weight=.5); vs, fs = [], []; NX = 700
for i in range(NX + 1): x = -16 + 32 * i / NX; y = 5.4 + .16 * math.sin(x * 9.5) + .06 * math.sin(x * 23 + 1.3) + .05 * math.sin(x * 3.1); vs += [(x, y, 0), (x + .02 * math.sin(x * 5), y * 1.0 - .03, 7.5)]
fs = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(NX)]; malla("cortina", vs, fs, rojo, True)
def letra(txt, p, alto, m, fuente, prof=.05, giro=0):
    c = bpy.data.curves.new("t", "FONT"); c.body = txt; c.align_x = "CENTER"; c.extrude = prof / 2; c.bevel_depth = .004; c.size = alto; c.font = bpy.data.fonts.load(os.path.abspath(fuente)); c.space_character = 1.06; o = bpy.data.objects.new("t", c); esc.collection.objects.link(o); o.location = p; o.rotation_euler = (math.radians(90), 0, math.radians(giro)); c.materials.append(m); return o
F = G["fuente"]; letra(G["letrero"][0], (G.get("letrero_x", -1.0), 5.0, 3.25), .62, mat("letra", (.95, .88, .72), 0, .4, 1.6), F); letra(G["letrero"][1], (G.get("letrero_x", -1.0), 5.0, 2.72), .3, mat("letra2", (.85, .72, .45), .9, .3, .25), F)
# el Giulia: mismo coche corregido a medidas de fábrica (cine/proporcion.py) que llega a las fotos
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from piezas import defensa
with bpy.data.libraries.load(os.path.abspath(a.modelos + "/" + G["coche"])) as (de, al): al.objects = list(de.objects)
base = bpy.data.objects.new("base", None); esc.collection.objects.link(base); base.location = (0, 0, H); base.rotation_euler = (0, 0, math.radians(G.get("giro", 0))); ms = [o for o in al.objects if o and o.type == "MESH"]; [esc.collection.objects.link(o) for o in ms]
cromo = mat("cromo_c", (.8, .8, .82), 1, .1); vid = bpy.data.materials.new("vidrio"); vid.use_nodes = True; n = vid.node_tree.nodes; n.clear(); L = vid.node_tree.links; s_ = n.new("ShaderNodeOutputMaterial"); t_ = n.new("ShaderNodeBsdfTransparent"); t_.inputs[0].default_value = (.8, .85, .84, 1); g_ = n.new("ShaderNodeBsdfGlossy"); g_.inputs["Roughness"].default_value = .02; x_ = n.new("ShaderNodeMixShader"); f_ = n.new("ShaderNodeLayerWeight"); f_.inputs[0].default_value = .5; p_ = n.new("ShaderNodeMath"); p_.operation = "POWER"; p_.inputs[1].default_value = 3; q_ = n.new("ShaderNodeMapRange"); q_.inputs["To Min"].default_value = .06; q_.inputs["To Max"].default_value = .7; L.new(f_.outputs["Facing"], p_.inputs[0]); L.new(p_.outputs[0], q_.inputs["Value"]); L.new(q_.outputs[0], x_.inputs[0]); L.new(t_.outputs[0], x_.inputs[1]); L.new(g_.outputs[0], x_.inputs[2]); L.new(x_.outputs[0], s_.inputs[0])
faro = mat("faro", (.9, .9, .88), .35, .22, .12, Coat_Weight=1., Coat_Roughness=.02); fn, fl = faro.node_tree.nodes, faro.node_tree.links; oc = fn.new("ShaderNodeTexCoord"); wa = fn.new("ShaderNodeTexWave"); wa.bands_direction = "X"; wa.inputs["Scale"].default_value = 38; bu = fn.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .35; bu.inputs["Distance"].default_value = .004; fl.new(oc.outputs["Object"], wa.inputs[0]); fl.new(wa.outputs[0], bu.inputs["Height"]); fl.new(bu.outputs[0], fn["Principled BSDF"].inputs["Normal"])
M = {"body": mat("pintura", G["color"], 0, .38, Coat_Weight=.6, Coat_Roughness=.06), "chrome": cromo, "glass": vid, "luz_faro": faro}
for o in ms + [defensa(*d, cromo) for d in G.get("defensas", [])]:
    o.parent = base; o.matrix_parent_inverse = Matrix()
    for i, m in enumerate(o.data.materials):
        if m and M.get(m.name.split(".")[0]): o.data.materials[i] = M[m.name.split(".")[0]]
if G.get("barras"):  # parrilla de barras cromadas del coche de calle
    x0, z0, z1, nb, yb = G["barras"]
    for j in range(nb):
        z = z0 + (z1 - z0) * j / (nb - 1); vs = []; r = .0032
        for k_ in range(25): x = -x0 + 2 * x0 * k_ / 24; vs += [(x, yb + .16 * x * x + dy, z + dz) for dy, dz in ((-r, -r * .6), (-r, r * .6), (r, r * .6), (r, -r * .6))]
        o = malla("barra", vs, [(i * 4 + q, i * 4 + (q + 1) % 4, i * 4 + 4 + (q + 1) % 4, i * 4 + 4 + q) for i in range(24) for q in range(4)], cromo); o.parent = base; o.matrix_parent_inverse = Matrix()
for ru, la, p, g in G.get("fondo", []): coche(a.modelos + "/" + ru, la, p, g)
for x in (-3.4, 3.4): # postes con cordón
    y = -3.9 if abs(x) < 2 else -3.1; lat = mat("laton", (.8, .62, .3), 1, .2); cilindro((x, y, 0), .13, .025, lat, 32); cilindro((x, y, 0), .022, .92, lat, 20)
LU = []
def luz(p, mira, w, col, tam, tipo="AREA", cono=40):
    l = bpy.data.lights.new("l", tipo); l.energy = w; l.color = col
    if tipo == "AREA": l.shape = "RECTANGLE"; l.size, l.size_y = tam
    else: l.spot_size = math.radians(cono); l.spot_blend = .6; l.shadow_soft_size = tam[0]
    o = bpy.data.objects.new("l", l); esc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(mira) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); LU.append((l, w)); return o
CA = (1, .86, .68); luz((0, -1.2, 5.6), (0, 0, .6), 330, (1, .93, .84), (5.0, 1.5)); luz((-4.8, -4.6, 4.2), (0, -.4, .7), 520, CA, (.25,), "SPOT", 46); luz((4.8, -3.6, 4.2), (0, 0, .7), 420, CA, (.25,), "SPOT", 46); luz((0, 3.6, 5.2), (0, .4, 1), 240, (.85, .92, 1), (4.5, .5)); luz((0, 2.5, 6), (0, 5.2, 3), 160, CA, (7, .4)); luz((-9, 2, 5), (-7.5, 1.5, 0), 130, CA, (1.5, 1.5)); luz((9, 2, 5), (7.5, 1.5, 0), 130, CA, (1.5, 1.5))
w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.5, .42, .36, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .05; esc.world = w
R.use_persistent_data = True; R.engine = "CYCLES"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(os.environ.get("UMBRAL", .012)); cy.use_denoising = True; cy.max_bounces = 12; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 4; cy.caustics_reflective = False; cy.caustics_refractive = False; esc.view_settings.view_transform = "AgX"; esc.view_settings.look = "AgX - High Contrast"; R.fps = 30; R.use_motion_blur = True; R.motion_blur_shutter = .5; R.resolution_x, R.resolution_y = (round(q * a.esc) for q in G.get("lienzo", [1080, 1920])); R.image_settings.file_format = "PNG"; R.image_settings.color_mode = "RGB"
if a.gpu:
    pr = bpy.context.preferences.addons["cycles"].preferences
    for tp in ("OPTIX", "CUDA", "HIP", "METAL"):
        try: pr.compute_device_type = tp; pr.get_devices(); [setattr(d, "use", d.type != "CPU") for d in pr.devices]; cy.device = "GPU"; cy.denoising_use_gpu = True; break
        except TypeError: pass
c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); esc.collection.objects.link(c); esc.camera = c; c.data.sensor_fit = "HORIZONTAL"; c.data.clip_start = .03; c.data.dof.use_dof = True
os.makedirs(a.salida, exist_ok=True); quiere = a.tomas.split(",") if a.tomas else [t["id"] for t in G["tomas"]]
for t in G["tomas"]:
    if t["id"] not in quiere: continue
    n = t["cuadros"]; c.animation_data_clear(); c.data.animation_data_clear(); [l.animation_data_clear() for l, _ in LU]
    for i in range(-1, n + 1):
        u = min(max(i / (n - 1), 0), 1); s = u * u * (3 - 2 * u) * .7 + u * .3; mz = lambda k: Vector(t[k][0]).lerp(Vector(t[k][1]), s); p, m = mz("c"), mz("m"); c.location = p; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (m - p).to_track_quat("-Z", "Y"); c.data.angle_x = math.radians(t["fov"][0] + (t["fov"][1] - t["fov"][0]) * s); c.data.dof.focus_distance = (Vector(t["foco"]) - p).length if "foco" in t else (m - p).length; c.data.dof.aperture_fstop = t.get("f", 2.8)
        c.keyframe_insert("location", frame=i); c.keyframe_insert("rotation_quaternion", frame=i); c.data.keyframe_insert("lens", frame=i); c.data.dof.keyframe_insert("focus_distance", frame=i)
        if t.get("enciende"):
            for k, (l, w_) in enumerate(LU): e = min(max((i - 6 - [16, 0, 9, 22, 28, 34, 34][k]) / 10, 0), 1); l.energy = w_ * e * e * (3 - 2 * e); l.keyframe_insert("energy", frame=i)
        else:
            for l, w_ in LU: l.energy = w_
    for i in ([int(x) for x in a.cuadros.split(",")] if a.cuadros else sorted(set(range(0, n, a.paso)) | {n - 1})):
        r = f"{os.path.abspath(a.salida)}/{t['id']}-{i:04d}.png"
        if not a.cuadros and os.path.exists(r): continue
        esc.frame_set(i); R.filepath = r; bpy.ops.render.render(write_still=True); print("cuadro", t["id"], i, flush=True)
