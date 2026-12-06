# Web oficial de la Comissió de Comunicació de Vagues

Projecte Astro + TypeScript estricte. Les Fases 0 i 1 estableixen els fonaments i la portada; les Fases 2 i 3 implementen calendari, comunicats, feeds i punts verificats; la Fase 4 ofereix una cerca local d’informació publicada. Català, castellà i anglès tenen rutes i interfície pròpies. No hi ha dades editorials publicades de convocatòries, comunicats, membres ni punts. La col·lecció de vagues només té una fitxa de plantilla `pending`, exclosa de les pàgines públiques. Les subscripcions, textos legals definitius i desplegament continuen desactivats fins a rebre dades i aprovacions reals. Consulteu `FASES.md` per a l’estat de les vuit fases i els requisits que falten.

## Requisits

- Node.js 22.23.4 o superior (`.nvmrc`).
- npm 9.6.5 o superior.

## Comandes

```sh
nvm install
nvm use
npm ci
npm run dev
npm run typecheck
npm test
npm run build
npm run lint
npm audit
# Para el preflight de producción: define PUBLIC_SITE_URL y ejecuta primero npm run build
npm run check:launch
```

## Contingut

Els esquemes són a `src/content/schemas.ts` i les col·leccions Astro a `src/content.config.ts`. No s'ha de publicar cap entrada sense completar-ne la procedència (`status` i `source`) i verificar les dades. Vegeu `MANTENIMENT.md` per a un exemple de fitxer.

## Disseny

Els colors, tipografies, escala, espais i breakpoints tenen una única font de veritat a `src/styles/tokens.css`. Els components Astro base són a `src/components/` i no contenen cadenes d'interfície fixades.
