"""El coche 3D llega a un cuadro idéntico a una foto real. Render del coche con su sombra (sin fondo); la calle la pone cine/calca_union.py.
   python cine/calca.py ESCENA.json CARPETA COCHE.blend CAMARAS.json --cuadros 0,30,60 [--muestras 64] [--esc 1] [--gpu]"""
import bpy, sys, json, math, os, argparse, numpy as np, bmesh
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); [ap.add_argument(x) for x in ("escena", "carpeta", "coche", "camaras")]
ap.add_argument("--cuadros", default="todos"); ap.add_argument("--muestras", type=int, default=64); ap.add_argument("--esc", type=float, default=1); ap.add_argument("--gpu", action="store_true"); a = ap.parse_args()
E = json.load(open(a.escena)); V = json.load(open(a.camaras))[E["sol"]]; T = E["mueve"]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from calca_camino import camino
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a.coche)); esc = bpy.context.scene; R = esc.render; cy = esc.cycles
for o in list(bpy.data.objects):
    if min((o.matrix_world @ Vector(c)).z for c in o.bound_box) < -0.03: bpy.data.objects.remove(o)
def mat(n, col, met=0., rug=.5, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = met; b.inputs["Roughness"].default_value = rug
    for q, v in k.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
cromo = mat("cromo_c", (.78, .78, .8), 1, .16); M = {"body": mat("pintura", E.get("color", (.24, .004, .012)), 0, .42, Coat_Weight=E.get("laca", .55), Coat_Roughness=.03, Specular_IOR_Level=.05), "tire": None, "chrome": cromo, "luz_faro": mat("faro", (.5, .5, .5), .6, .28, Coat_Weight=1.)}
v = bpy.data.materials.new("vidrio"); v.use_nodes = True; n = v.node_tree.nodes; n.clear(); L = v.node_tree.links; s = n.new("ShaderNodeOutputMaterial"); t = n.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.82, .86, .86, 1); g = n.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .03; x = n.new("ShaderNodeMixShader"); f = n.new("ShaderNodeFresnel"); f.inputs[0].default_value = 1.6
ma = n.new("ShaderNodeMapRange"); ma.inputs["To Min"].default_value = E.get("reflejo_vidrio", .3); L.new(f.outputs[0], ma.inputs["Value"]); L.new(ma.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], s.inputs[0]); M["glass"] = v
autos = [o for o in bpy.data.objects if o.type == "MESH"]
for o in autos:
    o.parent = None
    for i, m in enumerate(o.data.materials):
        k = m.name.split(".")[0] if m else ""
        if M.get(k): o.data.materials[i] = M[k]
    if E.get("sin_espejos") and any(m and m.name.startswith("cromo") for m in o.data.materials) and max(abs((o.matrix_world @ Vector(c)).x) for c in o.bound_box) > .5:  # espejos: islas sueltas junto a la puerta
        bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); vis = set(); fuera = []
        for q in bm.verts:
            if q in vis: continue
            isla, pila = [], [q]; vis.add(q)
            while pila:
                z = pila.pop(); isla.append(z)
                for e in z.link_edges:
                    w = e.other_vert(z)
                    if w not in vis: vis.add(w); pila.append(w)
            c = [(min(z.co[i] for z in isla), max(z.co[i] for z in isla)) for i in range(3)]
            if min(abs(c[0][0]), abs(c[0][1])) > .58 and c[1][0] > -.95 and c[1][1] < -.2 and c[1][1] - c[1][0] < .3 and c[2][0] > .72 and c[2][1] < 1.1: fuera += isla
        if fuera: print("espejo fuera", o.name[:16], len(fuera)); bmesh.ops.delete(bm, geom=fuera, context="VERTS"); bm.transform(o.matrix_world.inverted()); bm.to_mesh(o.data)
        bm.free()
def defensa(puntos, z, alto, sal):  # hoja cromada que envuelve la punta del coche
    from mathutils.geometry import interpolate_bezier
    P = [Vector((*p, z)) for p in puntos]; P = P + [Vector((-p.x, p.y, p.z)) for p in reversed(P[:-1])]; fin = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        fin += [0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3) for t in np.linspace(0, 1, 9)[:-1]]
    fin.append(P[-1]); perfil = [(0, .5), (.55, .42), (.9, .2), (1, 0), (.9, -.2), (.55, -.42), (0, -.5), (-.1, 0)]; vs, fs = [], []
    for i, p in enumerate(fin):
        d = (fin[min(i + 1, len(fin) - 1)] - fin[max(i - 1, 0)]).normalized(); nn = Vector((d.y, -d.x, 0)); nn = nn if nn.y * math.copysign(1, p.y) > 0 or abs(nn.y) < .02 and nn.x * p.x > 0 else -nn; k = min(1, .55 + .45 * min(i, len(fin) - 1 - i) / 4); vs += [p + nn * u * sal + Vector((0, 0, w * alto * k)) for u, w in perfil]
    m = len(perfil)
    for i in range(len(fin) - 1): fs += [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for j in range(m)]
    fs += [tuple(range(m)), tuple(range((len(fin) - 1) * m, len(fin) * m))]; me = bpy.data.meshes.new("defensa"); me.from_pydata(vs, [], fs); me.update(); [setattr(q, "use_smooth", True) for q in me.polygons]; o = bpy.data.objects.new("defensa", me); o.data.materials.append(cromo); esc.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); autos.append(o)
