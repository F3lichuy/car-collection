"""La fábrica de Sant'Agata copiada de la foto de archivo de 1968: la línea de coches, los arcos de aire, los estantes y los V12 en el piso.
   Las medidas salen de resolver la cámara de la foto. Toma: tipo=fabrica, linea=[[modelo, color]...], motores=1 (fila de Miura) | "gt" (solo delanteros), noche, gente=[[x, y, giro, quién]],
   foto=1 si la cámara arranca en el encuadre exacto de la foto y se aleja: a=[x,y,z] a dónde llega, ve=[x,y,z] qué mira al final, corte=[cx,cy,zoom], lente=zoom al final"""
import bpy, math, random
from mathutils import Vector, Matrix
import miura as MI
from miura import *
from propias import *
from utileria import *
import propias as PR
FOTO = dict(w=2048, h=1462, f=3487.80)
R_FOTO = Matrix(((0.945913, 0.324348, -0.006855), (0.029702, -0.107625, -0.993748), (-0.323058, 0.939795, -0.111437)))
def _pieza_v12(filtro=0, caja_l=0):
    MI._v12(); al, ac, os_, br, cr = PR._metales(); bl = mat("tapa_filtro", (.62, .61, .56), .1, .45); ne = mat("caja_filtro", (.015, .015, .016), .1, .5); alu = mat("alu_caja", (.40, .41, .42), .9, .42); ma = mat("tarima_m", (.20, .125, .065), 0, .85); bpy.context.view_layer.update()
    z = .50; tp = mat("tapa_alu", (.62, .63, .64), .72, .40); we = mat("weber_f", (.14, .14, .14), .8, .42); cn = mat("cable_n", (.012, .012, .012), 0, .5)
    for o in list(bpy.context.scene.objects):
        if o.type not in ("MESH", "CURVE") or not o.data.materials: continue
        for i, m in enumerate(o.data.materials):
            k = m.name.split(".")[0] if m else ""
            if k == "escape_v12" and not caja_l: bpy.data.objects.remove(o); break
            if k in ("tapa_v12", "weber", "cable", "alu_v12"): o.data.materials[i] = dict(tapa_v12=tp, weber=we, cable=cn, alu_v12=tp)[k]
    if filtro:
        for y in ((-.135, .135) if filtro == 2 else (0,)):
            for q, h, m, an in ((0, .06, ne, .095 if filtro == 2 else .16), (.06, .02, bl, .085 if filtro == 2 else .145)): o = caja(-.44, .44, y - an, y + an, z + q, z + q + h, m); b = o.modifiers.new("b", "BEVEL"); b.width = an * .95; b.segments = 8; b.affect = "EDGES"; b.limit_method = "WEIGHT"; e = o.data.attributes.new("bevel_weight_edge", "FLOAT", "EDGE"); [setattr(e.data[k.index], "value", 1.) for k in o.data.edges if abs(o.data.vertices[k.vertices[0]].co.z - o.data.vertices[k.vertices[1]].co.z) > 1e-4]
            [cil(.018, .02, (x, y, z + .085), ne) for x in (-.26, 0, .26)]
    q = math.pi / 2; sa = mat("fundido", (.50, .51, .52), .85, .45)
    if not caja_l:  # como en la foto: embrague, marcha, torre del aceite, bujías y cárter con costillas
        cil(.19, .10, (.44, .02, -.10), sa, (0, q, 0), v=40); cil(.155, .05, (.51, .02, -.10), ne, (0, q, 0), v=40); cil(.05, .06, (.555, .02, -.10), al, (0, q, 0)); [cil(.013, .02, (.50, .02 + .175 * math.cos(k * .7), -.10 + .175 * math.sin(k * .7)), al, (0, q, 0), v=8) for k in range(9)]
        cil(.062, .26, (.10, -.27, -.12), ne, (0, q, 0)); cil(.036, .20, (.12, -.24, -.035), ne, (0, q, 0)); liso(caja(-.50, -.40, -.12, .02, .20, .44, sa)); cil(.03, .03, (-.45, -.05, .455), sa); [caja(-.36 + .10 * k, -.345 + .10 * k, -.30, -.17, -.24, -.02, sa) for k in range(8)]; [caja(-.38, .30, -.225, -.205, -.23 + .05 * k, -.215 + .05 * k, sa) for k in range(3)]
        for k in range(6): x = -.33 + .125 * k; tubo([(.36, -.02, .28), (.28, -.16, .37), ((x + .28) / 2, -.20, .36), (x, -.13, .27)], .007, cn, v=6, n=6)
    if caja_l: q = math.pi / 2; cil(.23, .22, (.52, 0, .02), alu, (0, q, 0), r2=.16); cil(.13, .52, (.88, 0, -.02), alu, (0, q, 0), r2=.09); [cil(.15 - .015 * k, .025, (.70 + .13 * k, 0, -.02), alu, (0, q, 0)) for k in range(4)]; liso(caja(.72, .98, -.10, .10, .04, .13, alu)); cil(.055, .16, (1.20, 0, -.02), al, (0, q, 0))
    [caja(-.45, .45 + (.7 if caja_l else 0), y - .06, y + .06, -.30, -.27, ma) for y in (-.28, 0, .28)]
