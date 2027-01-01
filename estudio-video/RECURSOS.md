# Recursos: modelos 3D y fotos con licencia

Todo lo de esta lista permite uso comercial dando crédito. El crédito va en `creditosFotos` del episodio
(los modelos .glb de Sketchfab ya traen su crédito y salen solos en la descripción).
Se evitaron a propósito los modelos "NonCommercial" (NC): no sirven para una cuenta que monetiza.

## Modelos 3D (Sketchfab · CC BY · gratis)

Descarga: abre el enlace → **Download 3D Model** → formato **glTF (.glb)** → ponlo en `models/` con el nombre indicado.

| Coche | Enlace | Guardar como | Notas |
|---|---|---|---|
| Alfa Romeo Giulia GTA "scalino" (1967) | https://sketchfab.com/3d-models/4f9a2482b2d14300904488fc989cb686 | `models/alfa-gta.glb` | por tonielpro520. GTA con escalón |
| Alfa Romeo Giulia Sprint (coupé Bertone, 1965) | ya está: `models/alfa-giulia.glb` | — | por dagtholander. Carrocería del Sprint GT |
| Alfa Romeo Giulia (coupé Bertone) | https://sketchfab.com/3d-models/a121a52e78924c5f9037f4a41a4a8f6a | `models/alfa-giulia-2.glb` | por jpo1703. Alternativa, revisar calidad |
| Mercedes-Benz 300 SLR de carreras (1955) | https://sketchfab.com/3d-models/4f0a45e5381b45f3a1bf37dc88fc6d30 | `models/mercedes-300-slr.glb` | por dagtholander (mismo autor que el Alfa). Para Mille Miglia y Le Mans |
| Porsche 917 K Gulf | https://sketchfab.com/3d-models/abb07de409db42178e3df943dd009103 | `models/porsche-917k.glb` | por JUSTGAME |
| Porsche 917 | https://sketchfab.com/3d-models/dbd0d4db0a95463ca4e74a136420b87d | `models/porsche-917.glb` | por DRIVER-FIRE |
| Ferrari 250 GTO (1962) | https://sketchfab.com/3d-models/b12954e759df43e882a0136c1403a800 | `models/ferrari-250-gto.glb` | por Tyler_Dave |
| Ferrari 250 GTO (alternativa) | https://sketchfab.com/3d-models/23271422dd334530a506124c513ec5a9 | `models/ferrari-250-gto-2.glb` | por niev |

**No hay versión gratis con licencia comercial** de: Mercedes 300 SLR **Uhlenhaut Coupé**, Ferrari 250 GT SWB
**Breadvan** (solo existe el "Breadvan Hommage" moderno, NC), Porsche **917/20 Pink Pig**, Alfa **2600 Sprint**.
Opciones: comprarlos (CGTrader / Hum3D, ~20–110 USD) o contar esas historias con el modelo más cercano.

Se descartó el "Mercedes-Benz 300SLR (W196S)" de niev: trae la placa de un vendedor comercial (Hum3D), su licencia es dudosa.

## Fotos (Wikimedia Commons)

Abre la página, botón **Descargar**, y guárdala en `estudio-video/episodios/fotos/`.

