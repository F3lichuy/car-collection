"""Lo que comparten las escenas 3D (cine/epoca.py y cine/empalme.py): materiales, mallas, coches, cielo y luces."""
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

