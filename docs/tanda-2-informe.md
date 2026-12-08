# Tanda 2 — Informe para aprobación

Fecha: 2026-12-07 · Rama: `arena/398bf903-web-comite`
Modelo de lectura: esto **no** es una auditoría; es el cierre de la tanda 2.
La auditoría se hace solo si tú apruebas este resultado.

---

## 1. Qué hay ahora

### Rutas construidas

| Catalán                   | Castellano                 | Qué es                                                                                   |
| ------------------------- | -------------------------- | ---------------------------------------------------------------------------------------- |
| `/ca/`                    | `/es/`                     | Portada: cartel de estado + sumario 01–05 + último comunicado + propósito + subscripción |
| `/ca/calendari/`          | `/es/calendario/`          | Libro de registro, filtros por enlace, ancla por convocatoria                            |
| `/ca/comunicats/`         | `/es/comunicados/`         | Índice de registro con número grande y versión                                           |
| `/ca/comunicats/N/`       | `/es/comunicados/N/`       | Documento A4 + registro de cambios + PDF/impresión                                       |
| `/ca/mapa/`               | `/es/mapa/`                | Mapa a sangre + lista de puntos completa                                                 |
| `/ca/xat/`                | `/es/chat/`                | Asistente con transparencia permanente y alcance cerrado                                 |
| `/ca/contacte/`           | `/es/contacto/`            | Correo + formulario en dos columnas                                                      |
| `/ca/subscripcio/`        | `/es/suscripcion/`         | Qué recibes, consentimiento, `<14`, cuatro estados del doble opt-in                      |
| `/ca/qui-som/`            | `/es/quienes-somos/`       | Propósito verbatim, proceso, neutralidad, mandato                                        |
| `/ca/privacitat/`         | `/es/privacidad/`          | Esqueleto con sello **ESBORRANY**                                                        |
| `/ca/avis-legal/`         | `/es/aviso-legal/`         | Esqueleto con sello **ESBORRANY**                                                        |
| `/ca/registre-de-canvis/` | `/es/registro-de-cambios/` | Generado de los datos, no escrito a mano                                                 |
| `/404.html`               | —                          | 404 con el número como pieza tipográfica                                                 |
| `/sitemap.xml`            | —                          | 28 URLs con alternados ca/es + `x-default`                                               |

`/` redirige a `/ca/`. `hreflang` recíproco en todas las páginas de contenido.

### Archivos nuevos de esta tanda

```
src/components/pages/          9 maquetas parametrizadas por idioma
  CalendariPage · ComunicatsIndexPage · ComunicatDocPage · MapaPage
  XatPage · ContactePage · SubscripcioPage · QuiSomPage
  PrivacitatPage · AvisLegalPage · RegistrePage
src/components/chat/ChatIsland.astro
src/components/forms/{ContactForm,SubscribeForm}.astro
src/components/legal/LegalPage.astro
src/components/map/ConcentrationMap.astro
src/components/ui/PageHead.astro
src/layouts/PageLayout.astro
src/lib/content/{vagues,comunicats,legal}.ts
src/lib/services/{chat,subscription}.ts
src/lib/hero-state.ts            (ampliado: formato de fecha)
src/data/punts.ts
src/pages/es/**                  espejo completo del castellano
src/pages/sitemap.xml.ts
scripts/check-content.mjs        regla editorial comprobada por máquina
tests/hero-state.test.ts         27 tests
public/og/{og-ca.png,og-es.png}
docs/tanda-2-informe.md          este archivo
```

### Pesos reales (build de producción, gzip)

| Página                                | JS                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------- |
| Portada, calendario, comunicados, 404 | **0 KB** de islas (solo 0,4–2,6 KB en línea, según página)                |
| Mapa                                  | 1,9 KB de isla + **41,9 KB de Leaflet, bajo demanda** (no bloquea el LCP) |
| Xat                                   | 2,2 KB en línea                                                           |
| Subscripción                          | 1,0 KB en línea                                                           |
| Contacto                              | 1,3 KB en línea                                                           |

CSS 23,6 KB · fuentes 112,9 KB en 2 woff2 · presupuesto: **OK** (límite JS 100 KB).

---

