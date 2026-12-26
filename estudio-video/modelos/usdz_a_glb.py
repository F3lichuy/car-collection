"""Convierte un .usdz (el formato que comparte el iPhone) al .glb que usa el estudio, con sus materiales y texturas.
  python modelos/usdz_a_glb.py carpeta_descomprimida/scene.usdc salida.glb [ajustes.json]     (pide usd-core, trimesh, pillow)
ajustes.json: {"material": {"nombre": "body_paint", "color": [r,g,b], "metal": 0.5, "rugoso": 0.3, "opaco": 1, "sinTextura": true}, "material2": null}   (null lo quita)
Además: "_quitar": ["pedazo del nombre"], "_ruedas": {"fuente": "_wheel_lf_", "centro": 1.40, "batalla": 2.709} copia una rueda a las cuatro esquinas ("mete" la acerca al centro y "sube" baja el coche, en metros), y "_micas": {"material": "passat_glass", "alto": 1.0, "desde": 1.87} separa el cristal de los faros.
"mapas": true en un material conserva relieve y metal/rugosidad; "_copiar": [{"fuente": "B_wheel_", "z": 2.4}] repite una pieza (p. ej. ruedas delanteras derechas a partir de las traseras)."""
import sys, os, json, struct, numpy as np, trimesh
from pxr import Usd, UsdGeom, UsdShade
from PIL import Image
from trimesh.visual.material import PBRMaterial
from trimesh.visual import TextureVisuals
ent, sal = sys.argv[1:3]; AJ = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
s = Usd.Stage.Open(ent); xc = UsdGeom.XformCache(); esc = UsdGeom.GetStageMetersPerUnit(s); base = os.path.dirname(os.path.abspath(ent)); P, C = {}, {}; MICA = PBRMaterial(name="mica", baseColorFactor=[.9, .93, .95, .12], metallicFactor=0., roughnessFactor=.02, alphaMode="BLEND", doubleSided=True)
def material(m):
    n = m.GetPrim().GetName(); a = AJ.get(n, {})
    if n in C: return C[n]
    if a is None: C[n] = None; return None
    v = dict(diffuseColor=(.5, .5, .5), metallic=0., roughness=.5, opacity=1.); im = None; tx = {}
    for q in Usd.PrimRange(m.GetPrim()):
        sh = UsdShade.Shader(q)
        if not sh or sh.GetIdAttr().Get() != "UsdPreviewSurface": continue
        for i in sh.GetInputs():
            k = i.GetBaseName()
            if k not in v and k != "normal": continue
            if i.HasConnectedSource():
                f = UsdShade.Shader(i.GetConnectedSource()[0].GetPrim()).GetInput("file")
                if f and f.Get(): tx[k] = os.path.normpath(os.path.join(base, f.Get().path)); assert tx[k].startswith(base)
                if k == "diffuseColor" and f and f.Get(): im = os.path.normpath(os.path.join(base, f.Get().path)); assert im.startswith(base)
            elif k in v and i.Get() is not None: v[k] = i.Get()
    c = a.get("color", (1, 1, 1) if im else v["diffuseColor"]); o = a.get("opaco", float(v["opacity"])); im = None if a.get("sinTextura") else im
    ex = {}
    if a.get("mapas"):                                               # relieve y metal/rugosidad en textura, si el ajuste los pide
        if "normal" in tx: ex["normalTexture"] = Image.open(tx["normal"]).convert("RGB")
        if "roughness" in tx and "metallic" in tx: r, mt = (Image.open(tx[k]).convert("L") for k in ("roughness", "metallic")); ex["metallicRoughnessTexture"] = Image.merge("RGB", (Image.new("L", r.size, 255), r, mt.resize(r.size))); v.update(metallic=1., roughness=1.)
    C[n] = PBRMaterial(**ex, name=a.get("nombre", n), baseColorFactor=[*(float(x) for x in c), o], baseColorTexture=Image.open(im).convert("RGB") if im else None, metallicFactor=float(a.get("metal", v["metallic"])), roughnessFactor=float(a.get("rugoso", v["roughness"])), alphaMode="BLEND" if o < 1 else "OPAQUE", doubleSided=True); return C[n]
