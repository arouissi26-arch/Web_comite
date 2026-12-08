1. Copia `vaga.md` a `src/content/vagues/<id>.md` y conserva `example: true` mientras revisas el borrador.
2. Sustituye cada placeholder solo con información confirmada y una fuente verificable.
3. Escribe `startAt`, `endAt` y `updatedAt` en RFC 3339 con offset Europe/Madrid.
4. Duplica la entrada en el otro idioma con el mismo `translationKey` y el campo `language` correcto.
5. Para un comunicado, copia `comunicat.md` y asigna el siguiente número correlativo disponible.
6. Mantén `changes` visible; añade una línea por cada modificación, incluida la publicación inicial.
7. Deja causas, requisitos o ubicación como pendientes si no hay confirmación; no los completes por intuición.
8. Ejecuta `npm run typecheck`, `npm run check:tokens` y `npm run build`; corrige todo error de esquema.
9. Revisa la vista previa y la traducción; confirma que las fechas y enlaces coinciden en ca/es.
10. Antes de publicar, cambia `example: false`, verifica autorizaciones y usa el flujo de despliegue aprobado.