for d in E.get("defensas", []): defensa(*d)
if E.get("sombra_interior", 1): pass
# --- la calle de la foto, invisible para la cámara, para que se refleje en la pintura
W, H = V["tam"]; f = V["f"]; RT = Matrix(V["RT"]); C = RT.translation; ar, ab, iz, de = E["lienzo"]; img = bpy.data.images.load(os.path.abspath(a.carpeta + "/fondo.png")); LW, LH = W + iz + de, H + ar + ab; inv = RT.inverted()
def uv(p): q = inv @ p; z = max(-q.z, .3); return ((q.x / z * f + W / 2 + iz) / LW, 1 - (-q.y / z * f + H / 2 + ar) / LH)
def suelo(px, py): d = RT.to_3x3() @ Vector(((px - W / 2) / f, -(py - H / 2) / f, -1)); k = -C.z / d.z; return C + d * k
p1, p2 = [suelo(*q) for q in E["muro"]]; dm = (p2 - p1).normalized(); NN = Vector((-dm.y, dm.x, 0)); 
def malla(nom, fn, nu, nv, pot):
    vs = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; fs = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], fs); u = me.uv_layers.new(); [setattr(u.data[l.index], "uv", uv(me.vertices[l.vertex_index].co)) for l in me.loops]; o = bpy.data.objects.new(nom, me); esc.collection.objects.link(o)
    m = bpy.data.materials.new(nom); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); t = n.new("ShaderNodeTexImage"); t.image = img; t.extension = "EXTEND"; e = n.new("ShaderNodeEmission"); e.inputs[1].default_value = pot; s = n.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(t.outputs[0], e.inputs[0]); m.node_tree.links.new(e.outputs[0], s.inputs[0]); me.materials.append(m); o.visible_camera = False; o.visible_shadow = False; return o
# calcomanías: polígonos dibujados sobre la foto que se pegan a la carrocería 3D
ES = Matrix.Diagonal((*V.get("esc", [1, 1, 1]), 1)); bpy.context.view_layer.update()
from mathutils.bvhtree import BVHTree
arb = []
for o in autos: t_ = o.data; t_.calc_loop_triangles(); mm = ES @ o.matrix_world; arb.append(([mm @ q.co for q in t_.vertices], [tuple(q.vertices) for q in t_.loop_triangles]))
arb = [BVHTree.FromPolygons(x_, y_) for x_, y_ in arb if y_]
def pega(px, py, sube):
    d = (RT.to_3x3() @ Vector(((px - W / 2) / f, -(py - H / 2) / f, -1))).normalized(); r = [q.ray_cast(C, d) for q in arb]; r = [q for q in r if q[0] is not None]; q = min(r, key=lambda z: z[3]) if r else None; return q[0] - d * sube if q else None
for j, (col, pol) in enumerate(E.get("calcas", [])):
    cx_, cy_ = np.mean(pol, 0); anillos = []; vs = [pega(cx_, cy_, .003 + j * .0008)]; den = []
    for a_, b_ in zip(pol, pol[1:] + pol[:1]): den += [np.array(a_) + (np.array(b_) - np.array(a_)) * t for t in np.linspace(0, 1, 7)[:-1]]
    for k_ in (.34, .67, 1): vs += [pega(cx_ + (q[0] - cx_) * k_, cy_ + (q[1] - cy_) * k_, .003 + j * .0008) for q in den]
    if any(q is None for q in vs): print("calca fuera", j); continue
    m_ = len(den); fs = [(0, 1 + i, 1 + (i + 1) % m_) for i in range(m_)] + [(1 + r_ * m_ + i, 1 + r_ * m_ + (i + 1) % m_, 1 + (r_ + 1) * m_ + (i + 1) % m_, 1 + (r_ + 1) * m_ + i) for r_ in (0, 1) for i in range(m_)]
    me = bpy.data.meshes.new("calca"); iv = ES.inverted(); me.from_pydata([iv @ q for q in vs], [], fs); me.materials.append(mat("calca", col, 0, .5)); o = bpy.data.objects.new("calca", me); esc.collection.objects.link(o); autos.append(o)
