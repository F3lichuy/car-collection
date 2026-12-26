# Banda sonora original sintetizada (sin samples ni música de terceros): música + motor + whooshes.
# Uso: python3 audio/banda.py salida/<ep>-guion.txt salida/<ep>-banda.wav [--carreras 1:12.7] [--calma 2:16.1]
# Lee los tiempos de cada toma del guion; "pista" lleva motor, cada corte lleva un whoosh.
import re, sys, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def seg(txt):
    m, s = txt.split(":"); return int(m) * 60 + float(s)


args = sys.argv[1:]
# --sin-musica: solo motor y efectos, para poner la canción en la app · --cancion pista.mp3 [--desde 12]: usa esa canción
SIN = "--sin-musica" in args; args = [a for a in args if a != "--sin-musica"]; CANCION, DESDE = None, 0.0
if "--cancion" in args: k = args.index("--cancion"); CANCION = args[k + 1]; del args[k:k + 2]
if "--desde" in args: k = args.index("--desde"); DESDE = float(args[k + 1]); del args[k:k + 2]
guion, salida = args[0], args[1]
opt = {args[i][2:]: args[i + 1] for i in range(2, len(args) - 1, 2)}
texto = open(guion, encoding="utf-8").read()
dur = seg(re.search(r"Duración: (\d+:\d+\.\d)", texto).group(1))
tomas = [(seg(t), tipo, cam) for t, tipo, cam in re.findall(r"^\[\d+\] (\d+:\d+\.\d)\s+(\w+)(?: · (\w+))?", texto, re.M)]
carreras = seg(opt.get("carreras", "9:59.0"))
calma = seg(opt.get("calma", "9:59.0"))
N = int((dur + 0.5) * SR)
t_all = np.arange(N) / SR


def suavizar(x, n):
    k = np.ones(n) / n
    return np.convolve(x, k, mode="same")


def nota(f, largo, forma="seno", ataque=0.01, caida=None, armonicos=6, desafinar=0.0):
    n = int(largo * SR); t = np.arange(n) / SR
    if forma == "seno":
        y = np.sin(2 * np.pi * f * t)
    else:  # sierra suave (pocos armónicos) con dos voces desafinadas
        y = np.zeros(n)
        for d in (1 - desafinar, 1 + desafinar):
            for h in range(1, armonicos + 1):
                y += np.sin(2 * np.pi * f * d * h * t + h) / h
        y /= 3
    env = np.minimum(1, t / max(ataque, 1e-3))
    if caida: env *= np.exp(-t / caida)
    rel = min(n, int(0.08 * SR)); env[-rel:] *= np.linspace(1, 0, rel)
    return y * env


def poner(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]; buf[i : i + len(x)] += g * x


hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)

# ---------- música ----------
BPM = 96; beat = 60 / BPM; compas = 4 * beat
# Am  F  C  G  (raíces y tríadas en midi)
acordes = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
pad = np.zeros(N); arp = np.zeros(N); bajo = np.zeros(N); bombo = np.zeros(N); plato = np.zeros(N); palma = np.zeros(N)

kick = nota(1, 0.45)  # placeholder para la forma
tk = np.arange(int(0.45 * SR)) / SR
kick = np.sin(2 * np.pi * (45 * tk + (120 - 45) * 0.04 * (1 - np.exp(-tk / 0.04)))) * np.exp(-tk / 0.16)
hat_n = rng.standard_normal(int(0.08 * SR)); hat_n = suavizar(hat_n, 2) - suavizar(hat_n, 8)
th = np.arange(len(hat_n)) / SR; hat = hat_n * np.exp(-th / 0.018)
cl = rng.standard_normal(int(0.25 * SR)); cl -= suavizar(cl, 30)
tc = np.arange(len(cl)) / SR; clap = cl * np.exp(-tc / 0.06)

c = 0
while c * compas < dur:
    t0 = c * compas
    raiz, triada = acordes[c % 4]
    intenso = carreras <= t0 < calma
    for m in triada:
        poner(pad, nota(hz(m), compas + 0.3, "sierra", ataque=0.6, armonicos=5, desafinar=0.004), t0, 0.10)
    # arpegio en corcheas, una octava arriba
    patron = [triada[0], triada[1], triada[2], triada[1] + 0, triada[0] + 12, triada[2], triada[1], triada[2]]
    for k, m in enumerate(patron):
        poner(arp, nota(hz(m + 12), beat * 0.9, "seno", ataque=0.004, caida=0.22), t0 + k * beat / 2, 0.16 if not intenso else 0.11)
    if intenso:
        for k in range(8):
            poner(bajo, nota(hz(raiz), beat / 2 * 0.9, "sierra", ataque=0.005, caida=0.18, armonicos=4), t0 + k * beat / 2, 0.42)
        for k in range(4):
            poner(bombo, kick, t0 + k * beat, 0.9)
            if k in (1, 3): poner(palma, clap, t0 + k * beat, 0.35)
        for k in range(16):
            poner(plato, hat, t0 + k * beat / 4, 0.25 if k % 2 == 0 else 0.13)
    else:
        poner(bajo, nota(hz(raiz), compas, "sierra", ataque=0.3, armonicos=3), t0, 0.26)
        if c % 2 == 1 and t0 > 4:  # pulso suave
            for k in (0, 2): poner(bombo, kick, t0 + k * beat, 0.35)
            for k in range(8): poner(plato, hat, t0 + k * beat / 2 + beat / 4, 0.06)
    c += 1

