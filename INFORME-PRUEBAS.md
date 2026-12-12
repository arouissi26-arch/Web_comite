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

### 3.4 El cuarto fallo: la IA parecía tonta (2026-12-12, tras la fusión)

Te encontraste esto en la web publicada:

| Escribías                           | Contestaba                                                |
| ----------------------------------- | --------------------------------------------------------- |
| «hola»                              | «Només puc respondre sobre la informació publicada…»      |
| «cuant falta para la siguinte vaga» | «Això no consta a la informació publicada en aquesta web» |

**No era el modelo.** El contexto llegaba perfecto: con la fecha del 11 de marzo
de 2027. Eran **dos reglas mías**, las dos de más:

1. **Un saludo se trataba como pregunta fuera de tema.** Y encima el código
   exigía **una fuente citada del índice** para responder. A un «hola» no se le
   puede citar ningún comunicado, así que se descartaba. Resultado: saludabas y
   te caía el regaño.

2. **La regla decía que la respuesta tenía que salir «LITERALMENTE» del
   contexto.** El contexto trae una fecha, no «cuántos días faltan». El modelo,
   obediente, decía «no consta». Nosotros ya teníamos la fecha y no sabíamos
   restar.

**Qué se ha hecho.**

- Los saludos («hola», «bon dia», «gràcies», «adéu»…) se reconocen como lo que
  son y se responden saludando. **Solo la palabra exacta**: «hola, quina vaga?»
  sigue siendo una pregunta y sigue necesitando su fuente. No es una puerta
  abierta.
- El prompt permite **calcular a partir de una fecha del contexto** (días que
  faltan, si es pronto…) y prohíbe inventarse una fecha que no esté.
- Se sigue exigiendo **fuente citada** para cualquier afirmación sobre el centro.

**Probado en pantalla, con el código real y un Groq de mentira que obedece al
prompt** (si el prompt no dejara claro el saludo, fallaría igual que el real):

| Ahora                               | Contesta                                                    |
| ----------------------------------- | ----------------------------------------------------------- |
| «hola»                              | «Hola! Puc ajudar-te amb la vaga, els comunicats…»          |
| «cuant falta para la siguinte vaga» | «La propera convocatòria és el 2027-03-11. Falten 88 dies.» |

### 3.5 ¿Y poner DeepSeek?

**No se puede, y no es criterio mío: está prohibido en el propio proyecto.**

- `CLAUDE.md`, línea 26: «El chat es solo Groq. `ai/chat.ts` no puede importar
  DeepSeek. Hay un test.»
- `AGENTS.md`, línea 35: DeepSeek solo puede usarse desde `ai/redactor.ts`, con
  texto de fuentes públicas. **Prohibido en chat, contacto y detector.**
- El test `deepseek-isolation.test.ts` cuenta **cada petición de red** durante
  una respuesta del chat y comprueba que ninguna va a api.deepseek.com. **17
  pruebas.** Si alguien lo conectara, se pone rojo.

Y el fallo de arriba **no era del modelo**: con el contexto correcto y el prompt
arreglado, Groq contesta bien. Cambiar de proveedor habría escondido el problema
sin resolverlo.

### 3.6 Lo que NO se ha probado del chat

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

Los **811** incluyen 9 que comprueban el diagnóstico del captcha caso por caso,
19 que fijan lo que el chat debe entender (la vaga, los saludos, «¿y cuándo?»,
«¿quién sois?») y 9 más del saludo y del cálculo de días.

| Comprobación                                      | Resultado                                          |
| ------------------------------------------------- | -------------------------------------------------- |
| Al entrar, el menú está ABIERTO y se puede plegar | Sí (cambió: antes salía plegado y no se veía nada) |
| Enlaces del menú, cada uno a su página            | Sí, 8 enlaces a 8 páginas                          |
| Vuelve a plegarse                                 | Sí, y la sección en la que estás queda marcada     |
| En las propuestas 2, 3 y 4 el menú sigue abierto  | Sí                                                 |
| Titulares a tamaño display                        | 40 px, peso 900, Archivo                           |
| El menú no se esconde al bajar                    | Queda a 74 px, justo bajo la cabecera (74 px)      |
| Modo oscuro (propuesta 4)                         | Fondo `rgb(17, 17, 14)`                            |
| Las cuatro propuestas cargan                      | Sí, las 8 páginas en cada una                      |

### Un fallo que costó encontrar

Los titulares del panel se quedaban a 12,84 px aunque la regla que los agranda
estaba escrita y presente en el HTML. La causa: los estilos del panel base los
genera Astro con una marca interna (`[data-astro-cid-…]`) que suma peso a la
regla, así que ganaba la del panel base aunque estuviera antes. Se arregló
dando una clase más al selector (`.adm.adm--1.adm--1`), sin `!important`.
Queda explicado en el propio código para que no vuelva a pasar.

## 4-ter. Suscriptores, tamaño y amarillo (2026-12-12, segunda tanda)

### Lo que pediste

«Muy chiquito, gris, falta amarillo, muy negro» y «una interfaz guapa para las
suscripciones, con gráficas, siguiendo la estética de la web».

### Lo que se midió antes de tocar nada

