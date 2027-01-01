"""Utilería 3D para enseñar material de archivo: una tele de los sesenta, una revista abierta en la mesa y un proyector de transparencias.
Se renderiza UNA vez por movimiento de cámara, en dos pases (lienzo negro y lienzo blanco); cine/largo.py le pone encima cualquier foto o video con su luz real.
   python cine/archivo.py GUION.json SALIDA MODELOS ESCENARIOS --tomas tele,revista,proyector [--paso 6] [--muestras 48] [--esc .5] [--gpu]"""
import bpy, sys, json, math, os, random
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from utileria import *
S = lambda o: (bpy.context.scene.collection.objects.link(o), o)[1]
def madera(n, c1, c2, eje=(1.2, 14, 1), rug=.42, laca=.25, esc_=5):
    m = mat(n, c1, 0, rug, Coat_Weight=laca, Coat_Roughness=.25); N, L = m.node_tree.nodes, m.node_tree.links; co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = eje; no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = esc_; no.inputs["Detail"].default_value = 10; ra = N.new("ShaderNodeValToRGB"); ra.color_ramp.elements[0].position = .3; ra.color_ramp.elements[0].color = (*c1, 1); ra.color_ramp.elements[1].position = .72; ra.color_ramp.elements[1].color = (*c2, 1); L.new(co.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], no.inputs[0]); L.new(no.outputs[0], ra.inputs[0]); L.new(ra.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]); return m
def bisel(o, w, seg=4):
    b = o.modifiers.new("b", "BEVEL"); b.width = w; b.segments = seg; b.limit_method = "ANGLE"; [setattr(p, "use_smooth", True) for p in o.data.polygons]; return o
def cil(p, r, h, m, rot=(0, 0, 0), n=64, r2=None): bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=p, rotation=rot); o = bpy.context.object; o.data.materials.append(m); return bisel(o, min(r, h) * .08, 3)
def rejilla(f, nu, nv, m, n="lienzo"):  # superficie f(u, v) con uv; regresa también una malla gruesa de puntos para proyectar
    vs = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; o = malla(n, vs, [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], m); [setattr(p, "use_smooth", True) for p in o.data.polygons]; return o, [[i / 16, j / 16, *f(i / 16, j / 16)] for j in range(17) for i in range(17)]
def mundo(c, f): w = bpy.data.worlds.new("w"); w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (*c, 1); b.inputs[1].default_value = f; bpy.context.scene.world = w
def lienzo_emite(f):  # emisión que se prende en el pase blanco
    m = mat("lienzo", (.012, .013, .014), 0, .12, Coat_Weight=.6); b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Color"].default_value = (1, 1, 1, 1); b.inputs["Emission Strength"].default_value = 0; return m, lambda x: setattr(b.inputs["Emission Strength"], "default_value", f * x)
