"""Los sets del video del Miura: el V12 atravesado, el chasis de Turín, los salones, el casino de Mónaco, los Alpes, el chalet...
Los dibuja cine/epoca.py; cada función recibe la escena del guion y regresa los metros por cuadro que avanza la cámara."""
from utileria import *
import utileria as U, propias as PR
from propias import cil, bola, luminoso, vacio, texto, mundo, cielo_real, foco_calle, copia, repite, suelta, coleccion, grupo, acompana, pone, anda, ruido_mat, arbol_base, liso, _metales, _pieza, cilindro
PR.ALFA.update(miura=(.60, .105, .006), giallo=(.66, .40, .012), lima=(.12, .26, .015), oro=(.46, .30, .09), corsa=(.42, .012, .010), azulm=(.015, .07, .22), negro=(.012, .012, .014), marfil=(.70, .68, .60), jota=(.36, .03, .012), granada=(.21, .010, .013), granada_c=(.150, .003, .012))
D = math.radians
def sale(o): return o not in ()
def tubo(pts, r, m, v=12, n=10):  # tubo suave que pasa por los puntos
    P = [Vector(p) for p in pts]; Q = []
    for i in range(len(P) - 1):
        a_, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        Q += [.5 * (2 * b + (c - a_) * t + (2 * a_ - 5 * b + 4 * c - d) * t * t + (3 * b - a_ - 3 * c + d) * t ** 3) for t in [k / n for k in range(n)]]
    Q.append(P[-1]); vs = []; u = None
    for i, q in enumerate(Q):
        t = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); u = (t.orthogonal() if u is None else (u - t * u.dot(t))).normalized(); w = t.cross(u); vs += [q + r * (math.cos(math.tau * k / v) * u + math.sin(math.tau * k / v) * w) for k in range(v)]
    o = malla("tubo", [tuple(q) for q in vs], [(v * i + k, v * i + (k + 1) % v, v * i + v + (k + 1) % v, v * i + v + k) for i in range(len(Q) - 1) for k in range(v)], m); [setattr(p, "use_smooth", True) for p in o.data.polygons]; return o
def placa(cont, hoyos, g, eje, d, m):  # lámina con agujeros de verdad: cont y hoyos en el plano; eje = hacia dónde mira, d = a qué distancia
    c = bpy.data.curves.new("placa", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = g / 2
    def sp(L): s = c.splines.new("POLY"); s.points.add(len(L) - 1); [setattr(q, "co", (*p, 0, 1)) for q, p in zip(s.points, L)]; s.use_cyclic_u = True
    sp(cont); [sp([(x + r * math.cos(math.tau * k / 24) * (e or 1), y + r * math.sin(math.tau * k / 24)) for k in range(24)]) for x, y, r, *e_ in hoyos for e in [e_[0] if e_ else 1]]
    o = bpy.data.objects.new("placa", c); bpy.context.scene.collection.objects.link(o); c.materials.append(m)
    o.matrix_world = Matrix(((0, 0, 1, d), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))) if eje == "x" else Matrix(((1, 0, 0, 0), (0, 0, -1, d), (0, 1, 0, 0), (0, 0, 0, 1))) if eje == "y" else Matrix(((1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, d), (0, 0, 0, 1))); return o
def fila(x0, x1, n, y, r, e=1): return [(x0 + (x1 - x0) * k / max(1, n - 1), y, r, e) for k in range(n)]
def _v12():  # el V12 de cuatro litros con sus cuatro Weber triples; el cigüeñal va de lado a lado (eje X), en el origen
    al, ac, os_, br, cr = _metales(); alu = mat("alu_v12", (.40, .41, .42), .95, .36); web = mat("weber", (.42, .34, .20), .85, .36); ne = mat("tapa_v12", (.022, .022, .024), .2, .42); cable = mat("cable", (.38, .012, .012), 0, .4); esc_ = mat("escape_v12", (.24, .20, .17), .9, .42); bri = mat("letra_v12", (.62, .62, .60), 1, .25)
    cj = lambda *q: liso(caja(*q)); cj(-.41, .41, -.17, .17, -.17, .05, alu); cj(-.38, .38, -.14, .14, -.22, -.16, alu); [cj(-.41 + .117 * k, -.39 + .117 * k, -.178, .178, -.16, .05, alu) for k in range(8)]
    cj(-.30, .22, .15, .42, -.14, .10, alu); [cj(-.30 + .065 * k, -.285 + .065 * k, .15, .43, -.145, .108, alu) for k in range(9)]; cil(.17, .30, (.05, .44, -.03), alu, (0, math.pi / 2, 0), v=48); [cil(.175, .012, (-.08 + .05 * k, .44, -.03), alu, (0, math.pi / 2, 0)) for k in range(6)]; [cil(.055, .16, (s * .16 + .05, .44, -.03), ac, (0, math.pi / 2, 0)) for s in (-1, 1)]
    for s in (-1, 1):
        b = vacio(); b.rotation_euler = (-s * D(30), 0, 0); h = lambda o: (setattr(o, "parent", b), o)[1]
        h(cj(-.40, .40, -.085, .085, .02, .285, alu)); h(cj(-.415, .415, -.125, .125, .285, .37, alu))
        for q in (-1, 1):
            h(cj(-.42, .42, q * .083 - .047, q * .083 + .047, .37, .425, ne if q == s else alu)); [h(cj(-.415, .415, q * .083 - .040 + .0135 * k - .002, q * .083 - .040 + .0135 * k + .002, .424, .434, ne if q == s else alu)) for k in range(7)]
            if q == s: o = texto("Lamborghini", (0, 0, 0), .036, bri, grosor=.002); o.rotation_euler = (0, 0, 0 if s < 0 else math.pi); o.location = (0, q * .083, .436); h(o); h(cj(-.115, .115, q * .083 - .024, q * .083 + .024, .428, .435, ne))
        for k in range(6):  # escapes
            x = -.345 + .138 * k; y0, z0 = s * (.125 * math.cos(D(30)) + .33 * .5), .33 * math.cos(D(30)) - .125 * .5
            tubo([(x, y0, z0), (x, y0 + s * .06, z0 - .02), (x * .85, y0 + s * .10, z0 - .12), (x * .45, y0 + s * .10, z0 - .30), (x * .3, y0 + s * .10, z0 - .40)], .021, esc_)
        yc, zc = s * .37 * .5, .37 * math.cos(D(30))
        for q in (-1, 1):  # un Weber triple por cada tres cilindros
            xc = q * .207; cj(xc - .165, xc + .165, yc - .050, yc + .050, zc + .085, zc + .15, web); cj(xc - .17, xc + .17, yc - .056, yc + .056, zc + .150, zc + .160, web); cj(xc - .16, xc + .16, yc - .062, yc + .062, zc + .03, zc + .042, web)
            for k in (-1, 0, 1):
                x = xc + k * .110; cil(.036, .09, (x, yc, zc + .045), web, v=28); cil(.041, .02, (x, yc, zc + .012), ac, v=28); t = _pieza([(.028, 0), (.028, .03), (.030, .055), (.038, .072), (.047, .078), (.049, .076), (.040, .068), (.034, .05)], cr, 32); t.location = (x, yc, zc + .16); cil(.0285, .004, (x, yc, zc + .165), mat("hueco_v", (.006, .006, .006), 0, .9)); cil(.012, .03, (x + .055, yc + s * .055, zc + .11), web, (math.pi / 2, 0, 0), v=12); cil(.007, .05, (x - .03, yc - s * .056, zc + .12), ac, (math.pi / 2, 0, 0), v=6)
            tubo([(xc - .17, yc + s * .07, zc + .13), (xc, yc + s * .075, zc + .135), (xc + .17, yc + s * .07, zc + .13)], .007, ac)
        o = cil(.047, .15, (-.50, s * .075, .17), alu, (0, math.pi / 2, 0)); cil(.055, .012, (-.55, s * .075, .17), ac, (0, math.pi / 2, 0)); cil(.044, .07, (-.60, s * .075, .17), ne, (0, math.pi / 2, 0), r2=.036)
        for k in range(6): x = -.345 + .138 * k; tubo([(-.63, s * (.05 + .01 * k), .16 + .012 * k), (-.60, s * .15, .27 + .015 * k), (-.45 + .02 * k, s * .205, .42), (x - .05, s * .235, .425), (x, s * .225, .385)], .0045, cable, v=8)
    cil(.10, .035, (.45, 0, 0), ac, (0, math.pi / 2, 0)); cil(.055, .04, (.455, .05, .22), ac, (0, math.pi / 2, 0)); tubo([(.40, -.05, .28), (.50, -.05, .33), (.50, .02, .42), (.42, .05, .46)], .028, alu)
V12 = lambda: coleccion("v12", _v12)
def pon(me, p, r=(0, 0, 0), e=1, padre=None): o = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = r; o.scale = (e,) * 3; padre and setattr(o, "parent", padre); return o
MOTOR = (0, .93, .40)
def _chasis():
    ne = mat("lamina", (.020, .020, .022), .45, .42); al, ac, os_, br, cr = _metales(); P = lambda c, h, eje, d, g=.004: placa(c, h, g, eje, d, ne); rojo = mat("amortiguador", (.42, .03, .01), 0, .4)
    lat = [(-.80, .13), (-.80, .50), (-.62, .53), (-.47, .30), (.22, .30), (.40, .60), (.60, .60), (.60, .13)]
    for s in (-1, 1):
        for x in (.60, .77): P(lat, [(-.72, .43, .032), (-.63, .43, .032), (-.72, .34, .032), (-.63, .34, .030), (-.72, .25, .032), (-.63, .25, .030)] + fila(.36, .54, 3, .40, .026) + fila(.40, .54, 2, .50, .024), "x", s * x)
        P([(min(s * .6, s * .77), -.47), (max(s * .6, s * .77), -.47), (max(s * .6, s * .77), .22), (min(s * .6, s * .77), .22)], [(s * .685, -.40 + .089 * k, .032, 1.7) for k in range(7)], "z", .30)
        for y0, y1, z0, z1 in ((-.80, -.62, .50, .53), (-.62, -.47, .53, .30), (.22, .40, .30, .60), (.40, .60, .60, .60)): malla("tira", [(s * .60, y0, z0), (s * .77, y0, z0), (s * .77, y1, z1), (s * .60, y1, z1)], [(0, 1, 2, 3)], ne)
        P([(-1.86, .22), (-1.86, .42), (-1.45, .50), (-.80, .52), (-.80, .20), (-1.4, .20)], fila(-1.76, -.88, 9, .42, .030) + fila(-1.66, -.88, 8, .30, .034), "x", s * .36)
        P([(.60, .60), (1.70, .52), (1.70, .42), (1.45, .30), (1.45, .17), (.60, .17)], fila(.70, 1.60, 9, .52, .026) + fila(.72, 1.36, 6, .30, .040), "x", s * .53)
        malla("ceja", [(s * .53, .60, .60), (s * .60, .60, .60), (s * .58, 1.70, .52), (s * .53, 1.70, .52)], [(0, 1, 2, 3)], ne); malla("ceja", [(s * .36, -1.86, .42), (s * .44, -1.86, .42), (s * .44, -1.45, .50), (s * .36, -1.45, .50)], [(0, 1, 2, 3)], ne)
        P([(-.62, .13), (-.62, .36), (.55, .36), (.55, .13)], fila(-.54, .46, 9, .25, .036), "x", s * .11)
        for y0, xi, xr in ((-1.222, .36, .70), (1.302, .53, .69)):  # horquillas, resorte y masa
            for z0, z1 in ((.22, .23), (.45, .42)): [tubo([(s * xi, y0 + e * .17, z0), (s * (xi + xr) / 2, y0 + e * .08, (z0 + z1) / 2), (s * xr, y0, z1)], .014, ne, n=4) for e in (-1, 1)]
            tubo([(s * xr, y0, .20), (s * xr, y0, .45)], .024, alu_(), n=2); cil(.13, .03, (s * (xr - .01), y0, .326), ac, (0, math.pi / 2, 0)); a0, a1 = Vector((s * (xi + .02), y0 + .06, .56 if y0 < 0 else .58)), Vector((s * (xr - .08), y0 + .06, .25)); tubo([a0, (a0 + a1) / 2, a1], .020, rojo, n=2); K = 7; d = (a1 - a0); u = d.normalized().orthogonal(); w = d.normalized().cross(u); tubo([a0 + d * (.08 + .74 * j / (K * 8)) + .040 * (math.cos(math.tau * j / 8) * u + math.sin(math.tau * j / 8) * w) for j in range(K * 8 + 1)], .0055, ne, v=8, n=3)
    P([(-.77, -.80), (.77, -.80), (.77, .60), (-.77, .60)], [(s * (.24 + .2 * i), y, .045) for s in (-1, 1) for i in range(2) for y in (-.62, -.3, .02, .34)], "z", .13); P([(-.11, -.62), (.11, -.62), (.11, .55), (-.11, .55)], [(0, -.5 + .16 * k, .035) for k in range(6)], "z", .36)
    P([(-.77, .13), (-.77, .60), (.77, .60), (.77, .13)], fila(-.68, .68, 13, .54, .030) + fila(-.5, .5, 7, .27, .045), "y", .60); P([(-.77, .13), (-.77, .50), (.77, .50), (.77, .13)], fila(-.68, .68, 13, .44, .028) + [(s * .42, .28, .07) for s in (-1, 1)], "y", -.80)
    P([(-.44, .20), (-.44, .42), (.44, .42), (.44, .20)], fila(-.36, .36, 8, .36, .028) + fila(-.36, .36, 8, .27, .028), "y", -1.86); P([(-.44, -1.86), (.44, -1.86), (.44, -1.76), (-.44, -1.76)], fila(-.38, .38, 10, -1.81, .026), "z", .425); P([(-.36, -1.30), (.36, -1.30), (.36, -1.20), (-.36, -1.20)], fila(-.3, .3, 8, -1.25, .026), "z", .50)
    P([(-.53, .52), (.53, .52), (.53, .42), (.40, .17), (.22, .17), (.28, .40), (-.28, .40), (-.22, .17), (-.40, .17), (-.53, .42)], fila(-.44, .44, 9, .47, .024) + [(s * x, z, .024) for s in (-1, 1) for x, z in ((.40, .38), (.35, .30), (.31, .22))], "y", 1.70); P([(-.53, .60), (.53, .60), (.53, .68), (-.53, .68)], fila(-.46, .46, 11, .64, .024), "z", .60)
    liso(caja(-.32, .32, -1.78, -1.70, .16, .50, ac)); liso(caja(-.33, .33, -1.15, -.84, .24, .46, alu_()))
    vo = vacio((-.36, -.36, .60)); vo.rotation_euler = (D(68), 0, 0); [setattr(o, "parent", vo) for o in (tubo([(.185 * math.cos(t), .185 * math.sin(t), 0) for t in [math.tau * k / 24 for k in range(25)]], .012, mat("aro_v", (.03, .016, .010), 0, .5), n=3), cil(.035, .02, (0, 0, 0), ac), *[tubo([(0, 0, 0), (.185 * math.cos(t), .185 * math.sin(t), 0)], .007, ac, n=2) for t in (D(90), D(210), D(330))], tubo([(0, 0, 0), (0, 0, -.45)], .012, ac, n=2))]
    [liso(caja(-.36 + k * .09 - .025, -.36 + k * .09 + .025, -.70, -.68, .22, .30, ac)) for k in (-1, 0, 1)]; tubo([(.0, -.10, .36), (.0, -.12, .52)], .008, cr, n=2); bola(.022, (0, -.12, .53), mat("perilla", (.01, .01, .01), 0, .3))
