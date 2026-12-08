# Web_comite — Comissió de Comunicació de Vagues (CCV)

Web institucional de la CCV: enllaç informatiu entre les convocatòries de vaga
estudiantil i l'alumnat del centre. Astro (TypeScript estricte + illes),
català per defecte i castellano, mobile-first.

## Comandaments

```bash
npm install           # dependències
npm run dev           # servidor de desenvolupament
npm run build         # build estàtic (dist/)
npm run check:tokens  # contracte visual: hex + contrastos + var(–…) existents
npm run lint          # ESLint
npm run typecheck     # astro check (TS estricte)
npm run test          # vitest (màquina d'estats del cartell)
npm run ci            # tokens + lint + typecheck + test + build
npm run og            # regenera public/og/{ca,es}.png (1200×630, ≤300 KB)
```

Eines fora del CI (requereixen Chromium local):

```bash
node scripts/capture-site.mjs <base> [grup]  # captures a tmp/site/
node scripts/verify-facts.mjs <base>         # verificació programàtica (29 checks)
```

## Simulació d'estats del cartell

Astro 7.4.1 en output `static` **no passa query/headers/cookies** a les
pàgines prerenderades (verificat). L'única via és l'entorn:

```bash
CCV_SIM=urgent npm run dev     # o npm run build → preview
CCV_SIM=sense|programada|urgent|encurs|finalitzada|cancelada
```

A CI i producció **mai** es defineix → l'estat es calcula del contingut real.
Quan l'estat ve forçat, la barra d'estat mostra l'etiqueta «SIMULAT».

## Publicar una convocatoria (<10 min)

Segueix [`src/content/_plantillas/README.md`](src/content/_plantilles/README.md):
copiar la plantilla → omplir dades reals (`example: false`) → `npm run ci` →
push. El build **falla** si la numeració de comunicats té buits o duplicats, i
també si `CCV_STRICT=1` queda algun `example: true`.

## Contracte de backend (PENDENT de connectar)

Aquesta web és estàtica; els formularis simulen sense desar res. Per a activar-los:

- **Subscripció**: double opt-in real → servei de correu **a la UE**, opt-in
  explícit, confirmació per enllaç, mecanisme de baixa, compliment RFC 8058
  (List-Unsubscribe). Interfície: `src/lib/subscription.ts`
  (`SubscriptionService`) — substituir `MockSubscriptionService`.
- **Xat**: `src/lib/chat/provider.ts` (`ChatProvider`) — substituir
  `LocalSimulator` per `ApiAdapter` apuntant a un **endpoint intermediari**
  (serverless). La clau de cap API **mai** va al client.
- **Contacte**: mateix patró; emmagatzematge opcional (Turso/KV) sota
  demanada explícita i amb caducitat.

## Proveïdor de teselas del mapa (recomanació, no decidit)

OSM estàndard (`tile.openstreetmap.org`) per a desenvolupament i tràfic baix.
Abans de publicar amb tràfic real, triar un proveïdor gratuït (p. ex.
**OpenFreeMap** — sense clau) i revisar-ne els límits d'ús. L'atribució
`© OpenStreetMap contributors` és obligatòria i ja és visible.

## Documents de referència

- [`DESIGN.md`](DESIGN.md) — contracte visual permanent (concepte, tokens,
  tipografia, anti-patrons, correccions apreses §14).
- [`docs/wireframes.md`](docs/wireframes.md) — wireframes ASCII de les pàgines.
- [`CLAUDE.md`](CLAUDE.md) — regles per a qui editi el codi amb ajuda d'AI.

Pàgina tècnica d'especimen del sistema: `/ca/_sistema/` (noindex).
