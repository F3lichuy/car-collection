"""Narrador de la serie (voz V1, "joven", elegida por el dueño del canal; antes A2: diseñada con palabras en VoxCPM2, Apache 2.0; no copia a ninguna persona).

  1) vox/bin/python audio/narrador.py grabar episodios/X.json voces/X-a2 [--semilla 3] [bloque…]
  2) python3 audio/narrador.py revisar episodios/X.json voces/X-a2      (compara lo dicho con el guion)
  3) python3 audio/narrador.py armar episodios/X.json voces/X-a2 voces/X-a2.wav [--tempo 1.06]
     --tempo 0.92 la hace más pausada; `--tema 1.0` es el silencio al cambiar de tema, `--ritmo 172` empareja la velocidad de los bloques y `--frase 0.45` el mínimo entre oraciones
  4) node render.mjs episodios/X.json --voz voces/X-a2.wav
Graba por párrafos. `"tema": true` en una toma abre un tema nuevo: ahí empieza otro bloque y se deja una pausa larga. En una toma, `decir` cambia solo la
pronunciación (números y siglas con letra). Entorno: python3 -m venv vox && vox/bin/pip install voxcpm "torch==2.9.1" "torchaudio==2.9.1"
"""
import sys, os, json, glob, time, re, subprocess, unicodedata, difflib, numpy as np
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); REF = AQUI + "/voces/" + os.environ.get("NARRADOR", "narrador-v1") + ".wav"
limpia = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())


def bloques(ep, largo=250):
    T = [t for t in json.load(open(ep))["tomas"] if t.get("texto")]; g = []
    for i, t in enumerate(T):  # un bloque nunca empieza a media oración
        sigue = i and not re.search(r"[.?!]$", T[i - 1]["texto"])
        if t.get("tema"): g.append([i])
        elif g and (sigue or sum(len(T[k]["texto"]) for k in g[-1]) + len(t["texto"]) < largo): g[-1].append(i)
        else: g.append([i])
    return T, g


def grabar(ep, carpeta, sem, cuales):
    import torch, soundfile as sf
    from voxcpm import VoxCPM
    T, g = bloques(ep); os.makedirs(carpeta, exist_ok=True); torch.set_num_threads(4)
    m = VoxCPM.from_pretrained(os.environ.get("VOXCPM", "openbmb/VoxCPM2"), load_denoiser=False, optimize=False); dice = open(REF[:-3] + "txt").read().strip()
    for n, q in enumerate(g, 1):
        f = f"{carpeta}/{n:02d}-{sem}.wav"
        if (cuales and n not in cuales) or os.path.exists(f): continue
        a = time.time(); torch.manual_seed(sem)
        w = m.generate(text=" ".join(T[i].get("decir", T[i]["texto"]) for i in q), prompt_wav_path=REF, prompt_text=dice, reference_wav_path=REF, cfg_value=2.0, inference_timesteps=10)
        sf.write(f, w, m.tts_model.sample_rate); print(f"bloque {n}/{len(g)}: {len(w) / m.tts_model.sample_rate:.1f} s en {time.time() - a:.0f} s", flush=True)


def leer(f, sr, filtro="anull"): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-af", filtro, "-ar", str(sr), "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
def tomas_de(carpeta, b): return sorted(glob.glob(f"{carpeta}/{b:02d}-*.wav"), key=os.path.getmtime)


def oir(m, x): return [w for s in m.transcribe(x, language="es", word_timestamps=True, beam_size=2)[0] for w in s.words]


def revisar(ep, carpeta, todas=False):
    from faster_whisper import WhisperModel
    T, g = bloques(ep); m = WhisperModel("medium", device="cpu", compute_type="int8", cpu_threads=4)
    for b, q in enumerate(g, 1):
        for f in tomas_de(carpeta, b):
            x = leer(f, 16000); o = "".join(w.word for w in oir(m, x)).strip(); txt = " ".join(T[i]["texto"] for i in q); n = 1600
            piso = 20 * np.log10(np.percentile([np.sqrt((x[k:k + n] ** 2).mean()) for k in range(0, len(x) - n, n)], 4) + 1e-6)
            print(f"{os.path.basename(f)} {len(x) / 16000:.1f}s {len(txt.split()) / len(x) * 960000:.0f}ppm parecido {difflib.SequenceMatcher(None, [limpia(p) for p in txt.split()], [limpia(p) for p in o.split()]).ratio():.2f} fondo {piso:.0f}dB | {o}", flush=True)