| Foto | Licencia · autor | Página |
|---|---|---|
| GTA de carreras en Dijon (serie de 9 fotos, en acción) | CC BY-SA 3.0 · François de Dijon | https://commons.wikimedia.org/wiki/File:Alfa_Romeo_1600_GTA_Tour_Auto_2014_Circuit_de_Dijon-Prenois_01.jpg (cambia 01 por 02…09) |
| GTA FIA Competition Saloon by Autodelta | **CC0** (sin crédito obligatorio) · Calreyn88 | https://commons.wikimedia.org/wiki/File:1965_Alfa_Romeo_Giulia_Sprint_GTA_FIA_Competition_Saloon_by_Autodelta.jpg |
| GTA Corse 1965 | CC BY 2.0 · Dave Hamster | https://commons.wikimedia.org/wiki/File:1965_Alfa_Romeo_Giulia_1600_GTA_Corse.jpg |
| GTA en el Museo Alfa Romeo de Arese | CC BY-SA 4.0 · Zairon | https://commons.wikimedia.org/wiki/File:Arese_Museo_Storico_Alfa_Romeo_1965_Giulia_Sprint_GTA_1.jpg |
| GTA en Pau 2015 | CC BY-SA 4.0 · Handelsgeselschaft | https://commons.wikimedia.org/wiki/File:Alfa_Romeo_GTA,_Pau_2015.jpg |
| GTA 1300 Junior, Solitude Revival 2022 | CC BY-SA 4.0 · Alexander Migl | https://commons.wikimedia.org/wiki/File:Alfa_Romeo_GTA1300_Junior_(1968)_Solitude_Revival_2022_1X7A0304.jpg |
| GTA en el museo de Spa-Francorchamps | CC BY-SA 4.0 · Paul Hermans | https://commons.wikimedia.org/wiki/File:Alfa_Romeo_GTA_1965_Guilia_Sprint_Mus%C3%A9e_du_Circuit_de_Spa-Francorchamps_1-02-2024.jpg |
| Giulia Sprint GT 1964 (estudio) | **CC0** · Calreyn88 | https://commons.wikimedia.org/wiki/File:1964_Alfa_Romeo_Giulia_Sprint_GT.jpg |
| Giulia Sprint GT en Pau 2015 | CC BY-SA 4.0 · Handelsgeselschaft | https://commons.wikimedia.org/wiki/File:Alfa_Romeo_Giulia_Sprint_GT,_Pau_2015.jpg |
| Emblema "Giulia Sprint GT" | **CC0** · Corvettec6r | https://commons.wikimedia.org/wiki/File:Alfa_Romeo_Giulia_Sprint_GT_logo.JPG |

**La foto icónica del GTA en tres ruedas** (años 60) no es libre: son fotos de archivo con derechos
(de Alfa Romeo / fotógrafos de la época, se licencian por agencias como Getty o Motorsport Images).
Opciones: licenciarla, pedir permiso al Museo Alfa Romeo, o usar fotos libres de GTA en carreras históricas
(la serie de Dijon) y recrear el momento en 3D con la cámara "baja" de pista.

## Escenarios reales (Poly Haven · CC0)

`./escenarios.sh` baja a `escenarios/` las panorámicas del circuito, las calles, el hangar y el taller, y el asfalto. En el episodio:
`{"tipo": "lugar", "lugar": "palermo"}` (coche en el sitio) o `{"tipo": "pista", "fondo": "circuito-recta", "radio": 42, "tresRuedas": 0.13}` (en marcha).

## Fotos ya descargadas

Están en `episodios/fotos/`; autor, licencia y página de cada una en `fotosReales` de `episodios/alfa-giulia-gta.json`. El crédito sale solo.
Las de Wikimedia de la tabla de arriba no se han podido bajar desde aquí (límite de peticiones).

## Voz de narrador

`audio/voz_disenada.py` (Qwen3-TTS, Apache 2.0) y `audio/palabras.py` para sincronizar los subtítulos.

## Salpicaderas anchas (widebody)

`"ancho": {"frente": 0.085, "atras": 0.1}` en un coche del episodio abulta la carrocería alrededor de las ruedas y ensancha las llantas (metros por lado; `motor/ensanchar.js`).
Buscado el 24 dic 2026: no hay un GTAm clásico gratis y descargable en Sketchfab. El de V3D-TECH (GTAm 1750, 1970) es el correcto, pero no permite descarga.

## Volkswagen Passat 2005–2010 (coche principal del episodio Dieselgate)

