#!/bin/bash
# Revisión de un video terminado: duración, cuadros, negros, congelados, volumen y hoja de contacto (.jpg junto al video)
V=$1; ffprobe -v error -count_packets -select_streams v -show_entries stream=width,height,nb_read_packets:format=duration,size -of compact "$V" &
ffmpeg -v info -i "$V" -an -vf "scale=270:-1,blackdetect=d=0.25:pix_th=0.04,freezedetect=n=-62dB:d=0.7" -f null - 2>&1 | grep -oE "black_start.*|freeze_(start|duration).*" &
ffmpeg -v info -nostats -i "$V" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):" &
ffmpeg -v error -y -i "$V" -an -vf "fps=1/3,scale=200:-1,tile=10x6" -frames:v 1 "${V%.mp4}-hoja.jpg" & wait