def tele(T):
    nog = madera("nogal", (.085, .032, .012), (.22, .095, .04), (1.0, 1, 16), .3, .5); clara = madera("mueble", (.16, .075, .03), (.33, .17, .075), (.8, 12, 12), .45, .2)
    par = mat("pared", (.20, .23, .17), 0, .9); N, L = par.node_tree.nodes, par.node_tree.links; no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 60; bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .08; L.new(no.outputs[0], bu.inputs["Height"]); L.new(bu.outputs[0], N["Principled BSDF"].inputs["Normal"])
    malla("pared", [(-3, .42, -1), (3, .42, -1), (3, .42, 2.5), (-3, .42, 2.5)], [(0, 1, 2, 3)], par); bisel(caja(-.95, .95, -.27, .36, -.05, 0, clara), .006); caja(-.93, .93, -.25, .34, -.6, -.05, clara)
    W, H, D = .40, .31, .2; x0, z0 = -.06, .245
    bisel(caja(-.33, .33, -.16, .24, .02, .47, nog), .022, 6); [cil((x, y, .01), .014, .024, mat("goma", (.02, .02, .02), 0, .7)) for x in (-.27, .27) for y in (-.1, .18)]
    ma = mat("marco", (.60, .52, .38), 0, .38, Coat_Weight=.3); n = 64; se = lambda a, r, w, h: ((abs(math.cos(a)) ** (2 / r)) * math.copysign(1, math.cos(a)) * w, (abs(math.sin(a)) ** (2 / r)) * math.copysign(1, math.sin(a)) * h)
    vs = []; perf = [(1.075, 1.095, -.163), (1.07, 1.09, -.176), (1.03, 1.045, -.178), (.985, .98, -.150)]
    for kx, kz, y in perf: vs += [(x0 + p[0] * kx, y, z0 + p[1] * kz) for p in (se(2 * math.pi * i / n + .0001, 7, W / 2, H / 2) for i in range(n))]
    o = malla("marco", vs, [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(3) for i in range(n)], ma); [setattr(p, "use_smooth", True) for p in o.data.polygons]
    m, pon = lienzo_emite(1.5); f = lambda u, v: (x0 + (u - .5) * W * 1.05, -.158 - .016 * (1 - (2 * u - 1) ** 2) * (1 - .55 * (2 * v - 1) ** 2) + .012 * (2 * v - 1) ** 2 * 0, z0 + (v - .5) * H * 1.05); _, pts = rejilla(f, 48, 36, m)
    tela = mat("bocina", (.33, .26, .16), 0, .95); caja(.185, .305, -.1625, -.15, .06, .25, tela); lat = mat("laton", (.8, .62, .32), 1, .25)
    for k in range(13): caja(.187, .303, -.166, -.160, .068 + k * .0145, .0735 + k * .0145, lat if k in (0, 12) else nog)
    for z, r in ((.40, .032), (.318, .026)): cil((.245, -.168, z), r, .02, mat("perilla", (.55, .47, .34), 0, .3, Coat_Weight=.5), (math.pi / 2, 0, 0)); cil((.245, -.181, z), r * .55, .014, lat, (math.pi / 2, 0, 0)); caja(.2435, .2465, -.19, -.186, z, z + r * .5, mat("raya", (.05, .04, .03), 0, .5))
    for s in (-1, 1): cil((.03 + s * .1, .1, .62), .0022, .36, mat("antena", (.75, .75, .77), 1, .2), (0, s * .62, 0), 12)
    cil((.03, .1, .478), .035, .018, mat("base", (.03, .03, .03), 0, .35))
    b, _ = giulia((.62, -.07, 0), 38, pintura=mat("mini", G["color"], 0, .3, Coat_Weight=.6), defensas=True, esc=.075)
    ca = mat("lampara", (.85, .66, .42), 0, .8, Emission_Strength=.9); ca.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, .62, .28, 1); cil((-.66, .1, .34), .15, .2, ca, r2=.095); cil((-.66, .1, .12), .055, .23, mat("ceramica", (.06, .16, .17), 0, .18, Coat_Weight=1.), r2=.02)
    li = [(.42, .1, .06), (.62, .55, .4), (.07, .13, .2), (.5, .3, .05)]; x = .47
    for k, (c, g, h) in enumerate(zip(li, (.028, .02, .034, .024), (.2, .23, .19, .22))): bisel(caja(x, x + g, .1, .26, 0, h, mat("libro", c, 0, .7)), .002); x += g + .001
    luz((-.66, .05, .36), (-.66, 0, 0), 5, (1, .66, .36), (.2, .2)); luz((-1.2, -1.7, 1.9), (0, 0, .2), 26, (1, .82, .62), (1.2, 1.2)); luz((1.6, -1.0, 1.4), (.2, 0, .2), 7, (.6, .75, 1), (1, 1)); mundo((.4, .33, .27), .10); return pts, pon, []
