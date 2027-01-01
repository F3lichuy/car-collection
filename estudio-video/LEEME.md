# Estudio de video · Bespoke Icons

Videos 3D de historias de coches, al estilo de los Reels de estudio blanco con piso espejo:
el coche girando, tomas en pista, datos animados y subtítulos palabra por palabra.
Cada episodio es **un archivo JSON con el guion**. El sistema lo convierte en video vertical
(Reels / TikTok) u horizontal (YouTube) sin tocar código.

## De un jalón (con la voz de la serie)

`./episodio.sh episodios/mi-episodio.json` graba la voz (narrador A2), la revisa contra el guion, sincroniza palabra por palabra,
hace la música, dibuja el video, lo comprime y lo revisa. Si se corta, vuelve a correrlo: sigue donde iba.

- En cada toma, `texto` es lo que sale en pantalla y `decir` (opcional) cómo se pronuncia: `"2600"` → `"dos mil seiscientos"`.
- Fotos y segundos planos se anclan a palabras de la voz: `"en": ["2600", "Esta"]`, `"luego": {"en": "cómo", ...}`.
- `"banda": {"carreras": 14, "calma": 25}`: en qué toma sube y en cuál baja la música.
- Escribe frases corridas: un punto a media idea se oye como pausa.

- Gráficos sobre la toma, anclados a palabras: `"chequeo": {"titulo", "filas": [{"t", "en"}], "fin": {"t", "en"}}` y `"comparativa": {"titulo", "filas": [{"t", "valor", "v", "en", "destacar"}]}`.

### El gancho (los primeros 3 segundos)

Abre con una **contradicción o situación concreta**, no con el año ni la marca ("Este coche sabía cuándo lo estaban examinando").
En la cuenta de referencia, los que abren con situación juntan 13 mil–152 mil likes; los de "En 2008, la marca…", entre 400 y 1,100
(muestra chica: es una pista, no una regla). Después: 1) la pregunta que deja abierta, 2) contexto corto, 3) una segunda pregunta a media historia
("¿Y quién lo descubrió?"), 4) la respuesta, 5) remate que regrese al inicio y una pregunta para comentar.

## Lugares

`"tipo": "lugar"` con `lugar`: **fotos reales** palermo, plaza, roma, liguria, venecia, colonia, california, estacionamiento, estadio, patio,
laboratorio, taller, hangar, circuito-*; **sets en 3D** (`motor/sets.js`) rodillos, terreno, fabrica60, carreras60.
`"tipo": "pista"` con `fondo`: circuito-* (carreras) o carretera-seca / carretera-campo (coche de calle, camino de dos carriles).

## Cómo se hace un episodio

1. **Consigue el modelo 3D** (`.glb`) y ponlo en `models/` del repo.
   Sketchfab tiene muchos coches con licencia CC BY (permite uso comercial dando crédito).
   El crédito sale solo en `salida/<episodio>-descripcion.txt`.
2. **Copia `episodios/plantilla.json`** y escribe la historia: una toma por idea, con su `texto` (lo que dirá la voz).
3. **Revisa el encuadre** sin esperar el render completo:
   ```
   node render.mjs episodios/mi-episodio.json --miniaturas
   ```
   Te deja una sola imagen con un cuadro de cada toma.
4. **Graba tu voz** leyendo `salida/<episodio>-guion.txt`. Deja **~1 segundo de silencio entre toma y toma**.
5. **Render final con tu voz y música**:
   ```
   node render.mjs episodios/mi-episodio.json --voz voz.m4a --musica musica.mp3
   node render.mjs episodios/mi-episodio.json --voz voz.m4a --formato horizontal
   ```
   El sistema detecta las pausas de tu grabación, ajusta la duración de cada toma a lo que hablaste
   y sincroniza los subtítulos. Si las partes no coinciden con las tomas, te dice cuál sobra o falta.

