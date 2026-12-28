"""El coche 3D llega a un cuadro idéntico a una foto real. Render del coche con su sombra (sin fondo); la calle la pone cine/calca_union.py.
   python cine/calca.py ESCENA.json CARPETA COCHE.blend CAMARAS.json --cuadros 0,30,60 [--muestras 64] [--esc 1] [--gpu]"""
import bpy, sys, json, math, os, argparse, numpy as np, bmesh
from mathutils import Vector, Matrix
ap = argparse.ArgumentParser(); [ap.add_argument(x) for x in ("escena", "carpeta", "coche", "camaras")]
ap.add_argument("--cuadros", default="todos"); ap.add_argument("--muestras", type=int, default=64); ap.add_argument("--esc", type=float, default=1); ap.add_argument("--gpu", action="store_true"); a = ap.parse_args()
E = json.load(open(a.escena)); V = json.load(open(a.camaras))[E["sol"]]; T = E["mueve"]
QN = Matrix(V['QN']) if 'QN' in V else Matrix()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from calca_camino import camino
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(a.coche)); esc = bpy.context.scene; R = esc.render; cy = esc.cycles
for o in list(bpy.data.objects):
    if min((o.matrix_world @ Vector(c)).z for c in o.bound_box) < -0.03: bpy.data.objects.remove(o)
