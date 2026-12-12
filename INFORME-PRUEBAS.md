# Informe: qué funciona, qué no, y qué queda por probar

**Fecha:** 2026-12-12 · Todo lo que dice «funciona» aquí se ha **probado**, no supuesto.

---

## 1. Los cuatro diseños del panel (lo que pediste)

Entra y elige. Cada uno es la misma página con distinto aspecto:

| Dirección               | Qué es                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `.../ca/admin/admin-1/` | **Mesa de trabajo** — menú fijo a la izquierda, contenido a la derecha              |
| `.../ca/admin/admin-2/` | **Hoja de servicio** — secciones numeradas 01, 02, 03… como un documento de oficina |
| `.../ca/admin/admin-3/` | **Cartel** — cabecera negra, banda amarilla, titulares grandes                      |
| `.../ca/admin/admin-4/` | **De noche** — modo oscuro, el amarillo como única luz                              |
| `.../ca/admin/`         | El panel de siempre, **sin tocar**                                                  |

Arriba de cada propuesta hay un selector `1 2 3 4` para saltar entre ellas y un
enlace «Tornar al panell normal».

**Importante:** los cuatro son el **mismo panel**, no copias. La contraseña, los
permisos, el botón de aprobar y todo lo demás funcionan igual en los cuatro.
Cambiar el aspecto no puede romper una comprobación de seguridad porque no hay
cuatro copias que puedan separarse.

**Comprobado en un navegador de verdad:** las cuatro cargan, las siete secciones
aparecen, y el modo oscuro tiene fondo `rgb(17, 17, 14)` (medido, no mirado).

Dime cuál te gusta y esa se queda.

---

## 2. Lo que funciona (probado hoy)

### Todas las páginas

**26 de 27 direcciones responden bien** en catalán y castellano, incluidas las
fichas de comunicado. La que falla es `robots.txt`, y solo en el servidor de
pruebas: en el sitio publicado sí existe (lo genera el build).

### Panel: 15 de 15 botones

Se ha pulsado cada botón y comprobado que **pasa algo visible**:

- contraseña mal → avisa (no se queda callado);
- contraseña bien → entra, y te devuelve a **tu** idioma;
- apagar / encender el chat → cambia en la base de datos;
- añadir un miembro → creado y avisado;
- dar de baja / reactivar → marcado y avisado;
- aplicar migraciones → «ya está al día»;
- petición sin token de seguridad → **rechazada** (403);
- cerrar sesión → vuelve al formulario.

### Primera puesta en marcha, desde cero

Se vació la base y se recorrió el camino que hará una persona:
crear las tablas → crear el primer administrador → pedir el enlace de acceso.
**Funciona.** El enlace responde `delivery: failed` porque no hay correo: eso es
correcto, no un fallo.

### Base de datos

Conecta, crea las tablas y guarda. Los secretos están puestos.

---

## 3. Fallos que he encontrado y arreglado hoy

| Fallo                                                                                                                                                                     | Gravedad             | Estado                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------- |
| El `robots.txt` publicado decía **«CCV · Comissió de Comunicació de Vagues»**. El cambio de nombre no llegó a `scripts/robots.mjs`, y ningún test miraba fuera de `src/`. | Media (lo ve Google) | **Arreglado** + test nuevo que recorre `src/`, `scripts/` y `public/` |
| Mis scripts de prueba (`botones.mjs`, etc.) **no arrancaban**: Node no resuelve las importaciones sin extensión de `db.ts`.                                               | Baja (solo pruebas)  | Arreglado: se lanzan con `tsx` y hay atajo `npm run botones`          |
| El modo oscuro salía **en blanco** por una referencia circular de variables CSS.                                                                                          | Media                | Arreglado y comprobado **midiendo el color**                          |

---

## 4. Lo que NO funciona ahora mismo (y no es culpa del código)

Estas piezas necesitan cosas que aún no existen. La web lo dice en vez de
callarse:

| Qué no funciona                                       | Por qué                                     | Qué hace la web mientras              |
| ----------------------------------------------------- | ------------------------------------------- | ------------------------------------- |
| **Enviar correos** (confirmación, avisos, formulario) | No hay Brevo: falta comprar `cefa.cat`      | Dice que el servicio está pendiente   |
| **Recibir mensajes del formulario de contacto**       | No hay buzón de correo                      | El formulario se ve, no envía         |
| **Mostrar un correo**                                 | No hay dirección                            | «Pendent de configurar»               |
| **El captcha**                                        | Falta la clave pública en Vercel            | El formulario no se puede verificar   |
| **El chat con IA**                                    | Falta `GROQ_API_KEY` y el modelo            | Responde con respuestas preparadas    |
| **Avisos de Telegram**                                | Sin configurar (acordamos dejarlo al final) | No hay avisos                         |
| **Publicar comunicados en GitHub**                    | Sin token                                   | El panel no publica solo              |
| **El dominio `cefa.cat`**                             | No comprado                                 | La web vive en su dirección de Vercel |

---

## 4-bis. Rediseño de la propuesta 1 (2026-12-12)

La propuesta 1 del panel se ha reestilizado con el lenguaje de la web y de la
página 404: tipografía display grande y condensada, reglas de tinta, aire y
numeración 01, 02, 03… en el menú. La barra lateral **sigue siendo
desplegable** y ahora se queda pegada bajo la cabecera al bajar.

Comprobado en el navegador, no de palabra:

| Comprobación                                     | Resultado                                     |
| ------------------------------------------------ | --------------------------------------------- |
| Al entrar, el menú está replegado                | Sí (`open = false`)                           |
| Se abre al pulsar «Seccions»                     | Sí, 14 enlaces                                |
| Salta a la sección al pulsar un enlace           | Sí (`#session`)                               |
| Se vuelve a cerrar                               | Sí                                            |
| En las propuestas 2, 3 y 4 el menú sigue abierto | Sí                                            |
| Titulares a tamaño display                       | 40 px, peso 900, Archivo                      |
| El menú no se esconde al bajar                   | Queda a 74 px, justo bajo la cabecera (74 px) |
| Modo oscuro (propuesta 4)                        | Fondo `rgb(17, 17, 14)`                       |
| Las cuatro propuestas cargan                     | Sí, 7 secciones cada una                      |

### Un fallo que costó encontrar

Los titulares del panel se quedaban a 12,84 px aunque la regla que los agranda
estaba escrita y presente en el HTML. La causa: los estilos del panel base los
genera Astro con una marca interna (`[data-astro-cid-…]`) que suma peso a la
regla, así que ganaba la del panel base aunque estuviera antes. Se arregló
dando una clase más al selector (`.adm.adm--1.adm--1`), sin `!important`.
Queda explicado en el propio código para que no vuelva a pasar.

<<<<<<< HEAD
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

`verify` verde · **771 tests** · **15/15 botones**.

=======
>>>>>>> origin/main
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
> datos, los 15 botones y la primera puesta en marcha. **No funciona nada que
> necesite correo, y no funciona porque falta el dominio.** Lo no probado está
> en la lista de arriba, sin adornos.
