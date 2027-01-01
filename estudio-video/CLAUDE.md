# Estudio de videos de coches: lo que hay que saber antes de tocar algo

Videos de historia de coches: verticales 1080×1920 (Bespoke Icons) y horizontales 1920×1080 (Trifoglio Podcast).
Se habla en español de México, claro y corto. El detalle de cada programa está en `LEEME.md`; los créditos, en `RECURSOS.md`.
**Referencia de calidad:** el video largo del Giulia (`episodios/giulia-balance-*`). El que sigue es el Miura (`episodios/miura-*`).

## Quién hace qué
- **Nube:** guion, investigación, modelos, montaje y borradores.
- **Computadora con tarjeta:** render final a partir de un paquete `NOMBRE-render`. No cambia el montaje ni el estilo; si algo está mal, se avisa y se corrige en la nube.
- El render final arranca solo cuando la persona dueña del canal ya aprobó el borrador y ya está su voz.

## Hacer un render final en la computadora
1. Extraer el paquete en una carpeta corta fuera de OneDrive (por ejemplo `C:\renders\NOMBRE`). Ojo: «Extraer todo» suele crear una carpeta doble; la buena es la que tiene adentro `datos`, `modelos`, `cine` y `en_tu_compu.py`.
2. Entorno: Python 3.13 con `bpy==5.3.1 numpy opencv-python-headless imageio-ffmpeg`. `HACER RENDER.bat` busca el que ya existe (`Documents\garaje-render\.venv`) o lo crea.
3. `python en_tu_compu.py prueba`: dice la tarjeta (debe salir OPTIX), segundos por cuadro y horas totales. **Mirar** las imágenes de `prueba/`.
4. `python en_tu_compu.py todo` en segundo plano. Se puede cortar y repetir: salta los cuadros hechos. No borrar `datos/cuadros` ni `.venv`.
5. Los errores quedan en `registro.txt`. Una escena que «termina» en cero segundos falló.
6. Es una laptop: durante el render llegó a 88–89 °C y una vez se apagó sola. Conectada a la corriente, levantada de atrás, tapa abierta, sin suspensión. Entre escenas el programa espera si la tarjeta pasa de 84 °C.
7. Antes de entregar: ver una hoja de cuadros, buscar cuadros negros, congelados o silencios, y medir volumen (cerca de −16 LUFS, pico bajo −1 dB).

Calidad final: 64 muestras, `UMBRAL=.04`, reductor de ruido en la tarjeta. Nada de grano.

## Reglas de estilo (pedidas y ya aprobadas)
- **Sello del canal:** foto real ↔ 3D. La cámara 3D llega al encuadre exacto de la foto y ahí hay **corte directo**. Nunca se deforma un coche ni se funde estirándolo.
- Fotos y videos reales se usan tal cual: sin recortar gente, sin quitar marcas de agua.
- Los primeros segundos, solo imágenes reales.
- Balance entre 3D, fotos y película. Gustan mucho los extras: cilindros, piezas sueltas, dinamómetro, televisión de época, revista, proyector.
- Coches con medidas reales, colores de fábrica, pintura satinada: ni muy brillante ni de plástico. Mejor un modelo descargado bueno que uno hecho a mano.
- Nada de fondos vacíos. Lugar y coches de alrededor correctos para el año (en 1965 Lamborghini solo hacía 350/400 GT; el Espada es de 1968).
- Si algo de cerca se ve de plastilina (animales, caras), se cambia por una foto real.
- Una rueda en el aire solo cuando el coche va girando.
- Textos en pantalla: solo palabras que se dicen. Pausas entre temas y pregunta al final.
- Música: canción real con licencia libre y **sin voz**. La voz es la de la persona dueña del canal.
- Las citas deben ser reales, con su fuente. La revista lleva cabecera propia, no la de una revista de verdad.

## Cómo se arma un video largo
1. Guion y voz → `voces/NOMBRE.wav` y `.tramos.json` (inicio de cada palabra).
2. `episodios/NOMBRE/monta.py` escribe el montaje: cada toma empieza en `[línea, "palabra", ajuste]`. `escenas.py` escribe las escenas 3D.
3. `cine/largo.py MONTAJE CARPETA VOZ x --letras`, `node cine/letras_largo.mjs`, y `--audio`. Letras y pies van por número de toma: **si cambia el montaje se vuelven a hacer**.
4. `cine/largo_paquete.py MONTAJE VOZ MEZCLA PAGINAS MODELOS SALIDA` arma la carpeta que se renderiza sola.
5. `python en_tu_compu.py borrador` para revisar. Al cambiar una escena, borrar sus cuadros para que se repitan.

## Dónde está cada cosa
- `cine/epoca.py` dibuja una escena; `propias.py`, `miura.py`, `alfa155.py`, `fabrica.py`, `utileria.py` y `salon.py` son los sets. Un tipo de escena es una función con ese nombre visible desde `propias.py`.
- `cine/replica_prepara.py` y `cine/replica.py`: la foto recreada en 3D. Se saca la cámara de la foto (PnP con puntos del coche), se reparten las capas a su distancia y se pone el coche real.
- `cine/fabrica.py`: la fábrica de Sant'Agata medida sobre la foto de la línea de producción.
- `cine/alfa155.py`: pista con bosque o lluvia (`pista`), plataforma con mecánica a la vista, coche despiezado (`capas`), báscula, tacómetro, taller, podio, camión y cajuela. Sirve para cualquier video de carreras.
- Modelos: `modelos/yft.py` (GTA V), `modelos/kn5.py` (Assetto Corsa), `usdz_a_glb.py`; después un `preparar_*.py` deja frente a −Y, piso en z = 0, metros, material `body` y `rueda0`–`rueda3` aparte (−X adelante, −X atrás, +X adelante, +X atrás).

## Cuidados
- El repositorio es público: no subir modelos, voces, fotos descargadas ni videos.
- Nada de contraseñas o tokens en archivos ni en el chat. Si una página pide verificar que eres una persona, la descarga la hace la persona.
