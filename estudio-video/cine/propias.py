"""Escenas hechas en casa para la versión larga con más 3D. Las dibuja cine/epoca.py; cada función recibe la escena del guion y regresa los metros por cuadro que avanza la cámara."""
from utileria import *
import utileria as U
ALFA = dict(rojo=(.30, .008, .012), blanco=(.72, .69, .60), gris=(.16, .17, .18), azul=(.02, .055, .16), verde=(.03, .075, .045), oliva=(.075, .08, .04), plata=(.48, .49, .50))
pinta = lambda c: mat("pintura", ALFA.get(c, c), 0, .38, Coat_Weight=.6, Coat_Roughness=.06)
def luminoso(n, col, f): m = mat(n, col, 0, .4, Emission_Strength=f); m.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*col, 1); return m
def vacio(p=(0, 0, 0)): o = bpy.data.objects.new("v", None); bpy.context.scene.collection.objects.link(o); o.location = p; return o
def cil(r, h, p, m, rot=(0, 0, 0), v=48, r2=None):  # sin operadores de Blender: así no se frena cuando la escena ya es grande
    t = [math.tau * k / v for k in range(v)]; r2 = r if r2 is None else r2; o = malla("cil", [(q * math.cos(a_), q * math.sin(a_), z) for q, z in ((r, -h / 2), (r2, h / 2)) for a_ in t], [(k, (k + 1) % v, v + (k + 1) % v, v + k) for k in range(v)] + [tuple(range(v - 1, -1, -1)), tuple(range(v, 2 * v))], m); o.location = p; o.rotation_euler = rot; [setattr(q, "use_smooth", len(q.vertices) == 4) for q in o.data.polygons]; return o
def bola(r, p, m, e=(1, 1, 1), a=40, b=20):
    vs = [(r * math.sin(math.pi * j / b) * math.cos(math.tau * i / a), r * math.sin(math.pi * j / b) * math.sin(math.tau * i / a), r * math.cos(math.pi * j / b)) for j in range(1, b) for i in range(a)] + [(0, 0, r), (0, 0, -r)]; n_ = len(vs); o = malla("bola", vs, [(a * j + i, a * (j + 1) + i, a * (j + 1) + (i + 1) % a, a * j + (i + 1) % a) for j in range(b - 2) for i in range(a)] + [(n_ - 2, i, (i + 1) % a) for i in range(a)] + [(n_ - 1, a * (b - 2) + (i + 1) % a, a * (b - 2) + i) for i in range(a)], m); o.location = p; o.scale = e; [setattr(q, "use_smooth", True) for q in o.data.polygons]; return o
def texto(t, p, alto, m, rot=(math.pi / 2, 0, 0), grosor=.004, esp=1.05): c = bpy.data.curves.new("t", "FONT"); c.body = t; c.align_x = "CENTER"; c.align_y = "CENTER"; c.size = alto; c.extrude = grosor; c.space_character = esp; c.font = bpy.data.fonts.load(MO + "/letrero.ttf", check_existing=True); o = bpy.data.objects.new("t", c); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = rot; c.materials.append(m); return o
def liso(o, nivel=2): m = o.modifiers.new("s", "BEVEL"); m.width = .004; m.segments = nivel; return o
def mundo(col, f): w = bpy.data.worlds.new("w"); w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = f; bpy.context.scene.world = w
def cielo_real(alto, giro, f=.12, sol=1.):  # cielo físico con sol: alto y giro en grados
    w = bpy.data.worlds.new("w"); w.use_nodes = True; bpy.context.scene.world = w; N = w.node_tree.nodes; t = N.new("ShaderNodeTexSky"); t.sky_type = "MULTIPLE_SCATTERING"; t.sun_elevation = math.radians(alto); t.sun_rotation = math.radians(giro); t.sun_disc = False; w.node_tree.links.new(t.outputs[0], N["Background"].inputs[0]); N["Background"].inputs[1].default_value = f
    s = bpy.data.lights.new("sol", "SUN"); s.energy = 3.2 * sol; s.angle = .012; k = min(1, max(0, alto / 32)); s.color = (1, .55 + .38 * k, .26 + .58 * k); o = bpy.data.objects.new("sol", s); bpy.context.scene.collection.objects.link(o); d = Vector((math.sin(math.radians(giro)) * math.cos(math.radians(alto)), math.cos(math.radians(giro)) * math.cos(math.radians(alto)), math.sin(math.radians(alto)))); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
def foco_calle(p, mira, w, col=(1, .86, .62), ang=48): l = bpy.data.lights.new("f", "SPOT"); l.energy = w; l.color = col; l.spot_size = math.radians(ang); l.spot_blend = .7; l.shadow_soft_size = .06; o = bpy.data.objects.new("f", l); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(mira) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); return o
def acompana(que, pos, giro, col):  # mustang.blend / sedan.blend: igual que giulia()
    with bpy.data.libraries.load(f"{MO}/{que}.blend") as (de, al): al.objects = list(de.objects)
    base = vacio(); ru = []; p = pinta(col)
    for o in al.objects:
        bpy.context.scene.collection.objects.link(o); o.parent = base
        for i, m in enumerate(o.data.materials):
            if m and m.name.split(".")[0] == "body":
                r = m.node_tree.nodes.get("rotulo")  # coche con calcas: la pintura va debajo de ellas
                if r: r.inputs[6].default_value = (*ALFA.get(col, col), 1) if not isinstance(col, bpy.types.Material) else r.inputs[6].default_value
                else: o.data.materials[i] = p
        if o.name.startswith("rueda"): o.rotation_mode = "XYZ"; ru.append(o)
    base.location = pos; base.rotation_euler = (0, 0, math.radians(giro)); return base, ru
def torreta(base, n, f=26, techo=1.40):  # la luz azul de la patrulla, girando
    q = cil(.075, .12, (0, .15, techo + .05), luminoso("azul", (.05, .22, 1), 9), r2=.06); q.parent = base; g = vacio((0, .15, techo + .14)); g.parent = base; [setattr(foco_calle((0, 0, 0), (s * 5, 0, -.9), 900, (.08, .28, 1), 70), "parent", g) for s in (1, -1)]
    g.rotation_euler = (0, 0, 0); g.keyframe_insert("rotation_euler", frame=-2); g.rotation_euler = (0, 0, math.tau * (n + 4) / f); g.keyframe_insert("rotation_euler", frame=n + 2)
def faros(base, w=700, largo=2.0, alto=.62, sep=.52): [setattr(foco_calle((s * sep, -largo - .03, alto), (s * sep * 1.2, -largo - 9, .05), w), "parent", base) for s in (-1, 1)]; [setattr(bola(.075, (s * sep, -largo + .02, alto), luminoso("faro_e", (1, .88, .66), 14), (1, .3, 1)), "parent", base) for s in (-1, 1)]
def anda(base, ru, n, v, y0, r=.316, x=0):  # avanza v metros por cuadro hacia -Y
    for f in (-2, n + 2):
        base.location = (x, y0 - v * f, base.location.z); base.keyframe_insert("location", frame=f)
        for q in ru: q.rotation_euler = (v * f / r, 0, q.rotation_euler.z); q.keyframe_insert("rotation_euler", frame=f)
def pone(T, n, v, lista):  # [tipo, x, y, color, número, extras]
    S_ = []
    for k in lista:
        t, x, y, c, num, *ex = k
        b, ru = (giulia((x, y, 0), 0, pintura=pinta(c), num=num) if t == "giulia" else (otro("mini.glb", 3.05, (x, y, 0), 0), []) if t == "mini" else acompana(t, (x, y, 0), 0, c)); anda(b, ru, n, v * (ex[0].get("v", 1) if ex else 1), y, .316 if t == "giulia" else .325, x)
        if ex and ex[0].get("faros") and t.startswith("miura"): faros_m(b, ex[0]["faros"])
        elif ex and ex[0].get("faros"): faros(b, ex[0]["faros"], 1.97 if t == "giulia" else 1.98)
        if ex and ex[0].get("torreta"): torreta(b, n)
        S_.append((b, ru, k))
    return S_
def ruido_mat(n, c1, c2, esc=2., rug=.9, rel=.3, coord="Object", det=10):
    m = mat(n, c1, 0, rug); N, L = m.node_tree.nodes, m.node_tree.links; no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = esc; no.inputs["Detail"].default_value = det; ra = N.new("ShaderNodeValToRGB"); ra.color_ramp.elements[0].position = .34; ra.color_ramp.elements[0].color = (*c1, 1); ra.color_ramp.elements[1].position = .66; ra.color_ramp.elements[1].color = (*c2, 1); co = N.new("ShaderNodeTexCoord"); L.new(co.outputs[coord], no.inputs[0]); L.new(no.outputs[0], ra.inputs[0]); L.new(ra.outputs[0], N["Principled BSDF"].inputs["Base Color"]); bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = rel; L.new(no.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], N["Principled BSDF"].inputs["Normal"]); return m

