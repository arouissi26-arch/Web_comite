# CCV — contrato visual

## 1. Análisis y veredicto
La visita típica empieza en una previsualización de WhatsApp y continúa con una mano en una pantalla pequeña: estado, fecha y fuente deben poder identificarse antes de leer. Familias y profesorado necesitan la misma información ampliada en escritorio. El riesgo es parecer un trabajo de clase o una organización partidista; ni lo uno ni lo otro corresponde a una comisión informativa. El preset más cercano es el editorial suizo: rejilla, tinta y tipografía como estructura; nos alejamos de su neutralidad fría con escala de cartel y un único subrayado funcional. Se mantiene «El comunicat subratllat»: peso y escala aportan energía sin reclamar adhesión; numeración, lectura serif y reglas aportan rigor. El riesgo de «apuntes de clase» se controla con bandas rectas a sangre, sin trazos manuales, y disciplina de uso. No se emplea rojo de protesta: se reserva a urgencia real. Ajuste aprobado: en el cartel urgente la banda es blanca sobre rojo, no amarilla, para mantener el texto legible y evitar dos acentos; sigue marcando solo la fecha. La banda blanca no redefine el token amarillo. La maqueta muestra datos ficticios claramente identificados.

## 2. Wireframes de intención (no son páginas finales)
Rejilla 4/8/12 columnas; márgenes 16/32/48 px, gutters 16/24/24 px, ancho máximo 1360 px. Móvil 390 px (4 columnas); escritorio 1440 px (12 columnas). Alturas orientativas: manda el contenido, nunca se fija una altura que lo recorte. El menú móvil permanece hasta 1023 px.

### Home: programada y urgente
```text
390 / programada                         1440 / programada
┌────────────────────┐                   ┌──────────────────────────────────────────────┐
│ CCV             ☰  │ cabecera ≈64      │ CCV    01 Inici  02 Calendari …         CA/ES│
├━━━━━━━━━━━━━━━━━━━━┤                   ├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤
│ Falten             │                   │ Falten                  │ [CONVOCADA]         │
│ 120                │ número izq.       │ 120                     │ Información         │
│ hores              │ ≈280–400 alto     │ hores                   │ Data / CTA →        │
│ [CONVOCADA]        │                   ├══════════════════════════════════════════════┤
│ datos / CTA →      │                   │ FECHA + HORA / banda a sangre, ancho total  │
├════════════════════┤                   └──────────────────────────────────────────────┘
│ FECHA + HORA       │ banda a sangre    cuerpo ≈450–600; número 7 col / datos 5 col
└────────────────────┘
│ 01 Estat           │                   barra compacta tras salir el cartel: estado + fecha
│ 02 Calendari    →  │                   (solo futura isla; sin duplicar anuncios a lectores)
│ 03 Comunicats   →  │                   resto: resumen / franja tinta / suscripción corta
│ sección tinta      │                   espacios s / l / xs distintos
│ subscripció corta  │
└────────────────────┘
390 / urgente                            1440 / urgente
┌────────────────────┐                   ┌──────────────────────────────────────────────┐
│ BANNER URGENT      │ global, rojo      │ BANNER GLOBAL: estado + dato + enlace         │
│ CCV             ☰  │                   ├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤
│ Falten             │ cartel rojo       │ Falten                  │ [URGENT]           │
│ 24                 │ texto blanco      │ 24                      │ datos / CTA →      │
│ hores / [URGENT]   │                   │ hores                   │                    │
│ datos / CTA →      │                   ├══════════════════════════════════════════════┤
│ FECHA + HORA       │ banda blanca      │ FECHA + HORA / blanco a sangre               │
└────────────────────┘                   └──────────────────────────────────────────────┘
```
La cuenta atrás, la barra persistente y el banner global son especificaciones, no funcionamiento implementado. La máquina futura calcula programada, urgente (<48 h), en curso, finalizada, cancelada y sin convocatoria con datos y zona horaria explícitos; «pendiente» es un sello de datos no confirmados, no un séptimo cartel.

### Calendario
```text
390                               1440
│ 02 Calendari          │         │ 02 Calendari de vagues              │ 12 col
│ Título                │         │ Título                    Introducción│
│ filtros accesibles    │         │ filtros / leyenda                    │
├━━━━ cronología ━━━━━━━┤         ├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤
│ fecha  [CONVOCADA]    │         │ fecha (3) │ estado + título (6) │ →  │
│ detalle            →  │         ├──────────────────────────────────────┤
│ fecha  [FINALITZADA]  │         │ fecha (3) │ estado + detalle (6) │ →  │
└───────────────────────┘         └──────────────────────────────────────┘
```
Filas cronológicas, sin tarjetas; márgenes s y sección m, fechas canceladas tachadas.

