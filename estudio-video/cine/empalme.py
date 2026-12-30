"""Transición 3D -> foto real SOLO con la cámara: escenario 3D completo, coche rígido (ni se deforma ni se le mueven piezas) y la cámara llega al ángulo exacto de la foto.
   python cine/empalme.py episodios/giulia-empalmes.json SALIDA MODELOS ESCENARIOS --tomas goodwood [--cuadros 0,40] [--paso 2] [--muestras 64] [--esc 1] [--gpu]"""
import bpy, sys, json, math, os, random
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from utileria import *; import utileria as U
CAM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(a.guion)), "calcas/camaras.json")))
sm = lambda t: t * t * (3 - 2 * t)
S = lambda o: (bpy.context.scene.collection.objects.link(o), o)[1]
def ruido(m, c1, c2, esc=2., det=8, p0=.35, p1=.65, bulto=0.):
    N, L = m.node_tree.nodes, m.node_tree.links; co = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = esc; n.inputs["Detail"].default_value = det; r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = p0; r.color_ramp.elements[0].color = (*c1, 1); r.color_ramp.elements[1].position = p1; r.color_ramp.elements[1].color = (*c2, 1); L.new(co.outputs["Object"], n.inputs[0]); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], N["Principled BSDF"].inputs["Base Color"])
    if bulto: b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .8; b.inputs["Distance"].default_value = bulto; L.new(n.outputs[0], b.inputs["Height"]); L.new(b.outputs[0], N["Principled BSDF"].inputs["Normal"])
    return m
def arco(ro, s, d=0.): return Vector(((ro - 0) * (1 - math.cos(s / ro)) + d * math.cos(s / ro), ro * math.sin(s / ro) - d * math.sin(s / ro), 0)) # s: metros que faltan; d: a la izquierda del piloto (+x)
def rumbo(ro, s): return -s / ro  # giro en z del coche en ese punto
def cinta(pa, pb, z, m, k=.25):  # tira entre dos polilíneas
    n = len(pa); return malla("cinta", [(p[0], p[1], z) for p in pa] + [(p[0], p[1], z) for p in pb], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], m, lambda c: (c.x * k, c.y * k))
def suave(pts, n=160):  # curva suave por los puntos (Catmull-Rom)
    P = [Vector((*p, 0)) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        for j in range(n // (len(P) - 3)): t = j / (n // (len(P) - 3)); q0, q1, q2, q3 = P[i - 1:i + 3]; o.append(.5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (3 * q1 - q0 - 3 * q2 + q3) * t ** 3))
    return o + [P[-2]]
def orilla(c, d): return [c[i] + d * Vector((-(c[min(i + 1, len(c) - 1)] - c[max(i - 1, 0)]).y, (c[min(i + 1, len(c) - 1)] - c[max(i - 1, 0)]).x, 0)).normalized() for i in range(len(c))]
def arboles(sitios, sem=4, tono=(.035, .07, .02)):
    ho = ruido(mat("hoja", tono, 0, .95), tono, tuple(x * 2.2 for x in tono), 3); tr = mat("tronco", (.07, .05, .035), 0, .9); random.seed(sem); cs = []
    for v in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1); co = bpy.context.object; co.data.materials.append(ho)
        for q, (es, fu) in enumerate(((.45, .9), (.16, .4), (.05, .2))): d = bpy.data.textures.new("c", "CLOUDS"); d.noise_scale = es * (1 + .15 * v); mo = co.modifiers.new("d", "DISPLACE"); mo.texture = d; mo.strength = fu; bpy.ops.object.modifier_apply(modifier="d")
        co.location = (0, 0, -90 - v); cs.append(co)
    for x, y, h, *zb in sitios: zb = zb[0] if zb else 0; q = S(bpy.data.objects.new("arbol", random.choice(cs).data)); q.location = (x, y, zb + h * .5); q.scale = (h * random.uniform(.3, .45), h * random.uniform(.3, .45), h * .5); q.rotation_euler = (0, 0, random.uniform(0, 6)); caja(x - .15, x + .15, y - .15, y + .15, zb - 1, zb + h * .4, tr)
def gente(sitios, sem=2):
    random.seed(sem); ropa = [(.05, .06, .1), (.25, .22, .17), (.35, .05, .04), (.5, .48, .42), (.06, .13, .08), (.12, .2, .33), (.4, .3, .1), (.03, .03, .03)]; ms = []; pi = mat("piel", (.45, .28, .2), 0, .7)
    for c in ropa:
        o = []
        for r1, r2, d, z, mm in ((.13, .17, .8, .4, mat("pant", tuple(x * .5 for x in random.choice(ropa)), 0, .9)), (.2, .24, .62, 1.12, mat("ropa", c, 0, .9))): bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=r1, radius2=r2, depth=d, location=(0, 0, z)); q = bpy.context.object; q.scale = (1, .62, 1); q.data.materials.append(mm); o.append(q)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=.115, location=(0, 0, 1.6)); q = bpy.context.object; q.scale = (1, 1, 1.2); q.data.materials.append(pi); o.append(q)
        for q in o: q.select_set(True)
        bpy.context.view_layer.objects.active = o[0]; bpy.ops.object.join(); bpy.ops.object.shade_smooth(); q = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); q.select_set(False); q.location = (0, 0, -80); ms.append(q.data)
    for x, y, z, g in sitios: o = S(bpy.data.objects.new("persona", random.choice(ms))); o.location = (x, y, z); o.rotation_euler = (0, 0, g + random.uniform(-.5, .5)); e = random.uniform(.9, 1.06); o.scale = (e, e, e)
