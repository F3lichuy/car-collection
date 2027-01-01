"""Lee un coche de GTA V (.yft, .ytd o el dlc.rpf de un complemento) y lo guarda en un .npz con mallas, huesos, materiales y texturas .dds.
   python -I modelos/yft.py ENTRADA CARPETA_SALIDA"""
import sys, os, struct, zlib, json
import numpy as np
U = struct.unpack_from

def rpf(d, sal, base=0):
    """Saca los archivos de un RPF7 sin cifrar (los complementos de OpenIV)."""
    m, n, ln, cif = U("<4I", d, base); assert m == 0x52504637, hex(m); assert cif in (0, 0x4E45504F), "cifrado " + hex(cif)
    E = d[base + 16:base + 16 + 16 * n]; N = d[base + 16 + 16 * n:base + 16 + 16 * n + ln]; nom = lambda o: N[o:N.index(b"\0", o)].decode("latin1"); out = []
    for i in range(n):
        a, b, c, e = U("<4I", E, 16 * i)
        if b == 0x7FFFFF00: continue
        q = a | b << 32; no = nom(q & 0xFFFF); t = (q >> 16) & 0xFFFFFF; o = (q >> 40) & 0x7FFFFF; res = (q >> 63) & 1; p = base + o * 512; no = os.path.basename(no)
        if res: r = struct.pack("<4sIII", b"RSC7", 162, c, e) + d[p + 16:p + t]
        elif t: r = zlib.decompress(d[p:p + t], -15)
        else: r = d[p:p + c]
        if no.endswith(".rpf"): out += rpf(r, sal)
        elif no.endswith((".yft", ".ytd")): open(f"{sal}/{no}", "wb").write(r); out.append(f"{sal}/{no}")
    return out