def revista(T):
    mad = madera("mesa", (.07, .03, .012), (.27, .135, .06)); caja(-1.3, 1.3, -.9, .9, -.04, 0, mad); W, H = .46, .30
    def f(u, v): t = abs(u - .5) * 2; z = .004 + .017 * math.exp(-((t - .16) / .15) ** 2) * (1 - math.exp(-(t / .06) ** 2)) + .004 * (1 - t) + .010 * max(0, (t - .88) / .12) ** 2 * (u > .5) * v; return ((u - .5) * W * .985, (v - .5) * H, z)
    pa = mat("papel", (.02, .02, .02), 0, .62, Specular_IOR_Level=.18); b = pa.node_tree.nodes["Principled BSDF"]; pon = lambda x: setattr(b.inputs["Base Color"], "default_value", (.02 + .80 * x, .02 + .78 * x, .02 + .72 * x, 1)); o, pts = rejilla(f, 120, 16, pa)
    can = mat("canto", (.62, .58, .5), 0, .8)
    for k in range(5): q, _ = rejilla(lambda u, v: (lambda p: (p[0] * (1.004 + .0035 * k), p[1] - .0009 * (k + 1), p[2] - .0009 * (k + 1)))(f(u, v)), 60, 4, can, "hoja")
    ta = mat("taza", (.75, .70, .60), 0, .15, Coat_Weight=1.); cil((.36, .14, .004), .068, .008, ta, r2=.075); cil((.36, .14, .034), .030, .052, ta, r2=.040); cil((.36, .14, .0585), .0365, .004, mat("cafe", (.03, .012, .005), 0, .08, Coat_Weight=1.))
    bpy.ops.mesh.primitive_torus_add(location=(.402, .165, .036), major_radius=.016, minor_radius=.0042, rotation=(math.pi / 2, 0, math.radians(35))); bpy.context.object.data.materials.append(ta); [setattr(p, "use_smooth", True) for p in bpy.context.object.data.polygons]
    giulia((-.36, .135, .0), 212, pintura=mat("mini", G["color"], 0, .3, Coat_Weight=.6), defensas=True, esc=.045)
    m1 = mat("lap", (.5, .03, .02), 0, .35, Coat_Weight=.5); e = bpy.data.objects.new("e", None); S(e)
    for r1, r2, d, x, mm in ((.0042, .0042, .16, .02, m1), (.0012, .0042, .014, .006, mat("mad", (.6, .4, .22), 0, .7)), (.0002, .0012, .006, 0, mat("gra", (.03, .03, .03), .3, .4))): bpy.ops.mesh.primitive_cone_add(vertices=6 if mm is m1 else 20, radius1=r1, radius2=r2, depth=d, location=(0, x + d / 2, .0045), rotation=(-math.pi / 2, 0, 0)); q = bpy.context.object; q.data.materials.append(mm); q.parent = e
    e.location = (.30, -.16, 0); e.rotation_euler = (0, 0, math.radians(20))
    luz((-.8, .8, .95), (0, 0, 0), 17, (1, .82, .6), (.3, .3)); luz((1.4, .6, 1.3), (0, 0, 0), 10, (.66, .78, 1), (1.2, 1.2)); mundo((.4, .35, .3), .16); return pts, pon, []
def proyector(T):
    mundo((.2, .22, .3), .03); par = mat("pared", (.16, .13, .11), 0, .9); malla("pared", [(-5, 1.6, 0), (5, 1.6, 0), (5, 1.6, 3.4), (-5, 1.6, 3.4)], [(0, 1, 2, 3)], par); caja(-5, 5, -4, 1.6, -.1, 0, madera("piso", (.05, .025, .012), (.13, .065, .03), (1, 10, 1)))
    W, H, z0 = 1.92, 1.28, 1.42; bo = mat("borde", (.015, .015, .015), 0, .7); caja(-W / 2 - .05, W / 2 + .05, 1.45, 1.455, z0 - H / 2 - .06, z0 + H / 2 + .05, bo); cil((0, 1.44, z0 + H / 2 + .1), .035, W + .2, mat("tubo", (.45, .45, .42), .6, .4), (0, math.pi / 2, 0)); cil((0, 1.44, z0 - H / 2 - .07), .013, W + .12, mat("tubo2", (.05, .05, .05), .2, .5), (0, math.pi / 2, 0))
    m, pon = lienzo_emite(.95); m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .9; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.35, .35, .34, 1); m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0; _, pts = rejilla(lambda u, v: ((u - .5) * W, 1.445, z0 + (v - .5) * H), 8, 8, m)
    mes = madera("mesita", (.09, .04, .018), (.2, .1, .045)); bisel(caja(-.15, .75, -1.55, -.95, .66, .70, mes), .006); [cil((x, y, .33), .018, .66, mes) for x in (-.1, .7) for y in (-1.5, -1.0)]
    gr = mat("proy", (.30, .31, .29), .3, .4, Coat_Weight=.3); ne = mat("negro", (.02, .02, .02), 0, .4); bisel(caja(.1, .42, -1.42, -1.12, .72, .87, gr), .018, 5); cil((.26, -1.07, .80), .035, .12, ne, (math.pi / 2, 0, 0)); cil((.26, -1.27, .895), .125, .05, ne); cil((.26, -1.27, .925), .03, .02, gr)
    for k in range(40): a_ = k * math.pi / 20; o = caja(-.0016, .0016, -.022, .022, -.014, .014, mat("diapo", (.75, .73, .68), 0, .7) if k % 5 else ne); o.location = (.26 + .098 * math.cos(a_), -1.27 + .098 * math.sin(a_), .932); o.rotation_euler = (0, 0, a_ + math.pi / 2)
    le = mat("lente", (1, .95, .85), 0, .2, Emission_Strength=9.); le.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, .93, .8, 1); cil((.26, -1.008, .80), .024, .004, le, (math.pi / 2, 0, 0))
    giulia((.60, -1.22, .70), 215, pintura=mat("mini", G["color"], 0, .3, Coat_Weight=.6), defensas=True, esc=.055)
    for x, g in ((-.75, 8), (-1.7, -6)):  # sillas
        s = mat("silla", (.05, .03, .02), 0, .5); b = bpy.data.objects.new("s", None); S(b)
        for q in (caja(-.21, .21, -.2, .2, .43, .46, s), bisel(caja(-.2, .2, -.22, -.195, .62, .86, s), .01), *[caja(x_ - .012, x_ + .012, y_ - .012, y_ + .012, 0, .43 if y_ > 0 else .84, s) for x_ in (-.18, .18) for y_ in (-.2, .18)]): q.parent = b
        b.location = (x, -.55, 0); b.rotation_euler = (0, 0, math.radians(g))
    luz((-2.6, -1.5, 2.6), (0, 0, .8), 45, (1, .74, .5), (.5, .5)); luz((2.6, -2.2, 2.2), (.3, -1, .8), 26, (.55, .7, 1), (.6, .6)); return pts, pon, []
