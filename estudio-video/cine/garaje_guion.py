"""De la voz ya armada al plan de cámara de los garajes:  python3 cine/garaje_guion.py episodios/que-garaje.json voces/X.wav.tramos.json CARPETA
   Escribe camino.json (cámara, luces y cortinas por cuadro, y cuáles se dibujan), plan.json (para acabado.py) y letras.json (para garaje_letras.mjs)."""
import json, sys, os, math
ep, tr, sal = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))["tramos"], sys.argv[3]; os.makedirs(sal, exist_ok=True)
G = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), ep.get("garajes", "garaje.json")))); PI, SEP, F = G["piso"], G["separacion"], 24; ALTO = 3 * PI + 0.8; COLA = 3.2
sua = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0, min(1, u))); fuerte = lambda u: (lambda v: v ** 3 * (v * (6 * v - 15) + 10))(max(0, min(1, u))); mez = lambda a, b, u: [x + (y - x) * u for x, y in zip(a, b)]
T = ep["tomas"]; ini = [max(0, x[0] - 0.08) if i else 0 for i, x in enumerate(tr)]; habla = [x[0] + x[3][-1] for x in tr]; fin = habla[-1] + COLA; S = []
for i, t in enumerate(T):
    z = ini[i + 1] if i + 1 < len(T) else fin; ult = t["plano"] == "coche" and t["k"] == 2
    if ult: S += [dict(t, i=i, a=ini[i], z=habla[i] + 0.12), dict(plano="vuelve", g=t["g"], i=-1, a=habla[i] + 0.12, z=z)]
    else: S.append(dict(t, i=i, a=ini[i], z=z))
# (cámara inicio, cámara fin, mira inicio, mira fin, fov): x hacia la cola, y negativa = frente a la cochera, z sobre el piso del coche
frente = lambda: ((-3.7, -5.0, 1.35), (-2.7, -5.3, 1.05), (-1.15, -0.9, 0.62), (-0.75, -0.9, 0.62), 47); cola = ((3.3, -5.2, 1.6), (2.5, -5.4, 1.15), (1.15, -0.9, 0.72), (0.75, -0.9, 0.68), 47)
barre = ((-1.5, -7.3, 0.9), (1.15, -7.3, 1.0), (-1.2, -0.8, 0.74), (0.95, -0.8, 0.74), 45); regresa = (barre[1], barre[0], barre[3], barre[2], 45)
CAM = [[frente(), barre, cola], [cola, frente(), barre], [frente(), cola, regresa]]
torre = lambda g, u=0: ([g * SEP, -20.6 + 1.0 * u, ALTO / 2], [g * SEP, 0, ALTO / 2], 27.5)
def latigo(s, t, cortes, dest):  # la cámara salta de una torre a otra justo en la palabra
    x = dest[0]
    for c, d in zip(cortes, dest[1:]): x = x + (d - x) * fuerte((t - c + 0.16) / 0.42)
    return x
Q, letras, tramos, dibuja = [], [], [], []; N = round(fin * F)
for n, s in enumerate(S):
    i0, i1 = round(s["a"] * F), round(s["z"] * F) if n + 1 < len(S) else N; q = []; rap = set()
    for f in range(i0, i1):
        t = f / F; u = (f - i0) / max(1, i1 - i0 - 1); luz = [[1] * 3 for _ in range(3)]; ab = [[1] * 3 for _ in range(3)]
        if s["plano"] == "todos":
            w = T[s["i"]]["texto"].split(); r = tr[s["i"]]; pal = lambda k: r[0] + r[3][k]
            cortes = [pal(k) for k in T[s["i"]]["cortes"]] if "cortes" in T[s["i"]] else [pal(2), pal(5)] if n == 0 else [pal(next(k for k, p in enumerate(w) if p.startswith(x))) for x in ("Alemania", "Japón")]
            x = latigo(s, t, cortes, [0, SEP, 2 * SEP]); c, m, fv = [x, -20.2 + 0.6 * u, ALTO / 2], [x, 0, ALTO / 2], 27.5
            if any(-0.2 < t - k < 0.32 for k in cortes): rap.add(f)
        elif s["plano"] == "final":
            v = fuerte((t - s["a"]) / 1.0); a0, a1 = [2 * SEP, -19.6, ALTO / 2], [SEP, -29.5 + 0.8 * u, ALTO / 2]; c = mez(a0, a1, v); m = mez([2 * SEP, 0, ALTO / 2], [SEP, 0, ALTO / 2], v); fv = 27.5 + (58 - 27.5) * v
            if t - s["a"] < 1.05: rap.add(f)
        elif s["plano"] == "torre":
            c, m, fv = torre(s["g"], u)
            for k in range(3):
                a = t - s["a"] - 0.3 - 0.38 * k; ab[s["g"]][k] = sua(a / 0.62); luz[s["g"]][k] = 0 if a < 0.02 else 0.35 if 0.10 < a < 0.16 else 1
                if -0.05 < a < 0.7: rap.add(f)
        elif s["plano"] == "vuelve": c, m, fv = torre(s["g"], 0.4 + 0.6 * u)
        else:
            k = s["k"]; A, B, mA, mB, fv = CAM[s["g"]][k]; o = [s["g"] * SEP, 0, (2 - k) * PI + 0.14]; e = 0.7 * u + 0.3 * sua(u); c, m = [x + y for x, y in zip(o, mez(A, B, e))], [x + y for x, y in zip(o, mez(mA, mB, e))]
        q.append(f); Q.append(dict(toma=n, c=[round(x, 4) for x in c], m=[round(x, 4) for x in m], fov=round(fv, 3), luz=luz, abre=[[round(x, 3) for x in y] for y in ab]))
    d = sorted(set(q[::2]) | {q[-1]} | (rap & set(q)) | {x - 1 for x in rap if x - 1 in q}); dibuja += d; tramos.append([i0, i1, d])
    if s["plano"] == "coche": x = G["garajes"][s["g"]]; letras.append(dict(tipo="coche", a=s["a"], z=s["z"], pais=ep["papeles"][s["k"]] if "papeles" in ep else x["pais"], tono=x["coches"][s["k"]].get("tono"), color=x["coches"][s["k"]].get("muestra") or x["coches"][s["k"]]["color"], g=s["g"] + 1, nombre=x["coches"][s["k"]]["n"], anio=x["coches"][s["k"]]["a"]))
    if s["plano"] == "final": letras.append(dict(tipo="final", a=s["a"] + 0.9, z=s["z"]))
    if n == 0: letras.append(dict(tipo="gancho", a=0, z=s["z"]))
subs = []
for x in tr:
    w = x[2].split(); g = []
    for k, p in enumerate(w):  # renglones de hasta 4 palabras, sin cruzar comas ni puntos
        g.append((p, x[0] + x[3][k], x[0] + x[3][k + 1]))
        if len(g) >= 4 or p[-1] in ",.:;?" or sum(len(y[0]) + 1 for y in g) > 22 or k == len(w) - 1: subs.append(g); g = []
json.dump(dict(cuadros=Q, dibuja=dibuja), open(sal + "/camino.json", "w")); json.dump(dict(tramos=tramos, N=N, fps=F), open(sal + "/plan.json", "w")); json.dump(dict(fps=F, N=N, letras=letras, subs=subs), open(sal + "/letras.json", "w"), ensure_ascii=False)
print(f"{fin:.1f} s, {N} cuadros, {len(dibuja)} por dibujar, {len(S)} tomas")
