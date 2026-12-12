#!/bin/bash
# capturas.sh — UNA sesión real, todas las capturas que se pidan.
# El fallo de antes era mezclar dos sesiones distintas en la misma prueba.
#
# Uso: ./scripts/capturas.sh <url> <salida> [ancho] [alto] [full]
set -e
cd "$(dirname "$0")/.."
export COOKIE=$(npx tsx scripts/captura-sesion.mjs 2>/dev/null | tail -1)
if [ -z "$COOKIE" ]; then echo "No se pudo crear la sesión"; exit 1; fi
node scripts/captura-con-sesion.mjs "$@"
