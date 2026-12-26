"""Deja un .glb listo para el estudio sin abrir Blender: quita piezas, renombra y cambia materiales.
  python modelos/ajustar_glb.py entrada.glb salida.glb ajustes.json
ajustes.json: {"_quitar_mat": ["ground"], "_quitar_nodo": ["regex"], "_por_nodo": {"Main_Body": "body_paint"},   <- material nuevo según el nombre de la pieza
  "mat": {"nombre viejo o nuevo": {"nombre": "tire", "color": [r,g,b], "opaco": 1, "metal": 0, "rugoso": .5, "sinTextura": true}}}"""
import sys, json, struct, re
ent, sal, aj = sys.argv[1:4]; A = json.load(open(aj)); b = open(ent, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); resto = b[20 + n:]
Ms = j["materials"]; fuera = {i for i, m in enumerate(Ms) if any(re.search(q, m.get("name", "")) for q in A.get("_quitar_mat", []))}; nuevos = {}
for nodo in j["nodes"]:
    if "mesh" not in nodo: continue
    nom = nodo.get("name", ""); me = j["meshes"][nodo["mesh"]]
    if any(re.search(q, nom) for q in A.get("_quitar_nodo", [])): del nodo["mesh"]; continue
    pr = [p for p in me["primitives"] if p.get("material") not in fuera]
    if not pr: del nodo["mesh"]; continue
    for q, m in A.get("_por_nodo", {}).items():
        if re.search(q, nom):
            if m not in nuevos: nuevos[m] = len(Ms); Ms.append({"name": m, "doubleSided": True, "pbrMetallicRoughness": {}})
            pr = [{**p, "material": nuevos[m]} for p in pr]; break
    j["meshes"].append({**me, "primitives": pr}); nodo["mesh"] = len(j["meshes"]) - 1
for m in Ms:
    a = A.get("mat", {}).get(m.get("name"))
    if not a: continue
    p = m.setdefault("pbrMetallicRoughness", {}); m["name"] = a.get("nombre", m["name"]); o = a.get("opaco")
    if a.get("sinTextura"): [p.pop(k, 0) for k in ("baseColorTexture", "metallicRoughnessTexture")]
    if "color" in a or o is not None: p["baseColorFactor"] = [*(a.get("color") or p.get("baseColorFactor", [1, 1, 1])[:3]), 1 if o is None else o]
    if o is not None: m["alphaMode"] = "BLEND" if o < 1 else "OPAQUE"
    if "metal" in a: p["metallicFactor"] = a["metal"]
    if "rugoso" in a: p["roughnessFactor"] = a["rugoso"]
    if a.get("limpio", True): [m.get("extensions", {}).pop(k, 0) for k in ("KHR_materials_transmission", "KHR_materials_volume")]
usadas = sorted({nd["mesh"] for nd in j["nodes"] if "mesh" in nd}); mapa = {v: i for i, v in enumerate(usadas)}; j["meshes"] = [j["meshes"][i] for i in usadas]
for nd in j["nodes"]:
    if "mesh" in nd: nd["mesh"] = mapa[nd["mesh"]]
t = json.dumps(j).encode(); t += b" " * (-len(t) % 4); d = struct.pack("<II", len(t), 0x4E4F534A) + t + resto; open(sal, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(sal, round(len(d) / 1e6, 1), "MB")