# ---------- el sueño: unos esquís en un aparador, con nieve
def esquis(T):
    n = T["cuadros"]; random.seed(3); mu = ruido_mat("muro", (.10, .055, .035), (.17, .10, .06), 3.); mad = mat("marco", (.035, .012, .008), 0, .35, Coat_Weight=.5); nie = mat("nieve", (.82, .86, .92), 0, .7, Subsurface_Weight=.3); caja(-5, -1.25, 0, .3, 0, 4, mu); caja(1.25, 5, 0, .3, 0, 4, mu); caja(-1.25, 1.25, 0, .3, 0, .45, mu); caja(-1.25, 1.25, 0, .3, 2.75, 4, mu)
    [liso(caja(*q, mad)) for q in ((-1.32, -1.2, -.06, .08, .4, 2.8), (1.2, 1.32, -.06, .08, .4, 2.8), (-1.32, 1.32, -.06, .08, 2.68, 2.82), (-1.34, 1.34, -.12, .08, .38, .47))]; caja(-1.7, 1.7, -.10, 0, 2.95, 3.4, mat("rotulo", (.03, .05, .04), 0, .35, Coat_Weight=.5)); texto("SPORT  INVERNALI", (0, -.115, 3.175), .27, luminoso("letra", (1, .78, .45), 1.4), grosor=.012)
    caja(-1.25, 1.25, .3, 1.5, .42, .45, mat("tarima", (.20, .11, .05), 0, .5)); caja(-1.25, 1.25, 1.45, 1.5, .45, 2.8, ruido_mat("fondo", (.20, .05, .035), (.26, .07, .05), 5., rel=.05)); [caja(s * 1.25 - .02, s * 1.25 + .02, .3, 1.5, .45, 2.8, mat("lado", (.16, .05, .035), 0, .8)) for s in (-1, 1)]
    fre = ruido_mat("fresno", (.42, .22, .085), (.56, .32, .14), 2.2, .28, .04); fre.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = .7; roj = mat("raya", (.42, .02, .015), 0, .3, Coat_Weight=.6); met = mat("fijacion", (.6, .6, .6), 1, .3); cue = mat("cuero", (.09, .035, .015), 0, .5)
    def esqui(x, incl, y=.95):
        K = 60; L_ = 2.02; vs = []; vz = lambda t: (.0 if t < .84 else .85 * (t - .84) ** 1.6) + .012 * math.sin(math.pi * min(1, t / .84)); an = lambda t: (.056 if t < .86 else .056 * math.sqrt(max(0.02, 1 - ((t - .86) / .14) ** 2))) - .006 * math.sin(math.pi * min(1, t / .86))
        for j in range(K + 1):
            t = j / K
            for sx, sz in ((-1, 0), (1, 0), (1, 1), (-1, 1)): vs.append((sx * an(t), -vz(t) - sz * (.007 + .010 * math.sin(math.pi * min(1, t / .9)) ** 2), t * L_))
        fs = [(4 * j + a_, 4 * j + (a_ + 1) % 4, 4 * j + 4 + (a_ + 1) % 4, 4 * j + 4 + a_) for j in range(K) for a_ in range(4)] + [(3, 2, 1, 0), tuple(4 * K + q for q in range(4))]; b = vacio((x, y, .45)); o = malla("esqui", vs, fs, fre); o.parent = b
        for s in (-1, 1): r = malla("raya", [(s * .024 + e * .004, -vz(j / K) - (.0075 + .010 * math.sin(math.pi * min(1, j / K / .9)) ** 2), j / K * L_) for j in range(3, K - 6) for e in (-1, 1)], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(K - 10)], roj); r.parent = b
        for q in (liso(caja(-.045, .045, -.05, -.016, .86, .93, met)), liso(caja(-.05, .05, -.058, -.016, .93, .94, met)), liso(caja(-.034, .034, -.021, -.015, .62, .92, cue)), liso(caja(-.04, .04, -.045, -.016, .60, .625, met))): q.parent = b
        b.rotation_euler = (math.radians(-13), math.radians(incl), 0); return b
    esqui(-.36, 13); esqui(.30, -13, 1.0)
    for x, i in ((.66, 5), (.80, 8)): b = vacio((x, .95, .45)); [setattr(q, "parent", b) for q in (cil(.010, 1.25, (0, 0, .63), mat("bambu", (.50, .32, .13), 0, .4)), cil(.016, .14, (0, 0, 1.2), cue), cil(.06, .008, (0, 0, .09), cue))]; b.rotation_euler = (math.radians(-12), math.radians(i), 0)
    for s in (0, 1): b = vacio((-.62 + s * .21, .62 + s * .05, .45)); c = [liso(caja(-.05, .05, -.17, .11, 0, .035, mat("suela", (.02, .012, .008), 0, .6)), 3)]; c += [bola(.055, (0, -.10, .062), cue, (.95, 1.35, .85)), bola(.062, (0, .04, .08), cue, (.85, 1.1, 1.1)), cil(.052, .15, (0, .05, .17), cue), cil(.055, .018, (0, .05, .245), mat("lana", (.6, .55, .45), 0, .95))]; [setattr(q, "parent", b) for q in c]; b.rotation_euler = (0, 0, math.radians(-18 + 10 * s))
    et = caja(.86, 1.12, .70, .705, .455, .63, mat("etiqueta", (.8, .74, .6), 0, .8)); et.rotation_euler = (0, 0, 0); texto("LIRE", (.99, .694, .58), .055, mat("tinta", (.05, .02, .02), 0, .6), grosor=.0005); texto("28.000", (.99, .694, .515), .068, mat("tinta2", (.4, .02, .02), 0, .6), grosor=.0005)
    vi = caja(-1.22, 1.22, .015, .02, .46, 2.7, U.vid); plano(-8, 8, -9, 0, 0, ruido_mat("nevado", (.60, .66, .76), (.82, .86, .92), 1.3, .8, .5))
    vs, fs = [], []
    for j in range(9):
        for i in range(121): x = -1.36 + 2.72 * i / 120; t = j / 8; h = (.045 + .03 * math.sin(x * 3 + 1) + .012 * math.sin(x * 11)); vs.append((x, .06 - .20 * t, .47 + h * math.sqrt(max(0, 1 - (2 * t - 1) ** 2))))
    malla("nieve_marco", vs, [(121 * j + i, 121 * j + i + 1, 121 * (j + 1) + i + 1, 121 * (j + 1) + i) for j in range(8) for i in range(120)], nie)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.006, location=(0, 0, -5)); co = bpy.context.object; co.data.materials.append(luminoso("copo", (.8, .87, 1), .35))
    for k in range(420):
        o = bpy.data.objects.new("copo", co.data); bpy.context.scene.collection.objects.link(o); x, y, z = random.uniform(-2.6, 2.6), random.uniform(-3.6, -.15), random.uniform(0, 5.2); v = random.uniform(.016, .028); dx = random.uniform(-.004, .007); o.scale = (random.uniform(.6, 1.5),) * 3
        for f in (-2, n + 2): o.location = (x + dx * f, y, z - v * f); o.keyframe_insert("location", frame=f)
    luz((0, .75, 2.70), (0, .95, .9), 34, (1, .72, .42), (2.0, .4)); luz((-1.0, .35, 1.9), (0, 1, 1.2), 7, (1, .8, .55), (.2, 1.2)); luz((-3, -6, 5), (0, 0, 1), 160, (.38, .55, 1), (4, 4)); mundo((.10, .16, .34), .35)

# ---------- naves: la presentación a la prensa y la línea de montaje
def nave(largo=40, techo=7.5, ancho=11, noche=0):
    pi = mat("piso", (.36, .35, .33), 0, .28); tex(pi, ES + "/asfalto.jpg", tinte=(.75, .73, .70)); plano(-ancho, ancho, -largo, largo, 0, pi, .16); mu = ruido_mat("muro", (.42, .42, .39), (.52, .52, .48), 1., rel=.08); vi = luminoso("ventana", (.80, .90, 1), 1.9 if not noche else .2); hi = mat("hierro", (.12, .16, .15), .3, .5)
    for s in (-1, 1): caja(min(s * ancho, s * (ancho + .3)), max(s * ancho, s * (ancho + .3)), -largo, largo, 0, 2.2, mu); caja(min(s * (ancho + .1), s * (ancho + .15)), max(s * (ancho + .1), s * (ancho + .15)), -largo, largo, 2.2, techo - .6, vi); caja(min(s * ancho, s * (ancho + .3)), max(s * ancho, s * (ancho + .3)), -largo, largo, techo - .6, techo + 1, mu); [caja(min(s * (ancho - .05), s * (ancho + .1)), max(s * (ancho - .05), s * (ancho + .1)), y - .035, y + .035, 2.2, techo - .6, hi) for y in range(-int(largo), int(largo), 1)]; [caja(min(s * (ancho - .05), s * (ancho + .1)), max(s * (ancho - .05), s * (ancho + .1)), -largo, largo, z - .035, z + .035, hi) for z in (3.4, 4.6, 5.8)]
    caja(-ancho, ancho, -largo, largo, techo + 1, techo + 1.1, mat("techo", (.30, .31, .30), 0, .9)); caja(-ancho, ancho, largo, largo + .2, 0, techo + 1, mu)
    for y in range(-int(largo), int(largo), 5):
        caja(-ancho, ancho, y - .1, y + .1, techo - .1, techo + .15, hi); caja(-ancho, ancho, y - .06, y + .06, techo + .7, techo + .85, hi); [caja(x - .04, x + .04, y - .04, y + .04, techo, techo + .8, hi) for x in range(-int(ancho), int(ancho) + 1, 2)]; [caja(s * (ancho - .3) - .15, s * (ancho - .3) + .15, y - .15, y + .15, 0, techo, hi) for s in (-1, 1)]; [caja(x - .75, x + .75, y + 2.4, y + 2.6, techo - .35, techo - .28, luminoso("tubo", (1, .97, .88), 16)) for x in (-4, 0, 4)]
        luz((0, y + 2.5, techo - .4), (0, y + 2.5, 0), 230, (1, .97, .9), (9, .6))
    mundo((.7, .8, 1), .25)
def camara_prensa(p, mira, i):  # cámara de cine sobre tripié
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=MO + "/camara.glb"); nu = [o for o in bpy.data.objects if o not in antes]; bpy.context.view_layer.update(); ms = [o for o in nu if o.type == "MESH"]; b = vacio(); g = Matrix.Rotation(T_GIRO, 4, "Z")
    P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; ce = Vector([(min(q[k] for q in P) + max(q[k] for q in P)) / 2 for k in range(3)]); lo = min(q.z for q in P)
    for o in ms: m = o.matrix_world.copy(); o.parent = b; o.matrix_parent_inverse = Matrix(); o.matrix_basis = Matrix.Scale(1.25, 4) @ g @ Matrix.Translation(-Vector((ce.x, ce.y, lo))) @ m
    d = Vector(mira) - Vector(p); b.location = p; b.rotation_euler = (0, 0, math.atan2(d.y, d.x) + math.pi / 2); tr = mat("tripie", (.10, .055, .025), 0, .5); me = mat("cabeza", (.25, .25, .25), 1, .35); cil(.045, .07, (p[0], p[1], p[2] - .035), me)
    for k in range(3): t = b.rotation_euler.z + math.tau * k / 3 + .5; a0 = Vector((p[0], p[1], p[2] - .06)); a1 = Vector((p[0] + .52 * math.cos(t), p[1] + .52 * math.sin(t), 0)); q = (a0 + a1) / 2; o = cil(.017, (a1 - a0).length, q, tr, v=16, r2=.013); o.rotation_euler = (a0 - a1).to_track_quat("Z", "Y").to_euler()
    return b
T_GIRO = -math.pi / 2  # el modelo mira de lado
def prensa(T):
    n = T["cuadros"]; nave(30); giulia((0, 0, .16), T.get("giro", 18), pintura=pinta(T.get("color", "blanco"))); cil(3.1, .16, (0, 0, .08), mat("tarima", (.30, .025, .02), 0, .9), v=96); [camara_prensa(p, (0, -.3, .7), i) for i, p in enumerate(T["camaras"])]; random.seed(8); fl = [f for f in T["flash"]]
    for k, f in enumerate(fl):
        x, y = T["destellos"][k % len(T["destellos"])]; l = luz((x, y, 1.75), (0, 0, .7), 0, (1, .97, .92), (.22, .22)).data
        for fr, e in ((-1, 0), (f - 1, 0), (f, 900), (f + 1, 420), (f + 3, 40), (f + 6, 0)): l.energy = e; l.keyframe_insert("energy", frame=fr)
