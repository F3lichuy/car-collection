# Lo lee monta.py. "en" = [renglón, "palabra", segundos de más]
T = lambda en, q: dict(en=en, **q)
UTIL = {"tele": dict(c=[[.42, -1.55, .42], [.05, -1.12, .30]], m=[[-.02, 0, .235], [-.045, 0, .235]], fov=[33, 30]),
 "revista_der": dict(c=[[.06, -.3, .42], [.12, -.22, .40]], m=[[.1, -.005, 0], [.115, -.005, 0]], fov=[34, 32]), "revista_izq": dict(c=[[-.2, -.3, .42], [-.145, -.22, .40]], m=[[-.15, -.005, 0], [-.14, -.005, 0]], fov=[34, 32])}
largo = lambda f, s: TV(dict(t="video", f=f"{S}/reels/{f}", s=s, de=[.5, .5, 1]), (.35, 1))
g, e = HI + "/yt/", B + "/fotos/"
REELS = {
"giulia": dict(de="giulia-balance", lente=dict(aluminio=.8, asalto=1., campeon2=.6, costa=.6, esquis=1.25, mesa=1.35, mustangs=1.15, peralte=.75, solo=.75, transam=.62),
 cambia=dict(solo=dict(m=[[-.4, -1.0, .7], [-.3, -1.4, .7]]), curva=dict(ventana=[460, 900, 409], ventana3d=[462.5, 902, 409.2], cobertura=4.2)), canciones=[dict(f=V + "/salida/musica/juanitos-octopussy.mp3", s=75)], tomas=[
 T([0], F(g + "g/Motor-Valley-stories-intervista-a-Giorgetto-Giugiaro-media-slider-01-landscape-02.jpg", (.4, .5, 1), (.64, .5, 1.06))), T([0, "En"], F(g + "g/testudo.jpg", (.9, .5, 1), (.92, .4, 1.15), pie="Giorgetto Giugiaro")),
 T([1], D("mesa", r=[60, 209])), T([1, "Y"], D("esquis")),
 T([2], F(g + "g/boceto.jpg", (.24, .5, 1), (.72, .5, 1.05))), T([2, "Alfa", -.3], D("costa")),
 T([3], F(HI + "/m/autodelta.jpg", (.52, .5, 1), (.36, .55, 1.12), pie="Autodelta, Milán")), T([3, "quita", -.2], D("aluminio", r=[40, 160])), T([3, "manda", -.2], D("peralte")), T([3, "ponen", -.2], F(g + "q/au08.jpg", (.46, .5, 1), (.62, .5, 1.05), pie="GTA en el peralte de Monza")),
 T([4], TV(P(g + "v/seb.mov", 840), pie="Sebring, años sesenta")), T([4, "Enfrente"], F(g + "p/img_1487-1.jpg", (.48, .5, 1.1), (.55, .55, 1.4), pie="Mustang y GTA, 1967")), T([4, "motores", -.1], D("mustangs")),
 T([5], RE("sebring", [], "izq")), T([5, "Ya"], F(g + "g/sebring66c.jpg", pie="Pits de Sebring, 1966")),
 T([6], D("transam")), T([6, "Cuatro"], D("solo")),
 T([7], D("campeon2", r=[0, 60])),
 T([8], D("curva", iguala=.7, bn=1)), T([8, "rueda", .15], F(HI + "/m/curva.jpg", (900 / 1455, .5, 1), (.64, .5, 1.06))), T([8, "Y"], D("asalto")), T([8, "asalto", -.4], P(g + "v/ley2.mp4", 200.6, pie="«L'unica legge in cui credo», 1976")),
 T([9], largo("largo-giulia.mp4", 0)), T([9, "link", -.4], D("final"))]),
"miura": dict(de="miura", lente=dict(abre=1.4, aire=1.3, aire2=1.3, cierra=1.4, final=.95, fuego=1.2, ginebra=1.2, nieve=1., polvo=1.1, subasta=1.15),
 cambia={"cierra": dict(m=[[0, .5, .6], [0, 1., .6]]), "gira": dict(m=[[0, .1, .45], [0, .2, .45]]), "rep-ginebra2": dict(corte=[.44, .5, 1.])}, canciones=[dict(f=MI + "/mus/Spy Glass.mp3", s=2), dict(f=MI + "/mus/Faster Does It.mp3", s=2, en=[4])], tomas=[
 T([0], F(MI + "/f/ci/lamborghini-miura-1966-geneva.jpg", (.4, .5, 1), (.36, .56, 1.12), pie="Salón de Ginebra, 1966")), T([0, "Y"], F(MI + "/f/n/do04.jpg", (.22, .5, 1), (.72, .5, 1))),
 T([1], D("rep-ginebra2")), T([1, "estrella", -.1], F(MI + "/esc/replicas/ginebra/original.png", (.44, .5, 1), (.44, .5, 1.08), pie="Salón de Ginebra, 1966")), T([1, "cofre", -.2], D("cierra")),
 T([2], D("abre")), T([2, "cabía", -.45], D("nocabe", r=[0, 40])), T([2, "rellenaron", -.3], D("lastre")),
 T([3], D("ginebra")), T([3, "dicen", -.15], D("prensa")),
 T([4], F(MI + "/f/gs/02.jpg", pie="Ferruccio Lamborghini y Gian Paolo Dallara, 1963")), T([4, "Doce"], F(MI + "/f/n/do11.jpg", (.3, .5, 1), (.6, .5, 1.05), pie="El V12")), T([4, "atravesados", -.1], D("gira")), T([4, "pegados", -.1], F(MI + "/f/gs/05.jpg")),
 T([5], P(MI + "/v/sv.mp4", 269.3, (.47, .5, 1))), T([5, "A"], D("aire", r=[0, 129], v=2)), T([5, "levantaba", -.25], D("aire2", r=[0, 129], v=2)), T([5, "terminaron", -.4], D("fuego")),
 T([6], F(MI + "/f/n/do21.jpg", (.3, .3, 1.28), (.6, .3, 1.32))), T([6, "Hasta"], TV(P(MI + "/v/cbs.mp4", 22), pie="El sha de Irán, en CBS, 1976")), T([6, "recibió", -.3], D("nieve")),
 T([7], P(MI + "/v/cbs.mp4", 42, (.5, .45, 1.36), pie="El sha de Irán, en CBS, 1976")), T([7, "coche", -.3], D("polvo")), T([7, "lo", -.1], D("subasta")),
 T([8], F(MI + "/f/j/sb.jpg", (.62, .5, 1), (.6, .55, 1.15), pie="El coche del sha, hoy")),
 T([9], largo("largo-miura.mp4", 0)), T([9, "link", -.4], D("final"))]),
"155": dict(de="alfa155", lente=dict(cajuela2=1.5, camion=1.1, capas=.85, cuatro=1.2, final=.95, gemelos=1.1, plataforma=1.1, ring1=.74, ring2=.7, ring3=.65, ring4=1.15, ring5=.82, siete=.84, seis=.75, tacometro=.95),
 cambia=dict(cajuela2=dict(m=[[.35, 1.5, 1.], [.35, 1.5, 1.05]])), canciones=[dict(f=A5 + "/mus/Funkorama.mp3", s=0), dict(f=A5 + "/mus/Raving Energy.mp3", s=2, en=[3], g=.9), dict(f=A5 + "/mus/Funkorama.mp3", s=40, en=[6])], tomas=[
 T([0], F(A5 + "/f/w/italp/04.img", (.34, .5, 1), (.6, .52, 1.05), pie="Alfa Romeo 155, 1992")), T([0, "Decían"], F(A5 + "/f/w/italp/05.img", (.7, .5, 1), (.36, .52, 1.05))),
 T([1], D("gemelos")), T([1, "plataforma", -.4], D("plataforma")),
 T([2], F(A5 + "/f/w/entus/17.img", (.4, .5, 1), (.68, .5, 1.05), pie="Prototipo del 155 de carreras")), T([2, "nuevo", -.2], F(A5 + "/f/w/entus/05.img", pie="El V6, desarmado")), T([2, "Fibra"], D("capas")), T([2, "Tracción"], D("cuatro")), T([2, "Y"], D("seis")), T([2, "once", -.2], D("tacometro")), T([2, "fin", .05], P(A5 + "/v/x3od4ow.mp4", 5.5, (.34, .5, 1), son=2.6, solo=1, pie="El escape del V6")),
 T([3], TV(P(A5 + "/v/x8zywd.mp4", 53, (.4, .5, 1.02)), pie="DTM, 1993")), T([3, "pelear", -.2], D("ring1")), T([3, "propia", -.5], F(A5 + "/f/w/diario/03.img", (.45, .5, 1), (.6, .55, 1.1), pie="Mercedes 190 E, 1993")),
 T([4], F(A5 + "/f/w/nann/05.img", (.47, .5, 1), (.45, .45, 1.12), pie="Alessandro Nannini")), T([4, "había", -.1], RE("nannini", [[0, [4, "antebrazo", -.3]]])), T([4, "Se"], F(A5 + "/f/w/nann2/41.img", (.45, .4, 1), pie="Nannini, después del accidente")), T([4, "Y", 0], D("siete")),
 T([5], F(A5 + "/f/w/entus/12.img", (.38, .5, 1), (.36, .52, 1.15), pie="Nicola Larini, de rojo")), T([5, "llega", -.1], D("ring2")), T([5, "Más"], D("ring3")), T([5, "Nunca"], D("ring4")),
 T([6], D("ring5")),
 T([7], D("cajuela2")), T([7, "Y"], D("camion")), T([7, "fue", -.5], F(A5 + "/f/w/topgear/19.img", (.75, .5, 1), (.3, .5, 1), pie="El 155 de Tarquini")),
 T([8], largo("largo-155.mp4", 0)), T([8, "link", -.4], D("final"))])}
