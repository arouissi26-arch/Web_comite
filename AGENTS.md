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