def armar(ep, carpeta, salida, tempo, tema=1.0, frase=.45, ritmo=0):
    import soundfile as sf
    from faster_whisper import WhisperModel
    T, g = bloques(ep); m = WhisperModel("medium", device="cpu", compute_type="int8", cpu_threads=4); sr = 48000; fil = lambda v: f"rubberband=tempo={v:.3f}:formant=preserved,highpass=f=75,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3500:t=q:w=1:g=2"
    out, tr, t = [np.zeros(int(.3 * sr))], [], .3
    for b, q in enumerate(g, 1):
        f = tomas_de(carpeta, b)[-1]; ppm = sum(len(T[i].get("decir", T[i]["texto"]).split()) for i in q) / len(leer(f, 16000)) * 960000
        v = min(tempo, max(.84, ritmo / ppm)) if ritmo else tempo; x = leer(f, sr, fil(v)); h = sr // 100; e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); v = np.where(e > max(e.max() * .03, .003))[0]
        x = x[max(0, v[0] - 4) * h:(v[-1] + 12) * h].copy(); act = np.abs(x) > .02; x *= min(.09 / np.sqrt((x[act] ** 2).mean()), .9 / np.abs(x).max()); k = int(.01 * sr); x[:k] *= np.linspace(0, 1, k); x[-5 * k:] *= np.linspace(1, 0, 5 * k)
        e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); mudo = e < max(e.max() * .035, .003); i = 0
        largos = []  # ninguna pausa interna pasa de 0.65 s
        while i < len(mudo):
            j = i
            while j < len(mudo) and mudo[j]: j += 1
            if j - i > 65: largos.append((i, j))
            i = j + 1
        for i, j in reversed(largos): x = np.delete(x, np.s_[(i + 32) * h:(j - 32) * h])
        x16 = np.interp(np.arange(0, len(x), 3), np.arange(len(x)), x).astype(np.float32); o = oir(m, x16); pal = [(limpia(p), i) for i in q for p in T[i]["texto"].split()]; ini = [None] * len(pal)
        for z in difflib.SequenceMatcher(None, [p[0] for p in pal], [limpia(w.word) for w in o]).get_matching_blocks():
            for j in range(z.size): ini[z.a + j] = o[z.b + j].start
        dur = len(x) / sr; ini[0] = 0.; ini.append(dur); fij = [i for i, w in enumerate(ini) if w is not None]
        for p, r in zip(fij, fij[1:]):
            for i in range(p + 1, r): ini[i] = ini[p] + (ini[r] - ini[p]) * (i - p) / (r - p)
        ini = np.maximum.accumulate(ini); dichas = [p for i in q for p in T[i]["texto"].split()]
        for k in range(1, len(dichas)):  # respiro mínimo donde termina una oración
            if not re.search(r"[.?!:]$", dichas[k - 1]): continue
            e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]); u = max(e.max() * .035, .003); lim = int((ini[k - 1] + .12) * 100), min(len(e), int((ini[k] + .25) * 100))
            huecos, i = [], lim[0]  # el silencio va en el hueco más largo entre las dos palabras, nunca dentro de una (los hay de 3-8 centésimas antes de p, t, k)
            while i < lim[1]:
                j = i
                while j < len(e) and e[j] < u: j += 1
                if j > i: huecos.append((j - i, i, j))
                i = j + 1
            if not huecos: continue
            largo, i, j = max(huecos); c = (i + j) // 2
            if largo < 9: print(f"  ojo: sin pausa clara después de «{dichas[k - 1]}» (bloque {b}); no se agrega silencio", flush=True); continue
            falta = (frase if dichas[k - 1][-1] != ":" else frase * .7) - (j - i) / 100
            if falta > .02: n = int(falta * sr); x = np.concatenate([x[:c * h], np.zeros(n), x[c * h:]]); ini[k:] += n / sr
        dur = len(x) / sr; print(f"bloque {b}: {dur:.1f} s, {len(pal) - (len(fij) - 2)} palabras estimadas de {len(pal)}", flush=True)
        for i in q:
            ks = [k for k, p in enumerate(pal) if p[1] == i]; a, z = float(ini[ks[0]]), float(ini[ks[-1] + 1]); tr.append([round(t + a, 3), round(t + z, 3), T[i]["texto"], [round(float(ini[k]) - a, 3) for k in ks] + [round(z - a, 3)]])
        pausa = 0 if b == len(g) else tema if T[g[b][0]].get("tema") else frase
        out += [x, np.zeros(int(pausa * sr))]; t += dur + pausa; tr[-1][1] = round(t, 3)
    sf.write(salida, np.concatenate(out), sr); json.dump({"corrida": True, "tramos": tr}, open(salida + ".tramos.json", "w"), ensure_ascii=False, indent=1); pal = sum(len(x[2].split()) for x in tr); print(f"{salida}: {t:.1f} s, {pal / t * 60:.0f} palabras por minuto")


if __name__ == "__main__":
    a = sys.argv[1:]; sem, tem = 3, 1.06
    if "--semilla" in a: k = a.index("--semilla"); sem = int(a[k + 1]); del a[k:k + 2]
    if "--tempo" in a: k = a.index("--tempo"); tem = float(a[k + 1]); del a[k:k + 2]
    par = {}
    for o in ("tema", "frase", "ritmo"):
        if "--" + o in a: k = a.index("--" + o); par[o] = float(a[k + 1]); del a[k:k + 2]
    {"grabar": lambda: grabar(a[1], a[2], sem, [int(v) for v in a[3:]]), "revisar": lambda: revisar(a[1], a[2]), "armar": lambda: armar(a[1], a[2], a[3], tem, **par)}[a[0]]()
