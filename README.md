# Web de la Comissió de Comunicació de Vagues

Web informativa de la Comissió de Comunicació de Vagues
(grupo de estudiantes de un instituto de Barcelona), enlace
informativo entre las organizaciones convocantes de huelga
(por ejemplo, el Sindicat d'Estudiants) y el alumnado.
No es un sindicato ni una organización política: informa y media,
no capta ni persuade.

Trilingüe **catalán (por defecto) / castellano / inglés**, rutas
`/ca/...`, `/es/...` y `/en/...`, móvil primero, sin analítica por defecto y con tratamiento prudente de datos de menores (ver
`PENDENTS.md` y `SUPUESTOS.md`).

## Estado del proyecto

Entrega por fases (encargo v2.0):

- [x] **Fase 0 — Fonaments**: estructura, tokens de diseño
  (`src/design/tokens.css` + tabla en `docs/design-tokens.md`),
  componentes base (Button, Card, Input, StatusBadge), modelo de
  contenido tipado (`src/content.config.ts`), diccionarios i18n
  CA/ES/EN con paridad verificada, `PENDENTS.md` y `SUPUESTOS.md`.
- [x] Fase 1 — Navegació i Inici (header, footer, hero con máquina
  de estados y cuenta atrás accesible)
- [x] Fase 2 — Calendari i Comunicats (+ RSS condicionado al dominio, PDF mediante impresión)
- [ ] Fase 3 — Mapa interactiu (implementado, prueba visual y puntos reales pendientes)
- [ ] Fase 4 — Chat simulado local; IA real y contacto pendientes
- [ ] Fase 5 — Dry-run de correo; suscripción double opt-in pendiente
- [ ] Fase 6 — Accessibilitat, SEO i rendiment
- [ ] Fase 7 — Documentació, QA final i traspaso

La portada actual está disponible en `/ca/`, `/es/` y `/en/`. Las demás funcionalidades se incorporan por fases. Sin JavaScript, el estado de huelga corresponde a la última generación del sitio.

## Desarrollo local

Requiere Node ≥ 22.23.4.

```bash
npm install
npm run dev        # desarrollo (Astro)
npm run build      # build de producción (valida los esquemas de contenido)
npm run preview    # previsualizar el build
npm run typecheck  # astro check (TypeScript estricto)
npm run lint       # ESLint (componentes Astro)
npm run check:i18n # paridad de claves CA/ES/EN (falla si falta alguna)
npm run check:zero # autoverificación Regla Zero (sin lorem/TODO/FIXME)
npm run verify:current # lint, tipos, pruebas, build e integración aislada
npm run email:dryrun # demostración con direcciones reservadas, sin envío real
```

## Estructura

```
src/
  components/base/   Button, Card, Input, StatusBadge (Fase 0)
  config/            site.ts (dominio pendiente), contact.ts (email pendiente)
  content/           vagues/, comunicats/, punts/, membres/ (ejemplos marcados)
  design/            tokens.css (única fuente visual), global.css
  i18n/              ca.ts, es.ts, en.ts (diccionarios tipados), ui.ts (fechas Intl)
  layouts/           BaseLayout.astro
  pages/             index (selector CA/ES/EN), [locale]/ (CA/ES/EN)
src/content.config.ts  Esquemas zod de las 4 colecciones
docs/design-tokens.md  Tabla de tokens con ratios de contraste (6.1)
PENDENTS.md            Todo lo que falta y quién lo aporta (Regla Zero)
SUPUESTOS.md           Decisiones sin confirmación y cómo revertirlas
.env.example           Plantilla de variables (valores ficticios)
```

## Reglas de trabajo

- **Regla Zero**: nada inventado. Todo dato de ejemplo lleva
  `[EXEMPLE]`/`[EJEMPLO]` visible y `status: example`; todo dato no
  confirmado lleva `data-pending="true"` y su fila en `PENDENTS.md`.
- Menores: nombre + inicial del apellido, sin foto ni curso público
  hasta tener autorización escrita de las familias (P5).
- Contacto público siempre genérico (formulario o email de la
  comisión), nunca de un miembro.
- Ningún secreto en el repo: solo `.env.example` con valores ficticios.

## Límites antes de publicar

El sitio no está listo para producción: el contacto y la suscripción no están activos; el chat es una simulación sin IA; las páginas legales son avisos pendientes. Configurar `SITE_URL` solo con el dominio HTTPS real habilita RSS y enlaces canónicos. `SITE_PUBLIC=true` elimina `noindex`: **no activarlo** antes de resolver `PENDENTS.md`, validar el hosting y hacer las auditorías. Ver `MANTENIMENT.md` para las instrucciones de operación.