def mat(n, col, met=0., rug=.5, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = met; b.inputs["Roughness"].default_value = rug
    for q, v in k.items(): b.inputs[q.replace("_", " ")].default_value = v
    return m
cromo = mat("cromo_c", (.78, .78, .8), 1, .16); M = {"body": mat("pintura", E.get("color", (.24, .004, .012)), 0, .42, Coat_Weight=E.get("laca", .55), Coat_Roughness=.03, Specular_IOR_Level=.05), "tire": None, "chrome": cromo, "luz_faro": mat("faro", E.get("faro", (.5, .5, .5)), .6, .28, Coat_Weight=1.)}
v = bpy.data.materials.new("vidrio"); v.use_nodes = True; n = v.node_tree.nodes; n.clear(); L = v.node_tree.links; s = n.new("ShaderNodeOutputMaterial"); t = n.new("ShaderNodeBsdfTransparent"); t.inputs[0].default_value = (.82, .86, .86, 1); g = n.new("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value = .03; x = n.new("ShaderNodeMixShader"); f = n.new("ShaderNodeFresnel"); f.inputs[0].default_value = 1.6
ma = n.new("ShaderNodeMapRange"); ma.inputs["To Min"].default_value = E.get("reflejo_vidrio", .3); L.new(f.outputs[0], ma.inputs["Value"]); L.new(ma.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], s.inputs[0]); M["glass"] = v
if E.get("faro_luz"): b_ = M["luz_faro"].node_tree.nodes["Principled BSDF"]; b_.inputs["Emission Color"].default_value = (1, .82, .45, 1); b_.inputs["Emission Strength"].default_value = E["faro_luz"]
if E.get("rin"):  # el rin toma color; la llanta sigue negra
    for m in bpy.data.materials:
        if m.name.startswith("tire"):
            n = m.node_tree.nodes; b_ = next(q for q in n if q.type == "BSDF_PRINCIPLED"); e_ = b_.inputs["Base Color"].links[0].from_socket if b_.inputs["Base Color"].links else None; print("rin", e_)
            if e_: r_ = n.new("ShaderNodeValToRGB"); r_.color_ramp.elements[0].position = .06; r_.color_ramp.elements[0].color = (.012, .012, .012, 1); r_.color_ramp.elements[1].position = .3; r_.color_ramp.elements[1].color = (*E["rin"], 1); m.node_tree.links.new(e_, r_.inputs[0]); m.node_tree.links.new(r_.outputs[0], b_.inputs["Base Color"])
autos = [o for o in bpy.data.objects if o.type == "MESH"]
POS = E.get('postura')  # {giro: inclinación de la cámara, ruedas: {nombre: [dx,dy,dz,volante]}}
for o in autos:
    o.parent = None
    for i, m in enumerate(o.data.materials):
        k = m.name.split(".")[0] if m else ""
        if M.get(k): o.data.materials[i] = M[k]
        elif m and any(m.name.startswith(q) for q in E.get('cromar', [])): o.data.materials[i] = cromo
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
            if (E['sin_espejos'] != 'izq' or c[0][0] > 0) and min(abs(c[0][0]), abs(c[0][1])) > .58 and c[1][0] > -.95 and c[1][1] < 0 and c[1][1] - c[1][0] < .3 and c[2][0] > .72 and c[2][1] < 1.16: fuera += isla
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
for o in autos: t_ = o.data; t_.calc_loop_triangles(); mm = (Matrix(V['Q']) if 'Q' in V else Matrix()) @ ES @ o.matrix_world; arb.append(([mm @ q.co for q in t_.vertices], [tuple(q.vertices) for q in t_.loop_triangles]))
llanta = [bool(o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('tire')) for o in autos]; arb = [BVHTree.FromPolygons(x_, y_) for (x_, y_), z_ in zip(arb, llanta) if y_ and not z_]
def pega(px, py, sube):
    d = (RT.to_3x3() @ Vector(((px - W / 2) / f, -(py - H / 2) / f, -1))).normalized(); r = [q.ray_cast(C, d) for q in arb]; r = [q for q in r if q[0] is not None]; q = min(r, key=lambda z: z[3]) if r else None; return q[0] - d * sube if q else None
for j, (col, pol) in enumerate(E.get("calcas", [])):
    cx_, cy_ = np.mean(pol, 0); anillos = []; vs = [pega(cx_, cy_, .003 + j * .0008)]; den = []
    for a_, b_ in zip(pol, pol[1:] + pol[:1]): den += [np.array(a_) + (np.array(b_) - np.array(a_)) * t for t in np.linspace(0, 1, 7)[:-1]]
    for k_ in (.34, .67, 1): vs += [pega(cx_ + (q[0] - cx_) * k_, cy_ + (q[1] - cy_) * k_, .003 + j * .0008) for q in den]
    if any(q is None for q in vs): print("calca fuera", j); continue
    m_ = len(den); fs = [(0, 1 + i, 1 + (i + 1) % m_) for i in range(m_)] + [(1 + r_ * m_ + i, 1 + r_ * m_ + (i + 1) % m_, 1 + (r_ + 1) * m_ + (i + 1) % m_, 1 + (r_ + 1) * m_ + i) for r_ in (0, 1) for i in range(m_)]
    me = bpy.data.meshes.new("calca"); iv = ((Matrix(V['Q']) if 'Q' in V else Matrix()) @ ES).inverted(); me.from_pydata([iv @ q for q in vs], [], fs); me.materials.append(mat("calca", col, 0, .5)); o = bpy.data.objects.new("calca", me); esc.collection.objects.link(o); autos.append(o)
# parches: pedazos de la foto (números, rótulos) que se pegan a la carrocería 3D; alfa = lo claro (o lo oscuro) de la foto
if E.get("parches"):
    import cv2; from scipy.interpolate import RBFInterpolator
    pj = json.load(open(a.carpeta + "/puntos.json")); A1, A2 = np.array(pj["modelo"]), np.array(pj["foto"])
    if E.get("extra"): x_ = np.array(E["extra"], float); A1 = np.r_[A1, x_[:, :2]]; A2 = np.r_[A2, x_[:, 2:]]
    rb = RBFInterpolator(A2, A1 - A2, smoothing=E.get("suave", 20), kernel="thin_plate_spline"); FO = cv2.imread(E["foto"])
    for j, pa in enumerate(E["parches"]):
        q4 = np.float32(pa["cuad"]); aw, ah = pa.get("tex", [256, 256]); T_ = cv2.getPerspectiveTransform(q4, np.float32([[0, 0], [aw, 0], [aw, ah], [0, ah]])); pt = cv2.warpPerspective(FO, T_, (aw, ah), flags=cv2.INTER_CUBIC); l_ = pt.astype(np.float32).mean(-1); u0, u1 = pa.get("umbral", [140, 190]); al = np.clip((l_ - u0) / (u1 - u0), 0, 1) if "umbral" in pa else np.ones_like(l_)
        if pa.get("clave") == "amarillo": hs = cv2.cvtColor(pt, cv2.COLOR_BGR2HSV); al = ((hs[..., 0] > 13) & (hs[..., 0] < 34) & (hs[..., 1] > 120) & (hs[..., 2] > 60)).astype(np.float32); al = cv2.morphologyEx(cv2.morphologyEx(al, cv2.MORPH_CLOSE, cv2.getStructuringElement(2, (27, 27))), cv2.MORPH_OPEN, cv2.getStructuringElement(2, (17, 17))); nc, lb, st, _ = cv2.connectedComponentsWithStats((al > .5).astype(np.uint8)); al = cv2.GaussianBlur(np.isin(lb, [z_ for z_ in range(1, nc) if st[z_, 4] > 2500]).astype(np.float32), (0, 0), 1.2)
        for cx_, cy_, r_ in pa.get("tapa", []): z_ = cv2.perspectiveTransform(np.float32([[[cx_ + r_ * math.cos(t), cy_ + r_ * math.sin(t)] for t in np.linspace(0, 6.28, 24)]]), T_)[0]; cv2.fillPoly(al, [np.int32(z_)], 0)
        rgba = np.dstack([np.full((ah, aw, 3), np.array(pa["color"][::-1]) * 255) if "color" in pa else pt.astype(np.float32), al * 255]).astype(np.uint8); rgba[[0, -1]] = rgba[[0, -1]] * [1, 1, 1, 0]; rgba[:, [0, -1]] = rgba[:, [0, -1]] * [1, 1, 1, 0]; ruta = os.path.abspath(f"{a.carpeta}/parche{j}.png"); cv2.imwrite(ruta, rgba)
        nu = pa.get("malla", 24); Ti = np.linalg.inv(T_); g_ = np.array([[aw * i / nu, ah * k / nu, 1] for k in range(nu + 1) for i in range(nu + 1)]) @ Ti.T; g_ = g_[:, :2] / g_[:, 2:]; g_ = g_ + rb(g_); vs = [pega(*q, .004) for q in g_]; iv = ((Matrix(V["Q"]) if "Q" in V else Matrix()) @ ES).inverted()
        id0 = [q is not None for q in vs]; vs = [iv @ q if q is not None else Vector() for q in vs]; fs = [(k * (nu + 1) + i, k * (nu + 1) + i + 1, (k + 1) * (nu + 1) + i + 1, (k + 1) * (nu + 1) + i) for k in range(nu) for i in range(nu)]; fs = [q for q in fs if all(id0[z] for z in q) and max((vs[q[z]] - vs[q[z - 1]]).length for z in range(4)) < pa.get("salto", .12)]
        me = bpy.data.meshes.new("parche"); me.from_pydata(vs, [], fs); ul = me.uv_layers.new(); [setattr(ul.data[l.index], "uv", ((l.vertex_index % (nu + 1)) / nu, 1 - (l.vertex_index // (nu + 1)) / nu)) for l in me.loops]
        m = mat("parche", (1, 1, 1), 0, .5); n_ = m.node_tree.nodes; t_ = n_.new("ShaderNodeTexImage"); t_.image = bpy.data.images.load(ruta); m.node_tree.links.new(t_.outputs[0], n_["Principled BSDF"].inputs["Base Color"]); m.node_tree.links.new(t_.outputs[1], n_["Principled BSDF"].inputs["Alpha"]); me.materials.append(m); o = bpy.data.objects.new("parche", me); esc.collection.objects.link(o); autos.append(o); print("parche", j, len(fs))
med = (p1 + p2) / 2; malla("muro", lambda u, w: med + dm * ((u - .5) * 40) + Vector((0, 0, w * 9)), 80, 18, E.get("luz_muro", 1.))
o = malla("piso_reflejo", lambda u, w: Vector(((u - .5) * 24, (w - .5) * 24, -.004)), 60, 60, E.get("luz_piso", 1.)); o.visible_diffuse = True
me = bpy.data.meshes.new("sombra"); me.from_pydata([(-90, -90, 0), (90, -90, 0), (90, 90, 0), (-90, 90, 0)], [], [(0, 1, 2, 3)]); so = bpy.data.objects.new("sombra", me); so.is_shadow_catcher = True; so.visible_glossy = False; so.visible_diffuse = False; me.materials.append(mat("gris", (.35, .34, .34), 0, .9)); esc.collection.objects.link(so)
w = bpy.data.worlds.new("w"); w.use_nodes = True; esc.world = w; n = w.node_tree.nodes; L = w.node_tree.links; g = n.new("ShaderNodeTexCoord"); s = n.new("ShaderNodeSeparateXYZ"); cr = n.new("ShaderNodeValToRGB"); L.new(g.outputs["Generated"], s.inputs[0]); mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1; L.new(s.outputs["Z"], mr.inputs["Value"]); L.new(mr.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], n["Background"].inputs[0]); n["Background"].inputs[1].default_value = E.get("luz", 1.)
q = cr.color_ramp; q.elements[0].position = .5; q.elements[0].color = (.10, .095, .10, 1); q.elements[1].position = 1; q.elements[1].color = (1, 1, 1, 1); 
for p, c in E.get("cielo_rampa", [[.53, [.22, .21, .21]], [.60, [.45, .45, .47]], [.68, [.9, .9, .92]]]): e = q.elements.new(p); e.color = (*c, 1)
for s_ in E.get("soles", []): l = bpy.data.lights.new("sol", "SUN"); l.energy = s_["fuerza"]; l.angle = math.radians(s_.get("angulo", 30)); lo = bpy.data.objects.new("sol", l); lo.rotation_euler = [math.radians(x) for x in s_["rot"]]; esc.collection.objects.link(lo)
# otros coches de la época que acompañan: se ponen por los pixeles donde pisan sus llantas delanteras en la foto (o por posición)
OTROS = []
for ot in E.get("otros", []):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ot["glb"]); nu_ = [o for o in bpy.data.objects if o not in antes]; bpy.context.view_layer.update(); ms = [o for o in nu_ if o.type == "MESH"]; P_ = [o.matrix_world @ Vector(c_) for o in ms for c_ in o.bound_box]; lo_ = Vector([min(q[i] for q in P_) for i in range(3)]); hi_ = Vector([max(q[i] for q in P_) for i in range(3)]); k_ = ot["largo"] / max(hi_.x - lo_.x, hi_.y - lo_.y)
    base_ = bpy.data.objects.new("otro", None); esc.collection.objects.link(base_); aj = Matrix.Scale(k_, 4) @ Matrix.Translation(-Vector(((lo_.x + hi_.x) / 2, (lo_.y + hi_.y) / 2, lo_.z)))
    for o in ms: m_ = o.matrix_world.copy(); o.parent = None; o.parent = base_; o.matrix_parent_inverse = Matrix(); o.matrix_basis = aj @ m_
    if "llantas" in ot: g1, g2 = [suelo(*q) for q in ot["llantas"]]; ej = (g2 - g1).normalized(); ang = math.atan2(ej.y, ej.x); med_ = (g1 + g2) / 2; pos_ = med_ + Vector((-ej.y, ej.x, 0)) * ot["largo"] * .33
    else: pos_, ang = Vector(ot["pos"]), math.radians(ot.get("giro", 0))
    ang = math.radians(ot["giro"]) if "giro" in ot else ang; print("otro", ot["glb"].split("/")[-1], [round(x, 2) for x in pos_], round(math.degrees(ang), 1)); base_.rotation_euler = (0, 0, ang); OTROS.append((base_, pos_, ot))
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
    h = Vector(T.get("rumbo", [0, 1, 0]))
    for b_, q_, ot in OTROS: b_.location = q_ + h * T.get("avance", 0) * p["r"] * ot.get("ritmo", 1); b_.keyframe_insert("location", frame=i)
    h = h; des = Matrix.Translation(h * T.get("avance", 0) * p["r"]); g = min(max(i / T.get("postura_llega", T["llega"]), 0), 1); g = g * g * (3 - 2 * g)
    for o in autos:
        b = base[o.name]; ru = o in giro; QF = Matrix(V["Q"]) if "Q" in V else Matrix(); QL = QN if "Q" in V else Matrix()
        if ru: z = cen[o.name]; b = Matrix.Translation(z) @ Matrix.Rotation(p["avance"] / .33, 4, "X") @ Matrix.Translation(-z) @ b
        if ru and POS and POS.get("ancho_llanta"): z = cen[o.name]; b = Matrix.Translation(z) @ Matrix.Scale(POS["ancho_llanta"], 4, (1, 0, 0)) @ Matrix.Translation(-z) @ b
        if ru and POS:
            k_ = ("D" if z.y < 0 else "T") + ("I" if z.x > 0 else "D"); dx, dy, dz, vo, ca = POS["ruedas"][k_]; zz = ES @ z; vo0 = POS.get("volante0", 0) if z.y < 0 else 0
            giro_ = lambda v_, c_: Matrix.Translation(zz) @ Matrix.Rotation(math.radians(v_), 4, "Z") @ Matrix.Rotation(math.radians(c_), 4, "Y") @ Matrix.Translation(-zz)
            A_ = QL @ giro_(vo0, 0); B_ = Matrix.Translation(Vector((dx, dy, dz))) @ QF @ giro_(vo, ca); 
        else: A_, B_ = QL, QF @ Matrix.Rotation(p["cabeceo"], 4, "X") if not ru else QF
        qa, qb = A_.to_quaternion(), B_.to_quaternion(); ce = ES @ (cen[o.name] if ru else Vector((0, 0, .5))); mz = Matrix.Translation((A_ @ ce).lerp(B_ @ ce, g)) @ qa.slerp(qb, g).to_matrix().to_4x4() @ Matrix.Translation(-ce)
        o.rotation_mode = "QUATERNION"; o.matrix_world = des @ mz @ ES @ b; [o.keyframe_insert(k, frame=i) for k in ("location", "rotation_quaternion", "scale")]
os.makedirs(a.carpeta + "/coche", exist_ok=True); L = range(T["cuadros"]) if a.cuadros == "todos" else [int(x) for x in a.cuadros.split(",")]
for i in L:
    sal = f"{os.path.abspath(a.carpeta)}/coche/{i:04d}.png"
    if a.cuadros == "todos" and os.path.exists(sal): continue
    esc.frame_set(i); R.filepath = sal; bpy.ops.render.render(write_still=True); print("cuadro", i, flush=True)
