---
# ─────────────────────────────────────────────────────────────────────────────
# PLANTILLA DE VAGA — copiar, renombrar a AAAA-MM-DD.md y rellenar.
#
# Reglas que el build comprueba (si no se cumplen, NO compila):
#  · Las fechas llevan DESFASE horario explícito (+01:00 invierno / +02:00 verano).
#    Sin desfase, Europe/Madrid no se puede aplicar y el estado sale mal.
#  · `ref` es la fecha de inicio en formato AAAA-MM-DD y da la URL del ancla.
#  · Si `cancelled: true`, `cancelledSource` es OBLIGATORIA: una anulación sin
#    fuente no se publica.
#  · `example: true` hace que el build de producción se PARÉ hasta que lo quites
#    (o se lance con ALLOW_EXAMPLES=1 en una demo).
#
# CÓMO SE COMPRUEBA ANTES DE PUBLICAR:
#   npm run build   → zod valida el esquema y el guardia valida el conjunto.
#   npm run dev     → http://localhost:4321/ca/_sistema/ muestra los estados.
# ─────────────────────────────────────────────────────────────────────────────
ref: '2027-05-06'
startsAt: '2027-05-06T08:00:00+02:00'
endsAt: '2027-05-06T23:59:00+02:00'
convenedBy: "Nom exacte de l'organització que convoca"
verifiedAt: '2027-04-20T10:00:00+02:00'
confirmed: true
cancelled: false
# cancelledSource: 'https://enllac-a-la-font-oficial.cat/nota'
causes:
  ca: >-
    Text de les causes, tal com les publica qui convoca. No afegir opinions.
  es: >-
    Texto de las causas, tal como las publica quien convoca. Sin opiniones.
points:
  - name: 'Nom del punt'
    lat: 41.3874
    lng: 2.1686
    time: '10:00'
    accessible: true
# statStatement: 4
example: true
---

Nota breu del que se sap i del que no. Si una dada no s'ha pogut verificar,
s'escriu **pendent de verificar** amb la data: no s'inventa res.
