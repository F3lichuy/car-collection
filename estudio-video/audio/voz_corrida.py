"""Narración de corrido, por párrafos, tomando la forma de hablar de una referencia (Qwen3-TTS). Suena menos leída que frase por frase.

  1) python audio/voz_corrida.py grabar episodios/X.json referencia.wav "lo que dice la referencia" carpeta [--semilla 11] [bloque…]
  2) python audio/voz_corrida.py cortar episodios/X.json carpeta voces/X.wav      (separa las tomas y conserva las pausas reales)
  3) python audio/palabras.py voces/X.wav
`decir` en una toma cambia solo la pronunciación. Al cortar gana el archivo más nuevo de cada bloque.
"""
import sys, os, json, glob, time, re, unicodedata, difflib, numpy as np, soundfile as sf


def bloques(ep, largo=230):
    T = [t for t in json.load(open(ep))["tomas"] if t.get("texto")]; g = []
    for i, t in enumerate(T):
        if g and sum(len(T[k]["texto"]) for k in g[-1]) + len(t["texto"]) < largo: g[-1].append(i)
        else: g.append([i])
    return T, g


def grabar(ep, ref, dice, carpeta, sem, cuales):
    import torch
    from qwen_tts import Qwen3TTSModel
    T, g = bloques(ep); os.makedirs(carpeta, exist_ok=True); torch.set_num_threads(os.cpu_count())
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", dtype=torch.float32, device_map="cpu"); voz = m.create_voice_clone_prompt(ref_audio=ref, ref_text=dice)
    for n, q in enumerate(g, 1):
        f = f"{carpeta}/{n:02d}-{sem}.wav"
        if (cuales and n not in cuales) or os.path.exists(f): continue
        a = time.time(); torch.manual_seed(sem)
        w, sr = m.generate_voice_clone(text=" ".join(T[i].get("decir", T[i]["texto"]) for i in q), language="Spanish", voice_clone_prompt=voz)
        sf.write(f, w[0], sr); print(f"bloque {n}/{len(g)}: tomas {q[0] + 1}-{q[-1] + 1}, {len(w[0]) / sr:.1f} s en {time.time() - a:.0f} s", flush=True)


def cortar(ep, carpeta, salida):
    import subprocess
    from faster_whisper import WhisperModel
    T, g = bloques(ep); m = WhisperModel("medium", device="cpu", compute_type="int8", cpu_threads=4); out, tr, t = [], [], 0.0
    n = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())
    for b, q in enumerate(g, 1):
        f = sorted(glob.glob(f"{carpeta}/{b:02d}-*.wav"), key=os.path.getmtime)[-1]; x, sr = sf.read(f)
        x16 = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
        oye = [w for s in m.transcribe(x16, language="es", word_timestamps=True, beam_size=3)[0] for w in s.words]
        pal = [(n(p), i) for i in q for p in T[i]["texto"].split()]; sm = difflib.SequenceMatcher(None, [p[0] for p in pal], [n(w.word) for w in oye]); r = sm.ratio()
        print(f"bloque {b} parecido {r:.2f}" + ("" if r > .97 else "  |  " + "".join(w.word for w in oye)), flush=True)
        ini = {}  # inicio aproximado de cada toma
        for z in sm.get_matching_blocks():
            for j in range(z.size):
                k = pal[z.a + j][1]; prim = next(h for h, p in enumerate(pal) if p[1] == k); ini.setdefault(k, (oye[z.b + j].start, z.a + j - prim))
        h = sr // 100; e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); call = e < max(e.max() * .025, .002)
        sil, a = [], None
        for i, c in enumerate(list(call) + [False]):
            if c and a is None: a = i
            if not c and a is not None: sil.append((a / 100, i / 100)); a = None
        voz0 = next(i for i, c in enumerate(call) if not c) / 100; voz1 = len(call) / 100 - next(i for i, c in enumerate(call[::-1]) if not c) / 100
        cortes = []
        for i in q[1:]:  # el silencio más largo cerca de donde empieza la toma
            c, salto = ini[i]; c -= .3 * salto; cand = [s for s in sil if s[1] - s[0] > .08 and abs(s[1] - c) < .9 and s[0] > voz0]
            s = max(cand, key=lambda s: (s[1] - s[0]) - .5 * abs(s[1] - c)); cortes.append(s)
            print(f"   toma {i + 1}: pausa {s[1] - s[0]:.2f} s (dif {s[1] - c:+.2f}{', aprox.' if salto else ''})")
        lim = [voz0] + [s[1] for s in cortes], [s[0] for s in cortes] + [voz1]; act = np.abs(x) > .02; gan = min(.085 / np.sqrt((x[act] ** 2).mean()), .9 / np.abs(x).max())
        for k, i in enumerate(q):
            a, z = max(0, lim[0][k] - .05), lim[1][k] + .1; pausa = cortes[k][1] - cortes[k][0] if k < len(cortes) else .75
            y = x[int(a * sr):int(z * sr)].copy() * gan; u = int(.012 * sr); y[:u] *= np.linspace(0, 1, u); y[-4 * u:] *= np.linspace(1, 0, 4 * u)
            y = np.concatenate([y, np.zeros(int(max(0, pausa - .45) * sr))]); out += [np.zeros(int(.5 * sr)), y]; t += .5; tr.append([t, t + len(y) / sr, T[i]["texto"]]); t += len(y) / sr
    sf.write(salida, np.concatenate(out), sr); json.dump(tr, open(salida + ".tramos.json", "w"), ensure_ascii=False, indent=1); print(f"{salida}: {len(tr)} tomas")


if __name__ == "__main__":
    a = sys.argv[1:]; sem = 11
    if "--semilla" in a: k = a.index("--semilla"); sem = int(a[k + 1]); del a[k:k + 2]
    grabar(a[1], a[2], a[3], a[4], sem, [int(v) for v in a[5:]]) if a[0] == "grabar" else cortar(*a[1:4])
