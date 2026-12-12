# Informe: qué funciona, qué no, y qué queda por probar

**Fecha:** 2026-12-12 · Todo lo que dice «funciona» aquí se ha **probado**, no supuesto.

---

## 1. El panel: una portada y una página por cada cosa del menú

Entras en `/ca/admin/` y lo primero que ves es la **portada**: las cuatro cifras
que importan y ocho tarjetas, una por cada cosa del menú. Cada tarjeta lleva a
**su propia página**, no a un trozo de una página larga.

| Cosa del menú        | Su página                 | Qué hay dentro                                     |
| -------------------- | ------------------------- | -------------------------------------------------- |
| Esborranys pendents  | `/ca/admin/esborranys/`   | Los comunicados escritos y sin aprobar             |
| Subscriptors         | `/ca/admin/subscriptors/` | Cifras, gráficas, en qué idioma se apunta la gente |
| Interruptor del xat  | `/ca/admin/xat/`          | Encender o apagar el chat                          |
| Requisits del centre | `/ca/admin/requisits/`    | Las reglas que se aplican a los comunicados        |
| Membres del comitè   | `/ca/admin/membres/`      | Quién está, quién aprueba, dar de baja y reactivar |
| Migracions           | `/ca/admin/migracions/`   | Poner al día la base de datos                      |
| Configuració         | `/ca/admin/config/`       | Qué le falta a la web para funcionar               |
| Sessió               | `/ca/admin/sessio/`       | Quién eres y cerrar sesión                         |

**El diseño de siempre (el 1) es el que sale.** No hay que elegir nada al entrar.
Los otros tres (`?disseny=2`, `?disseny=3`, `?disseny=4`) siguen ahí para mirar,
pero no se eligen solos.

**Comprobado en un navegador de verdad:**

- Sin sesión, entrar en cualquiera de las ocho lleva al formulario de entrada.
  No se ve nada de dentro.
- Con sesión, las ocho cargan (código 200), con su título correcto y su nombre
  marcado en el menú.
- Al apagar el interruptor del chat, vuelves **a la página del interruptor**,
  no a la portada. Lo mismo al encenderlo.
- Las cuatro formas de verlo funcionan en las páginas nuevas; la 4 (de noche)
  tiene fondo `rgb(17, 17, 14)` (medido, no mirado).

**Las cifras de Subscriptors son de verdad:** con datos de prueba salieron
12 confirmados, 7 pendientes y 2 bajas, las barras de idioma llenas en
proporción (Castellà 10, Català 9) y el gráfico de los últimos 14 días con una
columna por día. La tabla enseña **como mucho 8 altas y ningún correo**.

---

## 2. El captcha de Cloudflare: por qué fallaba y qué hay que hacer

Esto es lo que más tiempo te hizo perder, así que va explicado entero.

### Qué pasaba

La web usa **Cloudflare Turnstile** para que los formularios (contacto y
suscripción) no los rellenen robots. Necesita **dos claves**:

| Variable                    | Para qué sirve                                   | Dónde se usa            |
| --------------------------- | ------------------------------------------------ | ----------------------- |
| `PUBLIC_TURNSTILE_SITE_KEY` | Que el navegador pueda **pintar** el widget      | Al **construir** la web |
| `TURNSTILE_SECRET_KEY`      | Que el servidor pueda **comprobar** la respuesta | Cada petición           |

La palabra `PUBLIC_` no es adorno: Astro mete esa clave **dentro del HTML en el
momento de construir**. Si la añades a Vercel **después** del último despliegue,
el HTML que ya está publicado no la tiene, y el widget no aparece por ningún
lado. Guardar la variable **no cambia** la web que ya está en pie.

### Qué hay que hacer, en orden

1. Cloudflare → **Turnstile** → tu sitio (`web-comite`). Copia la **Site Key**
   (empieza por `0x4A…`) y la **Secret Key**.
2. Vercel → tu proyecto → **Settings → Environment Variables**. Añade las dos,
   en **Production**:
   - `PUBLIC_TURNSTILE_SITE_KEY` = la Site Key (la tuya es `0x4AAAAAAGrgh8gFVgZoJVUf`)
   - `TURNSTILE_SECRET_KEY` = la Secret Key