## 2. El bucle de autocorrección (defectos: antes → después)

Capturas en `capturas/final/` (320, 390, 768, 1024 y 1440 × `programada`,
`urgent` y menú abierto; más las 22 páginas a 390/1440) y `capturas/loop/`
como primera pasada.

**Los tres peores defectos encontrados en la primera captura y cómo quedaron:**

1. **El sello del estado tapaba «06 Subscripció».** En escritorio, marca +
   seis apartados + sello + idioma sumaban ~1350 px en una barra útil de 1264. _Antes:_ la última sección del menú quedaba debajo del sello.
   _Después:_ cabecera a dos filas desde 1024 (marca y estado arriba,
   navegación numerada debajo a todo lo ancho). El indicador de página pasó a
   ser una sola línea de 2 px, no dos reglas a 1 px.

2. **`/es/` servía la portada en catalán.** La página era un `lang` suelto sin
   layout, así que la URL castellana renderizaba los textos catalanes.
   _Después:_ cada portada monta `PageLayout` + `HomeBody` con su idioma, y
   `formatDateLabel` pasó a tener test **exacto** (`ds. 19 de desembre, 08:00`),
   que además destapó un «de de».

3. **La franja de urgencia se duplicaba y la fecha del cartel llevaba dos
   subrayados sueltos.** _Después:_ una sola banda dentro del cartel (el aviso
   global de la cabecera se queda porque en móvil el cartel cae bajo el pliegue)
   y la banda de marcador se repite por línea con paradas duras, de modo que en
   tres líneas se lee **continua**.

**Otros defectos corregidos en la misma pasada** (detalle en `DESIGN.md` §12):

- El mapa sin red dejaba un rectángulo gris mudo: ahora hay **capa de reserva**
  con los puntos y, si las teselas no llegan a los 6 s, un aviso de una línea
  dentro del mapa. Probado con las peticiones de teselas bloqueadas.
- Los errores del formulario de contacto se insertaban en un contenedor
  inexistente: solo aparecían 2 de 5.
- El chat repetía palabra por palabra el párrafo de transparencia de la
  cabecera; ahora la cabecera lleva el alcance y la banda la transparencia.
- El chat era una tira de 46 rem pegada al margen: transparencia a la izquierda
  (sticky), conversación a la derecha.
- `Quan és la propera vaga?` caía al mensaje genérico por una expresión regular
  sin `i`; los tres guardarraíles (político, legal, desconocido) responden.
- Enlaces del pie a 36 px y conmutador de idioma 38 × 36 → 44 px en móvil.
- La atribución de Leaflet venía a 4,45:1 (por debajo de AA) → `--ink-mute`
  (5,28:1) con enlaces en tinta.
- La barra de estado truncaba a «ds. 19 de de…»; en móvil se retira la fecha
  antes que truncarla.

**Verificación ejecutada, no estimada**

| Comprobación                                                                       | Resultado                                                                          |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `check-a11y` — 8 páginas × 5 anchos (320→1440)                                     | **OK**, 0 fallos                                                                   |
| Desbordes horizontales en 22 páginas (ca + es) a 390 y 1440                        | **0**                                                                              |
| `check-a11y` sobre el mapa con teselas bloqueadas                                  | OK (reserva visible)                                                               |
| PDF de `/ca/comunicats/3/`                                                         | **1 página A4**, sin cabecera ni pie, con `003/2026`, URL y nota de versión válida |
| `/ca/simulacio/*` en `npm run build`                                               | no se genera                                                                       |
| `/ca/simulacio/urgent/` en `build:sim`                                             | `poster--urgent`                                                                   |
| Formulario de contacto: vacío → 5 errores, resumen y foco; válido → envío simulado | correcto                                                                           |
| Chat: pregunta política → guardarraíl; legal → guardarraíl; fecha → dato real      | correcto                                                                           |
| Sitemap                                                                            | 28 URLs, alternados ca/es + `x-default` → `/ca/`                                   |
| OG por idioma                                                                      | `og-ca.png` 30 KB · `og-es.png` 31 KB                                              |
| Tests                                                                              | 27/27                                                                              |

---

## 3. Decisiones que necesitan tu visto bueno

