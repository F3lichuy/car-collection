"""Lee un coche de BeamNG (jbeam + pc + dae) y junta solo las piezas de una configuración.
   python -I modelos/beam.py CARPETA_VEHICULOS COCHE CONFIG.pc SALIDA.npz [--piezas]
   La salida trae por pieza: puntos, caras, normales, uv, materiales. Ejes de BeamNG: el frente es -Y, igual que los nuestros."""
import sys, os, re, json, glob, math, numpy as np
import xml.etree.ElementTree as ET
def suelto(s):  # JSON relajado: comentarios y comas opcionales
    i, n = 0, len(s)
    def salta():
        nonlocal i
        while i < n:
            if s[i] in " \t\r\n,:\ufeff": i += 1
            elif s.startswith("//", i): i = s.find("\n", i); i = n if i < 0 else i
            elif s.startswith("/*", i): j = s.find("*/", i); i = n if j < 0 else j + 2
            else: return
    def v():
        nonlocal i
        salta()
        if i >= n: raise EOFError
        c = s[i]
        if c == "{":
            i += 1; d = {}
            while True:
                salta()
                if i >= n or s[i] == "}": i += 1; return d
                k = v(); d[k if isinstance(k, str) else str(k)] = v()
        if c == "[":
            i += 1; l = []
            while True:
                salta()
                if i >= n or s[i] == "]": i += 1; return l
                l.append(v())
        if c == '"':
            j = i + 1
            while s[j] != '"': j += 2 if s[j] == "\\" else 1
            r = s[i + 1:j]; i = j + 1; return r
        m = re.compile(r"[^\s,:\]\}\[\{\"]+").match(s, i)
        if not m: i += 1; return None
        i = m.end(); t = m.group(0)
        if t in ("true", "false", "null"): return {"true": True, "false": False, "null": None}[t]
        try: return float(t)
        except ValueError: return t
    return v()