for p in s.Traverse():
    if not p.IsA(UsdGeom.Mesh): continue
    g = UsdGeom.Mesh(p); M = np.array(xc.GetLocalToWorldTransform(p)); pt = np.array(g.GetPointsAttr().Get()); ix = np.array(g.GetFaceVertexIndicesAttr().Get()); ct = np.array(g.GetFaceVertexCountsAttr().Get()); b = UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0]
    m = material(b); ruta = str(p.GetPath())
    if any(q in ruta for q in AJ.get("_quitar", [])): continue
    if m is None: continue
    ini = np.r_[0, np.cumsum(ct)[:-1]]; T = np.concatenate([np.stack([ini[ct > k + 1], ini[ct > k + 1] + k, ini[ct > k + 1] + k + 1], 1) for k in range(1, ct.max() - 1)]) if ct.max() > 3 else np.arange(len(ix)).reshape(-1, 3)   # esquinas de cada triángulo
    def dato(v, interp, w): v = np.array(v); return v[ix] if interp in ("vertex", "varying") else v if interp == "faceVarying" else np.repeat(v, ct, 0) if interp == "uniform" else np.zeros((len(ix), w))
    pos = pt[ix] @ M[:3, :3] + M[3, :3]; nv = g.GetNormalsAttr().Get(); nn = dato(nv, g.GetNormalsInterpolation(), 3) @ np.linalg.inv(M[:3, :3]).T if nv else np.zeros((len(ix), 3)); nn = nn / (np.linalg.norm(nn, axis=1)[:, None] + 1e-12)
    uv = np.zeros((len(ix), 2)); pr = UsdGeom.PrimvarsAPI(p).GetPrimvar("st0")
    if pr and pr.HasValue(): uv = dato(pr.ComputeFlattened(), pr.GetInterpolation(), 2)
    if np.linalg.det(M[:3, :3]) < 0: T = T[:, ::-1]
    mi = AJ.get("_micas")
    if mi and b.GetPrim().GetName() == mi["material"] and pos[:, 1].max() * esc < mi["alto"] and abs(pos[:, 2]).max() * esc > mi["desde"]: m = MICA
    L = P.setdefault(m.name, (m, []))[1]; L.append((pos, T, nn, uv)); ru = AJ.get("_ruedas")
    for co in AJ.get("_copiar", []):                                  # copia una pieza recorrida a lo largo (m)
        if co["fuente"] in ruta: L.append((pos + np.array([0, 0, co["z"] / esc]), T, nn, uv))
    if ru and ru["fuente"] in ruta:                                   # atrás: igual, recorrida; del otro lado: media vuelta sobre su eje
        L.pop(); pos = pos + np.array([-ru.get("mete", 0) / esc, ru.get("sube", 0) / esc, 0]); L.append((pos, T, nn, uv)); d = np.array([0, 0, ru["batalla"] / esc]); L.append((pos - d, T, nn, uv)); g2 = np.array([-1, 1, -1]); zc = ru["centro"] / esc
        q = pos.copy(); q[:, 2] -= zc; q = q * g2; q[:, 2] += zc; L.append((q, T, nn * g2, uv)); L.append((q - d, T, nn * g2, uv))
S = trimesh.Scene(); tot = 0
for n, (m, L) in P.items():
    o = np.cumsum([0] + [len(x[0]) for x in L]); v, nn, uv = (np.vstack([x[k] for x in L]) for k in (0, 2, 3)); f = np.vstack([x[1] + a for x, a in zip(L, o)]); q = np.round(np.hstack([v, nn * 50, uv * 2000]), 3); _, a, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    t = trimesh.Trimesh(v[a] * esc, inv.reshape(-1)[f], vertex_normals=nn[a], process=False); t.visual = TextureVisuals(uv=uv[a], material=m); S.add_geometry(t, node_name=n, geom_name=n); tot += len(f)
d = S.export(file_type="glb"); n2 = struct.unpack("<I", d[12:16])[0]; J = json.loads(d[20:20 + n2]); L = s.GetRootLayer().customLayerData; J["asset"]["extras"] = dict(author=L.get("author", ""), license=L.get("copyright", ""), source=L.get("url", ""), title=L.get("title", "")); t = json.dumps(J).encode(); t += b" " * (-len(t) % 4)
d = struct.pack("<II", len(t), 0x4E4F534A) + t + d[20 + n2:]; open(sal, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(sal, tot, round(len(d) / 1e6, 1), "MB", np.round(S.bounds, 2).tolist())