def linea(T):  # la línea de montaje de Arese, con los coches avanzando
    n = T["cuadros"]; nave(46, noche=0); v = T.get("v", .012); am = mat("banda", (.55, .38, .03), 0, .6); ac = mat("riel", (.20, .20, .20), .8, .4); [caja(min(s * .62, s * .98), max(s * .62, s * .98), -46, 46, .0, .16, ac) for s in (-1, 1)]; [caja(s * 1.62 - .05, s * 1.62 + .05, -46, 46, .0, .006, am) for s in (-1, 1)]; cs = T.get("colores", ["rojo", "blanco", "gris", "rojo", "azul", "blanco", "verde", "rojo"])
    for k in range(T.get("autos", 9)): b, _ = giulia((0, 0, .16), 0, pintura=pinta(cs[k % len(cs)])); y = -10 + k * 5.2; [(setattr(b, "location", (0, y - v * f, .16)), b.keyframe_insert("location", frame=f)) for f in (-2, n + 2)]
    ca = mat("carro", (.10, .16, .17), .2, .5); ll = mat("llanta", (.02, .02, .02), 0, .8)
    for k in range(9):
        x, y = (3.6 if k % 2 else -3.6), -14 + k * 4.4; caja(x - .5, x + .5, y - .8, y + .8, .25, .3, ca); caja(x - .5, x + .5, y - .8, y + .8, .8, .84, ca); [caja(x + a_ * .47 - .02, x + a_ * .47 + .02, y + b_ * .77 - .02, y + b_ * .77 + .02, 0, 1.1, ca) for a_ in (-1, 1) for b_ in (-1, 1)]; [cil(.29, .16, (x, y + d, .84 + .08 + .165 * j), ll) for d in (-.34, .34) for j in range(3)]

# ---------- el motor por dentro
def _pieza(vs, m, seg=64): k = len(vs); o = malla("torno", [(r * math.cos(t * math.tau / seg), r * math.sin(t * math.tau / seg), z) for r, z in vs for t in range(seg)], [(i * seg + t, i * seg + (t + 1) % seg, (i + 1) * seg + (t + 1) % seg, (i + 1) * seg + t) for i in range(k - 1) for t in range(seg)], m); [setattr(p, "use_smooth", True) for p in o.data.polygons]; q = o.modifiers.new("e", "EDGE_SPLIT"); q.split_angle = math.radians(32); return o
def cilindro(cx, cy, R, H, biela, n, vel, fase, mats, base=None, giro=0., cabeza=True, dos=True):
    """Un cilindro en corte: R radio, H carrera, todo en unidades de la escena. vel = vueltas de cigüeñal por cuadro."""
    al, ac, os_, br, cr = mats; raiz = vacio((cx, cy, 0)); raiz.rotation_euler = (0, giro, 0); base and setattr(raiz, "parent", base); r = H / 2; zc = lambda th: r * math.cos(th) + math.sqrt(biela ** 2 - (r * math.sin(th)) ** 2); top = r + biela + R * .62
    pi = _pieza([(0, R * .62), (R * .55, R * .60), (R * .9, R * .48), (R * .985, R * .44)] + sum([[(R * .985, R * z), (R * .985, R * (z - .02)), (R * .95, R * (z - .02)), (R * .95, R * (z - .07)), (R * .985, R * (z - .07))] for z in (.36, .24, .12)], []) + [(R * .985, -R * .55), (R * .86, -R * .55), (R * .84, R * .2), (0, R * .25)], al); pi.parent = raiz
    bu = cil(R * .16, R * 1.1, (0, 0, 0), ac, (math.pi / 2, 0, 0)); bu.parent = pi
    bi = vacio(); bi.parent = raiz; ojo = lambda z, rr, e: (lambda o: (setattr(o, "parent", bi), o)[1])(cil(rr, e, (0, 0, z), ac, (math.pi / 2, 0, 0))); ojo(0, R * .30, R * .42); ojo(-biela, R * .46, R * .44); q = liso(caja(-R * .13, R * .13, -R * .07, R * .07, -biela + R * .3, -R * .2, ac)); q.parent = bi; [setattr(caja(s * R * .13 - R * .035, s * R * .13 + R * .035, -R * .13, R * .13, -biela + R * .3, -R * .2, ac), "parent", bi) for s in (-1, 1)]
    ci = vacio(); ci.parent = raiz; mu = cil(R * .34, R * .62, (0, 0, r), cr, (math.pi / 2, 0, 0)); mu.parent = ci
    for s in (-1, 1): k = malla("contrapeso", [(R * .95 * (abs(math.cos(t)) ** .8 * (1 if math.cos(t) > 0 else -1)) * (.62 if math.sin(t) > 0 else 1.), s * R * .42 + e * R * .08, math.sin(t) * (r + R * .5 if math.sin(t) > 0 else r + R * .55)) for e in (-1, 1) for t in [math.tau * i / 48 for i in range(48)]], [tuple(range(47, -1, -1)), tuple(range(48, 96))] + [(i, (i + 1) % 48, 48 + (i + 1) % 48, 48 + i) for i in range(48)], os_); k.parent = ci; p = cil(R * .36, R * .5, (0, s * R * .72, 0), cr, (math.pi / 2, 0, 0)); p.parent = ci
    ca = U.vid  # camisa de cristal, cortada por el frente
    t0, t1 = math.radians(-20), math.radians(200); cj = malla("camisa", [((R * 1.0 + e) * math.cos(t0 + (t1 - t0) * i / 60), (R * 1.0 + e) * math.sin(t0 + (t1 - t0) * i / 60), z) for e in (0, R * .10) for z in (biela - r - R * .65, top) for i in range(61)], [(i, i + 1, 61 + i + 1, 61 + i) for i in range(60)] + [(122 + 61 + i, 122 + 61 + i + 1, 122 + i + 1, 122 + i) for i in range(60)] + [(61 + i, 61 + i + 1, 183 + i + 1, 183 + i) for i in range(60)], os_ if cabeza else al); cj.parent = raiz
    valv, chispas = [], []
    if cabeza:
        he = malla("camara", [(R * 1.1 * math.cos(ph) * math.cos(t0 + (t1 - t0) * i / 48), R * 1.1 * math.cos(ph) * math.sin(t0 + (t1 - t0) * i / 48), top + R * .78 * math.sin(ph)) for ph in [math.radians(6 + 84 * j / 14) for j in range(15)] for i in range(49)], [(49 * j + i, 49 * j + i + 1, 49 * (j + 1) + i + 1, 49 * (j + 1) + i) for j in range(14) for i in range(48)], al); he.parent = raiz; q = he.modifiers.new("g", "SOLIDIFY"); q.thickness = R * .10; q.offset = 1; [setattr(p, "use_smooth", True) for p in he.data.polygons]
        for s in (-1, 1):
            e = vacio((s * R * .47, 0, top + R * .50)); e.parent = raiz; e.rotation_euler = (0, s * math.radians(38), 0); v_ = _pieza([(0, -.03 * R), (R * .42, -.02 * R), (R * .43, .03 * R), (R * .30, .10 * R), (R * .10, .24 * R), (R * .055, .40 * R), (R * .055, 1.42 * R), (0, 1.42 * R)], ac if s > 0 else mat("escape", (.45, .30, .20), 1, .35)); v_.parent = e; ta = cil(R * .27, R * .24, (0, 0, 1.52 * R), al); ta.parent = v_
            K = 7; re = malla("resorte", [((R * .20 + R * .032 * math.cos(b_)) * math.cos(K * math.tau * j / 200), (R * .20 + R * .032 * math.cos(b_)) * math.sin(K * math.tau * j / 200), R * .62 + R * .78 * j / 200 + R * .032 * math.sin(b_)) for j in range(201) for b_ in [math.tau * c_ / 8 for c_ in range(8)]], [(8 * j + c_, 8 * j + (c_ + 1) % 8, 8 * j + 8 + (c_ + 1) % 8, 8 * j + 8 + c_) for j in range(200) for c_ in range(8)], br); [setattr(p, "use_smooth", True) for p in re.data.polygons]; re.parent = e
            lv = vacio((0, 0, 1.98 * R)); lv.parent = e; rb, al_ = R * .33, R * .30; pr = []
            for i in range(72): t = math.tau * i / 72; d = math.cos(t); pr.append((rb + al_ * max(0, (d - .35) / .65) ** 1.3) if d > .35 else rb)
            lo = malla("leva", [(pr[i] * math.sin(math.tau * i / 72), y_, -pr[i] * math.cos(math.tau * i / 72)) for y_ in (-R * .15, R * .15) for i in range(72)], [tuple(range(72)), tuple(range(143, 71, -1))] + [(i, 72 + i, 72 + (i + 1) % 72, (i + 1) % 72) for i in range(72)], cr); lo.parent = lv; ej = cil(R * .17, R * 5.2, (0, 0, 0), cr, (math.pi / 2, 0, 0)); ej.parent = lv; en = cil(R * .95, R * .14, (0, R * 1.9, 0), os_, (math.pi / 2, 0, 0), v=26); en.parent = lv; [setattr(cil(R * .09, R * .15, (R * .6 * math.cos(z), R * 1.9, R * .6 * math.sin(z)), mat("hueco", (.01, .01, .01), 0, .8), (math.pi / 2, 0, 0)), "parent", lv) for z in [math.tau * c_ / 6 for c_ in range(6)]]
            valv.append((s, v_, lv, al_))
        por = mat("porcelana", (.85, .84, .80), 0, .2, Coat_Weight=1.)
        for y_ in ((-R * .42, R * .42) if dos else (0,)):
            b = vacio((0, y_, top + R * .60)); b.parent = raiz; b.rotation_euler = (math.radians(-14 if y_ > 0 else 14 if y_ < 0 else 0), 0, 0); [setattr(o, "parent", b) for o in (cil(R * .085, R * .30, (0, 0, .02 * R), ac), cil(R * .15, R * .16, (0, 0, .25 * R), ac, v=6), cil(R * .085, R * .55, (0, 0, .60 * R), por, r2=R * .06), cil(R * .045, R * .12, (0, 0, .93 * R), br))]; em = luminoso("chispa", (.55, .75, 1), 0); em.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.3, .3, .3, 1); c_ = bola(R * .07, (0, 0, -.18 * R), em); c_.parent = b; l = bpy.data.lights.new("ch", "POINT"); l.color = (1, .62, .28); l.energy = 0; l.shadow_soft_size = R * .15; lo_ = bpy.data.objects.new("ch", l); bpy.context.scene.collection.objects.link(lo_); lo_.parent = b; lo_.location = (0, 0, -.30 * R); chispas.append((em, l))
    for f in range(-2, n + 3):
        th = math.tau * (vel * f) + fase; z = zc(th); pi.location = (0, 0, z); pi.keyframe_insert("location", frame=f); bi.location = (0, 0, z); bi.rotation_euler = (0, -math.asin(-r * math.sin(th) / biela), 0); bi.rotation_euler = (0, math.asin(-r * math.sin(th) / biela), 0); bi.keyframe_insert("location", frame=f); bi.keyframe_insert("rotation_euler", frame=f); ci.rotation_euler = (0, th, 0); ci.keyframe_insert("rotation_euler", frame=f)
        cic = (th / 2) % math.pi / math.pi if False else (th / (2 * math.tau)) % 1  # 0 = explosión
        for s, v_, lv, al_ in valv:
            ce = .61 if s > 0 else .37  # admisión y escape, en fracción del ciclo
            w = math.tau * (cic - ce); lv.rotation_euler = (0, w, 0); lv.rotation_euler = (0, math.tau * (th / (2 * math.tau) - ce), 0); lv.keyframe_insert("rotation_euler", frame=f); d = math.cos(w); v_.location = (0, 0, -(al_ * max(0, (d - .35) / .65) ** 1.3)); v_.keyframe_insert("location", frame=f)
        for em, l in chispas: k = max(0, 1 - (cic if cic < .5 else 1 - cic) / .035) if cic < .2 or cic > .985 else 0; k = max(k, .8 * max(0, 1 - cic / .11)) if cic < .11 else k; s_ = em.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]; s_.default_value = 60 * k; s_.keyframe_insert("default_value", frame=f); l.energy = 26 * k * R * R * 10; l.keyframe_insert("energy", frame=f)
    return raiz, top
