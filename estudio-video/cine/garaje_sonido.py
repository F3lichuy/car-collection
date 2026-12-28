"""Mezcla de los garajes: voz + canción que baja bajo la voz + efectos sintetizados (cortina metálica, lámpara que prende, barrido de cámara).
   python3 cine/garaje_sonido.py CARPETA voces/X.wav cancion.mp3 SEGUNDO salida.wav"""
import sys, json, subprocess, wave, numpy as np
car, voz, can, desde, sal = sys.argv[1:6]; SR = 48000; P = json.load(open(car + "/camino.json"))["cuadros"]; F = 24; N = int(len(P) / F * SR); r = np.random.default_rng(5)
def leer(f, *ex): x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *ex, "-i", f, "-ac", "2", "-ar", str(SR), "-t", str(len(P) / F), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2); return np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].astype(float)
def banda(x, a, b): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < a) | (f > b)] = 0; return np.fft.irfft(X, len(x))
fx = np.zeros((N, 2))
def pon(t, x, g, pan=0.0):
    i = int(t * SR); x = x[:max(0, N - i)] * g; fx[i:i + len(x), 0] += x * (1 - max(0, pan)); fx[i:i + len(x), 1] += x * (1 + min(0, pan))
def cortina(d=0.62):  # tableteo de láminas que acelera y frena, con golpe metálico al llegar arriba
    n = int((d + 0.35) * SR); t = np.arange(n) / SR; y = banda(r.normal(0, 1, n), 300, 5200) * 0.10 * np.clip(t / 0.05, 0, 1) * (t < d)
    for k in range(17):
        u = 0.5 - np.sin(np.arcsin(1 - 2 * (k + 0.5) / 17) / 3); i = int(u * d * SR); m = min(1400, n - i); q = np.arange(m) / SR; y[i:i + m] += (np.sin(2 * np.pi * r.uniform(900, 1500) * q) + 0.7 * r.normal(0, 1, m)) * np.exp(-q * 220) * 0.5
    i = int(d * SR); q = np.arange(n - i) / SR; y[i:] += (np.sin(2 * np.pi * 92 * q) * np.exp(-q * 22) + 0.35 * np.sin(2 * np.pi * 610 * q) * np.exp(-q * 40)) * 1.1; return y
def lampara(): n = int(0.5 * SR); q = np.arange(n) / SR; return r.normal(0, 1, n) * np.exp(-q * 700) + 0.16 * np.sin(2 * np.pi * 120 * q) * np.exp(-q * 9)
def barrido(d=0.5): n = int(d * SR); q = np.arange(n) / n; x = r.normal(0, 1, n); return (banda(x, 250, 1200) * (1 - q) + banda(x, 900, 5000) * q) * np.sin(np.pi * q) ** 2
for i in range(1, len(P)):
    a, b = P[i - 1], P[i]
    if a["toma"] != b["toma"]: continue
    for g in range(3):
        for k in range(3):
            if a["abre"][g][k] == 0 and b["abre"][g][k] > 0: pon(i / F, cortina(), 0.13, (k - 1) * 0.25)
            if a["luz"][g][k] == 0 and b["luz"][g][k] > 0: pon(i / F + 0.02, lampara(), 0.16)
    v = np.hypot(b["c"][0] - a["c"][0], b["c"][1] - a["c"][1]); w = np.hypot(a["c"][0] - P[i - 2]["c"][0], a["c"][1] - P[i - 2]["c"][1]) if i > 1 and P[i - 2]["toma"] == a["toma"] else 0
    if v > 0.25 >= w: pon(i / F - 0.06, barrido(), 0.16)
V = leer(voz); M = leer(can, "-ss", desde); M *= 0.10 / np.sqrt((M ** 2).mean()); h = SR // 100
e = np.abs(V).max(1); e = np.array([e[i:i + h].max() for i in range(0, N, h)]) > 0.02; e = np.convolve(np.pad(e.astype(float), 25, "edge"), np.ones(51), "valid") > 0  # la música regresa hasta que la voz lleva un cuarto de segundo callada
g = np.where(e, 0.36, 1.0); k = np.hanning(41); g = np.convolve(np.pad(g, 20, "edge"), k / k.sum(), "valid"); g = np.interp(np.arange(N), np.arange(len(g)) * h, g)
fin = np.clip((N - np.arange(N)) / (1.6 * SR), 0, 1) * np.clip(np.arange(N) / (0.05 * SR), 0, 1); X = V + (M * g[:, None] + fx) * fin[:, None]
with wave.open(sal + ".tmp.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(X * 0.8, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sal + ".tmp.wav", "-af", "loudnorm=I=-15.5:TP=-2:LRA=9", "-ar", str(SR), sal], check=True); import os; os.remove(sal + ".tmp.wav"); print(sal, round(N / SR, 1), "s")