Sin `--voz`, las tomas duran lo que tardaría en leerse el texto (`palabrasPorSegundo`) y el video sale mudo.

## Opciones

| Opción | Qué hace |
|---|---|
| `--formato horizontal` | 1920×1080 para YouTube (por defecto: vertical 1080×1920) |
| `--miniaturas` | una imagen con todas las tomas, en segundos |
| `--borrador` | mitad de tamaño y 15 fps: para revisar movimiento rápido |
| `--toma 5` | renderiza solo la toma 5 |
| `--voz archivo` | tu voz en off; acomoda tiempos y subtítulos |
| `--musica archivo` | música de fondo; baja sola bajo la voz y se desvanece al final |
| `--silencio 0.55` | pausa mínima (s) que separa una toma de otra en la voz |
| `--hilos 3` | navegadores en paralelo (más rápido si la máquina tiene núcleos) |
| `--solo-guion` | solo escribe guion, `.srt` y descripción |

Todo sale en `salida/`: el `.mp4`, el guion para leer, los subtítulos `.srt` y la descripción con créditos.

## Estilos

En el episodio, `"tema"` elige el look:

- `"taller"` (el de Bespoke Icons): estudio oscuro de carrocero con franjas de luz que dibujan la pintura,
  piso negro brillante, títulos en serif con *palabras en itálica de color* (`"titulo": "300 SLR | *Uhlenhaut*"`,
  `|` = salto de línea), etiquetas en mono, subtítulos por frase con la palabra actual en color, grano de película.
  `"acento"` cambia el color (uno por coche: dorado, azul plata, rosa...).
- sin `tema`: el estudio blanco del primer Reel.

## Tipos de toma

| `tipo` | Qué muestra | Campos propios |
|---|---|---|
| `estudio` | coche en estudio blanco con reflejo | `camara`: revelar (se encienden las luces), rodando (el coche entra rodando), orbita, giro360, acercamiento, alejamiento, descenso, barrido (pasada baja por el costado), frente, trasera, lateral, cenital, faros, detalle (`punto`: frente, trasera, rueda, perfil). Ajustes: `angulo`, `giro`, `distancia`, `altura` |
| `pista` | coche rodando, ruedas girando | `cielo`: dia, atardecer, nublado, noche · `velocidad` (km/h) · `camara`: persecucion, lateral, frontal, baja, rasante, aerea, dron, helicoptero, paso, giro |
| `comparar` | dos coches lado a lado | `coches`: [id, id] · `etiquetas`: [{arriba, valor, destacar}] |
| `dato` | número grande animado | `valor`, `unidad`, `etiqueta`, `barras` opcionales |
| `velocimetro` | aguja que sube | `valor`, `maximo`, `unidad` |
| `produccion` | cuadrícula de coches que se llena | `cantidad` + `etiqueta`, o `grupos`; `porIcono` |
| `foto` | foto real enmarcada con zoom lento | `foto` (ruta desde el episodio), `pie`, `proporcion` |
| `cierre` | marca y lema sobre el coche | `marca`, `lema` |
| `boceto` | el coche dibujado en líneas sobre papel de plano, trazándose | `plano` (texto de la esquina), `coche` |
| `valor` | gráfica de precio en el tiempo | `puntos`: [[año, valor]], `prefijo`, `sufijo`, `etiqueta`, `nota` |
| `capitulo` | número grande y título de capítulo (frena el ritmo: úsalo poco) | `numero`, `titulo`, `subtitulo` |
| `cronologia` | línea de tiempo que se va llenando | `eventos`: [{año, texto, destacar}] |
| `tablero` | tabla de resultados tipo torre de tiempos | `encabezado`, `filas`: [[pos, nombre, detalle]], `destacar` (índice) |
| `cita` | frase célebre en grande | `cita`, `autor`, `rol` (solo citas reales y verificadas) |