def cifra(txt, base, col, tam, rayo, nom="cifra"):  # letras pintadas: cada vértice se pega a la carrocería
    c = bpy.data.curves.new("n", "FONT"); c.body = txt; c.align_x = "CENTER"; c.align_y = "CENTER"; c.size = tam; c.font = bpy.data.fonts.load(MO + "/letrero.ttf", check_existing=True); c.offset = tam * .022; o = S(bpy.data.objects.new("n", c)); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); import bmesh; bm = bmesh.new(); bm.from_mesh(me)
    for _ in range(6): bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .03], cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); bien = True
    for v in me.vertices: q = rayo(v.co.x, v.co.y); v.co = q if q else Vector()
    me.materials.clear(); me.materials.append(mat(nom, col, 0, .5)); k = S(bpy.data.objects.new(nom, me)); k.parent = base
def pared(lado, y, z):
    def f(u, w): ok, l, n, _ = U.CUERPO.ray_cast(Vector((lado * 3, y + u * lado, z + w)), Vector((-lado, 0, 0))); return l + n * .003 if ok else None
    return f
def cofre(x, y):
    def f(u, w): ok, l, n, _ = U.CUERPO.ray_cast(Vector((x + u, y + w, 3)), Vector((0, 0, -1))); return l + n * .007 if ok else None
    return f
def pintura_nariz(col, ama, z1=.565, y1=-1.42):  # nariz amarilla: pintura, no pieza; z1/y1 en metros sobre el coche
    m = mat("pintura33", col, 0, .38, Coat_Weight=.6, Coat_Roughness=.06); N, L = m.node_tree.nodes, m.node_tree.links; co = N.new("ShaderNodeTexCoord"); s = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Object"], s.inputs[0])
    def op(t, *e, v=None):
        q = N.new("ShaderNodeMath"); q.operation = t
        for i, x in enumerate(e): L.new(x, q.inputs[i]) if not isinstance(x, (int, float)) else setattr(q.inputs[i], "default_value", x)
        return q.outputs[0]
    bajo = op("MULTIPLY", op("LESS_THAN", s.outputs["Z"], z1), op("LESS_THAN", s.outputs["Y"], y1)); esq = op("MULTIPLY", op("LESS_THAN", s.outputs["X"], -.52), op("LESS_THAN", op("SUBTRACT", s.outputs["Y"], op("MULTIPLY", op("ADD", s.outputs["X"], .52), .9)), -1.44)); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.inputs[6].default_value = (*col, 1); x.inputs[7].default_value = (*ama, 1); L.new(op("MAXIMUM", bajo, esq), x.inputs[0]); L.new(x.outputs[2], N["Principled BSDF"].inputs["Base Color"]); return m
def franja(base, col):  # visera amarilla en lo alto del parabrisas
    vs, K = [], 90; dg = bpy.context.evaluated_depsgraph_get(); vid = [o for o in base.children if any(m and m.name.startswith("vidrio") for m in o.data.materials)]
    def tiro(x, z):
        r = []
        for o in vid: mi = o.matrix_basis.inverted(); ok, l, n, _ = o.ray_cast(mi @ Vector((x, -3, z)), (mi.to_3x3() @ Vector((0, 1, 0))).normalized()); r += [o.matrix_basis @ l] if ok else []
        return min(r, key=lambda q: q.y) if r else None
    filas = [[tiro(x / K * .64, z) for x in range(-K, K + 1)] for z in [1.02 + .0025 * i for i in range(112)]]; pts = {}; fs = []
    def id_(i, j):
        if (i, j) not in pts: pts[(i, j)] = len(vs); vs.append(filas[i][j] + Vector((0, -.004, .002)))
        return pts[(i, j)]
    top = [max([i for i in range(112) if filas[i][j]] or [-1]) for j in range(2 * K + 1)]
    for i in range(111):
        for j in range(2 * K):
            q = ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)); y_ = [filas[c[0]][c[1]] for c in q]
            if all(y_) and min(top[j], top[j + 1]) - i < 32 and max(v.y for v in y_) - min(v.y for v in y_) < .1: fs.append([id_(*c) for c in q])
    if fs: o = malla("franja", vs, fs, mat("visera", col, 0, .45)); o.parent = base; print("franja", len(fs))
def rines(base, col):
    vistos = set()
    for o in base.children:
        for m in o.data.materials:
            if m and m.name.startswith("tire") and m.name not in vistos:
                vistos.add(m.name); n = m.node_tree.nodes; b = next(q for q in n if q.type == "BSDF_PRINCIPLED"); e = b.inputs["Base Color"].links
                if e: r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .06; r.color_ramp.elements[0].color = (.012, .012, .012, 1); r.color_ramp.elements[1].position = .3; r.color_ramp.elements[1].color = (*col, 1); sk = e[0].from_socket; m.node_tree.links.new(sk, r.inputs[0]); m.node_tree.links.new(r.outputs[0], b.inputs["Base Color"])