def _metales(): return mat("aluminio", (.66, .67, .68), 1, .30), mat("acero", (.50, .51, .53), 1, .22), mat("fundicion", (.16, .165, .17), .7, .42), mat("resorte", (.55, .12, .02), .6, .35), mat("cromado", (.72, .72, .73), 1, .12)
def _estudio(f=1.): caja(-30, 30, -30, 30, -.02, 0, mat("mesa", (.055, .05, .047), 0, .38)); luz((-2.6, -1.8, 3.0), (0, 0, 1.0), 150 * f, (1, .90, .78), (.7, 2.4)); luz((2.8, -.8, 2.6), (0, 0, 1.1), 90 * f, (.70, .82, 1), (.5, 2.6)); luz((0, 2.6, 3.2), (0, 0, 1.2), 160 * f, (1, .80, .60), (2.8, .5)); mundo((.30, .26, .24), .16)
def motor(T): _estudio(1.0); m = _metales(); r, top = cilindro(0, 0, .39, .82, 1.57 * .5 + .72, T["cuadros"], T.get("vueltas", .012), T.get("fase", 2.), m, dos=T.get("dos", True)); r.location.z = .95
def pistones(T):  # 1.6 litros contra 4.7: ocho pistones grandes frente a cuatro chicos, a la misma escala
    _estudio(1.6); m = _metales(); n = T["cuadros"]; E = 8.; v = .03
    b1 = vacio((-1.75, 0, .62)); [cilindro(0, (k - 1.5) * .80, .078 / 2 * E, .082 * E, .157 * E, n, v, f, m, base=b1, cabeza=False) for k, f in enumerate((0, math.pi, math.pi, 0))]; b1.rotation_euler = (0, 0, math.radians(14))
    b2 = vacio((1.65, .3, .66)); [cilindro(0, (k - 1.5) * 1.02 + (.12 if s > 0 else 0), .1016 / 2 * E, .0729 * E, .131 * E, n, v, f + (math.pi / 2 if s > 0 else 0), m, base=b2, giro=s * math.pi / 4, cabeza=False) for s in (-1, 1) for k, f in enumerate((0, math.pi / 2, 3 * math.pi / 2, math.pi))]; b2.rotation_euler = (0, 0, math.radians(-12)); le = luminoso("letra", (1, .80, .52), 1.6); texto("1.6 L", (-1.95, -2.35, .23), .42, le, grosor=.03); texto("4.7 L", (1.75, -2.35, .30), .56, le, grosor=.03)

# ---------- la báscula: el GTA adelgaza
def bascula(T):
    n = T["cuadros"]; la = ruido_mat("ladrillo", (.19, .085, .05), (.27, .13, .08), 1.5, rel=.1); br = la.node_tree.nodes; q = br.new("ShaderNodeTexBrick"); co = br.new("ShaderNodeTexCoord"); mp = br.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (math.pi / 2, 0, 0); la.node_tree.links.new(co.outputs["Object"], mp.inputs[0]); la.node_tree.links.new(mp.outputs[0], q.inputs[0]); q.inputs["Color1"].default_value = (.24, .10, .06, 1); q.inputs["Color2"].default_value = (.17, .07, .045, 1); q.inputs["Mortar"].default_value = (.20, .17, .14, 1); q.inputs["Scale"].default_value = 4.; la.node_tree.links.new(q.outputs[0], br["Principled BSDF"].inputs["Base Color"])
    pi = mat("piso", (.3, .3, .3), 0, .4); tex(pi, ES + "/asfalto.jpg", tinte=(.62, .57, .52)); plano(-12, 12, -12, 4, 0, pi, .25); caja(-12, 12, 3.2, 3.5, 0, 6, la); ve = mat("esmalte", (.035, .085, .07), 0, .3, Coat_Weight=.6); X = T.get("x", 2.05); liso(caja(-1.15, 1.15, -2.3, 2.3, 0, .11, mat("plancha", (.17, .17, .17), .8, .5))); [caja(s * 1.15 - .05, s * 1.15 + .05, -2.35, 2.35, 0, .13, ve) for s in (-1, 1)]
    giulia((0, 0, .11), T.get("giro", 0), pintura=mat("aluminio", (.62, .63, .65), 1, .34) if T.get("metal") else pinta("rojo")); liso(caja(X - .26, X + .26, -.95, -.6, 0, 1.25, ve), 3); cil(.60, .20, (X, -.80, 1.72), ve, (math.pi / 2, 0, 0), v=96); cil(.555, .012, (X, -.905, 1.72), mat("caratula", (.84, .80, .68), 0, .5), (math.pi / 2, 0, 0), v=96); ne = mat("tinta", (.02, .02, .02), 0, .6); an = lambda kg: math.radians(225 - 270 * kg / 1200)
    for k in range(0, 121): t = an(k * 10); g = k % 10 == 0; r0 = .53; r1 = .46 if g else .50 if k % 5 else .485; c, s = math.cos(t), math.sin(t); w = .005 if g else .0022; malla("marca", [(X + r * c - e * w * s, -.914, 1.72 + r * s + e * w * c) for r, e in ((r0, -1), (r0, 1), (r1, 1), (r1, -1))], [(0, 1, 2, 3)], ne)
    [texto(str(k), (X + .395 * math.cos(an(k)), -.914, 1.72 + .395 * math.sin(an(k))), .078, ne, grosor=.0004) for k in range(0, 1201, 200)]; texto("KG", (X, -.914, 1.56), .10, ne, grosor=.0004); ag = vacio((X, -.925, 1.72)); o = malla("aguja", [(-.013, 0, -.10), (.013, 0, -.10), (.007, 0, .47), (-.007, 0, .47)], [(0, 1, 2, 3)], mat("aguja", (.5, .02, .015), 0, .35)); o.parent = ag; cil(.035, .03, (X, -.93, 1.72), U.cromo, (math.pi / 2, 0, 0)); bi = _pieza([(.555, 0), (.62, 0), (.62, .05), (.585, .07), (.555, .05)], U.cromo, 96); bi.location = (X, -.90, 1.72); bi.rotation_euler = (math.pi / 2, 0, 0)
    k0, k1 = T["kg"]; f0, f1 = T["cae"]
    for f in range(-2, n + 3): u = min(1, max(0, (f - f0) / max(1, f1 - f0))); e = 1 - math.exp(-5 * u) * math.cos(u * 11) if u > 0 else 0; kg = k0 + (k1 - k0) * e + 1.2 * math.sin(f * .7); ag.rotation_euler = (0, math.pi / 2 - an(kg), 0); ag.keyframe_insert("rotation_euler", frame=f)
    luz((-2.5, -3.6, 3.6), (.3, 0, .7), 300, (1, .88, .72), (.5, 3)); luz((X + .6, -3.4, 3.0), (X, -.9, 1.6), 70, (1, .93, .82), (.8, .8)); luz((3.5, 1.5, 3.6), (0, 0, .7), 150, (.68, .82, 1), (.6, 3)); luz((-1, 2.6, 4.2), (0, .5, 0), 190, (1, .8, .58), (3, .5)); mundo((.4, .36, .34), .16)

# ---------- el GTA y sus tres letras
def letras(T):
    n = T["cuadros"]; pi = mat("piso", (.05, .045, .045), 0, .22, Coat_Weight=.3); plano(-30, 30, -30, 30, 0, pi); bl = mat("placa", (.62, .60, .55), 0, .4); ro = luminoso("roja", (.75, .03, .02), .2)
    caja(-5.4, 5.4, 2.3, 2.9, 0, .86, mat("base", (.16, .02, .018), 0, .5))
    for k, c in enumerate("GTA"): o = texto(c, (-3.0 + 3.0 * k, 2.6, 2.35), 3.7, ro if k == 2 else bl, grosor=.16)
    s_ = ro.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]; f = T.get("prende", 60); clave(s_, ((-1, .06), (f, .06), (f + 14, 2.6), (n + 2, 2.6))); l = luz((3.0, 1.6, 1.6), (1.2, -.6, .5), 0, (1, .08, .05), (2, 2)).data; [(setattr(l, "energy", e), l.keyframe_insert("energy", frame=q)) for q, e in ((-1, 0), (f, 0), (f + 14, 60))]
    giulia((T.get("x", .3), -.4, 0), T.get("giro", 32), pintura=pinta("rojo"), num=T.get("num")); luz((-4.2, -3.8, 4.2), (0, 0, .7), 520, (1, .92, .82), (1.0, 4)); luz((4.5, -2.5, 4.0), (0, 0, .7), 230, (.75, .86, 1), (.7, 4)); luz((0, 1.4, 5), (0, -.2, .8), 330, (1, .95, .88), (5, .6)); luz((0, -1.5, 5.5), (0, 2.6, 1.6), 260, (1, .93, .85), (7, 1)); caja(-30, 30, 9, 9.2, 0, 12, mat("fondo", (.10, .018, .016), 0, .9)); mundo((.3, .25, .25), .12)

