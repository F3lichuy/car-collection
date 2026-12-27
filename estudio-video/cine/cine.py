"""Render de cine con Cycles: toma las poses y piezas de `render.mjs --exportar` y dibuja cada cuadro con luz real.
   python cine/cine.py CARPETA SALIDA --cuadros 0,24,48 | --desde 0 --hasta 600 [--ancho 720] [--muestras 48]"""
import bpy, sys, os, json, math, argparse, time, colorsys
import numpy as np
from mathutils import Matrix, Vector
A = argparse.ArgumentParser(); A.add_argument("carpeta"); A.add_argument("salida"); A.add_argument("--cuadros"); A.add_argument("--plan", action="store_true", help="todos los cuadros; en tomas lentas uno sí y uno no (acabado.py completa los demás)"); A.add_argument("--desde", type=int, default=0); A.add_argument("--hasta", type=int, default=0); A.add_argument("--paso", type=int, default=1)
A.add_argument("--ancho", type=int, default=720); A.add_argument("--muestras", type=int, default=48); A.add_argument("--hilos", type=int, default=0); a = A.parse_args()
AQUI = os.path.dirname(os.path.abspath(__file__)); ESC = os.path.join(AQUI, "..", "escenarios"); LUG = json.load(open(os.path.join(AQUI, "lugares.json")))
D = json.load(open(os.path.join(a.carpeta, "poses.json"))); POSES = D["poses"]; TOMAS = D["tomas"]; os.makedirs(a.salida, exist_ok=True)
CINE = json.load(open(os.path.join(AQUI, D["episodio"] + ".json"))) if os.path.exists(os.path.join(AQUI, D["episodio"] + ".json")) else {}
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); Ci = C.inverted()  # three (y arriba) -> Blender (z arriba)
mat4 = lambda e: C @ Matrix([[e[c * 4 + f] for c in range(4)] for f in range(4)]) @ Ci
bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; R = esc.render; cy = esc.cycles
R.engine = "CYCLES"; cy.device = "CPU"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.08; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"; cy.denoising_prefilter = "ACCURATE"; cy.denoising_quality = "BALANCED"
cy.max_bounces = 4; cy.diffuse_bounces = 1; cy.glossy_bounces = 2; cy.transmission_bounces = 2; cy.transparent_max_bounces = 8; cy.adaptive_min_samples = 6; cy.blur_glossy = 1.0; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4; cy.sample_clamp_direct = 12
R.resolution_x = a.ancho; R.resolution_y = a.ancho * 16 // 9; R.use_persistent_data = True; R.use_motion_blur = True; R.motion_blur_shutter = 1.0; R.motion_blur_position = "START"
R.image_settings.file_format = "PNG"; R.image_settings.color_depth = "8"; R.image_settings.compression = 15
if a.hilos: R.threads_mode = "FIXED"; R.threads = a.hilos
esc.view_settings.view_transform = "AgX"; esc.view_settings.look = "AgX - Medium High Contrast"

def nodos(m):
    m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
def imagen(ruta, lineal=False):
    im = bpy.data.images.load(os.path.abspath(ruta), check_existing=True)
    if lineal: im.colorspace_settings.name = "Non-Color"
    return im
def nuevo(nombre, col=(0.5, 0.5, 0.5), rug=0.5, met=0.0, **k):
    m = bpy.data.materials.new(nombre); n, _ = nodos(m); b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rug; b.inputs["Metallic"].default_value = met
    for q, v in k.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
def cubrir_vidrio(m, tinte, rug=0.03):  # cristal delgado: deja ver el interior y solo refleja en los bordes
    n, l = nodos(m); n.clear(); o = n.new("ShaderNodeOutputMaterial"); mx = n.new("ShaderNodeMixShader"); t = n.new("ShaderNodeBsdfTransparent"); g = n.new("ShaderNodeBsdfGlossy"); f = n.new("ShaderNodeFresnel")
    f.inputs["IOR"].default_value = 1.38; t.inputs["Color"].default_value = (*tinte, 1); g.inputs["Roughness"].default_value = rug; g.inputs["Color"].default_value = (0.8, 0.85, 0.9, 1); l.new(f.outputs[0], mx.inputs[0]); l.new(t.outputs[0], mx.inputs[1]); l.new(g.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])

def pintura(m, b):  # laca satinada: color profundo, reflejo suave y ancho
    b.inputs["Metallic"].default_value = 0.0; b.inputs["Roughness"].default_value = 0.46; b.inputs["Coat Weight"].default_value = 0.2; b.inputs["Coat Roughness"].default_value = 0.22; b.inputs["Specular IOR Level"].default_value = 0.32
    for l in list(b.inputs["Roughness"].links) + list(b.inputs["Metallic"].links): m.node_tree.links.remove(l)
