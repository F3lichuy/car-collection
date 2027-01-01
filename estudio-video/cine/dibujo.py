"""Acabado de caricatura para garaje.py: tres tonos planos, sombra dura de un solo sol, contorno negro y cristales con franjas.
   Cycles solo entrega color, luz, normales, distancia e índices (1 muestra al doble de tamaño); el dibujo se arma aquí."""
import bpy, os, math, numpy as np, OpenEXR, cv2
def preparar(esc, pinturas, vidrios):
    R = esc.render; R.use_motion_blur = False; esc.cycles.samples = 1; esc.cycles.use_adaptive_sampling = esc.cycles.use_denoising = False; esc.cycles.max_bounces = 0; esc.cycles.pixel_filter_type = "BOX"; esc.cycles.filter_width = 0.01
    R.resolution_x *= 2; R.resolution_y *= 2; s = R.image_settings; s.media_type = "MULTI_LAYER_IMAGE"; s.file_format = "OPEN_EXR_MULTILAYER"; s.color_depth = "16"
    v = esc.view_layers[0]; v.use_pass_z = v.use_pass_normal = v.use_pass_diffuse_color = v.use_pass_diffuse_direct = v.use_pass_emit = v.use_pass_material_index = v.use_pass_object_index = True
    for o in list(bpy.data.objects):
        if o.type == "LIGHT": o.hide_render = True
    esc.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    L = bpy.data.lights.new("sol", "SUN"); L.angle = 0; L.energy = math.pi; o = bpy.data.objects.new("sol", L); o.rotation_euler = (math.radians(66), 0, math.radians(-24)); esc.collection.objects.link(o)
    global LEJOS; LEJOS = {i for i, m in enumerate(bpy.data.materials, 1) if m.name in ("fondo", "suelo")}
    global COCHE; COCHE = {i for i, m in enumerate(bpy.data.materials, 1) if m.get("orig")}
    for i, m in enumerate(bpy.data.materials, 1):
        m.pass_index = i; q = m.get("orig"); m.cycles.emission_sampling = "NONE"  # solo alumbra el sol: así no hay grano
        if m in vidrios:
            n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); u = n.new("ShaderNodeOutputMaterial"); b = n.new("ShaderNodeBsdfDiffuse"); b.inputs[0].default_value = (0.02, 0.05, 0.08, 1); l.new(b.outputs[0], u.inputs[0]); continue
        for b in m.node_tree.nodes if m.node_tree else []:
            if b.type == "BSDF_PRINCIPLED":
                for k in ("Metallic", "Coat Weight", "Transmission Weight"):
                    for x in list(b.inputs[k].links): m.node_tree.links.remove(x)
                    b.inputs[k].default_value = 0
                for x in list(b.inputs["Normal"].links): m.node_tree.links.remove(x)
            if b.type == "MIX" and b.blend_type == "MULTIPLY" and m.name in ("ladrillo", "azulejo"): b.inputs["Factor"].default_value = 0
            if b.type == "VALTORGB" and not q:
                c = [(x + y) / 2 for x, y in zip(b.color_ramp.elements[0].color, b.color_ramp.elements[1].color)]
                for e in b.color_ramp.elements: e.color = c
    for i, o in enumerate((x for x in bpy.data.objects if x.type in ("MESH", "FONT")), 1): o.pass_index = i
    return {m.pass_index for m in vidrios}, {m.pass_index for m in pinturas}
