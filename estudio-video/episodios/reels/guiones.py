"""Reels de un minuto que invitan a ver el video largo en YouTube. Cada uno cuenta lo más fuerte y corta antes del desenlace.   python episodios/reels/guiones.py"""
import json, os
B = os.path.dirname(os.path.abspath(__file__)) + "/.."; FIN = "El video completo está en YouTube. El link está en mi perfil."
G = {
"giulia": ("Alfa Romeo Giulia · reel", [
 "Este coche lo dibujó un soldado. En un cuartel, mientras hacía el servicio militar.",
 "Se llamaba Giorgetto Giugiaro. Y solo quería dinero para comprarse unos esquís.",
 "De esos dibujos nació el Alfa Romeo Giulia.",
 "*Luego, Autodelta le quita doscientos kilos, y lo manda a correr. Le ponen GTA.",
 "1966. Sebring, Florida. Enfrente tiene Mustangs, con motores del triple de tamaño.",
 "Y un día antes, lo vuelcan en la práctica. Ya no hay tiempo de arreglarlo.",
 "Así, todo abollado, sale a la pista. Cuatro horas, con un solo piloto.",
 "*¿Qué pasó? Te lo cuento completo.",
 "También, por qué levantaba una rueda en las curvas. Y cómo terminó en un asalto.",
 FIN]),
"miura": ("Lamborghini Miura · reel", [
 "Este coche se presentó sin motor. Y nadie se dio cuenta.",
 "Salón de Ginebra, 1966. El Lamborghini Miura es la estrella. Pero el cofre está cerrado con llave.",
 "Días antes, descubrieron que el motor no cabía. Así que rellenaron el hueco con peso.",
 "Los periodistas piden verlo. Y les dicen que no, uno por uno.",
 "*Lo empezaron tres muchachos, en sus ratos libres. Doce cilindros, atravesados, pegados a tu espalda.",
 "Era hermoso. Y peligroso. A más de doscientos cuarenta, se le levantaba la trompa. Y varios terminaron en llamas.",
 "*Aun así, todos querían uno. Hasta el sha de Irán, que recibió el suyo en secreto.",
 "Vino una revolución, y ese coche desapareció. Años después, lo compró un actor de Hollywood.",
 "¿Quién? Te lo cuento completo.",
 FIN]),
"155": ("Alfa Romeo 155 · reel", [
 "A este Alfa Romeo lo odiaron. Decían que era un Fiat disfrazado.",
 "Y algo tenía: el 155 compartía plataforma con el Fiat Tempra.",
 "*Entonces, Alfa lo hace todo nuevo, para correr. Fibra de carbono. Tracción en las cuatro ruedas. Y un V6 de más de once mil revoluciones.",
 "*En 1993 van a Alemania, a pelear contra Mercedes en su propia casa.",
 "Uno de sus pilotos, Alessandro Nannini, había perdido el antebrazo en un helicóptero. Se lo reimplantaron. Y volvió a correr.",
 "El otro, Nicola Larini, llega a Nürburgring. Más de veinte kilómetros entre árboles. Nunca había corrido ahí.",
 "*¿Qué pasó? Te lo cuento completo.",
 "También, una trampa que no era trampa. Y el día que Alfa recogió todo, y se fue.",
 FIN])}
D = {"155": "ciento cincuenta y cinco", "1966": "mil novecientos sesenta y seis", "1993": "mil novecientos noventa y tres", "Nürburgring": "Niurburgrin", "GTA": "ge te a", "V6": "ve seis", "Tempra": "Témpra", "Lamborghini": "Lamborguini", "link": "linc", "Giorgetto": "Yoryeto", "Giugiaro": "Yuyaro"}
for k, (ti, L) in G.items():
    T = []
    for n, x in enumerate(L):
        q = dict(texto=x.lstrip("*"), n=n); x[0] == "*" and q.update(tema=True); d = q["texto"]
        for a, b in D.items(): d = d.replace(a, b)
        d = d[0].upper() + d[1:]
        if d != q["texto"]: q["decir"] = d
        T.append(q)
    T[0]["tema"] = True; json.dump(dict(titulo=ti, formato="vertical", marca="Bespoke Icons", estado="borrador", tomas=T), open(f"{B}/reel-{k}.json", "w"), ensure_ascii=False, indent=1); print(k, sum(len(x.split()) for x in L), "palabras")