class Res:
    def __init__(s, f):
        d = open(f, "rb").read(); m, v, sf, gf = U("<4sIII", d, 0); assert m == b"RSC7", m
        def tam(x): return (0x2000 << (x & 0xF)) * (((x >> 27) & 1) + 2 * ((x >> 26) & 1) // 1 * 1 * 1 + 0) if 0 else (((x >> 17) & 0x7F) + ((x >> 11 & 0x3F) << 1) + ((x >> 7 & 0xF) << 2) + ((x >> 5 & 3) << 3) + ((x >> 4 & 1) << 4)) * (0x2000 << (x & 0xF)) + sum(((x >> 24 + k) & 1) * ((0x2000 << (x & 0xF)) >> (k + 1)) for k in range(4))
        s.d = zlib.decompressobj(-15).decompress(d[16:]); s.n = tam(sf); s.ver = v
    def o(s, p): return (p & 0xFFFFFFF) + (s.n if p >> 28 == 6 else 0) if p else None
    def u(s, f, o): r = U("<" + f, s.d, o); return r[0] if len(r) == 1 else r
    def p(s, o): return s.o(s.u("Q", o))
    def t(s, o): return s.d[o:s.d.index(b"\0", o)].decode("latin1") if o else ""

TI = {1: ("<f2", 2), 3: ("<f2", 4), 5: ("<f4", 2), 6: ("<f4", 3), 7: ("<f4", 4), 8: ("u1", 4), 9: ("u1", 4), 10: ("i1", 4), 2: ("<f4", 1)}
SE = ["pos", "peso", "hueso", "nor", "col0", "col1"] + [f"uv{i}" for i in range(8)] + ["tan", "bin"]

def vertices(R, geo):
    vb = R.p(geo + 0x18); st = R.u("H", vb + 8); n = R.u("I", vb + 0x18); dat = R.p(vb + 0x10) or R.p(vb + 0x20); inf = R.p(vb + 0x30); fl = R.u("I", inf); ti = R.u("Q", inf + 8); o = 0; V = {}
    raw = np.frombuffer(R.d, "u1", st * n, dat).reshape(n, st)
    for i, k in enumerate(SE):
        if fl >> i & 1:
            tp, c = TI[ti >> 4 * i & 15]; b = np.dtype(tp).itemsize * c; V[k] = raw[:, o:o + b].copy().view(tp).reshape(n, c); o += b
    assert o == st, (o, st, hex(fl), hex(ti)); ib = R.p(geo + 0x38); ni = R.u("I", ib + 8); I = np.frombuffer(R.d, "<u2", ni, R.p(ib + 0x10)).reshape(-1, 3).copy()
    nb = R.u("H", geo + 0x72); bp = R.p(geo + 0x68); B = np.frombuffer(R.d, "<u2", nb, bp).copy() if bp and nb else None
    return V, I, B

def material(R, s):
    np_ = R.u("B", s + 0x10); P = R.p(s); T = []; vec = []; tot = 0
    for i in range(np_):
        dt = R.u("B", P + 16 * i); q = R.p(P + 16 * i + 8)
        if dt == 0: T.append(R.t(R.p(q + 0x28)).lower() if q else ""); vec.append(None)
        else: vec.append(list(R.u("4f", q))) if dt == 1 else vec.append(None); tot += dt; T.append(None)
    H = R.u(f"{np_}I", P + 16 * np_ + 16 * tot) if np_ else (); H = (H,) if isinstance(H, int) else H
    return dict(nombre=R.u("I", s + 8), archivo=R.u("I", s + 0x18), cubo=R.u("B", s + 0x11), tex=[t for t in T if t is not None], par={f"{h:08x}": (t if t is not None else v) for h, t, v in zip(H, T, vec)})

def esqueleto(R, sk):
    B = R.p(sk + 0x20); n = R.u("H", sk + 0x5E); L = []
    for i in range(n):
        o = B + 0x50 * i; q = R.u("4f", o); t = R.u("3f", o + 0x10); e = R.u("3f", o + 0x20); pa = R.u("h", o + 0x32); L.append((R.t(R.p(o + 0x38)), pa, t, q, e))
    M = []
    for no, pa, t, q, e in L:
        x, y, z, w = q; m = np.eye(4); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(e or (1, 1, 1)); m[:3, 3] = t
        M.append(M[pa] @ m if pa >= 0 else m)
    return [l[0] for l in L], M

def dibujable(R, D, mats, hu, out, pre="", M0=None, lods=("alto",)):
    for k, off in (("alto", 0x50), ("medio", 0x58), ("bajo", 0x60)):
        if k not in lods or not R.p(D + off): continue
        h = R.p(D + off); L = R.p(h); n = R.u("H", h + 8)
        for i in range(n):
            m = R.p(L + 8 * i); G = R.p(m + 8); ng = R.u("H", m + 0x10); sm = R.p(m + 0x20); sb = R.u("I", m + 0x28); b = sb >> 24; skin = sb >> 8 & 0xFF
            for g in range(ng):
                V, I, B = vertices(R, R.p(G + 8 * g)); out.append(dict(V=V, I=I, B=B, mat=R.u("H", sm + 2 * g), hueso=(hu[b] if hu and b < len(hu) and not skin else ""), ib=b, skin=skin, pre=pre, M0=M0))

def coche(f, sal):
    R = Res(f); D = R.p(0x30); sg = R.p(D + 0x10); S = R.p(sg + 0x10); mats = [material(R, R.p(S + 8 * i)) for i in range(R.u("H", sg + 0x18))]; td = R.p(sg + 8)
    if td: texturas(R, td, sal)
    hu, M = esqueleto(R, R.p(D + 0x18)); out = []; dibujable(R, D, mats, hu, out)
    ph = R.p(0xF0)
    if ph:
        l1 = R.p(ph + 0x10)
        if l1:
            c = R.p(l1 + 0xD0); n = R.u("B", l1 + 0x11E)
            for i in range(n):
                q = R.p(c + 8 * i); dr = R.p(q + 0xA0); tag = R.u("H", q + 0x12)
                if dr and R.p(dr + 0x50): dibujable(R, dr, mats, None, out, pre=f"fis{i}_{tag}")
    A = {}; J = []
    for i, g in enumerate(out):
        for k, v in g["V"].items(): A[f"{i}_{k}"] = v
        A[f"{i}_I"] = g["I"]
        if g["B"] is not None: A[f"{i}_B"] = g["B"]
        J.append({k: g[k] for k in ("mat", "hueso", "ib", "skin", "pre")})
    A["huesos"] = np.array(M); n = os.path.basename(f)[:-4]; np.savez_compressed(f"{sal}/{n}.npz", **A); json.dump(dict(mats=mats, huesos=hu, geos=J), open(f"{sal}/{n}.json", "w"), indent=1)
    print(n, "geometrías", len(out), "triángulos", sum(len(g["I"]) for g in out), "materiales", len(mats), "huesos", len(hu), "físicas", sorted({g["pre"] for g in out}))

FO = {0x31545844: b"DXT1", 0x33545844: b"DXT3", 0x35545844: b"DXT5", 0x31495441: b"ATI1", 0x32495441: b"ATI2", 0x20374342: b"BC7 "}
def texturas(R, td, sal):
    L = R.p(td + 0x30); n = R.u("H", td + 0x38); os.makedirs(sal + "/tex", exist_ok=True)
    for i in range(n):
        t = R.p(L + 8 * i); no = R.t(R.p(t + 0x28)).lower(); w, h, _, st = R.u("4H", t + 0x50); fm = R.u("I", t + 0x58); da = R.p(t + 0x70)
        if fm in FO: b = max(1, (w + 3) // 4) * max(1, (h + 3) // 4) * (8 if FO[fm] in (b"DXT1", b"ATI1") else 16); pf = struct.pack("<II4s5I", 32, 4, FO[fm] if FO[fm] != b"BC7 " else b"DX10", 0, 0, 0, 0, 0)
        elif fm in (21, 22): b = w * h * 4; pf = struct.pack("<II4s5I", 32, 0x41, b"\0" * 4, 32, 0xFF0000, 0xFF00, 0xFF, 0xFF000000)
        else: print("formato", no, fm); continue
        c = struct.pack("<4s7I44x", b"DDS ", 124, 0x1007, h, w, b, 0, 1) + pf + struct.pack("<5I", 0x1000, 0, 0, 0, 0) + (struct.pack("<5I", 98, 3, 0, 1, 0) if fm == 0x20374342 else b"")
        open(f"{sal}/tex/{os.path.basename(no)}.dds", "wb").write(c + R.d[da:da + b])
    print("texturas", n)

if __name__ == "__main__":
    ent, sal = sys.argv[1:3]; os.makedirs(sal, exist_ok=True); L = rpf(open(ent, "rb").read(), sal) if ent.endswith(".rpf") else [ent]; print(L)
    for f in L:
        try: coche(f, sal) if f.endswith(".yft") else texturas(*(lambda R: (R, 0))(Res(f)), sal)
        except Exception as e:
            import traceback; traceback.print_exc()
