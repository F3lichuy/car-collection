"""Los sets del video del Alfa Romeo 155: pistas con curvas y bosque (Nürburgring, Zolder con lluvia, tierra), la plataforma compartida, el 155 del DTM por capas, la cajuela del Silverstone...
Los dibuja cine/epoca.py; cada función recibe la escena del guion."""
from utileria import *
import utileria as U, propias as PR, miura as MI, fabrica as FA
from propias import cil, bola, luminoso, vacio, texto, mundo, cielo_real, foco_calle, copia, repite, suelta, coleccion, grupo, acompana, ruido_mat, arbol_base, liso, _metales, _pieza, cilindro, faros
from miura import tubo, cristal, transparente, publico, pon, D
from mathutils.bvhtree import BVHTree
PR.ALFA.update(corsa=(.42, .012, .010), alfa=(.36, .010, .010), sonax=(.012, .012, .014), berlin=(.42, .44, .46), tabac=(.012, .075, .045), primer=(.34, .35, .36), tempra=(.10, .16, .24), martini=(.70, .69, .66), negro=(.012, .012, .014))
suave = lambda u: (lambda q: q * q * (3 - 2 * q))(min(max(u, 0), 1))
va = lambda f, a, b: suave((f - a) / max(1, b - a))
def busca(b, n): return next(o for o in b.children_recursive if o.name.split(".")[0] == n)
partes = lambda b, *n: [o for o in b.children if o.name.split(".")[0] in n]
CASCO = ("carroceria", "puerta_i", "puerta_d", "cofre", "tapa", "volante", "motor")

# ---------- pista con curvas, subidas y bosque
def _pino(k=0):
    R_ = random.Random(k); ho = ruido_mat("pino", (.030, .070, .022), (.085, .150, .045), 9., rel=.5); cil(.15, 3, (0, 0, 1.5), mat("tronco_p", (.10, .07, .05), 0, .9), v=8); H = 15; n = 26
    for j in range(n):
        u = j / n; z = 2.0 + (H - 2) * u; r = 2.7 * (1 - u) ** .85 + .12; m = 38; a0 = R_.uniform(0, 6); vs = [(0, 0, z + 1.05)]
        for q in range(m): e = r * (1.06 if q % 2 else .66) * R_.uniform(.8, 1.12); t = a0 + math.tau * q / m; vs.append((e * math.cos(t), e * math.sin(t), z - .34 * e + R_.uniform(-.12, .12)))
        malla("rama", vs, [(0, 1 + q, 1 + (q + 1) % m) for q in range(m)], ho)
def _nube(n, col, f, dens, esc_=3., gir=0):  # tarjeta suave: brisa de agua o polvo
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeVectorMath"); mp.operation = "DISTANCE"; mp.inputs[1].default_value = (.5, .5, 0); L.new(tc.outputs["UV"], mp.inputs[0])
    mr = N.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHSTEP"; mr.inputs[1].default_value = .5; mr.inputs[2].default_value = .08; L.new(mp.outputs["Value"], mr.inputs[0]); no = N.new("ShaderNodeTexNoise"); no.noise_dimensions = "4D"; no.inputs["Scale"].default_value = esc_; no.inputs["Detail"].default_value = 5; L.new(tc.outputs["UV"], no.inputs["Vector"]); no.inputs["W"].default_value = gir
    r2 = N.new("ShaderNodeMapRange"); r2.inputs[1].default_value = .32; r2.inputs[2].default_value = .72; L.new(no.outputs[0], r2.inputs[0]); mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; L.new(mr.outputs[0], mu.inputs[0]); L.new(r2.outputs[0], mu.inputs[1]); m2 = N.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; m2.inputs[1].default_value = dens; L.new(mu.outputs[0], m2.inputs[0])
    e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = f; t = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); L.new(m2.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); return m, no.inputs["W"]
