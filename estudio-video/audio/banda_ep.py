"""Banda sonora de un episodio: toma "banda": {"carreras": 14, "calma": 25} (números de toma) y los tiempos del guion ya sincronizado.
   python3 audio/banda_ep.py episodios/X.json   ->  salida/X-banda.wav      (acepta --sin-musica, o --cancion pista.mp3 --desde 12)"""
import sys, json, re, os, subprocess
ep = sys.argv[1]; n = os.path.basename(ep)[:-5]; b = json.load(open(ep)).get("banda", {}); g = open(f"salida/{n}-guion.txt").read(); a = []
for k, i in b.items(): a += [f"--{k}", re.search(rf"^\[{i:02d}\] (\S+)", g, re.M).group(1)]
subprocess.run([sys.executable, os.path.dirname(os.path.abspath(__file__)) + "/banda.py", f"salida/{n}-guion.txt", f"salida/{n}-banda.wav", *a, *sys.argv[2:]], check=True)