### Detalle de comunicado
```text
390                               1440
│ 03 Comunicats         │         │ 03 / COMUNICAT 001       Descargar PDF│
│ Comunicat 001         │         ├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤
│ Título                │         │ Título (8 col) │ fecha, estado, PDF  │
│ fecha / PDF          │         │ texto serif    │ (4 col)             │
├━━━━ texto serif ━━━━━━┤         │ máximo 62ch   │                     │
│ párrafos              │         ├──────────────────────────────────────┤
│ Registro de cambios   │         │ Registro de cambios visible           │
└───────────────────────┘         └──────────────────────────────────────┘
```
Número oficial correlativo; nunca editar en silencio; registro público y PDF futuro mediante print CSS.

### Mapa
```text
390                               1440
│ 04 Mapa               │         │ 04 Mapa de punts de concentració      │
│ título / contexto     │         ├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤
│ mapa ≈300 alto        │         │ mapa (8 col) │ lista accesible (4)   │
│ controles / atribución│         │ controles    │ fecha / lugar         │
│ lista textual puntos  │         │ atribución   │                       │
└───────────────────────┘         └──────────────────────────────────────┘
```
Leaflet/OSM posteriormente, atribución y alternativa textual; sin necesidad de clave de pago. Ningún punto inventado.

### Chat
```text
390                               1440
│ 05 Xat amb IA         │         │ 05 Xat amb IA                         │
│ [Interacció amb IA]   │         ├━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┤
│ advertencia permanente│         │ transparencia permanente              │
│ conversación serif    │         │ conversación (8 col) │ contexto (4) │
│ campo + enviar        │         │ campo + enviar       │               │
└───────────────────────┘         └──────────────────────────────────────┘
```
Etiqueta de transparencia siempre visible (Reglamento UE 2024/1689 art. 50.1); simulación local y conexión API futura, no implementadas aquí.

### Menú móvil abierto
```text
390                               1440
│ CCV            Tancar │         │ menú horizontal 01–06; no overlay    │
├━━━━━━━━━━━━━━━━━━━━━━━┤         └──────────────────────────────────────┘
│ 01  Inici           → │         ancho de móvil, panel completo bajo
│ 02  Calendari       → │         cabecera; filas ≥44 px y foco visible.
│ 03  Comunicats      → │         Al abrir: foco gestionado y Escape cierra.
│ 04  Mapa            → │
│ 05  Xat amb IA      → │
│ 06  Contacte        → │
│ Català / Castellano   │
└───────────────────────┘
```

## 3. Sistema congelado
**Fuente única:** `src/styles/tokens.css`. Los colores solo aparecen como hex allí; los valores siguientes son documentación de roles. Cambios requieren actualizar ambos y ejecutar `npm run check:tokens`.

### Color y contraste
| Token | Hex | Uso |
|---|---|---|
| paper | #F4F3EE | fondo y texto sobre tinta |
| paper-sunk | #E9E8E1 | paneles y campos |
| ink | #11110E | texto, reglas, superficies invertidas |
| ink-soft | #3A3A34 | texto secundario |
| ink-mute | #66655C | metadatos, sello finalizado |
| mark | #FFD60A | relleno del dato clave y foco sobre tinta |
| alert | #D6281C | solo urgencia real <48 h |
| on-alert | #FFFFFF | texto y banda sobre alerta |
| focus | ink | foco normal; mark sobre superficies invertidas |

Ratios WCAG calculados: ink/paper **17,02**, ink/paper-sunk **15,40**, ink-soft/paper **10,30**, ink-soft/paper-sunk **9,32**, ink-mute/paper **5,28**, ink-mute/paper-sunk **4,77**, paper/ink **17,02**, mark/ink **13,40**, ink/mark **13,40**, on-alert/alert **5,02**, mark/alert **3,56**, paper/alert **4,52**. Ink/alert es **3,76**: suficiente únicamente para UI grande, no para texto normal; se prohíbe texto tinta sobre alerta. Focus normal ink/paper 17,02; foco invertido mark/ink 13,40 y mark/alert 3,56. Texto ≥4,5:1; texto grande, límites de UI y foco ≥3:1 frente a superficies adyacentes. En otras combinaciones comprobar ambos lados del contorno.