En cualquier toma: `titulo`, `subtitulo`, `texto` (voz y subtítulos), `duracion` (mínima), `coche` (id),
`entrada`/`salida` ("blanco" o "negro" para fundidos), `ficha` ({titulo, filas: [[dato, valor]]}), `sinSubtitulos`.
En `foto`: `"filtro": "archivo"` la pasa a blanco y negro con tono de película.

En el episodio: `coches` (cada uno con `modelo`, `largo` en metros, `color` opcional, `girar` en grados si el modelo
viene al revés, `llantas` si no detecta las ruedas), `subtitulos` ("palabra" o "frase"; por defecto palabra en
vertical y frase en horizontal), `estudio.fondo`, `estudio.reflejo` (0 a 1).

## Instalar en otra computadora

```
cd estudio-video
npm install
npx playwright install chromium
```
Necesita Node 18+ y `ffmpeg` en el PATH.

## Episodios listos (faltan los modelos 3D)

| Guion | Modelo que hay que poner en `models/` |
|---|---|
| `mercedes-300-slr-uhlenhaut.json` | `mercedes-300-slr-coupe.glb` |
| `alfa-giulia-gta.json` | ya está (`alfa-giulia.glb`) |
| `ferrari-250-breadvan.json` | `ferrari-250-breadvan.glb` |
| `porsche-917-20-pink-pig.json` | `porsche-917-20.glb` |

`node render.mjs episodios/<guion>.json --solo-guion` escribe el guion para grabar aunque falte el modelo.

## Notas

- Verifica cifras y fechas antes de publicar: el guion de ejemplo está escrito de memoria.
- Fotos: solo propias, de prensa del fabricante o con licencia libre, con su crédito en `creditosFotos`.
- Los modelos `.glb` comprimidos (meshopt o draco) funcionan tal cual.

## Cómo escribir el guion (lo que funciona en Bespoke Icons)

- Una sola idea por video, y que sea del diseño o del coche. Si un dato no la empuja, se quita.
- 200–250 palabras, 90 s más o menos. Cinco o seis temas cortos.
- Abre señalando algo que se ve en pantalla y vuelve a eso al final, con una pregunta fácil de contestar.
- Marca cada cambio de tema con `"tema": true`: el narrador deja ahí una pausa larga.

## Objetos 3D que cuentan la historia (`motor/objetos.js`)

- `"equipo": "medidor"` en una toma de `lugar` o `pista`: equipo portátil de emisiones conectado al escape.
- `"lugar": "computadora"` + `"sinCoche": true`: computadora del motor abierta.
- `"lugar": "mesaDibujo"` + `"sinCoche": true`: plano a lápiz del coche del episodio (sale de su propio modelo).
- `"lugar": "taller3d"`, `"rodillos"`, `"carreras60"`, `"fabrica60"`, `"suburbio"`, `"terreno"`: escenarios completos en 3D (`motor/sets.js`).

Regla: un objeto entra solo si la frase lo menciona. Y si la cámara gira en interiores, se usa un escenario 3D, no una foto de 360°.
Los fondos de foto necesitan su borde de piso marcado en `PISO` (`motor/lugares.js`).

## Estilo caricatura (`motor/caricatura.js`)

`"estilo": "caricatura"` en el episodio: colores planos en tres tonos, contorno negro, cristales con franjas de luz, sin reflejos y subtítulos gruesos. Sirve con todos los coches y escenarios que ya hay.

