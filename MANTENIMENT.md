# Manteniment i model de contingut

Guia operativa inicial de la web. Les fases posteriors completaran la publicació urgent, la gestió real de subscriptors, els drets RGPD i el traspàs anual. No es necessita editar components per afegir convocatòries o comunicats.

## Col·leccions i procedència

Els esquemes són a `src/content/schemas.ts`; Astro els carrega des de `src/content.config.ts`.

- `vagues/`: convocatòries, idioma, estat, dates, zona horària, fonts i `urgent`.
- `comunicats/`: número `NN/AAAA`, títol, idioma, publicació, darrera actualització, resum i registre de correccions.
- `punts/`: punts de concentració. Una entrada publicada necessita idioma, adreça, parell de coordenades, URL de font i data de verificació.
- `membres/`: nom públic i curs opcionals; `autoritzat` és fals per defecte.
- Totes les entrades tenen `status: published | example | pending` i `source: client | generated`.

La fitxa `src/content/vagues/convocatoria-pendent.md` és una plantilla `pending`; no és una convocatòria real i no es renderitza. No canvieu cap registre a `published` fins que les dades siguin aportades i verificades. Les entrades `generated` es presenten amb el prefix visible `[EXEMPLE]` o `[EJEMPLO]`.

## Afegir una convocatòria

Creeu un fitxer `.md` nou a `src/content/vagues/`. Copieu l'estructura de `convocatoria-pendent.md` i canvieu només dades verificades. La plantilla actual és `status: pending`; no s'ha de publicar fins a rebre font, data i verificació.

Per mostrar una convocatòria, completeu `status: published`, `source`, `idioma`, `titol`, `estat`, `dataInici`, `verificatEl` i `fontOficialUrl`. `timeZone` és `Europe/Madrid`. Afegiu `dataFi`, motius atribuïts a les organitzacions convocants, referències a comunicats i punts només quan siguin reals. El model rebutja una vaga publicada sense data d'inici, verificació i font oficial.

Per a una convocatòria d'exemple interna, manteniu `status: example`, `source: generated` i poseu `[EXEMPLE]` o `[EJEMPLO]` al títol i al text. No useu exemples com a convocatòries publicades.

## Afegir un comunicat

Creeu `src/content/comunicats/<slug>.md`. La fitxa necessita frontmatter `status`, `source`, `numero`, `slug`, `idioma`, `titol`, `dataPublicacio`, `darreraActualitzacio` i `resum`. Les dates han de ser ISO amb zona/offset vàlid; substituïu els marcadors abans de compilar. Aquest esquelet és pendent i no és publicable tal com està:

```yaml
---
status: pending
source: client
numero: "NN/AAAA"
slug: "slug-pendent"
idioma: ca
titol: "Títol verificat pendent d'aportar"
dataPublicacio: "DATA_ISO_VERIFICADA"
darreraActualitzacio: "DATA_ISO_VERIFICADA"
resum: "Resum verificat pendent d'aportar"
estat: publicat
vagaRef: "slug-vaga-opcional"
canvis: []
---
Cos del comunicat pendent de revisió.
```

En rebre el text aprovat, canvieu `status` a `published`, completeu totes les dades, escriviu el cos en Markdown i executeu `npm run build`. Creeu una fitxa per idioma amb el mateix número i traducció revisada. Per a correccions substancials, afegiu una entrada a `canvis` amb data i descripció; no modifiqueu ni esborreu silenciosament un comunicat publicat. Si un comunicat queda cancel·lat o desactualitzat, canvieu `estat` i afegiu `notaEstat` visible.

En editar el cos d'un fitxer Markdown, preserveu l'historial i augmenteu `darreraActualitzacio`. Les pàgines detallades, els enllaços de compartir i els feeds es creen durant el build a partir de les fitxes `published`; no canvieu els components per afegir-ne.

## Mapa i cerca informativa

El mapa (`/ca/mapa/`, `/es/mapa/`, `/en/map/`) mostra només punts publicats amb idioma, adreça, coordenades, font i data de verificació. És una llista textual accessible amb enllaços a OpenStreetMap; no incorpora un mapa embegut ni seguiment de visites. No s'ha aportat cap ubicació real, de manera que les tres versions romanen buides.

El xat (`/ca/xat/`, `/es/chat/`, `/en/chat/`) és una cerca local del contingut publicat en comunicats i convocatòries. No és un model generatiu, no transmet les consultes ni desa historial; amb les col·leccions actualment buides no ofereix respostes. No afegiu claus d'IA ni contingut legal inventat.

## Subscripcions i contingut legal

Les pàgines d'email, sobre la web, marc legal, privacitat i cookies continuen en estat pendent. No hi ha formularis actius ni s'ha de començar a recollir dades fins que s'aportin el responsable del tractament, contacte genèric, proveïdor, retenció i textos revisats/aprovats. L'usuari ha demanat continuar les fases sense esperar a identificar qui serà l'adult titular; això no autoritza a activar recollida de dades ni a atribuir responsabilitats no confirmades.

## RSS, Atom i domini

Els feeds s'actualitzen des de les col·leccions i només inclouen registres publicats. Cada idioma té RSS i Atom per a comunicats i convocatòries:

- Català: `/ca/comunicats.rss.xml`, `/ca/comunicats.atom.xml`, `/ca/vagues.rss.xml`, `/ca/vagues.atom.xml`.
- Castellà: `/es/comunicados.rss.xml`, `/es/comunicados.atom.xml`, `/es/huelgas.rss.xml`, `/es/huelgas.atom.xml`.
- English: `/en/announcements.rss.xml`, `/en/announcements.atom.xml`, `/en/strikes.rss.xml`, `/en/strikes.atom.xml`.

Fins que s'aporti el domini, els enllaços dels feeds són relatius i queden marcats com a pendents dins del feed. Configureu `PUBLIC_SITE_URL` amb el domini HTTPS real abans de distribuir-ne l'URL.

## PDF dels comunicats

**Enfocament triat (recomanat): HTML canònic + CSS d'impressió.** El comunicat HTML és la font de referència; el botó d'impressió obre el diàleg del navegador perquè la persona el desi com a PDF. És accessible, no requereix servei ni generació binària en cada build i és fàcil de mantenir. El full és `public/print.css`.

Alternativa: generar PDFs al build amb navegador headless. Dona un fitxer directe per descarregar, però afegeix dependències de navegador, temps de CI, ajustos d'impressió i manteniment de PDFs potencialment desfasats. No s'ha triat per aquest projecte; caldria una fase addicional i aprovació abans d'afegir-la.

## Proves locals

```sh
npm ci
npm run check:i18n
npm test
npm run build
npm run check:launch # només quan PUBLIC_SITE_URL sigui el domini HTTPS real
```

Quan es publiqui una convocatòria real, comproveu calendari, detall, idioma, font i feeds al resultat `dist/`. No publiqueu una data, adreça, persona o font que no hagi estat aportada i verificada.
