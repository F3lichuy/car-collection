# Narración sintética con Piper (voces libres). Lee los "texto" del episodio en orden, una frase por toma,
# con un silencio entre cada una para que render.mjs --voz las reparta en sus tomas.
# Uso: python3 audio/voz.py episodios/<ep>.json salida/<ep>-voz.wav --modelo /ruta/es_MX-claude-high.onnx [--ritmo 1.0]
# Las voces se bajan de huggingface.co/rhasspy/piper-voices (es_MX-claude-high: Apache 2.0; es_MX-ald-medium: Unlicense).
import json, re, sys, wave, io
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from pronuncia import preparar

args = sys.argv[1:]
ep_ruta, salida = args[0], args[1]
opt = {args[i][2:]: args[i + 1] for i in range(2, len(args) - 1, 2)}
ep = json.load(open(ep_ruta, encoding="utf-8"))
voz = PiperVoice.load(opt["modelo"])
cfg = SynthesisConfig(length_scale=float(opt.get("ritmo", 1.0)), noise_scale=0.6, noise_w_scale=0.7, sentence_silence=0.25)
sr = voz.config.sample_rate
pausa = np.zeros(int(float(opt.get("pausa", 1.2)) * sr), dtype=np.int16)
partes = [np.zeros(int(0.4 * sr), dtype=np.int16)]
frases = [t["texto"] for t in ep["tomas"] if t.get("texto")]
for n, frase in enumerate(frases, 1):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        voz.synthesize_wav(preparar(frase, ep.get("pronunciacion", {})), w, syn_config=cfg)
    buf.seek(0)
    with wave.open(buf) as r:
        audio = np.frombuffer(r.readframes(r.getnframes()), dtype=np.int16)
    partes += [audio, pausa]
    print(f"[{n:02d}] {len(audio) / sr:4.1f} s  {frase[:60]}")
with wave.open(salida, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes(np.concatenate(partes).tobytes())
print(f"Voz: {salida} · {len(frases)} frases")