- Color de la carrocería en dibujo: `"colorDibujo": "#e4631b"` en el coche.
- Si el modelo usa el mismo vidrio en faros y ventanas: `"farosVidrio": 0.4` en el coche pinta claros los faros.
- `"emblema": {"uv": [u0, v0, u1, v1]}` en el coche recorta el logo de la textura del modelo y lo pone delante de la parrilla (cuando el original queda tapado).
- Tomas de estudio: `"cartel": "azul|verde|rojo|noche|crema|naranja|morado|turquesa"` y `"letrero": "MIURA"` (nombre gigante detrás del coche).
- Lugares dibujados: `"calle"` (Turín), `"telefono"`; en `pista`, circuito con árboles o `"fondo": "campo"` (carretera con cipreses). `"anios"` sale con trofeos.
- Pista `"fondo": "desierto"` (carretera de Estados Unidos con mesas y saguaros) y lugar `"silverdome"` (estadio abandonado). `"cocheFila"` acepta una lista de coches.
- `"humo": true` en la toma: nubes de humo saliendo del escape. `"calaveras": "material"` pinta rojas las luces traseras y `"placas": {"texto": "TDI 09", "frente": 0.465, "atras": 0.745}` pone placas.
- Los lugares de foto se pintan antes con `modelos/pintar_fondos.py plaza liguria` (quedan en `escenarios/caricatura/`).
- `node render.mjs episodios/X.json --fijo 3.2,41` saca cuadros sueltos a tamaño real.

## Escenarios del Stratos Zero (`motor/sets_zero.js`)

`"lugar": "porton"` (entrada de fábrica con barrera a 1.02 m, en z = 5.6), `"callejon"` (noche, piso mojado) y `"comedor"` (mesa de 75 cm y línea a 84.6 cm).
`"mueve": "avanza"` con `"tramo": [desde, hasta]` cruza el cuadro a velocidad pareja; `"mira"` / `"miraA"` fijan hacia dónde ve la cámara.
Piezas que abren: en el coche `"abre": {"material": "parabrisas"}` y en la toma `"abre": [0, 58]` (grados), `"abreEn"` y `"abreDura"` (segundos).
`modelos/ajustar_glb.py` limpia un .glb descargado (quita piezas, renombra y cambia materiales) sin abrir Blender.

## Medidas reales de los coches

Cada coche se ajusta a sus medidas de fábrica: en `coches` pon `"largo"`, `"ancho_real"` (carrocería, sin espejos) y `"alto_real"` (techo al centro, sin barras ni antena), en metros. El render escribe cuánto medía el modelo y cuánto lo corrigió, y avisa si pasa de 15 %. Las ruedas se mantienen redondas. Con puertas o cofre abiertos se usa `"ajuste": [ancho, alto]`. Para comparar tamaños en una misma toma, aleja la cámara y cierra el lente (`"distancia": 2.3, "zoom": 2.05`): de cerca, el coche de enfrente se ve más grande de lo que es.

| Coche | Largo | Ancho | Alto |
|---|---|---|---|
| Alfa Romeo Giulia Sprint GT (1963) | 4.080 | 1.580 | 1.315 |
| Volkswagen Golf (1974) | 3.705 | 1.610 | 1.410 |
| DMC DeLorean (1981) | 4.267 | 1.881 (modelo) | 1.140 |
| Volkswagen Passat B6 Variant | 4.774 | 1.820 | 1.517 con barras (1.48 techo) |
| Lancia Stratos Zero (1970) | 3.58 | 1.84 | 0.84 |

## Versión cine (Blender / Cycles)

Las mismas tomas del episodio, dibujadas con luz real. El episodio lleva `"cine": true` (ver `episodios/*-cine.json`).

1. `node render.mjs episodios/EP.json --voz VOZ.wav --fps 48 --exportar C/EP` — poses de cámara y piezas 3D (el doble de cuadros, para el barrido).
2. `node render.mjs episodios/EP.json --voz VOZ.wav --fps 24 --capas C/EP/capas` — letreros y subtítulos transparentes.
3. `python cine/cine.py C/EP C/EP/cuadros --plan --ancho 640 --muestras 10` — render (Python con `bpy`). Se puede cortar y repetir: salta los cuadros ya hechos. Son horas en CPU.
4. `python cine/acabado.py C/EP AUDIO salida/EP.mp4` (AUDIO: la mezcla completa de voz y música, por ejemplo el `-vertical.mp4` de la versión normal; `-banda.wav` no trae la voz) — cuadros intermedios, color, halo, grano y letreros (necesita `opencv-python-headless`).

