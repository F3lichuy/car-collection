"""Agrega silencio después de ciertos renglones (para dejar respirar un video):  python cine/pausas.py VOZ.wav SALIDA.wav 33:4.2,41:7"""
import sys, json, wave, numpy as np
e, s, p = sys.argv[1:4]; P = {int(a): float(b) for a, b in (q.split(":") for q in p.split(","))}; w = wave.open(e); sr, c, b = w.getframerate(), w.getnchannels(), w.getsampwidth(); x = np.frombuffer(w.readframes(-1), {2: np.int16, 4: np.int32}[b]).reshape(-1, c); J = json.load(open(e + ".tramos.json")); T = J["tramos"]
for k in sorted(P, reverse=True):
    m = T[k][0] + T[k][3][-1]; h = int(((m + T[k + 1][0]) / 2) * sr); x = np.concatenate([x[:h], np.zeros((int(P[k] * sr), c), x.dtype), x[h:]])
    for t in T[k + 1:]: t[0] += P[k]; t[1] += P[k]
o = wave.open(s, "wb"); o.setnchannels(c); o.setsampwidth(b); o.setframerate(sr); o.writeframes(x.tobytes()); o.close(); json.dump(J, open(s + ".tramos.json", "w"), ensure_ascii=False); print(s, len(x) / sr)