1. **Cabecera de escritorio a dos filas.** Es la corrección honesta del choque
   marca + 6 apartados + sello, pero cambia el ritmo del sistema (la regla de
   2 px ya no cierra la barra completa, cierra la fila de navegación).
2. **Propósito y proceso** (portada y «Qui som») siguen **verbatim**. Revísalos:
   son tuyos y no los he tocado.
3. **Texto `<14`** marcado como _pendiente de revisión_ en la subscripción y en
   la cabecera del formulario. No es texto legal definitivo.
4. **Privacitat y Avís legal** llevan sello **ESBORRANY**: describen solo lo
   verificable de hoy (cero analítica, cero cookies, formularios simulados,
   teselas de OSM) y dejan huecos explícitos donde falta la letra pequeña.

---

## 4. Discrepancias con DESIGN.md / el encargo (manda DESIGN.md)

Están desarrolladas en `DESIGN.md` §13. Resumen:

1. **Bandas de marcador**: solo bajo el dato verificado, nunca como decoración
   ni detrás de las letras del logotipo (la banda del logo es un bloque plano).
2. **Nombres de estado**: los del encargo («programada / finalitzada…») se
   normalizan en código (`sense_convocatoria`, `en_curs`…) y el texto visible
   sigue siendo el del diccionario.
3. **OG**: pedías una por idioma y solo existía una: ahora hay dos (30 y 31 KB),
   misma plantilla con `?lang=`, sin librería de generación.
4. **Movimiento**: el encargo pedía entradas suaves en varias secciones; el
   presupuesto de JS mínimo deja **una** animación no esencial (banda del
   cartel, una vez) más opacidad de menú y barra, siempre bajo
   `prefers-reduced-motion: no-preference`.
5. **Simulación de estados**: no se puede con `?estat=` (una página
   prerenderizada nunca ve el query string) ni con `import.meta.env.PROD`
   (es cierto también en `astro dev`). Es una ruta que el build de producción
   **no genera**.

---

## 5. Lo que depende de ti (bloquea publicar, no revisar)

| #   | Falta                                 | Se nota en                                                                                                                                        |
| --- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Dominio real                          | canonical, OG, sitemap, `robots.txt` (`SITE.url`)                                                                                                 |
| 2   | Correo genérico                       | pie y contacto (`CCV_EMAIL`); hoy dice «pendent de confirmar»                                                                                     |
| 3   | Chat real o simulado                  | banda **MODE SIMULAT** del xat                                                                                                                    |
| 4   | Comunicados en `.md` o formulario     | `src/content/comunicats` (`check-content` valida la numeración)                                                                                   |
| 5   | Puntos y coordenadas reales           | mapa y lista (`src/data/punts.ts`)                                                                                                                |
| 6   | Requisitos del centro para la vaga    | bloque «Procediment» del calendario                                                                                                               |
| 7   | Texto legal                           | Privacitat y Avís legal                                                                                                                           |
| 8   | Texto `<14` y consentimiento parental | subscripción                                                                                                                                      |
| 9   | Autorización de las seis personas     | lista de miembros (`CCV_MEMBERS=on`)                                                                                                              |
| 10  | Proveedor de teselas                  | mapa: hoy OSM por defecto; **recomiendo** MapTiler/Stadia (clave gratuita) o autoalojar un extracto de Barcelona, según la política de uso de OSM |

---

## 6. Cómo revisarlo

```bash
npm install
npm run build:sim && npm run preview
# portada normal y los seis estados:
#   /ca/  /ca/simulacio/programada/  /ca/simulacio/urgent/  /ca/simulacio/en-curs/
#   /ca/simulacio/finalitzada/  /ca/simulacio/cancellada/  /ca/simulacio/sense/
# castellano: /es/  /es/calendario/  /es/comunicados/3/  /es/mapa/  /es/chat/
npm run ci          # tokens + contenido + tipos + tests + build + presupuesto
npm run a11y        # contraste real, foco, táctiles, estructura
```

## 7. DETENTE AQUÍ

No hago la auditoría ni toco datos reales hasta que escribas **APROBADO** (o me
digas qué cambiar de los puntos 3, 4 y de las decisiones del apartado 2).
