#!/bin/sh
# Baja los escenarios reales (panorámicas y texturas CC0 de polyhaven.com) a escenarios/. Pide curl y ffmpeg.
cd "$(dirname "$0")" && mkdir -p escenarios
B=https://dl.polyhaven.org/file/ph-assets
while read -r nombre id; do
  [ -f "escenarios/$nombre.hdr" ] || curl -fsS -o "escenarios/$nombre.hdr" "$B/HDRIs/hdr/1k/${id}_1k.hdr"
  [ -f "escenarios/$nombre.jpg" ] || { curl -fsS -o "escenarios/.tmp.jpg" "$B/HDRIs/extra/Tonemapped%20JPG/$id.jpg" && ffmpeg -nostdin -v error -y -i escenarios/.tmp.jpg -vf scale=8192:4096 -q:v 4 "escenarios/$nombre.jpg"; }
done <<L
circuito-recta zwartkops_straight_sunset
circuito-recta-dia zwartkops_straight_afternoon
circuito-curva zwartkops_curve_sunset
circuito-salida zwartkops_start_sunset
palermo quattro_canti
venecia venetian_crossroads
taller auto_service
hangar small_hangar_01
laboratorio autoshop_01
estacionamiento mall_parking_lot
estadio stadium_exterior
colonia suburban_parking_area
california lot_02
patio derelict_airfield_01
carretera-seca goegap_road
carretera-campo rural_asphalt_road
liguria cloudy_cliffside_road
roma piazza_martin_lutero
plaza palermo_square
L
rm -f escenarios/.tmp.jpg
T=$B/Textures/jpg/2k
[ -f escenarios/asfalto.jpg ] || curl -fsS -o escenarios/asfalto.jpg "$T/asphalt_04/asphalt_04_diff_2k.jpg"
[ -f escenarios/asfalto-normal.jpg ] || curl -fsS -o escenarios/asfalto-normal.jpg "$T/asphalt_04/asphalt_04_nor_gl_2k.jpg"
[ -f escenarios/pasto.jpg ] || curl -fsS -o escenarios/pasto.jpg "$T/grass_ground/grass_ground_diff_2k.jpg"
ls escenarios