def faro(m):  # vidrio estriado sobre el reflector plateado
    n, l = nodos(m); n.clear(); o = n.new("ShaderNodeOutputMaterial"); b = n.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (0.62, 0.61, 0.57, 1); b.inputs["Metallic"].default_value = 0.75; b.inputs["Roughness"].default_value = 0.24; b.inputs["Coat Weight"].default_value = 0.6; b.inputs["Coat Roughness"].default_value = 0.05
    tc = n.new("ShaderNodeTexCoord"); w = n.new("ShaderNodeTexWave"); w.bands_direction = "X"; w.inputs["Scale"].default_value = 16; bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.55; bu.inputs["Distance"].default_value = 0.012; l.new(tc.outputs["Object"], w.inputs[0]); l.new(w.outputs[1], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"]); l.new(b.outputs[0], o.inputs[0])
def materiales(objs):
    for m in {o.data.materials[0] for o in objs if o.type == "MESH" and o.data.materials}:
        if m.get("listo"): continue
        m["listo"] = 1; n, _ = nodos(m); b = next((x for x in n if x.type == "BSDF_PRINCIPLED"), None); q = m.name.split(".")[0]
        if not b: continue
        if q in ("glass", "vidrio"): cubrir_vidrio(m, (0.42, 0.46, 0.46))
        elif q in ("mica", "passat_headlight"): cubrir_vidrio(m, (0.92, 0.94, 0.95), 0.05)
        elif q in ("mica_roja",): cubrir_vidrio(m, (0.6, 0.02, 0.02), 0.08)
        elif q == "luz_faro": faro(m)
        elif q == "luz_roja": cubrir_vidrio(m, (0.55, 0.012, 0.012), 0.08)
        elif q in ("body", "body_paint"): pintura(m, b)
        elif q.startswith("acero"): b.inputs["Metallic"].default_value = 0.85; b.inputs["Roughness"].default_value = 0.42
        elif q.startswith("chrome") or q in ("niquel", "molduras"): b.inputs["Roughness"].default_value = max(0.16, b.inputs["Roughness"].default_value)
        elif q.startswith("tire") or q == "llanta_hule": b.inputs["Roughness"].default_value = 0.85; b.inputs["Specular IOR Level"].default_value = 0.25

def importar(ruta):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(ruta)); return [o for o in bpy.data.objects if o not in antes]
PIEZA = {}
for o in importar(os.path.join(a.carpeta, "piezas.glb")):
    if o.type == "MESH": PIEZA[o.name.split(".")[0]] = o.data
    else: continue
materiales([o for o in bpy.data.objects if o.type == "MESH"])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
cam = bpy.data.objects.new("camara", bpy.data.cameras.new("camara")); esc.collection.objects.link(cam); esc.camera = cam; cam.data.sensor_fit = "VERTICAL"; cam.data.clip_end = 3000; cam.data.clip_start = 0.03; cam.data.dof.use_dof = True

# ---------- mundos ----------
def coleccion(nombre): c = bpy.data.collections.new(nombre); esc.collection.children.link(c); return c
def malla(nombre, v, f, mt, col, uv=None):
    me = bpy.data.meshes.new(nombre); me.from_pydata(v, [], f)
    if uv is not None: u = me.uv_layers.new(name="uv"); idx = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", idx); u.data.foreach_set("uv", np.asarray(uv, float)[idx].ravel())
    me.materials.append(mt); o = bpy.data.objects.new(nombre, me); col.objects.link(o); return o
def luz(col, tipo, pos, mira, fuerza, color=(1, 1, 1), tam=1.0, tam2=None, camara=False):
    L = bpy.data.lights.new("luz", tipo); L.energy = fuerza; L.color = color
    if tipo == "AREA": L.size = tam; L.shape = "RECTANGLE"; L.size_y = tam2 or tam
    elif tipo == "SUN": L.angle = tam
    else: L.shadow_soft_size = tam
    o = bpy.data.objects.new("luz", L); o.location = pos; o.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = camara; col.objects.link(o); return o
