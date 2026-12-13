# Encargo de revisión: busca errores, no mejoras

Este fichero es el guion para una revisión externa del proyecto con Claude Code.
Se ejecuta **desde la raíz del repositorio**, con el proyecto ya clonado y
`npm install` hecho.

> **La regla que hace útil esta revisión:** este proyecto tiene un historial de
> fallos que **funcionan en `astro dev` y fallan en el build de producción**.
> Una revisión que solo mire el código y ejecute los tests encontrará muy poco.
> Lo que hay que hacer es **construir y servir como en producción**.

---

## 1. La trampa que hay que evitar

Ya ha pasado tres veces, y las tres costaron días:

| Fallo                           | Por qué no se veía en desarrollo                                                    | Cómo se encontró                           |
| ------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------ |
| El panel del admin no entraba   | Astro compara `Origin` con `url.origin`; en `dev` coinciden, tras un proxy no       | Sirviendo el build real                    |
| El CSS iba **duplicado**        | `inlineStylesheets: 'always'` + `cssCodeSplit: false`; en `dev` no se inyecta igual | Contando `@font-face` en `dist/`           |
| Un preload retrasaba la pintura | Solo se nota con red lenta y midiendo el FCP de verdad                              | Emulando 3G con ficheros servidos de disco |

**Por eso: `npm test` en verde no significa que funcione.** Significa que las
cosas que ya se probaron siguen igual.

## 2. Preparar el entorno de producción

```bash
npm run verify            # check:tokens + typecheck + lint + build
```

Para servir el build **como Vercel** (no con `astro preview`, que no funciona
con el adaptador de Vercel):

```bash
node .claude/servir-produccion.mjs        # queda en http://localhost:4400
```

Es un servidor mínimo que pasa las peticiones al handler real de Vercel
(`.vercel/output/_functions/entry.mjs`). **Ojo con dos detalles** que ya han
engañado antes:

- Hay que devolver cada `Set-Cookie` en **su propia cabecera**. `Headers.forEach`
  las fusiona con comas y el navegador se queda solo con la primera: la sesión
  desaparece y parece que el login «no entra». Usa `getSetCookie()`.
- Hay que servir también los ficheros estáticos de `.vercel/output/static`
  (o de `dist/`); si no, las fuentes dan 404 y es un falso positivo.

Para una base de datos de pruebas:

```bash
FAKE_TURSO_PORT=9200 node scripts/turso-falso.mjs   # SQLite en memoria, TLS en :9201
```

Y las variables mínimas para que el panel arranque:

```bash
TURSO_DATABASE_URL=https://127.0.0.1:9201 TURSO_AUTH_TOKEN=local \
SITE_URL=http://localhost:4400 PUBLIC_SITE_URL=http://localhost:4400 \
SESSION_HMAC_SECRET=secreto-de-prueba-largo-123456 \
TOKEN_HMAC_SECRET=secreto-de-prueba-largo-123456 \
RATE_LIMIT_PEPPER=pepper-de-prueba-largo-123456 \
NODE_TLS_REJECT_UNAUTHORIZED=0 node .claude/servir-produccion.mjs
```

Los secretos tienen **mínimo 16 caracteres** y el build falla si no. Es a
propósito.

## 3. Dónde mirar, por orden de riesgo

1. **`src/pages/api/**` (23 ficheros, 38 rutas con `prerender = false`).**
   Todo lo que solo existe en el servidor. Aquí es donde el fallo de `dev` no
   se ve: origen, cookies, cabeceras, redirecciones, límites de tasa.
2. **`src/lib/server/**` (80 ficheros).** Autenticación, sesiones, CSRF,
   listas de permitidos, rate limit, correo, webhooks de Telegram.
3. **`src/components/admin/**` y `src/pages/ca/admin*.astro`.** El panel: es lo
   que más veces se ha roto y lo que nadie ve hasta que lo usa el usuario.
4. **`astro.config.mjs`.** Ya ha causado dos fallos invisibles
   (`cssCodeSplit`, `checkOrigin`). Cualquier opción de la que no se sepa qué
   hace, se lee y se prueba.
5. **Visual y accesibilidad.** Teclado, zoom al 200 % y al 400 %, contraste,
   impresión A4 (el pie tiene que salir a ~276 mm con **una sola** URL).

## 4. Qué comprobar en cada sitio

- **Que el fallo se pueda reproducir de verdad.** No vale «esto podría fallar»:
  hay que provocarlo y ver la respuesta.
- **Códigos de estado y cuerpos.** Un 403 en texto plano sin página es un fallo
  de experiencia aunque sea «correcto» en seguridad: el usuario ve que el botón
  no hace nada.
- **Doble envío.** Pulsar dos veces un formulario no puede duplicar una fila.
- **Caminos de error.** ¿Qué pasa si Turso no responde, si falta una variable,
  si el token de sesión caducó? El proyecto exige que **lo diga**, nunca que se
  quede callado.
- **Consistencia entre idiomas.** Catalán y castellano tienen que decir lo
  mismo. Hay una prueba (`metadatos.test.ts`) que compara estructuras.
- **Cero datos personales.** Ni IPs guardadas, ni correos en claro en
  `suppressions`, ni `PUBLIC_` que no sea `PUBLIC_TURNSTILE_SITE_KEY`.

## 5. Lo que ya está revisado (no lo repitas)

No hace falta volver a comprobar esto; está medido y con pruebas:

- CSS duplicado, preload de fuentes, peso por página (73 KB, 13,7 KB gzip).
- El 403 de origen del panel y la normalización de puerto y mayúsculas.
- El contador de visitas compartiendo cupo con el formulario de contacto.
- Inyección de instrucciones en el chat (la salida es JSON validado contra el
  índice: no puede citar una fuente inventada).
- Impresión A4, `og:image`, iconos, `manifest`, `sitemap`, `robots.txt`.
- Teclado (22 Tab × 3), Escape en el diálogo del menú, zoom 200/400 %.
- Endpoints públicos: 503 sin traza cuando no hay base, 413 con cuerpos
  grandes, CSRF en los formularios del panel.

## 6. Qué NO hacer

- **No refactorices** para «dejarlo más limpio». El objetivo es encontrar
  fallos, no cambiar el estilo de un proyecto que ya pasa 990 pruebas.
- **No desactives una comprobación de seguridad** para que algo funcione. Si
  una comprobación molesta, primero hay que entender por qué está.
- **No toques `main` ni abras PRs sin preguntar.** Trabaja en una rama y deja
  los hallazgos escritos.
- **No te creas un test en verde.** Si un test pasa pero no has visto el fallo
  fallar, no has demostrado nada: comprueba que la prueba detecta el error
  volviendo a meterlo.

## 7. Cómo entregar los hallazgos

Un fichero `REVISION.md` en la raíz, con una entrada por hallazgo:

```markdown
### 1. Título corto y concreto

- **Dónde:** fichero:línea
- **Qué pasa:** el síntoma que ve un usuario, no la teoría.
- **Cómo lo he reproducido:** los pasos exactos, para que otro lo repita.
- **Gravedad:** rompe / molesta / cosmético.
- **Arreglo propuesto:** mínimo, sin refactor de acompañamiento.
```

Ordena por gravedad. Si algo es cosmético, dilo: no lo mezcles con lo que
rompe. Y si no encuentras nada en un área, dilo también — una revisión que
dice «aquí no hay nada» vale más que una que inventa hallazgos para parecer
útil.