def _estante(k):
    R = random.Random(k); hi = mat("angular", (.16, .19, .20), .6, .5); ne = mat("goma_e", (.012, .012, .013), 0, .8); ca = mat("carton", (.36, .27, .17), 0, .9); bl = mat("caja_b", (.55, .54, .50), 0, .8); gr = mat("gaveta", (.17, .22, .25), .3, .5); ro = mat("gaveta_r", (.30, .05, .03), .2, .5); al = mat("pieza_a", (.42, .42, .43), .9, .4)
    [caja(x - .02, x + .02, y - .02, y + .02, 0, 2.15, hi) for x in (-.27, .27) for y in (-.62, .62)]
    for z in (.12, .58, 1.10, 1.55, 2.05):
        caja(-.28, .28, -.63, .63, z, z + .02, hi); t = R.choice("gggccnnap") if z < 2 else R.choice("p c")
        if t == " ": continue
        if t == "g": [(caja(-.05, .27, y - .075, y + .075, z + .02 + .17 * f, z + .16 + .17 * f, R.choice((gr, gr, ro))), caja(.05, .28, y - .06, y + .06, z + .13 + .17 * f, z + .165 + .17 * f, ne)) for y in (-.52, -.35, -.18, 0, .18, .35, .52) for f in range(2)]
        elif t == "c":
            y = -.58
            while y < .4: a = R.uniform(.22, .42); caja(-.2, R.uniform(.15, .25), y, y + a - .02, z + .02, z + R.uniform(.14, .36), R.choice((ca, bl, ca))); y += a
        elif t == "n": [cil(.115, .16, (0, y, z + .10 + .17 * f), ne, v=16) for y in (-.45, -.2, .05, .3, .5) for f in range(2)]
        elif t == "a": [(cil(.06, .14, (R.uniform(-.1, .2), y, z + .09), al, (R.uniform(0, 1.5), R.uniform(0, 1.5), 0), v=14), cil(.035, .18, (R.uniform(-.1, .2), y + .06, z + .10), al, (1.5, R.uniform(0, 3), 0), v=10)) for y in [-.55 + .11 * q for q in range(11)]]
        else: [caja(-.2, .22, y - .1, y + .1, z + .02, z + .06 + .04 * R.randint(1, 5), ne) for y in (-.45, -.15, .15, .45)]
def _arco():
    m = mat("tubo_arco", (.30, .36, .35), .4, .45); tubo([(0, 0, 0), (0, 0, 1.1), (0, 0, 2.05), (-.07, 0, 2.33), (-.26, 0, 2.55), (-.55, 0, 2.66), (-1., 0, 2.68), (-3, 0, 2.68), (-7, 0, 2.68)], .043, m, v=16, n=6)
    for g in range(4): c, s = math.cos(math.pi / 2 * g), math.sin(math.pi / 2 * g); a = malla("aleta", [(c * r + s * d, s * r - c * d, z) for d in (-.006, .006) for r, z in ((.03, .02), (.21, .02), (.045, .40), (.03, .40))], [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2), (2, 6, 7, 3)], m)
    caja(-.24, .24, -.24, .24, 0, .018, m); cil(.05, .10, (0, 0, .44), m)
