#!/usr/bin/env bash
# Reconstruye vendor/ y fonts/: las librerías y letras que usa la página, servidas desde carcollection.app
# (sin conexiones a otros servidores al abrir). Solo hace falta correrlo si cambias showroom.js o una versión.
#   bash tools/construir-vendor.sh
set -euo pipefail
cd "$(dirname "$0")/.."; REPO=$PWD; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cd "$T"; npm init -y >/dev/null
npm i --silent --ignore-scripts=false esbuild@0.25.0 three@0.169.0 motion@11.11.17 @supabase/supabase-js@2.117.3 \
  @fontsource-variable/archivo@6.0.0 @fontsource-variable/bodoni-moda@6.0.0 @fontsource-variable/playfair-display@6.0.0 @fontsource/ibm-plex-mono@6.0.0
mkdir -p "$REPO/vendor" "$REPO/fonts"
echo 'export { animate, inView, stagger } from "motion"' > motion.js
npx esbuild motion.js --bundle --minify --format=esm --outfile="$REPO/vendor/motion.js"
cp "$REPO/showroom.js" showroom.js
npx esbuild showroom.js --bundle --minify --format=esm --alias:three/addons=three/examples/jsm --outfile="$REPO/vendor/showroom.js"
npx esbuild node_modules/@supabase/supabase-js/dist/umd/supabase.js --minify --outfile="$REPO/vendor/supabase.js"
V=node_modules/@fontsource-variable; F="$REPO/fonts"
cp $V/archivo/files/archivo-latin-wght-normal.woff2 "$F/archivo.woff2"
cp $V/archivo/files/archivo-latin-wght-italic.woff2 "$F/archivo-i.woff2"
cp $V/archivo/files/archivo-latin-wdth-normal.woff2 "$F/archivo-ancha.woff2"
cp $V/bodoni-moda/files/bodoni-moda-latin-opsz-normal.woff2 "$F/bodoni.woff2"
cp $V/bodoni-moda/files/bodoni-moda-latin-opsz-italic.woff2 "$F/bodoni-i.woff2"
cp $V/playfair-display/files/playfair-display-latin-wght-normal.woff2 "$F/playfair.woff2"
cp $V/playfair-display/files/playfair-display-latin-wght-italic.woff2 "$F/playfair-i.woff2"
cp node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2 "$F/plex-400.woff2"
cp node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2 "$F/plex-500.woff2"
ls -la "$REPO/vendor" "$F"