def nublado(fuerza, arriba=(1, 1, 1), abajo=(.75, .77, .8), sol=1.2, rot=(35, 0, 40), ang=25):
    w = bpy.data.worlds.new("w"); w.use_nodes = True; bpy.context.scene.world = w; N, L = w.node_tree.nodes, w.node_tree.links; c = N.new("ShaderNodeTexCoord"); s = N.new("ShaderNodeSeparateXYZ"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 2.2; n.inputs["Detail"].default_value = 7; q = N.new("ShaderNodeMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = .45; r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .12; r.color_ramp.elements[0].color = (*abajo, 1); r.color_ramp.elements[1].position = .6; r.color_ramp.elements[1].color = (*arriba, 1); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 2.6)
    L.new(c.outputs["Generated"], s.inputs[0]); L.new(c.outputs["Generated"], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); L.new(n.outputs[0], q.inputs[0]); L.new(s.outputs["Z"], q.inputs[2]); L.new(q.outputs[0], r.inputs[0]); L.new(r.outputs[0], N["Background"].inputs[0]); N["Background"].inputs[1].default_value = fuerza
    l = bpy.data.lights.new("sol", "SUN"); l.energy = sol; l.angle = math.radians(ang); o = S(bpy.data.objects.new("sol", l)); o.rotation_euler = [math.radians(x) for x in rot]
def asfalto(tinte, k=.25): m = mat("asf", (.3, .3, .3), 0, .85); tex(m, ES + "/asfalto.jpg", tinte=tinte); tex(m, ES + "/asfalto-normal.jpg", nc=True); return m

def goodwood(T, V):
    ro = -T["radio"]; pasto = mat("pasto", (.1, .2, .03), 0, .95); t = tex(pasto, ES + "/pasto.jpg", tinte=(.62, 1., .2)); N, L = pasto.node_tree.nodes, pasto.node_tree.links; b = N["Principled BSDF"]; sk = b.inputs["Base Color"].links[0].from_socket
    co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, math.radians(38)); wv = N.new("ShaderNodeTexWave"); wv.inputs["Scale"].default_value = .06; mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .4; mr.inputs["From Max"].default_value = .6; mr.inputs["To Min"].default_value = .78; mr.inputs["To Max"].default_value = 1.15; mu = N.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs[0].default_value = 1; L.new(co.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], wv.inputs[0]); L.new(wv.outputs[1], mr.inputs["Value"]); L.new(sk, mu.inputs[6]); L.new(mr.outputs[0], mu.inputs[7]); L.new(mu.outputs[2], b.inputs["Base Color"])  # franjas de la podadora
    plano(-400, 400, -300, 500, -.03, pasto, .22); den = suave(T["orilla"]); fue = suave(T["orilla_fuera"]); n = min(len(den), len(fue)); den, fue = den[:n], fue[:n]; cinta(fue, den, 0, asfalto((.40, .395, .36))); bla = mat("raya", (.75, .74, .7), 0, .7); cinta(orilla(den, .08), orilla(den, -.06), .006, bla); cinta(orilla(fue, .08), orilla(fue, -.06), .006, bla)
    # talud con público, cerca blanca, gradas y carpas del lado de adentro
    ba = orilla(den, -T.get("talud", 13)); fila = [orilla(den, -T.get("talud", 13) - d) for d in (4, 9, 14)]; K = len(ba); hs = (0, 1.1, 2.3, 2.5); vs = [(p.x, p.y, z - .02) for q, z in zip([ba] + fila, hs) for p in q]; malla("talud", vs, [(r * K + i, r * K + i + 1, (r + 1) * K + i + 1, (r + 1) * K + i) for r in range(3) for i in range(K - 1)], pasto, lambda c: (c.x * .22, c.y * .22))
    cerca = mat("cerca", (.72, .72, .68), 0, .6); ce = orilla(den, -T.get("talud", 13) + 1.5)
    for i in range(0, K - 1):
        p, q = ce[i], ce[i + 1]; d = q - p; g = math.atan2(d.y, d.x)
        for z in (.45, .9): c = caja(0, d.length + .02, -.025, .025, z, z + .11, cerca); c.location = p; c.rotation_euler = (0, 0, g)
        if i % 2 == 0: caja(p.x - .05, p.x + .05, p.y - .05, p.y + .05, 0, 1.08, cerca)
    random.seed(9); si = []
    for i in range(0, K - 1):
        for r in range(3):
            for _ in range(T.get("densidad", 3)):
                u = random.random(); f0 = ba[i].lerp(ba[i + 1], random.random()); f1 = fila[1][i]; w = (r + random.uniform(.1, .8)) / 3; p = f0.lerp(f1, w); si.append((p.x, p.y, (1.1 * w * 2 if w < .5 else 1.1 + 1.2 * (w - .5) * 2), math.atan2(p.y, p.x) + math.pi / 2))
    gente(si); ab = [(p.x + random.uniform(-6, 6), p.y + random.uniform(-6, 6), random.uniform(9, 15)) for p in orilla(den, -44)[::2]] + [(p.x + random.uniform(-6, 6), p.y + random.uniform(-6, 6), random.uniform(10, 17)) for p in orilla(den, -58)[::2]] + [(p.x + random.uniform(-6, 6), p.y + random.uniform(-6, 6), random.uniform(9, 15)) for p in orilla(fue, 60)[::3]]; ab += [(x, random.uniform(300, 330), random.uniform(10, 17)) for x in range(-260, 260, 7)]; arboles(ab)
    lona = mat("lona", (.78, .78, .75), 0, .8); verde = mat("verde", (.02, .09, .05), 0, .6)
    for i in T.get("carpas", []):
        p = orilla(den, -26)[i]; q = orilla(den, -26)[i + 1]; g = math.atan2((q - p).y, (q - p).x); vs = [(-5, -4, 0), (5, -4, 0), (5, 4, 0), (-5, 4, 0), (-5, -4, 3), (5, -4, 3), (5, 4, 3), (-5, 4, 3), (-5, 0, 5), (5, 0, 5)]; o = malla("carpa", vs, [(0, 1, 5, 4), (2, 3, 7, 6), (4, 5, 9, 8), (6, 7, 8, 9), (3, 0, 4, 8, 7), (1, 2, 6, 9, 5)], lona); o.location = (p.x, p.y, 2.4); o.rotation_euler = (0, 0, g)
        for u in (-5.6, 5.6): po = caja(-.05, .05, -.05, .05, 0, 10, cerca); po.location = Vector((p.x, p.y, 0)) + Matrix.Rotation(g, 3, "Z") @ Vector((u, -5, 0)); ba_ = malla("bandera", [(0, 0, 8.4), (1.9, .25, 8.3), (1.9, .25, 9.6), (0, 0, 9.8)], [(0, 1, 2, 3)], random.choice([verde, mat("roja", (.4, .02, .02), 0, .7), mat("azul", (.03, .06, .25), 0, .7)])); ba_.location = po.location
    nublado(1.0, (.93, .95, 1), (.72, .76, .82), 1.6, (40, 0, 60), 12)
    au = []; col = (.21, .003, .012); ama = (.72, .43, .008); cre = (.7, .66, .5); b, ru = giulia((0, 0, 0), 0, pintura=pintura_nariz(col, ama)); bpy.context.view_layer.update(); [cifra("33", b, cre, .56, pared(s, .02, .50)) for s in (1, -1)]; cifra("33", b, cre, .52, cofre(-.30, -1.36)); franja(b, ama); rines(b, (.42, .27, .1)); U.faro.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, .85, .55, 1); U.faro.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = .7; au.append((b, ru, 0, 0))
    for x in T["otros"]:
        if x["tipo"] == "giulia": b, ru = giulia((0, 0, 0), 0, color=x["color"]); bpy.context.view_layer.update(); [numero(x["num"], -.12, .56, s, b) for s in (1, -1)]; au.append((b, ru, x["atras"], x["lado"]))
        else: b = otro(x["tipo"], x.get("largo", 3.05), (0, 0, 0), 0); au.append((b, [], x["atras"], x["lado"])); [o.data.materials.__setitem__(i, mat("mini", x["color"], 0, .4, Coat_Weight=.6)) for o in b.children for i, m in enumerate(o.data.materials) if x.get("color") and m and m.name.split(".")[0] in ("Body", "DoorPanels", "BodyObves")]
    return ro, au