def _tarjeta(w, h, p, m, padre):
    o = malla("nube", [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [(0, 1, 2, 3)], m); u = o.data.uv_layers.new(); [setattr(u.data[i], "uv", q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o.location = p; o.parent = padre; o.visible_shadow = False; o.visible_diffuse = False; return o
def pista(T):
    n = T["cuadros"]; v = T.get("v", 1.5); random.seed(T.get("sem", 9)); A, L_ = T.get("curva", [26, 62]); B, L2 = T.get("loma", [2.2, 47]); s0 = T.get("s0", 90); llu, tie, zol = T.get("lluvia"), T.get("tierra"), T.get("zolder"); an = T.get("ancho", 3.4 if tie else 4.6 if not zol else 6)
    P = lambda s: Vector((A * math.sin(s / L_), -s, B * math.sin(s / L2 + 1))); dP = lambda s: (A / L_ * math.cos(s / L_), B / L2 * math.cos(s / L2 + 1)); cur = lambda s: -A / L_ ** 2 * math.sin(s / L_)
    def donde(s, x=0., z=0.): a, b = dP(s); return Matrix.Translation(P(s)) @ Matrix.Rotation(math.atan2(a, 1), 4, "Z") @ Matrix.Rotation(-math.atan(b), 4, "X") @ Matrix.Translation((x, 0, z))
    S0, S1 = s0 - 170, s0 + v * n + 330; ss = [S0 + 1.5 * k for k in range(int((S1 - S0) / 1.5) + 1)]
    def tira(nom, xs, m, k=.25, zs=None, mats=None, cual=None, salta=None):  # cinta que sigue la pista
        w = len(xs); vs = [donde(s, x) @ Vector((0, 0, 0)) + Vector((0, 0, (zs(s, x) if callable(zs) else zs[i] if zs else 0))) for s in ss for i, x in enumerate(xs)]; fs = [(w * j + i, w * j + i + 1, w * (j + 1) + i + 1, w * (j + 1) + i) for j in range(len(ss) - 1) if not (salta and salta(ss[j])) for i in range(w - 1)]; o = malla(nom, [tuple(q) for q in vs], fs, m); u = o.data.uv_layers.new(); [setattr(u.data[l.index], "uv", (xs[l.vertex_index % w] * k, ss[l.vertex_index // w] * k)) for l in o.data.loops]; [setattr(p, "use_smooth", True) for p in o.data.polygons]
        if mats: [o.data.materials.append(q) for q in mats]; [setattr(p, "material_index", cual(ss[p.vertices[0] // w])) for p in o.data.polygons]
        return o
    if tie: asf = ruido_mat("tierra_p", (.20, .13, .075), (.34, .24, .15), 1.4, rel=.8, det=14)
    else:
        asf = mat("asfalto", (.2, .2, .2), 0, .8); tex(asf, ES + "/asfalto.jpg", tinte=(.30, .31, .33) if llu else (.62, .61, .60)); tex(asf, ES + "/asfalto-normal.jpg", nc=True)
        if llu:  # mojado: charcos que reflejan
            N, L = asf.node_tree.nodes, asf.node_tree.links; no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .45; no.inputs["Detail"].default_value = 5; g = N.new("ShaderNodeNewGeometry"); L.new(g.outputs["Position"], no.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .42; r.inputs[2].default_value = .62; r.inputs[3].default_value = .05; r.inputs[4].default_value = .30; L.new(no.outputs[0], r.inputs[0]); q = N["Principled BSDF"]; L.new(r.outputs[0], q.inputs["Roughness"]); q.inputs["Specular IOR Level"].default_value = .8; next(k for k in N if k.type == "NORMAL_MAP").inputs[0].default_value = .22
    tira("pista", [-an, -an / 2, 0, an / 2, an], asf); pa = mat("pasto", (.1, .14, .05), 0, .95); tex(pa, ES + "/pasto.jpg", tinte=(.42, .50, .26) if llu else (.72, .82, .42)); bl = mat("linea", (.70, .68, .62), 0, .5 if llu else .7)
    vj = T.get("viejo")  # años treinta: ni rayas, ni bordes de colores, ni guardarraíl; setos y mojones de piedra
    if not tie and not vj:
        [tira("raya", [s * (an - .28), s * (an - .14)] if s > 0 else [s * (an - .14), s * (an - .28)], bl, zs=[.006, .006]) for s in (-1, 1)]; pn = [mat("piano", c, 0, .4) for c in ((.50, .03, .02), (.70, .68, .62))]
        for s in (-1, 1): x0, x1 = sorted((s * an, s * (an + .95))); tira("piano", [x0, x1], pn[0], zs=[.012, .06] if s > 0 else [.06, .012], mats=[pn[1]], cual=lambda q: int(q / 1.5) % 2, salta=lambda q, s=s: s * cur(q) < abs(A) / L_ ** 2 * .30)
    # terreno: la orilla plana y luego el monte
    lo = lambda s, x: .0 if abs(x) < an + 3.2 else ((abs(x) - an - 3.2) * T.get("monte", .24) * (1 + .45 * math.sin(s * .021 + (1.7 if x > 0 else 0))) + .5 * math.sin(s * .11 + x * .3) + .3 * math.sin(s * .27 - x * .5)) * min(1, (abs(x) - an - 3.2) / 5)
    for sd in (-1, 1): xs = sorted(sd * q for q in [an - .02, an + 1.2, an + 2.4, an + 3.2] + [an + 4.4 + 2.2 * k for k in range(26)]); tira("orilla", xs, pa if not tie else ruido_mat("monte_t", (.10, .11, .045), (.24, .20, .10), 1.1, rel=.7), .3, zs=lambda s, x: lo(s, x) - .015)
    gu = mat("guia", (.50, .52, .53), .85, .42); po = mat("poste_g", (.36, .36, .35), .4, .6); go = an + 2.7
    en = lambda s, x, z=0: donde(s, x).to_translation() + Vector((0, 0, lo(s, x) + z))
    if vj:
        se = ruido_mat("seto", (.030, .060, .018), (.085, .130, .040), 7., rel=1.); mj = coleccion("mojon", lambda: liso(caja(-.09, .09, -.09, .09, 0, .62, mat("piedra_m", (.62, .60, .55), 0, .8))))
        for sd in (-1, 1): xs = [go, go + .10, go + .45, go + .85, go + .95]; zs = [0, .78, .92, .78, 0]; tira("seto", sorted(sd * x for x in xs), se, zs=zs); [repite(mj, en(q, sd * (an + .9))) for q in ss[::7]]
    if not tie and not zol and not vj:
        for sd in (-1, 1):
            for z in (.32, .66): tira("guarda", [sd * go, sd * go + .001], gu, zs=[z, z + .30]); tira("guarda2", [sd * (go - .035), sd * (go - .034)], gu, zs=[z + .10, z + .20])
            pq = coleccion("poste_g", lambda: caja(-.05, .05, -.05, .05, 0, 1.0, po)); [repite(pq, en(s, sd * (go + .07))) for s in ss[::2]]
    if zol:
        cc = ruido_mat("muro_z", (.30, .30, .29), (.42, .42, .40), 1.5, rel=.2); tira("muro", [-go - .3, -go], cc, zs=[1.05, 1.05]); tira("muro", [-go, -go + .001], cc, zs=[1.05, 0]); tira("muro", [go, go + .3], cc, zs=[1.05, 1.05]); tira("muro", [go - .001, go], cc, zs=[0, 1.05])
        an_ = [mat("lona_z", c, 0, .5) for c in ((.55, .03, .02), (.70, .68, .62), (.03, .10, .30), (.62, .44, .03))]; le = mat("letra_z", (.78, .76, .70), 0, .5); ln = mat("letra_zn", (.03, .03, .03), 0, .5)
        for k, s in enumerate(range(int(S0), int(S1), 9)):
            for sd in (-1, 1):
                q = vacio(); q.matrix_world = donde(s, sd * (go - .02)); m = (k + (sd > 0)) % 4; o = caja(-.012, .012, -3.6, 3.6, .15, .95, an_[m]); o.parent = q; o = texto(("ZOLDER", "DTM 93", "BELGIË", "TOURENWAGEN")[m], (-sd * .016, 0, .55), .62 if m != 3 else .5, ln if m in (1, 3) else le, (math.pi / 2, 0, -sd * math.pi / 2), .002); o.parent = q
        fi = mat("estructura", (.24, .25, .26), .6, .5); bn = mat("banco_z", (.34, .34, .33), 0, .8); ge = MI.gente()
        for s in range(int(S0) + 20, int(S1), 74):  # tribunas y puentes
            q = vacio(); q.matrix_world = donde(s, go + 3.2); [setattr(caja(k * .9, k * .9 + .9, -26, 26, 0, .5 + .45 * k, bn), "parent", q) for k in range(9)]; [setattr(caja(8.0, 8.2, y - .1, y + .1, 0, 8.4, fi), "parent", q) for y in range(-26, 27, 13)]; setattr(caja(-.6, 8.6, -26.5, 26.5, 8.3, 8.5, fi), "parent", q); M = q.matrix_world.copy()
            for r in range(9):
                for y in range(-25, 26): random.random() < .52 and repite(random.choice(ge), M @ Vector((r * .9 + .4, y + random.uniform(-.3, .3), .5 + .45 * r)), math.atan2(dP(s)[0], 1) - math.pi / 2 + random.uniform(-.3, .3))
        for s in T.get("puentes", range(int(S0) + 40, int(S1), 150)):
            q = vacio(); q.matrix_world = donde(s); [setattr(caja(x - .25, x + .25, -.6, .6, 0, 6, fi), "parent", q) for x in (-go - .8, go + .8)]; setattr(caja(-go - 1, go + 1, -.6, .6, 5.2, 7.6, an_[1]), "parent", q); [setattr(texto("CIRCUIT  ZOLDER", (0, y, 6.4), 1.5, an_[0], (math.pi / 2, 0, r), .01), "parent", q) for y, r in ((-.63, 0), (.63, math.pi))]
    # el bosque
    pin = [coleccion(f"pino{k}", lambda k=k: _pino(k)) for k in range(3)]; ar = arbol_base(); fr = coleccion("fronda", lambda: [tubo([(0, 0, 0), (.15, .05, 2.4), (-.05, .1, 4.4)], .20, mat("corteza", (.10, .08, .06), 0, .9), v=8)] + [copia(ar, (x, y, z), (e, e, e * .85), x * 3) for x, y, z, e in ((0, 0, 6.6, 2.5), (1.7, .5, 5.6, 1.7), (-1.6, -.4, 5.9, 1.8), (.3, 1.6, 5.5, 1.6), (.1, -1.6, 5.8, 1.6))]); de = T.get("bosque", 1); d0 = go + (13 if zol else 4.2)
    for s in ss[::2]:
        for sd in (-1, 1):
            for x in (d0, d0 + 4, d0 + 9, d0 + 15, d0 + 23, d0 + 33):
                if random.random() < .74 * de and not (zol and sd > 0 and x < d0 + 9): xx = sd * (x + random.uniform(-1.4, 2.4)); ss_ = s + random.uniform(-1.5, 1.5); repite(random.choice(pin) if random.random() < T.get("pinos", .62) else fr, en(ss_, xx, -.2), random.uniform(0, 6), random.uniform(.75, 1.35))
    ma = arbol_base(); mt = coleccion("matorral", lambda: [copia(ma, (x, y, .3), (.8, .8, .55), x) for x, y in ((0, 0), (.9, .3), (-.8, .2))]); [repite(mt, en(s + random.uniform(-1, 1), sd * (go + random.uniform(.9, 2.2))), random.uniform(0, 6), random.uniform(.5, 1.1)) for s in ss[::2] for sd in (-1, 1) if not zol and random.random() < .55]
    if T.get("publico"):
        ge = MI.gente(); [repite(random.choice(ge), en(s, sd * (go + random.uniform(.7, 1.7))), math.atan2(dP(s)[0], 1) + (math.pi / 2 if sd < 0 else -math.pi / 2) + random.uniform(-.5, .5)) for s in ss for sd in (-1, 1) for _ in range(2) if math.sin(s * .06 + sd) > .1 and random.random() < T["publico"]]
    suelta(); sig = vacio(); sig.rotation_mode = "QUATERNION"
    for f in range(-2, n + 3): M = donde(s0 + v * f); sig.location = M.to_translation(); sig.rotation_quaternion = M.to_quaternion(); sig.keyframe_insert("location", frame=f); sig.keyframe_insert("rotation_quaternion", frame=f)
    G_ = []
    for que, x, y, c, *ex in T["autos"]:
        ex = ex[0] if ex else {}; b, ru = acompana(que, (0, 0, 0), 0, c); b.rotation_mode = "QUATERNION"; vv = v * ex.get("v", 1); G_.append(b); fas = random.uniform(0, 6)
        for f in range(-2, n + 3):
            s = s0 + vv * f - y; x_ = x + ex.get("dx", 0) * va(f, 0, n) + .05 * math.sin(f * .05 + fas); al = max(-.03, min(.03, cur(s) * 1.6)); M = donde(s, x_) @ Matrix.Rotation(ex.get("deriva", 0) * D(1) * (1 if not tie else math.sin(f * .045 + fas)), 4, "Z") @ Matrix.Rotation(al + math.sin(f * .9 + fas) * .0016, 4, "Y") @ Matrix.Rotation(math.sin(f * .7 + fas) * .0018, 4, "X"); b.location = M.to_translation(); b.rotation_quaternion = M.to_quaternion(); b.keyframe_insert("location", frame=f); b.keyframe_insert("rotation_quaternion", frame=f)
            for o in ru: o.rotation_euler = (vv * f / .315, 0, (math.atan(cur(s) * 2.55) - ex.get("deriva", 0) * D(1) * (1 if not tie else math.sin(f * .045 + fas))) if o.location.y < 0 else 0); o.keyframe_insert("rotation_euler", frame=f)
        if ex.get("faros"): faros(b, ex["faros"], 2.02 if que.startswith("a155") else 2.16 if que.startswith("m190") else 1.9, .56 if que.startswith("a155") else .62, .52 if que.startswith("a155") else .60)
        if llu or tie:
            col, fu, de_ = ((.70, .75, .80), .55, .85) if llu else ((.60, .45, .30), .8, .75)
            for k, (yy, w, h) in enumerate(((2.3, 2.6, 1.5), (3.3, 3.4, 2.1), (4.7, 4.4, 2.7), (6.5, 5.4, 3.2), (9, 6.4, 3.6))): m, W = _nube("brisa", col, fu, de_ * (1 - .13 * k), 2.6, k * 3.1 + fas); W.default_value = k * 3; W.keyframe_insert("default_value", frame=-2); W.default_value = k * 3 + (n + 4) * .055; W.keyframe_insert("default_value", frame=n + 2); _tarjeta(w, h, (random.uniform(-.1, .1), yy, -.35), m, b)
    if llu:
        for k, y in enumerate((16, 24, 34, 46, 60, 80)): m, W = _nube("niebla", (.62, .68, .73), .62, .55, 1.2, k); _tarjeta(90, 34, (0, y, -12), m, sig)
        ag = bpy.data.materials.new("gota"); ag.use_nodes = True; q = ag.node_tree.nodes["Principled BSDF"]; q.inputs["Base Color"].default_value = (.8, .86, .9, 1); q.inputs["Alpha"].default_value = .22; q.inputs["Emission Color"].default_value = (.8, .87, .93, 1); q.inputs["Emission Strength"].default_value = .28; R_ = random.Random(3); vs, fs = [], []
        for k in range(1500): x, y, z = R_.uniform(-7, 7), R_.uniform(-9, 9), R_.uniform(0, 6); h = R_.uniform(.10, .26); b_ = len(vs); vs += [(x - .0022, y, z), (x + .0022, y, z), (x + .0022, y + .25 * h, z + h), (x - .0022, y + .25 * h, z + h)]; fs.append((b_, b_ + 1, b_ + 2, b_ + 3))
        for q0 in (0, 6):
            o = malla("lluvia", vs, fs, ag); o.parent = sig; o.visible_shadow = False
            for f in range(-2, n + 3): o.location = (0, 0, (q0 - .30 * f) % 12 - 6); o.keyframe_insert("location", frame=f)
        mundo((.60, .68, .76), .75); s = bpy.data.lights.new("gris", "SUN"); s.energy = .9; s.angle = 1.2; s.color = (.86, .93, 1); q = bpy.data.objects.new("gris", s); q.rotation_euler = (D(28), D(12), 0); bpy.context.scene.collection.objects.link(q)
    else: cielo_real(T.get("sol", 56), T.get("sol_giro", 200), .15, T.get("fuerza", 1.1))
    if T.get("paneo"):  # la cámara se queda a la orilla y sigue al coche con la mirada
        d, x, z = T["paneo"]; C = donde(s0 + v * n * d, x) @ Vector((0, 0, z))
        def camara(c, i): mi = donde(s0 + v * i - T.get("mira_y", 0)) @ Vector((T.get("mira_x", 0), 0, .55)); u = va(i, 0, n); c.location = C; c.rotation_quaternion = (mi - C).to_track_quat("-Z", "Y"); c.data.angle_x = D(T["fov"][0] + (T["fov"][1] - T["fov"][0]) * u); c.keyframe_insert("rotation_quaternion", frame=i); c.data.keyframe_insert("lens", frame=i)
        T["_camara"] = camara; return 0
    return lambda i: donde(s0 + v * i)

# ---------- por dentro
def _nar(): m = luminoso("traccion", (1, .26, .03), .9); m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.7, .16, .02, 1); return m
def _cuatro():  # cuatro cilindros atravesado, con su caja a un lado; el origen, entre las ruedas de adelante
    al, ac, os_, br, cr = _metales(); alu = mat("alu_b", (.40, .41, .42), .9, .40); ne = mat("tapa_m", (.03, .03, .032), .2, .45); ro = mat("tapa_r", (.40, .02, .015), .1, .4); cj = lambda *q: liso(caja(*q))
    cj(-.30, .28, -.24, .08, .20, .52, alu); [cj(-.28 + .07 * k, -.265 + .07 * k, -.25, .09, .21, .50, alu) for k in range(8)]; cj(-.29, .27, -.23, .05, .52, .66, al); cj(-.27, .25, -.21, -.10, .66, .72, ro); cj(-.27, .25, -.07, .04, .66, .72, ro); cj(-.24, .22, -.20, .02, .13, .20, ne); cil(.13, .32, (.44, -.08, .34), alu, (0, math.pi / 2, 0), r2=.17); cj(.30, .60, -.02, .16, .20, .40, alu); cil(.09, .05, (-.34, -.09, .30), ac, (0, math.pi / 2, 0)); cil(.06, .05, (-.34, -.05, .52), ac, (0, math.pi / 2, 0))
    for k in range(4): x = -.21 + .14 * k; tubo([(x, .05, .60), (x, .17, .64), (x, .22, .52)], .022, al, v=10); tubo([(x, -.22, .58), (x, -.32, .52), (.02, -.34, .36)], .020, mat("escape_b", (.34, .24, .18), .9, .45), v=10)
    cj(-.28, .26, .20, .30, .44, .56, al)
def _turbo(): al, ac, *_ = _metales(); hi = mat("turbo", (.30, .20, .15), .9, .5); cil(.085, .07, (0, -.36, .34), hi, (0, math.pi / 2, 0)); cil(.08, .07, (.11, -.36, .34), al, (0, math.pi / 2, 0)); cil(.03, .1, (.06, -.36, .34), ac, (0, math.pi / 2, 0)); tubo([(.13, -.36, .42), (.30, -.42, .46), (.30, -.62, .42)], .032, al); liso(caja(-.30, .30, -.72, -.64, .22, .46, mat("inter", (.45, .46, .47), .9, .5)))
def _v6():  # V6 a lo largo, bien adelante, y su caja detrás del eje
    al, ac, os_, br, cr = _metales(); alu = mat("alu_b", (.40, .41, .42), .9, .40); ma = mat("magnesio", (.30, .27, .21), .7, .45); ro = mat("tapa_r", (.42, .02, .015), .1, .4); cj = lambda *q: liso(caja(*q)); cj(-.15, .15, -.62, -.08, .14, .38, alu); cj(-.20, .20, -.64, -.06, .09, .15, ma)
    for s in (-1, 1):
        g = vacio((0, 0, .30)); g.rotation_euler = (0, s * D(30), 0); [setattr(o, "parent", g) for o in (cj(-.10, .10, -.60, -.10, .04, .26, alu), cj(-.105, .105, -.61, -.09, .26, .34, al), cj(-.09, -.005, -.60, -.10, .34, .385, ro), cj(.005, .09, -.60, -.10, .34, .385, ro))]
        for k in range(3): y = -.52 + .17 * k; tubo([(s * .27, y, .48), (s * .36, y + .03, .38), (s * .33, y + .16, .22), (s * .30, .10, .14)], .020, mat("escape_b", (.36, .25, .18), .9, .4), v=10); cil(.034, .14, (s * .06, y, .66), al, r2=.044, v=22); cil(.036, .004, (s * .06, y, .732), mat("hueco_t", (.006, .006, .006), 0, .9), v=22)
    cj(-.16, .16, -.04, .10, .12, .44, ma); cj(-.12, .12, .10, .62, .14, .36, ma); [cj(-.125, .125, .16 + .08 * k, .172 + .08 * k, .135, .365, ma) for k in range(6)]; [cil(.05, .05, (x, -.68, z), ac, (math.pi / 2, 0, 0)) for x, z in ((0, .22), (.10, .36), (-.10, .36))]
def _suelo():  # la plataforma: piso, túnel, largueros, torres y travesaño trasero
    na = mat("plataforma", (.60, .15, .025), .25, .42); cj = lambda *q: liso(caja(*q)); cj(-.70, .70, -.78, .85, .155, .175, na); cj(-.13, .13, -.78, .95, .17, .31, na); cj(-.62, .62, .85, 2.02, .27, .29, na); cj(-.62, .62, .80, .86, .16, .29, na); [cj(x - .022, x + .022, -.72, .82, .172, .19, na) for x in (-.55, -.42, -.29, .29, .42, .55)]
    for s in (-1, 1): a_ = lambda x0, x1: (min(s * x0, s * x1), max(s * x0, s * x1)); cj(*a_(.68, .78), -.80, .88, .15, .30, na); cj(*a_(.36, .46), -1.98, -.78, .30, .40, na); cj(*a_(.42, .52), .86, 2.05, .27, .37, na); cj(*a_(.38, .60), -1.42, -1.10, .38, .72, na); cil(.10, .05, (s * .50, -1.26, .74), na); tubo([(s * .12, -1.05, .19), (s * .40, -1.20, .20), (s * .62, -1.26, .21)], .022, na)
    cj(-.52, .52, -2.02, -1.96, .30, .42, na); cj(-.46, .46, -1.06, -.94, .17, .24, na); cil(.045, 1.24, (0, 1.10, .27), na, (0, math.pi / 2, 0), v=20)
def _eje(ys, dif=1):  # flechas y diferencial en naranja: lo que empuja
    na = _nar(); [cil(.024, 1.24, (0, y, .305), na, (0, math.pi / 2, 0), v=18) for y in ys]; [bola(.05, (s * .30, y, .305), na, a=16, b=10) for y in ys for s in (-1, 1)]
    if len(ys) == 2: cil(.032, ys[1] - ys[0] - .3, (0, sum(ys) / 2, .30), na, (math.pi / 2, 0, 0), v=20); [liso(caja(-.12, .12, y - .13, y + .13, .19, .40, mat("dif", (.40, .41, .42), .9, .4))) for y in ys[1:]]
def _aro(q): o = tubo([(0, .284 * math.cos(t), .284 * math.sin(t)) for t in [math.tau * k / 40 for k in range(41)]], .014, _nar(), n=2, v=10); o.parent = q; o.location = ((.12 if q.location.x > 0 else -.12), 0, 0)
def _tren(tipo, base, ru):  # mecánica completa colgada de un vacío
    g = vacio(); g.parent = base; F, T_ = -1.26, 1.27; dtm = tipo == "dtm"; que = [(coleccion("v6", _v6), (0, -1.30, 0))] if dtm else [(coleccion("cuatro", _cuatro), (-.12, -1.40, 0))] + ([(coleccion("turbo", _turbo), (-.12, -1.40, 0))] if tipo == "integral" else [])
    for me, p in que: pon(me, p, padre=g)
    pon(coleccion("ejes" + tipo, lambda: _eje([F] if tipo == "delante" else [F, T_])), (0, 0, 0), padre=g)
    ru and [_aro(q) for q in ru if tipo != "delante" or q.location.y < 0]; return g
def _estudio155(f=1., col=(.045, .045, .05)):
    plano(-40, 40, -40, 40, 0, mat("piso_e", col, 0, .30)); luz((-4.4, 1.6, 4.6), (0, .4, .6), 330 * f, (1, .92, .82), (.8, 5)); luz((4.8, 2.4, 3.6), (0, .4, .6), 230 * f, (.76, .86, 1), (.8, 5)); luz((0, -1.0, 6.2), (0, 0, .4), 420 * f, (1, .95, .90), (6, 6)); luz((0, -7, 2.4), (0, 0, .6), 150 * f, (.85, .91, 1), (7, .8)); mundo((.34, .33, .36), .22)
def plataforma(T):  # los cascos suben y abajo queda lo mismo: [modelo, x, color, mecánica]
    n = T["cuadros"]; _estudio155(T.get("luz", 1.)); f0, f1, h = T.get("sube", [20, 70, 1.35]); TR = []
    for i_, (que, x, c, tr) in enumerate(T["autos"]):
        b, ru = acompana(que, (x, 0, 0), 0, c); g = vacio(); g.parent = b; [setattr(o, "parent", g) for o in partes(b, *CASCO)]; T.get("suelo", 1) and pon(coleccion("suelo", _suelo), (0, 0, 0), padre=b); TR.append(_tren(tr, b, ru if not T.get("pasa") else [])) if tr else 0
        for f in range(-2, n + 3): g.location = (0, 0, h * va(f, f0, f1) - (h * va(f, *T["baja"]) if T.get("baja") else 0)); g.keyframe_insert("location", frame=f)
        cil(2.75, .012, (x, 0, .002 - .003 * i_), mat("disco", (.12, .12, .125), 0, .35), v=96); T.get("nombres") and texto({"tempra": "FIAT TEMPRA", "a155": "ALFA ROMEO 155", "delta": "LANCIA DELTA"}[que], (x * 1.12, -2.55, .012), .25, mat("nombre", (.80, .78, .72), 0, .5), (0, 0, 0), .002)
    if T.get("pasa"):  # la mecánica del Delta cruza al 155
        a, b_, dx = T["pasa"]
        for f in range(-2, n + 3): u = va(f, a, b_); TR[0].location = (dx * u, 0, .55 * math.sin(math.pi * u)); TR[0].keyframe_insert("location", frame=f)
    return 0
def _carbono():
    m = mat("carbono", (.02, .02, .022), .1, .34, Coat_Weight=.7, Coat_Roughness=.10); N, L = m.node_tree.nodes, m.node_tree.links; c = N.new("ShaderNodeTexCoord"); k = N.new("ShaderNodeTexChecker"); k.inputs["Scale"].default_value = 62; k.inputs[1].default_value = (.010, .010, .012, 1); k.inputs[2].default_value = (.050, .051, .055, 1); L.new(c.outputs["Object"], k.inputs[0]); L.new(k.outputs[0], N["Principled BSDF"].inputs["Base Color"]); return m
def capas(T):  # el 155 del DTM se abre por capas
    n = T["cuadros"]; _estudio155(T.get("luz", 1.1)); b, ru = acompana(T.get("modelo", "a155dtm0"), (0, 0, 0), T.get("giro", 0), "primer"); ca = _carbono(); f0, f1 = T.get("abre", [12, 75]); _tren("dtm", b, ru); al, ac, *_ = _metales()
    for o in b.children_recursive:
        if o.type == "MESH" and o.name.split(".")[0] in CASCO: [o.data.materials.__setitem__(i, ca) for i, m in enumerate(o.data.materials) if m and (m.name.startswith("pintura") and not m.name.startswith("pintura2") or m.name.startswith("body"))]
    ja = coleccion("cuna", lambda: [tubo(p, .020, mat("tubo_j", (.50, .51, .53), .4, .4), v=10, n=3) for s in (-1, 1) for p in ([(s * .62, -.80, .18), (s * .60, -.70, .80), (s * .50, -.15, 1.22), (s * .50, .62, 1.24), (s * .55, 1.45, .62)], [(s * .62, .62, .16), (s * .60, .62, .8), (s * .50, .62, 1.24)], [(s * .62, -.75, .30), (s * .62, .62, .72)], [(s * .55, -.8, .45), (s * .45, -1.9, .42)], [(s * .62, .62, .20), (s * .48, 1.95, .36)])] + [tubo(p, .020, mat("tubo_j", (.50, .51, .53), .4, .4), v=10, n=3) for p in ([(-.5, .62, 1.24), (.5, .62, 1.24)], [(-.5, -.15, 1.22), (.5, -.15, 1.22)], [(-.60, .62, .22), (.5, .62, 1.24)], [(-.45, -1.9, .42), (.45, -1.9, .42)], [(-.48, 1.95, .36), (.48, 1.95, .36)])] + [liso(caja(-.62, .62, -.78, 1.0, .10, .12, mat("fondo_c", (.03, .03, .032), .1, .4)))]); pon(ja, (0, 0, 0), padre=b)
    MO_ = dict(carroceria=(0, 0, T.get("alto", 1.3)), puerta_i=(-.95, 0, .35), puerta_d=(.95, 0, .35), cofre=(0, -.55, 1.0), tapa=(0, .55, 1.35), volante=(0, 0, 1.3), motor=(0, 0, 1.3)); iz = {}
    for o in partes(b, *CASCO):
        k = o.name.split(".")[0]; d = Vector(MO_[k])
        if k.startswith("puerta"): xs = [q.co.x for q in o.data.vertices]; d.x = math.copysign(abs(d.x), sum(xs))
        for f in range(-2, n + 3): o.location = d * va(f, f0, f1); o.keyframe_insert("location", frame=f)
    return 0
def seis(T):  # seis pistones en V, a toda velocidad
    PR._estudio(1.15); m = _metales(); n = T["cuadros"]; b = vacio((0, 0, .34)); R_, H = .112, .134
    for k in range(3):
        for s in (-1, 1): cilindro(0, (k - 1) * .285 + s * .016, R_, H, .30, n, T.get("vueltas", .03), math.tau * k / 3 - s * D(30), m, base=b, giro=s * D(30), cabeza=False)
    v = cristal((.75, .85, 1), .22); [o.data.materials.__setitem__(0, v) for o in list(bpy.data.objects) if o.name.startswith("camisa")]; return 0
def tacometro(T):  # la aguja sube hasta donde llegaba el V6
    n = T["cuadros"]; ne = mat("caratula", (.010, .010, .011), 0, .6); bl = luminoso("num_t", (.95, .93, .86), .9); ro = luminoso("rojo_t", (1, .03, .02), 1.6); ca = _carbono(); caja(-3, 3, .02, .06, -2, 2, ca); q = cil(1.0, .05, (0, 0, 0), ne, (math.pi / 2, 0, 0), v=96); tubo([(1.02 * math.cos(t), -.03, 1.02 * math.sin(t)) for t in [math.tau * k / 72 for k in range(73)]], .035, mat("aro_t", (.05, .05, .052), .8, .3), n=2); an = lambda r: D(225 - 270 * r / 12.)
    for k in range(121):
        r = k / 10; t = an(r); g = k % 10 == 0; l, w = (.13, .011) if g else (.08, .007) if k % 5 == 0 else (.045, .004); o = caja(-w, w, -.034, -.028, .90 - l, .90, ro if r >= 11.5 else bl); o.rotation_euler = (0, math.pi / 2 - t, 0); g and texto(str(int(r)), (.66 * math.cos(t), -.032, .66 * math.sin(t)), .17, ro if r >= 11.5 else bl, grosor=.001)
    texto("RPM  x 1000", (0, -.032, .30), .085, bl, grosor=.001); texto("ALFA CORSE", (0, -.032, -.42), .10, bl, grosor=.001); a_ = vacio((0, -.06, 0)); [setattr(o, "parent", a_) for o in (malla("aguja", [(-.028, 0, -.16), (.028, 0, -.16), (.006, 0, .84), (-.006, 0, .84), (-.028, .012, -.16), (.028, .012, -.16), (.006, .012, .84), (-.006, .012, .84)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (3, 2, 6, 7), (1, 5, 6, 2), (0, 3, 7, 4)], luminoso("aguja", (1, .16, .02), 1.8)), cil(.085, .05, (0, 0, 0), mat("eje_t", (.03, .03, .03), .3, .4), (math.pi / 2, 0, 0)))]
    f0, f1 = T.get("sube", [6, 60])
    for f in range(-2, n + 3): u = va(f, f0, f1); r = 3.2 + (11.7 - 3.2) * u + (.10 * math.sin(f * 1.9) + .05 * math.sin(f * 3.1)) * (.4 + u); a_.rotation_euler = (0, math.pi / 2 - an(r), 0); a_.keyframe_insert("rotation_euler", frame=f)
    luz((-1.6, -2.4, 1.6), (0, 0, 0), 38, (1, .9, .8), (.6, 1.6)); luz((2.0, -1.8, .4), (0, 0, 0), 16, (.6, .75, 1), (.4, 1.6)); mundo((.25, .25, .3), .15); return 0
def balanza(T):  # cuatro básculas y el tablero
    n = T["cuadros"]; PR.nave(26); b, ru = acompana(T.get("modelo", "a155dtm8"), (0, 0, .07), T.get("giro", 0), "corsa"); az = mat("bascula", (.02, .08, .24), .3, .4); M = Matrix.Rotation(D(T.get("giro", 0)), 4, "Z")
    for x in (-.75, .75):
        for y in (-1.26, 1.28): o = liso(caja(-.24, .24, -.24, .24, 0, .068, az)); p = M @ Vector((x, y, 0)); o.location = p; o.rotation_euler = (0, 0, D(T.get("giro", 0))); tubo([p + Vector((0, 0, .02)), p.lerp(Vector((*T["tablero"][:2], .02)), .5) + Vector((.1, .1, 0)), Vector((*T["tablero"][:2], .02))], .008, mat("cable_b", (.01, .01, .01), 0, .6))
    x, y, g = T["tablero"]; q = vacio((x, y, 0)); q.rotation_euler = (0, 0, D(g)); ne = mat("tablero_b", (.02, .02, .022), .1, .5); [setattr(o, "parent", q) for o in (caja(-.62, .62, -.04, .04, 1.05, 1.62, ne), caja(-.03, .03, -.03, .03, 0, 1.05, ne), caja(-.3, .3, -.22, .22, 0, .03, ne))]; ro = luminoso("digito", (1, .10, .03), 3.2); f0, f1 = T.get("sube", [8, 50]); K = 16; an = -3
    for k in range(K + 1):
        val = round(1040 * suave(k / K)); a_, b_ = (f0 + (f1 - f0) * k / K, f0 + (f1 - f0) * (k + 1) / K if k < K else 1e6); o = texto(f"{val} kg", (0, -.045, 1.335), .33, ro, grosor=.002, esp=1.0); o.parent = q
        for f, h in ((-2, k > 0), (int(a_) if k else -2, False), (int(b_) if k < K else n + 3, k < K)): o.hide_render = h; o.keyframe_insert("hide_render", frame=f)
    return 0

# ---------- 1992
def presenta(T):  # el 155 en su estreno: tarima que gira, foro rojo y prensa
    n = T["cuadros"]; pi = mat("piso_p", (.30, .30, .31), 0, .18); plano(-30, 30, -30, 14, 0, pi); ro = mat("foro", (.34, .012, .012), 0, .55); bl = luminoso("letra_p", (1, .96, .90), 2.2); K = 40; vs = [(9.5 * math.cos(math.pi * k / K), 1.5 + 5.2 * math.sin(math.pi * k / K), z) for z in (0, 5.4) for k in range(K + 1)]; o = malla("foro", vs, [(k, k + 1, K + 2 + k, K + 1 + k) for k in range(K)], ro); [setattr(p, "use_smooth", True) for p in o.data.polygons]; luz((0, 5.6, .15), (0, 6.6, 3), 260, (1, .75, .65), (12, .3))
    texto("ALFA 155", (0, 6.25, 3.55), 1.25, bl, grosor=.05); cil(3.0, .16, (0, 0, .08), mat("tarima", (.62, .62, .63), 0, .25), v=128); tubo([(3.01 * math.cos(t), 3.01 * math.sin(t), .10) for t in [math.tau * k / 96 for k in range(97)]], .02, luminoso("aro_l", (1, .95, .88), 6), n=1); b, ru = acompana("a155", (0, 0, .16), T.get("giro", 30), T.get("color", "alfa")); g0 = T.get("giro", 30)
    for f in (-2, n + 2): b.rotation_euler = (0, 0, D(g0 + T.get("vuelta", 14) * f / n)); b.keyframe_insert("rotation_euler", frame=f)
    if T.get("aleron"): g, zt, na = _silver(b); g.location.z += T["aleron"]; [setattr(liso(caja(s * .45 - .024, s * .45 + .024, 1.90, 2.02, zt + .06, zt + .085 + T["aleron"], na)), "parent", b) for s in (-1, 1)]
    if T.get("tempra"): x, y, g = T["tempra"]; acompana("tempra", (x, y, 0), g, "tempra")
    fi = mat("armadura", (.45, .46, .48), .9, .35)
    for y in (-5, -1, 3):
        for z in (6.4, 6.9): tubo([(-12, y, z), (12, y, z)], .035, fi, n=1, v=8)
        [tubo([(x, y, 6.4 + .5 * (x % 2)), (x + 1, y, 6.4 + .5 * ((x + 1) % 2))], .018, fi, n=1, v=6) for x in range(-12, 12)]; [(cil(.13, .28, (x, y, 6.2), mat("par", (.02, .02, .02), .3, .5), r2=.10, v=20), bola(.10, (x, y, 6.05), luminoso("par_l", (1, .93, .82), 22), (1, 1, .4), 14, 8)) for x in (-6, -3, 0, 3, 6)]
    caja(-30, 30, -30, 14, 9.6, 9.7, mat("techo_p", (.02, .02, .022), 0, .9)); caja(-30, 30, 13.8, 14, 0, 9.6, mat("fondo_p", (.10, .10, .11), 0, .9)); caja(-30.2, -30, -30, 14, 0, 9.6, mat("fondo_p", (.10, .10, .11), 0, .9)); caja(30, 30.2, -30, 14, 0, 9.6, mat("fondo_p", (.10, .10, .11), 0, .9)); publico(T.get("gente") or MI.ronda(0, 0, 4.6, 4.4, 26, 150, 395)); suelta(); MI.flashes(T)
    luz((-4, -3.6, 5.8), (0, 0, .5), 420, (1, .94, .86), (2.2, 2.2)); luz((4.2, -2.4, 5.8), (0, 0, .5), 330, (1, .97, .92), (2.2, 2.2)); luz((0, 2.4, 5.8), (0, .2, .7), 300, (1, .92, .84), (5, .7)); luz((0, 0, 9.4), (0, 0, 0), 700, (1, .95, .9), (24, 20)); mundo((.5, .5, .55), .10); return 0
def trabajo(T):  # el taller de Alfa Corse: autos=[[modelo, x, y, giro, color, {cofre, tapa, burros, mecanica}]]
    n = T["cuadros"]; PR.nave(26, noche=T.get("noche", 0)); random.seed(6); al, ac, os_, br, cr = _metales(); ne = mat("burro", (.40, .03, .02), .3, .5)
    for que, x, y, g, c, *ex in T["autos"]:
        ex = ex[0] if ex else {}; z = .42 if ex.get("burros") else 0; b, ru = acompana(que, (x, y, z), g, c)
        if ex.get("burros"): [setattr(o, "parent", b) for sx in (-.55, .55) for sy in (-1.0, 1.0) for o in (caja(sx - .05, sx + .05, sy - .16, sy + .16, -.42, .14, ne),)]; [bpy.data.objects.remove(o) for o in ru]
        for k, ej in (("cofre", 1), ("tapa", -1)):
            if ex.get(k): abre155(b, k, ex[k], ex[k])
        if ex.get("mecanica"): _tren(ex["mecanica"], b, [])
    ro = mat("carro_h", (.44, .02, .015), .2, .4)
    for x, y, g in T.get("carros", [(-3.4, 2.4, 20), (3.6, 3.0, -30)]):
        q = vacio((x, y, 0)); q.rotation_euler = (0, 0, D(g)); [setattr(o, "parent", q) for o in [liso(caja(-.36, .36, -.24, .24, .12, .95, ro))] + [caja(-.33, .33, -.255, -.24, .16 + .15 * k, .29 + .15 * k, mat("cajon_h", (.52, .03, .02), .2, .4)) for k in range(5)] + [cil(.05, .04, (sx * .3, sy * .18, .05), ne, (0, math.pi / 2, 0), v=14) for sx in (-1, 1) for sy in (-1, 1)]]
    for x, y in T.get("motores", []): pon(coleccion("v6", _v6), (x, y + .3, .62)); [caja(x + sx * .22 - .025, x + sx * .22 + .025, y - .3, y + .5, 0, .74, ne) for sx in (-1, 1)]
    ll = coleccion("rueda_p", lambda: [cil(.31, .24, (0, 0, .12 + .25 * k), mat("llanta_p", (.018, .018, .018), 0, .8), v=48) and cil(.21, .245, (0, 0, .12 + .25 * k), mat("rin_p", (.60, .60, .60), .8, .35), v=40) for k in range(4)]); [repite(ll, p) for p in T.get("llantas", [(-4.6, 4.2, 0), (-4.0, 4.7, 0), (4.8, 5.0, 0)])]; publico(T.get("gente", [])); suelta(); luz((-4, -5, 5), (0, 0, .8), 260 if not T.get("noche") else 420, (1, .96, .9), (4, 2)); return 0
def abre155(b, que, a0, a1=None, f0=0, f1=1, n=130):  # cofre (bisagra atrás) o tapa (bisagra adelante); grados
    t = busca(b, que); V = [q.co + t.location for q in t.data.vertices]; y = max(q.y for q in V) if que == "cofre" else min(q.y for q in V); z = max(q.z for q in V if abs(q.y - y) < .12); h = vacio((0, y, z)); h.parent = b; o = t.location.copy(); t.parent = h; t.matrix_parent_inverse = Matrix(); t.location = o - Vector((0, y, z)); s = 1 if que == "cofre" else 1; sg = -1 if que == "cofre" else 1
    for f in range(-2, n + 3): h.rotation_euler = (sg * -1 * -D(a0 + ((a1 if a1 is not None else a0) - a0) * va(f, f0, f1)), 0, 0); h.keyframe_insert("rotation_euler", frame=f)
    return h

# ---------- 1994
def _aleron(m): 
    pf = [(-.14, .000), (-.10, .022), (-.04, .032), (.04, .028), (.10, .018), (.16, .012), (.16, .006), (.06, .002), (-.06, -.008)]; k = len(pf); vs = [(x, y, z + .035 * abs(x / .62) ** 3 * 0) for x in (-.62, .62) for y, z in pf]; o = malla("aleron", vs, [(q, (q + 1) % k, k + (q + 1) % k, k + q) for q in range(k)] + [tuple(range(k - 1, -1, -1)), tuple(range(k, 2 * k))], m); liso(o); return [o] + [liso(caja(s * .63 - .008, s * .63 + .008, -.15, .17, -.018, .042, m)) for s in (-1, 1)]
def _num(b, num, mats=None):  # tablero blanco con número sobre la puerta de atrás del piloto, pegado a la lámina
    V, F = [], []
    for o in partes(b, "carroceria", "puerta_i", "puerta_d"): k = len(V); V += [q.co + o.location for q in o.data.vertices]; F += [[k + q for q in p.vertices] for p in o.data.polygons]
    T_ = BVHTree.FromPolygons(V, F); bl, ne = mat("tab_n", (.80, .79, .75), 0, .45), mat("num_n", (.015, .015, .015), 0, .5)
    for s in (-1, 1):
        pin = lambda y, z, e: (lambda h: Vector((h[0].x + s * e, y, z)) if h[0] else Vector((s * .84, y, z)))(T_.ray_cast(Vector((s * 2, y, z)), Vector((-s, 0, 0)))); K = 12; y0, z0, w = T_ and -.36, .66, .235; o = malla("tablero_n", [pin(y0 + w * (2 * i / K - 1), z0 + w * 1.05 * (2 * j / K - 1), .006) for j in range(K + 1) for i in range(K + 1)], [((K + 1) * j + i, (K + 1) * j + i + 1, (K + 1) * (j + 1) + i + 1, (K + 1) * (j + 1) + i) for j in range(K) for i in range(K)], bl); o.parent = b
        c = bpy.data.curves.new("n", "FONT"); c.body = str(num); c.align_x = "CENTER"; c.align_y = "CENTER"; c.size = .36; c.font = bpy.data.fonts.load(MO + "/letrero.ttf", check_existing=True); q = bpy.data.objects.new("n", c); bpy.context.scene.collection.objects.link(q); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(q)
        for v in me.vertices: v.co = pin(y0 + s * v.co.x, z0 + v.co.y, .010)
        me.materials.clear(); me.materials.append(ne); q = bpy.data.objects.new("num", me); bpy.context.scene.collection.objects.link(q); q.parent = b
def _silver(b, alto=0., m=None):  # el alerón del Silverstone sobre la tapa; regresa (alerón, suplementos)
    t = busca(b, "tapa"); V = [q.co + t.location for q in t.data.vertices]; zt = max(q.z for q in V if abs(abs(q.x) - .45) < .08 and q.y > 1.7); m = m or next(x for x in t.data.materials if x and x.name.startswith("pintura")); g = vacio((0, 1.97, zt + .085)); g.parent = b; [setattr(o, "parent", g) for o in _aleron(m)]; na = mat("suplemento", (.72, .22, .02), .1, .4); ba = [liso(caja(s * .45 - .022, s * .45 + .022, 1.90, 2.02, zt - .02, zt + .09, m)) for s in (-1, 1)]; [setattr(o, "parent", b) for o in ba]; return g, zt, na
def cajuela(T):  # la edición Silverstone: las piezas en la cajuela y para qué sirven
    n = T["cuadros"]; _estudio155(1.1, (.10, .10, .105)); b, ru = acompana("a155", (0, 0, 0), T.get("giro", 0), "corsa"); g, zt, na = _silver(b); H = .12
    if T.get("abre"):
        h = abre155(b, "tapa", *T["abre"], n=n); [setattr(o, "location", o.location) for o in ()]
        for o in [g] + [q for q in b.children if q.name.startswith("caja")]: w = o.location.copy(); o.parent = h; o.matrix_parent_inverse = Matrix(); o.location = w - h.location
        V, F = [], []
        for o in partes(b, "carroceria"): V += [q.co + o.location for q in o.data.vertices]; F += [list(q.vertices) for q in o.data.polygons]
        T_ = BVHTree.FromPolygons(V, F); z0 = max((h_[0].z for x in (-.35, -.2, 0, .2, .35) for y in (1.7, 1.78, 1.86) for h_ in [T_.ray_cast(Vector((x, y, .88)), Vector((0, 0, -1)))] if h_[0]), default=.5); print("piso de la cajuela", z0)
        for k, s in enumerate((-1, 1)): o = liso(caja(-.03, .03, -.075, .075, -.08, .08, na)); o.rotation_euler = (0, D(90), D(12 * s)); o.location = (s * .16 - .10, 1.72, z0 + .035); o.parent = b
        o = liso(caja(-.40, .40, -.045, .045, 0, .02, na)); o.location = (.02, 1.86, z0 + .012); o.rotation_euler = (0, 0, D(3)); o.parent = b
    else:
        f0, f1 = T["sube"]
        for f in range(-2, n + 3): g.location.z = zt + .085 + H * va(f, f0, f1); g.keyframe_insert("location", frame=f)
        for s in (-1, 1):
            o = liso(caja(-.024, .024, -.06, .06, -H / 2, H / 2, na)); o.parent = b
            for f in range(-2, n + 3): u = va(f, f0 + (f1 - f0) * .45, f1 + 14); o.location = (s * (.45 + .75 * (1 - u)), 1.96, zt + .085 + H / 2 - .005); o.keyframe_insert("location", frame=f)
    return 0
def btcc(b, alto): g, zt, na = _silver(b); g.location.z += alto; [setattr(liso(caja(s * .45 - .02, s * .45 + .02, 1.90, 2.02, zt + .06, zt + .085 + alto, na)), "parent", b) for s in (-1, 1) if alto]; _num(b, 55)
def camion(T):  # Oulton Park: los coches suben al camión y se van
    n = T["cuadros"]; random.seed(4); asf = mat("asfalto", (.2, .2, .2), 0, .7); tex(asf, ES + "/asfalto.jpg", tinte=(.50, .50, .52)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-60, 60, -40, 26, 0, asf, .25); pa = mat("pasto", (.1, .14, .05), 0, .95); tex(pa, ES + "/pasto.jpg", tinte=(.62, .74, .36)); plano(-200, 200, 26, 200, -.01, pa, .3)
    ro = mat("rojo_c", (.40, .010, .010), 0, .32, Coat_Weight=.6); bl = mat("blanco_c", (.78, .77, .73), 0, .4); ne = mat("negro_c", (.02, .02, .02), .1, .6); al = mat("rampa", (.55, .56, .57), .9, .4); X = 1.27
    def caja_c():  # remolque: abierto por atrás (hacia -Y)
        caja(-X, X, 0, 11.5, 1.05, 1.15, al); [caja(min(s * X, s * (X - .05)), max(s * X, s * (X - .05)), 0, 11.5, 1.05, 3.75, ro) for s in (-1, 1)]; caja(-X, X, 0, 11.5, 3.70, 3.78, bl); caja(-X, X, 11.4, 11.5, 1.05, 3.75, ro); [caja(min(s * (X + .004), s * (X - .01)), max(s * (X + .004), s * (X - .01)), 0, 11.5, 1.55, 1.75, bl) for s in (-1, 1)]; [cil(.48, .30, (s * 1.02, y, .48), ne, (0, math.pi / 2, 0)) for s in (-1, 1) for y in (6.6, 7.9, 9.2)]; caja(-X + .1, X - .1, .1, 11, .75, 1.05, ne); [texto("ALFA CORSE", (s * (X + .012), 5.6, 2.65), .95, bl, (math.pi / 2, 0, s * math.pi / 2), .004) for s in (-1, 1)]; [caja(-X + .15, X - .15, y - .03, y + .03, 3.62, 3.69, luminoso("tubo_c", (1, .97, .9), 10)) for y in (2.5, 6, 9)]
    ca = coleccion("remolque", caja_c); gx = T.get("camion", [0, 0, 0]); q = vacio((gx[0], gx[1], 0)); q.rotation_euler = (0, 0, D(gx[2])); pon(ca, (0, 0, 0), padre=q); pon(ca, (-4.6, 3, 0), padre=q); L_ = 4.6; an = math.atan2(1.10, L_)
    for s in (-1, 1): r = liso(caja(-.26, .26, -L_ / math.cos(an), 0, -.05, .02, al)); r.parent = q; r.location = (s * .73, 0, 1.13); r.rotation_euler = (an, 0, 0)
    luz((0, 6, 3.5), (0, 3, 1), 60, (1, .96, .9), (1.6, 8)).parent = q
    b, ru = acompana("a155", (0, 0, 0), 180, "corsa"); btcc(b, 0); b.parent = q; b.rotation_mode = "QUATERNION"; y0, y1 = T.get("sube", [-6.2, 3.4])
    for f in range(-2, n + 3):
        y = y0 + (y1 - y0) * (f / n); al_ = lambda w: 0 if w < -L_ else (1.15 if w > 0 else 1.15 + w * 1.10 / L_ - .05 * (w / -L_)); zf, zr = al_(y + 1.26), al_(y - 1.27); b.location = (0, y, (zf + zr) / 2); b.rotation_quaternion = (Matrix.Rotation(math.atan2(zf - zr, 2.53), 4, "X") @ Matrix.Rotation(math.pi, 4, "Z")).to_quaternion(); b.keyframe_insert("location", frame=f); b.keyframe_insert("rotation_quaternion", frame=f)
        for o in ru: o.rotation_euler = ((y - y0) / .31, 0, 0); o.keyframe_insert("rotation_euler", frame=f)
    te = [mat("carpa", c, 0, .8) for c in ((.70, .67, .58), (.05, .12, .30), (.55, .05, .04))]; [(cil(4.2, 2.0, (x, y, 3.7), te[k % 3], v=4, r2=.1), [cil(.05, 2.8, (x + a * 2.8, y + c * 2.8, 1.4), al, v=8) for a in (-1, 1) for c in (-1, 1)]) for k, (x, y) in enumerate(((9, 9), (16, 11), (23, 9), (-14, 13), (-22, 11)))]
    for que, x, y, g, c in (("m190-2", 8.5, 1.5, 160, "berlin"), ("tempra", 13, 2, 200, "plata"), ("delta", -11.5, 5, 150, "azul"), ("tempra", 17, -1, 190, "verde")): FA.coche(que, (x, y, 0), g, c)
    fr = arbol_base(); [copia(fr, (x + random.uniform(-2, 2), 34 + random.uniform(0, 14), e * .75), (e, e, e * .85), random.uniform(0, 6)) for x in range(-90, 91, 4) for e in (random.uniform(4, 7.5),)]; publico(T.get("gente", [])); suelta(); cielo_real(T.get("sol", 24), T.get("sol_giro", 235), .12, .9); return 0

# ---------- cuentas
def veinte(T):  # veinte carreras: las ganadas se pintan de rojo
    n = T["cuadros"]; _estudio155(1.3); g = T["ganadas"]; C, F = 5, 4; f0, f1 = T.get("cuando", [10, 90]); FA.MOLDE.clear(); luz((0, 4, 9), (0, 4, 0), 1500, (1, .96, .92), (14, 12))
    for k in range(C * F):
        b = FA.coche(T.get("modelo", "a155"), ((k % C - 2) * 2.65, (k // C) * 5.6, 0), 0, "plata"); p = pinta155 = None
        ms = {s.material for o in b.children for s in o.material_slots if s.material and s.material.name.startswith("pintura")}
        if k < g:
            f = f0 + (f1 - f0) * k / max(1, g - 1)
            for m in ms: s = m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]; [(setattr(s, "default_value", c), s.keyframe_insert("default_value", frame=q)) for q, c in ((-2, (.16, .165, .17, 1)), (round(f), (.16, .165, .17, 1)), (round(f) + 5, (*PR.ALFA["corsa"], 1)))]
        else: [setattr(m.node_tree.nodes["Principled BSDF"].inputs["Base Color"], "default_value", (.16, .165, .17, 1)) for m in ms]
    return 0
def podio(T):  # uno, dos y tres
    n = T["cuadros"]; _estudio155(1.25, (.035, .035, .04)); caja(-40, 40, 7.6, 7.8, 0, 8, ruido_mat("muro_o", (.06, .06, .065), (.09, .09, .095), .8, rel=.1)); bl = luminoso("num_p", (1, .92, .78), 2.0)
    for (que, c), x, h, num in zip(T["autos"], (0, -3.3, 3.3), (.75, .45, .22), "123"): liso(caja(x - 1.25, x + 1.25, -2.6, 2.6, 0, h, mat("tarima_o", (.16, .16, .17), 0, .35))); acompana(que, (x, 0, h), 0, c); texto(num, (x, -2.62, h / 2), h * .82, bl, grosor=.006); luz((x, -4.4, 4.6), (x, 0, h + .5), 210, (1, .94, .86), (1.6, 1)); luz((x, 3.4, 5.4), (x, .4, h + .6), 150, (1, .86, .7), (1.8, .5))
    texto(T.get("letrero", "ZOLDER 1993"), (0, 7.5, 3.9), 1.0, bl, grosor=.03); return 0
def _fajo():
    pa = mat("papel_l", (.46, .43, .33), 0, .85); caja(-.078, .078, -.035, .035, 0, .0105, pa); az = mat("tinta_l", (.20, .12, .07), 0, .8); caja(-.074, .074, -.031, .031, .0105, .0108, az); caja(-.070, .070, -.027, .027, .0108, .0110, mat("tinta_c", (.36, .34, .22), 0, .8)); caja(-.014, .014, -.0355, .0355, -.0002, .0112, mat("cinta_l", (.72, .70, .62), 0, .6)); texto("100000", (-.042, 0, .0112), .019, mat("tinta_n", (.05, .03, .02), 0, .8), (0, 0, 0), .0001); texto("LIRE", (.044, 0, .0112), .015, mat("tinta_n", (.05, .10, .12), 0, .8), (0, 0, 0), .0001)
def dinero(T):  # 900 millones de liras: noventa fajos de cien billetes de cien mil, junto a la computadora del coche
    n = T["cuadros"]; PR.nave(26, noche=1); Z = .92; acompana(T.get("modelo", "a155dtm7"), (.3, 3.1, 0), 62, "corsa"); ma = mat("mesa_d", (.09, .09, .095), .3, .35); caja(-1.1, 1.1, -.45, .45, Z - .04, Z, ma); [caja(x - .03, x + .03, y - .03, y + .03, 0, Z - .04, ma) for x in (-1.0, 1.0) for y in (-.38, .38)]; fa = coleccion("fajo", _fajo); random.seed(2); [repite(fa, (-.42 + .165 * i + random.uniform(-.003, .003), -.16 + .076 * j + random.uniform(-.002, .002), Z + .0113 * k), random.uniform(-.03, .03)) for k in range(6) for i in range(3) for j in range(5)]
    ne = mat("ecu", (.03, .03, .033), .7, .35); al, ac, *_ = _metales(); g = vacio((.42, .02, Z)); g.rotation_euler = (0, 0, D(-14)); L = [liso(caja(-.17, .17, -.12, .12, 0, .055, ne))] + [caja(-.16 + .02 * k, -.153 + .02 * k, -.11, .11, .055, .066, ne) for k in range(17)] + [cil(.018, .03, (-.12 + .06 * k, -.13, .028), ac, (math.pi / 2, 0, 0), v=20) for k in range(5)] + [tubo([(-.12 + .06 * k, -.145, .028), (-.13 + .07 * k, -.24, .02), (-.30 + .05 * k, -.36, .012), (-.62 + .03 * k, -.40, .010)], .008, mat("cable_e", c, 0, .5)) for k, c in enumerate(((.02, .02, .02), (.40, .02, .02), (.02, .02, .02), (.45, .30, .02), (.03, .08, .30)))] + [texto("ALFA CORSE", (0, 0, .0675), .035, mat("rot_e", (.75, .73, .66), 0, .5), (0, 0, 0), .0003)]
    [setattr(o, "parent", g) for o in L]; suelta(); luz((-.9, -1.0, 2.2), (0, 0, Z), 38, (1, .92, .80), (.5, .5)); luz((1.4, .8, 2.0), (.2, 0, Z), 22, (.7, .82, 1), (.4, .8)); luz((-2.5, 1.0, 4.2), (.2, 3, .6), 260, (1, .93, .85), (2, 2)); luz((3.5, 1.5, 4), (.4, 3, .5), 160, (.8, .88, 1), (2, 2)); return 0
def llanta(T):  # la llanta que se revienta en la última vuelta, en 1935
    n = T["cuadros"]; plano(-9, 9, -9, 9, 0, mat("suelo_ll", (.10, .10, .10), 0, .6)); ne = ruido_mat("hule", (.030, .029, .028), (.055, .052, .050), 20, rel=.25); al, ac, os_, br, cr = _metales(); f0, f1 = T["truena"]; R_ = .36; g = vacio((0, 0, R_)); K, J = 96, 18; ANG = [math.tau * j / J for j in range(J)]
    def forma(e, a=0): return [((.062 - .012 * e) * math.sin(t) * (1 + .5 * e * max(0, -math.cos(math.tau * k / K))), (.30 + (.075 if 1 else 0) * math.cos(t) * (1 - .55 * e * (max(0, -math.cos(math.tau * k / K)) ** 3))) * math.sin(math.tau * k / K), (.30 + .075 * math.cos(t) * (1 - .55 * e * (max(0, -math.cos(math.tau * k / K)) ** 3))) * math.cos(math.tau * k / K)) for k in range(K) for t in ANG]
    o = malla("neumatico", forma(0), [(J * k + j, J * k + (j + 1) % J, J * ((k + 1) % K) + (j + 1) % J, J * ((k + 1) % K) + j) for k in range(K) for j in range(J)], ne); [setattr(p, "use_smooth", True) for p in o.data.polygons]; o.parent = g; o.shape_key_add(name="base"); q = o.shape_key_add(name="roto"); [setattr(q.data[i], "co", v) for i, v in enumerate(forma(1))]
    rin = vacio(); rin.parent = g; L = [tubo([(x, .245 * math.cos(t), .245 * math.sin(t)) for t in [math.tau * k / 48 for k in range(49)]], .013, ac, n=1, v=10) for x in (-.045, .045)] + [cil(.05, .15, (0, 0, 0), al, (0, math.pi / 2, 0)), cil(.022, .22, (0, 0, 0), cr, (0, math.pi / 2, 0))] + [tubo([(s * .055, .048 * math.cos(t), .048 * math.sin(t)), (s * .02, .242 * math.cos(t + .22 * d), .242 * math.sin(t + .22 * d))], .0024, cr, n=1, v=6) for s in (-1, 1) for d in (-1, 1) for t in [math.tau * k / 18 for k in range(18)]]; [setattr(p, "parent", rin) for p in L]; random.seed(4); P_ = []
    for k in range(34):
        a = random.uniform(-2.4, -.6); m = malla("trozo", [(random.uniform(-.04, .04), random.uniform(-.08, .08), random.uniform(-.014, .014)) for _ in range(5)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (1, 2, 4)], ne); P_.append((m, Vector((random.uniform(-.045, .045), random.uniform(-.055, .03), random.uniform(.0, .06))), Vector((random.uniform(-.1, .1), random.uniform(-.25, .1), .06))))
    for f in range(-2, n + 3):
        u = va(f, f0, f1); q.value = u; q.keyframe_insert("value", frame=f); g.location.z = R_ - .035 * u + (.006 * math.sin(f * 1.7) * u); g.keyframe_insert("location", frame=f); rin.rotation_euler = (f * .42 if f < f1 else f1 * .42 + (f - f1) * .20, 0, 0); rin.keyframe_insert("rotation_euler", frame=f); t = max(0, f - f0)
        for m, d, p in P_: z = p.z + d.z * t - .0035 * t * t; m.location = (p.x + d.x * min(t, 34), p.y + d.y * min(t, 34), max(.012, z)) if t else (0, 0, -3); m.rotation_euler = (t * d.x * 9, t * d.y * 7, t * .3); [m.keyframe_insert(w, frame=f) for w in ("location", "rotation_euler")]
    b_, W = _nube("humo_ll", (.75, .75, .75), .5, .8, 3., 1)
    for k in range(5):
        o = _tarjeta(.9 + .3 * k, .7 + .2 * k, (0, 0, 0), b_, None)
        for f in range(-2, n + 3): t = max(0, f - f0 - k * 2); o.location = (random.uniform(-.002, .002) + .05 * k - .1, .12 + .10 * k + .012 * t, -.15 - .02 * k + .004 * t) if t and t < 60 else (0, 0, -9); o.keyframe_insert("location", frame=f)
    luz((-1.8, -1.6, 2.2), (0, 0, .35), 90, (1, .95, .9), (.8, .8)); luz((1.8, .8, 1.6), (0, 0, .35), 60, (.9, .95, 1), (.5, 1.4)); mundo((.5, .5, .5), .22); return 0