_alu = {}
def alu_(): return mat("alu_c", (.42, .43, .44), .9, .38)
def chasis(p=(0, 0, 0), giro=0, motor=True):
    b, ru = acompana("miura", (0, 0, 0), 0, "miura"); [bpy.data.objects.remove(o) for o in list(b.children) if o not in ru]; pon(coleccion("chasis", _chasis), (0, 0, 0), padre=b); motor and pon(V12(), MOTOR, padre=b); b.location = p; b.rotation_euler = (0, 0, D(giro)); return b, ru
def cristal(col=(.95, .30, .05), k=.24):  # carrocería transparente
    g = bpy.data.materials.new("cristal"); g.use_nodes = True; N, L = g.node_tree.nodes, g.node_tree.links; N.clear(); s = N.new("ShaderNodeOutputMaterial"); tr = N.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (.975, .97, .965, 1); gl = N.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = .32; gl.inputs[0].default_value = (*col, 1); mx = N.new("ShaderNodeMixShader"); f = N.new("ShaderNodeLayerWeight"); f.inputs[0].default_value = k; L.new(f.outputs["Facing"], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], s.inputs[0]); return g
def transparente(obs, g):
    for o in obs: [o.data.materials.__setitem__(i, g) for i in range(len(o.data.materials))]
def faros_m(b, w):  # prende los faros del Miura
    m = luminoso("faro_on", (1, .90, .70), 9); ro = luminoso("calavera", (1, .03, .01), 5)
    for o in b.children_recursive:
        if o.name.startswith("tapa"): [o.data.materials.__setitem__(i, ro) for i, q in enumerate(o.data.materials) if q and q.name.split(".")[0] in ("mica", "luz_faro")]; continue
        for i, q in enumerate(o.data.materials if o.type == "MESH" else ()):
            if q and q.name.startswith("luz_faro"): o.data.materials[i] = m
    [setattr(foco_calle((s * .58, -2.06, .50), (s * .75, -11, .05), w), "parent", b) for s in (-1, 1)]
def maqueta(T, ca):  # el Miura a escala, sobre el dibujo
    b, _ = acompana("miura", (*ca["pos"], .0032) if ca else (.36, .25, .003), ca["giro"] if ca else 218, ca.get("color", "miura") if ca else "miura"); b.scale = (.085,) * 3; return b
def abre(b, n, f0, f1, a0, a1, eje=(0, 2.02, .42)):  # la tapa trasera, con bisagra atrás; ángulos en grados
    t = next(o for o in b.children if o.name.startswith("tapa")); h = vacio(eje); h.parent = b; t.parent = h; t.matrix_parent_inverse = Matrix(); t.location = -Vector(eje)
    for f in range(-1, n + 2, 1): u = min(max((f - f0) / max(1, f1 - f0), 0), 1); u = u * u * (3 - 2 * u); h.rotation_euler = (-D(a0 + (a1 - a0) * u), 0, 0); h.keyframe_insert("rotation_euler", frame=f)
    return h
def sin_motor(b): [bpy.data.objects.remove(o) for o in list(b.children_recursive) if o.name.startswith("motor")]  # quita el motor de fábrica del modelo, para poner el nuestro
def hueco(b, que="motor"):  # lo que hay debajo de la tapa: paredes negras y el motor, o los costales del peso falso
    sin_motor(b); ne = mat("hueco", (.018, .018, .02), .1, .6); P = [caja(-.62, .62, .60, 1.85, .16, .18, ne), caja(-.66, .66, .56, .60, .16, .80, ne), caja(-.60, .60, 1.80, 1.84, .16, .52, ne)] + [caja(min(s * .56, s * .60), max(s * .56, s * .60), .60, 1.82, .16, .60, ne) for s in (-1, 1)]; [setattr(o, "parent", b) for o in P]
    if que == "motor": return pon(V12(), MOTOR, padre=b)
    if que == "nada": return
    co = ruido_mat("costal", (.30, .22, .12), (.42, .32, .19), 60., rel=.5); pl = mat("plomo", (.20, .21, .23), .8, .5); cu = mat("cuerda", (.45, .34, .18), 0, .9); random.seed(5)
    for k, (x, y, z, r) in enumerate(((-.30, .85, .30, 8), (.12, .82, .30, -6), (.36, 1.12, .30, 84), (-.28, 1.22, .30, 95), (.04, 1.20, .30, 3), (-.12, .96, .47, 20), (.22, 1.10, .47, -30))):
        s = bola(.19, (x, y, z), co, (1.05, .72, .50), 48, 24); s.rotation_euler = (0, D(random.uniform(-6, 6)), D(r)); d = bpy.data.textures.new("c", "CLOUDS"); d.noise_scale = .09; m = s.modifiers.new("d", "DISPLACE"); m.texture = d; m.strength = .045; s.parent = b; q = cil(.035, .05, (.195, 0, 0), co, (0, math.pi / 2, 0), v=16, r2=.055); q.parent = s; q = cil(.034, .014, (.183, 0, 0), cu, (0, math.pi / 2, 0), v=16); q.parent = s
    for k in range(5): q = liso(caja(-.10, .10, -.045, .045, 0, .06, pl)); q.location = (-.42 + .21 * k, 1.58 + .02 * (k % 2), .18); q.rotation_euler = (0, 0, D(3 * (k % 3) - 3)); q.parent = b
def flashes(T, mira=(0, 0, .6)):
    for k, f in enumerate(T.get("flash", [])):
        x, y = T["destellos"][k % len(T["destellos"])]; l = luz((x, y, 1.7), mira, 0, (1, .97, .92), (.22, .22)).data
        for fr, e in ((-1, 0), (f - 1, 0), (f, 1000), (f + 1, 440), (f + 3, 40), (f + 6, 0)): l.energy = e; l.keyframe_insert("energy", frame=fr)
def loft(R, m, v=20, tapa=True):  # cuerpo por secciones: (x, y, z, medio ancho, medio fondo, cuadratura)
    vs = []
    for x, y, z, a_, b_, *e in R:
        e = e[0] if e else 1.
        for k in range(v): t = math.tau * k / v; c, q = math.cos(t), math.sin(t); vs.append((x + a_ * math.copysign(abs(c) ** e, c), y + b_ * math.copysign(abs(q) ** e, q), z))
    n = len(R); o = malla("cuerpo", vs, [(v * i + k, v * i + (k + 1) % v, v * i + v + (k + 1) % v, v * i + v + k) for i in range(n - 1) for k in range(v)] + ([tuple(range(v - 1, -1, -1)), tuple(range(v * n - v, v * n))] if tapa else []), m); q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 1; [setattr(f, "use_smooth", True) for f in o.data.polygons]; return o
def miembro(P, R, m, v=12):  # brazo o pierna: tubo con grueso variable
    P = [Vector(p) for p in P]; vs = []; u = None
    for i, q in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = (Vector((1, 0, 0)) - t * t.x if u is None else u - t * u.dot(t)).normalized(); w = t.cross(u); vs += [tuple(q + R[i] * (math.cos(math.tau * k / v) * u + math.sin(math.tau * k / v) * w)) for k in range(v)]
    n = len(P); o = malla("miembro", vs, [(v * i + k, v * i + (k + 1) % v, v * i + v + (k + 1) % v, v * i + v + k) for i in range(n - 1) for k in range(v)] + [tuple(range(v - 1, -1, -1)), tuple(range(v * n - v, v * n))], m); q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = 1; [setattr(f, "use_smooth", True) for f in o.data.polygons]; return o
