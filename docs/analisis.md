# Análisis de dirección de arte — CCV

**Uso real.** Casi todas las visitas llegan de un enlace reenviado por WhatsApp:
miniatura, titular de dos líneas y **un dato**. Se abren con prisa y una mano.
La pregunta es _¿hay huelga, cuándo y qué me afecta?_. Familias y profesorado
llegan de escritorio buscando procedimiento y fuente. Por eso: el dato primero a
escala de cartel, texto largo después, nada que rompa a 320 px.

**Riesgos.** Parecer trabajo de clase se evita con retícula visible, numeración
oficial 01–06, sellos con forma propia y reglas de 6/2/1 px en vez de sombras.
Parecer partidista, con cero imperativos, el rojo reservado a la urgencia y el
amarillo atado solo a datos verificables.

**Veredicto.** Mantengo concepto, marcador como único acento, tensión
escala/peso frente a rigor serif y hero-cartel. Refino cuatro cosas: (1) la cifra
se calcula con container queries, no con tamaño fijo, para que «999» y «13:00»
quepan a 320 px; (2) en _finalitzada_ y _cancel·lada_ la cifra desaparece y manda
la fecha, porque «00 dies» no es un dato; (3) el cartel urgente lleva texto
blanco: tinta sobre `--alert` mide 3,76:1 y no pasa; (4) se añade `--alert-deep`
para el rojo como texto (6,70:1) y se oscurece el hairline, casi invisible.

El riesgo «apuntes de clase» lo controla la forma, no el color: banda plana bajo
la línea base, sin rotación ni trazo a mano, una sola por vista. El preset más
cercano es el _editorial suizo_; me alejo en que aquí el peso extremo es el
mensaje, el acento es funcional y la web es una máquina de estados.