3. **Pulsa Redeploy.** Este es el paso que faltaba. Sin él, la clave está
   guardada pero la web publicada no la conoce.
4. Entra en `/ca/admin/config/` y mira el recuadro **«El captcha»**. Te dirá en
   qué estado está: sin nada, a medias, de prueba, con forma rara o correcto.

### Ahora el panel te lo dice solo

En `/ca/admin/config/` hay un recuadro nuevo que **diagnostica** el captcha. No
dice «falta una variable»: dice cuál, qué consecuencias tiene y qué hacer. Los
casos que reconoce, **todos probados**:

| Situación                                          | Lo que te dice                              |
| -------------------------------------------------- | ------------------------------------------- |
| No hay ninguna de las dos                          | «El captcha no está configurado» + 3 pasos  |
| Hay Site Key pero no Secret Key                    | «Está a medias: falta la clave secreta»     |
| Hay Secret Key pero no Site Key                    | «Está a medias: falta la clave pública»     |
| La clave es una de las de **prueba** de Cloudflare | «La clave es de PRUEBA: no protege de nada» |
| La clave no empieza por `0x4A`                     | «Tiene una forma rara: se copió mal»        |
| Las dos están y la clave es buena                  | «El captcha está configurado»               |

Con tu clave real (`0x4AAAAAAGrgh8gFVgZoJVUf`) el recuadro dice **«El captcha
está configurado»**: comprobado arrancando la web con esa clave.

### Aviso también al construir

El build de la web (`npm run build`) avisa si la clave no está o si está puesta
pero **no aparece en el HTML** — es decir, exactamente el caso «la puse y no
redesplegué». Probado con los tres casos:

- sin clave → aviso de que falta;
- con clave en el entorno y sin redesplegar → aviso de que hay que redesplegar;
- con clave y construyendo de nuevo → «clave presente y en el HTML».

---

## 3. El chat: los tres fallos que te encontraste

Los tres se han reproducido, arreglado y **probado**. Aquí va qué pasaba, sin
tecnicismos.

### 3.1 «¿Cuál es la vaga más cercana?» → «no consta»

**Qué pasaba.** Para buscar la respuesta, el asistente quitaba de la pregunta
las palabras «que no importan». Y en esa lista estaban, por error, justo las
que sí importan: **«vaga», «convocatòria», «comunicat» y «web»**. Así que
«hola, ¿cuál es la vaga más cercana?» se quedaba en «cuál, más, cercana» —
palabras que no aparecen en ningún comunicado— y no encontraba nada.

Era como buscar un libro en la biblioteca **tirando a la basura el título** y
buscando solo por el color de la portada.

**Qué se ha hecho.**

- Las palabras del tema ya no se descartan.
- «Hola», «bon dia», «buenas»… se reconocen como saludo y no ensucian la
  búsqueda.
- «Cercana», «propera», «próxima», «aviat»… se traducen a «la que viene
  ahora», y el sistema elige la convocatoria **más próxima en el tiempo**.
- Un pequeño diccionario empareja las palabras de los dos idiomas: «huelga» con
  «vaga», «aturada» con «paro», «comunicado» con «comunicat».
- «¿Quién sois?» / «¿qui sou?» encuentran la presentación de la comisión.

**Probado.** Con el código de verdad y un Groq de mentira que apunta lo que
recibe, la pregunta «hola, quina és la vaga més propera?» manda a la IA este
contexto:

> `[vagues/2027-03-11-exemple] Aturada 2027-03-11 · Punts de concentració:
Plaça de la Universitat (10:00)…`

Antes de arreglarlo, ese contexto iba **vacío**. Hay **19 pruebas** que fijan
cada caso.

### 3.2 «Solo puedo mandar un mensaje y tengo que recargar»

**Qué pasaba.** Cloudflare da un «pase» por mensaje y **cada pase sirve una sola
vez**. El chat pedía el pase al cargar la página y no volvía a pedir otro: el
primer mensaje pasaba y el segundo se rechazaba siempre. La página no recargaba
sola, así que parecía que el chat «se había roto».