def figura(k, ropa, pant, camisa=(.70, .69, .65), corbata=None, piel=(.46, .27, .18), pelo=(.03, .018, .010), pose="abajo", mujer=False, sombrero=None, abrigo=False):  # una persona de los sesenta, vestida
    def a():
        te, pa, ca, pi, pe, za = mat("tela_f", ropa, 0, .92, Sheen_Weight=.25), mat("tela_p", pant, 0, .92), mat("camisa_f", camisa, 0, .8), mat("piel_f", piel, 0, .55, Subsurface_Weight=.08), mat("pelo_f", pelo, 0, .55), mat("zapato", (.02, .013, .01), 0, .35); e = .9 if mujer else 1.
        if mujer:
            loft([(0, 0, .52, .215, .165), (0, 0, .70, .20, .155), (0, .005, .90, .175, .13), (0, .0, 1.04, .125, .095), (0, -.012, 1.20, .155, .118), (0, 0, 1.32, .165, .095), (0, .01, 1.40, .10, .065), (0, .012, 1.43, .052, .05)], te, 24); [miembro([(s * .07, 0, .62), (s * .066, -.005, .46), (s * .064, .012, .30), (s * .060, .005, .12), (s * .060, 0, .07)], [.066, .052, .050, .030, .030], mat("media", tuple(q * .9 for q in piel), 0, .5)) for s in (-1, 1)]; [loft([(s * .06, -.03, 0, .034, .085), (s * .06, -.03, .035, .036, .085), (s * .06, .005, .075, .032, .045)], za, 14) for s in (-1, 1)]
        else:
            z0 = .50 if abrigo else .80
            loft(([(0, 0, z0, .225, .155), (0, 0, .66, .215, .15)] if abrigo else [(0, 0, z0, .195, .135)]) + [(0, .0, .92, .185, .130), (0, 0, 1.05, .172, .118), (0, -.006, 1.20, .192, .128), (0, -.004, 1.33, .212, .118, .9), (0, .006, 1.42, .165, .090), (0, .012, 1.475, .080, .066), (0, .012, 1.49, .060, .056)], te, 24)
            for s in (-1, 1): miembro([(s * .088, .0, .92), (s * .096, -.004, .68), (s * .102, .0, .46), (s * .106, .008, .22), (s * .108, .004, .06)], [.098, .086, .070, .064, .062], pa); loft([(s * .112, -.045, 0, .046, .135, .85), (s * .112, -.045, .035, .046, .130, .85), (s * .112, -.005, .075, .040, .070)], za, 16)
            y = lambda z: -.118 - .012 * math.sin((z - 1.05) * 6); malla("pechera", [(0, y(1.08) - .016, 1.08), (-.058, y(1.33) - .006, 1.38), (-.040, -.052, 1.475), (.040, -.052, 1.475), (.058, y(1.33) - .006, 1.38)], [(0, 4, 3, 2, 1)], ca)
            if corbata: malla("corbata", [(-.004, y(1.08) - .024, 1.09), (-.021, y(1.2) - .024, 1.16), (-.012, -.110, 1.42), (.012, -.110, 1.42), (.021, y(1.2) - .024, 1.16), (.004, y(1.08) - .024, 1.09)], [(0, 5, 4, 3, 2, 1)], mat("corbata", corbata, 0, .6))
        w = .165 if mujer else .205; dz = -.06 if mujer else 0; ho = 1.40 + dz
        for s in (-1, 1):
            q = pose if (s > 0 or pose in ("cruzados", "foto")) else "abajo"
            H, C, M_ = (s * w, .005, ho), (s * (w + .055), .020, ho - .29), (s * (w + .035), -.075, ho - .545)
            if q == "cruzados": C, M_ = (s * (w + .055), -.035, ho - .27), (-s * .05, -.205, ho - .24 - .03 * s)
            if q == "foto": C, M_ = (s * (w + .11), -.16, ho - .20), (s * .055, -.225, ho + .175)
            if q == "barbilla": C, M_ = (s * (w + .03), -.115, ho - .27), (s * .035, -.170, ho + .055)
            if q == "senala": C, M_ = (s * (w + .06), -.23, ho - .10), (s * (w + .02), -.50, ho - .04)
            if q == "bolsillo": M_ = (s * (w + .005), -.055, ho - .50)
            H, C, M_ = map(Vector, (H, C, M_)); miembro([H + Vector((-s * .05, 0, .012)), H.lerp(C, .12), H.lerp(C, .55), C, C.lerp(M_, .5), M_], [.056 * e, .066 * e, .056 * e, .050 * e, .044 * e, .040 * e], te); d = (M_ - C).normalized(); miembro([M_ - d * .01, M_ + d * .035, M_ + d * .085, M_ + d * .125], [.028, .037, .036, .016], pi, 10)
        b = vacio((0, 0, dz)); L = [miembro([(0, .012, 1.44), (0, .004, 1.50), (0, -.004, 1.56)], [.056 * e, .050 * e, .050 * e], pi), loft([(0, -.030, 1.535, .030, .030), (0, -.026, 1.550, .046, .056), (0, -.014, 1.585, .061, .080), (0, -.004, 1.635, .070, .092), (0, .0, 1.685, .074, .097), (0, .004, 1.735, .068, .090), (0, .006, 1.768, .042, .056)], pi, 22), miembro([(0, -.088, 1.672), (0, -.103, 1.645), (0, -.112, 1.625), (0, -.092, 1.612)], [.008, .010, .014, .009], pi, 8)] + [bola(.017, (s * .073, .004, 1.650), pi, (.45, .8, 1.3), 10, 8) for s in (-1, 1)] + [bola(.0095, (s * .028, -.086, 1.670), mat("ojo_f", (.02, .015, .012), 0, .2), (1.1, .5, .7), 8, 6) for s in (-1, 1)] + [caja(s * .030 - .016, s * .030 + .016, -.0975, -.088, 1.689, 1.694, pe) for s in (-1, 1)] + [caja(-.022, .022, -.0955, -.085, 1.583, 1.588, mat("labio", (.35, .10, .08) if not mujer else (.50, .03, .03), 0, .5))]
        if mujer: L += [loft([(0, .045, 1.545, .066, .040), (0, .035, 1.60, .088, .078), (0, .024, 1.67, .098, .098), (0, .016, 1.74, .094, .106), (0, .012, 1.80, .070, .082), (0, .014, 1.83, .030, .038)], pe, 20)]
        else: L += [loft([(0, .058, 1.585, .052, .034), (0, .036, 1.64, .074, .064), (0, .022, 1.70, .080, .084), (0, .010, 1.745, .078, .098), (0, .008, 1.778, .056, .072), (0, .008, 1.79, .024, .030)], pe, 20)]
        if sombrero: L += [loft([(0, .004, 1.742, .135, .155), (0, .004, 1.748, .138, .158), (0, .004, 1.752, .088, .108), (0, .006, 1.80, .082, .102), (0, .006, 1.845, .070, .090, .9), (0, .006, 1.850, .030, .045)], mat("fieltro_f", sombrero, 0, .95), 24)]
        if pose == "foto": cm, ac = mat("camara_f", (.02, .02, .02), .2, .4), mat("camara_g", (.5, .5, .5), .9, .3); L += [caja(-.065, .065, -.165, -.115, 1.625, 1.705, cm), caja(-.066, .066, -.166, -.114, 1.690, 1.715, ac), cil(.027, .05, (0, -.185, 1.66), cm, (math.pi / 2, 0, 0), v=20), cil(.050, .02, (.085, -.150, 1.76), ac, (math.pi / 2, 0, 0), v=20, r2=.03)]
        [setattr(o, "parent", b) for o in L]
    return coleccion(f"figura{k}", a)
_GE = []
def gente():
    f = os.path.join(MO, "gente.blend")
    if os.path.exists(f):  # personas realistas
        with bpy.data.libraries.load(f) as (a, b): b.objects = [n for n in a.objects if n.startswith("persona")]
        r = []
        for k in range(len(b.objects)): c = bpy.data.collections.new(f"persona{k}"); c.objects.link(next(o for o in b.objects if o.name.split(".")[0] == f"persona{k}")); r.append(c)
        return r
    g, n, c, az, ve, be = (.10, .10, .11), (.022, .023, .028), (.13, .085, .05), (.03, .045, .09), (.07, .08, .05), (.42, .34, .22); m = (.30, .17, .11)
    return [figura(0, g, g, corbata=(.25, .02, .02), pose="barbilla"), figura(1, az, az, corbata=(.05, .05, .06), pose="cruzados", pelo=(.10, .06, .03)), figura(2, (.40, .06, .05), (.4, .06, .05), mujer=True, pose="cruzados", pelo=(.16, .08, .03)), figura(3, be, n, corbata=(.03, .06, .15), sombrero=(.12, .09, .06), abrigo=True, pose="bolsillo"), figura(4, n, n, corbata=(.4, .4, .38), pose="foto"), figura(5, (.08, .19, .24), n, mujer=True, pose="senala", pelo=(.45, .30, .12)), figura(6, c, g, corbata=(.10, .03, .02), pose="senala", piel=m), figura(7, ve, be, pose="abajo", pelo=(.22, .20, .18)), figura(8, (.62, .56, .44), n, mujer=True, pose="abajo", pelo=(.02, .014, .010)), figura(9, g, n, corbata=(.02, .02, .02), pose="cruzados", pelo=(.28, .27, .26))]
def publico(L):  # [x, y, hacia dónde mira (grados), cuál persona (opcional)]
    ge = gente(); random.seed(12); [repite(ge[q[0] if q else (k * 7 + int(abs(x) * 3)) % 10], (x, y, 0), D(g) + random.uniform(-.3, .3), random.uniform(.95, 1.05)) for k, (x, y, g, *q) in enumerate(L)]
def ronda(cx, cy, rx, ry, n, a0=0, a1=360, filas=1, sem=3):  # gente alrededor de algo, viendo al centro
    R_ = random.Random(sem); r = []
    for f in range(filas):
        for k in range(n):
            t = D(a0 + (a1 - a0) * (k + R_.uniform(.1, .9)) / n); e = 1 + f * .20 + R_.uniform(-.03, .05); x, y = cx + rx * e * math.cos(t), cy + ry * e * math.sin(t); r.append((x, y, math.degrees(math.atan2(cy - y, cx - x)) + 90))
    return r
def salon(T):  # un salón del automóvil de los sesenta: Turín 1965 o Ginebra 1966
    n = T["cuadros"]; random.seed(4); al = mat("alfombra", T.get("alfombra", (.10, .018, .016)), 0, .95, Sheen_Weight=.3); pi = mat("piso", (.33, .30, .26), 0, .35); plano(-30, 30, -24, 14, 0, pi); caja(-4.6, 4.6, -3.2, 3.4, 0, .07, al); caja(-4.65, 4.65, -3.25, 3.45, 0, .05, mat("filo", (.55, .42, .2), .9, .35)); mu = ruido_mat("tela", (.50, .47, .40), (.57, .54, .46), .8, rel=.05); os_ = mat("panel", T.get("panel", (.035, .055, .10)), 0, .7)
    caja(-30, 30, 9.6, 9.8, 0, 9, mu); caja(-30.2, -30, -24, 10, 0, 9, mu); caja(30, 30.2, -24, 10, 0, 9, mu); caja(-4.6, 4.6, 3.6, 3.75, 0, 3.0, os_); bl = mat("letrero", (.86, .82, .70), 0, .4, Emission_Strength=.6); bl.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, .92, .75, 1)
    texto(T["letrero"], (0, 3.56, 2.32), T.get("alto", .62), bl, grosor=.03); T.get("letrero2") and texto(T["letrero2"], (0, 3.56, 1.70), .24, bl, grosor=.015); texto(T.get("salon", "SALONE DELL'AUTOMOBILE"), (0, 9.5, 6.9), 1.15, mat("letra_g", (.30, .045, .03), 0, .5), grosor=.05)
    te = [(.45, .05, .03), (.05, .12, .28), (.60, .44, .08), (.08, .22, .12)]
    for k, (x, t, c, nom) in enumerate(((-13.5, "giulia", "rojo", "MILANO"), (13.5, "mustang", "azul", "DETROIT"), (-22, "sedan", "blanco", "TORINO"), (22, "giulia", "gris", "PARIGI"))):  # los otros puestos
        caja(x - 3.6, x + 3.6, 3.2, 8.6, 0, .06, mat("alf", (.08, .07, .065), 0, .95)); caja(x - 3.6, x + 3.6, 8.7, 8.8, 0, 2.7, mat("p", te[k], 0, .7)); texto(nom, (x, 8.66, 2.1), .55, bl, grosor=.02); (giulia((x, 5.6, .06), 58, pintura=PR.pinta(c)) if t == "giulia" else acompana(t, (x, 5.6, .06), 58, c)); luz((x, 3.6, 5.2), (x, 5.8, .4), 210, (1, .9, .75), (2.2, 1))
    for y in range(-21, 10, 5): caja(-30, 30, y - .07, y + .07, 7.6, 7.75, mat("viga", (.3, .3, .29), .5, .5)); [cil(.30, .30, (x, y, 7.2), mat("campana", (.05, .05, .05), .3, .5), r2=.10) and bola(.12, (x, y, 7.05), luminoso("foco", (1, .84, .6), 14)) for x in range(-27, 28, 6)]
    caja(-30, 30, -24, 14, 9, 9.1, mat("techo", (.20, .19, .17), 0, .95)); gu = [("FRANCE", (.03, .07, .3)), ("ITALIA", (.03, .22, .07)), ("SUISSE", (.45, .02, .02))]
    for k in range(-9, 10): m = mat("banderin", [(.03, .20, .06), (.62, .60, .54), (.45, .02, .02), (.62, .60, .54)][k % 4], 0, .9); malla("banderin", [(k * 1.5 - .42, 6.6, 8.2), (k * 1.5 + .42, 6.6, 8.2), (k * 1.5 + .42, 6.65, 6.5 + .02), (k * 1.5, 6.6, 6.0), (k * 1.5 - .42, 6.65, 6.52)], [(0, 1, 2, 3, 4)], m)
    la = mat("laton", (.75, .56, .25), 1, .25); co = mat("cordon", (.30, .015, .02), 0, .8); PO = [(-4.3, 3.1), (-4.3, .6), (-4.3, -1.5), (-3.4, -2.95), (-1.2, -2.95), (1.2, -2.95), (3.4, -2.95), (4.3, -1.5), (4.3, .6), (4.3, 3.1)]
    for x, y in PO: cil(.13, .03, (x, y, .085), la); cil(.02, .85, (x, y, .5), la, v=16); bola(.036, (x, y, .95), la)
    [tubo([(*p, .88), ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .62), (*q, .88)], .018, co, n=8) for p, q in zip(PO, PO[1:])]
    if T.get("que") == "chasis": b, _ = chasis((0, .2, .07), T.get("giro", 28)); plano(-2.5, 2.5, -2.2, 2.6, .072, mat("espejo", (.10, .10, .10), .3, .12))
    else:
        b, _ = acompana("miura", (0, .2, .07), T.get("giro", 28), T.get("color", "miura")); ab = T.get("abre"); (hueco(b, T.get("dentro", "lastre")), abre(b, n, *ab)) if ab else None
    if T.get("candado"): _candado(b)
    publico(T.get("gente") or ronda(0, 0, 5.4, 4.0, 24, 150, 390) + ronda(-13.5, 5, 4.2, 3.2, 8, 180, 360, sem=5) + ronda(13.5, 5, 4.2, 3.2, 8, 180, 360, sem=6)); suelta(); flashes(T)
    luz((-3.4, -3.2, 5.6), (0, .2, .5), 330, (1, .90, .76), (1.6, 1.6)); luz((3.8, -1.2, 5.4), (0, .2, .5), 250, (1, .94, .84), (1.4, 1.4)); luz((0, 2.6, 5.0), (0, .4, .6), 200, (1, .86, .66), (4.5, .5)); luz((0, 0, 8.6), (0, 0, 0), 900, (1, .9, .76), (24, 12)); mundo((.6, .5, .4), .10); return 0
