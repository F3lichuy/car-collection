"""Garajes de tres pisos (un coche de perfil por piso) con Cycles.
   python cine/garaje.py SALIDA --modelos DIR1,DIR2 [--solo 0,1,2] (--foto torre0,todos,piso0-1 | --camino camino.json) [--ancho 540] [--muestras 16]
   camino.json: lista de cuadros [{"i":0,"c":[x,y,z],"m":[x,y,z],"fov":30,"luz":[[1,1,1],[1,1,1],[1,1,1]]}]"""
import bpy, sys, os, json, math, argparse, time, random
from mathutils import Matrix, Vector
A = argparse.ArgumentParser(); A.add_argument("salida"); A.add_argument("--modelos", required=True); A.add_argument("--solo", default="0,1,2"); A.add_argument("--foto"); A.add_argument("--garajes", default="garaje.json"); A.add_argument("--camino"); A.add_argument("--ancho", type=int, default=540); A.add_argument("--alto", type=int, default=0); A.add_argument("--muestras", type=int, default=16); A.add_argument("--caricatura", action="store_true"); A.add_argument("--parte", default="0/1"); A.add_argument("--gpu", action="store_true", help="usa la tarjeta gráfica si hay una compatible"); A.add_argument("--pro", action="store_true", help="máxima calidad (tarjeta gráfica): más rebotes, vidrios con interior, techo mate, foco de cámara"); A.add_argument("--jpg", action="store_true", help="cuadros en JPG 97: caben en resolución completa"); a = A.parse_args()
G = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), a.garajes))); PI, AN, FO, SEP = G["piso"], G["ancho"], G["fondo"], G["separacion"]; SOLO = [int(x) for x in a.solo.split(",")]; os.makedirs(a.salida, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; R = esc.render; cy = esc.cycles
R.engine = "CYCLES"; cy.device = "CPU"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.06; cy.adaptive_min_samples = 6; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"; cy.denoising_prefilter = "ACCURATE"; cy.denoising_quality = "BALANCED"
if a.gpu:
    pr = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
        try: ds = [x for x in pr.get_devices_for_type(t) if x.type == t]; pr.compute_device_type = t
        except Exception: continue
        if ds:
            for x in pr.devices: x.use = x.type == t
            cy.device = "GPU"; cy.denoising_use_gpu = True; print("tarjeta:", t, [x.name for x in ds], flush=True); break
    else: print("tarjeta: ninguna compatible, sigue con el procesador", flush=True)
cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = 2; cy.transparent_max_bounces = 8; cy.blur_glossy = 1.0; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4; cy.sample_clamp_direct = 12
if a.pro: cy.adaptive_threshold = 0.012; cy.adaptive_min_samples = 24; cy.denoising_quality = "HIGH"; cy.max_bounces = 10; cy.diffuse_bounces = 4; cy.glossy_bounces = 6; cy.transmission_bounces = 6; cy.transparent_max_bounces = 16; cy.blur_glossy = 0.4; cy.sample_clamp_indirect = 10; cy.sample_clamp_direct = 0
R.resolution_x = a.ancho; R.resolution_y = a.alto or a.ancho * 16 // 9; R.use_persistent_data = True; R.image_settings.file_format = "PNG"; R.image_settings.compression = 15
if a.jpg: R.image_settings.file_format = "JPEG"; R.image_settings.quality = 97
esc.view_settings.view_transform = "AgX"; esc.view_settings.look = "AgX - Medium High Contrast"
def hexa(s): return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in (int(s[i:i + 2], 16) / 255 for i in (1, 3, 5))]
def nodos(m): m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
def nuevo(nombre, col, rug=0.5, met=0.0, emite=0.0):
    m = bpy.data.materials.new(nombre); n, _ = nodos(m); b = n["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rug; b.inputs["Metallic"].default_value = met
    if emite: b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = emite
    return m
def caja(x0, x1, y0, y1, z0, z1, m, bisel=0.0):
    me = bpy.data.meshes.new("caja"); me.from_pydata([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.materials.append(m); o = bpy.data.objects.new("caja", me); esc.collection.objects.link(o)
    if bisel: q = o.modifiers.new("b", "BEVEL"); q.width = bisel; q.segments = 2
    return o
def cilindro(p, r, h, m, eje="Y", dona=0.0):
    if dona: bpy.ops.mesh.primitive_torus_add(location=p, major_radius=r - dona, minor_radius=dona, major_segments=40, minor_segments=14)
    else: bpy.ops.mesh.primitive_cylinder_add(location=p, radius=r, depth=h, vertices=40)
    o = bpy.context.object; o.rotation_euler = (math.pi / 2, 0, 0) if eje == "Y" else (0, math.pi / 2, 0) if eje == "X" else (0, 0, 0); o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth = True
    return o
def luz(p, mira, w, col, tx, ty, brillo=True):
    L = bpy.data.lights.new("luz", "AREA"); L.energy = w; L.color = col; L.shape = "RECTANGLE"; L.size = tx; L.size_y = ty; o = bpy.data.objects.new("luz", L); o.location = p; o.rotation_euler = (Vector(mira) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; o.visible_glossy = brillo; o["w"] = w; esc.collection.objects.link(o); return o
def ruido(m, esc_, r0, r1, bulto=0.0, c0=None, c1=None):  # rugosidad y color irregulares: nada se ve de plástico
    n, l = nodos(m); b = n["Principled BSDF"]; tc = n.new("ShaderNodeTexCoord"); t = n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = esc_; t.inputs["Detail"].default_value = 8; l.new(tc.outputs["Object"], t.inputs["Vector"])
    q = n.new("ShaderNodeMapRange"); q.inputs[1].default_value = 0.35; q.inputs[2].default_value = 0.65; q.inputs[3].default_value = r0; q.inputs[4].default_value = r1; l.new(t.outputs[0], q.inputs[0]); l.new(q.outputs[0], b.inputs["Roughness"])
    if c0: z = n.new("ShaderNodeValToRGB"); z.color_ramp.elements[0].position = 0.35; z.color_ramp.elements[1].position = 0.68; z.color_ramp.elements[0].color = (*c0, 1); z.color_ramp.elements[1].color = (*c1, 1); l.new(t.outputs[0], z.inputs[0]); l.new(z.outputs[0], b.inputs["Base Color"])
    if bulto: u = n.new("ShaderNodeBump"); u.inputs["Strength"].default_value = bulto; u.inputs["Distance"].default_value = 0.02; l.new(t.outputs[0], u.inputs["Height"]); l.new(u.outputs[0], b.inputs["Normal"])
    return m
def losetas(nombre, c1, c2, junta, ancho, alto, corrido, rug, bulto, grosor):
    m = nuevo(nombre, c1, rug); n, l = nodos(m); b = n["Principled BSDF"]; tc = n.new("ShaderNodeTexCoord"); s = n.new("ShaderNodeSeparateXYZ"); u = n.new("ShaderNodeCombineXYZ"); ad = n.new("ShaderNodeMath"); t = n.new("ShaderNodeTexBrick"); l.new(tc.outputs["Object"], s.inputs[0]); l.new(s.outputs[0], ad.inputs[0]); l.new(s.outputs[1], ad.inputs[1]); l.new(ad.outputs[0], u.inputs[0]); l.new(s.outputs[2], u.inputs[1]); l.new(u.outputs[0], t.inputs["Vector"])
    t.offset = corrido; t.inputs["Color1"].default_value = (*c1, 1); t.inputs["Color2"].default_value = (*c2, 1); t.inputs["Mortar"].default_value = (*junta, 1); t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value = ancho; t.inputs["Row Height"].default_value = alto; t.inputs["Mortar Size"].default_value = grosor; t.inputs["Mortar Smooth"].default_value = 0.2; t.inputs["Bias"].default_value = -0.1
    no = n.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 3.0; no.inputs["Detail"].default_value = 8; mx = n.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 0.55 if bulto > 0.5 else 0.12; l.new(tc.outputs["Object"], no.inputs["Vector"]); l.new(t.outputs["Color"], mx.inputs["A"]); l.new(no.outputs[0], mx.inputs["B"]); l.new(mx.outputs["Result"], b.inputs["Base Color"])
    bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = bulto; bu.inputs["Distance"].default_value = 0.012; bu.invert = True; l.new(t.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"]); return m
def vidrio(m, tinte=(0.3, 0.33, 0.34)):
    n, l = nodos(m); n.clear(); o = n.new("ShaderNodeOutputMaterial"); mx = n.new("ShaderNodeMixShader"); t = n.new("ShaderNodeBsdfTransparent"); g = n.new("ShaderNodeBsdfGlossy"); f = n.new("ShaderNodeFresnel"); f.inputs["IOR"].default_value = 1.38; t.inputs["Color"].default_value = (*tinte, 1); g.inputs["Roughness"].default_value = 0.05; g.inputs["Color"].default_value = (0.8, 0.85, 0.9, 1); l.new(f.outputs[0], mx.inputs[0]); l.new(t.outputs[0], mx.inputs[1]); l.new(g.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], o.inputs[0])
def pintura(m, d):
    """Pintura de fábrica: la base metálica se aclara de frente y se oscurece de canto (como la hojuela real) y encima va barniz nítido."""
    n, l = nodos(m); n.clear(); o = n.new("ShaderNodeOutputMaterial"); b = n.new("ShaderNodeBsdfPrincipled"); l.new(b.outputs[0], o.inputs[0]); c = hexa(d["color"]); met = d["acabado"] == "metalico"
    w = n.new("ShaderNodeLayerWeight"); w.inputs["Blend"].default_value = 0.45; q = n.new("ShaderNodeValToRGB"); l.new(w.outputs["Facing"], q.inputs[0]); l.new(q.outputs[0], b.inputs["Base Color"])
    f0, f1 = (1.25, 0.4) if met else (1.0, 0.8); q.color_ramp.elements[0].color = (*[min(1, x * f0) for x in c], 1); q.color_ramp.elements[1].color = (*[x * f1 for x in c], 1)
    b.inputs["Metallic"].default_value = 0.72 if met else 0; b.inputs["Roughness"].default_value = 0.34 if met else 0.5; b.inputs["Specular IOR Level"].default_value = 0.5; b.inputs["Coat Weight"].default_value = 1; b.inputs["Coat Roughness"].default_value = 0.045; b.inputs["Coat IOR"].default_value = 1.5
def coche(d, x, z):
    ruta = next(p for p in (os.path.join(k, d["glb"]) for k in a.modelos.split(",")) if os.path.exists(p)); am, ao = set(bpy.data.materials), set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ruta); obs = [o for o in bpy.data.objects if o not in ao]; mats = [m for m in bpy.data.materials if m not in am]
    # Blender renombra los materiales repetidos (.001...); el nombre original se recupera leyendo el .glb
    import struct; fh = open(ruta, "rb"); fh.seek(12); largo, _ = struct.unpack("<II", fh.read(8)); nom = [m.get("name") for m in json.loads(fh.read(largo))["materials"]]; usados = {}
    for m in mats: m["orig"] = m.name
    J = json.loads(open(ruta, "rb").read()[20:20 + largo]); malla_mats = {}
    for me in J["meshes"]: malla_mats.setdefault(me.get("name"), [nom[p["material"]] for p in me["primitives"] if "material" in p])
    base = lambda s: s.rsplit(".", 1)[0] if s.rsplit(".", 1)[-1].isdigit() else s
    orden = sorted(mats, key=lambda m: m.name); libres = list(nom)
    for m in orden:  # primero los que conservaron su nombre
        if m.name in libres: m["orig"] = m.name; libres.remove(m.name); m["ok"] = 1
    for o in obs:
        if o.type != "MESH": continue
        k = malla_mats.get(o.data.name) or malla_mats.get(base(o.data.name))
        if k:
            for s, q in zip(o.material_slots, k):
                if s.material and s.material in mats: s.material["orig"] = q
    for m in mats:
        q = m["orig"]; n, l = nodos(m); b = next((y for y in n if y.type == "BSDF_PRINCIPLED"), None)
        if q in d["pintura"]: PINT.append(m)
        if q in d["vidrio"]: VID.append(m)
        if q in d["pintura"]:
            if "acabado" in d: pintura(m, d); continue
            n.clear(); o_ = n.new("ShaderNodeOutputMaterial"); b = n.new("ShaderNodeBsdfPrincipled"); l.new(b.outputs[0], o_.inputs[0]); b.inputs["Base Color"].default_value = (*hexa(d["color"]), 1); b.inputs["Metallic"].default_value = d.get("metal", 0.0); b.inputs["Roughness"].default_value = 0.4; b.inputs["Coat Weight"].default_value = 0.35; b.inputs["Coat Roughness"].default_value = 0.16; b.inputs["Specular IOR Level"].default_value = 0.35
        elif q in d["vidrio"]: vidrio(m, [d.get("tinte", 0.64) * x for x in (0.97, 1.03, 1.03)]) if a.pro else vidrio(m)
        elif q in d.get("oscuro", []) and b:  # llantas o molduras que vienen grises
            for enl in list(b.inputs["Base Color"].links): l.remove(enl)
            b.inputs["Base Color"].default_value = (0.014, 0.014, 0.015, 1); b.inputs["Metallic"].default_value = 0; b.inputs["Emission Strength"].default_value = 0
        elif b:
            if not b.inputs["Roughness"].is_linked: b.inputs["Roughness"].default_value = max(0.16, b.inputs["Roughness"].default_value)
            if not b.inputs["Metallic"].is_linked: 
                if b.inputs["Metallic"].default_value > 0.6 and not b.inputs["Base Color"].is_linked: b.inputs["Base Color"].default_value = [min(c, 0.42) for c in b.inputs["Base Color"].default_value[:3]] + [1]
                b.inputs["Metallic"].default_value = min(0.55, b.inputs["Metallic"].default_value)  # rines y cromos: en un lugar oscuro el metal puro se ve negro
    quita = set(d.get("quita", []))
    for o in list(obs):
        if o.type != "MESH": continue
        if o.matrix_world.is_negative and d["glb"] == "giulia.glb" or (o.material_slots and all(s.material and s.material["orig"] in quita for s in o.material_slots)): obs.remove(o); bpy.data.objects.remove(o)
    if "cromo" in d:  # rin y llanta vienen en un mismo material: se separan por la distancia al eje
        cr = nuevo("cromo_rin", (0.82, 0.83, 0.84), 0.1, 1.0); cr["orig"] = "cromo_rin"; mt, r0, r1 = d["cromo"]
        for o in obs:
            if o.type != "MESH" or not any(s.material and s.material["orig"] == mt for s in o.material_slots): continue
            W_ = [o.matrix_world @ v.co for v in o.data.vertices]; yc = (min(v.y for v in W_) + max(v.y for v in W_)) / 2; zc = (min(v.z for v in W_) + max(v.z for v in W_)) / 2; ra = (max(v.z for v in W_) - min(v.z for v in W_)) / 2; o.data.materials.append(cr); ix = len(o.data.materials) - 1
            for f in o.data.polygons:
                if all(r0 * ra < math.hypot(W_[i].y - yc, W_[i].z - zc) < r1 * ra for i in f.vertices): f.material_index = ix
    P = [o.matrix_world @ v.co for o in obs if o.type == "MESH" and any(s.material and s.material["orig"] in d["pintura"] for s in o.material_slots) for v in o.data.vertices]; T = [o.matrix_world @ Vector(c) for o in obs if o.type == "MESH" for c in o.bound_box]
    H = [o.matrix_world @ o.data.vertices[i].co for o in obs if o.type == "MESH" for f in o.data.polygons if o.material_slots and o.material_slots[f.material_index].material and o.material_slots[f.material_index].material["orig"] in d["hule"] for i in f.vertices]; suelo_z = min(p.z for p in H)
    lo, hi = min(p.y for p in T), max(p.y for p in T); k = d["largo"] / (hi - lo); cx = (min(p.x for p in P) + max(p.x for p in P)) / 2; M = Matrix.Translation((x, -0.75, z)) @ Matrix.Rotation(-math.pi / 2, 4, "Z") @ Matrix.Scale(k, 4) @ Matrix.Translation((-cx, -(lo + hi) / 2, -suelo_z))
    for o in obs:
        if o.parent is None: o.matrix_world = M @ o.matrix_world
    print("coche", d["n"], "escala %.3f" % k, "alto %.2f" % (k * (max(p.z for p in P) - suelo_z)), "ancho %.2f" % (k * (max(p.x for p in P) - min(p.x for p in P))), "piezas", len(obs), flush=True)
negro = ruido(nuevo("acero", (0.018, 0.018, 0.02), 0.45, 0.6), 5, 0.35, 0.55); conc = ruido(nuevo("concreto", (0.2, 0.2, 0.2), 0.5), 1.1, *((0.42, 0.56) if a.pro else (0.28, 0.6)), 0.06, (0.13, 0.13, 0.128), (0.26, 0.255, 0.245)); hule = nuevo("hule", (0.012, 0.012, 0.013), 0.8); techo = nuevo("techo", (0.09, 0.09, 0.092), 0.8); cromo = nuevo("herramienta", (0.5, 0.5, 0.52), 0.25, 0.9)
MUROS = dict(ladrillo=losetas("ladrillo", (0.36, 0.13, 0.07), (0.22, 0.075, 0.045), (0.3, 0.27, 0.23), 0.24, 0.075, 0.5, 0.8, 0.9, 0.007), azulejo=losetas("azulejo", (0.62, 0.64, 0.65), (0.56, 0.585, 0.6), (0.24, 0.25, 0.26), 0.3, 0.15, 0.5, 0.18, 0.4, 0.004), madera=ruido(nuevo("madera", (0.1, 0.05, 0.026), 0.5), 2.2, 0.4, 0.65, 0.05, (0.055, 0.027, 0.014), (0.16, 0.085, 0.045)))
PINT = []; VID = []; LUCES = {}; CORTINAS = {}; TUBOS = {}
def torre(g, X):
    d = G["garajes"][g]; ac = hexa(d["acento"]); mu = MUROS[d["muro"]]; h = AN / 2; az = 0.14; led = nuevo("led", ac, 0.5, 0, 9); mueble = nuevo("mueble", [hexa("#8a1410"), hexa("#1b3f63"), hexa("#25282b")][g], 0.35)
    for k in range(4): caja(X - h, X + h, -FO / 2, FO / 2, k * PI, k * PI + az, conc); caja(X - h - 0.1, X + h + 0.1, -FO / 2 - 0.06, -FO / 2, k * PI - 0.03, k * PI + az + 0.02, negro, 0.008); caja(X - h + 0.1, X + h - 0.1, -FO / 2 - 0.068, -FO / 2 - 0.058, k * PI + 0.045, k * PI + 0.065, led)
    if a.pro:
        for k in range(3): caja(X - h + 0.03, X + h - 0.03, -FO / 2 + 0.09, FO / 2 - 0.05, (k + 1) * PI - 0.028, (k + 1) * PI + 0.001, techo)  # plafón mate: el concreto de abajo reflejaba los tubos a manchas
    for s in (-1, 1): caja(X + s * h - 0.09, X + s * h + 0.09, -FO / 2 - 0.09, -FO / 2 + 0.09, 0, 3 * PI + 0.75, negro, 0.01); caja(X + s * h - 0.03, X + s * h + 0.03, -FO / 2, FO / 2, 0, 3 * PI, mu)
    caja(X - h, X + h, FO / 2 - 0.05, FO / 2, 0, 3 * PI, mu if d["muro"] != "madera" else techo)
    if d["muro"] == "madera":
        for q in range(53): x = X - h + 0.08 + q * (AN - 0.16) / 52; caja(x - 0.026, x + 0.026, FO / 2 - 0.11, FO / 2 - 0.05, 0, 3 * PI, mu)
    caja(X - h, X + h, -FO / 2 - 0.02, -FO / 2 + 0.08, 3 * PI + az, 3 * PI + 0.75, negro)
    f = bpy.data.curves.new("t", "FONT"); f.body = d["titulo"]; f.font = bpy.data.fonts.load(os.environ.get("LETRA_GARAJE", "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"), check_existing=True); f.size = 0.5; f.align_x = "CENTER"; f.align_y = "CENTER"; f.extrude = 0.02; f.materials.append(nuevo("letra", (1, 0.96, 0.9), 0.5, 0, 5)); o = bpy.data.objects.new("t", f); o.location = (X, -FO / 2 - 0.06, 3 * PI + 0.44); o.rotation_euler = (math.pi / 2, 0, 0); esc.collection.objects.link(o)
    r = random.Random(g + 4); LUCES[g] = []; CORTINAS[g] = []; TUBOS[g] = []; lam = nuevo("lamina", [(0.3, 0.06, 0.045), (0.32, 0.34, 0.36), (0.13, 0.085, 0.055)][g], 0.42, 0.45)
    for k in range(3):  # k = 0 abajo; el primero de la lista va hasta arriba
        z = k * PI + az; zt = (k + 1) * PI; Lk = []; tubo = nuevo("tubo", (1, 0.97, 0.92), 0.5, 0, 14); TUBOS[g].append(tubo)
        nl = 26; al = (PI - az) / nl; V, F = [], []  # cortina metálica: láminas curvas; el origen va arriba para que se recoja hacia el techo
        for q in range(nl):
            for j in range(5): V += [(sx * (h - 0.09), -0.028 * math.sin(math.pi * j / 4), -(q + j / 4) * al) for sx in (-1, 1)]
            F += [(q * 10 + 2 * j, q * 10 + 2 * j + 1, q * 10 + 2 * j + 3, q * 10 + 2 * j + 2) for j in range(4)]
        me = bpy.data.meshes.new("cortina"); me.from_pydata(V, [], F); me.materials.append(lam); co = bpy.data.objects.new("cortina", me); co.location = (X, -FO / 2 + 0.03, zt - 0.02); esc.collection.objects.link(co); CORTINAS[g].append(co)
        for y in (-0.95, 0.75): caja(X - 1.9, X + 1.9, y - 0.03, y + 0.03, zt - 0.06, zt - 0.03, tubo); Lk.append(luz((X, y, zt - 0.08), (X, y, 0), 62, (1, 0.96, 0.9), 4.0, 0.32, y > 0))
        Lk.append(luz((X, FO / 2 - 0.45, zt - 0.1), (X, FO / 2, z + 0.6), 26, ac, 4.6, 0.15, False)); Lk.append(luz((X, -FO / 2 - 2.4, z + 2.9), (X, -0.7, z + 0.7), 100, (1, 0.97, 0.93), 4.6, 0.9, False));
        if "acabado" in d["coches"][2 - k]:  # solo se ven en el barniz: una línea a lo largo del hombro y un velo tenue en el costado
            for p_, w_, alto_ in (((X, -6.6, z + 3.3), 34, 0.35), ((X, -8.5, z + 0.9), 60, 2.0)):
                o_ = luz(p_, (X, -0.7, z + 0.7), w_, (1, 0.98, 0.95), 7.0, alto_); o_.visible_diffuse = False; o_["solo_brillo"] = 1; Lk.append(o_)
        LUCES[g].append(Lk)
        lado = 1 if (k + g) % 2 else -1; yb = FO / 2 - 0.42
        if k != 1:  # gabinete de herramienta y llantas apiladas contra el muro
            xm = X + lado * (h - 0.75); caja(xm - 0.45, xm + 0.45, yb - 0.2, yb + 0.25, z + 0.08, z + 0.98, mueble, 0.012); caja(xm - 0.47, xm + 0.47, yb - 0.22, yb + 0.27, z + 0.98, z + 1.02, negro, 0.006)
            for q in range(5): caja(xm - 0.4, xm + 0.4, yb - 0.222, yb - 0.2, z + 0.15 + q * 0.165, z + 0.165 + q * 0.165, cromo)
        xl = X - lado * (h - 0.5)
        for q in range(4 if k != 1 else 3): cilindro((xl + r.uniform(-0.02, 0.02), yb, z + 0.11 + q * 0.21), 0.32, 0, hule, "Z", 0.105)
        coche(d["coches"][2 - k], X, z)
for g in SOLO: torre(g, g * SEP)
suelo = ruido(nuevo("suelo", (0.03, 0.03, 0.032), 0.4), 0.8, *((0.27, 0.36) if a.pro else (0.16, 0.5)), 0.03, (0.02, 0.02, 0.022), (0.05, 0.05, 0.052)); caja(-40, 55, -40, 30, -0.3, 0, suelo); fondo = ruido(nuevo("fondo", (0.05, 0.05, 0.055), 0.8), 0.5, 0.7, 0.9, 0.05, (0.03, 0.031, 0.035), (0.07, 0.07, 0.075)); caja(-40, 55, 5, 5.3, 0, 30, fondo)
for g in range(-1, 4): luz((g * SEP + SEP / 2 - SEP, 3.6, 0.3), (g * SEP + SEP / 2 - SEP, 5, 6), 160, (0.6, 0.75, 1), 3, 0.3, False)
w = bpy.data.worlds.new("w"); w.use_nodes = True; esc.world = w; w.node_tree.nodes["Background"].inputs[0].default_value = (0.03, 0.036, 0.05, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); esc.collection.objects.link(cam); esc.camera = cam; cam.data.sensor_fit = "VERTICAL"; cam.data.clip_start = 0.05; cam.data.clip_end = 300
cam.rotation_mode = "QUATERNION"; R.use_motion_blur = True; R.motion_blur_shutter = 0.5; R.motion_blur_position = "START"
def clave(o, ruta, v0, v1, k0=0, k1=1):
    setattr(o, ruta, v0); o.keyframe_insert(ruta, frame=k0); setattr(o, ruta, v1); o.keyframe_insert(ruta, frame=k1)
def recta(o):
    for c in o.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for q in c.keyframe_points: q.interpolation = "LINEAR"
def poner(q, s=None):  # q: cuadro {"c","m","fov","luz","abre"}; s: el siguiente, para el barrido
    s = s or q; esc.frame_set(0); giro = lambda e: (Vector(e["m"]) - Vector(e["c"])).to_track_quat("-Z", "Y")
    cam.animation_data_clear(); g0, g1 = giro(q), giro(s); g1 = -g1 if g0.dot(g1) < 0 else g1; clave(cam, "location", q["c"], s["c"]); clave(cam, "rotation_quaternion", g0, g1); recta(cam); cam.data.angle_y = math.radians(q["fov"])
    if a.pro: cam.data.dof.use_dof = True; cam.data.dof.focus_distance = max(1.0, abs(-1.6 - q["c"][1]) / max(0.3, (Vector(q["m"]) - Vector(q["c"])).normalized().y)); cam.data.dof.aperture_fstop = 2.8
    for g in LUCES:
        for k in range(3):  # k = 0 arriba en el camino (orden de la lista), abajo en la escena
            v = q["luz"][g][k] if q.get("luz") else 1; ab = q["abre"][g][k] if q.get("abre") else 1; n = 2 - k
            for w_, o in enumerate(LUCES[g][n]): e = max(v, 0.6 if w_ == 3 else 0) * (abs(g * SEP - q["c"][0]) < 5.6 or q["c"][1] < -21.5); o.data.energy = o["w"] * e; o.hide_render = a.caricatura or e <= 0  # la de enfrente alumbra también la cortina cerrada
            TUBOS[g][n].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 14 * v
            co = CORTINAS[g][n]; co.hide_render = ab >= 0.995; co.scale = (1, 1, max(0.02, 1 - ab))
    esc.frame_set(0)
ALTO = 3 * PI + 0.8
if a.caricatura: sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import dibujo; IND = dibujo.preparar(esc, PINT, VID)
def foto(n):
    if n.startswith("torre"): X = int(n[5:]) * SEP; return (X, -20, ALTO / 2), (X, 0, ALTO / 2), 27.5
    if n.startswith("piso"): g, k = map(int, n[4:].split("-")); X = g * SEP; z = (2 - k) * PI + 0.75; return (X - 2.6, -5.6, z + 0.25), (X - 0.25, 0, z + 0.1), 46
    return (SEP, -30, ALTO / 2 - 0.4), (SEP, 0, ALTO / 2 - 0.4), 60
def render(ruta):
    t = time.time()
    if a.caricatura: x = f"/dev/shm/garaje-{os.getpid()}.exr"; R.filepath = x; bpy.ops.render.render(write_still=True); dibujo.dibujar(x, ruta, *IND); os.remove(x); print("cuadro", os.path.basename(ruta), "%.1f s" % (time.time() - t), flush=True); return
    q = ruta + ".tmp" + ruta[-4:]; R.filepath = q; bpy.ops.render.render(write_still=True); os.replace(q, ruta); print("cuadro", os.path.basename(ruta), "%.1f s" % (time.time() - t), flush=True)
if a.foto:
    for n in a.foto.split(","): c, m, f = foto(n); poner({"c": c, "m": m, "fov": f}); render(os.path.join(os.path.abspath(a.salida), n + ".png"))
if a.camino:
    J = json.load(open(a.camino)); Q = J["cuadros"]
    k, de = map(int, a.parte.split("/"))  # --parte 0/3, 1/3, 2/3: tres procesos a la vez
    for i in J["dibuja"][k::de]:
        ruta = os.path.join(os.path.abspath(a.salida), f"{i:05d}." + ("jpg" if a.caricatura or a.jpg else "png"))
        if os.path.exists(ruta): continue
        sg = Q[i + 1] if i + 1 < len(Q) and Q[i + 1]["toma"] == Q[i]["toma"] else None; poner(Q[i], sg); cy.seed = i; render(ruta)
