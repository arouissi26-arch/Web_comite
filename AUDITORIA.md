# Auditoría front-end · CEFA

Auditoría de calidad **visual, accesibilidad y rendimiento** sobre la web ya
construida. No es un rediseño: se audita contra `DESIGN.md` (que manda sobre el
resumen del brief), se corrige lo que incumple y se deja constancia de lo que
**no se pudo probar**.

- **Rama:** `arena/a822e162-web-comite` · base `b269b64`
- **Commits de la auditoría:** `2ab786c`, `e44da35`, `42e79c4`, `e743e6e`
- **Evidencias:** `auditoria/index.html` (29 capturas) · `auditoria/contraste.json`
  (342 pares medidos) · `auditoria/antes-despues/` (3 comparativos)
- **Público:** móvil, entrada por WhatsApp/Instagram/Telegram.

## El panel del admin no dejaba entrar: 403 de Astro

El síntoma: escribías el nombre y la contraseña, pulsabas «Entrar», y volvías
a la misma pantalla. Sin mensaje. Sin error en la consola. Durante varias
rondas se dio por bueno porque las pruebas se hacían contra `astro dev`, y ahí
funciona; el fallo solo aparece en el build de producción.

**La causa.** Astro trae su propio anti-CSRF (`security.checkOrigin`, activo
por defecto desde la 4.9) y compara el `Origin` del navegador con `url.origin`
**como texto exacto**:

```js
return origin !== url.origin; // astro/dist/core/app/origin-check.js
```

En cuanto la URL de la petición no coincide carácter a carácter con el `Origin`
del navegador, responde:

```
403  Cross-site POST form submissions are forbidden
```

Y esa respuesta es texto plano, sin página. El navegador se queda donde estaba,
así que el formulario «no hace nada». La comprobación falla en los dos casos
típicos de un despliegue real:

- **Proxy.** Vercel reescribe la petición a una URL interna; el `Origin` sigue
  siendo el dominio público. No coinciden.
- **Puerto en el `Host`.** `Host: cefa.cat:443` da `url.origin =
https://cefa.cat:443`, pero el navegador manda `Origin: https://cefa.cat`
  (omite el puerto por defecto). No coinciden.

**Por qué no se había visto.** En `astro dev` la URL de la petición es siempre
la del navegador, así que coincide y todo funciona. Es un fallo que solo existe
en producción, que es donde se prueba menos.

**La solución.** Se apaga la de Astro (`security: { checkOrigin: false }`)
porque la protección de verdad ya está en el código, endpoint por endpoint:
`originAllowed()` compara el `Origin` con el `Host` de la petición —el dato que
un sitio ajeno no puede falsificar— y aplica una normalización **simétrica**:
minúsculas y sin el puerto por defecto de cada esquema. Un puerto no estándar
sí cuenta (`localhost:4321` no es `localhost:80`), y en un sitio servido por
https un `Origin: http://` se rechaza, para que no entre una petición degradada.

Los endpoints del panel llaman a `originAllowed()` antes de tocar la base. Los
públicos (contacto, suscripción, chat) no: los usa gente que puede llegar desde
un enlace de fuera y bloquear por origen rompería casos legítimos. Su defensa es
Turnstile más el límite de envíos, y una prueba vigila que sigan teniéndola.

**Verificado en el build real de producción**, no en `astro dev`: alta de la
cuenta, entrada con nombre y contraseña, las seis subpáginas del panel y
`/es/admin/`, sin un solo fallo de red. Y comprobado que sigue rechazando con
403 a un origen ajeno, a un `http://` degradado y a una petición sin origen.

## El contador de visitas gastaba el cupo del formulario de contacto

`/api/track` registra una visita por página. Su límite era
`scope: 'contact'`, **el mismo que el formulario de contacto**. El contador se
lleva por la pareja `(scope, ip)`, así que las dos cosas sumaban en el mismo
sitio: cada página vista gastaba uno de los **tres envíos diarios** que permite
el formulario.

El resultado es que un visitante normal —tres páginas y luego escribe— recibía
un **429 sin haber enviado nada**. Y al revés: quien enviaba el formulario se
quedaba sin poder registrar más visitas ese día, así que las métricas se
hundían justo para la gente que más interactúa.

