---
# ─────────────────────────────────────────────────────────────────────────────
# PLANTILLA DE COMUNICAT — copiar, renombrar a ccv-AAAA-NNN.md y rellenar.
#
# Reglas que el build comprueba:
#  · `number` es CORRELATIVO dentro del año: 1, 2, 3… sin huecos ni duplicados.
#  · `changes` empieza SIEMPRE en la versión 1 y no salta números. Cada cambio
#    lleva fecha y motivo: «mai s'edita en silenci».
#  · `publishedAt` y `changes[].at` llevan desfase horario.
#  · `strikeRef` es el `ref` de la vaga a la que se refiere (opcional).
# ─────────────────────────────────────────────────────────────────────────────
number: 4
year: 2027
publishedAt: '2027-01-15T12:00:00+01:00'
strikeRef: '2027-03-11'
title:
  ca: Títol del comunicat en català
  es: Título del comunicado en castellano
example: true
changes:
  - version: 1
    at: '2027-01-15T12:00:00+01:00'
    note: Publicació inicial.
---

Cos del comunicat. Frases curtes, sense adjectius de valoració. Si una dada no
s'ha pogut confirmar, s'escriu **pendent de confirmar** i la data de consulta.
