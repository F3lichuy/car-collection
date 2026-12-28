"""Escenas de los sesenta con el Giulia corregido: mesa (dibujo de Giugiaro), aluminio (la lámina se pela a metal), monza (siete GTA y los Minis), campeon.
   python cine/epoca.py GUION.json SALIDA MODELOS ESCENARIOS --tomas mesa --cuadros 0,40 [--paso 2] [--muestras 64] [--esc 1] [--gpu]"""
import bpy, sys, json, math, os, argparse, random
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); [ap.add_argument(x) for x in ("guion", "salida", "modelos", "escenarios")]; ap.add_argument("--tomas", default="mesa"); ap.add_argument("--cuadros", default=""); ap.add_argument("--paso", type=int, default=1); ap.add_argument("--muestras", type=int, default=64); ap.add_argument("--esc", type=float, default=1); ap.add_argument("--gpu", action="store_true"); a = ap.parse_args()
G = json.load(open(a.guion)); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from piezas import defensa
MO, ES = os.path.abspath(a.modelos), os.path.abspath(a.escenarios)
def mat(n, col, met=0., rug=.5, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = met; b.inputs["Roughness"].default_value = rug
    for q, v in k.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
def malla(n, vs, fs, m, uv=None):
    me = bpy.data.meshes.new(n); me.from_pydata(vs, [], fs); me.materials.append(m); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    if uv: u = me.uv_layers.new(); [setattr(u.data[l.index], "uv", uv(me.vertices[l.vertex_index].co)) for l in me.loops]
    return o
def caja(x0, x1, y0, y1, z0, z1, m): return malla("caja", [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
def plano(x0, x1, y0, y1, z, m, k=1.): return malla("plano", [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m, lambda c: (c.x * k, c.y * k))
def tex(m, ruta, zona="Base Color", nc=False, tinte=None):
    n, L = m.node_tree.nodes, m.node_tree.links; t = n.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(ruta); b = n["Principled BSDF"]
    if nc: t.image.colorspace_settings.name = "Non-Color"; q = n.new("ShaderNodeNormalMap"); q.inputs[0].default_value = .7; L.new(t.outputs[0], q.inputs[1]); L.new(q.outputs[0], b.inputs["Normal"])
    elif tinte: x = n.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*tinte, 1); L.new(t.outputs[0], x.inputs[6]); L.new(x.outputs[2], b.inputs[zona])
    else: L.new(t.outputs[0], b.inputs[zona])
    return t
def comunes():
    global cromo, vid, faro
    cromo = mat("cromo_c", (.8, .8, .82), 1, .1); faro = mat("faro", (.9, .9, .88), .35, .22, Coat_Weight=1.)
    vid = bpy.data.materials.new("vidrio"); vid.use_nodes = True; n = vid.node_tree.nodes; n.clear(); L = vid.node_tree.links; s = n.new("ShaderNodeOutputMaterial"); t = n.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.8, .85, .84, 1); g = n.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .02; x = n.new("ShaderNodeMixShader"); f = n.new("ShaderNodeLayerWeight"); p = n.new("ShaderNodeMath"); p.operation = "POWER"; p.inputs[1].default_value = 3; q = n.new("ShaderNodeMapRange"); q.inputs["To Min"].default_value = .06; q.inputs["To Max"].default_value = .6
    L.new(f.outputs["Facing"], p.inputs[0]); L.new(p.outputs[0], q.inputs["Value"]); L.new(q.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], s.inputs[0])
def numero(n, y, z, lado, base):  # disco blanco con número pegado a la puerta
    dg = bpy.context.evaluated_depsgraph_get(); R_ = .21; ring = [(0, 0)] + [(math.cos(t * math.pi / 24) * R_, math.sin(t * math.pi / 24) * R_) for t in range(48)]; pin = lambda u, w: Vector((lado * (perfil(y + u, z + w) + .004), y + u, z + w))
    fs = [(0, 1 + i, 1 + (i + 1) % 48) for i in range(48)]; d = malla("disco", [pin(*q) for q in ring], fs, mat("blanco", (.8, .78, .72), 0, .45)); d.parent = base
    c = bpy.data.curves.new("n", "FONT"); c.body = str(n); c.align_x = "CENTER"; c.align_y = "CENTER"; c.size = .34; c.font = bpy.data.fonts.load(MO + "/letrero.ttf", check_existing=True); o = bpy.data.objects.new("n", c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    for v in me.vertices: q = pin(v.co.x * lado, v.co.y); v.co = q + Vector((lado * .003, 0, 0))
    me.materials.clear(); me.materials.append(mat("negro", (.01, .01, .01), 0, .5)); k = bpy.data.objects.new("num", me); bpy.context.scene.collection.objects.link(k); k.parent = base
PERF = {}
def perfil(y, z):  # ancho de la puerta a esa altura
    k = (round(y, 2), round(z, 2))
    if k not in PERF: ok, l, *_ = CUERPO.ray_cast(Vector((3, k[0], k[1])), Vector((-1, 0, 0))); PERF[k] = l.x if ok else .77
    return PERF[k]
def giulia(pos, giro=0, color=None, pintura=None, defensas=False, barras=False, num=None, esc=1.):
    """Regresa (base, ruedas). Las ruedas giran sobre su propio centro."""
    global CUERPO
    with bpy.data.libraries.load(MO + "/" + G["coche"]) as (de, al): al.objects = list(de.objects)
    base = bpy.data.objects.new("base", None); S = bpy.context.scene.collection; S.objects.link(base); ms = [o for o in al.objects if o and o.type == "MESH"]; [S.objects.link(o) for o in ms]; ru = []; M = {"body": pintura or mat("pintura", color, 0, .38, Coat_Weight=.6, Coat_Roughness=.06), "chrome": cromo, "glass": vid, "luz_faro": faro}
    if defensas: ms += [defensa(*d, cromo) for d in G["defensas"]]
    for o in ms:
        if o.data.materials[0] and o.data.materials[0].name.startswith("body"): CUERPO = o
        if o.data.materials[0] and o.data.materials[0].name.startswith("tire"): z = sum((Vector(q) for q in o.bound_box), Vector()) / 8; o.data.transform(Matrix.Translation(-z)); o.rotation_mode = "XYZ"; o.matrix_world = Matrix.Translation(z); ru.append(o)
        w = o.matrix_world.copy(); o.parent = base; o.matrix_parent_inverse = Matrix(); o.matrix_basis = w
        for i, m in enumerate(o.data.materials):
            if m and M.get(m.name.split(".")[0]): o.data.materials[i] = M[m.name.split(".")[0]]
    if num is not None: bpy.context.view_layer.update(); [numero(num, -.12, .56, s, base) for s in (1, -1)]
    base.location = pos; base.rotation_euler = (0, 0, math.radians(giro)); base.scale = (esc,) * 3; return base, ru
def otro(ruta, largo, pos, giro):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=MO + "/" + ruta); nu = [o for o in bpy.data.objects if o not in antes]; bpy.context.view_layer.update(); ms = [o for o in nu if o.type == "MESH"]; P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; lo = Vector([min(q[i] for q in P) for i in range(3)]); hi = Vector([max(q[i] for q in P) for i in range(3)]); k = largo / (hi.y - lo.y); base = bpy.data.objects.new("b", None); bpy.context.scene.collection.objects.link(base); aj = Matrix.Scale(k, 4) @ Matrix.Translation(-Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)))
    for o in ms: m = o.matrix_world.copy(); o.parent = base; o.matrix_parent_inverse = Matrix(); o.matrix_basis = aj @ m
    base.location = pos; base.rotation_euler = (0, 0, math.radians(giro)); return base