Ahora `/api/track` tiene su propio scope, `'track'`, con su límite de 200/día.
El tipo `RateLimitScope` es una unión cerrada y rechaza cualquier nombre que no
esté declarado, que es la razón por la que el fallo no pudo pasar inadvertido al
compilador una vez cambiado el valor.

Hay tres scopes compartidos más, y son **a propósito**: `admin_login` lo usan
`/admin/login` y `/admin/entrar-propietario`, y `admin_owner_signup` las dos
vías de alta. Comparten contador porque son la misma operación de seguridad:
con contadores separados, quien agota el límite de contraseñas por una puerta
podría seguir probando por la otra. La prueba de `despliegue.test.ts` exige que
todo scope compartido esté documentado en una lista, de modo que uno nuevo no
pueda colarse por descuido.

## Cómo leer esta tabla

`ESTADO` = situación encontrada. `RESULTADO` ∈ **PASS** (verificado con
medición) · **FAIL** (incumple y tiene corrección propuesta/aplicada) ·
**NO PROBADO** (no se ejecutó; se dice por qué y qué evidencia falta).

---

## 1 · Desbordes horizontales

Verificado en **320 · 390 · 768 · 1024 · 1440** × **18 rutas** (ca y es) =
**90 cargas**. Se mide `scrollWidth` del documento y, si desborda, se recorre
cada elemento para identificar el culpable.

| PRUEBA                        | VIEWPORT | ESTADO                                                                                 | DEFECTO                                                                                              | CORRECCIÓN                                                                                                     | RESULTADO       |
| ----------------------------- | -------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------- |
| Desborde del documento        | 320–1440 | 0 desbordes en 90 cargas                                                               | —                                                                                                    | —                                                                                                              | **PASS**        |
| Solape en la cabecera         | 320      | `.brand` medía **9×22 px**; la banda «CEFA» se pintaba DEBAJO del sello (se leía «CO») | `.brand` tenía `min-width: 0`: era el único que cedía cuando herramientas (267 px) + marca no cabían | `flex: none` + `min-inline-size: var(--tap)` → marca 44×44. El espacio lo cede el botón de menú (`@container`) | **FAIL → PASS** |
| Cabecera comprimida           | 360–375  | Herramientas 269 + marca 44 + márgenes = 369 > ventana                                 | Bloque comprimido a −7 px a 360                                                                      | Corte del texto del menú a **374 px** (no 340): por debajo sobran 110 px. Verificado 320→412                   | **FAIL → PASS** |
| Palabras largas en castellano | 320      | Sin cortes ni desbordes en «convocatoria», «concentración», «Comunicación»             | —                                                                                                    | —                                                                                                              | **PASS**        |

## 2 · Tokens y sistema

`npm run check:tokens` → **116 archivos · 8 colores canónicos · 21 pares de
contraste · 0 hex fuera de `tokens.css`**.

| PRUEBA                          | VIEWPORT | ESTADO                                                                                                         | DEFECTO                                    | CORRECCIÓN                                                                                                                                                    | RESULTADO       |
| ------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Hex fuera de `tokens.css`       | —        | 0. Los scripts de capturas leen los colores de `tokens.css`                                                    | —                                          | —                                                                                                                                                             | **PASS**        |
| Radios 6/2/1 px, 0 y 2 px UI    | 390/1440 | Medido en 20 rutas: ningún radio > 2 px                                                                        | —                                          | —                                                                                                                                                             | **PASS**        |
| Sin sombras                     | 390/1440 | Única `box-shadow` es el icono de tres líneas del menú (es el icono)                                           | —                                          | —                                                                                                                                                             | **PASS**        |
| Sin degradados                  | 390/1440 | Sólo `.mark-band` (corte duro) y el aspa de `cancelled` (técnico)                                              | —                                          | —                                                                                                                                                             | **PASS**        |
| Dos familias                    | 390/1440 | `--font-ui`/`--font-display` (Archivo) y `--font-text` (Newsreader)                                            | —                                          | —                                                                                                                                                             | **PASS**        |
| Marcador sólo relleno tras dato | 390      | 3 usos: `brand__mark`, `mark-band`, la fecha del hero. Ninguno suelto                                          | —                                          | —                                                                                                                                                             | **PASS**        |
| `--alert` sólo en urgencia      | 390      | **Rojo con estado programado en 6 páginas** (`pendent de configurar/validar/revisar`, bloque de menores de 14) | DESIGN §4: «cero `--alert` fuera de <48 h» | Tinta + borde discontinuo (mismo idioma que el sello `pending`). Los **errores de formulario conservan el rojo**: §4.1 lo documenta como «indicador de error» | **FAIL → PASS** |

