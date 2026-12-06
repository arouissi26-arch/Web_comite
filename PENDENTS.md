# PENDENTS.md — Datos y decisiones pendientes (Regla Zero, sección 1.4)

Todo lo que no ha aportado explícitamente el cliente queda registrado
aquí. Nada de esta tabla puede inventarse: se integra solo cuando
llegue el dato, en el sitio indicado.

Cuestionario pre-flight (0.3) respondido por el cliente el 2026-12-06.
Resumen fiel de las respuestas (sin reinterpretar en silencio):

- P1: «sí» habrá dominio; lo titulará un adulto: su padre. Nombre del
  titular y dominio exacto: no facilitados.
- P2: la comisión está aprobada por la dirección; «algo más o menos
  serio» → comisión con visto bueno de la dirección.
- P3: el email genérico «ya se verá»; cree que será con dominio propio
  pero no lo asegura. Gestor: sin decidir.
- P4: no hay profesor/a ni AMPA que maneje la web; la maneja el propio
  cliente. (Conflicto a resolver: las cuentas técnicas deben ser de un
  adulto, sección 7; el padre como titular es el candidato natural.)
- P5: autorización de familias «aún no».
- P6: texto literal del NOFC: «no sé».
- P7: ninguna vaga real convocada o prevista.
- P8: puntos de concentración «ya lo haremos».
- P9: redes sociales oficiales: «no sé».
- P10: presupuesto 0 €/mes con pruebas gratuitas (incl. dominio
  gratuito de prueba, a concretar).
- P11: «sí hay, será una clave de DeepSeek, creo». Clave NO entregada.
- P12: sin proveedor de email preferido.
- P13: sin colores/logo del instituto que usar.
- P14: modo claro y oscuro «si queda bien»; si no, solo claro. Confirmación posterior del cliente: inglés como tercer idioma completo (PEND-30 resuelto).

