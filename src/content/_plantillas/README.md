# Publicar una vaga urgent en menys de 10 minuts

1. Duplica `vaga-urgent.yaml` amb un `id` nou (minúscules, sense accents).
2. Omple `title.ca`, `convocant`, `startsAt` (amb offset `+01:00` o `+02:00`
   segons l'època de l'any) i `causes`.
3. Posa `state: urgent` solo si comença en menos de 48 h; si no, `convocada`.
4. Añade los `points` que haya comunicado la entidad. Si no hay datos, deja
   `points: []` — no se inventan.
5. `example: false` (producción) y `updatedAt` con la hora actual.
6. `npm run dev` y revisa `/ca/`: el banner y el cartel rojo deben aparecer.
7. `npm run check:tokens && npm run check && npm run build`.
8. Commit y push: el despliegue es automático.
9. Si falta la traducción al castellano, publícala igual: la web avisa.
10. Avisa a la comisión por el canal interno y anota la hora del aviso.
