"""Guion del Alfa 155:  python3 episodios/alfa155-guion.py  -> episodios/alfa155-larga.json"""
import json, os, re
B = os.path.dirname(os.path.abspath(__file__))
# (capítulo, tema nuevo, texto)
G = [("gancho", 1, "A este coche, muchos fans de Alfa Romeo lo odiaron. Decían que era un Fiat disfrazado."),
("gancho", 0, "Un año después, fue a Alemania, y le ganó a Mercedes en su propia casa."),
("gancho", 0, "Esta es la historia del Alfa Romeo 155."),
("1935", 1, "Para entenderla, hay que ir a 1935. Nürburgring, Gran Premio de Alemania."),
("1935", 0, "Mercedes y Auto Union llevan nueve coches, mucho más rápidos que los demás. Y un italiano chiquito, Tazio Nuvolari, llega con un Alfa Romeo viejo."),
("1935", 0, "En la última vuelta, al Mercedes que va ganando se le revienta una llanta. Nuvolari lo pasa, y gana. Frente a toda Alemania."),
("1935", 0, "Guarda esa historia. La vas a necesitar."),
("calle", 1, "En 1992, Alfa Romeo ya es de Fiat, y presenta el 155. Es una cuña, con la cola muy levantada."),
("calle", 0, "Pero abajo comparte plataforma con el Fiat Tempra. Y lo peor: la tracción ya no va atrás. Va adelante. Para un alfista, eso era traición."),
("lancia", 1, "Pero Alfa tiene un as guardado. Lancia acaba de cerrar su equipo oficial de rally, después de ganarlo todo con el Delta Integrale. Y esa gente se queda sin carreras."),
("lancia", 0, "Los mandan a Alfa. Le ponen al 155 la mecánica del Delta: turbo, y tracción en las cuatro ruedas. Lo llaman GTA, como el Giulia de los sesenta."),
("lancia", 0, "En el campeonato italiano de 1992 corren veinte veces. Ganan diecisiete."),
("locura", 1, "Entonces, el jefe del equipo, Giorgio Pianta, mira hacia Alemania. El DTM, el campeonato de turismos más duro del mundo."),
("locura", 0, "Y en 1993 cambian las reglas: seis cilindros, dos litros y medio, y casi todo lo demás, libre."),
("locura", 0, "Alfa lo hace todo nuevo. Carrocería de fibra de carbono. El motor, girado a lo largo. Tracción en las cuatro ruedas."),
("locura", 0, "Cuatrocientos veinte caballos, a más de once mil revoluciones. Y apenas mil cuarenta kilos."),
("locura", 0, "Por fuera, un 155. Por dentro, casi un Fórmula 1 con techo."),
("pilotos", 1, "Lo manejan dos italianos a los que la Fórmula 1 dejó ir. Nicola Larini, piloto de pruebas de Ferrari. Y Alessandro Nannini."),
("pilotos", 0, "Nannini ya había ganado un Gran Premio. Pero en octubre de 1990, su helicóptero se accidenta junto a su viñedo, y pierde el antebrazo derecho."),
("pilotos", 0, "Los médicos se lo reimplantan. La Fórmula 1 se le acaba, pero vuelve a correr. Con esa mano a medias."),
("zolder", 1, "Abril de 1993. Primera fecha, en Zolder, Bélgica. Llueve. Mercedes trae un ejército de 190. Alfa, cuatro coches."),
("zolder", 0, "Primera carrera: gana Larini. Segunda carrera: Larini, Danner y Nannini. Uno, dos y tres."),
("ring", 1, "Y llega junio. Nürburgring, el circuito largo. El mismo de Nuvolari. Más de veinte kilómetros entre árboles, donde los alemanes se saben cada curva."),
("ring", 0, "Larini nunca había corrido ahí. Gana la primera. Y gana la segunda."),
("ring", 0, "58 años después de Nuvolari, en el mismo lugar, otro Alfa rojo."),
("ring", 0, "Ese año, Larini gana diez de las veinte carreras. Y el título. Años después, contó que los alemanes bajaron las orejas, como el Coyote."),
("cajuela", 1, "En 1994, toca Inglaterra. Y aquí ganan con una trampa que no era trampa."),
("cajuela", 0, "Alfa vende una edición especial, el Silverstone. En la cajuela vienen unas piezas sueltas: sirven para levantar el alerón. Como el coche de la calle las trae, el de carreras las puede usar."),
("cajuela", 0, "Gabriele Tarquini gana las primeras cinco carreras. Los rivales explotan. El equipo de Ford hasta compra un 155, para usarlo como prueba."),
("cajuela", 0, "En Oulton Park les ordenan bajar los alerones. Alfa contesta a su manera: recoge todo, y se va."),
("cajuela", 0, "Luego regresan, con el alerón abajo. Y aun así, son campeones."),
("final", 1, "Mientras tanto, el DTM se vuelve una guerra de dinero. Solo la electrónica de un 155 llegó a costar unos novecientos millones de liras. En 1996 ya dan casi quinientos caballos."),
("final", 0, "Ese año, Nannini, el del brazo reimplantado, gana siete carreras. Cuatro seguidas."),
("final", 0, "Pero ya nadie puede pagarlo. Alfa y Opel se van, y el campeonato se muere."),
("cierre", 1, "El 155 de la calle desapareció sin mucho ruido, en 1998. El de carreras se fue con 38 victorias."),
("cierre", 0, "Los fans querían un Alfa de verdad. Lo tenían enfrente. Solo que estaba en la pista."),
("cierre", 0, "¿Tú qué dices: el 155 fue un Fiat disfrazado, o el último Alfa que le dio miedo a Alemania?")]
D = {"155": "ciento cincuenta y cinco", "de 190.": "de ciento noventa.", "1935": "mil novecientos treinta y cinco", "1990": "mil novecientos noventa", "1992": "mil novecientos noventa y dos", "1993": "mil novecientos noventa y tres", "1994": "mil novecientos noventa y cuatro", "1996": "mil novecientos noventa y seis", "1998": "mil novecientos noventa y ocho", "58 años": "Cincuenta y ocho años", "38 victorias": "treinta y ocho victorias", "Fórmula 1": "Fórmula uno",
 "Nürburgring": "Niurburgrin", "DTM": "de te eme", "GTA": "ge te a", "Giulia": "Yulia", "Giorgio": "Yoryo", "Auto Union": "Auto Unión", "Zolder": "Sólder", "Danner": "Dáner", "Silverstone": "Sílverston", "Oulton Park": "Óulton Park", "Tarquini": "Tarcuini", "Lancia": "Lancha", "Tempra": "Témpra", "Opel": "Ópel"}
T = []
for n, (c, t, x) in enumerate(G):
    q = dict(texto=x, cap=c, n=n); t and q.update(tema=True); d = x
    for a, b in D.items(): d = d.replace(a, b)
    if d != x: q["decir"] = d
    T.append(q)
json.dump(dict(titulo="Alfa Romeo 155 · El Fiat disfrazado", formato="horizontal", marca="Bespoke Icons", estado="borrador", tomas=T), open(B + "/alfa155-larga.json", "w"), ensure_ascii=False, indent=1); print(len(T), sum(len(x[2].split()) for x in G), "palabras")
