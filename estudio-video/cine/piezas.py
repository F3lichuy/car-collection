"""Piezas que se le agregan a un coche: defensas cromadas."""
import bpy, bmesh, math, numpy as np
from mathutils import Vector
def defensa(puntos, z, alto, sal, cromo):  # hoja cromada que envuelve la punta del coche
    P = [Vector((*p, z)) for p in puntos]; P = P + [Vector((-p.x, p.y, p.z)) for p in reversed(P[:-1])]; fin = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        fin += [0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3) for t in np.linspace(0, 1, 9)[:-1]]
    fin.append(P[-1]); perfil = [(0, .5), (.55, .42), (.9, .2), (1, 0), (.9, -.2), (.55, -.42), (0, -.5), (-.1, 0)]; vs, fs = [], []
    for i, p in enumerate(fin):
        d = (fin[min(i + 1, len(fin) - 1)] - fin[max(i - 1, 0)]).normalized(); nn = Vector((d.y, -d.x, 0)); nn = nn if nn.y * math.copysign(1, p.y) > 0 or abs(nn.y) < .02 and nn.x * p.x > 0 else -nn; k = min(1, .55 + .45 * min(i, len(fin) - 1 - i) / 4); vs += [p + nn * u * sal + Vector((0, 0, w * alto * k)) for u, w in perfil]
    m = len(perfil)
    for i in range(len(fin) - 1): fs += [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for j in range(m)]
    fs += [tuple(range(m)), tuple(range((len(fin) - 1) * m, len(fin) * m))]; me = bpy.data.meshes.new("defensa"); me.from_pydata(vs, [], fs); me.update(); [setattr(q, "use_smooth", True) for q in me.polygons]; o = bpy.data.objects.new("defensa", me); o.data.materials.append(cromo); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return o
