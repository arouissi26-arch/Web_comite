# AGENTS.md — instrucciones para quien toque este repositorio (persona o IA)

**Lee `DESIGN.md` y `src/styles/tokens.css` antes de escribir cualquier componente con estilo.**

1. Usa **solo tokens**. Si falta un valor, añádelo primero a `src/styles/tokens.css`
   y documéntalo en `DESIGN.md`. Luego úsalo.
2. **Nunca hex literales** fuera de `src/styles/tokens.css` (bloque `@palette`).
   `npm run check:tokens` falla si los hay.
3. Nada de Tailwind ni frameworks de UI: el CSS es plano y por capas
   (`tokens → reset → base → components → utilities`).
4. Nada de sombras, degradados, glassmorphism, radios > 2 px, eyebrows en
   mayúsculas, iconos de librería ni stock (ver `DESIGN.md` § 14).
5. El copy es **informativo y neutro**: prohibidos los imperativos de captación
   («uneix-te», «lluita», «no hi faltis»). Ver `DESIGN.md` § 3.
6. Antes de dar algo por terminado: `npm run verify` (tokens + tipos + lint + build).
7. **Tras corregir un fallo visual, añade la regla a `DESIGN.md` § 16
   «Correcciones aprendidas»** con síntoma, causa y regla. Sin esa entrada, el
   fallo vuelve.

---

## Backend (mensaje 1: contratos y módulos fundacionales)

Lee **`ARCHITECTURE.md`** antes de escribir en `src/lib/server/`, `db/` o `.env.example`.

1. **Renderizado:** todo público es estático (`output: 'static'`). Solo `/api/*`,
   `/ca/admin` y `/es/admin` usan `prerender = false`.
2. **Diseño inmutable:** no se toca `DESIGN.md`, `tokens.css`, Print CSS, las
   fuentes ni la semántica de `computeHeroState`.
3. **Presupuestos:** LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 · JS inicial ≤ 100 KB.
   Hoy el máximo es 3,8 KB: no se añade JS público para el banner de urgencia.
4. **Proveedores permitidos:** Turso (UE, HTTP) · Brevo (único correo) · Groq
   (chat y detector) · Cloudflare Turnstile · Telegram · GitHub API.
   Nada de Prisma, Drizzle, Auth.js ni binarios nativos.
5. **DeepSeek** solo puede usarse desde `ai/redactor.ts`, con texto de fuentes
   públicas. Prohibido en chat, contacto y detector.
6. **Sin ids de modelo hardcodeados.** `GROQ_MODEL` y `DEEPSEEK_MODEL` vienen del
   entorno; se validan antes de usar.
7. **Git es la verdad pública.** Vagues, comunicats y urgencia viven en el
   repositorio. La base de datos no es fuente de contenido estático.
8. **GET/HEAD nunca mutan.** Confirmar, darse de baja y aprobar exigen POST.
9. **Privacidad:** cero IPs persistidas, cero contenido de contacto, cero
   historiales de chat completos, ningún secreto `PUBLIC_` salvo
   `PUBLIC_TURNSTILE_SITE_KEY`.
10. **Aprobación humana obligatoria** antes de publicar. Ninguna IA publica.
11. **Requisitos del centro:** los inyecta `comunicat-assembler.ts` desde código.
    La IA no los redacta ni los completa.
12. **Un cambio de contrato** (campo, estado, ruta) se hace en `schemas.ts` y en
    `ARCHITECTURE.md` a la vez, con su test.

### Verificación antes de dar algo por terminado

```bash
npm run check:tokens && npm run typecheck && npm test && npm run build
```

Si tocas la base: `npm run db:migrate` (crea `0002_*.sql`, nunca edites una
migración ya aplicada).

Sin `force-push` ni despliegues a producción sin autorización explícita.
