# Publicación exprés (menos de 10 minutos si los datos están confirmados)
1. Verifica la convocatoria con la organización convocante.
2. Copia `vaga.json.example` en `src/content/vagues/` con un nombre único `.json`.
3. Sustituye fecha de inicio y fin, indicando el offset horario correcto.
4. Completa convocante y causas verificadas en catalán y castellano.
5. Añade lugar o número de comunicado solo si están confirmados.
6. Cambia `example` a `false` únicamente si todos los datos son reales.
7. Revisa la hora local de Madrid y el horario de verano.
8. Ejecuta `npm test`, `npm run typecheck` y `npm run build`.
9. Revisa calendario, cartel y banner; comprueba el enlace compartible.
10. Publica según el flujo del repositorio y vuelve a comprobar la web.
