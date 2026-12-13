# Auditoría visual del sitio — 12 de diciembre de 2026

Revisión completa, página por página, de la web servida en local (`astro dev`,
base de datos real de desarrollo). El objetivo era encontrar lo que no está
«impoluto» antes de que llegue a producción.

## Cómo se revisó

| Qué                          | Cobertura                                          | Resultado                                   |
| ---------------------------- | -------------------------------------------------- | ------------------------------------------- |
| Rutas                        | 26 (CA y ES, incluido un 404 y el panel)           | Todas 200 (el 404, 404 correcto)            |
| Enlaces internos             | 28 destinos, desde las 28 páginas enlazadas        | 0 rotos                                     |
| Errores de JavaScript        | Todas las páginas                                  | 0                                           |
| Respuestas 5xx               | Todas las páginas                                  | 0                                           |
| Desbordamiento horizontal    | 21 páginas a 390 px y a 1440 px                    | 0                                           |
| Contraste de texto (WCAG AA) | 14 páginas, cálculo real de color y fondo          | 0 por debajo del mínimo                     |
| Tamaño de letra              | Todas las páginas                                  | Ninguno por debajo de 12,8 px (`--step--1`) |
| Fugas de código en pantalla  | 26 páginas, buscando firmas de JS en texto visible | 0 tras el arreglo                           |
| Panel de administración      | Entrada + las 8 subpáginas                         | 0 desbordes, 0 fugas, 0 errores             |
| Móvil (390 px)               | 21 páginas                                         | 0 desbordes, nada fuera de pantalla         |

Capturas: `../capturas-auditoria/` (16 imágenes, fuera del repositorio para no
inflar el historial de Git).

## Lo que estaba mal, y cómo quedó

### 1. El índice de comunicados partía los números en trozos

`003` se mostraba como tres líneas apiladas —`0` / `0` / `3`— dentro de una
columna de 5,5 rem, porque estaba a `--step-5` (hasta 176 px) mientras el
número mide unos 300 px. La lista de tres comunicados medía **898 px** y dejaba
huecos de un palmo entre filas.

Arreglado con el patrón que ya usaba la portada: `clamp` con `cqi`,
`white-space: nowrap` y columna de 8,5 rem. Ahora el número siempre va en una
línea y la lista mide **378 px** a 1440 px de ancho (una sola línea también a
768 y 390 px).

### 2. El campo del chat medía 26 píxeles

El compositor era `display: flex` y el hueco del widget antibot (que pide el
100 % del ancho) no bajaba de fila: se sentaba al lado del campo y lo aplastaba
a **26 px**. El marcador se leía «Escriu la teva…» y no se podía escribir.

Arreglado con rejilla de dos columnas (`minmax(0, 1fr) auto`), el antibot en una
fila completa debajo. El campo pasa de 26 px a **546 px** a 1440 px y a 270 px
en móvil.

### 3. «Nomobligatori»

Las etiquetas del formulario de contacto y de la suscripción pegaban la palabra
«obligatori» al nombre del campo: **«Nomobligatori»**,
**«Correu electrònicobligatori»**, **«Missatgeobligatori»**. El `<span>` no
tenía separación y el HTML no añade espacios solo. Ahora hay 6 px de margen
(`margin-inline-start: 0.5em`).

### 4. Variables de entorno a la vista del visitante

Tres sitios enseñaban instrucciones para quien programa:

- Todos los formularios: «Configuració pendent: falta
  `PUBLIC_TURNSTILE_SITE_KEY`».
- «Qui som»: «Per activar-la, posa `PUBLIC_SHOW_MEMBERS=true`…».

Ahora el visitante lee «L'enviament de formularis no està disponible en aquest
moment» y «La publicarem quan aquestes autoritzacions estiguin recollides». El
detalle técnico sigue donde se arregla: el panel de configuración.

### 5. El Turnstile se comía el formulario de suscripción

Ocupaba una columna de la fila del campo y empujaba el botón a una tercera
línea, dejando un hueco enorme a la derecha del campo. Además la `class` que se
le pasaba no llegaba al componente (no la declara). Ahora va en su propia fila,
debajo del campo y el botón.

### 6. El código fuente se pintaba al pie del panel

Un comentario escrito **fuera** de un bloque de script se publicaba como texto:
al pie de `/ca/admin/` se leían `const CORTA = …`, condiciones y mensajes de
error. Peor aún, al repararlo se escribió la etiqueta de cierre dentro de un
comentario, lo que partió el archivo y **borró el bloque del formulario de
enlace por correo**.

Los dos fallos están corregidos, el enlace se ha probado de verdad (petición
200 y mensaje correcto), y dos tests nuevos compilan las páginas con el
compilador de Astro para que no vuelva a pasar.

### 7. El aviso del correo repetía «Pendent de configurar»

El sello y la frase que va detrás empezaban igual. Se queda solo el sello.

## Lo que ya estaba bien

- Inicio, calendario, fichas de comunicado, mapa, legales y registro de cambios:
  maquetación y tipografía correctas en los dos idiomas.
- Pie de página, banda amarilla y banda negra: contraste por encima del mínimo
  en todos los textos.
- Móvil: los menús, el calendario y las fichas se apilan sin desbordar.
- Panel: barra de secciones, cifras grandes y formularios con aire (16 px entre
  campos, 8 px entre etiqueta y campo).
- El 404 es propio, en catalán y con salidas al calendario y al inicio.

## Pendiente de decisión (no es un fallo)

La página `/ca/admin/config` es una tabla técnica muy densa a propósito: es una
lista de comprobación para quien administra, no una página de lectura. Si
molesta, se puede dividir en pestañas por bloque (resumen, correo, chat,
detector, Telegram, publicación).
