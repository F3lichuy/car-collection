"""Voz de narrador diseñada con Qwen3-TTS (Apache 2.0): se describe con palabras, no copia a ninguna persona.

  python3 -m venv vq && vq/bin/pip install -U setuptools wheel && vq/bin/pip install qwen-tts
  1) diseñar:  vq/bin/python audio/voz_disenada.py disenar voces/narrador.wav
  2) grabar:   vq/bin/python audio/voz_disenada.py grabar episodios/X.json voces/narrador.wav voces/X-tomas [--semilla 11] [toma toma…]
  3) montar:   vq/bin/python audio/voz_disenada.py montar episodios/X.json voces/X-tomas voces/X-voz.wav
  4) node render.mjs episodios/X.json --voz voces/X-voz.wav

En CPU tarda unas 10 veces lo que dura el audio. Si una toma sale mal, repítela con otra semilla: al montar gana el
archivo más nuevo de cada toma. `decir` en una toma cambia solo la pronunciación, no los subtítulos.
"""
import sys, os, json, glob, time
import numpy as np, soundfile as sf

ESTILO = ("Hombre joven mexicano de 28 años, voz media, segura y conversacional, con curiosidad y emoción contenida, "
          "como creador de videos de historia automotriz. Dicción clara, ritmo ágil con pausas naturales.")
MUESTRA = ("Este coupé de cuatro plazas fue campeón en Europa. Tres veces... Y lo hizo contra coches con mucho más motor. "
           "Esta es la historia de cómo Alfa Romeo lo convirtió en leyenda.")
MODELO = "Qwen/Qwen3-TTS-12Hz-1.7B-"


def modelo(cual):
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(os.cpu_count())
    return torch, Qwen3TTSModel.from_pretrained(MODELO + cual, dtype=torch.float32, device_map="cpu")


def disenar(salida):
    torch, m = modelo("VoiceDesign"); torch.manual_seed(7)
    w, sr = m.generate_voice_design(text=MUESTRA, instruct=ESTILO, language="Spanish"); sf.write(salida, w[0], sr)


def grabar(ep, ref, carpeta, semilla, cuales):
    tomas = json.load(open(ep))["tomas"]; os.makedirs(carpeta, exist_ok=True)
    torch, m = modelo("Base"); voz = m.create_voice_clone_prompt(ref_audio=ref, ref_text=MUESTRA)
    for i, t in enumerate(tomas, 1):
        f = f"{carpeta}/{i:02d}-{semilla}.wav"
        if not t.get("texto") or (cuales and i not in cuales) or os.path.exists(f): continue
        r = time.time(); torch.manual_seed(semilla + i - 1)
        w, sr = m.generate_voice_clone(text=t.get("decir", t["texto"]), language="Spanish", voice_clone_prompt=voz)
        sf.write(f, w[0], sr); print(f"toma {i}: {len(w[0]) / sr:.1f} s de audio en {time.time() - r:.0f} s", flush=True)


def recortar(x, sr):
    n = sr // 100; e = np.array([np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, len(x) - n, n)])
    v = np.where(e > max(e.max() * 0.02, 0.002))[0]
    a, b = max(0, (v[0] - 6) * n), min(len(x), (v[-1] + 14) * n); y = x[a:b].copy(); k = int(sr * 0.012)
    y[:k] *= np.linspace(0, 1, k); y[-4 * k:] *= np.linspace(1, 0, 4 * k); return y


def montar(ep, carpeta, salida):
    tomas = json.load(open(ep))["tomas"]; out, tramos, t = [], [], 0.0
    for i, q in enumerate(tomas, 1):
        if not q.get("texto"): continue
        fs = sorted(glob.glob(f"{carpeta}/{i:02d}-*.wav"), key=os.path.getmtime)
        x, sr = sf.read(fs[-1]); x = recortar(x, sr); act = np.abs(x) > 0.02
        x = x * min(0.085 / np.sqrt((x[act] ** 2).mean()), 0.9 / np.abs(x).max())  # todas las tomas al mismo volumen
        s = np.zeros(int(sr * 0.5)); out += [s, x]; t += 0.5; tramos.append({"ini": t, "fin": t + len(x) / sr, "texto": q["texto"]}); t += len(x) / sr
    y = np.concatenate(out); sf.write(salida, y, sr)
    json.dump([[a["ini"], a["fin"], a["texto"]] for a in tramos], open(salida + ".tramos.json", "w"), ensure_ascii=False, indent=1)
    print(f"{salida}: {len(tramos)} tomas, {t:.1f} s")


if __name__ == "__main__":
    a = sys.argv[1:]; sem = 11
    if "--semilla" in a: k = a.index("--semilla"); sem = int(a[k + 1]); del a[k:k + 2]
    {"disenar": lambda: disenar(a[1]), "grabar": lambda: grabar(a[1], a[2], a[3], sem, [int(x) for x in a[4:]]), "montar": lambda: montar(*a[1:4])}[a[0]]()
