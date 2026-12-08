# Plantilla exprés de vaga — publicació en <10 min

1. Copia `vaga-plantilla.md` d'aquesta carpeta a `src/content/vagues/` amb
   nom `vaga-AAAA-MM-DD.md`.
2. Omple **inici** i **fi** (`YYYY-MM-DDTHH:mm`, hora de Madrid) i la resta de
   camps. Posa `example: false`.
3. Si la convocatòria té comunicat, crea també el fitxer a
   `src/content/comunicats/` amb el **seguent número correlatiu** (si falta,
   el build falla a propòsit).
4. Revisa el text de causes tal com l'ha donat l'organització convocant.
5. `npm run ci` (valida tokens, lint, tipus, numeració i build).
6. Pensa el push: GitHub (o el hosting estàtic) reconstrueix i publica.
   - <48 h d'inici → el build activa sol el **banner d'urgència** i el
     cartell passa a estat URGENT.
7. Comprova a `/ca/` el cartell i, si toca, el banner.

> Si encara no hi ha autorització per a dades reals, deixa `example: true`
> (la web mostrarà l'avís «DADES D'EXEMPLE»). Amb `CCV_STRICT=1` el build
> **falla** si queda cap example: true — activa'l quan entri el contingut real.