| ID | Categoría | Qué falta | Quién lo aporta | Dónde impacta | Cómo se integrará |
|---|---|---|---|---|---|
| PEND-01 | credenciales técnicas | Dominio real exacto y nombre del titular adulto (el padre del cliente) | Cliente / su padre | `astro.config.mjs` (`site`), OG, sitemap, email (SPF/DKIM/DMARC) | Rellenar `site` en la config y `SITE.siteUrl` en `src/config/site.ts`; activar URLs absolutas en Fase 6 |
| PEND-02 | autorizaciones | Confirmación escrita del visto bueno de la dirección (P2 verbal: «aprobado por la dirección») | Comisión / dirección del centro | Avís legal, tono institucional, página «Sobre aquesta web» | Archivar la confirmación y citarla en el avís legal (Fase 5/6); mientras tanto no se presenta como web oficial del centro ni se afirma el visto bueno como hecho verificado |
| PEND-03 | credenciales técnicas | Email genérico de la comisión (¿con dominio propio?) y quién lo gestiona (P3) | Cliente | `src/config/contact.ts`, formulario de contacto, derechos RGPD, security.txt | Rellenar `CONTACT.genericEmail` en un solo sitio; la web lo muestra sin tocar componentes |
| PEND-04 | credenciales técnicas | Adulto responsable de las cuentas técnicas (hosting, email, IA). Hoy: «la manejo yo» (P4), incompatible con la sección 7 (cuentas a nombre de un adulto) | Cliente / su padre / centro | Hosting, email, chat IA, suscripciones | Crear todas las cuentas a nombre del adulto acordado (candidato: el padre titular del dominio) y guardar credenciales en un gestor compartido (Fase 7) |
| PEND-05 | autorizaciones | Autorización escrita de tutores de CADA miembro para: a) cognom complet, b) foto, c) curso (P5: «aún no») | Familias/tutores vía centro/comisión | `src/content/membres/*`, página «Qui som» | Con autorización por alumno: `autoritzat: true`, `nomPublic` con cognom, `curs` y foto si aplica. Sin autorización: solo nombre + inicial, sin foto, sin curso (ya aplicado) |
| PEND-06 | textos legales | Texto literal del NOFC sobre comunicación previa de huelgas (P6: «no sé») | Comisión / dirección (copia del NOFC) | Sección «Marc legal», chat, FAQ | Añadir la cita literal marcada `data-pending="true"` hasta recibirla; mientras tanto solo se cita la LODE art. 8 (redacción LOMLOE) con carácter orientativo |
| PEND-07 | textos legales | Fecha de «última revisión» de la información legal y validación del texto por el centro | Comisión / dirección | «Marc legal», chat | Campo visible en la página legal; se rellena al validar el texto |
| PEND-08 | contenido | Primera vaga real verificada: fecha/hora, convocante, motivos atribuidos y fuente oficial (P7: ninguna de momento) | Comisión (desde la organización convocante) | Hero (máquina de estados), calendario, chat, RSS, OG | Crear entrada en `src/content/vagues/` con `status: published`, `source: client`, `fontOficialUrl` y `verificatEl`; retirar o mantener el ejemplo marcado como ejemplo |
| PEND-09 | contenido | Puntos de concentración reales: dirección exacta y/o coordenadas, hora (P8: «ya lo haremos») | Comisión | `src/content/punts/*`, mapa (Fase 3) | Rellenar entradas de punts con `adreca`/`lat`/`lng`; sin coordenadas verificadas no aparecen en el mapa, solo en lista marcada |
| PEND-10 | contenido | URLs reales de redes sociales oficiales, si existen (P9: «no sé») | Comisión | `src/config/contact.ts` (`CONTACT.social`), footer, compartir | Rellenar solo URLs facilitadas; mientras tanto no se muestra ningún enlace social |
| PEND-11 | credenciales técnicas | Cuenta de hosting gratuita a nombre de adulto (dominio gratuito de prueba u otro) y plataforma elegida (P10) | Adulto titular (PEND-04) | Despliegue, funciones serverless (Fases 4-5) | Decidir plataforma (Cloudflare Pages / Netlify / Vercel) con el adulto; documentar en MANTENIMENT.md (Fase 7) |
| PEND-12 | credenciales técnicas | Proveedor de email, dominio alineado, registros SPF + DKIM + DMARC (P12: sin preferencia) | Adulto titular + comisión | Suscripciones (Fase 5), contacto (Fase 4) | Elegir proveedor con capa gratuita y servidores UE si es posible; paso a paso en este archivo y en MANTENIMENT.md |
| PEND-13 | credenciales técnicas | Clave de API de DeepSeek (P11: «creo que habrá una»), modelo y coste real estimado. NUNCA entregar la clave por chat ni por el repo | Cliente (a nombre del adulto, PEND-04) | Chat IA (Fase 4) | Guardar en variable de entorno `AI_API_KEY` del hosting (ver `.env.example`). En Fase 4, mientras no exista clave, plantear un modo simulado marcado como ejemplo |
| PEND-14 | textos legales | Responsable del tratamiento RGPD (una comisión de estudiantes no es persona jurídica) y email para ejercer derechos | Comisión con dirección/AMPA | Política de privacidad, suscripciones, contacto | Nombrar responsable (recomendación del encargo: acordarlo con dirección o AMPA) y reflejarlo en la política de privacidad |
| PEND-15 | textos legales | Redacción exacta validada del aviso para menores de 14 años en el alta de suscripción (LOPDGDD art. 7) | Centro / comisión | Formulario de suscripción (Fase 5) | Proponer un texto en Fase 5 y sustituirlo por el validado antes de publicar |
| PEND-16 | textos legales | Plazos de retención a validar: mensajes de contacto (propuesta 12 meses), registros de chat anonimizados (≤90 días), purga de bajas de suscripción (propuesta 30 días) | Comisión / centro | Privacidad, contacto, chat, suscripciones | Aplicar los plazos acordados en servidor/cron y reflejarlos en la política de privacidad |
| PEND-17 | decisiones de diseño | Identidad visual definitiva: monograma/símbolo CCV, favicon y variantes (P13: sin logo/colores del instituto) | Comisión (propuesta de diseño Fase 1) | Header, favicon, OG, comunicados PDF | Diseñar símbolo propio sencillo (6.4) y aprobarlo; los tokens de color ya están fijados en `tokens.css` |
| PEND-18 | decisiones de diseño | ¿Turnstile u otra protección anti-spam además de honeypot + tiempo mínimo? (sección 5.5) | Comisión / adulto técnico | Formulario de contacto (Fase 4) | Decidir en Fase 4; por defecto honeypot + tiempo mínimo + rate limit, sin fricción |
| PEND-19 | decisiones de diseño | Almacenamiento de suscriptores: SQLite/Turso, KV u opción no-code, con residencia de datos en la UE (sección 7) | Adulto titular + comisión | Suscripciones (Fase 5) | Decidir en Fase 5 sopesando RGPD/residencia; documentar exportación/backup |
| PEND-20 | credenciales técnicas | Variables de entorno completas de producción (IA, email SMTP, Turnstile si aplica): ver `.env.example` | Adulto titular | Hosting (Fases 4-5) | Rellenar en el panel del hosting; el repo solo contiene `.env.example` con valores ficticios |
| PEND-21 | contenido | Revisión de las traducciones al castellano y al inglés de PROPÒSIT y PROCÉS | Comisión | Home | Textos originales catalanes aportados e integrados literalmente; la comisión revisa y confirma o corrige las traducciones propuestas, marcadas pendientes. |
| PEND-22 | autorizaciones | Revisión anual de autorizaciones de miembros al cambiar la composición cada curso (sección 2.1) | Comisión entrante + centro | `src/content/membres/*` | Procedimiento en MANTENIMENT.md (Fase 7): rotación anual con `autoritzat` por alumno |
| PEND-30 | resuelto / alcance | Inglés confirmado por el cliente como tercer idioma completo | Cliente | Diccionario, rutas y futuras funcionalidades | Aplicado a la portada y a la infraestructura en Fase 1; todas las fases posteriores deben incluir CA/ES/EN y traducción de contenido real validada. |