def _manguera(): m = mat("manguera", (.32, .03, .02), 0, .5); tubo([(.05 * math.cos(q * .9), .05 * math.sin(q * .9), -.013 * q) for q in range(95)], .006, m, v=6, n=3); cil(.022, .13, (.02, 0, -1.28), mat("pistola", (.3, .3, .31), .9, .4))
def _lona(k):  # un coche tapado con lona: la tela cae sobre la silueta y se arruga abajo
    from mathutils.bvhtree import BVHTree
    b, ru = acompana("espada", (0, 0, 0), 0, "gris"); bpy.context.view_layer.update(); vs = []; fs = []
    for o in b.children_recursive:
        if o.type == "MESH": n0 = len(vs); vs += [o.matrix_world @ v.co for v in o.data.vertices]; fs += [[n0 + i for i in p.vertices] for p in o.data.polygons]
    t = BVHTree.FromPolygons(vs, fs); [bpy.data.objects.remove(o) for o in list(b.children_recursive) + [b]]
    nx, ny, d = 61, 141, .04; H = [[0.] * ny for _ in range(nx)]; import numpy as np; H = np.zeros((nx, ny))
    for i in range(nx):
        for j in range(ny): h = t.ray_cast(Vector(((i - 30) * d, (j - 70) * d, 3)), Vector((0, 0, -1))); H[i, j] = h[0].z * 1.07 + .012 if h[0] else 0
    F = H.copy()
    for _ in range(26): P_ = np.pad(F, 1, mode="edge"); F = np.maximum(H, (P_[:-2, 1:-1] + P_[2:, 1:-1] + P_[1:-1, :-2] + P_[1:-1, 2:]) / 4 - .006)  # la tela se tensa entre los puntos altos
    from mathutils import noise
    pts = [((i - 30) * d + .022 * noise.noise((i * .3, j * .22, k + 3 * F[i, j])) * (F[i, j] < .75), (j - 70) * d + .022 * noise.noise((i * .22, j * .3, k + 9)) * (F[i, j] < .75), max(.004, F[i, j] + .016 * noise.noise((i * .16, j * .11, k)) + .010 * noise.noise((i * .4, j * .35, k)))) for i in range(nx) for j in range(ny)]
    te = ruido_mat("lona", (.34, .31, .25), (.44, .40, .33), 2.5, rel=.05); ca = [(i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1) for i in range(nx - 1) for j in range(ny - 1) if max(F[i, j], F[i + 1, j], F[i, j + 1], F[i + 1, j + 1]) > .03]
    o = malla("lona", pts, ca, te); [setattr(p, "use_smooth", True) for p in o.data.polygons]; m = o.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = 1
MOLDE = {}
def coche(que, pos, giro, col):  # el segundo coche del mismo modelo comparte las mallas del primero: solo cambia la pintura
    if que not in MOLDE: b, ru = acompana(que, pos, giro, col); MOLDE[que] = b; return b
    a = MOLDE[que]; p = pinta(col); b = vacio()
    for o in a.children:
        q = bpy.data.objects.new(o.name, o.data); bpy.context.scene.collection.objects.link(q); q.parent = b; q.location = o.location; q.rotation_mode = o.rotation_mode; q.rotation_euler = o.rotation_euler; q.scale = o.scale
        for k, s in enumerate(o.material_slots):
            if s.material and s.material.name.split(".")[0] == "pintura": q.material_slots[k].link = "OBJECT"; q.material_slots[k].material = p
    b.location = pos; b.rotation_euler = (0, 0, math.radians(giro)); return b
