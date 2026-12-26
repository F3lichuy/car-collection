"""Lancia Stratos Zero 1970 de vecarz (Sketchfab, CC BY 4.0): empaca el gltf en .glb con materiales listos para el estudio.
  python modelos/preparar_stratos_zero.py carpeta/scene.gltf salida.glb"""
import sys, os, json, struct
ent, sal = sys.argv[1:3]; base = os.path.dirname(os.path.abspath(ent)); j = json.load(open(ent)); b = bytearray(open(os.path.join(base, j["buffers"][0]["uri"]), "rb").read())
def m(i, n, col, met, rug, al=1.):
    k = j["materials"][i]; k["name"] = n; k.pop("extensions", 0); k["alphaMode"] = "BLEND" if al < 1 else "OPAQUE"; p = k["pbrMetallicRoughness"]
    if col: p["baseColorFactor"] = [*col, al]
    p["metallicFactor"] = met; p["roughnessFactor"] = rug
m(0, "negro", (.018, .018, .019), .3, .45); m(1, "body_paint", (.36, .1, .025), .65, .3); m(2, "chrome", (.62, .62, .64), .95, .2); m(3, "chrome_luces", (.8, .8, .82), .9, .12); m(4, "mica_roja", (.42, .006, .006), 0, .08, .88)
m(5, "faros", (.85, .84, .78), .1, .15); m(6, "mica_ambar", (.6, .12, .02), 0, .08, .7); m(7, "mica", (.8, .82, .85), 0, .04, .15); m(8, "interior", (.02, .017, .015), 0, .5); m(10, "vidrio", (.012, .010, .008), 0, .04, .72)
for i, k in enumerate(j["materials"]):                               # las cuatro ruedas: mismos materiales con otro número
    if i in (9, 29, 30, 49): m(i, "tire", None, 0, .75)
    elif i > 10:
        c = k["pbrMetallicRoughness"].get("baseColorFactor", [1])[0]; m(i, "rueda_osc" if c < .05 else "rueda_rin", (.02, .02, .021) if c < .05 else (.58, .58, .6), .2 if c < .05 else .9, .4 if c < .05 else .26)
j["materials"].append({**json.loads(json.dumps(j["materials"][10])), "name": "parabrisas"})   # el parabrisas va aparte: es la puerta y se abre
for nd in j["nodes"]:
    if nd.get("name") == "Object_106": j["meshes"][nd["mesh"]]["primitives"][0]["material"] = len(j["materials"]) - 1
for im in j["images"]:
    u = im.pop("uri"); d = open(os.path.join(base, u), "rb").read(); b += b"\0" * (-len(b) % 4); j["bufferViews"].append(dict(buffer=0, byteOffset=len(b), byteLength=len(d))); b += d; im.update(bufferView=len(j["bufferViews"]) - 1, mimeType="image/jpeg")
b += b"\0" * (-len(b) % 4); j["buffers"] = [dict(byteLength=len(b))]; j["extensionsUsed"] = []; t = json.dumps(j).encode(); t += b" " * (-len(t) % 4)
d = struct.pack("<II", len(t), 0x4E4F534A) + t + struct.pack("<II", len(b), 0x004E4942) + bytes(b); open(sal, "wb").write(b"glTF" + struct.pack("<II", 2, len(d) + 12) + d); print(sal, round(len(d) / 1e6, 1), "MB")