def curva(T, V):
    ro = T["radio"]; se = ruido(mat("seco", (.3, .27, .18), 0, .95), (.10, .09, .055), (.27, .245, .17), 1.3, 12, .3, .7, .06); arc = lambda d, s0, s1: [arco(ro, s0 + (s1 - s0) * i / 90, d) for i in range(91)]
    n = 90; vs = []
    for j in range(n + 1):
        for i in range(n + 1): x, y = -160 + 320 * i / n, -120 + 280 * j / n; d = math.hypot(x - ro, y) - ro; vs.append((x, y, -.13 + max(0, d - 9) * .10 + (.25 * math.sin(x * .21) * math.sin(y * .17) if d > 7 else 0)))
    malla("loma", vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], se)
    ab = lambda s: T["ancho"][0] + 14 * sm(min(max((4 - s) / 22, 0), 1)); ext = lambda e, z: [arco(ro, -40 + 100 * i / 90, -ab(-40 + 100 * i / 90) - e) + Vector((0, 0, z)) for i in range(91)]; tie = ruido(mat("tierra", (.2, .17, .12), 0, .95), (.13, .11, .075), (.27, .23, .16), 3)
    for q0, q1 in ((ext(0, .0), ext(4, -.5)), (arc(T["ancho"][1] + .9, -40, 60), arc(T["ancho"][1], -40, 60))): malla("orilla", [(p.x, p.y, p.z - .001) for p in q1] + [(p.x, p.y, p.z - .001) for p in q0], [(i, i + 1, 92 + i, 91 + i) for i in range(90)], tie)
    cinta(ext(0, 0), arc(T["ancho"][1], -40, 60), 0, asfalto((.42, .42, .42)))
    pi = ruido(mat("piedra", (.7, .7, .68), 0, .85), (.5, .5, .48), (.8, .8, .78), 3); random.seed(3); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); m0 = bpy.context.object; m0.data.materials.append(pi); d = bpy.data.textures.new("c", "CLOUDS"); d.noise_scale = .6; mo = m0.modifiers.new("d", "DISPLACE"); mo.texture = d; mo.strength = .4; bpy.ops.object.modifier_apply(modifier="d"); m0.location = (0, 0, -30)
    for s in range(-30, 58, 4): p = arco(ro, s, T["ancho"][1] + .5); q = S(bpy.data.objects.new("piedra", m0.data)); q.location = (p.x, p.y, .05); q.scale = (.32, .32, .15); q.rotation_euler = (0, 0, random.uniform(0, 6))
    ma = [bpy.data.meshes.new("mata")]; random.seed(5); v, f = [], []
    for _ in range(26): g = random.uniform(0, 6.28); r = random.uniform(0, .12); h = random.uniform(.18, .42); x, y = r * math.cos(g), r * math.sin(g); k = len(v); v += [(x - .008, y, 0), (x + .008, y, 0), (x + math.cos(g) * h * .45, y + math.sin(g) * h * .45, h)]; f.append((k, k + 1, k + 2))
    ma[0].from_pydata(v, [], f); ma[0].materials.append(se)
    for _ in range(T.get("matas", 5000)):
        s = random.uniform(-15, 60); d = T["ancho"][1] + abs(random.gauss(0, 3)) + .3 if random.random() < .5 else -ab(s) - abs(random.gauss(0, 7)) - .3; p = arco(ro, s, d); e = math.hypot(p.x - ro, p.y) - ro
        if d > ro * .8 or (d < 0 and s < 14): continue
        o = S(bpy.data.objects.new("mata", ma[0])); o.location = (p.x, p.y, -.04 + max(0, e - 9) * .10); o.rotation_euler = (0, 0, random.uniform(0, 6)); o.scale = (random.uniform(.8, 1.6),) * 3
    random.seed(8); po = [arco(ro, random.uniform(-10, 58), -T["ancho"][0] - random.uniform(16, 24)) for _ in range(40)]; gente([(p.x, p.y, -.04 + max(0, math.hypot(p.x - ro, p.y) - ro - 9) * .10, random.uniform(0, 6)) for p in po]); ar = [(random.uniform(-90, 120), random.uniform(75, 110), random.uniform(6, 11)) for _ in range(40)]; arboles([(x, y, h, .10 * (math.hypot(x - ro, y) - ro - 9) - .2) for x, y, h in ar])
    nublado(.9, (.95, .97, 1), (.7, .75, .82), 2.6, (38, 0, 35), 4); U.faro.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.3, .3, .3, 1); b, ru = giulia((0, 0, 0), 0, color=(.16, .16, .16)); bpy.context.view_layer.update(); [cifra("26", b, (.75, .75, .75), .56, pared(s, .02, .52)) for s in (1, -1)]; cifra("26", b, (.75, .75, .75), .50, cofre(.10, -1.36)); return ro, [(b, ru, 0, 0)]
