"""Qué cuadros se renderizan: todos donde hay velocidad, uno de cada dos donde solo se mueve despacio la cámara."""
def plan(D):
    P = D["poses"]; N = (len(P) + 1) // 2; clave = lambda i: (P[2 * i]["toma"], P[2 * i]["sub"]) if P[2 * i] else None; lista, tramos, i = [], [], 0
    while i < N:
        j = i
        while j < N and clave(j) == clave(i): j += 1
        if clave(i) is not None:
            t = D["tomas"][P[2 * i]["toma"]]; s = t["luego"] if P[2 * i]["sub"] else t; rap = P[2 * i]["tipo"] == "pista" or s.get("mueve") in ("llega", "pasa", "curva", "avanza"); fin = j
            for f in t.get("fotos", []):  # lo que tapa una foto no se dibuja
                if f.get("en", [0, 1])[1] >= 0.99 and not P[2 * i]["sub"]: fin = min(fin, i + int((f["en"][0] * t["duracion"] + 0.55) * D["fps"] / 2))
            q = sorted(set(range(i, fin, 1 if rap else 2)) | {fin - 1}); lista += q; tramos.append((i, j, q))
        i = j
    return lista, tramos, N