# ---------- quinientos GTA formados
def quinientos(T):
    pi = mat("patio", (.30, .29, .27), 0, .8); tex(pi, ES + "/asfalto.jpg", tinte=(.95, .92, .86)); tex(pi, ES + "/asfalto-normal.jpg", nc=True); plano(-160, 160, -160, 220, 0, pi, .22); es = bpy.context.scene; co = {}
    for c in ("rojo", "blanco"):
        an = set(bpy.data.objects); giulia((0, 0, 0), 0, pintura=pinta(c)); q = bpy.data.collections.new(c); bpy.context.view_layer.update()
        for o in [o for o in bpy.data.objects if o not in an]: q.objects.link(o); es.collection.objects.unlink(o)
        co[c] = q
    random.seed(500); k = 0
    for j in range(25):
        for i in range(20): o = vacio(((i - 9.5) * 2.75, j * 5.2, 0)); o.instance_type = "COLLECTION"; o.instance_collection = co["blanco" if random.random() < .16 and (i, j) not in ((9, 0), (10, 0)) else "rojo"]; k += 1
    print("GTA formados:", k); ra = mat("raya", (.7, .68, .6), 0, .7); [plano(-29, 29, j * 5.2 + 2.55, j * 5.2 + 2.65, .004, ra) for j in range(-1, 25)]; mu = ruido_mat("fabrica", (.45, .40, .32), (.55, .50, .41), .5, rel=.05); caja(-70, 70, 150, 165, 0, 11, mu); [caja(x - 1.6, x + 1.6, 149.9, 150, 3, 9, mat("vano", (.10, .14, .17), 0, .1)) for x in range(-68, 70, 5)]; [malla("sierra", [(x, 150, 11), (x + 10, 150, 11), (x + 10, 150, 16), (x, 165, 11), (x + 10, 165, 11), (x + 10, 165, 16)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], mu) for x in range(-70, 70, 10)]; ar = arbol_base(); [copia(ar, (x, y, e * .75), (e, e, e * .9), random.uniform(0, 6)) for x, y in [(sx * random.uniform(78, 120), y + random.uniform(-3, 3)) for sx in (-1, 1) for y in range(-60, 230, 5)] + [(x + random.uniform(-3, 3), random.uniform(178, 215)) for x in range(-130, 131, 5)] for e in (random.uniform(5, 9),)]; [caja(s_ * 74 - .1, s_ * 74 + .1, -80, 165, 0, 2.2, mu) for s_ in (-1, 1)]; cielo_real(T.get("sol", 34), T.get("sol_giro", 235), .11)

# ---------- pistas y carreteras
def arbol_base():
    ho = ruido_mat("hoja", (.025, .055, .014), (.06, .11, .03), 6., rel=.6); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=(0, 0, -60)); co = bpy.context.object; co.data.materials.append(ho); d = bpy.data.textures.new("c", "CLOUDS"); d.noise_scale = .35; mo = co.modifiers.new("d", "DISPLACE"); mo.texture = d; mo.strength = .9; d2 = bpy.data.textures.new("c2", "CLOUDS"); d2.noise_scale = .08; m2 = co.modifiers.new("d2", "DISPLACE"); m2.texture = d2; m2.strength = .32; [bpy.ops.object.modifier_apply(modifier=z) for z in ("d", "d2")]; [setattr(q, "use_smooth", True) for q in co.data.polygons]; return co
def copia(o, p, s=(1, 1, 1), r=0): q = bpy.data.objects.new(o.name, o.data); bpy.context.scene.collection.objects.link(q); q.location = p; q.scale = s; q.rotation_euler = (0, 0, r); return q
PEND = []
def coleccion(n, hace):  # algo que se repite muchas veces: se junta en una sola malla y luego solo se copia
    an = set(bpy.data.objects); hace(); bpy.context.view_layer.update(); nu = [o for o in bpy.data.objects if o not in an]; vs, fs, ms, mi, sm = [], [], [], [], []; dg = bpy.context.evaluated_depsgraph_get()
    for o in nu:
        if o.type not in ("MESH", "CURVE", "FONT"): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); b = len(vs); M_ = o.matrix_world; vs += [tuple(M_ @ v.co) for v in me.vertices]; sl = [q.material for q in e.material_slots] or [None]; k = []
        for m in sl:
            if m not in ms: ms.append(m)
            k.append(ms.index(m))
        for f in me.polygons: fs.append([b + q for q in f.vertices]); mi.append(k[min(f.material_index, len(k) - 1)]); sm.append(f.use_smooth)
        e.to_mesh_clear()
    m = bpy.data.meshes.new(n); m.from_pydata(vs, [], fs); [m.materials.append(q.original if q else None) for q in ms]; m.polygons.foreach_set("material_index", mi); m.polygons.foreach_set("use_smooth", sm); m.update(); [bpy.data.objects.remove(o) for o in nu]; return m
def grupo(n, hace): an = set(bpy.data.objects); hace(); q = bpy.data.collections.new(n); [(q.objects.link(o), bpy.context.scene.collection.objects.unlink(o)) for o in [o for o in bpy.data.objects if o not in an]]; return q
def repite(q, p, r=0, e=1): PEND.append((q, p, r, e))
def suelta():
    for q, p, r, e in PEND: g = isinstance(q, bpy.types.Collection); o = bpy.data.objects.new("rep", None if g else q); g and (setattr(o, "instance_type", "COLLECTION"), setattr(o, "instance_collection", q)); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (0, 0, r); o.scale = (e,) * 3
    print("copias:", len(PEND)); PEND.clear()
def persona(k, camisa, pant, piel=(.42, .24, .15), sombrero=None, brazo=0):
    def a():
        pi, ca, pa = mat("piel", piel, 0, .6), mat("camisa", camisa, 0, .85), mat("pantalon", pant, 0, .9); [cil(.075, .86, (s * .085, 0, .43), pa, v=10, r2=.095) for s in (-1, 1)]; o = cil(.155, .60, (0, 0, 1.13), ca, v=14, r2=.20); o.scale = (1.05, .62, 1); bola(.10, (0, 0, 1.44), ca, (2.0, 1.05, .55), 14, 8); cil(.05, .10, (0, 0, 1.50), pi, v=10); bola(.105, (0, 0, 1.64), pi, (.86, 1, 1.18), 14, 8); bola(.112, (0, .015, 1.675), mat("pelo", (.03, .018, .01) if k % 3 else (.22, .13, .05), 0, .7), (.9, 1, 1.02), 14, 8)
        for s in (-1, 1): al = brazo and s > 0; o = cil(.042, .58, (s * .235, -.05 if not al else -.16, 1.16 if not al else 1.52), ca if not al else pi, (math.radians(10 if not al else 38), math.radians(-7 * s), 0), v=10)
        if sombrero: cil(.20, .015, (0, 0, 1.73), mat("paja_s", sombrero, 0, .8), v=20); cil(.115, .10, (0, 0, 1.78), mat("paja_s2", sombrero, 0, .8), v=20, r2=.095)
    return coleccion(f"persona{k}", a)
def gente():
    c = [(.72, .70, .64), (.55, .05, .04), (.06, .14, .32), (.70, .48, .08), (.72, .70, .64), (.10, .24, .14), (.50, .56, .62), (.62, .30, .20)]; p = [(.16, .14, .10), (.04, .05, .10), (.30, .26, .18), (.05, .05, .05)]; return [persona(k, c[k], p[k % 4], (.42, .24, .15) if k % 4 else (.14, .07, .04), (.62, .52, .32) if k % 3 == 1 else None, k % 5 == 2) for k in range(8)]
def avion():
    al = mat("aluminio_a", (.62, .64, .66), .9, .32); fr = mat("franja", (.35, .03, .02), 0, .4); fu = _pieza([(0, 0), (.45, .25), (.95, 1.1), (1.2, 2.6), (1.25, 6), (1.2, 11), (.85, 15), (.35, 18.6), (0, 19)], al, 28); fu.rotation_euler = (math.radians(-84), 0, 0); fu.location = (0, 0, 2.6); ala = lambda vs, m: malla("ala", vs, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m)
    for s in (-1, 1):
        ala([(s * .9, 5, 2.0), (s * 14, 7.2, 3.1), (s * 14, 8.7, 3.1), (s * .9, 9.8, 2.0), (s * .9, 5, 2.35), (s * 14, 7.2, 3.2), (s * 14, 8.7, 3.2), (s * .9, 9.8, 2.35)], al); ala([(0, 16.6, 4.4), (s * 4, 17.4, 4.5), (s * 4, 18.4, 4.5), (0, 18.8, 4.4), (0, 16.6, 4.55), (s * 4, 17.4, 4.58), (s * 4, 18.4, 4.58), (0, 18.8, 4.55)], al)
        o = _pieza([(0, 0), (.42, .12), (.62, .6), (.62, 2.2), (.35, 4.2), (0, 4.6)], al, 24); o.rotation_euler = (math.radians(-90), 0, 0); o.location = (s * 3.4, 3.6, 2.35); [malla("helice", [(s * 3.4 + math.cos(t) * q - math.sin(t) * w, 3.55, 2.35 + math.sin(t) * q + math.cos(t) * w) for q, w in ((.1, -.07), (1.6, -.09), (1.6, .09), (.1, .07))], [(0, 1, 2, 3)], mat("helice", (.03, .03, .03), 0, .4)) for t in (.5, .5 + math.tau / 3, .5 + 2 * math.tau / 3)]; cil(.48, .34, (s * 3.4, 5, .48), mat("llanta_a", (.02, .02, .02), 0, .8), (0, math.pi / 2, 0)); cil(.07, 1.6, (s * 3.4, 5.1, 1.2), al)
    ala([(-.07, 15.6, 4.3), (.07, 15.6, 4.3), (.07, 19.2, 4.4), (-.07, 19.2, 4.4), (-.05, 17.6, 7.2), (.05, 17.6, 7.2), (.05, 19.2, 7.2), (-.05, 19.2, 7.2)], fr)