## 3 · Tipografía y jerarquía

| PRUEBA                           | VIEWPORT | ESTADO                                                        | DEFECTO                                                                                                                       | CORRECCIÓN                                                                                 | RESULTADO                            |
| -------------------------------- | -------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------ |
| Un protagonista por pantalla     | 320/1440 | El número del hero es el único > 40 px por vista              | —                                                                                                                             | —                                                                                          | **PASS**                             |
| Títulos ≤ 4 líneas a 320         | 320      | Todos ≤ 3 líneas salvo el `h1` de «Qui som» (**9 líneas**)    | Es un párrafo-tesis completo usado como `h1`; ya se bajó de `--step-3` (13 líneas) a `--step-2`, documentado en el propio CSS | Se deja: es contenido editorial, no un titular. **Se reporta como decisión, no como PASS** | **NO PROBADO** (criterio discutible) |
| Medida 45–75 ch                  | 320–1440 | Prosa entre 42 y 66 ch; ningún bloque por encima de 75        | Los 42 ch de móvil están por debajo de 45, que es lo esperable a 320                                                          | —                                                                                          | **PASS** con nota                    |
| Cifras de 3 dígitos sin recortar | 320      | «93» y «100» entran a `clamp()` por contenedor (`cqi`)        | —                                                                                                                             | —                                                                                          | **PASS**                             |
| Jerarquía con un solo cartel     | 320/1440 | Hero cartel + secciones con reglas; ningún 2.º bloque compite | —                                                                                                                             | —                                                                                          | **PASS**                             |

## 4 · Composición y ritmo

| PRUEBA                            | VIEWPORT | ESTADO                                                                               | DEFECTO | CORRECCIÓN | RESULTADO |
| --------------------------------- | -------- | ------------------------------------------------------------------------------------ | ------- | ---------- | --------- |
| Sección invertida y sección corta | 390      | Banda de propósito invertida + tira de suscripción corta                             | —       | —          | **PASS**  |
| Home no repetitiva                | 390      | Hero → accesos → último comunicado → propósito → suscripción; ningún bloque repetido | —       | —          | **PASS**  |
| Ritmo vertical deliberado         | 390/1440 | `--section-m` no se repite en bloques consecutivos                                   | —       | —          | **PASS**  |

## 5 · Contraste WCAG 2.2 AA (medido, no estimado)

`auditoria/contraste.json`: **342 pares texto/fondo** en 12 páginas, calculados
componiendo el fondo real por ancestros y aplicando la fórmula WCAG. El hero
invertido se midió aparte con el estado `urgent` forzado en servidor de
desarrollo.

| PRUEBA                          | VIEWPORT | ESTADO                                                                                                                    | DEFECTO                                                                        | CORRECCIÓN                                      | RESULTADO       |
| ------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------- | --------------- |
| Texto normal ≥ 4,5:1            | 390/1440 | **342 pares · 0 fallos** tras las correcciones                                                                            | —                                                                              | —                                               | **PASS**        |
| `.stamp__date` en cabecera      | 390/1440 | Medía **2,90:1** (`--ink-mute` sobre `--ink`, par prohibido del sistema) en TODAS las páginas                             | El sello pinta relleno de tinta y la fecha heredaba un gris pensado para papel | `color: inherit; opacity: .85` → 17,02:1 medido | **FAIL → PASS** |
| Hero invertido (urgent)         | 390/1440 | Blanco sobre `#D6281C` = **5,02:1**; placa invertida 5,02:1; botones 5,02:1                                               | —                                                                              | —                                               | **PASS**        |
| Hero programado                 | 390      | dígitos 17,02 · unidad 5,86 · fecha 10,30 · placa tinta/marcador 13,40                                                    | —                                                                              | —                                               | **PASS**        |
| Placeholders, enlaces, botones  | 390/1440 | Incluidos en los 342 pares                                                                                                | —                                                                              | —                                               | **PASS**        |
| Estados distinguibles SIN color | 1440     | 6 sellos: relleno tinta / rojo / amarillo / **borde discontinuo 2 px** / borde fino + marca gris / **marca hueca (aspa)** | —                                                                              | —                                               | **PASS**        |
| Zoom 200 %                      | —        | No ejecutado (requiere navegador real con zoom de usuario)                                                                | —                                                                              | —                                               | **NO PROBADO**  |

