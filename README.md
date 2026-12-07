# CCV

Web estática Astro, català/castellano. `npm ci`, `npm run dev`, `npm test`, `npm run check:tokens`, `npm run typecheck`, `npm run build`. Leer `DESIGN.md` y `AGENTS.md` antes de cambiar estilos. El estado en HTML es una instantánea del build; JavaScript lo recalcula en el navegador, por lo que el estado sin JavaScript puede quedar desactualizado. El despliegue debe reconstruirse cuando se cambien datos.

## Configuración pendiente
- `SITE_URL`: dominio absoluto real, sin inventar. Solo entonces se generan canonical, alternates, x-default y OG absolutos; el sitemap se genera en `/sitemap.xml`.
- `PUBLIC_CONTACT_EMAIL`: email genérico real. Si falta se muestra «pendiente».
- `src/lib/site.ts`: `showMembers` queda desactivado hasta obtener autorizaciones. Nunca añadir fotos ni apellidos completos.
- Privacidad, aviso legal y texto para menores de 14 años requieren redacción/revisión autorizada. No publicar con esos textos pendientes.

## Datos y edición
Colecciones JSON `src/content/vagues/` y `src/content/comunicats/`, validadas con Zod en `src/content.config.ts`. Fechas ISO con zona explícita; visualización Europe/Madrid. Los comunicados deben empezar en 1, ser correlativos y tener al menos un cambio. `example: true` rompe el build de producción. Traducciones omitidas se muestran en el idioma disponible con aviso. Consulta `src/content/_plantillas/README.md` para la plantilla exprés. Carpetas vacías no implican que exista información confirmada.

## Servicios NO conectados
Contacto, suscripción y chat son simulaciones locales y no guardan ni envían datos. No son aptos para captar suscripciones reales. Antes del lanzamiento, implementar en servidor un `SubscriptionService` con doble opt-in: crear solicitud pendiente, token de confirmación de un solo uso, confirmación, errores y baja; persistencia (p. ej. Turso/KV), proveedor de correo en la UE, consentimiento documentado y cabeceras RFC 8058 de baja con un clic. Revisar legalmente retención, edad, seguridad y privacidad. El `ChatProvider` real debe usar una API servidor y nunca exponer claves al navegador. Verificar que solo responda a contenido publicado y tenga guardarraíles. No existe actualmente backend.

## Mapa
Leaflet se carga únicamente en la página de mapa cuando existen puntos y el mapa entra en pantalla; la lista sigue disponible sin JS. Teselas de OpenStreetMap estándar requieren atribución visible, cabecera Referer normal, caché HTTP y cumplir https://operations.osmfoundation.org/policies/tiles/ (sin precarga masiva/offline). Antes de producción, verificar volumen y condiciones; valorar un proveedor de teselas con plan gratuito y límites explícitos, sin dar por hecho disponibilidad gratuita permanente.

## Estado de entrega
Prototipo no listo para publicar. Faltan validación visual, vista de impresión real, medición web-vitals, revisión legal y de accesibilidad, contenidos confirmados y servicios reales. El sitemap solo se genera con `SITE_URL`. El correo, las convocatorias, puntos y nombres de miembros no se inventan.
