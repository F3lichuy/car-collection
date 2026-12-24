"""Tiempo real de cada palabra para los subtítulos: python3 audio/palabras.py voces/X.wav  (necesita X.wav.tramos.json con textos)"""
import sys, json, re, subprocess, unicodedata, difflib
import numpy as np
from faster_whisper import WhisperModel
voz = sys.argv[1]; tr = json.load(open(voz + ".tramos.json"))
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", voz, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
m = WhisperModel("medium", device="cpu", compute_type="int8", cpu_threads=4)
n = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())
for k in tr:
    a, b, txt = k[:3]; d = max(0, a - 0.45); s, _ = m.transcribe(x[int(d * 16000):int((b + 0.4) * 16000)], language="es", word_timestamps=True, beam_size=2)
    oido = [(n(w.word), w.start + d - a, w.end + d - a) for q in s for w in q.words]; pal = txt.split(); ini = [None] * len(pal)
    for bl in difflib.SequenceMatcher(None, [n(p) for p in pal], [o[0] for o in oido]).get_matching_blocks():
        for j in range(bl.size): ini[bl.a + j] = max(0, oido[bl.b + j][1])
    ini[0] = 0.0; fijos = [i for i, v in enumerate(ini) if v is not None] + [len(pal)]; ini.append(b - a)
    for p, q in zip(fijos, fijos[1:]):  # las que no reconoció se reparten entre las vecinas
        for i in range(p + 1, q): ini[i] = ini[p] + (ini[q] - ini[p]) * (i - p) / (q - p)
    k[3:] = [[round(float(v), 3) for v in np.maximum.accumulate(ini)]]
json.dump(tr, open(voz + ".tramos.json", "w"), ensure_ascii=False, indent=1); print("palabras con tiempo:", sum(len(k[3]) - 1 for k in tr))