def ambiente(R_):  # lo que rodea la pista de Sebring: público, coches estacionados, puente, hangares, aviones y árboles
    ge = gente(); ca = [grupo("mini", lambda: otro("mini.glb", 3.05, (0, 0, 0), 0)), grupo("fiat", lambda: otro("fiat500.glb", 2.97, (0, 0, 0), 0))] + [grupo(t + c, lambda: giulia((0, 0, 0), 0, pintura=pinta(c)) if t == "giulia" else acompana(t, (0, 0, 0), 0, c)) for t, c in (("mustang", "azul"), ("mustang", "plata"), ("mustang", "rojo"), ("sedan", "blanco"), ("sedan", "verde"), ("sedan", "gris"), ("giulia", "gris"))]
    ma = mat("poste", (.62, .60, .54), 0, .7); [(caja(s * 12.3 - .04, s * 12.3 + .04, y - .04, y + .04, 0, 1.05, ma)) for s in (-1, 1) for y in range(-420, 170, 3)]; [caja(s * 12.3 - .02, s * 12.3 + .02, -420, 168, z, z + .09, ma) for s in (-1, 1) for z in (.5, .94)]
    y = -420
    while y < 168:
        for s in (-1, 1):
            for x0 in (12.9, 13.7, 14.6):
                if R_.random() < (.80 if x0 < 13 else .55): repite(R_.choice(ge), (s * (x0 + R_.uniform(-.2, .2)), y + R_.uniform(-.25, .25), 0), (math.pi / 2 if s < 0 else -math.pi / 2) + R_.uniform(-.7, .7), R_.uniform(.93, 1.06))
        y += .85
    for y in range(-416, 168, 3): [repite(R_.choice(ca), (s * x + R_.uniform(-.3, .3), y + R_.uniform(-.2, .2), 0), math.pi / 2 * s * (1 if fila % 2 else -1) + R_.uniform(-.05, .05)) for s in (-1, 1) for fila, x in enumerate((18.5, 25, 34)) if R_.random() < .86 and not (s > 0 and x < 26)]
    co = [mat("anuncio", c, 0, .6) for c in ((.50, .03, .02), (.66, .63, .55), (.03, .10, .26), (.62, .42, .04))]; bl, ne = mat("letra_b", (.75, .72, .65), 0, .6), mat("letra_n", (.03, .03, .03), 0, .6); nom = ["SEBRING", "FLORIDA", "1966", "TRANS-AM"]
    for k, y in enumerate(range(-412, 165, 12)):
        for s in (-1, 1): m = (k + (s > 0)) % 4; caja(s * 12.2 - .03, s * 12.2 + .03, y - 2.4, y + 2.4, .08, .92, co[m]); texto(nom[m], (s * 12.15, y, .5), .62, ne if m in (1, 3) else bl, (math.pi / 2, 0, -s * math.pi / 2), .002)
    for y in (-330, -190, -62, 46, 128):
        rj = mat("puente", (.52, .04, .03), 0, .5); [caja(s * 11.7 - .3, s * 11.7 + .3, y - .8, y + .8, 0, 5.2, mat("andamio", (.5, .5, .48), .4, .5)) for s in (-1, 1)]; caja(-12.4, 12.4, y - 1, y + 1, 5.0, 5.2, ma); caja(-12.4, 12.4, y - 1.06, y - .98, 5.2, 6.7, rj); caja(-12.4, 12.4, y + .98, y + 1.06, 5.2, 6.7, rj); texto("SEBRING  INTERNATIONAL  RACEWAY", (0, y - 1.09, 5.95), .95, bl, grosor=.01); [repite(R_.choice(ge), (x, y + R_.uniform(-.4, .4), 5.2), R_.choice((0, math.pi))) for x in range(-11, 12, 2)]
    te = [mat("carpa", c, 0, .8) for c in ((.70, .67, .58), (.55, .05, .04), (.72, .52, .10))]
    for k, y in enumerate(range(-400, 160, 27)): x = -46 - (k % 2) * 7; cil(6.2, 3.0, (x, y, 4.2), te[k % 3], v=4, r2=.15); [cil(.05, 2.8, (x + a_ * 4.1, y + b_ * 4.1, 1.4), ma, v=8) for a_ in (-1, 0, 1) for b_ in (-1, 0, 1) if a_ or b_]
    ha = ruido_mat("hangar", (.42, .43, .42), (.55, .55, .52), .4, rel=.1); os_ = mat("puerta", (.05, .055, .06), 0, .6)
    for y in range(-400, 170, 62): K = 24; malla("hangar", [(-92 - 17 * math.cos(math.pi * j / K) * 1., yy, 11 * math.sin(math.pi * j / K)) for yy in (y, y + 40) for j in range(K + 1)], [(j, j + 1, K + 2 + j, K + 1 + j) for j in range(K)] + [tuple(range(K, -1, -1)), tuple(range(K + 1, 2 * K + 2))], ha); caja(-74.8, -74.6, y + 8, y + 32, 0, 1.2, os_)
    av = coleccion("avion", avion); [repite(av, (54 + (k % 2) * 16, y, 0), math.radians(-62 + 9 * (k % 3))) for k, y in enumerate(range(-400, 170, 38))]; ar = arbol_base()
    for y in range(-520, 240, 6): [copia(ar, (s * R_.uniform(118, 160), y + R_.uniform(-3, 3), e * .75), (e, e, e * .85), R_.uniform(0, 6)) for s in (-1, 1) for e in (R_.uniform(5, 9),)]
    [copia(ar, (x, y0 + R_.uniform(-6, 6), e * .75), (e, e, e * .85), R_.uniform(0, 6)) for y0 in (-560, 300) for x in range(-150, 151, 6) for e in (R_.uniform(6, 10),)]; go = mat("goma", (.10, .095, .085), 0, .8); [plano(x - .11, x + .11, a_, a_ + l_, .0035, go) for x, a_, l_ in [(R_.uniform(-6, 6), R_.uniform(-400, 120), R_.uniform(18, 60)) for _ in range(46)]]
    for k, y in enumerate(range(-405, 165, 15)): s = 1 if k % 2 else -1; cil(.04, 7, (s * 16.4, y, 3.5), ma, v=8); malla("bandera", [(s * 16.4 + u * 1.7, y + .16 * math.sin(u * 7 + k), 6.9 - w * 1.05 - .12 * u) for u in [q / 8 for q in range(9)] for w in (0, 1)], [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(8)], co[k % 4])