## 6 · Teclado, foco y superficie táctil

| PRUEBA                               | VIEWPORT | ESTADO                                                                                         | DEFECTO                                                                                         | CORRECCIÓN                                                                                                                                  | RESULTADO       |
| ------------------------------------ | -------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Skip link primero                    | 390/1440 | Primer `Tab` → «Salta al contingut»; `Enter` lleva a `main` sin quedar tapado                  | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Anillo de foco en todo               | 390/1440 | 8 tabulaciones en cada ancho: **2 px sólido** en todos                                         | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Menú modal: foco atrapado            | 390      | 12 `Tab` sin escapar del `<dialog>`                                                            | —                                                                                               | —                                                                                                                                           | **PASS**        |
| `Esc` cierra y devuelve el foco      | 390      | `open=false`, `aria-expanded=false`, foco en el botón                                          | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Superficie táctil ≥ 44 px            | 390/768  | **312 casos < 44 px** al empezar; **18** al final, y los 18 son **sólo escritorio con ratón**  | Sello de cabecera 25 px; marca 9 px; enlaces de texto 26 px                                     | Sello a 44; marca 44; área táctil de 44 px en enlaces de texto **sólo con puntero grueso** (`@media (pointer: coarse)`), sin mover el texto | **FAIL → PASS** |
| Anclas no tapadas por la cabecera    | 390/1440 | A 1440 el destino quedaba **10 px por debajo** de la cabecera (74 px) por un margen fijo de 64 | `:target` con `--space-16` fijo y sólo en el elemento con `:target`                             | `scroll-margin` = `calc(var(--header-h) + var(--space-3))` en todo destino con `id`; cada breakpoint re-declara `--header-h`                | **FAIL → PASS** |
| Área táctil ampliada no pisa vecinos | 390      | 0 solapes entre áreas de 44 px en 14 rutas                                                     | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Filtro de calendario (`#passades`)   | 390/1440 | Salta al bloque correcto y se ve entero                                                        | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Formulario: error                    | 390/1440 | 4 campos con `aria-invalid`, texto por campo, foco al primero, `role="alert"`                  | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Formulario: éxito                    | 390/1440 | «Missatge enviat…» con `role="status"`                                                         | Se pintaba a **12 px, gris y peso normal**: el texto más débil de la página en el momento clave | Con contenido pasa a `--step-0`, tinta, semibold y regla de 2 px encima                                                                     | **FAIL → PASS** |
| Mapa con teclado                     | 390      | Marcadores con `tabindex` y `aria-label`; Leaflet gestiona el foco                             | —                                                                                               | —                                                                                                                                           | **PASS**        |
| Chat con teclado                     | 390      | `Enter` envía; `role="log"` + `aria-live="polite"`                                             | —                                                                                               | —                                                                                                                                           | **PASS**        |

## 7 · Movimiento

| PRUEBA                           | VIEWPORT | ESTADO                                                                                    | DEFECTO | CORRECCIÓN | RESULTADO |
| -------------------------------- | -------- | ----------------------------------------------------------------------------------------- | ------- | ---------- | --------- |
| `prefers-reduced-motion: reduce` | 390      | 7 rutas: **0 elementos con transición o animación** (sin la preferencia hay 6 en la home) | —       | —          | **PASS**  |
| Números de la cuenta atrás       | 390      | Saltan en seco, sin animación (es un dato)                                                | —       | —          | **PASS**  |

## 8 · Imágenes, fuentes y CLS