med = (p1 + p2) / 2; malla("muro", lambda u, w: med + dm * ((u - .5) * 40) + Vector((0, 0, w * 9)), 80, 18, E.get("luz_muro", 1.))
o = malla("piso_reflejo", lambda u, w: Vector(((u - .5) * 24, (w - .5) * 24, -.004)), 60, 60, E.get("luz_piso", 1.)); o.visible_diffuse = True
me = bpy.data.meshes.new("sombra"); me.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)]); so = bpy.data.objects.new("sombra", me); so.is_shadow_catcher = True; so.visible_glossy = False; so.visible_diffuse = False; me.materials.append(mat("gris", (.35, .34, .34), 0, .9)); esc.collection.objects.link(so)
w = bpy.data.worlds.new("w"); w.use_nodes = True; esc.world = w; n = w.node_tree.nodes; L = w.node_tree.links; g = n.new("ShaderNodeTexCoord"); s = n.new("ShaderNodeSeparateXYZ"); cr = n.new("ShaderNodeValToRGB"); L.new(g.outputs["Generated"], s.inputs[0]); mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1; L.new(s.outputs["Z"], mr.inputs["Value"]); L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], n["Background"].inputs[0]); n["Background"].inputs[1].default_value = E.get("luz", 1.)
q = cr.color_ramp; q.elements[0].position = .5; q.elements[0].color = (.10, .095, .10, 1); q.elements[1].position = 1; q.elements[1].color = (1, 1, 1, 1); 
for p, c in E.get("cielo_rampa", [[.53, [.22, .21, .21]], [.60, [.45, .45, .47]], [.68, [.9, .9, .92]]]): e = q.elements.new(p); e.color = (*c, 1)
for s_ in E.get("soles", []): l = bpy.data.lights.new("sol", "SUN"); l.energy = s_["fuerza"]; l.angle = math.radians(s_.get("angulo", 30)); lo = bpy.data.objects.new("sol", l); lo.rotation_euler = [math.radians(x) for x in s_["rot"]]; esc.collection.objects.link(lo)
R.engine = "CYCLES"; cy.samples = a.muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .012; cy.use_denoising = True; cy.max_bounces = 10; cy.transparent_max_bounces = 16; cy.sample_clamp_indirect = 4; R.film_transparent = True; esc.view_settings.view_transform = "Standard"; R.image_settings.file_format = "PNG"; R.image_settings.color_mode = "RGBA"; R.image_settings.color_depth = "16"
if a.gpu:
    pr = bpy.context.preferences.addons["cycles"].preferences
    for tp in ("OPTIX", "CUDA", "HIP", "METAL"):
        try: pr.compute_device_type = tp; pr.get_devices(); [setattr(d, "use", d.type != "CPU") for d in pr.devices]; cy.device = "GPU"; break
        except TypeError: pass
R.use_motion_blur = True; R.motion_blur_shutter = .5; R.fps = 30; R.resolution_x = round(1080 * a.esc); R.resolution_y = round(1920 * a.esc)
c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); esc.collection.objects.link(c); esc.camera = c; c.data.sensor_fit = "HORIZONTAL"; c.data.clip_start = .05
giro = [o for o in autos if o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith("tire")]; base = {o.name: o.matrix_world.copy() for o in autos}; cen = {o.name: sum((o.matrix_world @ Vector(k) for k in o.bound_box), Vector()) / 8 for o in giro}; ES = Matrix.Diagonal((*V.get("esc", [1, 1, 1]), 1)); esc.frame_start = 0; esc.frame_end = T["cuadros"]
for i in range(-1, T["cuadros"] + 2):
    p = camino(E, V, i); c.matrix_world = Matrix(p["RT"]); w0 = p["ancho"]; c.data.angle_x = 2 * math.atan(w0 / 2 / f); c.data.shift_x = (p["cx"] - W / 2) / w0; c.data.shift_y = -(p["cy"] - H / 2) / w0
    c.keyframe_insert("location", frame=i); c.rotation_mode = "QUATERNION"; c.keyframe_insert("rotation_quaternion", frame=i); [c.data.keyframe_insert(k, frame=i) for k in ("lens", "shift_x", "shift_y")]
    mv = Matrix.Translation(p["pos"]) @ Matrix.Rotation(p["cabeceo"], 4, "X")
    for o in autos:
        b = base[o.name]
        if o in giro: z = cen[o.name]; b = Matrix.Translation(z) @ Matrix.Rotation(p["avance"] / .33, 4, "X") @ Matrix.Translation(-z) @ b; m = Matrix.Translation(p["pos"]) @ ES @ b
        else: m = mv @ ES @ b
        o.rotation_mode = "QUATERNION"; o.matrix_world = m; [o.keyframe_insert(k, frame=i) for k in ("location", "rotation_quaternion", "scale")]
os.makedirs(a.carpeta + "/coche", exist_ok=True); L = range(T["cuadros"]) if a.cuadros == "todos" else [int(x) for x in a.cuadros.split(",")]
for i in L:
    sal = f"{os.path.abspath(a.carpeta)}/coche/{i:04d}.png"
    if a.cuadros == "todos" and os.path.exists(sal): continue
    esc.frame_set(i); R.filepath = sal; bpy.ops.render.render(write_still=True); print("cuadro", i, flush=True)
