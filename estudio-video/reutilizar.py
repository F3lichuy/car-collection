"""Copia de un render a otro los bloques donde no sale cierto coche: python3 reutilizar.py episodio.json guion.txt gta bloques-1 bloques-2 [fps]"""
import sys, json, re, os, shutil
ep, guion, coche, de, a = sys.argv[1:6]; fps = int(sys.argv[6]) if len(sys.argv) > 6 else 30
T = json.load(open(ep))["tomas"]; ini = [int(m) * 60 + float(s) for m, s in re.findall(r"^\[\d+\] (\d+):(\d+\.\d)", open(guion).read(), re.M)]
assert len(ini) == len(T); os.makedirs(a, exist_ok=True); n = 0
sale = [f'"{coche}"' in json.dumps(t.get("coche")) + json.dumps(t.get("coches")) + json.dumps((t.get("luego") or {}).get("coche")) for t in T]
bl = sorted(f for f in os.listdir(de) if f.endswith(".mp4"))
for f in bl:
    b = int(re.search(r"\d+", f).group()); x, y = b * 60 / fps - .2, (b + 1) * 60 / fps + .2  # margen: el guion redondea a décimas
    if not any(s and i < y and (ini + [1e9])[k + 1] > x for k, (s, i) in enumerate(zip(sale, ini))): shutil.copy2(f"{de}/{f}", f"{a}/{f}"); n += 1
print(f"{n} de {len(bl)} bloques se reutilizan")