- La pintura satinada está en `pintura()` de `cine/cine.py` (rugosidad y laca). El foro oscuro está en `foro()`.
- `cine/plan.py` decide qué cuadros se renderizan: todos con velocidad, uno de cada dos en movimientos lentos.
- `cine/lugares.json` sale de `motor/lugares.js`: `node cine/lugares.mjs > cine/lugares.json`.
- No usar el prefiltro rápido del reductor de ruido: deja granitos en los cristales.

## Garajes para votar (cine/garaje.py)

Tres cocheras de tres pisos; los coches, colores y muros están en `cine/garaje.json` y el guion en `episodios/que-garaje.json`.

1. `audio/narrador.py grabar` y `armar` (voz 1) → `voces/que-garaje.wav`
2. `python3 cine/garaje_guion.py episodios/que-garaje.json voces/que-garaje.wav.tramos.json CARPETA` (cámara, luces y cortinas al ritmo de la voz)
3. `python cine/garaje.py CARPETA/cuadros --modelos DIR --camino CARPETA/camino.json --ancho 640 --muestras 10` (reanudable) y `node cine/garaje_letras.mjs CARPETA`
4. `python3 cine/garaje_sonido.py CARPETA voz.wav cancion.mp3 SEGUNDO mezcla.wav` y `python cine/acabado.py CARPETA mezcla.wav SALIDA.mp4`

**Máxima calidad (con tarjeta gráfica):** `cine/en_tu_compu.py` dibuja todos los cuadros con `--pro --gpu` y 256 muestras.

**Calidad:** `--ancho 640 --muestras 10` es solo para probar (al ampliarlo se ve grano). El final va con `--ancho 1080 --muestras 16 --jpg` y `acabado.py --grano 0`; en CPU son unos 75 s por cuadro.

Imágenes para carrusel: `python cine/garaje.py SALIDA --modelos DIR --solo 0 --foto torre0 --ancho 1080 --muestras 40`.

### Garajes en caricatura (`cine/dibujo.py`)

Los mismos garajes y el mismo camino, dibujados: `cine/garaje.py ... --ancho 1080 --caricatura` (con `--parte 0/3`, `1/3` y `2/3` corren tres procesos a la vez; unos 7 s por cuadro en total). El armado es `cine/acabado.py CARPETA AUDIO SALIDA --caricatura`: sin grano ni color de película, y los barridos se difuminan ahí. Voz, música y letreros no cambian.

## Pendiente: del 3D a la foto real (videos de historia)

Idea del dueño del canal para el Giulia, después de los garajes: la toma 3D termina en un cuadro idéntico a una foto (o video) de época y se funde con ella.

- Candidatas: la presentación en Arese (9 de septiembre de 1963) y el Salón de Fráncfort de ese mes (ahí debutó, no en Ginebra); un Giulia GTA en curva con la rueda de adentro en el aire; video de carreras de los sesenta.
- Cámara: marcar de 8 a 12 puntos del coche en la foto (centros de rueda, faros, esquinas de cristales), sacar la cámara con `cv2.solvePnP` sobre los mismos puntos del modelo y recrear alrededor el piso, el fondo y la luz.
- Fundido: llegar a ese cuadro ya con el blanco y negro, el grano y el contraste de la foto; corregir lo que no case con flujo óptico y fundir en 6 a 10 cuadros.

## Reels de un minuto que mandan al video largo (`episodios/reels/`)
`guiones.py` escribe los guiones, `monta.py CARPETA` convierte a vertical las escenas del video largo (misma cámara, otro lente) y arma el montaje de `tomas.py`. `cine/largo.py` toma el tamaño de `"lienzo": [1080, 1920]`. En tomas con fondo muy rápido, usar `v=2` y dibujar un cuadro sí y uno no: el flujo óptico embarra los árboles.