def autodelta(T, V):
    RT = Matrix(V["RT"]); f = V["f"]; W, H = V["tam"]; C = RT.translation; di = lambda x, y: RT.to_3x3() @ Vector(((x - W / 2) / f, -(y - H / 2) / f, -1)); piso = lambda x, y: C - di(x, y) * (C.z / di(x, y).z); A, B = piso(0, 835), piso(1127, 766); u = (B - A).normalized(); nn = Vector((-u.y, u.x, 0))  # nn: hacia atrás del muro
    if nn.dot(A - C) < 0: nn = -nn
    def en(x, y, d=0.): r = di(x, y); return C + r * ((A + nn * d - C).dot(nn) / r.dot(nn))  # el punto de la foto, puesto a d metros detrás del muro
    M = Matrix.Translation(A) @ Matrix(((u.x, nn.x, 0), (u.y, nn.y, 0), (0, 0, 1))).to_4x4(); xs = lambda x: (en(x, 640) - A).dot(u)  # coordenada a lo largo del muro
    def blo(x0, x1, d0, d1, z0, z1, m): o = caja(x0, x1, d0, d1, z0, z1, m); o.matrix_world = M; return o
    al = lambda x, y, d=0.: en(x, y, d).z
    por = ruido(mat("porton", (.05, .06, .09), .2, .5), (.045, .055, .085), (.065, .078, .115), 1.2, 6); est = ruido(mat("estuco", (.6, .48, .3), 0, .9), (.42, .31, .18), (.66, .55, .38), 1.4, 12, .3, .62, .015); nie = ruido(mat("nieve", (.85, .87, .9), 0, .8), (.7, .73, .78), (.9, .91, .93), 4, 8, .3, .6, .03); cem = ruido(mat("cemento", (.3, .28, .26), 0, .9), (.17, .16, .15), (.36, .34, .32), 3); te = mat("teja", (.2, .2, .23), 0, .85)
    hp, hm = al(200, 411), al(800, 425); x0, x1 = xs(428), xs(522)
    for k in range(-3, 1): a1 = xs(163) + (k) * (xs(425) - xs(163)); blo(a1 + .02, a1 + (xs(425) - xs(163)) - .02, .25, .33, .08, hp, por)
    for k in range(-3, 1):
        a1 = xs(163) + k * (xs(425) - xs(163)); w = xs(425) - xs(163)
        for z in (.1, hp - .07): blo(a1 + .02, a1 + w - .02, .2, .26, z, z + .07, por)
        for t in (0, 1): blo(a1 + (.02 if t == 0 else w - .09), a1 + (.09 if t == 0 else w - .02), .2, .26, .1, hp, por)
    blo(x0, x1, -.12, .45, 0, al(480, 372), est); blo(x0 - .06, x1 + .06, -.18, .5, al(480, 372), al(480, 372) + .1, cem); blo(x0 - .05, x1 + .05, -.17, .5, al(480, 372) + .1, al(480, 372) + .16, nie)
    blo(x1, x1 + 30, .05, .4, 0, hm, est); blo(x1, x1 + 30, -.02, .46, hm, hm + .07, cem); blo(x1, x1 + 30, -.03, .47, hm + .07, hm + .12, nie); blo(x1, x1 + 30, -.03, .05, 0, al(1000, 712), cem); blo(-40, xs(163) - 3 * (xs(425) - xs(163)), .1, .4, 0, hm, est)
    pl = lambda n_, w, h, z, x, m: blo(x - w / 2, x + w / 2, .02 - .05, .05, z - h / 2, z + h / 2, m); xx, zz = (en(568, 517) - A).dot(u), al(568, 517); wd, hd = xs(618) - xs(518), al(568, 490) - al(568, 545); pl("m", wd, hd, zz, xx, mat("marco", (.03, .025, .02), 0, .5)); q = blo(xx - wd / 2 + .03, xx + wd / 2 - .03, -.04, 0, zz - hd / 2 + .03, zz + hd / 2 - .03, mat("placa", (.62, .52, .38), 0, .5))
    def letras(t, tam, x, d, z, m, ex, ancho=None, bo=0.):
        c = bpy.data.curves.new("l", "FONT"); c.body = t; c.align_x = "CENTER"; c.size = tam; c.extrude = ex; c.bevel_depth = bo; c.font = bpy.data.fonts.load(MO + "/letrero.ttf", check_existing=True); o = S(bpy.data.objects.new("l", c)); o.data.materials.append(m); bpy.context.view_layer.update(); k = ancho / o.dimensions.x if ancho else 1; o.matrix_world = M @ Matrix.Translation((x, d, z)) @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Diagonal((k, 1, 1, 1)); return o
    letras("AUTODELTA", .10, xx + .06, -.05, zz - .035, mat("neg", (.03, .02, .02), 0, .5), .002)
    ds = 2.2; s0, s1 = (en(562, 300, ds) - A).dot(u), (en(1040, 352, ds) - A).dot(u); zb = en(800, 325, ds).z; ht = en(800, 260, ds).z - zb; azul = mat("letra", (.05, .26, .42), .1, .35); letras("AUTODELTA", ht / .72, (s0 + s1) / 2, ds, zb, mat("canto", (.015, .05, .09), .2, .5), .09, s1 - s0, .012); letras("AUTODELTA", ht / .72, (s0 + s1) / 2, ds - .11, zb, azul, .006, s1 - s0); fi = mat("fierro", (.05, .05, .055), .5, .5)
    for z in (zb + .04, zb + ht * .93): blo(s0 - .1, s1 + .1, ds + .1, ds + .14, z, z + .04, fi)
    for x in [s0 + (s1 - s0) * k for k in (.12, .5, .88)]: blo(x - .03, x + .03, ds + .1, ds + .16, 1, zb + ht, fi)
    # naves de atrás: techo curvo con nieve en la orilla
    d0, d1 = 7, 15; ze, zr = en(150, 372, d0).z, en(200, 258, d1).z; vs = []; Lx = (en(760, 372, d1) - A).dot(u)
    for i in range(13): t = i / 12; vs += [(-45, d0 + (d1 - d0) * t, ze + (zr - ze) * math.sin(t * math.pi / 2)), (Lx, d0 + (d1 - d0) * t, ze + (zr - ze) * math.sin(t * math.pi / 2))]
    o = malla("techo", vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(12)], ruido(te, (.13, .13, .155), (.24, .24, .275), .8, 10)); o.matrix_world = M; blo(-45, Lx, d0 + .1, d0 + .5, 0, ze, est); blo(-45, Lx - 5, d0 - .05, d0 + .9, ze + .02, ze + .16, nie)
    for k in range(0, 60): blo(Lx - k * 1.05 - .03, Lx - k * 1.05 + .03, d0, d0 + 1.2, ze + .02, ze + .06, te)
    blo(Lx - .5, Lx + 25, 9, 9.4, 0, en(900, 395, 9).z, cem); blo(Lx - .5, Lx + 25, 8.9, 9.5, en(900, 395, 9).z, en(900, 395, 9).z + .1, te); la = mat("lamina", (.42, .43, .46), .7, .45)
    for x, y in ((905, 225), (950, 245), (1084, 290)): q = en(x, y, 6); s = (q - A).dot(u); blo(s - .09, s + .09, 5.9, 6.1, 1, q.z, la); blo(s - .16, s + .16, 5.83, 6.17, q.z, q.z + .06, la)
    s = (en(968, 300, 1.2) - A).dot(u); blo(s - .07, s + .07, 1.13, 1.27, 0, 9.5, mat("poste", (.13, .05, .04), 0, .7))
    # piso de lodo con nieve arrimada a la barda
    vs = []; n = 130; random.seed(2); from mathutils import noise as no
    for j in range(n + 1):
        for i in range(n + 1): p = Vector((-16 + 32 * i / n, -20 + 38 * j / n, 0)); d = (p - A).dot(nn); r = no.noise(p * 2.3) * .012 + no.noise(p * 7) * .006; vs.append((p.x, p.y, min(r, .012) if d < -.2 else 0))
    lo = ruido(mat("lodo", (.1, .085, .08), 0, .55), (.028, .024, .023), (.115, .10, .094), 9, 16, .34, .72, .035); malla("lodo", vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], lo); plano(-200, 200, -200, 200, -.05, lo)
    vs = []; k2 = 260
    for j in range(9):
        for i in range(k2 + 1): x = -14 + 34 * i / k2; w = .75 + .35 * no.noise(Vector((x * .8, 1, 0))); t = j / 8; q = A + u * x - nn * (w * t); vs.append((q.x, q.y, -.03 + (.17 + .09 * no.noise(Vector((x * 1.7, 0, 3)))) * (1 - t) ** .7 + .035 * no.noise(Vector((x * 5, t * 5, 7)))))
    malla("nieve", vs, [(j * (k2 + 1) + i, j * (k2 + 1) + i + 1, (j + 1) * (k2 + 1) + i + 1, (j + 1) * (k2 + 1) + i) for j in range(8) for i in range(k2)], nie)
    nublado(1.25, (1, 1, 1), (.92, .94, 1), .8, (30, 10, 70), 60); b, ru = giulia((0, 0, 0), 0, color=(.21, .004, .012), defensas=True); bpy.context.view_layer.update(); esc_ = json.load(open(os.path.join(os.path.dirname(os.path.abspath(a.guion)), "calcas/autodelta.json")))
    q = di(525, 816); z = C + q * ((.785 - C.x) / q.x); global YC, ZC; YC, ZC = z.y, z.z; print("cuadrifolio", YC, ZC)
    for lado in (1, -1): tri(b, lado, [(-.085, -.075), (.085, -.075), (0, .10)], (.78, .78, .74), .003); [tri(b, lado, [(cx + .017 * math.cos(q), cy + .017 * math.sin(q)) for q in [i * math.pi / 8 for i in range(16)]], (.01, .08, .03), .005) for cx, cy in ((0, .012), (0, -.036), (-.024, -.012), (.024, -.012))]
    return 0, [(b, ru, 0, 0)]
