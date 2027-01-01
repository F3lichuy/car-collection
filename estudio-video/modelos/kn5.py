"""Lee un .kn5 de Assetto Corsa: guarda las texturas y un .blend con cada malla en su lugar (metros, z hacia arriba) y el material con su textura.
   python -I modelos/kn5.py ENTRADA.kn5 CARPETA_SALIDA   (imprime árbol, materiales y medidas)"""
import struct, sys, os, re, json
import numpy as np
class Lee:
    def __init__(s, d): s.d = d; s.i = 0
    def u(s, f): v = struct.unpack_from("<" + f, s.d, s.i); s.i += struct.calcsize("<" + f); return v if len(v) > 1 else v[0]
    def b(s, n):
        if n < 0 or s.i + n > len(s.d): raise ValueError(f"tamaño imposible {n} en {s.i}")
        r = s.d[s.i:s.i + n]; s.i += n; return r
    def t(s): return s.b(s.u("i")).decode("utf-8", "replace")
def kn5(ruta):
    L = Lee(open(ruta, "rb").read())
    if L.b(6) != b"sc6969": raise SystemExit("no es un kn5 (o viene cifrado)")
    v = L.u("i"); v > 5 and L.u("i"); tex = {}
    for _ in range(L.u("i")):
        if L.u("i"): n = L.t(); tex[n] = L.b(L.u("i"))
    mats = []
    for _ in range(L.u("i")):
        m = dict(nombre=L.t(), shader=L.t()); m["mezcla"], m["recorte"] = L.u("2B"); v > 4 and L.u("i"); m["prop"] = {}
        for _ in range(L.u("i")): n = L.t(); x = L.u("10f"); m["prop"][n] = (x[0], *x[3:6])
        m["tex"] = {}
        for _ in range(L.u("i")): n = L.t(); L.u("i"); m["tex"][n] = L.t()
        mats.append(m)
    mallas = []; arbol = []
    def nodo(M, padre, h):
        if h > 60: raise ValueError("árbol demasiado hondo")
        ti = L.u("i"); n = L.t(); hijos = L.u("i"); act = L.u("B")
        if ti == 1: M = np.array(L.u("16f")).reshape(4, 4) @ M; arbol.append((h, n)); padre = padre + [n]
        elif ti in (2, 3):
            _, vis, tr = L.u("3B")
            if ti == 3: [(L.t(), L.b(64)) for _ in range(L.u("i"))]
            k = L.u("i"); w = 11 if ti == 2 else 19; V = np.frombuffer(L.b(k * w * 4), "<f4").reshape(k, w); q = L.u("i"); I = np.frombuffer(L.b(q * 2), "<u2").reshape(-1, 3).astype(int); mt, capa, lin, lout = L.u("2i2f"); ren = 1
            if ti == 2: L.u("4f"); ren = L.u("B")
            if len(I) and I.max() >= k: raise ValueError("índice fuera de rango en " + n)
            mallas.append(dict(n=n, padre=padre, P=np.c_[V[:, :3], np.ones(k)] @ M, N=V[:, 3:6] @ M[:3, :3], uv=V[:, 6:8], I=I, mat=mt, ver=bool(act and vis and ren), lod=(lin, lout)))
        else: raise ValueError(f"nodo {ti}")
        for _ in range(hijos): nodo(M, padre, h + 1)
    nodo(np.eye(4), [], 0); return tex, mats, mallas, arbol
def limpio(n): return re.sub(r"[^\w.\-]", "_", os.path.basename(n.replace("\\", "/")))[:100] or "x"
if __name__ == "__main__":
    ent, sal = sys.argv[1:3]; tex, mats, ma, ar = kn5(ent); os.makedirs(sal + "/tex", exist_ok=True); [open(f"{sal}/tex/{limpio(n)}", "wb").write(d) for n, d in tex.items()]
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); MM = []
    for m in mats:
        q = bpy.data.materials.new(m["nombre"]); q.use_nodes = True; b = q.node_tree.nodes["Principled BSDF"]; d = m["tex"].get("txDiffuse"); f = f"{sal}/tex/{limpio(d)}" if d else ""
        if os.path.isfile(f):
            try: t = q.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(f, check_existing=True); t.image.pack(); q.node_tree.links.new(t.outputs[0], b.inputs[0]); (m["mezcla"] or m["recorte"]) and q.node_tree.links.new(t.outputs[1], b.inputs["Alpha"])
            except RuntimeError: print("textura ilegible", d)
        MM.append(q)
    for k, m in enumerate(ma):
        P = m["P"]; me = bpy.data.meshes.new(m["n"]); me.from_pydata(np.c_[P[:, 0], -P[:, 2], P[:, 1]].tolist(), [], m["I"].tolist()); u = me.uv_layers.new(); u.data.foreach_set("uv", (m["uv"][m["I"].ravel()] * [1, -1] + [0, 1]).astype("f4").ravel()); N = np.c_[m["N"][:, 0], -m["N"][:, 2], m["N"][:, 1]]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices(N.tolist()); me.materials.append(MM[m["mat"]]); o = bpy.data.objects.new(m["n"], me); o["padres"] = "/".join(m["padre"]); o["visible"] = m["ver"]; o["lod"] = list(m["lod"]); bpy.context.scene.collection.objects.link(o)
    Q = np.vstack([m["P"][:, :3] for m in ma]); print("medidas (ancho, alto, largo):", np.ptp(Q, 0).round(2), "mallas", len(ma), "triángulos", sum(len(m["I"]) for m in ma), "texturas", len(tex)); [print("  " * h + n) for h, n in ar[:120]]; [print(i, m["nombre"], m["shader"], m["tex"].get("txDiffuse")) for i, m in enumerate(mats)]
    json.dump(mats, open(sal + "/materiales.json", "w"), indent=1); bpy.ops.wm.save_as_mainfile(filepath=sal + "/crudo.blend")