def srgb(x): x = np.clip(x, 0, 1); return np.where(x < 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def dibujar(exr, png, vid, pin):
    import time; t0 = time.time()
    D = {f"{q.name()}|{k}": c.pixels for q in OpenEXR.File(exr, separate_channels=True).parts for k, c in q.channels.items()}  # Blender guarda cada capa en una parte
    def p(nom, ch): return np.stack([next(v for k, v in D.items() if k.endswith(nom + "." + c)) for c in ch], -1).astype(np.float32)
    col, luz, emi, N = p("Diffuse Color", "RGB"), p("Diffuse Direct", "RGB")[..., 0], p("Emission", "RGB"), p("Normal", "XYZ")
    Z = p("Depth", "ZV"[:1])[..., 0] if any(k.endswith("Depth.Z") for k in D) else p("Depth", "V")[..., 0]; Z = np.minimum(Z, 200)
    mi = next(v for k, v in D.items() if "Material Index" in k).round().astype(np.int32); oi = next(v for k, v in D.items() if "Object Index" in k).round().astype(np.int32)
    H, W = mi.shape; g = W / 2160; pv, vi = np.isin(mi, list(pin)), np.isin(mi, list(vid))
    c = srgb(col); gris = c.mean(-1, keepdims=True); c = np.clip(gris + (c - gris) * 1.18, 0, 1); c = np.clip(c * 1.14 + 0.06, 0, 1)
    luz = np.nan_to_num(luz); t = np.where(luz > 0.62, 1.0, np.where(luz > 0.2, 0.82, 0.56)); t = np.where(pv & (luz > 0.93), 1.14, t)
    t = np.where(~np.isin(mi, list(COCHE)) & (t < 0.6), 0.86, t)  # el cuarto lo alumbran sus tubos: sombra suave
    t = np.where(np.isin(mi, list(LEJOS)), t * 0.62, t)
    frio = np.array([0.9, 0.95, 1.12], np.float32); k = t[..., None] * np.where((t < 0.6)[..., None], frio, np.where((t == 0.86)[..., None], np.float32([0.97, 0.99, 1.04]), 1)); im = np.clip(c * k, 0, 1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = ((xx + yy * 0.55) / (W * 0.2)) % 1; fr = vi & (((d > 0.1) & (d < 0.32)) | ((d > 0.4) & (d < 0.47)))
    im[vi] = (0.16, 0.24, 0.31); im[fr] = (0.42, 0.56, 0.64)
    e = emi.max(-1) > 0.3; im[e] = np.clip(srgb(emi[e] / emi[e].max(-1, keepdims=True)) * 0.3 + 0.7, 0, 1) if e.any() else 0
    def borde(a, f):  # diferencia con el vecino de la derecha y el de abajo
        b = np.zeros((H, W), bool); b[:, 1:] |= f(a[:, 1:], a[:, :-1]); b[1:] |= f(a[1:], a[:-1]); return b
    gm = borde(mi, lambda a, b: a != b); go = borde(oi, lambda a, b: a != b); gz = borde(Z, lambda a, b: np.abs(a - b) > 0.025 * np.minimum(a, b)); gn = borde(N, lambda a, b: (a * b).sum(-1) < 0.72)
    lejos = float(np.clip(24 / np.median(Z[H // 2]), 0.45, 1)); g *= lejos  # de lejos, línea más delgada
    # las piezas de un mismo coche pegadas entre sí llevan línea fina; la silueta, gruesa
    disco = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
    tupido = cv2.blur((gm | gn | gz).astype(np.float32), (round(26 * g),) * 2) > 0.17  # rines de rayos y rejillas: si todo es línea se ve negro
    gn &= ~tupido; gm &= ~tupido; gf = gz & tupido; gz &= ~tupido
    fino = cv2.dilate((gm | gn | gf).astype(np.uint8), disco(max(1, round(1.6 * g)))) > 0; grueso = cv2.dilate(gz.astype(np.uint8), disco(max(1, round(3.4 * g)))) > 0
    if lejos < 0.9:  # antenas y detalles de un píxel parpadean en la toma lejana
        _, q, e_, _ = cv2.connectedComponentsWithStats((fino | grueso).astype(np.uint8)); chico = (e_[:, 4] < 420)[q]; fino &= ~chico; grueso &= ~chico
    im[(fino | grueso) & ~(e & ~grueso)] = (0.045, 0.045, 0.06)
    im = cv2.resize(im.astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    br = cv2.GaussianBlur(cv2.resize((e[..., None] * np.float32(1)).astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_AREA), (0, 0), 16 * g); im = np.clip(im + br[..., None] * 0.18, 0, 1)
    cv2.imwrite(png, (im[..., ::-1] * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 96])
    if os.environ.get("RELOJ"): print("dibujo %.1f s" % (time.time() - t0), flush=True)