## Pendientes de la Fase 1

- PEND-31 (resuelto): el cliente aportó los textos literales de PROPÒSIT y PROCÉS; se han integrado en catalán. La revisión de traducciones sigue en PEND-21.
- PEND-34: el texto de comunicación invita a consultar a miembros individualmente; por la norma de protección de menores, no se publica como vía de contacto directo. En Fase 4 se añadirá un canal genérico de la comisión.
- PEND-32: al publicarse una convocatoria real, aportar versión validada en los tres idiomas, fuente oficial y fecha de verificación; regenerar el sitio tras cada cambio editorial. Sin JavaScript, el estado es una instantánea de la última generación.
- PEND-33: revisar accesibilidad y rendimiento con herramientas y dispositivos reales en Fase 6; la prueba automática de estados no sustituye esa revisión.

## Avance de las fases 2–7

- PEND-35: `SITE_URL` debe ser el dominio HTTPS real. Hasta entonces no se generan RSS, enlaces canónicos ni hreflang absolutos. El RSS se ha probado con dominio reservado en un build aislado, no con el dominio final.
- PEND-36: probar visualmente el mapa Leaflet en navegadores y dispositivos con puntos reales verificados. La lista funciona sin JavaScript; el mapa solo conecta a OpenStreetMap después de que la persona lo active. No se han facilitado puntos reales.
- PEND-37: el chat actual es una simulación local de respuestas predefinidas, no un modelo de IA. Antes de conectar DeepSeek u otro proveedor hay que acordar plataforma, protección de claves, política de datos, coste, límites y revisión de seguridad; no se ha conectado ninguna API.
- PEND-38: no hay backend de contacto ni suscripción, ni almacenamiento ni double opt-in de producción. La página no recoge datos; concretar responsable RGPD, correo genérico, proveedor, plataforma y retención antes de implementarlos y activarlos.
- PEND-39: el comando `email:dryrun` solo usa direcciones reservadas; `json` y `smtp` son simulación sin envío y `mailpit` solo conecta a Mailpit local. La prueba con Mailpit real está pendiente; nunca usar datos personales para probar.
- PEND-40: antes de publicar, completar aviso legal, privacidad y cookies, revisión legal y NOFC; decidir cabeceras y CSP según hosting, probar mapa, lector de pantalla, teclado, Lighthouse/INP/CLS y SEO. El sitio usa `noindex` por defecto y las páginas legales son avisos de pendiente, no políticas completas.
- PEND-41: `check:editorial` protege frente a la versión Git base; en pull requests la CI usa el commit base. No protege contenido editado fuera de Git ni reemplaza la revisión humana. Las entradas publicadas deben versionarse antes de modificarlas.
- PEND-42: localizar automáticamente los errores 404 según el idioma requiere configurar el hosting; existen páginas localizadas y una página 404 genérica con enlaces, pero no redirección automática.
