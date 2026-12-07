# Instrucciones para agentes de IA (y para quien mantenga el web)

Este repo lo mantiene alumnado de secundaria con ayuda de un modelo de IA.
Por eso las reglas son cortas y explícitas.

1. **Lee `DESIGN.md` y `src/styles/tokens.css` antes de escribir cualquier
   componente con estilo.** Ahí está la decisión de diseño; no se reinventa.
2. **Usa solo tokens.** Si falta un valor, primero añádelo a `tokens.css` y
   documenta para qué sirve en `DESIGN.md`, en el mismo cambio.
3. **Nunca hex literales fuera de `tokens.css`.** `npm run check:tokens` falla
   si aparecen (y también comprueba los pares de contraste).
4. **Tras corregir un fallo visual, añade la regla a `DESIGN.md` §12
   «Correcciones aprendidas»** para que no se repita.
5. Antes de dar algo por terminado: `npm run ci` (tokens + lint + typecheck +
   build) tiene que pasar.
6. No uses Tailwind ni frameworks de UI. El CSS es plano, con capas
   (`@layer reset, tokens, base, components, utilities`) y tokens.
7. Nada de fotos de personas, ni stock, ni librerías de iconos: los iconos se
   dibujan en `src/components/ui/Icon.astro` con trazo cuadrado de 2 px.
8. Textos: catalán por defecto y castellano, ambos en `src/i18n/ui.ts`.
   Tono neutral e informativo; nunca imperativos de captación.
9. El chat IA debe llevar siempre la etiqueta de transparencia
   (Reglamento UE 2024/1689, art. 50.1). No es opcional ni descartable.
10. Miembros del comité: siempre «Nom + inicial del cognom — curs»
    (p. ej. «Daniel M. — B1»). Nunca apellidos completos ni fotos.

Regla de oro: si algo parece "una web genérica" (tarjetas iguales, tipografía
por defecto, hero centrado con badge), no está hecho.