### Tipografía
Archivo Variable normal, wght 100–900 y wdth 62–125 comprobados en `fvar` del WOFF2 `standard` de Fontsource. Display y números: 800–900, 62–75%; UI: 600–700, 100%. Newsreader Variable normal, 400–500 para textos largos; su archivo soporta 200–800. Ambos tienen `tnum` en GSUB del subset latin; fechas y cuenta atrás usan `tabular-nums`. Cmap verificado: latin cubre à è é í ò ó ú ç ï ü ñ y U+00B7; latin-ext cubre U+0140 (ŀ), por tanto se cargan complementariamente. `l·l` es l + U+00B7 + l; también se prueba `ŀl`. Dos familias autoalojadas, `font-display:swap`, sin solicitudes a Google; cero precargas (máximo permitido: dos). Los fallback locales con size-adjust y overrides son estimaciones, no prueba de CLS: medir con fuentes frías en dispositivos reales antes de publicar. Los subsets variables incluyen el rango completo, no pesos estáticos separados: evita duplicar archivos de ancho/peso y permite ambos ejes.

Escala fluida `--step--1` a `--step-6` en tokens; 6 reservado a números; 5 gran titular; 4–2 titulares; 1 entradilla; 0 cuerpo; -1 metadatos. `--measure` limita texto largo a 62ch. `--line-tight`, `--line-heading`, `--line-body` y `--tracking-tight` controlan ritmo y condensación. Los tres dígitos del hero deben verificarse en 320 px con carga de fuentes y fallback; no asumirlo por el clamp.

### Espacio y estructura
`--space-1` a `--space-36`: múltiplos de 4 px para componentes; `--section-xs/s/m/l`: ritmos de sección (suscripción corta, bloque convencional, bloque largo y sección invertida respectivamente). `--gutter`, `--margin`, `--container`, `--columns` gobiernan la rejilla; breakpoints literales 768, 1024 y 1440 px. Una sección de home a sangre en tinta, suscripción deliberadamente corta; variar paddings. `--rule-heavy`, `--rule`, `--hairline`: 6/2/1 px. `--radius-0` para superficies; `--radius-ui` 2 px solo botones/campos. `--tap` mínimo 44 px. `--focus-offset` separa el indicador visible.

### Marcador, estados y movimiento
Una sola banda dominante por vista, rectangular y plana, a sangre cuando sea estructural. Resalta fecha, hora o lugar; nunca decoración ni texto amarillo sobre paper. En urgencia, fecha en banda blanca con texto alerta para contraste; resto del cartel rojo con texto blanco. No usar amarillo y blanco como bandas dominantes simultáneas. Sellos: CONVOCADA tinta; URGENT alerta con blanco; EN CURS amarillo con tinta; PENDENT DE CONFIRMAR borde discontinuo; FINALITZADA contorno atenuado; CANCEL·LADA contorno y fecha tachada. Texto de sello distingue siempre el estado; solo sellos pueden ser mayúsculas como etiquetas. Los números de navegación no son eyebrows.

`--dur-fast/base/slow` y `--ease-out/inout` reservan transición para foco/hover, apertura de menú y entrada de barra de estado; no animar la cuenta atrás ni cambios de estado urgentes, ni obstaculizar lectura. Respetar `prefers-reduced-motion`; cambios de estado anunciados sin interrupciones repetitivas.

### Voz, iconos e imágenes
Neutral, informativa y de mediación; sin imperativos de captación ni posicionamiento partidista. El propósito y proceso oficiales deben conservarse literalmente. Miembros siempre «Nom + inicial del cognom — curs». Iconos propios SVG de trazo cuadrado 2 px (menú, descarga, externo, punto, flecha), con nombre accesible cuando comuniquen algo. Sin librerías de iconos, stock ni fotos de personas. El material visual es tipografía, reglas, mapa y futura OG tipográfica; no inventar convocatorias ni puntos. OG y hreflang requieren dominio real; no inventarlo.

### Anti-patrones
Sin degradados, sombras, glassmorphism, radios >2 px, hero centrado con badge, grids de tarjetas idénticas, eyebrows en mayúsculas, iconos genéricos ni stock. Sin color como única señal. Evitar texto de marketing y falsa urgencia.

## Correcciones aprendidas
