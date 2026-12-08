# Capturas de verificación (tanda 2)

Capturas reales del build sirviendo `dist/` en `http://127.0.0.1:4321`
(Chromium headless, `scripts/capture-site.mjs`). Sirven de evidencia del
bucle obligatorio de captura → defecto → corrección → recaptura.

| Prefijo | Qué es |
|---|---|
| `home-prog-*` | home, estado programada, 5 anchos (320/390/768/1024/1440) |
| `home-urgent-*`, `home-sense-*`, `home-encurs-*`, `home-final-*`, `home-cancel-*` | home en cada estado simulado con `CCV_SIM` (capturas PRE-fix del bucle) |
| `home2-prog-*`, `cal2-*`, `es2-*`, `subs2-*`, `contacte2-*`, `quicom2-*`, `comidx2*`, `printview2` | recapturas POST-fix (sumari 40 px, calendario sin solapes, tokens corregidos) |
| `home-menu-390` | menú abierto |
| `calendari-*`, `comunicats-idx-*`, `comunicat-*`, `mapa-*`, `xat-*`, `contacte-*`, `subscripcio-*`, `qui-som-*`, `privacitat*`, `avis*`, `registre-*`, `error-404*` | páginas interiores (ca) |
| `home-es-*`, `calendario-*`, `comunicados-*`, `chat-*`, `contacto-*` | versiones castellano |
| `print-003.pdf` | PDF A4 del comunicado (`page.pdf()`) |

Verificación programática (29 aserciones): `node scripts/verify-facts.mjs <base>`.
Nota: los ficheros `z*`/`menu-debug*` de control md5 no se versionan.
