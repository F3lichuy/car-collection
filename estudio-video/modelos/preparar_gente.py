"""Elenco de los sesenta con personas realistas (MakeHuman / MPFB, licencia CC0): diez personas vestidas, posadas y listas para repetir.
   BLENDER_USER_RESOURCES=carpeta con extensions/user_default/mpfb
   python modelos/preparar_gente.py CARPETA_ASSETS(clothes, hair, skins...) SALIDA.blend"""
import bpy, addon_utils, sys, math, os, glob, random
from mathutils import Vector, Matrix
A, SAL = sys.argv[1:3]; addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services import HumanService as HS, TargetService as TS
[bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
una = lambda c, n: sorted(glob.glob(f"{A}/{c}/{n}/*.mhclo"))[0]
def imagen(f, lado=1024):
    im = bpy.data.images.load(f, check_existing=True)
    if max(im.size) > lado: e = lado / max(im.size); im.scale(int(im.size[0] * e), int(im.size[1] * e))
    im.pack(); return im
def material(n, f, rel=.7, tinte=None, alfa=False, piel=False, gana=1., sat=1.):
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = rel; b.inputs["Specular IOR Level"].default_value = .3
    t = N.new("ShaderNodeTexImage"); t.image = imagen(f); s = t.outputs[0]; h = N.new("ShaderNodeHueSaturation"); h.inputs["Saturation"].default_value = sat; h.inputs["Value"].default_value = gana; L.new(s, h.inputs["Color"]); s = h.outputs[0]
    if tinte: x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; L.new(s, x.inputs[6]); x.inputs[7].default_value = (*tinte, 1); s = x.outputs[2]
    L.new(s, b.inputs["Base Color"])
    if alfa: L.new(t.outputs[1], b.inputs["Alpha"])
    if piel: b.inputs["Subsurface Weight"].default_value = .12; b.inputs["Subsurface Radius"].default_value = (.012, .004, .002); b.inputs["Subsurface Scale"].default_value = 1
    if not piel and not alfa: b.inputs["Sheen Weight"].default_value = .15; b.inputs["Sheen Roughness"].default_value = .5
    return m
def difusa(carpeta):  # la textura que dice el material
    q = glob.glob(carpeta + "/*.mhmat"); q = [l.split(None, 1)[1].strip() for l in open(q[0], encoding="utf-8", errors="replace") if l.startswith("diffuseTexture")] if q else []
    return os.path.join(carpeta, os.path.basename(q[0])) if q else sorted(glob.glob(carpeta + "/*.png"))[0]
Q = {  # hacia dónde apuntan brazo y antebrazo: x hacia fuera, y hacia el frente, z arriba
 "suelto": ((.18, .02, -1), (.10, .22, -1)), "bolsillo": ((.38, -.18, -1), (-.10, .38, -.9)), "senala": ((.35, .75, -.28), (.10, 1, .12)), "barbilla": ((.16, .36, -1), (-.42, .42, .95)),
 "cruza_a": ((.20, .30, -1), (-1, .42, .14)), "cruza_b": ((.20, .24, -1), (-1, .60, .02)), "foto": ((.40, .74, -.42), (-.50, .30, .82)), "atras": ((.22, -.30, -1), (-.55, -.35, -.8)), "delante": ((.16, .10, -1), (-.62, .50, -.62)), "bolsa": ((.16, .05, -1), (.02, .75, .10))}
P = [  # (mujer, edad, peso, alto, piel, pelo, tinte del pelo, ropa, tinte de la ropa, zapatos, sombrero, brazo izq, brazo der, cabeza [gira, baja])
 (0, .62, .55, .55, "middleage_caucasian_male", "short02", (.8, .75, .7), "toigo_male_suit_tie_and_jacket", None, "shoes04", None, "cruza_b", "barbilla", (6, 6)),
 (0, .48, .45, .62, "young_caucasian_male2", "short04", (.9, .7, .5), "toigo_male_suit_3", None, "shoes01", None, "cruza_a", "cruza_b", (-8, 2)),
 (1, .42, .42, .52, "young_caucasian_female", "bob01", (1.6, 1.1, .8), "toigo_shift_dress", (5.2, .55, .45), "shoes03", None, "suelto", "bolsa", (8, 4)),
 (0, .72, .62, .56, "old_caucasian_male", "short01", (2.2, 2.2, 2.2), "toigo_male_double-breasted_suit", (1.7, 1.5, 1.2), "shoes04", "fedora01", "bolsillo", "bolsillo", (4, 5)),
 (0, .50, .48, .54, "middleage_caucasian_male", "short01", (.8, .7, .6), "toigo_suit_with_jacket_and_bowtie", (.8, .8, .8), "shoes04", None, "foto", "foto", (0, 3)),
 (1, .45, .40, .50, "young_caucasian_female2", "bob02", (.95, .78, .50), "wdg_mycenaean_tunic", (.55, .75, .85), "shoes03", None, "suelto", "senala", (-10, 4)),
 (0, .55, .52, .60, "middleage_african_male", "short01", (.6, .6, .6), "male_elegantsuit01", (1.6, 1.15, .8), "shoes01", None, "bolsillo", "senala", (-10, 4)),
 (0, .60, .70, .50, "old_caucasian_male", "short02", (1.8, 1.8, 1.8), "male_elegantsuit01", (1.5, 1.6, 1.3), "shoes01", "fedora_cocked", "atras", "atras", (6, 14)),
 (1, .60, .55, .48, "middleage_caucasian_female", "short03", (.7, .55, .45), "toigo_female_suit", (4.0, 3.3, 2.3), "shoes03", None, "delante", "delante", (-6, 12)),
 (0, .52, .50, .58, "young_asian_male", "short04", (.7, .7, .7), "toigo_male_double-breasted_suit", (.75, .75, .85), "shoes04", None, "cruza_b", "cruza_a", (10, 3)),
 (0, .50, .50, .55, "middleage_caucasian_male", "short04", (.8, .6, .4), "male_worksuit01", (.62, .62, .66), "shoes04", None, "suelto", "bolsa", (6, 14)),
 (0, .48, .48, .58, "young_caucasian_male", "short02", (.7, .55, .4), "male_casualsuit01", (.75, .75, .8), "shoes04", None, "cruza_a", "cruza_b", (-6, 10))]
def apunta(rig, h, v):
    bpy.context.view_layer.update(); p = rig.pose.bones[h]; a = (p.tail - p.head).normalized(); q = a.rotation_difference(Vector(v).normalized()); m = p.matrix.copy(); p.matrix = Matrix.Translation(m.translation) @ q.to_matrix().to_4x4() @ m.to_3x3().to_4x4(); bpy.context.view_layer.update()
def persona(i, mujer, edad, peso, alto, piel, pelo, tp, ropa, tr, zap, som, bi, bd, cab):
    d = TS.get_default_macro_info_dict(); r = piel.split("_")[1]; d.update(gender=0. if mujer else 1., age=edad, weight=peso - .08, height=alto - .06, muscle=.42 if mujer else .44, proportions=.62); d["race"] = {k: 1. if k == r else 0. for k in ("asian", "caucasian", "african")}
    h = HS.create_human(macro_detail_dict=d); rig = HS.add_builtin_rig(h, "game_engine"); pz = {h: lambda: material("piel", difusa(f"{A}/skins/{piel}"), .52, piel=True)}
    def pon(c, n, **k): o = HS.add_mhclo_asset(una(c, n) if c != "eyes" else f"{A}/eyes/{n}/{n}.mhclo", h, asset_type={"clothes": "Clothes", "hair": "Hair", "eyes": "Eyes", "eyebrows": "Eyebrows"}[c], subdiv_levels=0, material_type="MAKESKIN"); f = k.pop("f", None) or difusa(f"{A}/{c}/{n}"); pz[o] = lambda: material(n, f, **k)
    pon("clothes", ropa, rel=.85, tinte=tr, alfa=True); pon("clothes", zap, rel=.45, tinte=(.25, .22, .22), alfa=True); pon("hair", pelo, rel=.55, tinte=tp, alfa=True); pon("eyebrows", "eyebrow00" + str(1 + i % 6), alfa=True, rel=.8)
    pon("eyes", "low-poly", f=sorted(glob.glob(f"{A}/eyes/materials/*.png"))[i % len(glob.glob(f"{A}/eyes/materials/*.png"))], rel=.08); som and pon("clothes", som, rel=.95, tinte=(.55, .48, .42) if i == 3 else (.35, .33, .32), alfa=True)
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode="POSE"); gi = random.Random(i)
    for l, (a, b), s in (("l", Q[bi], 1), ("r", Q[bd], -1)):
        apunta(rig, "upperarm_" + l, (s * a[0], -a[1], a[2])); apunta(rig, "lowerarm_" + l, (s * b[0], -b[1], b[2])); apunta(rig, "hand_" + l, (s * b[0] * .9, -b[1], b[2] - .12))
        w = -.05 if mujer else -.035; apunta(rig, "thigh_" + l, (s * w * gi.uniform(.3, 1.3), -.02 + (.05 if s > 0 else -.03), -1)); apunta(rig, "calf_" + l, (s * w, .06, -1))
        for de in ("index", "middle", "ring", "pinky", "thumb"):  # dedos relajados: se doblan hacia la palma
            for k in (1, 2, 3):
                bpy.context.view_layer.update(); q = rig.pose.bones.get(f"{de}_0{k}_{l}"); H_ = rig.pose.bones; a = (q.tail - q.head).normalized(); an = (H_["index_01_" + l].head - H_["pinky_01_" + l].head).normalized(); m = q.matrix.copy()
                q.matrix = Matrix.Translation(m.translation) @ Matrix.Rotation(-s * math.radians((9 if de == "thumb" else 20 + 3 * k) + gi.uniform(-4, 6)), 4, an) @ m.to_3x3().to_4x4()
    for hu, e in (("spine_01", .25), ("neck_01", .4), ("head", .6)):
        bpy.context.view_layer.update(); p = rig.pose.bones[hu]; m = p.matrix.copy(); p.matrix = Matrix.Translation(m.translation) @ Matrix.Rotation(math.radians(cab[0]) * e, 4, "Z") @ Matrix.Rotation(math.radians(cab[1]) * e, 4, "X") @ m.to_3x3().to_4x4()
    if mujer: [h.modifiers.remove(q) for q in list(h.modifiers) if "Delete" in q.name and "shoes" in q.name]
    bpy.ops.object.mode_set(mode="OBJECT"); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); L = []
    for o, m in pz.items():
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new("x", me); bpy.context.collection.objects.link(q); me.materials.clear(); me.materials.append(m()); me.polygons.foreach_set("material_index", [0] * len(me.polygons)); [setattr(z, "use_smooth", True) for z in me.polygons]; q.vertex_groups.clear(); L.append(q)
        if mujer and len(L) == 3: import bmesh; bm = bmesh.new(); bm.from_mesh(me); z0 = min(v.co.z for v in bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > z0 + .078], context="VERTS"); bm.to_mesh(me); bm.free()  # zapato bajo, sin calcetín
    if som:  # nada de pelo atravesando el sombrero
        import bmesh; z0 = min(v.co.z for v in L[-1].data.vertices) + .035; bm = bmesh.new(); bm.from_mesh(L[3].data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > z0], context="VERTS"); bm.to_mesh(L[3].data); bm.free()
    if bi == "foto":  # la cámara de fotos, pegada a la cara
        z = rig.matrix_world @ rig.pose.bones["head"].matrix @ Vector((0, 0, 0)); ne = bpy.data.materials.new("camarita"); ne.use_nodes = True; ne.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.02, .02, .022, 1); ne.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .4
        for f, s, p in (("cube", (.062, .020, .036), (0, -.165, .045)), ("cyl", (.028, .028, .035), (0, -.212, .045))):
            bpy.ops.mesh.primitive_cube_add(size=2) if f == "cube" else bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=2, vertices=24, rotation=(math.pi / 2, 0, 0)); q = bpy.context.object; q.scale = s if f == "cube" else (s[0], s[1], s[2]); q.location = z + Vector(p); q.data.materials.append(ne); L.append(q)
    bpy.ops.object.select_all(action="DESELECT"); [q.select_set(True) for q in L]; bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.transform_apply(); bpy.ops.object.join(); q = bpy.context.object; q.name = f"persona{i}"; zs = min(v.co.z for v in q.data.vertices); q.data.transform(Matrix.Translation((0, 0, -zs)))
    [bpy.data.objects.remove(o, do_unlink=True) for o in list(pz) + [rig]]; print("persona", i, len(q.data.vertices), "alto", round(max(v.co.z for v in q.data.vertices), 2)); return q
for i, p in enumerate(P): persona(i, *p)
[bpy.data.materials.remove(m) for m in list(bpy.data.materials) if not m.users]; [bpy.data.images.remove(m) for m in list(bpy.data.images) if not m.users]; bpy.data.libraries.write(SAL, {bpy.data.objects[f"persona{i}"] for i in range(len(P))}, compress=True); print("listo", os.path.getsize(SAL) // 1000000, "MB")
