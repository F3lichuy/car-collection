"""Arma los archivos de cada reel: escenas en vertical (misma cámara, lente más abierto) y montaje.   python episodios/reels/monta.py CARPETA_DE_TRABAJO"""
import json, os, math, sys
R = os.path.dirname(os.path.abspath(__file__)); B = R + "/.."; V = os.path.abspath(B + "/.."); S = os.path.abspath(sys.argv[1]); J = lambda f: json.load(open(f, encoding="utf-8"))
abre = lambda f, k: 2 * math.degrees(math.atan(math.tan(math.radians(f / 2)) * k))
A5, MI, HI = S + "/a155", S + "/miura", S + "/hist"
def F(f, de=(.5, .5, 1), a=None, **k): return dict(t="foto", f=f, de=list(de), a=list(a or (*de[:2], de[2] * 1.14)), ruido="foto", **k)
def P(f, s, de=(.5, .5, 1), **k): return dict(t="video", f=f, s=s, de=list(de), a=[*de[:2], de[2] * 1.05], **k)
def D(i, **k): return dict(t="3d", d="v3/" + i, **k)
def TV(c, u=(0, 1), **k): return dict(t="set", set="tele", c=c, ruido="tele", prende=1, u=list(u), **k)
def RE(p, m, lado="der"): return dict(t="set", set="revista_" + lado, c=dict(t="pagina", pagina=p, marca=m), ruido="revista")
exec(open(R + "/tomas.py", encoding="utf-8").read())
for k, q in REELS.items():
    C = f"{S}/reels/{k}"; os.makedirs(C + "/v3", exist_ok=True); G = J(f"{B}/{q['de']}-epoca.json"); usa = {t["d"][3:] for t in q["tomas"] if t["t"] == "3d"}; X = []
    for e in G["escenas"]:
        if e["id"] in usa: z = q["lente"].get(e["id"], 1.5); e["fov"] = [round(min(abre(x, z), 100), 1) for x in e["fov"]]; e.update(q["cambia"].get(e["id"], {})); X.append(e)
    G["lienzo"] = [1080, 1920]; json.dump(dict(G, escenas=X), open(C + "/epoca.json", "w"), ensure_ascii=False); falta = usa - {e["id"] for e in X}
    for g in ("salon", "empalmes"):
        H = J(f"{B}/{q['de']}-{g}.json"); L = "escenas" if "escenas" in H else "tomas"; Y = [e for e in H[L] if e["id"] in falta]
        for e in Y: e.update(q["cambia"].get(e["id"], {}))
        H.update({L: Y, "lienzo": [1080, 1920]}); json.dump(H, open(f"{C}/{g}.json", "w"), ensure_ascii=False); falta -= {e["id"] for e in Y}
    assert not falta, falta; U = J(f"{B}/{q['de']}-utileria.json"); U["lienzo"] = [1080, 1920]; us = {t["set"] for t in q["tomas"] if t["t"] == "set"}; U["utileria"] = [u for u in U["utileria"] if u["id"] in us]
    for u in U["utileria"]: u.update(UTIL[u["id"]])
    json.dump(U, open(C + "/utileria.json", "w"), ensure_ascii=False)
    json.dump(dict(nombre="reel-" + k, lienzo=[1080, 1920], fps=30, crf=17, cola=2.2, marca="BESPOKE ICONS", canciones=q["canciones"], tomas=q["tomas"]), open(C + "/montaje.json", "w"), ensure_ascii=False, indent=1); print(k, len(q["tomas"]), "tomas", len(usa), "escenas 3D", sorted(us)); [print("NO ESTÁ", c["f"]) for t in q["tomas"] + q["canciones"] for c in (t.get("c", t),) if c.get("f") and not os.path.exists(c["f"])]