def main():
    D, coche, pc, sal = sys.argv[1:5]; partes = {}
    for f in glob.glob(D + "/**/*.jbeam", recursive=True):
        try: q = suelto(open(f, encoding="utf-8", errors="replace").read())
        except Exception as e: print("no se leyó", f, repr(e)[:60]); continue
        for k, x in q.items():
            if isinstance(x, dict): partes.setdefault(k, x)
    C = suelto(open(f"{D}/{coche}/{pc}", encoding="utf-8", errors="replace").read()); el = C.get("parts", {}); usa, falta, vis = [], [], set()
    def baja(p):
        if not p or p in vis: return
        vis.add(p); x = partes.get(p)
        if x is None: falta.append(p); return
        cab = []
        for r in x.get("flexbodies", []):
            if isinstance(r, list) and r and isinstance(r[0], str) and r[0] != "mesh": e = {}; [e.update(q) for q in r if isinstance(q, dict)]; usa.append((r[0], p, e))
        for r in x.get("props", []):
            if isinstance(r, list) and r and r[0] == "func": cab = r
            elif isinstance(r, list) and cab and "mesh" in cab: usa.append((r[cab.index("mesh")], p, dict(prop=1, fila=[q for q in r if isinstance(q, (dict, float))][:4])))
        for r in x.get("slots", []) + x.get("slots2", []):
            if isinstance(r, list) and len(r) > 1 and r[0] not in ("type", "name"): baja(el.get(r[0], r[1] if isinstance(r[1], str) else ""))
    raiz = [k for k, x in partes.items() if x.get("slotType") == "main"]; print("raíz", raiz, "config", C.get("mainPartName")); baja(C.get("mainPartName") or raiz[0])
    print("piezas", len(usa), "sin definir", falta[:20]); quiero = {u[0] for u in usa}
    if "--piezas" in sys.argv: [print(u) for u in usa]; return
    out, ns = {}, "{http://www.collada.org/2005/11/COLLADASchema}"; hay = {}
    for f in glob.glob(D + "/**/*.dae", recursive=True):
        nodo, gid, geo = {}, None, {}
        # primera pasada: qué geometría usa cada nodo (los nodos van al final, así que se guardan todas las que podrían servir por nombre)
        txt = open(f, encoding="utf-8", errors="replace").read(); vs = txt[txt.find("<library_visual_scenes"):txt.find("</library_visual_scenes>") + 24]; esc = ET.fromstring(vs.replace("xlink:", "")) if vs.strip() else None
        if esc is None: continue
        def recorre(e, M):
            for q in e:
                if q.tag == "node":
                    m = q.find("matrix"); A = M @ (np.array(m.text.split(), float).reshape(4, 4) if m is not None else np.eye(4)); nm = q.get("name")
                    if nm in quiero and nm not in hay:
                        for ig in q.iter("instance_geometry"):
                            nodo.setdefault(ig.get("url")[1:], []).append((nm, A, {b.get("symbol"): b.get("target")[1:] for b in ig.iter("instance_material")})); hay[nm] = os.path.basename(f)
                    recorre(q, A)
                elif q.tag == "visual_scene": recorre(q, M)
        recorre(esc, np.eye(4)); up = re.search(r"<up_axis>(\w+)", txt).group(1); un = float((re.search(r'<unit[^>]*meter="([^"]+)"', txt) or [0, "1"])[1]); print(os.path.basename(f), "nodos", sum(map(len, nodo.values())), up, un)
        for g, L in nodo.items():
            a = txt.find(f'<geometry id="{g}"'); q = ET.fromstring(txt[a:txt.find("</geometry>", a) + 11]).find("mesh"); src = {}
            for s in q.findall("source"): fa = s.find("float_array"); st = int(s.find("technique_common/accessor").get("stride", 1)); src[s.get("id")] = np.array((fa.text or "").split(), np.float32).reshape(-1, st)
            vert = {v.get("id"): v.find("input").get("source")[1:] for v in q.findall("vertices")}
            for t in [*q.findall("triangles"), *q.findall("polylist"), *q.findall("polygons")]:
                if t.tag == "polygons": continue
                inp = {}; [inp.setdefault(i.get("semantic"), (int(i.get("offset")), i.get("source")[1:])) for i in t.findall("input") if i.get("set", "0") == "0"]; w = max(int(i.get("offset")) for i in t.findall("input")) + 1; pt = t.find("p")
                if pt is None or not pt.text: continue
                P = np.array(pt.text.split(), np.int32).reshape(-1, w)
                if t.tag == "polylist":
                    vc = np.array(t.find("vcount").text.split(), int); I, k = [], 0
                    for c in vc: I += [(k, k + j, k + j + 1) for j in range(1, c - 1)]; k += c
                    P = P[np.array(I).ravel()]
                pos = src[vert[inp["VERTEX"][1]]]; iv = P[:, inp["VERTEX"][0]]; no = src[inp["NORMAL"][1]][P[:, inp["NORMAL"][0]]] if "NORMAL" in inp else np.zeros((len(P), 3), np.float32); uv = src[inp["TEXCOORD"][1]][P[:, inp["TEXCOORD"][0]]][:, :2] if "TEXCOORD" in inp else np.zeros((len(P), 2), np.float32)
                for nm, A, mm in L:
                    X = pos @ A[:3, :3].T + A[:3, 3]; N = no @ np.linalg.inv(A[:3, :3]); N /= np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]; k = f"{nm}|{mm.get(t.get('material'), t.get('material'))}"
                    while k in out: k += "+"
                    if np.linalg.det(A[:3, :3]) < 0: r = np.arange(len(iv)).reshape(-1, 3)[:, ::-1].ravel(); iv2, N, uv2 = iv[r], N[r], uv[r]
                    else: iv2, uv2 = iv, uv
                    out[k] = dict(v=X.astype(np.float32), f=iv2.reshape(-1, 3), n=N.astype(np.float32), uv=uv2)
    print("sin malla:", sorted(quiero - set(hay))[:30]); info = {}
    for nm, p, e in usa: info.setdefault(nm, []).append(dict(parte=p, **e))
    flat = {}; [flat.update({f"{k}|{c}": x[c] for c in x}) for k, x in out.items()]; np.savez(sal, info=json.dumps(info), **flat); print("caras", sum(len(x["f"]) for x in out.values()), "grupos", len(out))
if __name__ == "__main__": main()
