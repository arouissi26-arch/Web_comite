# SUPUESTOS.md — Decisiones sin confirmación explícita (sección 1.4)

Cada supuesto indica su impacto y cómo revertirlo. Si el cliente
confirma o corrige algo, se mueve de aquí a PENDENTS.md (resuelto) o
se corrige en el código indicado.

| # | Supuesto | Base | Impacto si es falso | Cómo revertirlo |
|---|---|---|---|---|
| S-01 | La web es de la comisión con visto bueno de la dirección (no web oficial del centro) | Respuesta P2 del cliente: «aprobado por la dirección» | El avís legal y el tono deberían ser los del centro | Cambiar el texto del avís legal (Fase 5) y el pie institucional; confirmación escrita en PEND-02 |
| S-02 | El titular del dominio será un adulto de la familia del cliente (su padre); nombre y dominio pendientes | Respuesta P1 | Hosting/email/DKIM ligados a otra persona | Rellenar `SITE.siteUrl` (`src/config/site.ts`) y `site` en `astro.config.mjs` (PEND-01) |
| S-03 | El email genérico será probablemente con dominio propio, pero no se afirma | Respuesta P3: «creo que será con dominio, pero no lo aseguro» | Contacto, derechos RGPD y security.txt usarían otro buzón | Un solo cambio en `src/config/contact.ts` (`CONTACT.genericEmail`) |
| S-04 | Forma pública de miembros: nombre + inicial del apellido, sin foto y sin curso | P5: autorización «aún no» + sección 2.3 | Con autorización se publicaría más (cognom, foto, curso) | Por alumno en `src/content/membres/*`: `autoritzat: true` + campos (PEND-05). NUNCA se han escrito cognoms completos en el repo |
| S-05 | Inglés como tercer idioma completo | Confirmación expresa posterior del cliente | Las funcionalidades futuras y su contenido requieren versión EN además de CA/ES | Verificar la paridad y traducir cada fase y cada entrada real; PEND-30 resuelto |
| S-06 | Modo claro y oscuro, porque ambos cumplen AA (ratios en `docs/design-tokens.md`) | P14: «si queda bien, claro y oscuro» | Si el cliente prefiere solo claro, sobra el tema oscuro | Quitar el bloque oscuro de `src/design/tokens.css`; el tema sigue la preferencia del sistema, sin selector manual |
| S-07 | Chat con IA en modo simulado local hasta tener clave; proveedor previsto DeepSeek sin confirmar | P11: «será una clave de DeepSeek, creo» (sin clave entregada) | Producción requiere credencial real del cliente | Variable `AI_API_KEY` en hosting (`.env.example`, PEND-13); el modo simulado queda marcado `[EXEMPLE]`/`[EJEMPLO]` |
| S-08 | Presupuesto 0 €/mes con capas gratuitas; el «dominio gratuito» puede tener límites (renovación, subdominio) | P10 | Coste futuro o dominio temporal | Decidir plataforma/dominio con el adulto titular (PEND-11) |
| S-09 | Sin colores/logo del instituto: identidad propia CCV editorial (rojo boletín + azul marino + papel) | P13: «no» + secciones 3.4/6.4 | Si el centro exige su identidad, cambia la paleta | Editar solo `src/design/tokens.css` y el símbolo (Fase 1) |
| S-10 | El nombre «Comissió de Comunicació de Vagues» se mantiene en catalán en castellano e inglés | Sección 4 del encargo | Preferencia contraria de la comisión | Cambiar `site.name` en los diccionarios correspondientes |
| S-11 | Astro 7.4.14 (Content Collections con loaders glob; Node ≥ 22.23.4) | Actualización de seguridad en Fase 0: Astro 5 presentaba vulnerabilidades | Con el tiempo habrá que actualizar de major | Actualización planificada con build de verificación; el lockfile fija versiones exactas |
| S-12 | Fuentes Archivo + Fraunces self-hosted (Fontsource, OFL), subsets latin + latin-ext con `font-display: swap` | Sección 6.2 (soporte ç, ŀl, acentos) | Si la comisión prefiere otra familia del centro | Cambiar `--font-sans`/`--font-display` en `tokens.css` y los imports en `BaseLayout.astro` |
| S-13 | Sin analítica (ninguna) por defecto | Sección 8 | Si se quiere medir alcance, debe ser sin cookies o con banner | Decisión documentada + script sin cookies (Fase 6) |
| S-14 | Las traducciones al castellano e inglés de PROPÒSIT/PROCÉS conservan el sentido del texto catalán aportado, pero esperan revisión | Sección 2.2 | La comisión puede preferir otra redacción | Corregir las traducciones en los diccionarios tras la revisión (PEND-21); originales integrados literalmente (PEND-31 resuelto) |