def tri(b, lado, pol, col, e):  # cuadrifolio: triángulo blanco con trébol en la salpicadera
    c = [sum(q[i] for q in pol) / len(pol) for i in (0, 1)]; vs = []; m = 12; bor = [(p[0] + (q[0] - p[0]) * t / 6, p[1] + (q[1] - p[1]) * t / 6) for p, q in zip(pol, pol[1:] + pol[:1]) for t in range(6)]; n = len(bor)
    for r in range(m + 1):
        for p in bor: u, w = [c[i] + (p[i] - c[i]) * r / m for i in (0, 1)]; ok, l, nn, _ = U.CUERPO.ray_cast(Vector((lado * 3, YC + u, ZC + w)), Vector((-lado, 0, 0))); vs.append(l + nn * e if ok else Vector((lado * .78, YC + u, ZC + w)))
    o = malla("cuadrifolio", vs, [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(m) for i in range(n)], mat("cuad", col, 0, .5)); o.parent = b
for T in [t for t in G["escenas"] if t["id"] in a.tomas.split(",")]:
    bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; R = esc.render; cy = esc.cycles; comunes(); n = T["cuadros"]; V = CAM[T["sol"]]; ro, au = {"goodwood": goodwood, "curva": curva, "autodelta": autodelta}[T["id"]](T, V); f, (W, H) = V["f"], V["tam"]; ZE = {id(b): b.location.z for b, *_ in au}
    c = S(bpy.data.objects.new("c", bpy.data.cameras.new("c"))); esc.camera = c; c.data.sensor_fit = "HORIZONTAL"; c.data.clip_start = .05; c.data.clip_end = 3000; c.data.dof.use_dof = bool(T.get("f")); c.rotation_mode = "QUATERNION"
    fin = Matrix(V["RT"]); an, cx, cy_ = T.get("ventana3d", T["ventana"]); cen = Vector(T.get("mira", [0, 0, .6])); sx, sy = (cx - W / 2) / an, -(cy_ - H / 2) / an; r1 = fin.translation - cen; e1 = (math.atan2(r1.x, -r1.y), math.asin(r1.z / r1.length), math.log(r1.length)); r0 = Vector(T["sale"]) - cen; e0 = (math.atan2(r0.x, -r0.y), math.asin(r0.z / r0.length), math.log(r0.length)); cob1 = math.log(an / f * r1.length); cob0 = math.log(T["cobertura"]); mir = lambda p, m: (m - p).to_track_quat("-Z", "Y"); de = mir(fin.translation, cen).inverted() @ fin.to_quaternion(); qa = None
    if "Q" in V and T.get("ladeo"): QF = Matrix(V["Q"])
    else: QF = Matrix()
    for i in range(-1, n + 1):
        t = i / (n - 1); fr = T["avance"] * (1 - t) if not T.get("frena") else T["avance"] * max(0, 1 - i / (n * T["frena"])) ** 2.2
        for b, ru, at, la in au:
            s = fr + at; M = Matrix.Translation(arco(ro, s, la)) @ Matrix.Rotation(rumbo(ro, s), 4, "Z") if ro else Matrix.Translation((la, s, 0)); k = sm(min(max((t - .1) / .6, 0), 1)); L_ = Matrix.Translation(QF.translation * k) @ Matrix().to_quaternion().slerp(QF.to_quaternion(), k).to_matrix().to_4x4() if T.get("ladeo") else Matrix(); M = M @ L_ @ Matrix.Diagonal((*b.scale, 1)); b.matrix_basis = M; [b.keyframe_insert(q, frame=i) for q in ("location", "rotation_euler")]
            for q in ru: q.rotation_mode = "XYZ"; q.rotation_euler = ((T["avance"] - fr) / .316, 0, math.radians(T.get("volante", 0)) if q.location.y < 0 else 0); q.keyframe_insert("rotation_euler", frame=i)
        u = min(max(t, 0), 1); s = sm(u) * .8 + u * .2 if not T.get("llega") else sm(min(u / T["llega"], 1)); e = [x + (y - x) * s for x, y in zip(e0, e1)]; d = math.exp(e[2]); p = cen + Vector((math.sin(e[0]) * math.cos(e[1]), -math.cos(e[0]) * math.cos(e[1]), math.sin(e[1]))) * d; q = mir(p, cen) @ Matrix().to_quaternion().slerp(de, s); m = Matrix.Translation(p) @ q.to_matrix().to_4x4()
        if not T.get("fija"): z = arco(ro, fr) if ro else Vector((0, fr, 0)); m = Matrix.Translation(z) @ Matrix.Rotation(rumbo(ro, fr) if ro else 0, 4, "Z") @ m
        c.location = m.translation; q = m.to_quaternion(); q = -q if qa and q.dot(qa) < 0 else q; qa = q; c.rotation_quaternion = q; c.data.angle_x = 2 * math.atan(math.exp(cob0 + (cob1 - cob0) * s) / d / 2); c.data.shift_x, c.data.shift_y = sx * s + T.get("sube", [0, 0])[0] * (1 - s), sy * s + T.get("sube", [0, 0])[1] * (1 - s); c.data.dof.focus_distance = d; c.data.dof.aperture_fstop = T.get("f", 8)
        [c.keyframe_insert(k, frame=i) for k in ("location", "rotation_quaternion")]; [c.data.keyframe_insert(k, frame=i) for k in ("lens", "shift_x", "shift_y")]; c.data.dof.keyframe_insert("focus_distance", frame=i)
    lineal(); R.use_persistent_data = True; R.engine = "CYCLES"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(os.environ.get("UMBRAL", .015)); cy.use_denoising = True; cy.max_bounces = 8; cy.transparent_max_bounces = 16; cy.sample_clamp_indirect = 4; cy.caustics_reflective = False; cy.caustics_refractive = False; esc.view_settings.view_transform = "AgX"; esc.view_settings.look = "AgX - Medium High Contrast"; esc.view_settings.exposure = T.get("expo", 0); R.fps = 30; R.use_motion_blur = True; R.motion_blur_shutter = .5; R.resolution_x, R.resolution_y = (round(q * a.esc) for q in G.get("lienzo", [1080, 1920])); R.image_settings.file_format = "PNG"; R.image_settings.color_mode = "RGB"
    if a.gpu:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for tp in ("OPTIX", "CUDA", "HIP", "METAL"):
            try: pr.compute_device_type = tp; pr.get_devices(); [setattr(d, "use", d.type != "CPU") for d in pr.devices]; cy.device = "GPU"; cy.denoising_use_gpu = True; break
            except TypeError: pass
    os.makedirs(a.salida, exist_ok=True)
    for i in ([int(x) for x in a.cuadros.split(",")] if a.cuadros else sorted(set(range(0, n, a.paso)) | {n - 1})):
        r = f"{os.path.abspath(a.salida)}/{T['id']}-{i:04d}.png"
        if not a.cuadros and os.path.exists(r): continue
        esc.frame_set(i); R.filepath = r; bpy.ops.render.render(write_still=True); print("cuadro", T["id"], i, flush=True)
