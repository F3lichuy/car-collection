"""Movimiento compartido por el coche (Blender) y la calle (numpy) en una toma 3D -> foto."""
import math, numpy as np
def camino(E, V, i):
    m = E["mueve"]; N = m["cuadros"]; t = min(max(i / (m["llega"]), 0), 1); k = 1 - (1 - t) ** 3 if i >= 0 else 3 * i / m["llega"]; k = i / m['llega'] if m.get('constante') else k; r = 1 - k  # r: lo que falta para llegar
    av = -m.get("avance", 0) * r; RT = np.array(V["RT"], float); d = m.get("camara", [0, 0, 0]); u = min(max(i / N, 0), 1); s = u * u * (3 - 2 * u); RT[:3, 3] += np.array(d) * (1 - s)
    if "gira" in m: g = math.radians(m["gira"][0]) * (1 - s); c, z = math.cos(g), math.sin(g); RT[:3, :3] = np.array([[c, -z, 0], [z, c, 0], [0, 0, 1]]) @ RT[:3, :3]
    ac = 6 * (1 - t) / m["llega"] ** 2 * 900 * m.get("avance", 0) if 0 < t < 1 else 0  # frenado
    w = m["ventana"]; w0 = m.get("ventana0", w); q = [w0[j] + (w[j] - w0[j]) * s for j in range(3)]
    if m.get("sigue"):  # la cámara barre siguiendo al coche: la ventana se corre lo que se corre el coche
        f = V["f"]; W, H = V["tam"]; IR = np.linalg.inv(RT); px = lambda q: (lambda z: np.array([z[0] / -z[2] * f + W / 2, -z[1] / -z[2] * f + H / 2]))((IR @ np.array([*q, 1.]))[:3]); h = np.array(m.get("rumbo", [0, 1, 0]), float); dv = (px(np.array([0, 0, .7]) + h * m["avance"] * r) - px([0, 0, .7])) * m["sigue"]; q[1] += dv[0]; q[2] += dv[1]
    tras = i - m["llega"]; reb = math.radians(.35) * math.exp(-tras / 6) * math.cos(tras / 3.2) if tras > 0 else math.radians(.35)
    reb *= 0 if i > N - 14 else 1; cab = reb * min(1, max(0, i) / 20) * (1 if m.get("avance") else 0)
    if N - 26 < i <= N - 14: cab *= (N - 14 - i) / 12
    return dict(r=r, RT=RT.tolist(), ancho=q[0], cx=q[1], cy=q[2], pos=(0, -av if False else (0 if not m.get("avance") else m["avance"] * r), 0), avance=m.get("avance", 0) * (1 - r), cabeceo=cab)
