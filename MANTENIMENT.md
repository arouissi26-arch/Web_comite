# Mantenimiento — borrador de trabajo

**El sitio no está listo para publicación.** El dominio, contacto, responsable de datos y textos legales siguen pendientes. La suscripción y el formulario de contacto no recogen datos; el chat es una simulación local sin API de IA.

## Entorno y comprobación

Usar Node 22.23.4 o superior. `npm ci`, `npm run verify:current` y `npm run dev -- --host 0.0.0.0`. Las rutas de idioma son `/ca/`, `/es/`, `/en/`. Hay 145 claves por idioma en el momento de esta entrega; las tres versiones deben mantener paridad. La CI verifica tipos, paridad, historial editorial, build y pruebas.

## Publicar una convocatoria verificada

Duplicar un archivo de `src/content/vagues/` como referencia y crear una versión por idioma. Sustituir todos los datos de ejemplo por información facilitada y verificada, con slug único por idioma, hora ISO con offset, fuente oficial HTTPS, `verificatEl`, `source: client`, `status: published` y motivos atribuidos. Jamás convertir el contenido de ejemplo en una convocatoria real sin sustituirlo y comprobarlo. El build valida fechas y fuente; la web filtra pendientes y ejemplos. Regenerar el sitio al cambiar contenido; el estado sin JavaScript refleja el momento del build.

## Comunicados y correcciones

Crear un archivo por idioma en `src/content/comunicats/`, con número `NN/AAAA`, fechas, `status: published`, `source: client`, slug único y texto autorizado. Tras publicar, registrar cada corrección añadiendo un objeto a `canvis`, manteniendo intacto el historial, y actualizar `darreraActualitzacio`. No borrar un publicado: cancelarlo o marcarlo desactualizado con anotación. `npm run check:editorial` compara con el último commit; en un pull request, la CI usa el commit de la rama base. Eso requiere Git e historial disponible y no detecta cambios fuera de Git. El botón de PDF abre la impresión del navegador: seleccionar guardar como PDF.

## Mapa y datos de menores

Puntos reales solo con `source: client`, `status: published`, `verificatEl` y URL oficial HTTPS; latitud y longitud deben ir juntas. La lista es accesible sin JavaScript; el mapa se carga solo al pulsar y avisa de la conexión a OpenStreetMap. Sin autorización escrita de cada familia, solo se publican nombre e inicial, sin curso, fotografía ni contacto directo. Ante una nueva incorporación, revisar cada autorización individualmente.

## RSS y sitio público

Definir `SITE_URL` como origen HTTPS real (sin ruta, usuario ni contraseña); entonces se crean RSS por idioma y enlaces canónicos. No usar dominios de prueba para producción. `SITE_PUBLIC=true` permite indexación: no activarlo hasta validar responsables, contenido, legales y seguridad. El archivo `public/_headers` es compatible con algunos hostings; verificar en el proveedor elegido que realmente se aplican. Falta decidir una CSP compatible y validar en producción el sitemap y las imágenes OG. El sitemap se genera solo con `SITE_PUBLIC=true` y dominio HTTPS configurado. La página 404 genérica ofrece enlaces a páginas localizadas; el hosting debe configurarse para localizar errores automáticamente si se desea.

## Correo y pendientes técnicos

`npm run email:dryrun` usa direcciones `.invalid` y texto explícitamente ficticio. `EMAIL_TRANSPORT=json` y `smtp` no envían; `EMAIL_TRANSPORT=mailpit` solo conecta a `127.0.0.1:1025` para pruebas locales y requiere Mailpit. No introducir datos de estudiantes ni credenciales en pruebas o repositorio. La suscripción double opt-in, almacenamiento, baja y contacto siguen sin implementar; no se debe habilitar el formulario sin proveedor, responsable, protección antispam y revisión legal.

Antes del traspaso definitivo: resolver `PENDENTS.md`, revisar costes y límites, comprobar copias, controles de acceso a nombre de un adulto, pruebas de accesibilidad en dispositivos, rendimiento, mapa, política de privacidad, credenciales y recuperación de cuentas. Este documento es provisional, no sustituye ese traspaso.