for T in [t for t in G["utileria"] if t["id"].split("_")[0] in a.tomas.split(",") or t["id"] in a.tomas.split(",")]:
    bpy.ops.wm.read_factory_settings(use_empty=True); esc = bpy.context.scene; R = esc.render; cy = esc.cycles; comunes(); import utileria; pts, pon, _ = {"tele": tele, "revista": revista, "proyector": proyector}[T["id"].split("_")[0]](T); n = T["cuadros"]
    c = S(bpy.data.objects.new("c", bpy.data.cameras.new("c"))); esc.camera = c; c.data.sensor_fit = "HORIZONTAL"; c.data.clip_start = .01; c.data.dof.use_dof = True; c.data.dof.aperture_fstop = T.get("f", 5.6); R.use_persistent_data = True; R.engine = "CYCLES"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(os.environ.get("UMBRAL", .015)); cy.use_denoising = True; cy.max_bounces = 7; cy.sample_clamp_indirect = 4; cy.caustics_reflective = False; cy.caustics_refractive = False; esc.view_settings.view_transform = "Raw"; esc.view_settings.exposure = -2; R.resolution_x, R.resolution_y = (round(q * a.esc) for q in G["lienzo"]); R.image_settings.file_format = "PNG"; R.image_settings.color_depth = "16"; R.image_settings.color_mode = "RGB"
    if a.gpu:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for tp in ("OPTIX", "CUDA", "HIP", "METAL"):
            try: pr.compute_device_type = tp; pr.get_devices(); [setattr(d, "use", d.type != "CPU") for d in pr.devices]; cy.device = "GPU"; cy.denoising_use_gpu = True; break
            except TypeError: pass
    os.makedirs(a.salida, exist_ok=True); cams = []; W, H = G["lienzo"]
    def camara(i):
        u = i / (n - 1); s = u * u * (3 - 2 * u) * .4 + u * .6; mz = lambda k: Vector(T[k][0]).lerp(Vector(T[k][1]), s); p, m = mz("c"), mz("m"); c.location = p; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (m - p).to_track_quat("-Z", "Y"); c.data.angle_x = math.radians(T["fov"][0] + (T["fov"][1] - T["fov"][0]) * s); c.data.dof.focus_distance = (m - p).length; bpy.context.view_layer.update(); return c.matrix_world.inverted(), W / 2 / math.tan(c.data.angle_x / 2)
    for i in range(n): M, f = camara(i); cams.append([f, [list(q) for q in M]])
    json.dump(dict(cuadros=n, puntos=pts, camaras=cams, lienzo=[W, H]), open(f"{a.salida}/{T['id']}.json", "w"))
    for i in ([int(x) for x in a.cuadros.split(",")] if a.cuadros else sorted(set(range(0, n, a.paso)) | {n - 1})):
        camara(i)
        for k, x in (("n", 0), ("b", 1)):
            r = f"{os.path.abspath(a.salida)}/{T['id']}-{k}-{i:04d}.png"
            if not a.cuadros and os.path.exists(r): continue
            pon(x); R.filepath = r; bpy.ops.render.render(write_still=True); print("cuadro", T["id"], k, i, flush=True)