_E = {}
def irradiancia(im):  # cuánta luz cae al piso desde la panorámica, por color (entre pi)
    if im.name in _E: return _E[im.name]
    w, h = im.size; p = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(h, w, 4)[h // 2:, :, :3]; e = (np.arange(h // 2) + 0.5) / h * math.pi; q = np.sin(e) * np.cos(e) * (math.pi / h) * (2 * math.pi / w)
    _E[im.name] = (p * q[:, None, None]).sum((0, 1)) / math.pi; return _E[im.name]
def mundo_hdr(nombre, giro, fuerza, foto=None, gan=1.0, tinte=(1, 1, 1)):
    w = bpy.data.worlds.new(nombre); w.cycles.sampling_method = "MANUAL"; w.cycles.sample_map_resolution = 512; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear(); o = n.new("ShaderNodeOutputWorld"); tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.name = "giro"; mp.inputs["Rotation"].default_value = (0, 0, -giro); l.new(tc.outputs["Generated"], mp.inputs[0])
    e = n.new("ShaderNodeTexEnvironment"); e.image = imagen(f"{ESC}/{nombre}.hdr"); b = n.new("ShaderNodeBackground"); b.inputs[1].default_value = fuerza; l.new(mp.outputs[0], e.inputs[0]); mu = n.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs[0].default_value = 1; mu.inputs[7].default_value = (*tinte, 1); l.new(e.outputs[0], mu.inputs[6]); l.new(mu.outputs[2], b.inputs[0])
    if foto:
        f = n.new("ShaderNodeTexEnvironment"); f.image = imagen(foto); b2 = n.new("ShaderNodeBackground"); b2.inputs[1].default_value = gan; l.new(mp.outputs[0], f.inputs[0]); l.new(f.outputs[0], b2.inputs[0]); mx = n.new("ShaderNodeMixShader"); lp = n.new("ShaderNodeLightPath"); l.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); l.new(b.outputs[0], mx.inputs[1]); l.new(b2.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
    else: l.new(b.outputs[0], o.inputs[0])
    return w
giro_para = lambda u: (u - 0.5) * 2 * math.pi - math.pi / 2
def lugar_foto(nombre, cx=0.0, cy_=0.0, fuerza=1.0, gan=None, hacia=None, piso_gan=1.0):
    d = LUG[nombre]; col = coleccion(nombre); giro = giro_para(hacia if hacia is not None else d["fondo"]); h = d["alto"]; NU, R1, R2, R3 = 512, 20, 12, 12; T = 1.05; g = (gan or d["gan"]) * fuerza
    foto = f"{ESC}/{nombre}.jpg"; vp, fp, vm, fm = [], [], [], []; bo = d["borde"]
    for i in range(NU + 1):
        u = (i % NU) / NU; f = (u - 0.5) * 2 * math.pi; x, z = math.cos(f), math.sin(f); q = u * 256; b0 = bo[int(q) % 256]; b1 = bo[(int(q) + 1) % 256]; dep = max((b0 + (b1 - b0) * (q % 1) - 0.5) * math.pi, 0.001); r = min(h / math.tan(dep), d["radio"])
        for j in range(R1 + 1): k = r * j / R1; vp.append((x * k, -z * k, -h))
        for j in range(R2 + 1): y = -h + (r * math.tan(T) + h) * (j / R2) ** 2; vm.append((x * r, -z * r, y))
        for j in range(1, R3 + 1): e = T + (math.pi / 2 - T) * j / R3; k = r / math.cos(T); vm.append((x * k * math.cos(e), -z * k * math.cos(e), k * math.sin(e)))
    for v, f, n in ((vp, fp, R1 + 1), (vm, fm, R2 + R3 + 1)):
        for i in range(NU):
            for j in range(n - 1): p = i * n + j; f.append((p, p + n, p + n + 1, p + 1))
    def base(m):
        n, l = nodos(m); n.clear(); o = n.new("ShaderNodeOutputMaterial"); tc = n.new("ShaderNodeTexCoord"); nm = n.new("ShaderNodeVectorMath"); nm.operation = "NORMALIZE"; e = n.new("ShaderNodeTexEnvironment"); e.image = imagen(foto); l.new(tc.outputs["Object"], nm.inputs[0]); l.new(nm.outputs[0], e.inputs[0]); return n, l, o, e
    m1 = bpy.data.materials.new("pared-" + nombre); n, l, o, e = base(m1); em = n.new("ShaderNodeEmission"); em.inputs[1].default_value = g; l.new(e.outputs[0], em.inputs[0]); l.new(em.outputs[0], o.inputs[0]); m1.cycles.emission_sampling = "NONE"
    m2 = bpy.data.materials.new("piso-" + nombre); n, l, o, e = base(m2); w = mundo_hdr(nombre, giro, d["amb"] * fuerza); E = irradiancia(imagen(f"{ESC}/{nombre}.hdr")) * d["amb"] * fuerza + sol_de(d, giro, col, fuerza); k = np.clip(g * piso_gan / np.maximum(E, 1e-3), 0, 1.6); print("irradiancia", nombre, E, "k", k)
    mu = n.new("ShaderNodeVectorMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = tuple(float(x) for x in k); hs = n.new("ShaderNodeHueSaturation"); hs.inputs["Saturation"].default_value = 0.7; l.new(e.outputs[0], hs.inputs["Color"]); l.new(hs.outputs[0], mu.inputs[0]); b = n.new("ShaderNodeBsdfPrincipled"); b.inputs["Roughness"].default_value = 0.72; b.inputs["Specular IOR Level"].default_value = 0.25; l.new(mu.outputs[0], b.inputs["Base Color"]); l.new(b.outputs[0], o.inputs[0])
    for nom, v, f, m in (("piso", vp, fp, m2), ("pared", vm, fm, m1)):
        ob = malla(nom, v, f, m, col); ob.location = (cx, -cy_, h); ob.rotation_euler = (0, 0, giro)
        if nom == "pared": ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = False
    return dict(col=col, mundo=w, giro=giro)
def sol_de(d, giro, col, fuerza=1.0):
    if not d.get("sol"): return 0.0
    u, v = d["sol"]; f = (u - 0.5) * 2 * math.pi; al = (0.5 - v) * math.pi; al = max(al, 0.12); x, y, z = math.cos(f) * math.cos(al), math.sin(al), math.sin(f) * math.cos(al); g = Matrix.Rotation(giro, 3, "Z"); w = g @ Vector((x, -z, y)); o = luz(col, "SUN", w * 50, (0, 0, 0), d["luz"] * fuerza, hexa(d["color"]), 0.02); o["dir"] = list(w); return d["luz"] * fuerza * y / math.pi
def azul(v): return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in v]
def hexa(s): return azul([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])

def camino(nombre):  # pista o carretera: el piso avanza de verdad, así el barrido sale del obturador
    ruta = os.path.join(a.carpeta, f"camino-{'calle' if LUG[nombre].get('via') else 'pista'}{'-verde' if LUG[nombre].get('verde') else ''}.png")
    if not os.path.exists(ruta): hornear(ruta, bool(LUG[nombre].get("via")), not LUG[nombre].get("verde"))
    m = bpy.data.materials.new("camino-" + nombre); n, l = nodos(m); b = n["Principled BSDF"]; t = n.new("ShaderNodeTexImage"); t.image = imagen(ruta); l.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.8; b.inputs["Specular IOR Level"].default_value = 0.35
    uv = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (28 / 4, 48 / 4, 1); nt = n.new("ShaderNodeTexImage"); nt.image = imagen(f"{ESC}/asfalto-normal.jpg", True); nm = n.new("ShaderNodeNormalMap"); nm.inputs[0].default_value = 0.55; l.new(uv.outputs["UV"], mp.inputs[0]); l.new(mp.outputs[0], nt.inputs[0]); l.new(nt.outputs[0], nm.inputs[1]); l.new(nm.outputs[0], b.inputs["Normal"])
    o = n["Material Output"]; geo = n.new("ShaderNodeNewGeometry"); le = n.new("ShaderNodeVectorMath"); le.operation = "LENGTH"; mr = n.new("ShaderNodeMapRange"); mr.inputs[1].default_value = 70; mr.inputs[2].default_value = 160; tr = n.new("ShaderNodeBsdfTransparent"); mx = n.new("ShaderNodeMixShader"); l.new(geo.outputs["Position"], le.inputs[0]); l.new(le.outputs["Value"], mr.inputs[0]); l.new(mr.outputs[0], mx.inputs[0]); l.new(b.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
    d = LUG[nombre]; col = coleccion("camino-" + nombre); w = mundo_hdr(nombre, giro_para(d["fondo"]), d["amb"], f"{ESC}/{nombre}.jpg", d["gan"]); sol_de(d, giro_para(d["fondo"]), col); solo = next((o for o in col.objects if o.type == "LIGHT"), None); return dict(col=col, mundo=w, sol=solo, giro=giro_para(d["fondo"]), mat=m, tiras={}, camino=True, calle=bool(d.get("via")))
def hornear(ruta, calle, seco):
    W, H = 2560, 4096; r = np.random.default_rng(4); x = ((np.arange(W) + 0.5) / W - 0.5) * 28; y = (np.arange(H) + 0.5) / H * 48; X, Y = np.meshgrid(x, y); ax = np.abs(X)
    def leer(p): im = imagen(p); w, h = im.size; q = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(q); return q.reshape(h, w, 4)[..., :3] ** 2.2
    def tex(t, e): h, w = t.shape[:2]; return t[((Y / e) % 1 * h).astype(int) % h, ((X / e) % 1 * w).astype(int) % w]
    def ruido(fx, fy):  # suave y sin costura a lo largo
        n = max(1, round(48 * fy)); g = r.random((n + 1, int(28 * fx) + 3)).astype(np.float32); g[-1] = g[0]; u, v = (X + 14) * fx, Y / 48 * n; i, j = u.astype(int), v.astype(int) % n; f, k = u % 1, v % 1; f, k = f * f * (3 - 2 * f), k * k * (3 - 2 * k); return (g[j, i] * (1 - f) + g[j, i + 1] * f) * (1 - k) + (g[j + 1, i] * (1 - f) + g[j + 1, i + 1] * f) * k
    paso = lambda q, e0, e1: np.clip((q - e0) / (e1 - e0), 0, 1); mez = lambda a_, b_, t: a_ + (b_ - a_) * t[..., None]
    asf, pas = tex(leer(f"{ESC}/asfalto.jpg"), 4), tex(leer(f"{ESC}/pasto.jpg"), 4.8) * np.array([0.55, 0.72, 0.32]); pas = pas * (0.65 + 0.7 * ruido(0.12, 0.1))[..., None]; gas = 0.72 + 0.28 * ruido(14, 5)
    if calle:
        c = asf * 0.42 * (0.84 + 0.32 * ruido(0.5, 0.08))[..., None]; hu = np.exp(-((ax - 0.78) / 0.3) ** 2) + np.exp(-((np.abs(X - 3.75) - 0.78) / 0.3) ** 2); c = c * (1 - 0.2 * np.clip(hu, 0, 1))[..., None]
        c = mez(c, np.array([0.62, 0.36, 0.04]) * gas[..., None], 0.85 * (np.abs(np.abs(X - 1.88) - 0.13) < 0.055)); c = mez(c, 0.6 * gas[..., None] * np.ones(3), 0.8 * (np.minimum(np.abs(X + 1.9), np.abs(X - 5.65)) < 0.06))
        tie = np.array([0.30, 0.21, 0.115]) * ((0.6 + 0.8 * ruido(2.3, 2.3)) * (0.75 + 0.5 * ruido(0.2, 0.13)))[..., None] * (0.7 + 1.2 * tex(leer(f"{ESC}/asfalto.jpg"), 3).mean(-1))[..., None]; tie = mez(pas, tie, (0.72 + 0.28 * ruido(0.31, 0.31)) if seco else np.zeros_like(X)); c = mez(c, tie, paso(np.abs(X - 1.88) + 0.35 * ruido(1.6, 1.6), 4.55, 4.85))
    else:
        c = asf * 0.34 * (0.82 + 0.36 * ruido(0.5, 0.08))[..., None]; go = np.exp(-((ax - 0.95) / 0.42) ** 2) + 0.8 * np.exp(-((X - 2.6 + 0.6 * np.sin(Y / 48 * 6.283)) / 0.7) ** 2); c = c * (1 - 0.42 * np.clip(go, 0, 1) * (0.65 + 0.35 * ruido(9, 0.08)))[..., None]
        c = mez(c, 0.7 * gas[..., None] * np.ones(3), 0.9 * ((ax > 5.55) & (ax < 5.7))); pi = np.where((Y % 2.4 < 1.2)[..., None], np.array([0.42, 0.035, 0.03]), 0.68) * gas[..., None]; c = mez(c, pi, 1.0 * (ax > 6)); c = mez(c, pas, paso(ax + 0.12 * ruido(3, 3), 6.95, 7.1))
    c = np.clip(c, 0, 1); im = bpy.data.images.new("horno", W, H); q = np.ones((H, W, 4), np.float32); q[..., :3] = np.where(c > 0.0031308, 1.055 * c ** (1 / 2.4) - 0.055, c * 12.92); im.pixels.foreach_set(q.ravel()); im.filepath_raw = os.path.abspath(ruta); im.file_format = "PNG"; im.save()
def tira(m, k):  # recta, o arco de círculo de radio 1/k alrededor de su centro
    clave = round(k, 4)
    if clave in m["tiras"]: return m["tiras"][clave]
    v, f, uv = [], [], []; NZ = 200 if not k else 360
    for i in range(NZ + 1):
        z = -192 + 384 * i / NZ
        for j in range(15):
            x = -14 + 2 * j; uv.append((x / 28 + 0.5, z / 48))
            if k: R0 = 1 / k; an = z / R0; v.append((-(R0 - x) * math.cos(an), -(R0 - x) * math.sin(an), 0))
            else: v.append((x, -z, 0))
    if k and 384 * abs(k) > 2 * math.pi: # no encimar el círculo
        n = int(2 * math.pi / abs(k) / 384 * NZ); ini = (NZ - n) // 2
    else: n, ini = NZ, 0
    for i in range(ini, ini + n):
        for j in range(14): p = i * 15 + j; f.append((p, p + 1, p + 16, p + 15))
    o = malla(f"tira{clave}", v, f, m["mat"], m["col"], uv); m["tiras"][clave] = o; return o

def set3d(nombre):
    col = coleccion("set-" + nombre); objs = importar(os.path.join(a.carpeta, f"lugar-{nombre}.glb"))
    for o in objs:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    exterior = nombre in ("suburbio", "terreno")
    for m in {s.material for o in objs if o.type == "MESH" for s in o.material_slots if s.material}:
        if m.get("listo"): continue
        m["listo"] = 1; n, l = nodos(m); b = next((x for x in n if x.type == "BSDF_PRINCIPLED"), None)
        if b and m.name.startswith("luz_"): b.inputs["Emission Strength"].default_value = CINE.get("brilloLuces", 4.0); m.cycles.emission_sampling = "NONE"
        elif b: b.inputs["Roughness"].default_value = max(0.4, b.inputs["Roughness"].default_value) if not b.inputs["Roughness"].links else 0.5
    if exterior: w = mundo_hdr("patio", giro_para(0.5), 1.0, f"{ESC}/patio.jpg", 1.0) if nombre == "terreno" else mundo_hdr("estacionamiento", giro_para(0.1), 1.0, f"{ESC}/estacionamiento.jpg", 1.0)
    else:
        w = bpy.data.worlds.new(nombre); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.86, 1, 1); n, l = w.node_tree.nodes, w.node_tree.links; lp = n.new("ShaderNodeLightPath"); mr = n.new("ShaderNodeMapRange"); mr.inputs[3].default_value = 0.12; mr.inputs[4].default_value = 0.004; l.new(lp.outputs["Is Camera Ray"], mr.inputs[0]); l.new(mr.outputs[0], n["Background"].inputs[1])
        for z, e in ((1.0, 260), (6.5, 420), (12.0, 260)): luz(col, "AREA", (0.6, -z, 4.3), (0, -z, 0), e, (1, 0.93, 0.84) if "60" in nombre else (0.93, 0.97, 1), 4.2, 1.2)
        luz(col, "AREA", (-5, -1.5, 2.6), (0, -5.4, 0.6), 160, (1, 0.78, 0.55), 1.6, 2.2)
    return dict(col=col, mundo=w, giro=0)

def foro(nombre="foro", tono="#20242a"):  # foro oscuro de cine: piso de concreto, muro al fondo, una caja de luz grande arriba y un contraluz cálido
    col = coleccion(nombre); conc = nuevo("concreto", (0.09, 0.09, 0.092), 0.62); n, l = nodos(conc); b = n["Principled BSDF"]; tc = n.new("ShaderNodeTexCoord"); t = n.new("ShaderNodeTexImage"); t.image = imagen(f"{ESC}/asfalto.jpg"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.21, 0.21, 0.21); l.new(tc.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], t.inputs[0])
    no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 0.5; no.inputs["Detail"].default_value = 5; l.new(tc.outputs["Object"], no.inputs["Vector"]); cr = n.new("ShaderNodeMapRange"); cr.inputs[1].default_value = 0.35; cr.inputs[2].default_value = 0.65; cr.inputs[3].default_value = 0.42; cr.inputs[4].default_value = 0.72; l.new(no.outputs[0], cr.inputs[0]); l.new(cr.outputs[0], b.inputs["Roughness"])
    mu = n.new("ShaderNodeVectorMath"); mu.operation = "SCALE"; mu.inputs["Scale"].default_value = 0.2; l.new(t.outputs[0], mu.inputs[0]); l.new(mu.outputs[0], b.inputs["Base Color"]); malla("piso", [(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [(0, 1, 2, 3)], conc, col)
    muro = nuevo("muro", (0.1, 0.1, 0.105), 0.8); n, l = nodos(muro); b = n["Principled BSDF"]; tc = n.new("ShaderNodeTexCoord"); no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 0.35; no.inputs["Detail"].default_value = 9; cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].position = 0.36; cr.color_ramp.elements[0].color = (0.05, 0.052, 0.058, 1); cr.color_ramp.elements[1].position = 0.7; cr.color_ramp.elements[1].color = (0.17, 0.165, 0.16, 1); l.new(tc.outputs["Object"], no.inputs["Vector"]); l.new(no.outputs[0], cr.inputs[0]); l.new(cr.outputs[0], b.inputs["Base Color"])
    NM, RM = 128, 24.0; malla("muro", [(RM * math.cos(q * 6.2832 / NM), RM * math.sin(q * 6.2832 / NM), z) for q in range(NM) for z in (0, 40)], [(2 * q, 2 * ((q + 1) % NM), 2 * ((q + 1) % NM) + 1, 2 * q + 1) for q in range(NM)], muro, col)
    for q in range(8): # bañadores de luz sobre el muro, para que el fondo tenga profundidad
        g = q * math.pi / 4 + 0.3; c, d = math.cos(g), math.sin(g); luz(col, "AREA", (20.5 * c, 20.5 * d, 0.4), (24 * c, 24 * d, 4.2), 130, (1, 0.7, 0.45) if q % 2 else (0.5, 0.7, 1), 4.5, 0.3)
    luz(col, "AREA", (0, 0, 5.4), (0, 0, 0), 620, (1, 0.95, 0.88), 2.4, 6.4); luz(col, "AREA", (-6.5, 6.5, 2.6), (0, 0, 0.6), 300, (1, 0.66, 0.4), 1.4, 3.4); luz(col, "AREA", (7, 5, 2.6), (0, 0, 0.7), 240, (0.6, 0.78, 1), 2.4, 3.4); luz(col, "AREA", (2.5, -8.5, 3.4), (0, 0, 0.6), 330, (1, 0.93, 0.85), 3.6, 2.4)
    w = bpy.data.worlds.new(nombre); w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (*hexa(tono), 1); bg.inputs[1].default_value = 0.35; return dict(col=col, mundo=w, giro=0)
MUNDOS = {}
def mundo(p):
    t, f = p["tipo"], p["fondo"]
    if t == "lugar":
        j = TOMAS[p["toma"]]; j = j["luego"] if p["sub"] else j; hz = j.get("hacia"); k = f"{f}{'' if hz is None else hz}"
        if k not in MUNDOS: MUNDOS[k] = lugar_foto(f, hacia=hz) if f in LUG else set3d(f)
    elif t == "pista":
        k = "pista-" + f
        if k not in MUNDOS: MUNDOS[k] = camino(f)
    else:
        k = "estudio"
        if k not in MUNDOS: MUNDOS[k] = lugar_foto(CINE["estudio"], **CINE.get("estudioOpc", {})) if CINE.get("estudio") else foro()
        if CINE.get("estudio") and not MUNDOS[k].get("luces"): MUNDOS[k]["luces"] = 1; c = MUNDOS[k]["col"]; luz(c, "AREA", (0, 0, 5.0), (0, 0, 0), CINE.get("clave", 260), (1, 0.95, 0.88), 3.0, 6.5); luz(c, "AREA", (-7, 6, 2.6), (0, 0, 0.6), CINE.get("contra", 260), (1, 0.66, 0.4), 1.4, 3.0)
    return k, MUNDOS[k]
PIES = []; RELLENO = []
def poner(i):
    p = POSES[2 * i]; q = POSES[min(2 * i + 1, len(POSES) - 1)]
    if not p: return None
    if not q or q["toma"] != p["toma"] or q["sub"] != p["sub"] or len(q["P"]) != len(p["P"]): q = p
    k, m = mundo(p)
    for kk, mm in MUNDOS.items(): mm["col"].hide_render = kk != k
    esc.world = m["mundo"]
    for o in PIES: o.animation_data_clear()
    while len(PIES) < len(p["P"]): o = bpy.data.objects.new(f"pieza{len(PIES)}", next(iter(PIEZA.values()))); o.rotation_mode = "QUATERNION"; esc.collection.objects.link(o); PIES.append(o)
    for j, o in enumerate(PIES):
        if j >= len(p["P"]): o.hide_render = True; continue
        idd, a0 = p["P"][j]; o.hide_render = idd not in PIEZA
        if o.hide_render: continue
        if o.data != PIEZA[idd]: o.data = PIEZA[idd]
        clave(o, mat4(p["M"][a0]), mat4(q["M"][q["P"][j][1]]))
    cam.rotation_mode = "QUATERNION"; clave(cam, mat4c(p["cam"]), mat4c(q["cam"])); cam.data.angle_y = math.radians(p["fov"])
    j = TOMAS[p["toma"]]; j = j["luego"] if p["sub"] else j
    if p["M"]:
        c0 = Vector(cam.matrix_world.translation) if False else mat4c(p["cam"]).translation; ej = -(mat4c(p["cam"]).to_3x3().col[2]); ds = [(mat4(x).translation - c0).dot(ej) for x in p["M"]]; ds = [x for x in ds if x > 0.2]; f = max(0.5, (sum(ds) / len(ds)) - 0.9) if ds else 4
    else: f = 3.0
    # "sinBrillo": cajas de luz del foro que en esta toma no se reflejan (cuadro blanco en un vidrio); "relleno": luz suave desde la cámara para un coche a contraluz
    for n_, o in enumerate(x for x in m["col"].objects if x.type == "LIGHT" and x.data.type == "AREA"): o.visible_glossy = n_ - 8 not in j.get("sinBrillo", [])
    if RELLENO: bpy.data.objects.remove(RELLENO.pop())
    if j.get("relleno"): cm = mat4c(p["cam"]); c0 = cm.translation; o = luz(esc.collection, "AREA", c0 + Vector((0, 0, 0.3)), c0 - cm.to_3x3().col[2] * 5, j["relleno"], (1, 0.95, 0.88), 3.5, 2.0); o.visible_glossy = False; RELLENO.append(o)
    cam.data.dof.focus_distance = j.get("foco", f); cam.data.dof.aperture_fstop = j.get("diafragma", CINE.get("diafragma", 0.35)) ; cam.data.lens_unit = "FOV"
    if m.get("camino"):
        g = m["giro"] - p["rumbo"]
        if m["sol"]: m["sol"].rotation_euler = (-(Matrix.Rotation(-p["rumbo"], 3, "Z") @ Vector(m["sol"]["dir"]))).to_track_quat("-Z", "Y").to_euler()
        m["mundo"].node_tree.nodes["giro"].inputs["Rotation"].default_value = (0, 0, -g); kv = 1 / j["radio"] if j.get("radio") else 0; o = tira(m, kv)
        for x in m["tiras"].values(): x.hide_render = x != o; x.animation_data_clear()
        for fr, s in ((0, p["s"]), (1, p["s"] + (q["s"] - p["s"]))):
            b0 = math.floor(p["s"] / 48) * 48
            if kv: o.location = (1 / kv, 0, 0); o.rotation_euler = (0, 0, -(s - b0) * kv); o.keyframe_insert("rotation_euler", frame=fr)
            else: o.location = (0, (s - b0), 0); o.keyframe_insert("location", frame=fr)
        lineal(o)
    return p
mat4c = lambda e: C @ Matrix([[e[c * 4 + f] for c in range(4)] for f in range(4)])
def lineal(o):
    ad = o.animation_data
    if not ad or not ad.action: return
    for ly in ad.action.layers:
        for st in ly.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
def clave(o, m0, m1):
    if m0 == m1: o.matrix_world = m0; return
    l0, q0, s0 = m0.decompose(); l1, q1, s1 = m1.decompose()
    if q0.dot(q1) < 0: q1.negate()
    o.scale = s0 if m0.is_negative == False else s0; o.location = l0; o.rotation_quaternion = q0; o.keyframe_insert("location", frame=0); o.keyframe_insert("rotation_quaternion", frame=0); o.location = l1; o.rotation_quaternion = q1; o.keyframe_insert("location", frame=1); o.keyframe_insert("rotation_quaternion", frame=1); lineal(o)

from plan import plan
lista = [int(x) for x in a.cuadros.split(",")] if a.cuadros else plan(D)[0] if a.plan else range(a.desde, a.hasta, a.paso)
for i in lista:
    ruta = os.path.join(os.path.abspath(a.salida), f"{i:05d}.png")
    if os.path.exists(ruta) and not a.cuadros: continue
    t = time.time(); p = poner(i)
    if p is None: continue
    esc.frame_set(0); cy.seed = i; R.filepath = ruta + ".tmp.png"; t1 = time.time(); bpy.ops.render.render(write_still=True); os.replace(ruta + ".tmp.png", ruta); print(f"cuadro {i} toma {p['toma'] + 1} preparar {t1 - t:.1f} s render {time.time() - t1:.1f} s", flush=True)
