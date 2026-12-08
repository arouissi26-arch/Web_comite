# Plantillas de contenido · menos de 10 minutos

Dos ficheros, dos casos. Copiar, renombrar, rellenar, `npm run build`.

1. **Vaga nueva** → `vaga-exemple.md` → renombrar `AAAA-MM-DD.md` en
   `src/content/vagues/`. La fecha del nombre es el `ref`.
2. **Comunicado nuevo** → `comunicat-exemple.md` → renombrar
   `ccv-AAAA-NNN.md` en `src/content/comunicats/`. El número es el siguiente
   del año: no se deja hueco.

Reglas que el build **no** deja saltar:

- Fechas con desfase (`+01:00` / `+02:00`). Sin desfase el estado de la vaga
  se calcula mal y la web anunciaría el día equivocado.
- `changes` contiguo desde la versión 1, con motivo y fecha en cada cambio.
- Numeración de comunicados correlativa por año.
- `example: true` mientras sean datos de demostración. En producción el build
  **se para**: es la señal de que hay que borrarlos o pasar `ALLOW_EXAMPLES=1`
  en una demo.

Comprobación en 30 segundos: `npm run build`. Si es verde, el contenido es
publicable; si es rojo, el mensaje dice el fichero y el campo exacto.

Para ver los siete estados del cartel sin tocar datos:
`PUBLIC_SIMULATE_STATE=2027-03-10T12:00:00+01:00 npm run dev` y abrir
`/ca/_sistema/`.
