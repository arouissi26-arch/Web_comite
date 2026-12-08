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