def _candado(b):  # un candado simbólico colgado de la tapa
    la = mat("laton_c", (.62, .43, .14), 1, .28); g = vacio((0, 2.19, .60)); g.parent = b; q = liso(caja(-.035, .035, -.014, .014, -.075, -.01, la), 3); q.parent = g; q = tubo([(-.022, 0, -.012), (-.022, 0, .025), (0, 0, .046), (.022, 0, .025), (.022, 0, -.012)], .006, U.cromo); q.parent = g; q = cil(.007, .004, (0, .016, -.045), mat("ojo", (.01, .01, .01), 0, .6), (math.pi / 2, 0, 0)); q.parent = g
def fantasma(T):  # el coche transparente: dónde va el motor y cómo lo acuestan; con el Mini al lado si se pide
    n = T["cuadros"]; al, ac, os_, br, cr = _metales(); b, ru = acompana("miura", (T.get("x", 0), 0, 0), T.get("giro", 0), "miura"); sin_motor(b); g = cristal(); transparente([o for o in b.children if o not in ru], g); m = pon(V12(), MOTOR, padre=b)
    if T.get("gira"):  # primero a lo largo, como todos; luego atravesado
        f0, f1 = T["gira"]
        for f in range(-1, n + 2): u = min(max((f - f0) / (f1 - f0), 0), 1); u = u * u * (3 - 2 * u); m.rotation_euler = (0, 0, D(-90) * (1 - u)); m.location = (0, .78 + .15 * u, .40 + .30 * math.sin(math.pi * u)); [m.keyframe_insert(q, frame=f) for q in ("rotation_euler", "location")]
    if T.get("mini"):
        x, y, r = T["mini"]; an = set(bpy.data.objects); q = otro("mini.glb", 3.05, (x, y, 0), r); transparente([o for o in q.children if o.type == "MESH"], cristal((.35, .62, .95), .26)); alu = alu_(); e = vacio((0, -1.05, .42)); e.parent = q; ch = luminoso("cuatro", (1, .30, .04), .55); ch.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.5, .12, .02, 1)
        for o in [liso(caja(-.27, .27, -.10, .10, -.08, .24, ch)), liso(caja(-.27, .27, -.085, .085, .24, .32, ac)), liso(caja(-.30, .24, -.14, .16, -.24, -.08, alu)), cil(.05, .12, (-.06, .15, .24), ac), cil(.09, .05, (.31, 0, 0), ac, (0, math.pi / 2, 0)), cil(.10, .05, (.02, .02, .37), os_)] + [cil(.05, .30, (-.20 + .133 * k, 0, .13), ac, v=24) for k in range(4)]: o.parent = e
    pi = mat("piso", (.040, .040, .044), 0, .28); plano(-30, 30, -30, 30, 0, pi); luz((-3.4, 1.6, 3.6), (0, .6, .4), 240, (1, .9, .78), (.6, 3.4)); luz((3.8, 2.4, 2.6), (0, .6, .4), 170, (.70, .83, 1), (.6, 3.4)); luz((0, -.6, 4.6), (0, 0, .4), 260, (1, .94, .88), (1.4, 6)); luz((0, -4.8, 1.4), (0, 0, .5), 70, (.8, .88, 1), (3, .6)); mundo((.30, .28, .30), .16)
def doce(T):  # doce pistones en V trabajando
    PR._estudio(1.15); m = _metales(); R_, H = .082, .062 * 2; n = T["cuadros"]; b = vacio((0, 0, .34)); ord_ = [0, 5, 3, 1, 4, 2]
    for k in range(6):
        for s in (-1, 1): r, top = cilindro(0, (k - 2.5) * .205 + s * .012, R_, H, .24, n, T.get("vueltas", .012), math.tau * ord_[k] / 3 - s * D(30), m, base=b, giro=s * D(30), cabeza=False)
    v = cristal((.75, .85, 1), .22)
    for o in list(bpy.data.objects):
        if o.name.startswith("camisa"): o.data.materials[0] = v
def _palma():
    tr = ruido_mat("tronco_p", (.12, .085, .05), (.22, .16, .10), 6., rel=.8); ho = mat("palma", (.03, .085, .02), 0, .7); tubo([(0, 0, 0), (.10, .03, 2.5), (.05, .10, 5.4), (0, .12, 7.4)], .17, tr, v=14); random.seed(3)
    for k in range(26):
        t = math.tau * k / 26 * 1.618; e = random.uniform(.1, 1.0); L_ = random.uniform(2.3, 3.0); pts = [Vector((0, .12, 7.4)) + Vector((math.cos(t) * L_ * u * math.cos(e * .5), math.sin(t) * L_ * u * math.cos(e * .5), (1.1 - e) * 1.5 * u - 2.1 * u * u * (.6 + .4 * e))) for u in [j / 9 for j in range(10)]]; tubo(pts, .018, ho, v=5, n=1); la = Vector((-math.sin(t), math.cos(t), 0))
        for j in range(1, 28):
            u = j / 28; i = min(8, int(u * 9)); p = pts[i].lerp(pts[i + 1], u * 9 - i); w = .55 * math.sin(math.pi * min(1, .15 + u * .85)) + .06
            for s in (-1, 1): q = p + s * la * w + Vector((math.cos(t) * .22, math.sin(t) * .22, -.30 * w)); malla("h", [tuple(p), tuple(p + Vector((math.cos(t) * .05, math.sin(t) * .05, 0))), tuple(q)], [(0, 1, 2)], ho)
def casino(T):  # la plaza del casino de Montecarlo, de noche, con el Miura rodeado de gente
    n = T["cuadros"]; random.seed(9); asf = mat("adoquin", (.10, .09, .085), 0, .38); tex(asf, ES + "/asfalto.jpg", tinte=(.40, .36, .33)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-40, 40, -40, 9, 0, asf, .3); pie = ruido_mat("fachada", (.62, .50, .34), (.70, .58, .41), .7, rel=.10); mol = mat("moldura", (.72, .62, .46), 0, .7); ve = luminoso("ventana", (1, .62, .26), 1.7); os_ = mat("vano", (.02, .02, .025), 0, .2); cob = mat("cobre", (.09, .16, .13), .2, .6); Y = 13.
    caja(-24, 24, 9, 13, 0, .16, mat("banqueta", (.34, .30, .25), 0, .6)); [caja(-6 + .3 * k, 6 - .3 * k, 10.4 + .35 * k, 13, .16 + .14 * k, .30 + .14 * k, mol) for k in range(4)]; caja(-24, 24, Y, Y + 8, 0, 10.5, pie)
    def arco(x, z, w, h, y=Y): pts = [(x - w / 2, z)] + [(x - w / 2 * math.cos(math.pi * k / 16), z + h - w / 2 + w / 2 * math.sin(math.pi * k / 16)) for k in range(17)] + [(x + w / 2, z)]; malla("ventana", [(a_, y - .03, b_) for a_, b_ in pts], [tuple(range(len(pts)))], ve); tubo([(a_, y - .06, b_) for a_, b_ in pts], .09, mol, v=8, n=2); [caja(x - .03, x + .03, y - .07, y - .03, z, z + h - .05, os_), caja(x - w / 2, x + w / 2, y - .07, y - .03, z + h * .5, z + h * .5 + .05, os_)]
    for x in [-22 + 3.4 * k for k in range(14)]:
        if abs(x) > 5: arco(x, .9, 1.7, 3.6); arco(x, 6.0, 1.5, 2.9)
        caja(x + 1.42, x + 1.98, Y - .16, Y, .2, 9.6, mol); caja(x + 1.3, x + 2.1, Y - .24, Y, 9.2, 9.7, mol)
    for z, s in ((5.2, .28), (9.7, .45), (10.4, .30)): caja(-24.3, 24.3, Y - s, Y, z, z + .26, mol)
    for k in range(-60, 61): caja(k * .4 - .05, k * .4 + .05, Y - .25, Y - .12, 10.66, 11.25, mol)
    caja(-24.2, 24.2, Y - .3, Y - .06, 11.25, 11.4, mol); caja(-6.4, 6.4, Y - 1.6, Y, 0, 12.6, pie); caja(-6.7, 6.7, Y - 1.95, Y, 12.6, 13.0, mol); [arco(x, 1.0, 2.2, 4.6, Y - 1.6) for x in (-3.6, 0, 3.6)]; [arco(x, 7.0, 2.0, 3.8, Y - 1.6) for x in (-3.6, 0, 3.6)]; [cil(.26, 11.2, (x, Y - 1.85, 6.4), mol, v=24, r2=.22) for x in (-5.8, -1.8, 1.8, 5.8)]
    re = bola(.78, (0, Y - 1.7, 13.9), luminoso("reloj", (1, .88, .62), 2.4), (1, .12, 1)); tubo([(.82 * math.cos(t), Y - 1.8, 13.9 + .82 * math.sin(t)) for t in [math.tau * k / 24 for k in range(25)]], .10, mol, n=2); caja(-1.4, 1.4, Y - 1.6, Y - .4, 13, 15.1, pie); [caja(-.03, .03, Y - 1.86, Y - 1.82, 13.9, 14.45, os_), caja(-.02, .40, Y - 1.86, Y - 1.82, 13.87, 13.93, os_)]
    for s in (-1, 1): caja(s * 8.6 - 2.1, s * 8.6 + 2.1, Y - .9, Y + 3, 10.5, 15.0, pie); [arco(s * 8.6 + d, 11.4, .95, 2.4, Y - .9) for d in (-1.2, 0, 1.2)]; c = _pieza([(2.5, 0), (2.45, .5), (2.0, 1.7), (1.2, 2.7), (.45, 3.2), (.40, 4.0), (.10, 4.6), (0, 5.4)], cob, 32); c.location = (s * 8.6, Y + .9, 15.0)
    texto("CASINO", (0, Y - 1.70, 6.25), .74, luminoso("neon", (1, .75, .38), 6), grosor=.04); pa = coleccion("palma", _palma); [repite(pa, (x, y, .1), x, e) for x, y, e in ((-9.5, 9.6, 1.0), (9.5, 9.6, 1.05), (-16, 9.2, .92), (16, 9.2, 1.), (-14, -7, 1.1), (15, -6, 1.0), (-22, 2, 1.1), (22, 3, 1.05))]
    ja = ruido_mat("seto", (.02, .055, .015), (.05, .10, .025), 9., rel=.8); fl = mat("flor", (.55, .03, .05), 0, .7)
    for s in (-1, 1): caja(s * 13 - 3.2, s * 13 + 3.2, 4.6, 7.4, 0, .5, ja); [bola(.09, (s * 13 + random.uniform(-3, 3), 4.55 + random.uniform(0, 2.8), .55), fl, a=8, b=6) for _ in range(90)]
    fe = mat("fierro", (.02, .03, .025), .5, .5)
    for x, y in ((-7.4, 8.4), (7.4, 8.4), (-7.4, -5), (7.4, -5), (-17, 6), (17, 6)): cil(.06, 3.7, (x, y, 1.9), fe, v=14, r2=.045); [bola(.19, (x + d, y, 3.75 + (0 if d else .3)), luminoso("farol", (1, .80, .48), 16), a=20, b=12) for d in (-.45, 0, .45)]; caja(x - .45, x + .45, y - .02, y + .02, 3.52, 3.57, fe); l = bpy.data.lights.new("farol", "POINT"); l.energy = 190; l.color = (1, .78, .48); l.shadow_soft_size = .25; o = bpy.data.objects.new("farol", l); bpy.context.scene.collection.objects.link(o); o.location = (x, y - .5, 3.6)
    b, _ = acompana("miura", (0, 0, 0), T.get("giro", 32), T.get("color", "miura")); T.get("faros") and faros_m(b, 420)
    for t, x, y, g, c in (("giulia", -8.2, 5.8, 74, "rojo"), ("sedan", 8.6, 5.6, -70, "blanco"), ("mustang", -14.2, 1.0, 95, "azul"), ("giulia", 14, -1.5, -95, "gris")): giulia((x, y, 0), g, pintura=PR.pinta(c)) if t == "giulia" else acompana(t, (x, y, 0), g, c)
    publico(T.get("gente") or ronda(0, 0, 3.4, 3.4, 17, 40, 235, filas=3) + ronda(0, 10.5, 4.5, .9, 9, 0, 360, sem=7)); suelta(); flashes(T)
    for x in (-12, -4, 4, 12): luz((x, Y - 3.5, .5), (x, Y, 7), 260, (1, .74, .42), (1.4, .4))
    luz((-3, -3, 6.5), (0, 0, .5), 260, (1, .86, .66), (2.2, 2.2)); luz((4.5, -1, 5), (0, 0, .5), 150, (.72, .82, 1), (2, 2)); mundo((.045, .075, .20), .55); return 0
