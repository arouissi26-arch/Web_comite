# CLAUDE.md — regles d'or del projecte

- Llegeix **`DESIGN.md`** i **`src/styles/tokens.css`** abans d'escriure
  qualsevol component amb estil.
- Usa **només tokens**; si falta un valor, afegeix-lo **primer** a
  `tokens.css` i després a `DESIGN.md`.
- **Mai `hex` literals fora de `tokens.css`** (ho reprova `npm run check:tokens`,
  enganxat al CI juntament amb build + lint + typecheck).
- Després de corregir un error visual, afegeix la regla a
  `DESIGN.md § Correcciones aprendides` perquè no es repeteixi.
- Components del sistema (`src/components/*.astro`): **sense `<style>` propi**;
  el seu CSS viu a `base.css` (capa `components`). Les peces compostes
  (hero, capçalera, seccions de pàgina) sí poden portar `<style>` scoped.
- Voz: informativa, sense imperatius de captació. Majúscules **només** en
  sellos d'estat.

## Backend — invariantes que no se negocian

Antes de tocar `src/lib/server/` o `db/`, lee **`ARCHITECTURE.md`**. Las reglas
que más se rompen por descuido:

- **Público = estático.** Todas las páginas se generan en build. Solo `/api/*` y
  `/admin` llevan `prerender = false`. Turso NO es fuente de contenido público.
- **Git es la única verdad** de vagues y comunicats, y también de la urgencia.
  `urgency_active` no se duplica en la base de datos.
- **El chat es solo Groq.** `ai/chat.ts` no puede importar DeepSeek. Hay un test.
- **Ningún id de modelo en el código.** `GROQ_MODEL` sale del entorno y se
  valida contra `GET /openai/v1/models`.
- **GET nunca muta.** Confirmar una baja o un alta exige POST. El GET de
  confirmación solo pinta.
- **Cero IPs persistidas.** La clave de rate limit es un HMAC con pimiento.
- **Cero correos en `suppressions`.** Solo el hash HMAC.
- **Ninguna IA publica.** Aprobación humana obligatoria (Telegram o Admin).
- **Requisitos del centro: deterministas.** La IA no los redacta. Hoy están
  BLOQUEADOS porque el centro no publica el procedimiento (ver ARCHITECTURE § 17).
- **callback_data de Telegram ≤ 64 bytes** (`Buffer.byteLength`, no `.length`).
- **Secretos:** ningún `PUBLIC_` salvo `PUBLIC_TURNSTILE_SITE_KEY`.

## Comandos de verificación

```bash
npm run check:tokens   # hex fuera de tokens.css, contraste AA
npm run typecheck      # astro check (0 errores)
npm test               # vitest (sin red)
npm run build          # build estático + guardias
npm run verify         # los cuatro, en orden
npm run db:migrate     # aplica db/migrations (a mano, nunca en un GET)
npm run admin:hash     # genera ADMIN_PASSWORD_HASH y secretos HMAC
```

Detalles y diagramas: **`ARCHITECTURE.md`**.