**Qué se ha hecho.** Antes de cada mensaje se pide un pase nuevo y se **espera
a que llegue** (mirando el campo, no con una espera a ciegas que fallaría en un
móvil lento).

**Probado.** Con un Cloudflare de mentira que se comporta igual (pase de un solo
uso): tres mensajes seguidos, **tres pases distintos**. Está en
`npm run chat:multi`.

### 3.3 «Y cuando digo “¿y cuándo es?” contesta que no consta»

**Qué pasaba.** La segunda pregunta de una conversación casi nunca se entiende
sola. «¿Y cuándo es?», «¿y dónde?», «¿i on?» no contienen ningún tema, así que
la búsqueda no encontraba nada aunque la respuesta acabara de estar en pantalla.

**Qué se ha hecho.** Cuando la pregunta es corta y **no nombra nada concreto**,
se busca junto con la pregunta anterior. Si nombra algo («¿y el comunicado 3?»),
**no se mezcla**, para no acabar hablando de la vaga cuando preguntabas por un
comunicado.

**Probado.** La conversación completa, con el código real:

| Tú dices                            | El asistente contesta                                                    |
| ----------------------------------- | ------------------------------------------------------------------------ |
| hola, quina és la vaga més propera? | la convocatòria de l'11 de març del 2027, amb la Plaça de la Universitat |
| i quan és?                          | lo mismo (antes: «no consta»)                                            |
| de què va el comunicat 2            | el comunicat que toca                                                    |

### 3.4 Lo que NO se ha probado del chat

La IA de verdad (Groq) **no se ha llamado**: está prohibido en este entorno y
además la clave anterior está comprometida. Lo que sí está probado es que el
asistente recibe el contexto correcto y que la respuesta, cuando llega del
modelo, se valida contra el índice. La primera respuesta real de Groq hay que
verla en la web publicada, con la clave nueva.

---

## 4. Lo que sigue sin poder probarse (y por qué)

Esto es importante y no me lo callo. **Ninguna de estas cosas se ha probado
contra el servicio de verdad**, porque en este entorno no hay red hacia esos
servicios, ni dominio, ni correo:

1. **El despliegue de Vercel.** No hay acceso a la URL publicada. Lo que sí está
   probado es que el proyecto construye y que las páginas se generan.
2. **El captcha contra Cloudflare de verdad.** El widget y la comprobación del
   servidor están hechos y probados con dobles; la llamada real a
   `challenges.cloudflare.com` no se ha hecho.
3. **El correo (Brevo).** No hay dominio `cefa.cat` ni correo. Los envíos están
   probados con un doble que apunta lo que se habría enviado.
4. **La IA del chat (Groq).** Probado con respuestas preparadas; la llamada real
   al modelo no se ha hecho.
5. **Telegram.** Sin conectar, como pediste.
6. **GitHub desde el panel.** Sin conectar.
7. **El dominio `cefa.cat`.** No comprado todavía; la web se construye con esa
   dirección puesta, pero no resuelve.
8. **Copias de seguridad de Turso.** No se ha probado una restauración real.

Cuando alguna de estas se pueda probar de verdad, hay que volver aquí y
cambiar la línea. Mientras, se quedan como **NO PROBADO**.

---

## 5. Pruebas automáticas que se pasan antes de publicar

Cada vez que se cambia algo, se ejecuta una batería. Si algo se rompe, no se
publica. Ahora mismo:

| Prueba                                       | Resultado         |
| -------------------------------------------- | ----------------- |
| Comprobación de tipos y formato (`verify`)   | ✅ pasa           |
| Tests automáticos                            | ✅ **780 de 780** |
| Botones y enlaces del panel, de verdad       | ✅ **16 de 16**   |
| Las ocho páginas del panel, con y sin sesión | ✅ **8 de 8**     |
| Presupuesto de peso de la web                | ✅ dentro         |
| Aviso del captcha al construir               | ✅ avisa bien     |

Los **802** incluyen 9 que comprueban el diagnóstico del captcha caso por caso
y 19 que fijan lo que el chat debe entender (la vaga, los saludos, «¿y
cuándo?», «¿quién sois?»).
