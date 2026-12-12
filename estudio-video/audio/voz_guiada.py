# Voz sintética con el ritmo de una grabación real: toma la voz ya montada (montar_voz.py), mide en cada frase
# dónde hace pausa y cuánto dura cada tramo hablado, genera cada tramo con Kokoro (Apache 2.0) y lo estira o
# encoge para que ocupe exactamente el mismo tiempo, con los mismos silencios. Cada toma dura lo mismo que con
# la voz real, así que el video no cambia: basta con render.mjs --solo-audio.
#
# Uso: python3 audio/voz_guiada.py episodios/<ep>.json voces/<ep>-voz-montada.wav voces/<ep>-voz-sintetica.wav \
#        --kokoro /ruta/kokoro [--voz em_alex] [--palabras palabras.json]
#   /ruta/kokoro debe tener model.onnx y voces.npz (de huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX)
#   --palabras: tiempos de palabra de la voz montada (Whisper) para repartir el texto entre los tramos;
#   sin él, el texto se reparte por signos de puntuación y largo de cada tramo.
import json, re, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from pronuncia import preparar

args = sys.argv[1:]
ep_ruta, guia, salida = args[:3]
opt = {args[i][2:]: args[i + 1] for i in range(3, len(args) - 1, 2)}
SR = 24000
# Kokoro deletrea bien las siglas: no hay que escribirlas como suenan
PROPIAS = {r"\bGTA\b": "GTA", r"\bGT\b": "GT", r"\bGTV\b": "GTV"}
PAUSA_MIN = float(opt.get("pausa", 0.28))   # un hueco más largo que esto cuenta como pausa


def leer(ruta, sr):
    crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", ruta, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(crudo, dtype=np.float32).copy()


def estirar(x, factor):
    """Cambia la duración por 'factor' (>1 = más largo) sin cambiar el tono."""
    if abs(factor - 1) < 0.02: return x
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", f"rubberband=tempo={1 / factor:.4f}:pitchq=quality", "-f", "f32le", "-"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def recortar(x, umbral=0.004):
    v = np.where(np.abs(x) > umbral)[0]
    return x[max(0, v[0] - int(0.01 * SR)): v[-1] + int(0.03 * SR)] if len(v) else x


def tramos_hablados(x, i, f):
    """Partes con voz dentro de [i, f] separadas por pausas de al menos PAUSA_MIN."""
    h = int(0.02 * SR)
    seg = x[int(i * SR):int(f * SR)]
    e = np.array([np.sqrt(np.mean(seg[k:k + h] ** 2)) for k in range(0, len(seg) - h, h)])
    db = 20 * np.log10(e + 1e-9)
    voz = db > max(np.percentile(db, 90) - 24, -50)
    partes, ini = [], None
    for k, v in enumerate(voz):
        t = i + k * 0.02
        if v and ini is None: ini = t
        if not v and ini is not None:
            partes.append([ini, t]); ini = None
    if ini is not None: partes.append([ini, f])
    junt = [partes[0]] if partes else []
    for p in partes[1:]:
        if p[0] - junt[-1][1] < PAUSA_MIN: junt[-1][1] = p[1]
        else: junt.append(p)
    return [p for p in junt if p[1] - p[0] > 0.12]


def repartir(texto, partes, palabras):
    """Divide el texto de la toma en tantos pedazos como tramos hablados, cortando en signos de puntuación."""
    ws = texto.split()
    if len(partes) == 1: return [texto]
    cortes_validos = [k + 1 for k, w in enumerate(ws[:-1]) if re.search(r"[,.;:?!]$", w)]
    total = sum(p[1] - p[0] for p in partes)
    trozos, prev = [], 0
    for n, p in enumerate(partes[:-1]):
        if palabras:  # proporción de palabras dichas hasta el final de este tramo
            dichas = sum(1 for w in palabras if (w[0] + w[1]) / 2 < p[1])
            meta = dichas / max(len(palabras), 1) * len(ws)
        else:
            meta = sum(q[1] - q[0] for q in partes[:n + 1]) / total * len(ws)
        cand = [c for c in cortes_validos if prev < c < len(ws)] or [k for k in range(prev + 1, len(ws))]
        c = min(cand, key=lambda c: abs(c - meta))
        if abs(c - meta) > 2.5:  # no hay coma cerca: corta donde toca
            c = int(round(meta)); c = min(max(c, prev + 1), len(ws) - 1)
        trozos.append(" ".join(ws[prev:c])); prev = c
    trozos.append(" ".join(ws[prev:]))
    return trozos


ep = json.load(open(ep_ruta, encoding="utf-8"))
frases = [t["texto"] for t in ep["tomas"] if t.get("texto")]
tramos = json.load(open(guia + ".tramos.json"))
palabras = json.load(open(opt["palabras"])) if opt.get("palabras") else [None] * len(tramos)
x = leer(guia, SR)
k = Kokoro(opt["kokoro"] + "/model.onnx", opt["kokoro"] + "/voces.npz")
voz = opt.get("voz", "em_alex")
salida_audio = np.zeros_like(x)
for n, (frase, (i, f), ws) in enumerate(zip(frases, tramos, palabras), 1):
    partes = tramos_hablados(x, i, f)
    trozos = repartir(frase, partes, ws)
    for (a, b), trozo in zip(partes, trozos):
        dicho, _ = k.create(preparar(trozo, {**PROPIAS, **ep.get("pronunciacion", {})}), voice=voz, speed=1.0, lang="es")
        dicho = recortar(np.asarray(dicho, dtype=np.float32))
        meta = b - a
        tope = 1.12 if len(dicho) / SR < 1.2 else 1.45  # una frase muy corta estirada de más suena rara
        factor = float(np.clip(meta / (len(dicho) / SR), 0.7, tope))
        y = estirar(dicho, factor)
        y = y / (np.max(np.abs(y)) + 1e-9) * 0.7
        j = int(a * SR); y = y[: len(salida_audio) - j]
        salida_audio[j:j + len(y)] += y
    print(f"[{n:02d}] {len(partes)} tramo(s): " + " | ".join(trozos))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", salida],
               input=salida_audio.tobytes(), check=True)
json.dump(tramos, open(salida + ".tramos.json", "w"))
print(f"Voz: {salida} · {len(salida_audio) / SR:.1f} s (mismos tiempos que {guia})")
