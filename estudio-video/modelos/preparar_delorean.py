"""DeLorean de Ddiaz Design (Sketchfab, CC BY-NC-SA 4.0): empaca la carpeta gltf en un .glb, con nombres y materiales listos para el estudio.
  python modelos/preparar_delorean.py carpeta/scene.gltf salida.glb"""
import sys, os, json, struct
ent, sal = sys.argv[1:3]; base = os.path.dirname(os.path.abspath(ent)); j = json.load(open(ent)); b = bytearray(open(os.path.join(base, j["buffers"][0]["uri"]), "rb").read())
def m(i, n, col=None, met=None, rug=None, a="OPAQUE", tex=True):
    k = j["materials"][i]; k["name"] = n; k["alphaMode"] = a; p = k.setdefault("pbrMetallicRoughness", {}); k.pop("extensions", 0)
    for e in ("emissiveTexture", "emissiveFactor"): k.pop(e, 0)      # la textura "emissive" es una máscara de colores, no luz: pintaba los faros de verde
    if not tex: p.pop("baseColorTexture", 0)
    if col: p["baseColorFactor"] = [*col, 1.][:4] if len(col) == 3 else col
    if met is not None: p["metallicFactor"] = met
    if rug is not None: p["roughnessFactor"] = rug
m(0, "llanta_freno"); m(1, "llanta_hule", met=0, rug=.8); m(2, "llanta_rin", (.62, .63, .65), .95, .25); m(3, "llanta_centro"); m(4, "plastico", met=0, rug=.55); m(5, "chrome_letras", a="MASK"); m(6, "acero", met=.7, rug=.36); m(7, "acero2", met=.8, rug=.34)
m(8, "aluminio"); m(9, "chasis"); m(10, "plate"); m(11, "niquel"); m(12, "plastico_liso", met=0, rug=.25); m(13, "faros", met=.6, rug=.12); m(14, "interior-tablero"); m(15, "interior-motor"); m(16, "chrome_espejo", (.7, .7, .7), 1, .03)
m(17, "vidrio", (.006, .009, .011, .62), 0, .03, "BLEND"); m(18, "parrilla", a="MASK"); m(19, "parrilla2", a="MASK"); m(20, "mica", (.9, .93, .95, .14), 0, .03, "BLEND"); m(21, "mica_ambar", (.75, .22, .01, .8), 0, .06, "BLEND"); m(22, "mica_roja", (.5, .008, .008, .85), 0, .06, "BLEND")
for im in j["images"]:
    d = open(os.path.join(base, im.pop("uri")), "rb").read(); b += b"\0" * (-len(b) % 4); j["bufferViews"].append(dict(buffer=0, byteOffset=len(b), byteLength=len(d))); b += d; im.update(bufferView=len(j["bufferViews"]) - 1, mimeType="image/png")
b += b"\0" * (-len(b) % 4); j["buffers"] = [dict(byteLength=len(b))]; j["extensionsUsed"] = ["KHR_texture_transform"]; t = json.dumps(j).encode(); t += b" " * (-len(t) % 4)
d = struct.pack("<II", len(t), 0x4E4F534A) + t + struct.pack("<II", len(b), 0x004E4942) + bytes(b); open(sal, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(sal, round(len(d) / 1e6, 1), "MB")