def aire(T):  # el aire se mete debajo y levanta la trompa
    n = T["cuadros"]; v = T.get("v", 2.); g = T.get("sube", 1.5); h = .045; f0, f1 = T.get("cuando", [int(n * .2), int(n * .7)]); asf = mat("asf", (.2, .2, .2), 0, .8); tex(asf, ES + "/asfalto.jpg", tinte=(.40, .39, .38)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-5.4, 5.4, -900, 200, 0, asf, .28); ra = mat("raya", (.68, .66, .58), 0, .7); [plano(x - .07, x + .07, -900, 200, .004, ra) for x in (-4.9, 4.9)]; [plano(1.9, 2.03, y, y + 4, .004, ra) for y in range(-900, 200, 11)]
    pa = mat("pasto", (.12, .16, .05), 0, .95); tex(pa, ES + "/pasto.jpg", tinte=(.9, .85, .5)); [plano(min(s * 5.4, s * 400), max(s * 5.4, s * 400), -1100, 400, -.02, pa, .25) for s in (-1, 1)]; gu = mat("guia", (.55, .56, .57), .8, .45); [caja(s * 6 - .03, s * 6 + .03, -900, 200, .45, .72, gu) for s in (-1, 1)]; [caja(s * 6 - .05, s * 6 + .05, y - .05, y + .05, 0, .7, gu) for s in (-1, 1) for y in range(-900, 200, 4)]
    ar = arbol_base(); random.seed(8); ch = coleccion("chopo", lambda: [cil(.14, 2.4, (0, 0, 1.2), mat("tronco", (.12, .085, .055), 0, .9), v=10), setattr(copia(ar, (0, 0, 7), (1.25, 1.25, 5.6)), "name", "copa")]); [repite(ch, (s * random.uniform(13, 16), y + random.uniform(-1.5, 1.5), 0), random.uniform(0, 6), random.uniform(.8, 1.15)) for s in (-1, 1) for y in range(-700, 190, 8)]; ca = mat("muro_c", (.60, .42, .24), 0, .9); te = mat("teja", (.35, .12, .06), 0, .9)
    for y in range(-680, 150, 75): s = random.choice((-1, 1)); x = s * random.uniform(32, 60); caja(x - 6, x + 6, y - 4, y + 4, 0, 6, ca); malla("teja", [(x - 6.5, y - 4.6, 6), (x + 6.5, y - 4.6, 6), (x + 6.5, y + 4.6, 6), (x - 6.5, y + 4.6, 6), (x - 6.5, y, 8.4), (x + 6.5, y, 8.4)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)], te)
    suelta(); b, ru = acompana("miura", (0, 0, 0), 0, T.get("color", "miura")); g_ = vacio(); g_.parent = b; pv = vacio((0, 1.302, .326)); pv.parent = b
    for o in list(b.children):
        if o not in ru and o not in (g_, pv): o.parent = pv; o.matrix_parent_inverse = Matrix(); o.location = (0, -1.302, -.326)
    anda(b, ru, n, v, 0, .326); so = lambda f: (lambda u: u * u * (3 - 2 * u))(min(max((f - f0) / (f1 - f0), 0), 1))
    for f in range(-1, n + 2): u = so(f); pv.rotation_euler = (-D(g) * u - D(.10) * math.sin(f * .9) * u, 0, 0); pv.keyframe_insert("rotation_euler", frame=f)
    if T.get("lineas"):  # hilos de aire: unos por arriba, otros se cuelan debajo de la trompa
        az, na = [luminoso("aire", c, e) for c, e in (((.45, .75, 1), 2.2), ((1, .22, .04), 5.))]; P_ = 26
        for j, x in enumerate((-.75, -.45, -.15, .15, .45, .75)):
            for m, base, r in ((az, [(-3.6, .62), (-2.6, .62), (-2.0, .66), (-1.2, .88), (-.4, 1.12), (.4, 1.18), (1.3, 1.08), (2.2, .92), (3.4, .85)], .007), (na, [(-3.6, .36), (-2.7, .32), (-2.2, .24), (-1.7, .15), (-1.0, .10), (-.2, .09), (.8, .09)], .010)):
                o = tubo([(x, y, z) for y, z in base], r, m, v=8, n=14); o.parent = b; N_ = len(o.data.vertices) // 8; mk = o.modifiers.new("b", "BUILD") if False else None
                q = m.copy(); o.data.materials[0] = q; N, L = q.node_tree.nodes, q.node_tree.links; co = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Object"], sp.inputs[0]); w = N.new("ShaderNodeMath"); w.operation = "MULTIPLY_ADD"; w.inputs[1].default_value = .9; L.new(sp.outputs["Y"], w.inputs[0]); fr = N.new("ShaderNodeMath"); fr.operation = "FRACT"; L.new(w.outputs[0], fr.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .35; mr.inputs["From Max"].default_value = .95; L.new(fr.outputs[0], mr.inputs["Value"]); mx = N.new("ShaderNodeMixShader"); tr = N.new("ShaderNodeBsdfTransparent"); L.new(mr.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(N["Principled BSDF"].outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N["Material Output"].inputs[0])
                for f in (-1, n + 1): w.inputs[2].default_value = j * .37 - f * .10 + 100; w.inputs[2].keyframe_insert("default_value", frame=f)
    cielo_real(T.get("sol", 26), T.get("sol_giro", 250), .10); return 0 if T.get("fija") else v
def webers(T):  # la gasolina se desborda sobre el motor caliente
    n = T["cuadros"]; m = pon(V12(), (0, 0, .42)); ne = mat("pared", (.03, .03, .032), .3, .5); caja(-1.2, 1.2, -.62, -.58, 0, 1.1, ne); caja(-.95, -.90, -.6, 1.2, 0, .9, ne); plano(-3, 3, -3, 3, .02, ne); ga = mat("gasolina", (.95, .62, .16), 0, .03, Transmission_Weight=.92, IOR=1.4, Emission_Strength=.35); ga.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, .55, .12, 1); f0 = T.get("desde", 14); random.seed(2)
    yc, zc = .185, .42 + .32 + .16
    for k in range(T.get("gotas", 26)):
        x = random.choice((-.317, -.207, -.097, .097, .207, .317)) + random.uniform(-.03, .03); a_ = f0 + k * (n - f0) / 30 + random.uniform(-2, 2); o = bola(.012 * random.uniform(.7, 1.3), (0, 0, 0), ga, (1, 1, 1.35), 14, 10); s = random.choice((-1, 1)); y0 = s * yc
        for f in range(-1, n + 2):
            t = (f - a_) / 30; p = (x, y0 + s * .052, zc + .02) if t < 0 else (x, y0 + s * (.052 + .012 * min(t, 1)), zc + .02 - min(.10, .10 * (t / .5) ** 2) - 4.9 * max(0, t - .5) ** 2); vis = -.05 < t and p[2] > .30; o.location = p if vis else (0, 0, -5); o.keyframe_insert("location", frame=f)
    if T.get("fuego"):  # prende: lenguas de fuego que ondulan y su luz
        fu = bpy.data.materials.new("fuego"); fu.use_nodes = True; N, L = fu.node_tree.nodes, fu.node_tree.links; N.clear(); s_ = N.new("ShaderNodeOutputMaterial"); em = N.new("ShaderNodeEmission"); tr = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 5; no.inputs["Detail"].default_value = 5; no.inputs["Distortion"].default_value = .6; mp.inputs["Scale"].default_value = (1.6, 1, .55); L.new(co.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], no.inputs[0]); sp = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["UV"], sp.inputs[0])
        a1 = N.new("ShaderNodeMath"); a1.operation = "SUBTRACT"; L.new(no.outputs[0], a1.inputs[0]); a2 = N.new("ShaderNodeMath"); a2.operation = "MULTIPLY"; a2.inputs[1].default_value = .62; L.new(sp.outputs["Y"], a2.inputs[0]); L.new(a2.outputs[0], a1.inputs[1]); bo = N.new("ShaderNodeMath"); bo.operation = "SUBTRACT"; bo.inputs[1].default_value = .5; L.new(sp.outputs["X"], bo.inputs[0]); bb = N.new("ShaderNodeMath"); bb.operation = "ABSOLUTE"; L.new(bo.outputs[0], bb.inputs[0]); bc = N.new("ShaderNodeMath"); bc.operation = "MULTIPLY"; bc.inputs[1].default_value = .6; L.new(bb.outputs[0], bc.inputs[0]); a3 = N.new("ShaderNodeMath"); a3.operation = "SUBTRACT"; L.new(a1.outputs[0], a3.inputs[0]); L.new(bc.outputs[0], a3.inputs[1]); mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .06; mr.inputs["From Max"].default_value = .30; L.new(a3.outputs[0], mr.inputs["Value"]); cr = N.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (1, .06, .004, 1); cr.color_ramp.elements[1].color = (1, .55, .12, 1); L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], em.inputs[0]); fz = N.new("ShaderNodeMath"); fz.operation = "MULTIPLY"; L.new(mr.outputs[0], fz.inputs[0]); L.new(fz.outputs[0], mx.inputs[0]); em.inputs[1].default_value = 3.6; L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], s_.inputs[0]); fi = T["fuego"]
        for f in (-1, n + 1): mp.inputs["Location"].default_value = (0, 0, -.055 * f); mp.inputs["Location"].keyframe_insert("default_value", frame=f)
        for f, e in ((-1, 0), (fi, 0), (fi + 9, 1), (n + 1, 1)): fz.inputs[1].default_value = e; fz.inputs[1].keyframe_insert("default_value", frame=f)
        for k, (x, y, w, h) in enumerate(((-.30, .30, .34, .5), (-.05, .34, .40, .62), (.25, .30, .36, .52), (.10, -.28, .40, .55), (-.25, -.26, .36, .5), (.36, .10, .28, .42), (-.12, .10, .30, .50))): o = malla("llama", [(-w, 0, 0), (w, 0, 0), (w, 0, h), (-w, 0, h)], [(0, 1, 2, 3)], fu, lambda c, w=w, h=h: (c.x / w / 2 + .5, c.z / h)); o.location = (x, y, .55); o.rotation_euler = (0, 0, .35 * (k % 3 - 1))
        l = bpy.data.lights.new("lumbre", "POINT"); l.color = (1, .38, .08); l.shadow_soft_size = .2; o = bpy.data.objects.new("lumbre", l); bpy.context.scene.collection.objects.link(o); o.location = (0, .1, 1.05)
        for f in range(-1, n + 2): l.energy = 0 if f < fi else min(1, (f - fi) / 9) * (46 + 14 * math.sin(f * 1.7) + 9 * math.sin(f * 2.9 + 1)); l.keyframe_insert("energy", frame=f)
    luz((-1.2, 1.4, 1.9), (0, 0, .7), 26, (1, .9, .78), (.4, 1.2)); luz((1.4, .9, 1.5), (0, 0, .7), 18, (.72, .84, 1), (.4, 1.2)); luz((0, -.3, 2.2), (0, 0, .7), 20, (1, .94, .86), (1.4, .4)); mundo((.3, .28, .27), .12); return 0
