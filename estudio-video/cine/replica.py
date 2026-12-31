"""La foto real recreada en 3D: el coche es un modelo de verdad; piso, paredes y gente salen de la foto, cada quien a su distancia. La cámara llega al encuadre exacto y ahí se corta a la original.
   Toma: tipo=replica, foto=ID (carpeta replicas/ID dentro de los modelos), desde=[dx,dy,dz] metros respecto a la cámara de la foto (derecha, adelante, arriba), mira=[x,y,z], acerca=lente de arranque respecto al final, corte=[cx,cy,zoom] igual que "de" en el montaje"""
import bpy, json, math, os
from mathutils import Vector, Matrix
import propias as PR
from propias import *
COL = dict(gris66=(.125, .125, .125), blanco=(.70, .70, .70), azul=(.002, .095, .165), svj=(.25, .010, .045), rojo70=(.34, .006, .003), miura=(.62, .075, .006), jota=(.80, .18, .004), alfa=(.40, .010, .008), primer=(.50, .50, .50), corsa=(.42, .010, .010), amarillo=(.90, .50, .001))
def _foto(n, ruta, f=1., piso=False, alfa=False, uv=None):  # la foto tal cual, sin luz encima; en el piso se oscurece donde pisa algo
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new("ShaderNodeOutputMaterial"); t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(ruta, check_existing=True); t.extension = "EXTEND"; t.interpolation = "Cubic"
    if uv: L.new(uv(N, L), t.inputs[0])
    e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = f; s = t.outputs[0]
    if piso:
        ao = N.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = piso; ao.samples = 8; p = N.new("ShaderNodeMath"); p.operation = "POWER"; p.inputs[1].default_value = 1.6; L.new(ao.outputs["AO"], p.inputs[0]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1; L.new(s, mx.inputs[6]); L.new(p.outputs[0], mx.inputs[7]); s = mx.outputs[2]
    L.new(s, e.inputs[0])
    if alfa: tr = N.new("ShaderNodeBsdfTransparent"); mz = N.new("ShaderNodeMixShader"); L.new(t.outputs[1], mz.inputs[0]); L.new(tr.outputs[0], mz.inputs[1]); L.new(e.outputs[0], mz.inputs[2]); L.new(mz.outputs[0], o.inputs[0])
    else: L.new(e.outputs[0], o.inputs[0])
    return m
def _curvas(o):
    a = o.animation_data.action; fs = a.fcurves if hasattr(a, "fcurves") else [c for l in a.layers for s in l.strips for b in s.channelbags for c in b.fcurves]; return [k for c in fs for k in c.keyframe_points]
def _vidrio(o):  # los primeros Miura: sin persianas, con un vidrio desde el que se ve el motor
    import bmesh; ms = [m.name if m else "" for m in o.data.materials]; bm = bmesh.new(); bm.from_mesh(o.data); K = [q for q in bm.faces if q.calc_center_median().z > .70 and abs(q.calc_center_median().x) < .60 and .45 < q.calc_center_median().y < 1.62 and ms[q.material_index].split("_")[0] in ("j9", "j13")]; P = [v.co.copy() for q in K for v in q.verts]; bmesh.ops.delete(bm, geom=K, context="FACES"); bm.to_mesh(o.data); bm.free(); ys = sorted(p.y for p in P); y0, y1 = ys[0], ys[-1]; V, n = [], 12
    for j in range(n + 1):
        y = y0 + (y1 - y0) * j / n; c = [p for p in P if abs(p.y - y) < .06]; x = max(abs(p.x) for p in c); z = max(p.z for p in c); V += [(s * x * k / 6 * 1, y, z - .02 * (k / 6) ** 2) for s, k in [(-1, k) for k in range(6, 0, -1)] + [(1, k) for k in range(7)]]
    g = mat("vidrio_a", (.02, .03, .03), 0, .03); q = g.node_tree.nodes["Principled BSDF"]; q.inputs["Alpha"].default_value = .30; q.inputs["Coat Weight"].default_value = 1; w = malla("vidrio_a", V, [(13 * j + k, 13 * j + k + 1, 13 * j + 14 + k, 13 * j + 13 + k) for j in range(n) for k in range(12)], g); w.parent = o.parent; [setattr(f, "use_smooth", True) for f in w.data.polygons]
def _placa(L_, b):
    ne = mat("placa_n", (.008, .008, .008), 0, .35); bl = mat("placa_b", (.80, .80, .78), 0, .4); fu = bpy.data.fonts.load(PR.MO + "/letrero.ttf"); q = [caja(-.265, .265, 2.170, 2.185, .478, .602, bl), caja(-.257, .257, 2.180, 2.188, .486, .594, ne)]
    for k, t in enumerate(L_): c = bpy.data.curves.new("t", "FONT"); c.body = t; c.font = fu; c.size = .042; c.align_x = "CENTER"; c.extrude = .0006; o = bpy.data.objects.new("t", c); bpy.context.scene.collection.objects.link(o); o.location = (0, 2.1892, .562 - .034 * k); o.rotation_euler = (math.pi / 2, 0, math.pi); c.materials.append(bl); q.append(o)
    [setattr(o, "parent", b) for o in q]
def replica(T):
    D_ = f"{PR.MO}/replicas/{T['foto']}"; J = json.load(open(D_ + "/mundo.json")); C = J["camara"]; W, H, f, cx, cy = J["w"], J["h"], C["f"], C["cx"], C["cy"]; R = Matrix(C["R"]); c0 = Vector(C["C"]); Rt = R.transposed(); rayo = lambda x, y: Rt @ Vector(((x - cx) / f, (y - cy) / f, 1)); n = T["cuadros"]; esc = bpy.context.scene
    def uv(N, L):  # proyector: cada punto del mundo toma el pixel de la foto que le toca
        g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeVectorMath"); s.operation = "SUBTRACT"; s.inputs[1].default_value = c0; L.new(g.outputs["Position"], s.inputs[0]); q = []
        for k in range(3): d = N.new("ShaderNodeVectorMath"); d.operation = "DOT_PRODUCT"; d.inputs[1].default_value = R[k]; L.new(s.outputs[0], d.inputs[0]); q.append(d.outputs["Value"])
        c = N.new("ShaderNodeCombineXYZ")
        for k, (a, b) in enumerate(((f / W, cx / W), (-f / H, 1 - cy / H))): v = N.new("ShaderNodeMath"); v.operation = "DIVIDE"; L.new(q[k], v.inputs[0]); L.new(q[2], v.inputs[1]); w = N.new("ShaderNodeMath"); w.operation = "MULTIPLY_ADD"; w.inputs[1].default_value = a; w.inputs[2].default_value = b; L.new(v.outputs[0], w.inputs[0]); L.new(w.outputs[0], c.inputs[k])
        g_ = J.get("margen", [2, 2, W - 2, H - 2]); sx = N.new("ShaderNodeSeparateXYZ"); L.new(c.outputs[0], sx.inputs[0]); c2 = N.new("ShaderNodeCombineXYZ")  # fuera de la foto sigue en espejo
        for k, (a, b) in enumerate(((g_[0] / W, g_[2] / W), (1 - g_[3] / H, 1 - g_[1] / H))): q1 = N.new("ShaderNodeMath"); q1.operation = "SUBTRACT"; q1.inputs[1].default_value = a; L.new(sx.outputs[k], q1.inputs[0]); q2 = N.new("ShaderNodeMath"); q2.operation = "PINGPONG"; q2.inputs[1].default_value = b - a; L.new(q1.outputs[0], q2.inputs[0]); q3 = N.new("ShaderNodeMath"); q3.inputs[1].default_value = a; L.new(q2.outputs[0], q3.inputs[0]); L.new(q3.outputs[0], c2.inputs[k])
        return c2.outputs[0]
    fo = _foto("fondo", D_ + "/fondo.png", uv=uv); P = J["pared"]
    if P:  # piso hasta la pared, y la pared levantada donde termina
        pi = _foto("piso", D_ + "/fondo.png", piso=J.get("sombra", .45), uv=uv); d = [(Vector(p) - c0.xy).length for p in P]; h_ = Vector((rayo(cx, cy).x, rayo(cx, cy).y)).normalized(); d_ = Vector((h_.y, -h_.x)); e0, e1 = Vector(P[0]) + (Vector(P[0]) - Vector(P[1])).normalized() * max(25, 1.2 * (Vector(P[0]) - Vector(P[-1])).length), Vector(P[-1]) + (Vector(P[-1]) - Vector(P[-2])).normalized() * max(25, 1.2 * (Vector(P[0]) - Vector(P[-1])).length); Q = [tuple(e0)] + P + [tuple(e1)]
        K = len(Q); malla("piso", [(*p, 0) for p in Q] + [(*(c0.xy - h_ * 4 + d_ * (-30 + 60 * k / (K - 1))), 0) for k in range(K)], [(k, k + 1, K + k + 1, K + k) for k in range(K - 1)], pi); alto = J.get("alto", 14); malla("pared", [(*p, 0) for p in Q] + [(*p, alto) for p in Q], [(k, k + 1, k + 1 + K, k + K) for k in range(K - 1)], fo)
    if J.get("cielo"): z = J["cielo"]; malla("cielo", [c0 + rayo(x, y) * z for x, y in ((-W, 2 * H), (2 * W, 2 * H), (2 * W, -H), (-W, -H))], [(0, 1, 2, 3)], fo)
    for k in J["capas"]:
        x0, y0, x1, y1 = k["px"]; o = malla(k["id"], [c0 + rayo(x, y) * k["z"] for x, y in ((x0, y1), (x1, y1), (x1, y0), (x0, y0))], [(0, 1, 2, 3)], _foto(k["id"], f"{D_}/{k['id']}.png", alfa=True)); u = o.data.uv_layers.new(name="u"); [setattr(u.data[i], "uv", q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    p = mat("laca", COL[T.get("color", J["color"])], 0, J.get("rug", .34), Coat_Weight=J.get("laca", .8), Coat_Roughness=.05); b, ru = PR.acompana(T.get("modelo", J["modelo"]), (0, 0, 0), 0, J["librea"] if J.get("librea") else "miura")
    for o in () if J.get("librea") else b.children_recursive:  # con librea, el coche conserva sus dibujos
        for i, m in enumerate(o.data.materials if o.type == "MESH" else ()):
            if m and m.name.startswith("pint") and not m.name.startswith("pintura2"): o.data.materials[i] = p
    if J.get("oro"):
        oro = mat("oro", (.46, .33, .15), .85, .38)
        for o in b.children_recursive:
            for i, m in enumerate(o.data.materials if o.type == "MESH" else ()):
                if m and (m.name.startswith("faldon") or (m.name.startswith(("rin", "maza")) and o.name.startswith("rueda"))): o.data.materials[i] = oro
    if J.get("rines"):
        ri = mat("rin_r", J["rines"], .2, .35)
        for o in b.children_recursive:
            for i, m in enumerate(o.data.materials if o.type == "MESH" else ()):
                if m and m.name.startswith("rin") and o.name.startswith("rueda"): o.data.materials[i] = ri
    if J.get("faro"):  # el reflector del faro, encendido por la luz del lugar
        fa = mat("faro_r", (.85, .85, .83), .3, .22, Coat_Weight=1., Coat_Roughness=.02)
        for o in b.children_recursive:
            for i, m in enumerate(o.data.materials if o.type == "MESH" else ()):
                if m and m.name.startswith("luz_faro"): o.data.materials[i] = fa
    if J.get("vidrio_atras"): _vidrio(next(o for o in b.children if o.name.startswith("tapa")))
    if J.get("placa"): _placa(J["placa"], b)
    if J.get("placa_del"):
        t_, y_, z_, a_ = J["placa_del"]; o = caja(-a_, a_, y_ - .012, y_ + .02, z_ - .058, z_ + .058, mat("placa_n", (.008, .008, .008), 0, .35)); o.parent = b; c = bpy.data.curves.new("t", "FONT"); c.body = t_; c.font = bpy.data.fonts.load(PR.MO + "/letrero.ttf"); c.size = .055; c.align_x = "CENTER"; c.align_y = "CENTER"; c.extrude = .0006; o = bpy.data.objects.new("t", c); bpy.context.scene.collection.objects.link(o); o.location = (0, y_ - .0126, z_); o.rotation_euler = (math.pi / 2, 0, 0); c.materials.append(mat("placa_b", (.80, .80, .78), 0, .4)); o.parent = b
    if J.get("sin_ruedas"): ng = mat("vacio", (.004, .004, .004), 0, 1); [setattr(caja(s * .68 - .07, s * .68 + .07, y - .36, y + .36, .30, .66, ng), "parent", b) for s in (-1, 1) for y in (-1.221, 1.3)]
    J.get("sin_ruedas") and [bpy.data.objects.remove(o) for o in list(b.children) if o.name.startswith(("rueda", "motor"))]
    if J.get("giran"):
        for q in b.children_recursive:
            if q.name.startswith("rueda"): [(setattr(q, "rotation_euler", (f_ * J["giran"], 0, 0)), q.keyframe_insert("rotation_euler", frame=f_)) for f_ in (-2, n + 2)]; [setattr(k, "interpolation", "LINEAR") for k in _curvas(q)]
    mundo(J.get("ambiente", (.9, .93, 1)), J.get("luz_ambiente", .55)); wn, wl = esc.world.node_tree.nodes, esc.world.node_tree.links; et = wn.new("ShaderNodeTexEnvironment"); et.image = bpy.data.images.load(D_ + "/original.png"); tc = wn.new("ShaderNodeTexCoord"); mp = wn.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, math.radians(J.get("reflejo_giro", 90))); wl.new(tc.outputs["Generated"], mp.inputs[0]); wl.new(mp.outputs[0], et.inputs[0]); bw = wn.new("ShaderNodeRGBToBW"); wl.new(et.outputs[0], bw.inputs[0]); pw = wn.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 5; wl.new(bw.outputs[0], pw.inputs[0]); ga = wn.new("ShaderNodeMath"); ga.operation = "MULTIPLY_ADD"; ga.inputs[1].default_value = J.get("destello", 6); ga.inputs[2].default_value = 1; wl.new(pw.outputs[0], ga.inputs[0]); lp = wn.new("ShaderNodeLightPath"); mg = wn.new("ShaderNodeMix"); mg.inputs[2].default_value = 1; wl.new(lp.outputs["Is Glossy Ray"], mg.inputs[0]); wl.new(ga.outputs[0], mg.inputs[3]); vm = wn.new("ShaderNodeVectorMath"); vm.operation = "SCALE"; wl.new(et.outputs[0], vm.inputs[0]); wl.new(mg.outputs[0], vm.inputs["Scale"]); wl.new(vm.outputs[0], wn["Background"].inputs[0]); wn["Background"].inputs[1].default_value = J.get("luz_ambiente", .55)  # los reflejos salen del mismo lugar
    for q in J.get("luces", []): o = luz(*q[:5]); o.visible_glossy = len(q) > 5
    if J.get("sol"): a_, g_, e_, co = J["sol"]; s = bpy.data.lights.new("sol", "SUN"); s.energy = e_; s.angle = .012; s.color = co; o = bpy.data.objects.new("sol", s); o.rotation_euler = (math.radians(90 - a_), 0, math.radians(g_)); esc.collection.objects.link(o)
    # cámara: termina clavada en el encuadre de la foto
    kx, ky, zo = T.get("corte", [.5, .5, 1]); RW = T.get("_rw", 16 / 9); aw, ah = (W, W / RW) if W / H < RW else (H * RW, H); aw, ah = aw / zo, ah / zo; mx = min(max(kx * W, aw / 2), W - aw / 2); my = min(max(ky * H, ah / 2), H - ah / 2)
    der, aba, ade = Rt @ Vector((1, 0, 0)), Rt @ Vector((0, 1, 0)), Rt @ Vector((0, 0, 1)); fin = Matrix((der, -aba, -ade)).transposed().to_quaternion(); d = T.get("desde", [1, 1, 0]); h = Vector((ade.x, ade.y, 0)).normalized(); ini = c0 + der * d[0] + h * d[1] + Vector((0, 0, d[2])); mi = Vector(T.get("mira", (0, 0, .6))); q0 = (mi - ini).to_track_quat("-Z", "Y"); llega = T.get("llega", n - 7)
    def camara(c, i):
        u = min(max(i / llega, 0), 1); s = u * u * u * (u * (6 * u - 15) + 10); s = .55 * s + .45 * (1 - (1 - u) ** 2.2); c.location = ini.lerp(c0, s); c.rotation_quaternion = q0.slerp(fin, s); c.data.sensor_width = 36; ac = T.get("acerca", 1.); c.data.lens = 36 * f / aw * (ac + (1 - ac) * s); c.data.shift_x = (mx - cx) / aw * s; c.data.shift_y = -(my - cy) / aw * s; [c.keyframe_insert("location", frame=i), c.keyframe_insert("rotation_quaternion", frame=i), c.data.keyframe_insert("lens", frame=i), c.data.keyframe_insert("shift_x", frame=i), c.data.keyframe_insert("shift_y", frame=i)]
    T["_camara"] = camara; T["_vista"] = "Standard"; T["_bn"] = J.get("bn")