def bandera(n, x, y):  # el juez de meta, agitando la bandera a cuadros
    repite(persona(9, (.72, .70, .64), (.70, .68, .62), sombrero=(.62, .52, .32)), (x, y, 0), math.pi); hombro = vacio((x + .22, y + .05, 1.42)); br = cil(.045, .62, (0, 0, .30), mat("camisa_j", (.72, .70, .64), 0, .85), v=12); pa = cil(.012, 1.25, (0, 0, 1.05), mat("asta", (.45, .30, .15), 0, .5), v=8); bl, ne = mat("bl_b", (.80, .78, .72), 0, .8), mat("ne_b", (.015, .015, .015), 0, .8); W_, H_, K = 1.15, .85, 24
    te = malla("bandera", [(W_ * i / K, 0, .80 + H_ * j / 18) for j in range(19) for i in range(K + 1)], [((K + 1) * j + i, (K + 1) * j + i + 1, (K + 1) * (j + 1) + i + 1, (K + 1) * (j + 1) + i) for j in range(18) for i in range(K)], bl); te.data.materials.append(ne); [setattr(p, "material_index", ((p.index % K) // 3 + (p.index // K) // 3) % 2) or setattr(p, "use_smooth", True) for p in te.data.polygons]; te.shape_key_add(name="base"); F_ = 8  # la tela ondea con ocho posturas que se mezclan en ciclo
    for q in range(F_):
        k = te.shape_key_add(name=f"o{q}")
        for v_ in te.data.vertices: u = v_.co.x / W_; k.data[v_.index].co = (v_.co.x * (1 - .10 * u), .17 * u ** .8 * math.sin(u * 7.5 - math.tau * q / F_ + v_.co.z * 1.1), v_.co.z - .16 * u * u + .05 * u * math.sin(u * 5 - math.tau * q / F_))
        for f in range(-2, n + 3): d = abs(((f / 2.2 - q) + F_ / 2) % F_ - F_ / 2); k.value = max(0, 1 - d); k.keyframe_insert("value", frame=f)
    for o in (br, pa, te): o.parent = hombro
    for f in range(-2, n + 3): hombro.rotation_euler = (math.radians(-14 + 9 * math.sin(f * .42)), math.radians(8 + 34 * math.sin(f * .21)), 0); hombro.keyframe_insert("rotation_euler", frame=f)
def aerodromo(T):  # Sebring: las pistas de concreto de un aeródromo, plano y con pacas de paja
    n = T["cuadros"]; v = T.get("v", 1.25); random.seed(12); cc = mat("concreto", (.46, .44, .39), 0, .85); tex(cc, ES + "/asfalto.jpg", tinte=(1.35, 1.28, 1.12)); tex(cc, ES + "/asfalto-normal.jpg", nc=True); plano(-9, 9, -420, 160, 0, cc, .2); ju = mat("junta", (.05, .045, .04), 0, .9); [caja(-9, 9, y - .02, y + .02, 0, .003, ju) for y in range(-420, 160, 6)]; [caja(x - .02, x + .02, -420, 160, 0, .003, ju) for x in (-4.5, 0, 4.5)]
    pa = mat("pasto", (.1, .12, .05), 0, .95); tex(pa, ES + "/pasto.jpg", tinte=(1.15, .98, .62)); plano(-400, -9, -900, 400, -.02, pa, .25); plano(9, 400, -900, 400, -.02, pa, .25); pj = ruido_mat("paja", (.42, .29, .10), (.60, .44, .18), 14., rel=.6); paca = caja(-.5, .5, -.24, .24, 0, .42, pj); paca.location.z = -20
    for y in range(-400, 150, 2):
        for s in (-1, 1): (y // 14) % 3 != 1 and copia(paca, (s * 11 + random.uniform(-.1, .1), y, 0), r=math.pi / 2 + random.uniform(-.12, .12)); (y // 14) % 3 == 0 and copia(paca, (s * 11, y + .4, .42), r=math.pi / 2 + random.uniform(-.1, .1))
    ba = [mat("barril", c, 0, .5) for c in ((.45, .03, .02), (.65, .62, .55))]; [cil(.29, .88, (s * 9.8, y, .44), ba[(y // 40) % 2]) for y in range(-400, 150, 40) for s in (-1, 1)]; po = mat("tronco", (.16, .12, .08), 0, .9); pl = mat("palma", (.05, .09, .03), 0, .8)
    for y in range(-420, 170, 34):
        for s in (-1, 1):
            x = s * random.uniform(38, 80); yy = y + random.uniform(-9, 9); h = random.uniform(8, 12); cil(.20, h, (x, yy, h / 2), po, r2=.12, v=12)
            for k in range(15): t = math.tau * k / 15 + random.random() * .3; L_ = random.uniform(3.0, 4.0); malla("hoja", [(x + math.cos(t) * L_ * u - math.sin(t) * w * .32 * math.sin(math.pi * min(1, u + .08)), yy + math.sin(t) * L_ * u + math.cos(t) * w * .32 * math.sin(math.pi * min(1, u + .08)), h + .9 * math.sin(u * 2.2) - 1.7 * u * u) for u in [q / 7 for q in range(8)] for w in (-1, 0, 1)], [(3 * q + e, 3 * q + e + 1, 3 * q + e + 4, 3 * q + e + 3) for q in range(7) for e in (0, 1)], pl)
    ma = mat("madera", (.36, .30, .22), 0, .85); lon = [mat("lona", c, 0, .8) for c in ((.55, .05, .04), (.70, .68, .60), (.05, .13, .30))]
    for y in range(-380, 140, 60): x = 19; [caja(x + j * .8, x + j * .8 + .75, y, y + 22, .5 + j * .45, .56 + j * .45, ma) for j in range(7)]; [caja(x + j * .8 + .1, x + j * .8 + .4, y + e * .55, y + e * .55 + .36, .56 + j * .45, 1.25 + j * .45, random.choice(lon)) for j in range(7) for e in range(40) if random.random() < .72]; caja(x - .2, x + 6, y, y + 22, 5.0, 5.06, lon[1]); [caja(x + a_, x + a_ + .08, y + b_, y + b_ + .08, 0, 5, ma) for a_ in (-.2, 5.9) for b_ in (0, 11, 21.9)]
    if T.get("meta") is not None: y0 = T["meta"]; bl, ne = mat("bl", (.72, .7, .64), 0, .7), mat("ne", (.02, .02, .02), 0, .7); [plano(-9 + i * .6, -8.4 + i * .6, y0 + j * .6, y0 + .6 + j * .6, .006, bl if (i + j) % 2 else ne) for i in range(30) for j in range(3)]
    A = pone(T, n, v, T["autos"]); ambiente(random.Random(66)); T.get("bandera") and bandera(n, *T["bandera"]); suelta()
    cielo_real(T.get("sol", 38), T.get("sol_giro", 215), .11, T.get("fuerza", 1)); return 0 if T.get("fija") else v
def curva(T):  # una curva de verdad: el coche gira, se recarga hacia afuera y la rueda de adentro queda en el aire
    n = T["cuadros"]; v, R = T.get("v", .6), T.get("radio", 42); random.seed(4); ce = Vector((R, 0, 0)); K = 360
    def aro(r0, r1, z, m, k=.2, cu=None, f0=0, f1=math.tau): o = malla("aro", [(R - r * math.cos(f0 + (f1 - f0) * j / K), -r * math.sin(f0 + (f1 - f0) * j / K), z) for j in range(K + 1) for r in (r0, r1)], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(K)], m); u = o.data.uv_layers.new(); [setattr(u.data[l.index], "uv", (o.data.vertices[l.vertex_index].co.x * k, o.data.vertices[l.vertex_index].co.y * k)) for l in o.data.loops]; return o
    asf = mat("asfalto", (.2, .2, .2), 0, .78); tex(asf, ES + "/asfalto.jpg", tinte=(.72, .70, .66)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); pa = mat("pasto", (.1, .14, .05), 0, .95); tex(pa, ES + "/pasto.jpg", tinte=(.95, .95, .55)); plano(-400, 480, -440, 440, -.03, pa, .25); aro(R - 5, R + 5.5, 0, asf); bl = mat("linea", (.68, .66, .60), 0, .7); aro(R + 5.0, R + 5.15, .004, bl); goma = mat("goma", (.045, .043, .04), 0, .7); [aro(R + d, R + d + .17, .003, goma, f0=f0, f1=f0 + 1.1) for d, f0 in ((.55, .1), (.62, 2.2), (-.8, .9), (1.35, 1.5), (.58, 3.4))]
    pn = [mat("piano", c, 0, .55) for c in ((.50, .03, .02), (.70, .68, .62))]; [aro(R - 5.7, R - 5.0, .035, pn[j % 2], f0=math.tau * j / 150, f1=math.tau * (j + 1) / 150) for j in range(0)]
    L_ = 150; o = malla("piano", [(R - r * math.cos(math.tau * j / L_), -r * math.sin(math.tau * j / L_), z) for j in range(L_) for r, z in ((R - 5.75, .07), (R - 5.0, .004))], [(2 * j, 2 * j + 1, (2 * j + 3) % (2 * L_), (2 * j + 2) % (2 * L_)) for j in range(L_)], pn[0]); o.data.materials.append(pn[1]); [setattr(p, "material_index", p.index % 2) for p in o.data.polygons]
    pj = ruido_mat("paja", (.42, .29, .10), (.60, .44, .18), 14., rel=.6); paca = caja(-.24, .24, -.5, .5, 0, .42, pj); paca.location.z = -20; m_ = int(math.tau * (R + 8) / 1.08); [copia(paca, (R - (R + 8) * math.cos(t), -(R + 8) * math.sin(t), z), r=t + random.uniform(-.06, .06)) for j in range(m_) for z in ((0, .42) if (j // 9) % 2 else (0,)) for t in [math.tau * j / m_]]; ar = arbol_base()
    for j in range(80): t = math.tau * j / 80 + random.uniform(-.03, .03); r = R + random.uniform(26, 44); e = random.uniform(4.5, 7.5); copia(ar, (R - r * math.cos(t), -r * math.sin(t), e * .8), (e * .7, e * .7, e * .85), random.uniform(0, 6))
    for j in range(16): t = math.tau * j / 16; r = random.uniform(2, R - 26); e = random.uniform(2.5, 4); copia(ar, (R - r * math.cos(t), -r * math.sin(t), e * .8), (e * .8, e * .8, e * .85), random.uniform(0, 6))
    r_ = .316; ph = lambda f, x, y: (v * f - y) / R; donde = lambda f, x, y: Matrix.Translation((R - (R - x) * math.cos(ph(f, x, y)), -(R - x) * math.sin(ph(f, x, y)), 0)) @ Matrix.Rotation(ph(f, x, y), 4, "Z")
    for t_, x, y, c, num, *ex in T["autos"]:
        b, ru = giulia((0, 0, 0), 0, pintura=pinta(c), num=num) if t_ == "giulia" else acompana(t_, (0, 0, 0), 0, c); b.rotation_mode = "QUATERNION"; cual = (ex[0].get("rueda") if ex else None); bpy.context.view_layer.update(); al = math.radians(T.get("ladeo", 3.) if cual else 1.6); ca = math.radians({"adelante": 1.3, "atras": -.9, None: 0}[cual]); lo = {o: Vector(o.location) for o in ru}
        for f in range(-2, n + 3, 1):
            tb = math.sin(f * .31) * .0022 + math.sin(f * .83 + 1) * .0012; Rm = Matrix.Rotation(al + tb, 4, "Y").inverted() @ Matrix.Rotation(ca + tb * .5, 4, "X"); z0 = .015; M_ = donde(f, x, y) @ Matrix.Translation((0, 0, z0)) @ Rm; b.location = M_.to_translation(); b.rotation_quaternion = M_.to_quaternion(); b.keyframe_insert("location", frame=f); b.keyframe_insert("rotation_quaternion", frame=f)
            for o, c_ in lo.items():
                w = Rm @ c_; aire = cual and c_.x > 0 and ((c_.y > 0) == (cual == "atras")); w.z = r_ - z0 + (T.get("aire", .12) + tb * 6 if aire else 0); o.location = Rm.inverted() @ w; o.keyframe_insert("location", frame=f); o.rotation_euler = ((v * f / r_) * (1.7 if aire and cual == "atras" else 1), 0, math.radians(T.get("volante", 9)) if c_.y < 0 else 0); o.keyframe_insert("rotation_euler", frame=f)
    cielo_real(T.get("sol", 34), T.get("sol_giro", 215), .11); g = T.get("sigue", .5); return lambda i: Matrix.Translation(donde(i, 0, 0).to_translation()) @ Matrix.Rotation(ph(i, 0, 0) * g, 4, "Z")  # la cámara acompaña, pero gira menos que el coche
def costa(T):  # carretera junto al mar: de día, al atardecer o de noche
    n = T["cuadros"]; v = T.get("v", 1.35); random.seed(21); asf = mat("asfalto", (.2, .2, .2), 0, .75); tex(asf, ES + "/asfalto.jpg", tinte=(.42, .41, .40)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-4, 4, -520, 200, 0, asf, .3); ra = mat("raya", (.66, .64, .56), 0, .7); [plano(x - .06, x + .06, -520, 200, .004, ra) for x in (-3.6, 3.6)]; [plano(-.06, .06, y, y + 3, .004, ra) for y in range(-520, 200, 8)]
    ro = ruido_mat("roca", (.17, .12, .075), (.36, .28, .19), .35, rel=1., det=14); ti = ruido_mat("tierra", (.20, .16, .08), (.12, .14, .045), .5, rel=.6); pie = ruido_mat("piedra", (.42, .37, .29), (.55, .50, .40), 1.2, rel=.4)
    def h(x, y): q = sum(a_ * math.sin(x * f1 + y * f2 + p) for a_, f1, f2, p in ((1.0, .11, .05, 0), (.7, .23, -.09, 1.3), (.45, .41, .17, 2.1), (.30, .83, .37, .5), (.18, 1.7, -.71, 1.1))); d = x - 4.4; return max(0, d * 1.15 if d < 7 else 8 + (d - 7) * .52) * (1 + .22 * q) + .35 * q * min(1, d)
    xs = [4.4 + .55 * i for i in range(20)] + [16 + 3 * i for i in range(34)]; ys = [-520 + 1.5 * j for j in range(481)]; w = len(xs); o = malla("ladera", [(x, y, h(x, y) if i else 0) for y in ys for i, x in enumerate(xs)], [(w * j + i, w * j + i + 1, w * (j + 1) + i + 1, w * (j + 1) + i) for j in range(len(ys) - 1) for i in range(w - 1)], ro); o.data.materials.append(ti); [setattr(p, "material_index", int(p.center.x > 13)) or setattr(p, "use_smooth", True) for p in o.data.polygons]
    ag = mat("mar", (.010, .055, .085), 0, .08, IOR=1.33); N, L = ag.node_tree.nodes, ag.node_tree.links; no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .35; no.inputs["Detail"].default_value = 9; co = N.new("ShaderNodeTexCoord"); L.new(co.outputs["Object"], no.inputs[0]); bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .55; bu.inputs["Distance"].default_value = .8; L.new(no.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], N["Principled BSDF"].inputs["Normal"]); plano(-9000, -4.5, -9000, 9000, -22, ag); caja(-4.75, -4.4, -520, 200, -9, 0, pie); [caja(-4.75, -4.42, y, y + 2.6, 0, .62, pie) for y in range(-520, 200, 4)]; caja(-4.7, -4.5, -520, 200, 0, .22, pie); ma = arbol_base()
    for y in range(-520, 200, 6): x = random.uniform(11, 42); yy = y + random.uniform(-3, 3); e = random.uniform(.8, 1.9); copia(ma, (x, yy, h(x, yy) + e * .5), (e * 1.2, e * 1.2, e), random.uniform(0, 6))
    for y in range(-500, 200, 26): x = random.uniform(12, 30); yy = y + random.uniform(-6, 6); z = h(x, yy); a_ = random.uniform(6, 9); cil(.16, a_, (x, yy, z + a_ / 2), mat("tronco", (.13, .08, .05), 0, .9), v=10, r2=.1); copia(ma, (x, yy, z + a_), (3.4, 3.4, 1.0), random.uniform(0, 6))
    noc = T.get("noche"); A = pone(T, n, v, T["autos"])
    if T.get("camara"): cx, cy, cz = T["camara"]; b = camara_prensa((cx, cy, cz), (cx + 2.5, cy + 10, cz), 0)
    if noc: mundo((.03, .055, .14), .9); s = bpy.data.lights.new("luna", "SUN"); s.energy = 1.1; s.color = (.55, .68, 1); s.angle = .02; q = bpy.data.objects.new("luna", s); q.rotation_euler = (math.radians(48), 0, math.radians(-28)); bpy.context.scene.collection.objects.link(q)
    else: cielo_real(T.get("sol", 30), T.get("sol_giro", 250), .10, T.get("fuerza", 1.1))
    return 0 if T.get("fija") else v
def peralte(T):  # la curva inclinada de Monza
    n = T["cuadros"]; v = T.get("v", 1.5); g = math.radians(T.get("grados", 27)); b = vacio(); b.rotation_euler = (0, g, 0); cc = mat("concreto", (.4, .4, .38), 0, .85); tex(cc, ES + "/asfalto.jpg", tinte=(1.15, 1.12, 1.02)); tex(cc, ES + "/asfalto-normal.jpg", nc=True); ob = [plano(-7, 7, -420, 160, 0, cc, .22)]; ju = mat("junta", (.06, .055, .05), 0, .9); ob += [caja(-7, 7, y - .025, y + .025, 0, .003, ju) for y in range(-420, 160, 5)] + [caja(x - .02, x + .02, -420, 160, 0, .003, ju) for x in (-3.5, 0, 3.5)] + [plano(5.2, 5.4, -420, 160, .004, mat("amarilla", (.62, .42, .03), 0, .7))]; gu = mat("guia", (.55, .56, .57), .8, .45); ob += [caja(-6.9, -6.84, -420, 160, z, z + .2, gu) for z in (.35, .65)] + [caja(-6.95, -6.85, y - .05, y + .05, 0, .9, gu) for y in range(-420, 160, 4)]; [setattr(o, "parent", b) for o in ob]
    A = pone(T, n, v, T["autos"]); [setattr(q[0], "parent", b) for q in A]; pa = mat("pasto", (.1, .14, .05), 0, .95); tex(pa, ES + "/pasto.jpg", tinte=(.8, .85, .5)); z = -7 * math.sin(g) - .1; x0 = 7 * math.cos(g); plano(x0, 300, -900, 400, z, pa, .25); plano(-300, 300, -900, 400, z - .3, pa, .25); ar = arbol_base(); random.seed(6)
    for y in range(-440, 170, 7): x = x0 + random.uniform(22, 40); e = random.uniform(5, 8); copia(ar, (x, y + random.uniform(-3, 3), z + e * .8), (e * .6, e * .6, e * .8), random.uniform(0, 6))
    cielo_real(T.get("sol", 36), T.get("sol_giro", 160), .11); return 0 if T.get("fija") else v

# ---------- el eje trasero y el slittone, a través de la carrocería
def eje(T):
    n = T["cuadros"]; g = bpy.data.materials.new("cristal"); g.use_nodes = True; N, L = g.node_tree.nodes, g.node_tree.links; N.clear(); s = N.new("ShaderNodeOutputMaterial"); tr = N.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.97, .95, .95, 1); gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .18; gl.inputs[0].default_value = (.9, .16, .12, 1); mx = N.new("ShaderNodeMixShader"); f = N.new("ShaderNodeLayerWeight"); f.inputs[0].default_value = .28; L.new(f.outputs["Facing"], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], s.inputs[0]); b, ru = giulia((0, 0, 0), 0, pintura=g); ca = U.CUERPO
    for o in b.children:
        if o not in ru: [o.data.materials.__setitem__(i, g) for i in range(len(o.data.materials))]
    yr = max(o.location.y for o in ru); al, ac, os_, br, cr = _metales(); z = .316; no = lambda p0, p1, r, m, r2=None: (lambda a_, c_: (lambda o: (setattr(o, "rotation_euler", (c_ - a_).to_track_quat("Z", "Y").to_euler()), o)[1])(cil(r, (c_ - a_).length, (a_ + c_) / 2, m, r2=r2)))(Vector(p0), Vector(p1))
    P = [no((-.62, yr, z), (.62, yr, z), .042, os_), bola(.135, (0, yr, z), al, (1, .95, 1)), no((0, yr - .10, z), (0, yr - .34, z + .01), .075, al, .045), no((0, yr - .34, z + .01), (0, yr - 1.7, z + .06), .032, ac)] + [cil(.155, .05, (s_ * .56, yr, z), ac, (0, math.pi / 2, 0)) for s_ in (-1, 1)] + [no((s_ * .46, yr, z - .03), (s_ * .46, yr - .72, z + .04), .024, os_) for s_ in (-1, 1)]; ro = luminoso("pieza", (1, .24, .03), T.get("brillo", 1.3))
    for s_ in (-1, 1): K = 6; malla("resorte", [(s_ * .40 + (.055 + .009 * math.cos(q)) * math.cos(K * math.tau * j / 160), yr - .02 + (.055 + .009 * math.cos(q)) * math.sin(K * math.tau * j / 160), z + .05 + .24 * j / 160 + .009 * math.sin(q)) for j in range(161) for q in [math.tau * c_ / 8 for c_ in range(8)]], [(8 * j + c_, 8 * j + (c_ + 1) % 8, 8 * j + 8 + (c_ + 1) % 8, 8 * j + 8 + c_) for j in range(160) for c_ in range(8)], br); no((s_ * .50, yr + .10, z), (s_ * .47, yr + .06, z + .42), .022, al)
    [liso(caja(s_ * .055 - .012, s_ * .055 + .012, yr + .20, yr + .27, .17, .52, ro)) for s_ in (-1, 1)]; liso(caja(-.09, .09, yr + .20, yr + .27, .51, .54, ro)); no((0, yr + .10, z - .05), (0, yr + .235, z - .06), .022, ro); q = liso(caja(-.04, .04, -.035, .035, -.05, .05, U.cromo), 3)
    for f_ in range(-2, n + 3): q.location = (0, yr + .235, .27 + .055 * math.sin(f_ * .11)); q.keyframe_insert("location", frame=f_)
    pi = mat("piso", (.045, .042, .042), 0, .3); plano(-20, 20, -20, 20, 0, pi); luz((-3, 2.5, 3.4), (0, yr, .3), 210, (1, .9, .78), (.5, 3)); luz((3.4, 3.2, 2.4), (0, yr, .3), 130, (.7, .83, 1), (.5, 3)); luz((0, -1, 4.4), (0, 0, .4), 220, (1, .93, .88), (1.2, 5)); mundo((.3, .26, .26), .15)

# ---------- la radio de los carabineros
def radio(T):
    n = T["cuadros"]; random.seed(2); mad = ruido_mat("madera", (.075, .030, .012), (.17, .075, .032), 3., .35, .05); caja(-2, 2, -1, .7, -.05, 0, mad); g = mat("gris", (.115, .13, .105), .3, .42, Coat_Weight=.3); ne = mat("baquelita", (.015, .015, .015), 0, .25, Coat_Weight=.6); liso(caja(-.30, .30, -.02, .28, .02, .30, g), 4); caja(-.285, .285, -.026, -.02, .035, .285, mat("frente", (.07, .08, .065), .4, .4)); [cil(.018, .02, (x, y, .01), ne) for x in (-.26, .26) for y in (.02, .24)]
    for i in range(13): caja(-.26, -.04, -.031, -.026, .062 + i * .0165, .070 + i * .0165, mat("rejilla", (.40, .40, .37), .9, .35))
    di = luminoso("dial", (1, .62, .22), 1.5); caja(.00, .265, -.029, -.026, .185, .265, di); [caja(.012 + k * .0121, .0132 + k * .0121, -.0305, -.029, .205, .222 + .012 * (k % 5 == 0), ne) for k in range(21)]; [texto(t, (.025 + .055 * k, -.0305, .248), .017, ne, grosor=.0002) for k, t in enumerate(("150", "155", "160", "165", "170"))]; ag = caja(-.0012, .0012, -.033, -.031, .188, .262, mat("aguja", (.6, .02, .01), 0, .4)); [(setattr(ag, "location", (x, 0, 0)), ag.keyframe_insert("location", frame=f)) for f, x in ((-2, .05), (int(n * .25), .06), (int(n * .55), .165), (n + 2, .160))]
    for x in (.05, .13, .21): cil(.026, .03, (x, -.04, .11), ne, (math.pi / 2, 0, 0)); caja(x - .0015, x + .0015, -.058, -.055, .112, .134, mat("blanco", (.7, .7, .65), 0, .5))
    lu = luminoso("piloto", (1, .05, .02), 6); bola(.008, (.255, -.03, .11), lu); s_ = lu.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]; [(setattr(s_, "default_value", 7 if (k % 2) ^ (random.random() < .25) else .8), s_.keyframe_insert("default_value", frame=k * 5)) for k in range(n // 5 + 2)]
    mi = [liso(caja(-.032, .032, -.05, .05, 0, .034, ne), 4)] + [caja(-.022, .022, -.038 + k * .008, -.034 + k * .008, .034, .0355, U.cromo) for k in range(6)]; b = vacio((.02, -.24, .002)); [setattr(o, "parent", b) for o in mi]; b.rotation_euler = (0, 0, math.radians(24)); K = 26; ruta = lambda t: Vector((.045 + .20 * t + .05 * math.sin(3 * t), -.185 + .02 * math.sin(math.pi * t) + .13 * t * t, .012 + .10 * t ** 3)); vs = []
    for j in range(781): t = j / 780; c = ruta(t); d = (ruta(min(1, t + .01)) - ruta(max(0, t - .01))).normalized(); l = d.cross(Vector((0, 0, 1))).normalized(); u = l.cross(d); q = K * math.tau * t; ce = c + (l * math.cos(q) + u * math.sin(q)) * .0095 + Vector((0, 0, .004)); e1 = (l * math.cos(q) + u * math.sin(q)); vs += [ce + (e1 * math.cos(w) + d * math.sin(w)) * .0028 for w in [math.tau * k / 6 for k in range(6)]]
    co = malla("cordon", vs, [(6 * j + k, 6 * j + (k + 1) % 6, 6 * j + 6 + (k + 1) % 6, 6 * j + 6 + k) for j in range(780) for k in range(6)], ne); [setattr(p, "use_smooth", True) for p in co.data.polygons]; pa = caja(-.62, -.36, -.34, .02, 0, .004, mat("papel", (.72, .66, .52), 0, .9)); pa.rotation_euler = (0, 0, math.radians(-7)); [setattr(caja(-.59, -.59 + random.uniform(.12, .20), -.05 - k * .028, -.048 - k * .028, .0042, .0046, mat("tinta", (.05, .06, .15), 0, .8)), "rotation_euler", (0, 0, math.radians(-7))) for k in range(8)]
    ta = _pieza([(0, .006), (.036, .006), (.040, .012), (.042, .085), (.038, .085), (.036, .016), (0, .014)], mat("taza", (.75, .73, .67), 0, .2, Coat_Weight=1.)); ta.location = (.47, -.08, 0); cil(.036, .002, (.47, -.08, .07), mat("cafe", (.02, .008, .003), 0, .05)); caja(-3, 3, .9, 1.0, -1, 2.5, ruido_mat("pared", (.17, .19, .15), (.21, .23, .18), 2., rel=.05))
    luz((.35, -.75, .75), (.05, 0, .12), 6, (1, .86, .68), (.3, .3)); luz((-.55, -.15, .62), (0, 0, .1), 7, (1, .74, .42), (.16, .16)); luz((.13, -.12, .24), (.05, -.3, 0), .35, (1, .6, .2), (.2, .06)); az = luz((1.5, -.9, 1.1), (0, .1, .15), 0, (.08, .26, 1), (.5, .7)).data
    for f in range(-2, n + 3, 1): az.energy = 34 * max(0, math.sin(f * math.tau / 26)) ** 6; az.keyframe_insert("energy", frame=f)
    mundo((.2, .22, .3), .07)

from miura import *  # los sets del Miura viven en su propio archivo
from replica import replica  # la foto real recreada en 3D
from fabrica import fabrica  # Sant'Agata, 1968
from alfa155 import *  # el 155: calle, DTM y Silverstone