def alpes(T):  # la carretera del Gran San Bernardo
    n = T["cuadros"]; v = T.get("v", .8); random.seed(31); asf = mat("asfalto", (.2, .2, .2), 0, .8); tex(asf, ES + "/asfalto.jpg", tinte=(.52, .51, .50)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-4.1, 3.9, -480, 200, 0, asf, .3); ra = mat("raya", (.66, .64, .56), 0, .7); [plano(x - .05, x + .05, -420, 160, .004, ra) for x in (-3.2, 3.2)]
    def oct_(x, y): return sum(a_ * abs(math.sin(x * f1 + y * f2 + p) * math.cos(y * f1 * .8 - x * f2 + p * 2)) for a_, f1, f2, p in ((1, .031, .017, .4), (.55, .071, -.043, 1.9), (.30, .17, .10, .7), (.16, .39, -.23, 2.6), (.09, .93, .57, 1.2)))
    fin = lambda x, y: (max(0, y - 190) + max(0, -470 - y)) * .62 * (1 + .5 * oct_(x * 1.3, y * 1.3)) + 45 * oct_(x * .9 + 40, y * .9) * min(1, (max(0, y - 190) + max(0, -470 - y)) / 80)  # el valle se cierra con montañas en las dos puntas
    der = lambda x, y: fin(x, y) if x < 3.9 else min(9, (x - 3.9) * .75) * .8 + (max(0, x - 8) * .74 + 62 * oct_(x, y) * min(1, max(0, x - 6) / 60)) + fin(x, y) + 1.1 * oct_(x * 9, y * 9) * min(1, x - 3.9)
    izq = lambda x, y: fin(x, y) if x > -4.1 else fin(x, y) * 1.15 - min(60, (-x - 4.1) * .62) - 3 * oct_(x * 3, y * 3) * min(1, (-x - 4.1) / 4) + max(0, -x - 150) * .80 + 120 * oct_(x, y) * min(1, max(0, -x - 130) / 110)
    te = ruido_mat("monte", (.10, .13, .045), (.20, .19, .10), .25, rel=.9, det=14); N, L = te.node_tree.nodes, te.node_tree.links; gm = N.new("ShaderNodeNewGeometry"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(gm.outputs["Position"], sp.inputs[0]); sn = N.new("ShaderNodeSeparateXYZ"); L.new(gm.outputs["Normal"], sn.inputs[0]); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .06; no.inputs["Detail"].default_value = 9; L.new(gm.outputs["Position"], no.inputs[0]); s1 = N.new("ShaderNodeMath"); s1.operation = "MULTIPLY_ADD"; s1.inputs[1].default_value = 46; L.new(no.outputs[0], s1.inputs[0]); L.new(sp.outputs["Z"], s1.inputs[2]); s2 = N.new("ShaderNodeMapRange"); s2.inputs["From Min"].default_value = T.get("nieve", 48); s2.inputs["From Max"].default_value = T.get("nieve", 48) + 16; L.new(s1.outputs[0], s2.inputs["Value"]); P_ = N["Principled BSDF"]; ori = P_.inputs["Base Color"].links[0].from_socket
    rr = N.new("ShaderNodeMapRange"); rr.inputs["From Min"].default_value = .58; rr.inputs["From Max"].default_value = .80; L.new(sn.outputs["Z"], rr.inputs["Value"]); m1 = N.new("ShaderNodeMix"); m1.data_type = "RGBA"; m1.inputs[6].default_value = (.20, .185, .165, 1); L.new(rr.outputs[0], m1.inputs[0]); L.new(ori, m1.inputs[7]); m2 = N.new("ShaderNodeMix"); m2.data_type = "RGBA"; m2.inputs[7].default_value = (.80, .83, .88, 1); L.new(s2.outputs[0], m2.inputs[0]); L.new(m1.outputs[2], m2.inputs[6]); L.new(m2.outputs[2], P_.inputs["Base Color"])
    for h, xs in ((der, [3.9 + .6 * i for i in range(16)] + [14 + 2.2 * i for i in range(20)] + [60 + 6 * i for i in range(40)]), (izq, [-4.1 - .6 * i for i in range(14)] + [-13 - 2.5 * i for i in range(22)] + [-70 - 7 * i for i in range(62)])):
        ys = [-960 + 8 * j for j in range(68)] + [-420 + 1.6 * j for j in range(363)] + [165 + 8 * j for j in range(62)]; w = len(xs); o = malla("monte", [(x, y, h(x, y)) for y in ys for x in xs], [(w * j + i, w * j + i + 1, w * (j + 1) + i + 1, w * (j + 1) + i) if xs[0] > 0 else (w * j + i + 1, w * j + i, w * (j + 1) + i, w * (j + 1) + i + 1) for j in range(len(ys) - 1) for i in range(w - 1)], te); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    for ys in ([200 + 8 * j for j in range(58)], [-960 + 8 * j for j in range(61)]): xs = [-4.1, -1.4, 1.3, 3.9]; o = malla("monte", [(x, y, fin(x, y) if abs(x - .1) > 3 else fin(x, y) + 1) for y in ys for x in xs], [(4 * j + i, 4 * j + i + 1, 4 * j + i + 5, 4 * j + i + 4) for j in range(len(ys) - 1) for i in range(3)], te)
    pie = ruido_mat("piedra", (.38, .36, .33), (.52, .50, .46), 1.5, rel=.5); [caja(-4.1, -3.72, y, y + 1.5, -.3, .62, pie) for y in range(-420, 160, 3)]; caja(-4.1, -3.75, -420, 160, -3, .10, pie); ar = arbol_base(); ho = mat("pino", (.015, .045, .018), 0, .9)
    def pino(): cil(.14, 1.6, (0, 0, .8), mat("tronco", (.08, .05, .03), 0, .9), v=8); [cil(1.55 * (1 - k / 8.5), 1.5, (0, 0, 1.6 + .82 * k), ho, v=11, r2=.05) for k in range(8)]
    pn = coleccion("pino", pino)
    for _ in range(620):
        y = random.uniform(-520, 180); s = random.random() < .6; x = random.uniform(11, 60) if s else -random.uniform(14, 90); z = (der if s else izq)(x, y)
        if z < 40: repite(pn, (x, y, z - .3), random.uniform(0, 6), random.uniform(.8, 1.6))
    ro = coleccion("roca", lambda: setattr(copia(ar, (0, 0, .2), (.9, .7, .6)), "name", "r")); ro.materials[0] = pie if len(ro.materials) else None; [repite(ro, (x, y, der(x, y)), random.uniform(0, 6), random.uniform(.15, .9)) for _ in range(240) for x, y in ((random.uniform(4.3, 13), random.uniform(-420, 160)),)]; pie_r = ruido_mat('piedra_r', (.13, .12, .11), (.24, .225, .20), 1.5, rel=.6); ro.materials[0] = pie_r
    if T.get("tunel"):  # la galería de concreto
        y0, y1 = T["tunel"]; cc = ruido_mat("concreto", (.30, .29, .27), (.40, .39, .36), .6, rel=.2); caja(-4.6, 9, y0, y1, 4.6, 5.3, cc); caja(3.7, 9, y0, y1, 0, 4.7, cc); [caja(-4.5, -3.9, y - .35, y + .35, 0, 4.7, cc) for y in range(int(y0), int(y1) + 1, 5)]
    suelta(); pone(T, n, v, T["autos"]); cielo_real(T.get("sol", 38), T.get("sol_giro", 235), .11, 1.15); return 0 if T.get("fija") else v
def nieve(T):  # el chalet de Suiza, en Navidad, con el Jota rojo
    n = T["cuadros"]; random.seed(17); ni = ruido_mat("nieve", (.74, .79, .88), (.84, .87, .93), 1.4, rel=.25); ni.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = .15
    h = lambda x, y: .10 + .06 * math.sin(x * .9 + y * .4) + .05 * math.sin(x * .37 - y * .8) + max(0, y - 13) * .32 + max(0, abs(x) - 12) * .14 - .13 * math.exp(-((x + .15 * y * 0) / 2.1) ** 2) * (y < 5)
    xs = [-60 + .6 * i for i in range(201)]; ys = [-30 + .6 * j for j in range(161)]; w = len(xs); o = malla("nieve", [(x, y, h(x, y)) for y in ys for x in xs], [(w * j + i, w * j + i + 1, w * (j + 1) + i + 1, w * (j + 1) + i) for j in range(len(ys) - 1) for i in range(w - 1)], ni); [setattr(p, "use_smooth", True) for p in o.data.polygons]; hu = mat("huella", (.50, .54, .62), 0, .6); [caja(s * .78 - .12, s * .78 + .12, 1.4, 1.45, .0, .01, hu) for s in (-1, 1)]
    ma = mat("tabla", (.17, .075, .030), 0, .7); mc = mat("tabla2", (.10, .045, .02), 0, .75); pi = ruido_mat("muro_p", (.42, .39, .35), (.55, .52, .47), 1.6, rel=.6); ve = luminoso("ventana", (1, .58, .24), 2.2); X, Y0, Y1 = 6.4, 6.2, 14.
    caja(-X, X, Y0, Y1, 0, 2.7, pi); [caja(-X, X, Y0 - .02 - .03 * (k % 2), Y1, 2.7 + .24 * k, 2.7 + .24 * (k + 1) - .02, ma) for k in range(12)]; zt, zc = 5.6, 8.9; malla("frontis", [(-X, Y0, zt), (X, Y0, zt), (0, Y0, zc)], [(0, 1, 2)], ma)
    for s in (-1, 1):
        p = [(s * (X + 1.5), zt - .80), (0, zc + .05)]; malla("techo", [(p[0][0], Y0 - 1.9, p[0][1]), (0, Y0 - 1.9, p[1][1]), (0, Y1 + 1, p[1][1]), (p[0][0], Y1 + 1, p[0][1])], [(0, 1, 2, 3)], mc); q = malla("techo_n", [(p[0][0], Y0 - 1.95, p[0][1] + .06), (0, Y0 - 1.95, p[1][1] + .06), (0, Y1 + 1, p[1][1] + .06), (p[0][0], Y1 + 1, p[0][1] + .06)], [(0, 1, 2, 3)], ni); so = q.modifiers.new("g", "SOLIDIFY"); so.thickness = .42; so.offset = 1 if s < 0 else -1; so.use_even_offset = True; be = q.modifiers.new("b", "BEVEL"); be.width = .14; be.segments = 4
    caja(-X - .3, X + .3, Y0 - 1.2, Y0, 2.62, 2.74, mc); caja(-X - .3, X + .3, Y0 - 1.25, Y0 - 1.17, 3.55, 3.65, mc); caja(-X - .3, X + .3, Y0 - 1.3, Y0 - 1.1, 3.65, 3.78, ni); [caja(x * .28 - .05, x * .28 + .05, Y0 - 1.24, Y0 - 1.18, 2.74, 3.55, mc) for x in range(-23, 24)]
    def vent(x, z, a_, b_, y): caja(x - a_ / 2, x + a_ / 2, y - .03, y - .01, z, z + b_, ve); [caja(x - a_ / 2 + a_ * k / 2 - .035, x - a_ / 2 + a_ * k / 2 + .035, y - .07, y, z - .05, z + b_ + .05, mc) for k in range(3)]; [caja(x - a_ / 2, x + a_ / 2, y - .07, y, z + b_ * k / 2 - .03, z + b_ * k / 2 + .03, mc) for k in range(3)]; [caja(x + s * (a_ / 2 + .26) - .24, x + s * (a_ / 2 + .26) + .24, y - .06, y, z - .05, z + b_ + .05, mat("postigo", (.03, .11, .06), 0, .6)) for s in (-1, 1)]
    [vent(x, 1.0, 1.1, 1.1, Y0) for x in (-4.4, 4.4)]; [vent(x, 3.6, 1.1, 1.3, Y0 - .05) for x in (-4.0, -1.4, 1.4, 4.0)]; vent(0, 6.3, 1.0, 1.1, Y0 - .02); caja(-.6, .6, Y0 - .06, Y0, .1, 2.2, mat("puerta", (.24, .05, .03), 0, .5)); caja(-9.6, -6.9, 9, 10.2, 0, 0, ni); cil(.55, 3.2, (3.6, 11, 8.6), pi, v=4); bola(.62, (3.6, 11, 10.3), ni, (1, 1, .4))
    ho = mat("pino", (.012, .040, .020), 0, .9)
    def pino():
        cil(.14, 1.2, (0, 0, .6), mc, v=8)
        for k in range(8): r = 1.5 * (1 - k / 8.6); z = 1.2 + .78 * k; cil(r, 1.35, (0, 0, z + .5), ho, v=12, r2=.05); cil(r * .93, .55, (0, 0, z + .62), ni, v=12, r2=r * .45)
    pn = coleccion("pino", pino); [repite(pn, (x, y, h(x, y) - .1), random.uniform(0, 6), random.uniform(.9, 2.0)) for _ in range(170) for x, y in ((random.choice((-1, 1)) * random.uniform(9.5, 46), random.uniform(-6, 55)),)]; [repite(pn, (x, y, h(x, y)), random.uniform(0, 6), random.uniform(1.4, 2.2)) for x, y in [(random.uniform(-12, 12), random.uniform(20, 40)) for _ in range(30)]]
    an = Vector((8.0, 3.2, 0)); repite(pn, (an.x, an.y, h(an.x, an.y)), 0, .78); col = [(1, .1, .05), (1, .7, .2), (.1, .5, 1), (.15, 1, .3)]  # el árbol con foquitos
    for k in range(84): t = k * .62; u = k / 84; r = 1.28 * (1 - u) + .05; bola(.032, (an.x + r * math.cos(t), an.y + r * math.sin(t), h(an.x, an.y) + 1.35 + 4.9 * u), luminoso(f"foquito{k % 4}", col[k % 4], 16), a=8, b=6)
    for x in range(-22, 23): u = x / 22; bola(.035, (u * (X + 1.4), Y0 - 1.95, zc - .05 - abs(u) * (zc - zt + .85) * .98), luminoso("foco_t", (1, .78, .42), 18), a=8, b=6)
    b, _ = acompana(T.get("modelo", "miura-svj"), (*T.get("en", (0, .4)), .0), T.get("giro", 25), T.get("color", "corsa")); T.get("faros") and faros_m(b, 380); 
    ge = gente(); [repite(ge[k], (x, y, .08), D(g)) for k, x, y, g in T.get("gente", [(0, 2.9, 2.6, -40), (4, 3.7, 2.1, -55), (2, -3.6, 3.0, 50), (6, .4, 4.6, 0)])]; suelta()
    co = bola(.012, (0, 0, -9), mat("copo", (.95, .96, 1), 0, .9, Emission_Strength=.4), a=6, b=4); R_ = random.Random(6)
    for k in range(T.get("copos", 520)):
        q = copia(co, (0, 0, 0), (R_.uniform(.7, 1.6),) * 3); x, y, z, vz, vx = R_.uniform(-7, 7), R_.uniform(-7, 9), R_.uniform(0, 7), R_.uniform(.022, .036), R_.uniform(-.008, .010)
        for f in (-1, n + 1): q.location = (x + vx * f, y, z - vz * f + 2); q.keyframe_insert("location", frame=f)
    for x in (-4, -1.4, 1.4, 4): luz((x, Y0 - 1.5, 3.4), (x, Y0 - 5, 0), 46, (1, .62, .28), (1, 1.2))
    l = bpy.data.lights.new("puerta", "POINT"); l.energy = 130; l.color = (1, .68, .34); l.shadow_soft_size = .2; o = bpy.data.objects.new("puerta", l); bpy.context.scene.collection.objects.link(o); o.location = (0, Y0 - .6, 2.4); luz((-4.5, -3.5, 4.5), (0, .4, .5), 110, (.72, .83, 1), (2.5, 2.5)); s = bpy.data.lights.new("luna", "SUN"); s.energy = .55; s.color = (.52, .67, 1); s.angle = .03; q = bpy.data.objects.new("luna", s); q.rotation_euler = (D(46), 0, D(-38)); bpy.context.scene.collection.objects.link(q); mundo((.07, .12, .30), .75); return 0
def palacio(T):  # la cochera del palacio: arcos, mosaico y guardias; luego, años de polvo
    n = T["cuadros"]; random.seed(3); po = T.get("polvo", 0); pi = mat("marmol", (.40, .37, .33), 0, .16 if not po else .75); plano(-20, 20, -16, 20, 0, pi); a1, a2 = mat("loseta", (.04, .16, .22), 0, .3), mat("loseta2", (.45, .33, .10), .3, .35); mu = ruido_mat("estuco", (.52, .44, .32), (.60, .52, .39), .9, rel=.12); [plano(i * 2 - .06, i * 2 + .06, -16, 20, .002, a2) for i in range(-9, 10)]; [plano(-20, 20, j * 2 - .06, j * 2 + .06, .0025, a2) for j in range(-8, 10)]
    def arco(x, y, w, h, p):  # arco persa, apuntado
        K = 20; c = [(x - w / 2, 0), (x - w / 2, h * .55)] + [(x - w / 2 * (1 - k / K) ** .62 if k < K else x, h * .55 + h * .45 * math.sin(math.pi / 2 * (k / K) ** .8)) for k in range(1, K + 1)]; c += [(2 * x - q[0], q[1]) for q in c[-2::-1]]; return c
    for y, prof in ((7.0, 1),):
        for x in (-12, -6, 0, 6, 12): c = arco(x, y, 4.2, 5.0, 0); placa([(x - 3, 0)] + [(q[0], q[1]) for q in c] + [(x + 3, 0), (x + 3, 7), (x - 3, 7)], [], .5, "y", y, mu); tubo([(q[0], y - .28, q[1]) for q in c], .09, a1, v=8, n=2); caja(x - 2.6, x + 2.6, y + 2.6, y + 2.7, 0, 5.4, mat("fondo_a", (.10, .16, .20), 0, .6)); [cil(.05, 4.2, (x + (j - 2) * .8, y + 2.5, 2.1), a2, v=8) for j in range(5)]
    caja(-20, 20, 6.7, 7.0, 6.2, 6.8, a1); [bola(.13, (x * .5, 6.66, 6.5), a2, (1, .3, 1), 12, 8) for x in range(-38, 39)]; [caja(s * 14, s * 14.2, -16, 8, 0, 7, mu) if s > 0 else caja(-14.2, -14, -16, 8, 0, 7, mu) for s in (-1, 1)]; caja(-20, 20, -16, 9, 7, 7.1, mat("techo", (.26, .20, .13), 0, .8))
    b, _ = acompana(T.get("modelo", "miura-svj"), (0, .5, 0), T.get("giro", -30), T.get("color", "corsa")); otros = [("mustang", -7.6, 2.8, -28, "azul"), ("giulia", 7.4, 3.2, 30, "gris"), ("sedan", -11.6, -2.5, -60, "negro")]; [giulia((x, y, 0), g, pintura=PR.pinta(c)) if t == "giulia" else acompana(t, (x, y, 0), g, c) for t, x, y, g, c in otros]
    if po:
        for m in bpy.data.materials:  # polvo: capa mate sobre lo que mira hacia arriba
            if not m.use_nodes or "Principled BSDF" not in m.node_tree.nodes or m.name.split(".")[0] not in ("pintura", "negro", "cristal", "chrome", "luz_faro", "rin", "llanta"): continue
            N, L = m.node_tree.nodes, m.node_tree.links; B = N["Principled BSDF"]; sal = N["Material Output"]; df = N.new("ShaderNodeBsdfDiffuse"); df.inputs[0].default_value = (.36, .29, .20, 1); g = N.new("ShaderNodeNewGeometry"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(g.outputs["Normal"], sp.inputs[0]); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 5; no.inputs["Detail"].default_value = 9; a_ = N.new("ShaderNodeMath"); a_.operation = "MULTIPLY_ADD"; a_.inputs[1].default_value = .5; L.new(no.outputs[0], a_.inputs[0]); L.new(sp.outputs["Z"], a_.inputs[2]); r = N.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .15; r.inputs["From Max"].default_value = 1.2; r.inputs["To Max"].default_value = po; L.new(a_.outputs[0], r.inputs["Value"]); mx = N.new("ShaderNodeMixShader"); L.new(r.outputs[0], mx.inputs[0]); L.new(B.outputs[0], mx.inputs[1]); L.new(df.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], sal.inputs[0])
    if T.get("guardias", 1): gd = figura(20, (.085, .095, .055), (.085, .095, .055), camisa=(.085, .095, .055), piel=(.34, .20, .13), pose="abajo"); bo = mat("boina", (.20, .02, .02), 0, .8); fu = mat("fusil", (.02, .018, .016), .5, .5); [(repite(gd, (x, y, 0), D(g)), bola(.115, (x, y, 1.775), bo, (1, 1.08, .42), 20, 12), tubo([(x + .14, y - .22, .95), (x - .16, y - .24, 1.42)], .018, fu, v=8, n=2)) for x, y, g in ((-3.7, 4.9, 0), (3.7, 4.9, 0))]; suelta()
    fz = .35 if po else 1; luz((-3.5, -3.6, 5.6), (0, .5, .5), 330 * fz, (1, .86, .64), (2, 2)); luz((4, -1, 5.5), (0, .5, .5), 230 * fz, (1, .92, .78), (1.5, 1.5)); luz((0, 5.8, 6), (0, 6, 0), 300 * fz, (1, .8, .52), (16, .5)); po and luz((9, -7, 5.2), (0, .5, .4), 900, (1, .82, .55), (.7, 2.2)); mundo((.5, .42, .3), .07 if po else .14); return 0
def museo(T):  # sala oscura con los coches de la historia, uno junto a otro; claro=N: más luz
    n = T["cuadros"]; cl = T.get("claro", 1); pi = mat("piso", (.05, .048, .046), 0, .20); plano(-40, 40, -40, 40, 0, pi); caja(-40, 40, 9, 9.2, 0, 9, ruido_mat("muro", (.085, .075, .065), (.11, .10, .085), .8, rel=.1))
    for i_, (t, x, y, g, c, *k) in enumerate(T["autos"]):
        giulia((x, y, 0), g, pintura=PR.pinta(c)) if t == "giulia" else otro("mini.glb", 3.05, (x, y, 0), g) if t == "mini" else acompana(t, (x, y, 0), g, c); luz((x - 1.2, y - .8, 5.2), (x, y, .4), 260 * cl, (1, .93, .84), (1.0, 4.2)); luz((x + 2.6, y + 2.2, 3.4), (x, y, .5), 90 * cl, (1, .82, .60), (.5, 3)); cil(3.0, .02, (x, y, .001 - .002 * i_), mat("disco", (.10, .095, .09), 0, .35), v=96)
    T.get("letrero") and texto(T["letrero"], (T.get("letrero_x", 0), 8.95, 3.6), 1.1, luminoso("letra_m", (1, .84, .58), 1.6), grosor=.05); luz((0, -8, 6), (0, 0, .5), 260 * cl, (.8, .88, 1), (12, 1)); cl > 1 and luz((0, 5, 7), (0, 9, 2.4), 500 * cl, (1, .86, .66), (16, .6)); mundo((.3, .28, .28), .08 * cl); return 0
def _toro():  # un toro de lidia, de frente a -Y; metros reales: 1.45 a la cruz
    ne = ruido_mat("pelo_t", (.004, .0035, .003), (.011, .008, .006), 9, rel=.35, det=12); ne.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .80; cu = mat("cuerno", (.50, .43, .32), 0, .35); pe = mat("pezuna", (.03, .025, .02), 0, .5)
    miembro([(0, 1.28, 1.02), (0, 1.18, 1.05), (0, .95, 1.03), (0, .60, .97), (0, .20, .94), (0, -.15, .95), (0, -.45, 1.02), (0, -.70, 1.10), (0, -.95, 1.12), (0, -1.12, 1.10)], [.10, .24, .315, .33, .345, .37, .385, .34, .25, .17], ne, 20)
    bola(.30, (0, -.52, 1.24), ne, (.72, 1.25, .75), 24, 14); miembro([(0, -1.02, 1.14), (0, -1.18, 1.08), (0, -1.33, .95), (0, -1.45, .80), (0, -1.50, .70)], [.17, .175, .135, .095, .075], ne, 16)
    for s in (-1, 1):
        tubo([(s * .10, -1.12, 1.22), (s * .26, -1.16, 1.25), (s * .35, -1.25, 1.27), (s * .375, -1.37, 1.33), (s * .35, -1.45, 1.42)], .030, cu, v=12); bola(.03, (s * .35, -1.45, 1.42), cu, (.7, .7, 1.6), 10, 8); bola(.07, (s * .22, -1.04, 1.14), ne, (1.5, .5, .7), 12, 8); bola(.016, (s * .135, -1.26, 1.07), pe, a=10, b=8)
        miembro([(s * .17, -.52, .95), (s * .19, -.55, .70), (s * .175, -.55, .48), (s * .17, -.58, .28), (s * .17, -.57, .10)], [.17, .115, .075, .055, .058], ne); miembro([(s * .16, 1.00, 1.00), (s * .19, 1.02, .74), (s * .17, 1.15, .50), (s * .17, 1.16, .28), (s * .17, 1.10, .10)], [.24, .175, .085, .058, .058], ne); [cil(.066, .11, (s * .17, y, .055), pe, v=14, r2=.054) for y in (-.58, 1.09)]
    tubo([(0, 1.30, 1.18), (0, 1.40, 1.05), (.02, 1.41, .75), (.03, 1.38, .48)], .022, ne, v=8); bola(.06, (.03, 1.38, .42), ne, (.8, .8, 2.), 12, 8)
def dehesa(T):  # el rancho de Sevilla: encinas, cerca y el toro al atardecer
    n = T["cuadros"]; random.seed(13); ti = ruido_mat("campo", (.26, .20, .08), (.42, .33, .14), .7, rel=.8, det=14); xs = [-140 + 2 * i for i in range(141)]; ys = [-40 + 2 * j for j in range(141)]; h = lambda x, y: .10 * math.sin(x * .7 + y) * .4 + 1.6 * math.sin(x * .035 + 1) * math.sin(y * .03) * min(1, max(0, y - 8) / 30) + max(0, y - 90) * .10; w = len(xs); o = malla("campo", [(x, y, h(x, y)) for y in ys for x in xs], [(w * j + i, w * j + i + 1, w * (j + 1) + i + 1, w * (j + 1) + i) for j in range(len(ys) - 1) for i in range(w - 1)], ti); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    ar = arbol_base(); en = coleccion("encina", lambda: [tubo([(0, 0, 0), (.12, .05, 1.1), (-.05, .1, 2.2)], .22, mat("corteza", (.10, .07, .05), 0, .9), v=10)] + [setattr(copia(ar, (x, y, z), (e * 1.3, e * 1.3, e * .8), x), "name", "c") for x, y, z, e in ((0, 0, 3.1, 1.7), (1.4, .4, 2.8, 1.1), (-1.3, -.3, 2.9, 1.2), (.2, 1.2, 2.8, 1.1), (0, -1.2, 2.9, 1.0))]); [repite(en, (x, y, h(x, y)), random.uniform(0, 6), random.uniform(.8, 1.5)) for _ in range(120) for x, y in ((random.uniform(-90, 90), random.uniform(16, 170)),)]
    hi = mat("yerba", (.45, .36, .16), 0, .9)
    def mata(): R_ = random.Random(1); [malla("y", [(x, y, 0), (x + .012, y, 0), (x + R_.uniform(-.09, .09), y + R_.uniform(-.09, .09), R_.uniform(.12, .34))], [(0, 1, 2)], hi) for x, y in [(R_.gauss(0, .12), R_.gauss(0, .12)) for _ in range(46)]]
    mt = coleccion("mata", mata); [repite(mt, (x, y, h(x, y)), random.uniform(0, 6), random.uniform(.6, 1.5)) for _ in range(3800) for x, y in ((random.uniform(-18, 18), random.uniform(-9, 26)),)]; po = mat("poste", (.20, .13, .08), 0, .9); [cil(.07, 1.5, (x, 6.4 + .1 * math.sin(x), .75), po, v=8) for x in range(-60, 61, 3)]; [caja(-60, 60, 6.36, 6.42, z, z + .09, mat("tabla_b", (.62, .57, .48), 0, .8)) for z in (.55, 1.05)]
    if T.get("toro"):
        for x, y, g, e in T["toro"]: o = pon(coleccion("toro", _toro), (x, y, h(x, y) - .02), (0, 0, D(g)), e)
    c = T.get("coche"); c and acompana("miura", (*c[:2], h(*c[:2]) + .02), c[2], c[3]); suelta(); cielo_real(T.get("sol", 7), T.get("sol_giro", 20), .10, 1.2); return 0
def obra(T):  # la carretera de Brescia, todavía sin inaugurar: de noche, con barreras
    n = T["cuadros"]; v = T.get("v", 1.6); random.seed(23); asf = mat("asfalto", (.2, .2, .2), 0, .7); tex(asf, ES + "/asfalto.jpg", tinte=(.30, .30, .31)); tex(asf, ES + "/asfalto-normal.jpg", nc=True); plano(-7.5, 7.5, -420, 160, 0, asf, .3); ti = ruido_mat("tierra", (.10, .075, .05), (.18, .14, .09), .5, rel=.9); xs = [7.5 + 1.2 * i for i in range(50)]
    for s in (-1, 1): ys = [-420 + 2 * j for j in range(291)]; w = len(xs); o = malla("tierra", [(s * x, y, (.7 * abs(math.sin(x * .8 + y * .3)) + 1.5 * abs(math.sin(x * .13 + y * .09))) * min(1, (x - 7.5) / 5)) for y in ys for x in xs], [(w * j + i, w * j + i + 1, w * (j + 1) + i + 1, w * (j + 1) + i)[::s] for j in range(290) for i in range(w - 1)], ti); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    ro, bl = mat("roja_b", (.50, .025, .015), 0, .5), mat("blanca_b", (.72, .70, .64), 0, .5); am = luminoso("ambar", (1, .42, .05), 14); cc = mat("tubo_c", (.36, .35, .33), 0, .9)
    def barrera(): [caja(-1 + .4 * k, -1 + .4 * (k + 1), -.02, .02, .75, 1.0, ro if k % 2 else bl) for k in range(5)]; [caja(x - .03, x + .03, -.25, .25, 0, .9, bl) for x in (-.8, .8)]; bola(.07, (.9, 0, 1.12), am, a=14, b=8)
    ba = coleccion("barrera", barrera); [repite(ba, (s * 6.4, y, 0), math.pi / 2) for s in (-1, 1) for y in range(-410, 150, 9)]; [cil(.7, 2.2, (s * random.uniform(10, 15), y, .8), cc, (0, math.pi / 2, random.uniform(-.4, .4)), v=28) for s in (-1, 1) for y in range(-400, 150, 23)]
    for y in range(-400, 150, 60): x = random.choice((-1, 1)) * 17; caja(x - .3, x + .3, y - .3, y + .3, 0, 9, cc); caja(-18, 18, y - 1.2, y + 1.2, 8.4, 9.4, cc) if y % 120 == 80 else None
    suelta(); pone(T, n, v, T["autos"]); mundo((.03, .05, .13), .8); s = bpy.data.lights.new("luna", "SUN"); s.energy = .9; s.color = (.55, .68, 1); s.angle = .02; q = bpy.data.objects.new("luna", s); q.rotation_euler = (D(50), 0, D(-35)); bpy.context.scene.collection.objects.link(q); [luz((s_ * 5, 60 - 24 * k, 4), (0, 58 - 24 * k, 0), 0, (1, .6, .3), (1, 1)) for s_ in (1,) for k in range(0)]; return 0 if T.get("fija") else v
def taller(T):  # de noche en la fábrica: el chasis, el motor en su base y las herramientas
    T.get("sin_nave") or PR.nave(26, noche=1); b, _ = chasis((0, 0, .42), T.get("giro", 24), T.get("motor", True)); ne = mat("burro", (.35, .05, .03), .3, .5); [caja(x - .05, x + .05, y - .22, y + .22, 0, .54, ne) for x in (-.5, .5) for y in (-.7, .75)]; ma = mat("banco", (.16, .085, .04), 0, .6); caja(-4.6, -1.9, 3.0, 3.9, .82, .90, ma); [caja(x - .05, x + .05, 3.05, 3.85, 0, .82, ne) for x in (-4.5, -2.0)]; pa = mat("papel", (.78, .73, .60), 0, .85); pl = plano(-3.9, -2.7, 3.12, 3.75, .905, pa); li = mat("tinta", (.03, .05, .12), 0, .8); [caja(-3.8 + .1 * k, -3.795 + .1 * k, 3.18, 3.70, .906, .907, li) for k in range(11)]; al, ac, os_, br, cr = _metales(); random.seed(7)
    for k in range(14): q = caja(-.09, .09, -.012, .012, 0, .012, ac); q.location = (random.uniform(-2.6, -2.0), random.uniform(3.1, 3.8), .91); q.rotation_euler = (0, 0, random.uniform(0, 3))
    caja(2.6, 3.5, 2.6, 3.1, 0, 1.0, mat("caja_h", (.42, .03, .02), .2, .4)); [caja(2.62, 3.48, 2.58, 2.6, .1 + .22 * k, .28 + .22 * k, mat("cajon", (.50, .045, .03), .2, .4)) for k in range(4)]; publico(T.get("gente", [(-1.9, .6, 80), (1.8, 1.4, -110), (-3.2, 2.5, 180)])); suelta()
    for x, y, e in ((0, 0, 200), (-3.2, 3.2, 110)): cil(.26, .22, (x, y, 3.3), mat("pantalla", (.03, .09, .06), .2, .4), r2=.08); cil(.008, 4, (x, y, 5.4), ne, v=6); luz((x, y, 3.18), (x, y, 0), e, (1, .76, .46), (.4, .4))
    luz((-4, -4, 3.4), (0, 0, .7), 60 if not T.get("sin_nave") else 25, (.55, .70, 1), (2, 2)); return 0
