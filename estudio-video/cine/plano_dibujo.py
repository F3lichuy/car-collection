"""Dibujo técnico a lápiz del coche (perfil, frente y atrás) para la mesa de Giugiaro.  python cine/plano_dibujo.py COCHE.blend SALIDA.png FUENTE.ttf"""
import bpy, sys, math, numpy as np, cv2, os
from mathutils import Vector
car, sal, fu = [os.path.abspath(x) for x in sys.argv[1:4]]; bpy.ops.wm.open_mainfile(filepath=car); e = bpy.context.scene; R = e.render
m = bpy.data.materials.new("n"); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); g = n.new("ShaderNodeNewGeometry"); q = n.new("ShaderNodeVectorMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = (.5, .5, .5); q.inputs[2].default_value = (.5, .5, .5); em = n.new("ShaderNodeEmission"); s = n.new("ShaderNodeOutputMaterial"); L = m.node_tree.links; L.new(g.outputs["Normal"], q.inputs[0]); L.new(q.outputs[0], em.inputs[0]); L.new(em.outputs[0], s.inputs[0])
for o in bpy.data.objects:
    for i in range(len(o.data.materials)):
        if not o.data.materials[i].name.startswith("n"): o.data.materials[i] = m
R.engine = "CYCLES"; e.cycles.samples = 6; e.cycles.use_denoising = False; e.view_settings.view_transform = "Raw"; R.film_transparent = True; c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); e.collection.objects.link(c); e.camera = c; c.data.type = "ORTHO"; H = 1000
hoja = np.full((2130, 3000), 255, np.float32); PX = 640.  # pixeles por metro
def vista(p, ancho, x, y):
    R.resolution_x = int(ancho * PX); R.resolution_y = int(1.5 * PX); c.data.ortho_scale = ancho if ancho > 1.5 else 1.5; c.data.sensor_fit = "HORIZONTAL"; c.data.ortho_scale = ancho; c.location = p; c.rotation_euler = (Vector((0, 0, .68)) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); R.filepath = "/tmp/_v.png"; bpy.ops.render.render(write_still=True)
    im = cv2.imread("/tmp/_v.png", -1); b = im[..., :3].copy(); b[im[..., 3] < 128] = 0; ed = np.zeros(b.shape[:2], np.uint8)
    for k in range(3): ed |= cv2.Canny(cv2.GaussianBlur(b[..., k], (0, 0), 1.1), 26, 70)
    t = cv2.GaussianBlur(255 - ed.astype(np.float32) * .85, (0, 0), .8); sil = cv2.Canny(im[..., 3], 100, 200); t = np.minimum(t, 255 - cv2.GaussianBlur(cv2.dilate(sil, np.ones((3, 3))).astype(np.float32), (0, 0), .8)); h, w = t.shape; hoja[y:y + h, x:x + w] = np.minimum(hoja[y:y + h, x:x + w], t)
vista((9, 0, .68), 4.3, 124, 260); vista((0, -9, .68), 1.95, 200, 1150); vista((0, 9, .68), 1.95, 1560, 1150)
def lin(a, b, v=150, g=2): cv2.line(hoja, a, b, float(v), g, cv2.LINE_AA)
yb = 260 + int((.75 + .68) * PX); lin((60, yb), (2940, yb), 120)
for y in (.23, 1.29): lin((60, int(260 + (.75 + .68 - y) * PX)), (2940, int(260 + (.75 + .68 - y) * PX)), 205, 1)
xc = 124 + int(2.15 * PX); ej = [xc + int(v * PX) for v in (-1.34, 1.01)]
for x in ej: lin((x, 700), (x, yb + 95), 170, 1)
lin((ej[0], yb + 75), (ej[1], yb + 75), 110)
import subprocess
cv2.imwrite(sal, np.clip(hoja, 0, 255).astype(np.uint8)); t = lambda g, x, y, k, z: ["-gravity", g, "-pointsize", str(k), "-annotate", f"+{x}+{y}", z]
subprocess.run(["convert", sal, "-font", fu, "-fill", "gray25", *t("NorthWest", 124, 80, 86, "GIULIA SPRINT GT"), *t("NorthEast", 124, 100, 62, "BERTONE"), *t("NorthWest", (ej[0] + ej[1]) // 2 - 50, yb + 22, 44, "2350"), "-colorspace", "sRGB", "-type", "TrueColor", sal], check=True); print("dibujo listo")