`models/passat-b6.glb` sale del `.usdz` que mandó el dueño del canal, con `modelos/usdz_a_glb.py` y los ajustes de `modelos/passat-usdz.json`: "Volkswagen Passat B6" de シRuletăシ (romanian_guy_0069, Sketchfab, CC BY 4.0, https://sketchfab.com/3d-models/volkswagen-passat-b6-cb580bb6cc0f4622b6c481078546b957).

**Atajo para modelos nuevos:** desde el celular, en Sketchfab, bajar el formato USDZ (~5 MB) y mandarlo al chat; `usdz_a_glb.py` lo deja listo.

## Coches de Giugiaro (episodio del escalino)

- `golf-mk1.glb`: "1974 Volkswagen Golf Mk1 (LP)" de KrStolorz (Sketchfab, licencia Sketchfab Standard). No se sube al repositorio, que es público: se genera del USDZ con `modelos/usdz_a_glb.py` y `modelos/golf-usdz.json`.
- `delorean.glb`: "1981 DMC DeLorean" de Ddiaz Design (Sketchfab, CC BY-NC-SA 4.0: no permite uso comercial, https://sketchfab.com/3d-models/1981-dmc-delorean-e5fdfab39dd648d78a9f5614d6833a4f). Sale de `modelos/preparar_delorean.py`.

## Volkswagen Jetta Mk5 (coches del fondo en Dieselgate)

`models/jetta-tdi.glb` y `-cerca.glb` salen de `modelos/pulir_jetta.py`: "Volkswagen jetta 2.0 TDI" de giuffridamassimino (Sketchfab, CC BY 4.0), sin las líneas de malla ni piezas dobles y con materiales reales. `models/jetta-mk5-lejos.glb` (solo los coches del fondo) sale de `modelos/detallar_jetta.py`: carrocería "2006 volkswagen Jetta MK5" de Plate Models (CC BY 4.0,
https://sketchfab.com/3d-models/2006-volkswagen-jetta-mk5-8258b891284346b78b626750f33a0fe1) y rin "Volkswagen wheel rim" de Yannick Deharo (CC BY-SA 4.0,
https://sketchfab.com/3d-models/volkswagen-wheel-rim-high-poly-b467071317064309a84d1cf763ece788; pide que le avisen si se usa). El archivo combinado se comparte como CC BY-SA 4.0.
Líneas de puertas, manijas, llantas, interior y medidas entre ejes son nuestras.

## Música del Scalino

"Octopussy" de Juanitos (disco Exotica, CC BY 2.0, http://freemusicarchive.org/music/Juanitos/Exotica/), desde el segundo 75, tramo sin voz. El mp3 no se sube; va en `salida/musica/`.

## Música de Dieselgate

"Hallon" de Christian Bjoerklund (disco Skapmat, CC BY-NC-SA 3.0: no permite uso comercial, http://freemusicarchive.org/music/Christian_Bjoerklund/Skapmat/), desde el segundo 50. El mp3 no se sube.

## Lancia Stratos Zero

`models/stratos-zero.glb`: "Lancia Stratos Zero 1970 | www.vecarz.com" de vecarz (Sketchfab heynic, CC BY 4.0, https://sketchfab.com/3d-models/lancia-stratos-zero-1970-wwwvecarzcom-ad38fbb8da8943ec92d9cf7861e4e47e). Sale de `modelos/preparar_stratos_zero.py`.

Coches que acompañan (de Sketchfab vía Objaverse, preparados con `modelos/ajustar_glb.py` y `modelos/ajustes/*.json`; identificador de Sketchfab entre paréntesis):

- `lancia-fulvia-rally.glb`: "Lancia Fulvia rallye" de fastolfe (CC BY-NC 4.0: no permite uso comercial, 5f02ef9e0daf481aba8c8b51216c0a6b), sin piso ni logos.
- `lancia-stratos-rally.glb`: "Lancia Stratos HF - Rally - Alitalia Livery" de JamesSlater (CC BY 4.0, 76dfbe905346419d817fa03d1e46e547).
- `lamborghini-miura.glb`: "Lamborghini Miura" de jpo1703 (CC BY 4.0, b66505649b6944bba4e5b4f04d748eb7), con materiales nuestros.
- `lamborghini-countach-lp400.glb`: "Lamborghini Countach LP400" de chrisaelus (CC BY 4.0, cef185a8cd654827b5831f8cbff04ae2).

Música: "80s" de David Szesztay (disco Cinematic Indie, CC BY-NC 3.0: no permite uso comercial, http://freemusicarchive.org/music/David_Szesztay/Cinematic_Indie/), desde el segundo 30. Opción B: "Warmer" de Andy G. Cohen (disco MUL / DIV, CC BY 4.0, http://freemusicarchive.org/music/Andy_G_Cohen/MUL__DIV_1198/). Los mp3 no se suben.

## Garajes (que-garaje)

Se dibuja con `cine/garaje.py` + `cine/garaje.json`; los .glb no se suben (Objaverse, `allenai/objaverse` en Hugging Face, por identificador de Sketchfab). Giulia y Countach: ver arriba.

- "FREE Lancia Delta HF Integrale evo 2" de begemot.988888 (CC Attribution), https://sketchfab.com/3d-models/85614131e0dc4613a948472aaa935fc7
- "Mercedes-Benz 300 SL Gullwing" de Lexyc16 (CC Attribution), https://sketchfab.com/3d-models/505241c829c540a4921533000736904e
- "FREE 1975 Porsche 911 (930) Turbo" de lionsharp (CC Attribution), https://sketchfab.com/3d-models/8568d9d14a994b9cae59499f0dbed21e
- "BMW M3 Coupe (E30) 1986" de Lexyc16 (CC Attribution-NonCommercial), https://sketchfab.com/3d-models/8fa21fe97a6042a2a09e0b09fd546b91
- "Nissan Fairlady Z S30(240Z) 1978" de Lexyc16 (CC Attribution-NonCommercial), https://sketchfab.com/3d-models/0d9286ebb8cc426e993e1d398b874a34
- "Honda NSX 1990" de Lexyc16 (CC Attribution), https://sketchfab.com/3d-models/1cc15628a00a4739a6b6c01128927c8d
- "Nissan Skyline R34 GT-R" de Lexyc16 (CC Attribution), https://sketchfab.com/3d-models/ff8fb2251dfa4bb9979e7022c5a6666c

Música: "En Croisière" de Juanitos (disco Exotica, CC BY 2.0), desde el segundo 4.

## Garajes "exótico, finde y diario" (`cine/garaje-tres-autos.json`)

Garajes 1 y 2: modelos .usdz de Sketchfab que pasó el dueño del proyecto (Aventador Roadster de vecarz, Lotus Elise, Audi RS3 2023, Ferrari 296 Speciale, Jaguar XKR-S 2009, Audi RS4 2008); no se suben, y falta anotar autor y licencia de cada uno. Se limpian con `modelos/usdz_a_glb.py`.

Garaje 3 (Objaverse, CC Attribution): "Mclaren 720s" de AndrewDeltoro (ac20678eb5fc451a98de7ae6b42e66c7), "Porche 718 Cayman GT4 (Unrigged)" de TorresVisuals (7fed4bf5dedb4cc9bdef5f487a455abe) y "BMW M2" de manuelcontento (394feedd0a0742c595917c7b0f6edcad).

## Giulia, versión historia (salón de 1963 y transiciones a foto real)
Modelos (Sketchfab vía Objaverse, CC BY 4.0; los .glb no se suben):
- (Ya no se usa: trompa, faros y escudo desproporcionados frente a las fotos) "Alfa Romeo Giulia - 1965" de Márcio Meireles, https://sketchfab.com/3d-models/alfa-romeo-giulia-1965-ee5f8e442fc443b284d35c917671d144
- "Mini Cooper S" de kowalski_30, https://sketchfab.com/3d-models/mini-cooper-s-f4eaecb588254bfabf295fedfdf01775
- "Fiat 500" de Francesco Coldesina (topfrank2013), https://sketchfab.com/3d-models/fiat-500-4606659ff31142e3b8080f995514452f
Fotos y video reales (derechos de sus dueños): GTA frente a Autodelta c. 1967 y GTA n.º 26 de John French en Lakeside, 18 abr 1971 (ambas publicadas en primotipo.com); video "Mini Vs. Alfa GTA Track Battle At Goodwood" (archive.org).
Relleno de fondos: LaMa (Carve/LaMa-ONNX, Apache 2.0). Letrero: Josefin Sans (OFL).
El Giulia de todas las tomas es el GTA de siempre corregido con cine/proporcion.py: venía 4.7 % largo (2.46 m entre ejes; el real mide 2.35).

## Modelos y música del video largo del Giulia
| Recurso | Autor | Licencia |
|---|---|---|
| Ford Mustang 1965 (corregido en `modelos/preparar_epoca.py`) | David_Holiday, Sketchfab | CC BY |
| Alfa Romeo Giulia sedán «Rusted alfa romeo old car» (restaurado) | mimekiru, Sketchfab | CC BY |
| Cámara de cine Eumig C16R | n.tendetnik, Sketchfab | CC BY |
| Mini | kowalski_30, Sketchfab | CC BY |
| Fiat 500 | Francesco Coldesina, Sketchfab | CC BY |
| «Octopussy» y «Strange Italian Song» | Juanitos | libre con crédito |
| «Latche Swing» | Hungaria | libre con crédito |

Lo demás (esquís, motor, báscula, radio, eje con slittone, aeródromo, costa, peralte, fábrica) está modelado en `cine/propias.py`.

## Video largo del Miura
| Recurso | Autor / fuente | Licencia |
|---|---|---|
| Lamborghini Miura P400 (preparado con `modelos/yft.py` y `modelos/preparar_miura_real.py`) | «1967 Lamborghini Miura P400», modelo de Forza / Turn 10, piezas de adi_armstrong, gta5-mods.com | derechos de sus dueños; no se sube |
| Lamborghini Miura SV | «Lamborghini Miura P400 SV '72», modelo de Assetto Corsa convertido por adi_armstrong, gta5-mods.com | derechos de sus dueños; no se sube |
| Lamborghini Espada 400 GT (1973) | ResNonVerba, gta5-mods.com | derechos de sus dueños; no se sube |
| Lamborghini 400 GT (`modelos/kn5.py`, `modelos/preparar_400gt.py`) | VelosModsWorkshop, assettoworld.com | derechos de sus dueños; no se sube |
| Toros de Miura en la finca y dibujo de Jocinero (1862, Biblioteca Nacional de España) | ganaderiamiura.com | derechos de sus dueños |
| Miura Jota y SVJ | hechos por nosotros sobre el SV (`modelos/preparar_jota.py`): no hay modelo descargable | — |
| Lamborghini Countach LP400 (1974) | mod de BeamNG.drive «Countach», beamng.com/threads/90377 (LP400 acreditado a John Tanner y otros); preparado con `modelos/beam.py` y `modelos/preparar_countach.py` | derechos de sus dueños |
| Fotos del Jota original y de los SVJ | supercarnostalgia.com; la del SVJ del sha en la calle, Autogespot | derechos de sus dueños |
| «Panama», Van Halen (video oficial) y arranque de «The Italian Job» | copias en Dailymotion (x2bomcv, x3flf90) | derechos de Warner y Paramount; posible reclamo automático |
| Personas (cuerpos, trajes, vestidos, sombreros, pelo) | MakeHuman / MPFB 2 y toigo, aethelraed (`modelos/preparar_gente.py`) | CC0 |
| «Bossa Antigua», «Dances and Dames», «Samba Isobel», «Spy Glass», «Faster Does It», «Lobby Time» | Kevin MacLeod (incompetech.com) | CC BY 4.0, con crédito |

Mustang, sedán, Mini y cámara: los mismos del Giulia. V12, chasis, salones, casino, Alpes, chalet, palacio y dehesa: modelados en `cine/miura.py`.
Fotos y videos reales (derechos de sus dueños; no se suben): Lamborghini / Polo Storico, Archivio Bertone vía Domus, Classic & Sports Car, FIA, Silodrome, groundspeed.gr, Motor1, Carrozzieri Italiani; tráiler de «The Italian Job» (Paramount, 1969); «Drive Experience» de Davide Cironi (se conserva su marca); entrevista de 60 Minutes al sha (CBS, 1976), estos tres vía archive.org.

Réplicas (`cine/replica_prepara.py` + `cine/replica.py`): el 3D copia la cámara de una foto real y termina en el mismo encuadre; luego corte directo a la foto intacta. Las personas y el lugar salen de la propia foto, sin alterarlos.

## Video largo del Alfa Romeo 155
| Recurso | Autor / fuente | Licencia |
|---|---|---|
| Alfa Romeo 155 Q4 (1992) | OhiOcinu, modelo de Forza Motorsport 7 | derechos de sus dueños; no se sube |
| Alfa Romeo 155 V6 TI DTM (1993) | locotomb, Assetto Corsa | derechos de sus dueños; no se sube |
| Lancia Delta Integrale | Wanted188 | derechos de sus dueños; no se sube |
| Mercedes-Benz 190 E Evo II | 00AbOlFaZl00, modelo de Forza Horizon 4; los dibujos de carreras son nuestros | derechos de sus dueños; no se sube |
| Fiat Tempra | mod de GTA V, gta5-mods.com | derechos de sus dueños; no se sube |
| «Funkorama», «Hot Swing», «Rollin at 5», «Getting it Done», «Shades of Spring», «Raving Energy», «Dirt Rhodes», «Spy Glass» | Kevin MacLeod (incompetech.com) | CC BY 4.0, con crédito |

Fotos y videos reales (derechos de sus dueños; no se suben): Alfa Romeo, Stellantis Heritage, Quotidiano Motori, AlVolante, ClubAlfa, PistonHeads, Top Gear, Autosprint; anuncios de época del 155 y del Delta, resumen del DTM 1993, BTCC 1994, Norisring 1996, «Drive Experience» de Davide Cironi (copias en Dailymotion).
Pistas, talleres, báscula, tacómetro, V6, carrocería de carbono, cajuela del Silverstone, camión y podio: modelados en `cine/alfa155.py`. Réplicas: foto de prensa de 1992, prototipo del DTM y Larini en 1993.
