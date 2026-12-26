#!/bin/bash
# De guion a video listo para publicar, con la voz de la serie:   ./episodio.sh episodios/X.json
# Pide: vox/ (VoxCPM2, ver audio/narrador.py), faster-whisper en python3, ffmpeg. Si algo ya está hecho, no lo repite.
set -e; cd "$(dirname "$0")"; EP=$1; N=$(basename "$EP" .json); V=voces/$N-v1; F=salida/bloques-$N; VOX=${VOX:-vox/bin/python}
[ -f escenarios/plaza.jpg ] || ./escenarios.sh
$VOX audio/narrador.py grabar "$EP" "$V"
[ -f "$V.wav" ] || { python3 audio/narrador.py revisar "$EP" "$V"; python3 audio/narrador.py armar "$EP" "$V" "$V.wav" --tempo 1.0 --ritmo 172 --tema 1.1 --frase 0.5; }
node render.mjs "$EP" --voz "$V.wav" --solo-guion && python3 audio/banda_ep.py "$EP"
node render.mjs "$EP" --voz "$V.wav" --musica "salida/$N-banda.wav" --seguir "$F" --hilos "${HILOS:-3}"
ffmpeg -v error -y -i "salida/$N-vertical.mp4" -c:v libx264 -preset medium -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -af "alimiter=limit=0.8:level=false:attack=2:release=60" -ar 48000 -c:a aac -b:a 192k -movflags +faststart "salida/$N-final.mp4"
./revisar.sh "salida/$N-final.mp4"
