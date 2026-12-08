# Publicar una vaga en menys de 10 minuts

1. Copia `vaga.md` a `src/content/vagues/vaga-AAAA-MM-DD-ca.md` i canvia la data del nom.
2. Omple `slug` (curt, sense accents), `startsAt` amb zona `+01:00` (hivern) o `+02:00` (estiu), `organiser`, `causes` i `source`.
3. La informació **no** confirmada no s'inventa: deixa el camp buit o posa `status: pendent`.
4. `verifiedAt` = el moment en què una persona de la comissió ha comprovat la dada amb l'organització.
5. Si hi ha comunicat, publica'l abans a `src/content/comunicats/` i posa aquí el `releaseNumber`.
6. Segona llengua: copia el fitxer amb `-es.md` i tradueix. Si no es tradueix, el web ho avisa.
7. `example: false`. Si aquest camp és `true`, la pàgina mostrarà «DADES D'EXEMPLE» i el build ho farà constar.
8. `npm run ci` ha de passar: valida dates, numeració correlativa i camps obligatoris.
9. Revisa `/ca/calendari/` en local (`npm run dev`), a 390 px i a 1440 px.
10. Fes commit i desplega. El registre de canvis del web s'actualitza sol; el del comunicat, no: s'escriu a mà.