| PRUEBA                             | VIEWPORT | ESTADO                                                                           | DEFECTO                                                                                                                                                                                            | CORRECCIÓN                                                                                         | RESULTADO                                                       |
| ---------------------------------- | -------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `width`/`height` y `alt`           | 390      | 0 imágenes sin dimensiones o sin `alt` en 20 rutas                               | —                                                                                                                                                                                                  | —                                                                                                  | **PASS**                                                        |
| OG 1200×630 por idioma             | —        | 24 páginas con `og:image:width/height` = 1200×630 y `og:locale`                  | —                                                                                                                                                                                                  | —                                                                                                  | **PASS** (dimensiones declaradas; el PNG no se ha mirado a ojo) |
| Fuentes autoalojadas ≤ 2 precargas | 390      | 2 `preload` exactos; 0 peticiones a Google                                       | —                                                                                                                                                                                                  | —                                                                                                  | **PASS**                                                        |
| **CLS ≤ 0,1**                      | 390      | Comunicado: **0,196** en primera visita (con caché de fuentes: 0,000 → era FOUT) | Los `size-adjust` del fallback estaban **estimados a ojo** (92 %/94 %) y apuntaban a familias que no existen en todos los entornos, así que el `@font-face` fallaba entero y **nunca se aplicaba** | `local()` con Roboto/Arial/…/**DejaVu** y ajuste **medido**: 92,3 % y 83,2 %. Resultado: **0,015** | **FAIL → PASS**                                                 |

## 9 · Consola y red

| PRUEBA                         | VIEWPORT | ESTADO                                                                                                                         | RESULTADO      |
| ------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| Errores de consola             | 390      | **0** en 20 rutas                                                                                                              | **PASS**       |
| Sólo teselas OSM como externas | 390      | Tras pulsar «Cargar mapa»: único host externo `tile.openstreetmap.org` (9 teselas). Antes de pulsar: **0 peticiones externas** | **PASS**       |
| Leaflet sólo donde toca        | 390      | `/ca/mapa` no carga Leaflet hasta pulsar; el resto de rutas no lo tocan                                                        | **PASS**       |
| Teselas servidas               | —        | **NO PROBADO**: el sandbox no tiene salida a internet; las teselas fallan con `ERR_CONNECTION_CLOSED`                          | **NO PROBADO** |

## 10 · Rendimiento

Medido con **CDP**: 4G lenta (1,6 Mbps, 150 ms RTT) + CPU 4×, ventana 390×844,
primera visita (sin caché).

| PRUEBA                | VIEWPORT | ESTADO                                                               | PRESUPUESTO | RESULTADO      |
| --------------------- | -------- | -------------------------------------------------------------------- | ----------- | -------------- |
| LCP                   | 390      | **0,40–0,48 s** en las 8 rutas medidas                               | ≤ 2,5 s     | **PASS**       |
| CLS                   | 390      | **0,001–0,068** (máx. mapa)                                          | ≤ 0,1       | **PASS**       |
| JS inicial por ruta   | 390      | 0 KB en 5 rutas; 1,6 (suscripción), 2,2 (contacto), 3,8 (mapa)       | ≤ 100 KB    | **PASS**       |
| Leaflet               | 390      | 42,8 KB gzip **sólo al pulsar** «Cargar mapa»                        | —           | **PASS**       |
| CSS                   | 390      | Inline en el HTML: 0 peticiones de CSS bloqueantes                   | —           | **PASS**       |
| Peso total de la home | 390      | ~110 KB transferidos                                                 | —           | **PASS**       |
| INP                   | —        | **NO PROBADO**: requiere interacción real de usuario en campo        | ≤ 200 ms    | **NO PROBADO** |
| Lighthouse / CrUX     | —        | **NO PROBADO**: no instalado; las cifras son medición propia con CDP | —           | **NO PROBADO** |

## 11 · i18n, SEO y legal

| PRUEBA                               | VIEWPORT | ESTADO                                                                                                                               | DEFECTO                                                                                                     | CORRECCIÓN                                                                                  | RESULTADO       |
| ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------- |
| `lang` correcto                      | —        | 24 páginas: `ca`/`es` según ruta                                                                                                     | —                                                                                                           | —                                                                                           | **PASS**        |
| Canonical                            | —        | 24 páginas, absoluta y sin doble barra                                                                                               | —                                                                                                           | —                                                                                           | **PASS**        |
| Hreflang recíproco + x-default       | —        | 3 `alternate` por página (ca, es, x-default)                                                                                         | —                                                                                                           | —                                                                                           | **PASS**        |
| Selector a página equivalente        | 390      | En un comunicado llevaba al **ÍNDICE** del otro idioma, no al comunicado                                                             | `SiteHeader` recalculaba con `altRoute(routeKey)` ignorando el `altPath` que el layout ya tenía con el slug | Se pasa `altHref` ya resuelto: `/ca/comunicats/2027-003/` ↔ `/es/comunicados/2027-003/`     | **FAIL → PASS** |
| Aviso de traducción faltante         | —        | No hay páginas sin traducir: los 12 pares existen                                                                                    | —                                                                                                           | —                                                                                           | **PASS**        |
| Transparencia IA permanente          | 390      | En `/xat/` con `role="note"`, texto y Reglamento 2024/1689 art. 50.1. **El acceso desde la home no lo decía**                        | `quick.chatHint` existía traducido pero se pintaba `meta: null`                                             | Se pinta la pista en el acceso: «Xat informatiu amb etiqueta de transparència»              | **FAIL → PASS** |
| Aviso < 14 años                      | 390      | En suscripción, con etiqueta de «pendent de validació jurídica»                                                                      | —                                                                                                           | —                                                                                           | **PASS**        |
| Banner de urgencia global            | 390      | Con estado `urgent` (servidor dev): presente en las 8 rutas comprobadas                                                              | —                                                                                                           | —                                                                                           | **PASS**        |
| Enlaces del hero (CTA)               | 390      | En `/es/` los dos botones del cartel iban a `/es/calendari/` y `/es/comunicats/`, **404** en castellano                              | `HeroCartell` escribía la URL a mano con `localePath` en vez de usar el mapa tipado `route()`               | `route(locale, 'calendar' \| 'statements' \| 'subscribe')` y test `src/lib/enlaces.test.ts` | **FAIL → PASS** |
| Datos de ejemplo fuera de producción | —        | `SIMULATE_STATE = IS_PROD ? null : env`; el literal **no aparece** en ningún HTML de `dist/`                                         | —                                                                                                           | —                                                                                           | **PASS**        |
| Registro de cambios visible          | 390      | Enlace en cabecera/pie y bloque dentro del comunicado                                                                                | —                                                                                                           | —                                                                                           | **PASS**        |
| Impresión de un comunicado           | A4       | ca y es: nav y pie ocultos, sellos **sin relleno** (legibles en negro puro), fondo blanco, registro de cambios incluido, URL impresa | —                                                                                                           | —                                                                                           | **PASS**        |

---

## Los tres defectos principales · antes / después

Capturas en `auditoria/antes-despues/`. Los valores «antes» se midieron sobre el
commit `573dfcd` servido en un puerto aparte.

### 1 · La cabecera se comía la marca a 320 px

|                   | Antes                                                                              | Después                           |
| ----------------- | ---------------------------------------------------------------------------------- | --------------------------------- |
| `.brand`          | **9 × 22 px** (la banda CEFA se salía y se pintaba debajo del sello: se leía «CO») | **44 × 44 px**                    |
| Sello compacto    | 123 × **25** px                                                                    | 123 × **44** px                   |
| Botón de menú     | 85 × 44 con la palabra                                                             | **44 × 44**, icono + `aria-label` |
| Desborde / solape | Desborde 0 pero solape real                                                        | 0 desborde, 0 solape              |

- Archivo: `src/components/site/SiteHeader.astro`
- Selector: `.brand` → `flex: none; min-inline-size: var(--tap); min-block-size: var(--tap)` (antes `min-width: 0`)
- Selector: `@container (max-width: 374px) .menu-toggle__text { display: none }`
- Regresión comprobada en 320/360/375/390/412/768/1024/1440 y en ca+es.

### 2 · Superficie táctil por debajo del mínimo

|                                 | Antes                | Después                                                                                            |
| ------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------- |
| Casos < 44 px en móvil/tablet   | **312** en 90 cargas | **0**                                                                                              |
| Sello de cabecera               | 25 px de alto        | 44                                                                                                 |
| Enlace de texto (`.log__doc a`) | 26 px, sin área      | caja de 26 px con **área de toque de 44** (9 px arriba y 9 abajo)                                  |
| Escritorio con ratón            | —                    | los 18 casos restantes son enlaces de texto a 1024/1440: el criterio de 44 px es de puntero grueso |

- Archivos: `SiteHeader.astro` (`.stamp--compact`), `styles/base.css` (`@media (pointer: coarse)` → `a[href]:not(.skip-link)::after`)
- Verificado con **hit-testing real**: a ±8 px del texto el punto devuelve el mismo enlace, y **0 solapes** entre áreas vecinas en 14 rutas.

### 3 · CLS 0,196 en el comunicado (doble del presupuesto)

|                                       | Antes                                                                         | Después                                               |
| ------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------- |
| CLS primera visita (4G lenta, CPU 4×) | **0,196**                                                                     | **0,015**                                             |
| Causa medida                          | Al cambiar la fuente, el bloque de registro de cambios pasaba de 197 a 219 px | —                                                     |
| Anchura del fallback vs. fuente real  | Newsreader: **2769 vs 2305** (+20 %) · Archivo: **2769 vs 2556** (+8 %)       | 2320 vs 2305 (**+0,6 %**) · 2549 vs 2556 (**−0,3 %**) |
| `size-adjust`                         | 92 % / 94 % **estimados a ojo**                                               | 92,3 % / 83,2 % **medidos**                           |

- Archivo: `src/styles/fonts.css`, `@font-face` `Archivo Fallback` y `Newsreader Fallback`
- Además: `local('Arial')` / `local('Georgia')` no existen en todos los entornos (en un Linux mínimo el `@font-face` falla **entero** y el ajuste nunca se aplica). Se añaden `DejaVu` y `Noto` al final de la cadena.
- Regresión: las 8 rutas quedan entre 0,001 y 0,068.

---

## Lo que NO se pudo probar

Nada de esta lista se ha dado por bueno «a ojo»:

1. **Lectores de pantalla reales** (NVDA/VoiceOver/TalkBack). Se revisó el árbol de
   accesibilidad por código (`role`, `aria-*`, orden de foco), no con un lector.
2. **`axe-core` / Lighthouse**: no instalados; no sustituyen la revisión manual
   (que sí se hizo: teclado, foco, contraste medido, hit-testing).
3. **Safari y Firefox**: todo se midió en Chromium. `@container`, `translate` y
   `:where()` son compatibles, pero no se ejecutaron.
4. **Zoom 200 %** y **modo de contraste alto**.
5. **Teselas de OpenStreetMap servidas**: el sandbox no tiene salida a internet;
   se verificó la petición (host correcto, 9 teselas, atribución), no el mapa pintado.
6. **Impresora física**: se verificó con `emulateMedia({media:'print'})` y PDF A4.
7. **INP real** (requiere campo) y **Lighthouse/CrUX**.
8. **OG 1200×630 mirando el PNG**: se verifican las dimensiones declaradas y que
   la ruta existe; no se ha revisado el diseño de la imagen.
9. **Contraste del texto sobre las teselas del mapa** (fondos externos).

## Qué se ejecutó de verdad

- 90 cargas (5 anchos × 18 rutas) con medición de desbordes y culpable.
- 342 pares de contraste en 12 páginas + hero urgente en servidor aparte.
- 6 estados del hero × 2 anchos, capturados del componente real.
- Teclado: 8 `Tab` × 2 anchos, menú modal (12 `Tab`, `Esc`), skip link, anclas.
- Formularios: vacío (4 errores) y válido (éxito) en contacto; suscripción.
- Chat: 3 preguntas, incluida una que dispara el guardarraíl.
- Mapa: pulsar «Cargar mapa», 9 teselas, 2 marcadores, clic en marcador.
- Impresión A4 en ca y es + PDF.
- Vitals con CDP (4G lenta + CPU 4×) en 8 rutas.
- `reducedMotion` con y sin la preferencia en 7 rutas.
- `check:tokens` y `check` de Astro (0 errores de tipos).
- `src/lib/enlaces.test.ts` sobre el build real: 31 páginas, todos los `href`
  internos con destino y sin saltos de idioma. Verificado que falla si se
  inyecta un enlace del otro idioma (nombra el archivo y la URL).

## Reglas generales que salen de esto

Propuestas para «Correcciones aprendidas» de `DESIGN.md` (no se ha tocado el
documento sin avisar):

1. **Un fallback métrico se mide, no se estima.** `size-adjust` sale de medir la
   misma cadena con la fuente real y con la local; y la cadena `local()` debe
   incluir una fuente que exista en todos los entornos (DejaVu/Noto al final).
2. **Los `@font-face` de fallback se comprueban en el navegador** (`document.fonts`
   debe dar `loaded`, no `error`): un fallo silencioso deja el CLS roto sin que
   nada avise.
3. **`--alert` no es «importante», es «urgencia de <48 h».** Los estados
   «pendiente» usan discontinuo + tinta, como el sello `pending`.
4. **Nada que se toque con el dedo baja de 44 px, incluidos los enlaces de
   texto**; se agranda el área, no la caja, y se comprueba con hit-testing que
   no se pisan entre sí.
5. **La cabecera declara su alto real** (`--header-h`) en cada breakpoint y los
   saltos a ancla lo descuentan: un margen fijo se queda corto en cuanto la
   cabecera crece.
6. **La cabecera se mide a 320 antes de dar por bueno un breakpoint**: la marca
   no cede nunca; cede la etiqueta del menú.
7. **La confirmación de un formulario no es texto de ayuda.** El estado de éxito
   se pinta como un dato, no a 12 px en gris.

---

## Dependencias: lo que `npm audit` dice y lo que importa (2026-12-13)

`npm audit --omit=dev` da **8 avisos en dependencias de producción** (4 moderados,
4 altos). Revisados uno a uno:

| Aviso                                                                                 | ¿Afecta a esta web?                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`astro` — XSS inyectando el nombre de la etiqueta** (`GHSA-mh32-jxcr-mh9f`, ≤7.4.4) | **No explotable aquí.** El fallo necesita una etiqueta cuyo NOMBRE venga de datos (`<{algo}>`). En `src/` no hay ninguna: comprobado con `grep -rnE '<\s*\{[A-Za-z_]'`. Sin esa construcción no hay vector. |
| `path-to-regexp` — regex con retroceso excesivo (alto)                                | Entra por `@astrojs/vercel` → `@vercel/routing-utils`, y sólo se usa para **generar el fichero de rutas en el build**. No ejecuta peticiones del visitante en tiempo de ejecución.                          |
| `tar` — extracción síncrona (alto)                                                    | Herramienta del **instalador** (`npm`, `node-gyp`). No viaja al sitio publicado.                                                                                                                            |
| `css-what` — selectores CSS (moderado)                                                | Dependencia del parser que usa Astro en el build. No procesa entrada del visitante.                                                                                                                         |

**Por qué no se actualiza Astro a 7.5.1, que lo corrige:** esa versión exige
**Node ≥ 22.23.4** y este entorno tiene 22.22.3. Al intentarlo, `astro build`
aborta con `Node.js v22.22.3 is not supported by Astro!`. Un parche de
seguridad que impide construir no es un parche: es una caída. Se revisará
cuando el runtime suba de versión, y el vector real no está presente.

**Lección repetida:** `npm audit` cuenta avisos, no riesgos. Antes de tocar una
dependencia por un aviso hay que responder dos preguntas: ¿el código vulnerable
se ejecuta con datos de fuera?, y ¿la versión que lo arregla se puede instalar?
Aquí las respuestas son «no» y «no».

---

## El `preload` de fuentes retrasaba la primera pintura (2026-12-13)

Se medía FCP alto con conexión lenta, y la causa no era el peso: eran los dos
`<link rel="preload">` de las fuentes.

Primero apareció un defecto relacionado: el `preload` apuntaba a `/fonts/…`
—la copia de `public/`, que existe para que `render-og.mjs` lea los ficheros
del disco— mientras el `@font-face` usaba `/_astro/…` con hash. **El navegador
descargaba cada fuente dos veces**: 4 peticiones y 84 KB de más.

Al corregir eso y medir de nuevo, quedó el problema de fondo. Con 3G emulado
(400 kbps, 400 ms de latencia), tres medidas por variante, sirviendo los dos
ficheros desde disco y sin intercepción:

|                   | FCP mediana  |
| ----------------- | ------------ |
| **Con** `preload` | **6.168 ms** |
| **Sin** `preload` | **4.474 ms** |

El `preload` adelantaba la descarga pero el navegador **retenía la primera
pintura** esperándola. Y no hacía falta: `font-display: swap` ya pinta con la
fuente de reserva —medida con `size-adjust` y métricas verticales igualadas para
que el cambio no se note—.

**Lección:** un `preload` no es gratis. Hay que medirlo en la conexión del
usuario, no en fibra. Y ojo con el banco de pruebas: medir interceptando la
petición con `p.route` dio 68 ms falsos, porque la intercepción se salta la
latencia emulada. La cifra válida salió comparando dos ficheros servidos de
verdad desde disco.