def luz(p, mira, w, col, tam): l = bpy.data.lights.new("l", "AREA"); l.energy = w; l.color = col; l.shape = "RECTANGLE"; l.size, l.size_y = tam; o = bpy.data.objects.new("l", l); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(mira) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); return o
def cielo(n, fuerza, giro, ver=1.):  # se ve la panorámica en alta y alumbra la .hdr
    w = bpy.data.worlds.new("w"); w.use_nodes = True; bpy.context.scene.world = w; N, L = w.node_tree.nodes, w.node_tree.links; N.clear(); c = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, math.radians(giro)); L.new(c.outputs["Generated"], mp.inputs[0]); mz = N.new("ShaderNodeMixShader"); lp = N.new("ShaderNodeLightPath"); s = N.new("ShaderNodeOutputWorld")
    for k, (r, f) in enumerate(((n + ".hdr", fuerza), (n + ".jpg", ver))): t = N.new("ShaderNodeTexEnvironment"); t.image = bpy.data.images.load(ES + "/" + r); L.new(mp.outputs[0], t.inputs[0]); b = N.new("ShaderNodeBackground"); b.inputs[1].default_value = f; L.new(t.outputs[0], b.inputs[0]); L.new(b.outputs[0], mz.inputs[1 + k])
    L.new(lp.outputs["Is Camera Ray"], mz.inputs[0]); L.new(mz.outputs[0], s.inputs[0])
