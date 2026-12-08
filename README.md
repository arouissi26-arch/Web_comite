# Web de la CCV · Comissió de Comunicació de Vagues

Web informativa de la comisión de comunicación de huelgas de un instituto de
secundaria de Barcelona. **No es un sindicato ni una organización política y no
convoca huelgas**: informa de las convocatorias de otras entidades y de los
procedimientos del centro.

- Stack: **Astro 7** + **TypeScript estricto**, CSS plano por capas, salida 100 % estática.
- Idiomas: català (por defecto) y castellano, en `/ca/` y `/es/` con hreflang recíproco.
- Presupuestos: LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 · JS inicial ≤ 100 KB.

## Empezar

```bash
npm install
npm run dev        # http://localhost:4321/ca/_sistema/
```

La página-espécimen de diseño está en **`/ca/_sistema/`** (noindex, fuera del sitemap).

## Comandos

| Comando                | Qué hace                                                                   |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo en `0.0.0.0:4321`                                   |
| `npm run build`        | Genera `dist/` (incluye sitemap, sin `_sistema`)                           |
| `npm run check:tokens` | **Guardian del diseño**: hex fuera de tokens, contraste AA, tokens muertos |
| `npm run check`        | Tipos y plantillas (`astro check`)                                         |
| `npm run lint`         | ESLint + Prettier                                                          |
| `npm test`             | Tests de la máquina de estados y del contador (vitest)                     |
| `npm run verify`       | Tokens + tipos + lint + build (lo que corre el CI)                         |

El build **falla** si el contenido no cumple el contrato: numeración de
comunicados con hueco o duplicado, registro de cambios que no empieza en la
versión 1, o datos `example: true` en producción. Es deliberado: antes un
despliegue roto que una web con una fecha falsa.

## Antes de cambiar nada visual

Lee **`DESIGN.md`**. Es un contrato: concepto, tokens por rol, reglas de uso del
marcador, estados, motion, anti-patrones y un registro de correcciones.
Y `AGENTS.md` si vas a tocar código con una IA.

## Estructura

```
src/
  styles/        tokens.css (única fuente de verdad), reset, base, fonts, components
  components/
    ui/          Container, Grid, Button, Rule, MarkBand, StatusStamp, Field…
    hero/        HeroCartell (el cartel de estado)
    site/        SiteHeader + menú móvil
  layouts/       BaseLayout (lang, hreflang, meta, skip link)
  lib/           strike.ts (máquina de estados), states.ts, site.ts (datos)
  i18n/          ca.ts, es.ts, index.ts (sin librería de i18n en cliente)
  pages/         rutas
public/fonts/    Archivo y Newsreader variable (OFL), subsets latin + latin-ext
scripts/         check-tokens.mjs, gen-og.mjs, sitemap.mjs
```

## Añadir contenido (menos de 10 minutos)

Plantillas listas para copiar en **`src/content/_plantillas/`** (con su README).
Una vaga es `src/content/vagues/AAAA-MM-DD.md`; un comunicado,
`src/content/comunicats/ccv-AAAA-NNN.md`. El esquema de ambos vive en
`src/content.config.ts` y se valida en el build.

Reglas que el build no deja saltar:

- Fechas **con desfase horario** (`+01:00` en invierno, `+02:00` en verano).
- `changes` contiguo desde la versión 1, con fecha y motivo en cada entrada.
- Numeración correlativa de comunicados por año.
- Mientras haya datos de demostración: `example: true`. En producción el build
  se para (o `ALLOW_EXAMPLES=1` para una demo deliberada).

## Variables de entorno

Todas opcionales; el sitio funciona sin ninguna y **no inventa** lo que falta.

| Variable                | Qué hace                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `PUBLIC_CCV_EMAIL`      | Correo de la comisión. Sin ella, se muestra «pendent de configurar» en lugar de una dirección inventada |
| `PUBLIC_SHOW_MEMBERS`   | `true` publica la lista de miembros. Por defecto **no**: son menores                                    |
| `ALLOW_EXAMPLES`        | `1` permite publicar datos `example: true` (sólo demos)                                                 |
| `PUBLIC_SIMULATE_STATE` | ISO del «ahora» simulado. **Sólo dev/preview**: en producción se ignora                                 |

## Contrato del backend (pendiente)

El formulario de contacto y la suscripción son **mocks honestos**: no envían
nada, y lo dicen en pantalla. Para conectarlos, el cliente ya espera estas dos
interfaces (`src/lib/forms/services.ts`) y no hay que tocar la UI:

```ts
interface ContactService {
  send(payload: {
    name;
    email;
    subject;
    message;
  }): Promise<{ ok: true } | { ok: false; errors?: Record<string, string> }>;
}

interface SubscriptionService {
  request(email: string): Promise<'pending' | 'confirmed' | 'error' | 'unsubscribed'>;
  confirm(token: string): Promise<SubscriptionState>;
  unsubscribe(token: string): Promise<SubscriptionState>;
}
```

Requisitos del servidor real, para que no se olviden:

- **Doble opt-in obligatorio**: `request()` responde `pending` y envía un correo;
  la confirmación llega por `confirm(token)`. El mock se niega a confirmar solo.
- **La clave del servicio de correo vive en el servidor.** Nunca en el cliente;
  esta web es estática y no tiene ninguna.
- Datos en la UE. Sin analytics ni cookies de seguimiento (es parte del trato,
  no una preferencia).
- `< 14 años`: el alta necesita consentimiento de tutor legal; el texto está
  pendiente de revisión jurídica y así se muestra.

## Mapa

Las teselas son de **OpenStreetMap** (uso educativo de bajo tráfico; su política
prohíbe el uso comercial intensivo). El mapa sólo se carga si se pide con el
botón, y sin JS la lista de puntos es completa. Si el tráfico crece, hay que
cambiar de proveedor: **no se asume** que OSM aguante.

## Licencia de las fuentes

Archivo y Newsreader: SIL Open Font License 1.1 (ver `LICENSES.md`).

## Ver la web publicada (demo en GitHub Pages)

**Está publicada en:**

```
https://arouissi26-arch.github.io/Web_comite/
```

El repositorio incluye `.github/workflows/pages.yml`: cada push a `main`
construye el sitio y lo republica solo (unos 40 s). GitHub Pages sirve el
repositorio en un subdirectorio (`/Web_comite/`), no en la raíz: por eso el
build recibe `BASE_PATH`.

Si alguna vez hay que reactivarlo: `Settings → Pages → Build and deployment →
Source: GitHub Actions`. Es un clic de administración que el token del agente
no puede hacer; después, `Actions → Deploy a GitHub Pages → Run workflow`
fuerza una publicación.

Qué cambia cuando se construye para Pages (y por qué):

| Variable          | Valor en la demo              | Para qué                                                                  |
| ----------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `PUBLIC_SITE_URL` | `https://<usuario>.github.io` | canonical, hreflang, OG y sitemap con el dominio real                     |
| `BASE_PATH`       | `/Web_comite`                 | Pages sirve el repo en un subdirectorio, no en la raíz                    |
| `ALLOW_EXAMPLES`  | `1`                           | publica los datos ficticios; cada página avisa de que es una demostración |

Sin esas variables el build es idéntico al del contrato (`ccv.example.org`, base
`/`). En un dominio propio: `PUBLIC_SITE_URL=https://tudominio.cat npm run build`
y `BASE_PATH` se deja vacío.

El despliegue se verificó en local sirviendo `dist/` bajo `/Web_comite/`: 13
rutas sin fallos, 0 enlaces fuera del subdirectorio, fuentes y estilos cargando.