| Queja        | Medición                                     | Ahora                                          |
| ------------ | -------------------------------------------- | ---------------------------------------------- |
| Muy chiquito | las notas a **12,84 px**, el menú a 12,84 px | 17 px y 17 px                                  |
| Gris         | notas en `rgb(95,94,87)`                     | `rgb(58,58,52)`, más oscuro                    |
| Sin amarillo | **0,1 %** de la pantalla en amarillo         | **2,7 %**                                      |
| Muy negro    | —                                            | papel cálido; el negro solo en la cifra grande |

La cabecera ahora lleva la banda amarilla de la web, y las cifras van en
display a 80 px sobre banda amarilla.

### Suscriptores

Sección nueva con datos **reales** de la base: confirmados, pendientes,
bajas, idioma, confirmaciones por día en 14 días y últimas altas. **No se
selecciona ni un correo**: el panel solo cuenta.

### Tres fallos que encontré y arreglé

1. **8 de los 14 enlaces del menú no llevaban a ninguna parte.** El menú
   anunciaba 14 secciones y la página solo tenía 7. Se pulsaba y no pasaba
   nada. Además había 2 secciones que existían y no estaban en el menú.
   Ahora: 8 enlaces, 8 secciones, y el script de capturas **falla** si vuelve
   a haber un enlace a la nada.
2. **La gráfica decía «confirmaciones» pero contaba altas.** Salía 19 donde
   había 12. Ahora el pie dice las dos cifras por separado, sin ambigüedad.
3. **En el modo oscuro (propuesta 4) el titular era negro sobre negro: 1,00:1.**
   Ilegible. Corregido a 17:1. Y las cifras salían grises sobre amarillo.

### Comprobado

| Comprobación                        | Resultado                                                |
| ----------------------------------- | -------------------------------------------------------- |
| Las barras se rellenan de verdad    | 145 px de 277 (52 %) y 133/288 (46 %), que son los datos |
| 8 enlaces del menú abren su sección | 8/8                                                      |
| Anclas rotas en toda la página      | ninguna                                                  |
| Estado vacío (hoy no hay nadie)     | «Encara no hi ha cap subscripció», sin gráfica muda      |
| Contraste del modo oscuro           | peor caso 11,5:1 (AA pide 4,5:1)                         |
| Las cuatro propuestas cargan        | 8 secciones cada una                                     |

`verify` verde · **811 tests** · **17/17 botones** · chat multi-mensaje 3/3.

## 5. Lo que NO hemos probado todavía (y por qué)

Esto es lo que pedías: la lista honesta de lo que sigue sin verificar.

### No se puede probar sin las cuentas

1. **Un correo real de Brevo.** Ni una entrega, ni un rebote, ni una queja.
   Sin dominio no hay forma: no se ha llamado a Brevo ni una vez.
2. **El captcha de Cloudflare** de verdad. Nunca se ha resuelto un desafío real.
3. **Una respuesta real de Groq** con `openai/gpt-oss-120b`. El código llama y
   valida el modelo, pero **nunca se ha ejecutado contra el servicio**.
4. **DeepSeek** (el redactor de reserva). Está desactivado a propósito.
5. **Telegram de punta a punta**: bot, webhook, botones de aprobar.
6. **La publicación en GitHub** desde el panel: nunca se ha hecho un commit real
   desde ahí.

### No se puede probar sin personas

7. **El enlace mágico completo.** Se envía y responde, pero **nadie ha recibido
   el correo y pulsado el enlace**, porque no hay correo.
8. **La triple aprobación con tres personas distintas.** El código existe y hay
   tests, pero **tres personas no lo han usado**.
9. **La baja de un suscriptor** por el enlace del correo. Sin correo, no hay
   enlace.

### No se ha probado en condiciones reales

10. **Móvil de verdad.** Todo se ha mirado en un navegador de escritorio
    automatizado. No se ha usado un teléfono.
11. **Lector de pantalla.** Hay comprobaciones automáticas de contraste y
    estructura, pero **nadie con lector de pantalla lo ha usado**.
12. **Navegadores distintos de Chromium.** No se ha probado en Safari ni en
    Firefox.
13. **Carga alta.** No se ha lanzado nada con mucha gente a la vez.
14. **Vercel en producción real.** Los despliegues pasan los controles, pero no
    se ha navegado por la versión publicada con datos de verdad.

### Decisiones que dependen de ti o del centro

15. **Quién es el responsable legal de los datos** (la comisión no es una
    persona jurídica).
16. **Autorización de las familias** para apellidos y fotos de menores.
17. **Revisión del aviso legal** por parte del centro.
18. **Quién es el adulto titular** de las cuentas y del dominio.
19. **Idioma inglés**: existe en otras ramas, no aquí. Decidir si se quiere.

---

## 6. Qué te recomiendo hacer ahora

1. **Entra en `admin-1` a `admin-4` y elige.** Es lo único que bloquea al
   siguiente paso. Tarda cinco minutos.
2. **Pásame el ganador** y dejo el panel con ese aspecto (y quito el selector).
3. Lo siguiente con más impacto real es **el dominio**, porque desbloquea
   correo, avisos y suscripciones de golpe.

---

## 7. La frase corta

> Funciona todo lo que no necesita a nadie más: la web, el panel, la base de
> datos, los 17 botones y la primera puesta en marcha. **No funciona nada que
> necesite correo, y no funciona porque falta el dominio.** Lo no probado está
> en la lista de arriba, sin adornos.
