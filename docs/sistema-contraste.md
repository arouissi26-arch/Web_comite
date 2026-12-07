# Tabla de contrastes (generada)

> No editar a mano: la genera `npm run check:tokens` con la fórmula WCAG 2.2.
> Si un par cambia, el script falla antes de que llegue a producción.

| Par | Primer plano | Fondo | Ratio | Mínimo | Resultado |
| --- | --- | --- | ---: | ---: | --- |
| tinta sobre papel | `--ink` #11110e | `--paper` #f4f3ee | 17.02:1 | 4.5:1 | pasa |
| tinta suave sobre papel | `--ink-soft` #3a3a34 | `--paper` #f4f3ee | 10.30:1 | 4.5:1 | pasa |
| tinta atenuada sobre papel | `--ink-mute` #66655c | `--paper` #f4f3ee | 5.28:1 | 4.5:1 | pasa |
| tinta atenuada sobre panel | `--ink-mute` #66655c | `--paper-sunk` #e9e8e1 | 4.77:1 | 4.5:1 | pasa |
| papel sobre tinta (invertido) | `--on-ink` #f4f3ee | `--ink` #11110e | 17.02:1 | 4.5:1 | pasa |
| blanco sobre alerta | `--on-alert` #ffffff | `--alert` #d6281c | 5.02:1 | 4.5:1 | pasa |
| tinta sobre marcador | `--on-mark` #11110e | `--mark` #ffd60a | 13.40:1 | 4.5:1 | pasa |
| alerta profunda sobre papel | `--alert-deep` #a81a12 | `--paper` #f4f3ee | 6.70:1 | 4.5:1 | pasa |
| alerta profunda sobre panel | `--alert-deep` #a81a12 | `--paper-sunk` #e9e8e1 | 6.06:1 | 4.5:1 | pasa |
| marcador sobre tinta (acento invertido) | `--mark` #ffd60a | `--ink` #11110e | 13.40:1 | 4.5:1 | pasa |
| foco sobre papel (UI) | `--focus-on-paper` #11110e | `--paper` #f4f3ee | 17.02:1 | 3:1 | pasa |
| foco sobre tinta (UI) | `--focus-on-ink` #ffd60a | `--ink` #11110e | 13.40:1 | 3:1 | pasa |
| regla fuerte sobre papel (UI) | `--ink` #11110e | `--paper` #f4f3ee | 17.02:1 | 3:1 | pasa |
| hairline sobre papel (decorativo) | `--line-soft` #b9b7ab | `--paper` #f4f3ee | 1.81:1 | 1.8:1 | pasa |
| borde de campo sobre panel (UI) | `--border-input` #66655c | `--paper-sunk` #e9e8e1 | 4.77:1 | 3:1 | pasa |
| tinta sobre alerta (prohibido) | `--ink` #11110e | `--alert` #d6281c | 3.76:1 | 4.5:1 | prohibido (correcto) |
| marcador sobre papel (prohibido como texto) | `--mark` #ffd60a | `--paper` #f4f3ee | 1.27:1 | 4.5:1 | prohibido (correcto) |
