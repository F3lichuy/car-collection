"""Conserva la actuación de una grabación (pausas, ritmo, entonación) y le cambia solo el timbre de voz.

  python audio/cambiar_timbre.py grabacion.wav episodios/X.json timbre.wav salida.wav s3gen.pt

grabacion.wav lleva su .tramos.json ([inicio, fin] de cada toma). Usa Chatterbox VC (MIT; pesos en huggingface.co/ResembleAI/chatterbox).
La duración no cambia, así que varios timbres sirven para el mismo video. Usar solo con la voz de quien dio permiso y un timbre inventado.
"""
import sys, json, os, tempfile, torch, numpy as np, soundfile as sf, librosa
from chatterbox.vc import ChatterboxVC
from chatterbox.models.s3gen import S3Gen
voz, ep, timbre, sal, pesos = sys.argv[1:6]; SR = 24000
torch.manual_seed(7); torch.set_num_threads(int(os.environ.get("HILOS", "4")))
g = S3Gen(); g.load_state_dict(torch.load(pesos, map_location="cpu", weights_only=True), strict=False)
v = ChatterboxVC(g.eval(), "cpu"); v.set_target_voice(timbre)
tr = json.load(open(voz + ".tramos.json")); textos = [t["texto"] for t in json.load(open(ep))["tomas"] if t.get("texto")]
assert len(tr) == len(textos), (len(tr), len(textos))
x = librosa.load(voz, sr=SR)[0]; y = np.zeros_like(x); grupos = []
for i, k in enumerate(tr):  # frases seguidas juntas (hasta ~18 s) para que la entonación no se corte
    if grupos and k[1] - tr[grupos[-1][0]][0] < 18: grupos[-1].append(i)
    else: grupos.append([i])
for n, q in enumerate(grupos):
    a = int(max(0, tr[q[0]][0] - 0.25) * SR); b = min(len(x), int((tr[q[-1]][1] + 0.3) * SR)); t = tempfile.mktemp(".wav"); sf.write(t, x[a:b], SR)
    w = v.generate(t)[0].numpy(); os.remove(t); m = min(len(w), b - a); w = w[:m].copy(); r = int(.02 * SR); w[:r] *= np.linspace(0, 1, r); w[-r:] *= np.linspace(1, 0, r)
    y[a:a + m] = w; print(f"{n + 1}/{len(grupos)}  dif {(len(w) - (b - a)) / SR:+.3f} s", flush=True)
sf.write(sal, y / max(1e-6, np.abs(y).max()) * 0.9, SR)
json.dump([[k[0], k[1], s] for k, s in zip(tr, textos)], open(sal + ".tramos.json", "w"), ensure_ascii=False, indent=1); print("listo", sal)
