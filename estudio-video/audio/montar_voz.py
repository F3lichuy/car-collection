# Arma la voz final a partir de una grabación larga con repeticiones: toma los tramos buenos de cada frase
# (lista en episodios/<ep>-cortes.json) y los une con 1.2 s de silencio entre tomas, para render.mjs --voz.
# También pone en el episodio el texto tal como lo dijiste, para que los subtítulos coincidan.
# Uso: python3 audio/montar_voz.py voces/grabacion.m4a episodios/<ep>-cortes.json episodios/<ep>.json voces/<ep>-voz.wav
import json, re, subprocess, sys
import numpy as np

grab, cortes_ruta, ep_ruta, salida = sys.argv[1:5]
SR = 48000
crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", grab, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
audio = np.frombuffer(crudo, dtype=np.float32)
cortes = json.load(open(cortes_ruta, encoding="utf-8"))


def tramo(a, b):
    x = audio[int(a * SR):int(b * SR)].copy()
    f = int(0.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x


silencio = lambda s: np.zeros(int(s * SR), dtype=np.float32)
partes = [silencio(0.3)]
largo = lambda: sum(len(p) for p in partes) / SR
tramos = []
for c in cortes:
    ini = largo()
    for k, (a, b) in enumerate(c["t"]):
        if k: partes.append(silencio(0.3))  # pausa corta dentro de la misma toma
        partes.append(tramo(a, b))
    tramos.append([round(ini, 3), round(largo(), 3)])
    partes.append(silencio(1.2))
voz = np.concatenate(partes)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", salida], input=voz.tobytes(), check=True)

# subtítulos = lo que dijiste (respeta el formato del archivo, solo cambia los "texto")
texto = open(ep_ruta, encoding="utf-8").read()
originales = [t["texto"] for t in json.loads(texto)["tomas"] if t.get("texto")]
if len(originales) != len(cortes):
    sys.exit(f"El episodio tiene {len(originales)} tomas con texto y los cortes {len(cortes)}: no cuadran")
pos = 0
for viejo, c in zip(originales, cortes):
    clave = '"texto": ' + json.dumps(viejo, ensure_ascii=False)
    i = texto.index(clave, pos)
    nuevo = '"texto": ' + json.dumps(c["texto"], ensure_ascii=False)
    texto = texto[:i] + nuevo + texto[i + len(clave):]
    pos = i + len(nuevo)
open(ep_ruta, "w", encoding="utf-8").write(texto)
json.dump(tramos, open(salida + ".tramos.json", "w"))
print(f"Voz: {salida} · {len(voz) / SR:.1f} s · {len(cortes)} tomas")