def fabrica(T):
    n = T["cuadros"]; no = T.get("noche"); random.seed(5)
    pi = mat("loseta", (.085, .042, .030), 0, .30); N, L = pi.node_tree.nodes, pi.node_tree.links; g = N.new("ShaderNodeNewGeometry"); b = N.new("ShaderNodeTexBrick"); b.inputs["Scale"].default_value = 1; b.inputs["Brick Width"].default_value = .245; b.inputs["Row Height"].default_value = .122; b.inputs["Mortar Size"].default_value = .004
    for k, c in (("Color1", (.082, .040, .029, 1)), ("Color2", (.060, .032, .025, 1)), ("Mortar", (.020, .015, .013, 1))): b.inputs[k].default_value = c
    L.new(g.outputs["Position"], b.inputs["Vector"]); r = N.new("ShaderNodeTexNoise"); r.inputs["Scale"].default_value = .8; r.inputs["Detail"].default_value = 6; L.new(g.outputs["Position"], r.inputs["Vector"]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .20; mr.inputs[4].default_value = .46; L.new(r.outputs[0], mr.inputs[0]); q = N["Principled BSDF"]; L.new(b.outputs[0], q.inputs["Base Color"]); L.new(mr.outputs[0], q.inputs["Roughness"]); plano(-8, 34, -34, 86, 0, pi)
    bl = ruido_mat("raya", (.30, .29, .26), (.52, .51, .47), 3, rel=.0); [caja(x + s * .74 - .04, x + s * .74 + .04, -30, 60, 0, .006, bl) for x in (0, 13.6) for s in (-1, 1)]; ra = mat("raya2", (.15, .11, .09), 0, .5); [caja(x - .015, x + .015, -30, 60, 0, .003, ra) for x in (2.75, 11.)]; caja(5.4, 5.52, -30, -3, 0, .003, ra)
    # la nave: muro de ventanas a la izquierda, columnas, techo ondulado de concreto y al fondo más luz
    mu = ruido_mat("muro_f", (.56, .56, .53), (.66, .66, .62), 1., rel=.05); co = ruido_mat("concreto_f", (.30, .31, .30), (.40, .41, .39), 1.2, rel=.12); vi = luminoso("ventana_f", (.86, .94, 1) if not no else (.06, .10, .24), 3.0 if not no else .35); hi = mat("herreria", (.20, .22, .22), .4, .5)
    caja(-7.3, -7, -34, 86, 0, 2.35, mu); caja(-7.25, -7.2, -34, 86, 2.35, 4.65, vi); caja(-7.3, -7, -34, 86, 4.65, 5.2, mu); [caja(-7.1, -6.98, y - (.12 if k % 3 == 0 else .03), y + (.12 if k % 3 == 0 else .03), 2.35, 4.65, mu if k % 3 == 0 else hi) for k, y in enumerate([-34 + 1.25 * j for j in range(96)])]; [caja(-7.08, -7, -34, 86, z - .03, z + .03, hi) for z in (2.38, 3.5, 4.62)]
    caja(-8, 34, 86, 86.3, 0, 3, mu); caja(-8, 34, 86, 86.1, 3, 5.4, vi); caja(33.7, 34, -34, 86, 0, 2.6, mu); caja(33.75, 33.8, -34, 86, 2.6, 5.4, vi)
    vs = []; fs = []; ny = 961
    for j in range(ny):
        y = -34 + .125 * j; o = .30 * abs(math.sin(math.pi * y / 1.9))
        vs += [(-7.3, y, 5.15 + o), (13.5, y, 7.7 + o), (13.6, y, 5.3 + o), (34, y, 7.8 + o)]
    fs = [(4 * j + k, 4 * j + k + 1, 4 * j + k + 5, 4 * j + k + 4) for j in range(ny - 1) for k in range(3)]; o = malla("techo_o", vs, fs, mu); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    for k in range(-3, 8):
        y = 7.6 + 11.3 * k; caja(-6.2, -5.55, y - .3, y + .3, 0, 5.3, co); caja(13.3, 13.9, y + 2, y + 2.55, 0, 5.4, co) if abs(y) > 40 else 0; caja(-7, 34, y - .16, y + .16, 5.0, 5.35, co); luz((-6.6, y, 3.5), (3, y, .2), 260 if not no else 14, (.90, .95, 1) if not no else (.3, .45, 1), (2.2, 9))
        for x, w in ((2.6, 150), (9.5, 170), (17, 170)): luz((x, y, 5.0), (x, y, 0), w if not no else 0, (1, .97, .92), (5, 8)) if not no else 0
    tu = luminoso("fluor", (.94, 1, .95), 9 if not no else 0); pa = mat("lampara", (.05, .09, .08), .3, .5)
    def lamp(): cil(.20, .13, (0, 0, 0), pa, r2=.05, v=20); cil(.006, 1.3, (0, 0, .7), pa, v=5); bola(.05, (0, 0, -.06), luminoso("foco_f", (1, .88, .66), 8 if not no else 3), a=10, b=6)
    la = coleccion("lamp_f", lamp); [repite(la, (x, y, 4.05)) for y in range(-14, 62, 5) for x in (-3.4, .8, 6.5)]; fl = coleccion("fluor_f", lambda: (caja(-.09, .09, -1.25, 1.25, 0, .05, pa), caja(-.05, .05, -1.2, 1.2, -.02, 0, tu))); [repite(fl, (x, y, 4.35)) for y in range(-12, 60, 4) for x in (4.2, 8.2, 12)]
    [caja(-7, 30, y - .05, y + .05, 4.55, 4.68, hi) for y in range(-13, 62, 4)]; [tubo([(x, -30, z), (x, 60, z)], .03, hi, v=8, n=1) for x, z in ((-4.7, 2.95), (-4.7, 3.25), (3.2, 4.45), (10.5, 4.5))]
    ar = coleccion("arco", _arco); ma = coleccion("manguera", _manguera)
    for k in range(-3, 13): y = -6.82 + 4.14 * k; repite(ar, (2.18, y, 0)); repite(ar, (15.8, y + 1.2, 0)); repite(ma, (1.62, y + .1, 2.62), k); repite(ma, (15.2, y + 1.3, 2.62), k)
    es = [coleccion(f"estante{k}", lambda k=k: _estante(k)) for k in range(6)]; [repite(es[(k * 5 + k // 3) % 6], (-4.75, -9.8 + 1.29 * k, 0), 0) for k in range(38) if k % 9 != 8]; [repite(es[k % 6], (7.2 + 1.29 * k, 9.6, 0), -math.pi / 2) for k in range(3 if not T.get("puesto") else 0)]; [repite(es[(k + 2) % 6], (7.2 + 1.29 * k, 10.3, 0), math.pi / 2) for k in range(3 if not T.get("puesto") else 0)]; [repite(es[(k + 1) % 6], (19.3, -14 + 1.29 * k, 0), math.pi) for k in range(36) if k % 7]
    ta = mat("tambo", (.045, .13, .16), .4, .5); [cil(.29, .88, (x, y, .44), ta if k else mat("tambo2", (.42, .06, .03), .4, .5), v=32) for k, (x, y) in enumerate(((-3.7, 17.2), (-3.65, 4.6), (-3.7, 5.25), (5.0, 9.2)))]
    # los V12: atravesados del Miura adelante; detrás, los delanteros con caja larga de los GT
    mq = T.get("motores", 1)
    if mq:
        v0 = coleccion("v12_m", lambda: _pieza_v12()); v2 = coleccion("v12_f", lambda: _pieza_v12(2)); vg = coleccion("v12_gt", lambda: _pieza_v12(1, 1)); Z = .245; E8 = .82; gt = mq == "gt"
        for k, (x, y) in enumerate(((7.0, -11.88), (6.84, -10.19), (6.79, -8.53), (6.73, -6.75), (8.55, -12.72), (8.74, -11.42), (8.96, -10.20), (9.06, -8.92), (9.18, -7.46))): repite(vg if gt else v2 if k == 4 else v0, (x, y, Z), random.uniform(-.03, .03), E8)
        if T.get("puesto"): MI.PR.PEND[:] = [q for q in MI.PR.PEND if not (hasattr(q[0], "name") and q[0].name.startswith("v12"))]
        [repite(vg, (x + random.uniform(-.04, .04), y, Z), random.uniform(-.03, .03), E8) for x, y0 in (((6.95, -4.9), (9.1, -5.4)) if not T.get("puesto") else ((10.6, -5.4), (12.4, -5.0))) for y in [y0 + 1.45 * k for k in range(9)]]
    # los coches
    CO = T.get("linea", [["miura", "marfil"], ["miura", "lima"], ["miura", "blanco"], ["miura", "giallo"], ["miura", "azulm"]]); DX = [0, -.06, -.05, .04, -.14]; DY = [0, 6.73, 14.56, 22.46, 31.67, 39.5, 47]
    MOLDE.clear()
    for k, (m, c) in enumerate(CO): coche(m, (DX[k % 5], DY[k], 0), 0, c)
    for m, c, x, y, gi in T.get("otros", []): coche(m, (x, y, 0), gi, c)
    for x, y, c in T.get("tapas", [(11.0, -9.75, "marfil"), (10.9, -11.75, "giallo")] if mq and mq != "gt" else []):  # las tapas traseras, en fila antes de montarse
        b, ru = acompana("miura", (x, y, 0), 180, c); [bpy.data.objects.remove(o) for o in list(b.children) if o.name.split(".")[0] != "tapa"]
    if T.get("lonas"): lo = [coleccion(f"lona{k}", lambda k=k: _lona(k)) for k in range(2)]; [repite(lo[k % 2], (x, y, 0), math.radians(g)) for k, (x, y, g) in enumerate(T["lonas"])]
    if T.get("puesto"):  # el rincón donde los muchachos arman el chasis
        suelta(); an = set(bpy.data.objects); MI.taller(dict(T, sin_nave=1)); [setattr(o, "location", o.location + Vector((*T["puesto"], 0))) for o in list(bpy.context.scene.collection.objects) if o not in an and not o.parent]
    else: publico(T.get("gente", []))
    suelta(); mundo((.75, .85, 1), .35 if not no else .03)
    if no: [luz((x, y, 3.9), (x, y, 0), 170, (1, .78, .50), (.4, .4)) for x, y in T.get("focos", [(6.2, -6), (0, 0)])]
    if T.get("foto"):
        C0 = Vector((10.5179, -18.5097, 2.0469)); W, H, f = FOTO["w"], FOTO["h"], FOTO["f"]; R = R_FOTO; Rt = R.transposed(); kx, ky, zo = T.get("corte", [.5, .5, 1]); aw, ah = W / zo, W / zo * 9 / 16; mx = min(max(kx * W, aw / 2), W - aw / 2); my = min(max(ky * H, ah / 2), H - ah / 2)
        q0 = Matrix((Rt @ Vector((1, 0, 0)), -(Rt @ Vector((0, 1, 0))), -(Rt @ Vector((0, 0, 1))))).transposed().to_quaternion(); fin = Vector(T["a"]); q1 = (Vector(T["ve"]) - fin).to_track_quat("-Z", "Y"); es_ = T.get("espera", 10)
        def camara(c, i):
            u = min(max((i - es_) / max(1, n - 1 - es_), 0), 1); s = u * u * (3 - 2 * u); s = .75 * s + .25 * u * u; p = C0.lerp(fin, s); med = T.get("por"); p = p + (Vector(med) - C0.lerp(fin, .5)) * 4 * s * (1 - s) if med else p; c.location = p; c.rotation_quaternion = q0.slerp(q1, min(1, s * 1.05)); c.data.sensor_width = 36; c.data.lens = 36 * f / aw * (1 + (T.get("lente", .62) - 1) * s); c.data.shift_x = (mx - W / 2) / aw * (1 - s); c.data.shift_y = -(my - H / 2) / aw * (1 - s); [c.keyframe_insert(k, frame=i) for k in ("location", "rotation_quaternion")]; [c.data.keyframe_insert(k, frame=i) for k in ("lens", "shift_x", "shift_y")]
        T["_camara"] = camara
    return 0