def clave(sock, pares):
    for f, v in pares: sock.default_value = v; sock.keyframe_insert("default_value", frame=f)
def lineal():
    for ac in bpy.data.actions:
        for ly in ac.layers:
            for st in ly.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation = "LINEAR"

def mesa(T):
    n = T["cuadros"]; mad = mat("madera", (.16, .075, .032), 0, .42, Coat_Weight=.25); N, L = mad.node_tree.nodes, mad.node_tree.links; co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 14, 1); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 5; no.inputs["Detail"].default_value = 10; ra = N.new("ShaderNodeValToRGB"); ra.color_ramp.elements[0].position = .3; ra.color_ramp.elements[0].color = (.07, .03, .012, 1); ra.color_ramp.elements[1].position = .72; ra.color_ramp.elements[1].color = (.27, .135, .06, 1); L.new(co.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], no.inputs[0]); L.new(no.outputs[0], ra.inputs[0]); L.new(ra.outputs[0], N["Principled BSDF"].inputs["Base Color"])
    caja(-1.3, 1.3, -.75, .8, -.04, 0, mad); W, H = .95, .95 * 2130 / 3000; pa = mat("papel", (.83, .77, .64), 0, .85); N, L = pa.node_tree.nodes, pa.node_tree.links; t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(MO + "/dibujo.png"); uvn = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(uvn.outputs["UV"], sp.inputs[0]); L.new(uvn.outputs["UV"], t.inputs[0])
    av = N.new("ShaderNodeMath"); av.operation = "SUBTRACT"; ru = N.new("ShaderNodeTexNoise"); ru.inputs["Scale"].default_value = 9; su = N.new("ShaderNodeMath"); su.operation = "MULTIPLY_ADD"; su.inputs[1].default_value = .12; L.new(ru.outputs[0], su.inputs[0]); L.new(sp.outputs["X"], su.inputs[2]); L.new(su.outputs[0], av.inputs[1]); cl = N.new("ShaderNodeMapRange"); cl.inputs["From Max"].default_value = .05; L.new(av.outputs[0], cl.inputs["Value"])  # el trazo avanza de izquierda a derecha
    clave(av.inputs[0], ((0, .22), (int(n * .62), 1.2))); inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L.new(t.outputs[0], inv.inputs[1]); mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; L.new(inv.outputs[0], mu.inputs[0]); L.new(cl.outputs[0], mu.inputs[1]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[6].default_value = (.80, .73, .59, 1); mx.inputs[7].default_value = (.03, .03, .035, 1); L.new(mu.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], N["Principled BSDF"].inputs["Base Color"])
    vs, fs = [], []; K = 24
    for j in range(K + 1):
        for i in range(K + 1): u, v = i / K, j / K; vs.append(((u - .5) * W, (v - .5) * H, .0015 + .012 * max(0, (u - .9) / .1) ** 2 * v + .0008 * math.sin(u * 7) * math.sin(v * 5)))
    fs = [(j * (K + 1) + i, j * (K + 1) + i + 1, (j + 1) * (K + 1) + i + 1, (j + 1) * (K + 1) + i) for j in range(K) for i in range(K)]; malla("papel", vs, fs, pa, lambda c: (c.x / W + .5, c.y / H + .5))
    def lapiz(p, g, col, largo=.17): m1 = mat("lap", col, 0, .35, Coat_Weight=.5); m2 = mat("mad", (.6, .4, .22), 0, .7); m3 = mat("gra", (.03, .03, .03), .3, .4); b = bpy.data.objects.new("lap", None); bpy.context.scene.collection.objects.link(b); [(lambda o: (setattr(o, "parent", b), o.data.materials.append(mm)))((bpy.ops.mesh.primitive_cone_add(vertices=6 if mm is m1 else 20, radius1=r1, radius2=r2, depth=d, location=(0, x + d / 2, .0045), rotation=(-math.pi / 2, 0, 0)), bpy.context.object)[1]) for r1, r2, d, x, mm in ((.0042, .0042, largo, .02, m1), (.0012, .0042, .014, .006, m2), (.0002, .0012, .006, 0, m3))]; b.location = p; b.rotation_euler = (0, 0, math.radians(g)); return b
    lapiz((.30, -.245, .003), -62, (.5, .03, .02)); lapiz((.36, -.20, .003), -50, (.02, .06, .16)); lapiz((-.42, .39, .0), 80, (.55, .35, .03))
    re = mat("regla", (.72, .5, .2), 0, .4, Coat_Weight=.4); r = caja(-.25, .25, -.016, .016, 0, .003, re); r.location = (-.25, -.365, .001); r.rotation_euler = (0, 0, math.radians(3))
    bl = giulia((.35, .245, .003), 218, pintura=mat("yeso", (.62, .55, .45), 0, .6), esc=.085)[0]  # maqueta de yeso
    for o in bl.children: [o.data.materials.__setitem__(i, mat("yeso2", (.60, .53, .43), 0, .62) if o.data.materials[i].name.split(".")[0] != "vidrio" else mat("yeso3", (.36, .31, .25), 0, .5)) for i in range(len(o.data.materials))]
    luz((-.75, .75, .95), (-.05, 0, 0), 15, (1, .78, .52), (.16, .16)); luz((1.4, .9, 1.3), (0, 0, 0), 9, (.62, .75, 1), (1.1, 1.1)); w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.35, .3, .26, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .12; bpy.context.scene.world = w