# subida antes de las carreras
riser = np.zeros(N)
if carreras < dur:
    largo = 4.0; n = int(largo * SR); tr = np.arange(n) / SR
    ruido = rng.standard_normal(n); ruido -= suavizar(ruido, 12)
    f = 200 + 1800 * (tr / largo) ** 2
    tono = np.sin(2 * np.pi * np.cumsum(f) / SR)
    poner(riser, (0.25 * ruido + 0.2 * tono) * (tr / largo) ** 2, carreras - largo, 1.0)


def reverb(x):
    y = x.copy()
    for d, g in ((0.031, 0.35), (0.047, 0.3), (0.071, 0.25), (0.113, 0.2), (0.173, 0.15), (0.29, 0.1)):
        k = int(d * SR); y[k:] += g * x[:-k]
    return y

musica_i = reverb(pad + arp) + bajo + bombo + plato + palma + riser
# misma mezcla a la derecha con el arpegio un poco desfasado para dar amplitud
musica_d = reverb(pad + np.roll(arp, int(0.012 * SR))) + bajo + bombo + np.roll(plato, int(0.004 * SR)) + palma + riser

# ---------- motor (4 cilindros) ----------
motor = np.zeros(N)
fin = [tomas[i + 1][0] if i + 1 < len(tomas) else dur for i in range(len(tomas))]
for (t0, tipo, cam), t1 in zip(tomas, fin):
    if tipo != "pista": continue
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR; L = t1 - t0
    # revoluciones: sube, cambio de marcha a la mitad, vuelve a subir
    fase_rel = (tt % (L / 2)) / (L / 2)
    rpm = 3800 + 3000 * fase_rel ** 0.7
    if cam in ("dron", "helicoptero", "aerea"): rpm = 4200 + 800 * np.sin(tt * 0.8)
    f = rpm / 60 * 2  # explosiones por segundo
    fase = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(h * fase + h * 0.7) / h ** 0.9 for h in range(1, 9))
    y += 0.5 * np.sin(0.5 * fase)  # irregularidad del 4 en línea
    ruido = suavizar(rng.standard_normal(n), 60) * 5
    y = y * (1 + 0.25 * ruido)
    env = np.minimum(1, tt / 0.4) * np.minimum(1, (L - tt) / 0.4)
    lejos = {"dron": 0.35, "helicoptero": 0.4, "aerea": 0.35}.get(cam, 1.0)
    poner(motor, y * env * lejos, t0, 0.09)

# ---------- whoosh en cada corte y golpe al abrir y cerrar ----------
sfx = np.zeros(N)
for t0, tipo, cam in tomas[1:]:
    n = int(0.7 * SR); tw = np.arange(n) / SR
    r = rng.standard_normal(n); r = suavizar(r, 14) - suavizar(r, 90)
    env = np.sin(np.pi * tw / 0.7) ** 3
    poner(sfx, r * env, t0 - 0.35, 0.18)
tb = np.arange(int(2.5 * SR)) / SR
golpe = np.sin(2 * np.pi * (38 * tb + 40 * 0.08 * (1 - np.exp(-tb / 0.08)))) * np.exp(-tb / 0.7)
poner(sfx, golpe, 0.05, 0.7)
if tomas: poner(sfx, golpe, tomas[-1][0], 0.7)

# ---------- mezcla ----------
tope = max(np.max(np.abs(musica_i + motor + sfx)), np.max(np.abs(musica_d + motor + sfx)))  # el nivel de los efectos no cambia con la música
if SIN: musica_i = musica_d = np.zeros(N)
if CANCION:  # una canción en lugar de la música propia: se repite si es corta y se empareja de volumen
    import subprocess
    c = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", str(DESDE), "-i", CANCION, "-af", "loudnorm=I=-16:TP=-2", "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
    c = np.tile(c, (N // len(c) + 1, 1))[:N]; musica_i, musica_d = (c[:, k] * tope * 0.75 for k in (0, 1))
izq = musica_i + motor + sfx
der = musica_d + motor + np.roll(sfx, int(0.006 * SR))
st = np.stack([izq, der], 1)
fade_in = int(0.8 * SR); st[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
fade_out = int(3.0 * SR); st[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None]
st = np.tanh(st / max(tope, np.max(np.abs(st))) * 1.4) / np.tanh(1.4) * 0.8  # limitador suave
with wave.open(salida, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print(f"Banda: {salida} · {dur:.1f} s · {sum(1 for x in tomas if x[1] == 'pista')} tomas con motor · {len(tomas) - 1} cortes")