def aluminio(T):
    n = T["cuadros"]; pi = mat("pintura_al", G["color"], 0, .38, Coat_Weight=.6, Coat_Roughness=.06); N, L = pi.node_tree.nodes, pi.node_tree.links; b = N["Principled BSDF"]; al = N.new("ShaderNodeBsdfPrincipled"); al.inputs["Base Color"].default_value = (.62, .63, .65, 1); al.inputs["Metallic"].default_value = 1; co = N.new("ShaderNodeTexCoord"); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 3.2; no.inputs["Detail"].default_value = 6; L.new(co.outputs["Object"], no.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = .24; mr.inputs["To Max"].default_value = .44; L.new(no.outputs[0], mr.inputs["Value"]); L.new(mr.outputs[0], al.inputs["Roughness"]); al.inputs["Anisotropic"].default_value = .5
    sp = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Object"], sp.inputs[0]); n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 7; L.new(co.outputs["Object"], n2.inputs[0]); su = N.new("ShaderNodeMath"); su.operation = "MULTIPLY_ADD"; su.inputs[1].default_value = .35; L.new(n2.outputs[0], su.inputs[0]); L.new(sp.outputs["Y"], su.inputs[2]); av = N.new("ShaderNodeMath"); av.operation = "SUBTRACT"; L.new(su.outputs[0], av.inputs[1]); q = N.new("ShaderNodeMapRange"); q.inputs["From Max"].default_value = .02; L.new(av.outputs[0], q.inputs["Value"]); mz = N.new("ShaderNodeMixShader"); L.new(q.outputs[0], mz.inputs[0]); L.new(b.outputs[0], mz.inputs[1]); L.new(al.outputs[0], mz.inputs[2]); L.new(mz.outputs[0], N["Material Output"].inputs[0])
    clave(av.inputs[0], ((0, -2.1), (T["pela"][0], -2.1), (T["pela"][1], 2.5))); giulia((0, 0, 0), 0, pintura=pi)
    ce = mat("piso", (.5, .5, .5), 0, .35); t = tex(ce, ES + "/asfalto.jpg", tinte=(.55, .5, .45)); plano(-14, 14, -14, 14, 0, ce, .28); cielo("taller", .55, T.get("cielo", 0), .28); luz((0, -.4, 4.4), (0, 0, 0), 230, (1, .93, .84), (.5, 5)); luz((-3.6, -2.4, 3.2), (0, -.4, .6), 170, (1, .9, .78), (.4, 3.2)); luz((4, 2, 3), (0, 0, .6), 120, (.75, .86, 1), (.5, 3.4))

def monza(T):
    n = T["cuadros"]; v = 38 / 30.; cielo("circuito-recta-dia", 1.15, T.get("cielo", 0), .95); s = bpy.data.lights.new("sol", "SUN"); s.energy = 2.4; s.angle = .02; s.color = (1, .94, .84); o = bpy.data.objects.new("sol", s); o.rotation_euler = (math.radians(48), 0, math.radians(T.get("sol", 60))); bpy.context.scene.collection.objects.link(o)
    asf = mat("asf", (.3, .3, .3), 0, .82); tex(asf, ES + "/asfalto.jpg", tinte=(.36, .35, .34)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-6, 6, -260, 120, 0, asf, .25); pas = mat("pasto", (.1, .16, .04), 0, .95); tex(pas, ES + "/pasto.jpg", tinte=(.75, .85, .55)); plano(-90, -6, -260, 120, -.015, pas, .3); plano(6, 90, -260, 120, -.015, pas, .3); bla = mat("raya", (.72, .7, .64), 0, .7); [plano(x - .09, x + .09, -260, 120, .004, bla) for x in (-5.6, 5.6)]
    gui = mat("guia", (.55, .56, .57), .8, .45); pos = mat("poste", (.5, .5, .48), 0, .8)
    for x in (-9.5, 9.5):
        for z in (.34, .62): caja(x - .03, x + .03, -260, 120, z, z + .2, gui)
        for y in range(-260, 120, 4): caja(x - .06, x + .06, y - .06, y + .06, 0, .84, pos)
    ho = mat("hoja", (.035, .075, .018), 0, .9); tr = mat("tronco", (.09, .06, .04), 0, .9); random.seed(4)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1); co = bpy.context.object; co.data.materials.append(ho); d = bpy.data.textures.new("c", "CLOUDS"); d.noise_scale = .35; mo = co.modifiers.new("d", "DISPLACE"); mo.texture = d; mo.strength = .9; d2 = bpy.data.textures.new("c2", "CLOUDS"); d2.noise_scale = .07; m2 = co.modifiers.new("d2", "DISPLACE"); m2.texture = d2; m2.strength = .32; [bpy.ops.object.modifier_apply(modifier=z) for z in ("d", "d2")]; [setattr(q, "use_smooth", True) for q in co.data.polygons]; co.location = (0, 0, -50)
    for lado in (-1, 1):
        for y in range(-260, 130, 9):
            q = bpy.data.objects.new("arbol", co.data); bpy.context.scene.collection.objects.link(q); x = lado * random.uniform(19, 30); h = random.uniform(5, 8); yy = y + random.uniform(-3, 3); q.location = (x, yy, h); q.scale = (random.uniform(3, 4.5), random.uniform(3, 4.5), h * .72); q.rotation_euler = (0, 0, random.uniform(0, 6)); caja(x - .2, x + .2, yy - .2, yy + .2, 0, h * .6, tr)
    au = []; rojo = mat("pintura", G["color"], 0, .38, Coat_Weight=.6, Coat_Roughness=.06)
    for k, (x, y, num) in enumerate(T["autos"]): b, ru = giulia((x, y, 0), T.get("cruce", 0), pintura=rojo, num=num); au.append((b, ru, x, y))
    for r, x, y in T.get("minis", []): au.append((otro(r, 3.05, (x, y, 0), 0), [], x, y))
    for b, ru, x, y in au:
        for f in (-1, n + 1):
            b.location = (x + .0 * f, y - v * f, 0); b.keyframe_insert("location", frame=f)
            for q in ru: q.rotation_euler = (v * f / .316, 0, 0); q.keyframe_insert("rotation_euler", frame=f)
    if T.get("meta"):  # la línea de meta a cuadros
        ne = mat("neg", (.02, .02, .02), 0, .7); y0 = T["meta"]
        for i in range(24):
            for j in range(4): plano(-6 + i * .5, -5.5 + i * .5, y0 + j * .5, y0 + .5 + j * .5, .006, bla if (i + j) % 2 else ne)
    return v
for T in [t for t in G["escenas"] if t["id"] in a.tomas.split(",")]:
    bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; R = esc.render; cy = esc.cycles; comunes(); n = T["cuadros"]; v = {"mesa": mesa, "aluminio": aluminio, "monza": monza, "campeon": monza}[T["id"]](T) or 0
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); esc.collection.objects.link(c); esc.camera = c; c.data.sensor_fit = "HORIZONTAL"; c.data.clip_start = .01; c.data.clip_end = 2000; c.data.dof.use_dof = True; c.data.dof.aperture_fstop = T.get("f", 4)
    for i in range(-1, n + 1):
        u = min(max(i / (n - 1), 0), 1); s = u * u * (3 - 2 * u) * .75 + u * .25; mz = lambda k: Vector(T[k][0]).lerp(Vector(T[k][1]), s); p, m = mz("c"), mz("m"); q = Vector((0, -v * i, 0)); c.location = p + q; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (m - p).to_track_quat("-Z", "Y"); c.data.angle_x = math.radians(T["fov"][0] + (T["fov"][1] - T["fov"][0]) * s); c.data.dof.focus_distance = (m - p).length
        c.keyframe_insert("location", frame=i); c.keyframe_insert("rotation_quaternion", frame=i); c.data.keyframe_insert("lens", frame=i); c.data.dof.keyframe_insert("focus_distance", frame=i)
    lineal(); R.use_persistent_data = True; R.engine = "CYCLES"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .015; cy.use_denoising = True; cy.max_bounces = 8; cy.transparent_max_bounces = 16; cy.sample_clamp_indirect = 4; cy.caustics_reflective = False; cy.caustics_refractive = False; esc.view_settings.view_transform = "AgX"; esc.view_settings.look = "AgX - Medium High Contrast"; R.fps = 30; R.use_motion_blur = True; R.motion_blur_shutter = .5; R.resolution_x = round(1080 * a.esc); R.resolution_y = round(1920 * a.esc); R.image_settings.file_format = "PNG"; R.image_settings.color_mode = "RGB"; esc.view_settings.exposure = T.get("expo", 0)
    if a.gpu:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for tp in ("OPTIX", "CUDA", "HIP", "METAL"):
            try: pr.compute_device_type = tp; pr.get_devices(); [setattr(d, "use", d.type != "CPU") for d in pr.devices]; cy.device = "GPU"; break
            except TypeError: pass
    os.makedirs(a.salida, exist_ok=True)
    for i in ([int(x) for x in a.cuadros.split(",")] if a.cuadros else sorted(set(range(0, n, a.paso)) | {n - 1})):
        r = f"{os.path.abspath(a.salida)}/{T['id']}-{i:04d}.png"
        if not a.cuadros and os.path.exists(r): continue
        esc.frame_set(i); R.filepath = r; bpy.ops.render.render(write_still=True); print("cuadro", T["id"], i, flush=True)
