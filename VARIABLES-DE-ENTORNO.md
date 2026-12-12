# Variables de entorno — lista completa

Guía para configurar la web de la **CEFA** (Comissió d'Estudiants FEDAC Amílcar).
Todo se pone en **Vercel → Settings → Environment Variables**. No hace falta terminal
ni tocar ningún archivo: se pega el nombre y el valor, y se pulsa **Save**.

> **Regla de oro:** una variable vacía y una variable que no existe se comportan
> igual. Si algo es obligatorio y no lo pones, la web no se cae: lo que falla es
> solo esa función, y **lo dice** en vez de quedarse callada.

---

## 1. Las 10 que hay que poner para que la web funcione de verdad

Estas son las que, sin ellas, alguna parte visible de la web no funciona.
No son opcionales: son el mínimo.

| #   | Variable                    | Qué pasa si falta                                                                               | De dónde sale el valor                     |
| --- | --------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 1   | `TURSO_DATABASE_URL`        | Suscripciones, chat y panel no guardan nada                                                     | Turso → base de datos → URL (`libsql://…`) |
| 2   | `TURSO_AUTH_TOKEN`          | Igual: sin token no hay acceso a la base                                                        | Turso → botón «Create Token»               |
| 3   | `PUBLIC_SITE_URL`           | Los enlaces del correo de acceso llevan al dominio equivocado → **nadie puede entrar al panel** | `https://cefa.cat`                         |
| 4   | `SITE_URL`                  | El mismo valor; canonical y sitemap salen mal                                                   | `https://cefa.cat`                         |
| 5   | `SESSION_HMAC_SECRET`       | No se puede iniciar sesión en el panel                                                          | Cadena larga y aleatoria                   |
| 6   | `TOKEN_HMAC_SECRET`         | Los enlaces de confirmar y darse de baja no son verificables                                    | Cadena larga y aleatoria                   |
| 7   | `EMAIL_HMAC_SECRET`         | No se pueden registrar bajas ni rebotes                                                         | Cadena larga y aleatoria                   |
| 8   | `RATE_LIMIT_PEPPER`         | Se apaga la protección contra abuso (límite de envíos)                                          | Cadena larga y aleatoria                   |
| 9   | `PUBLIC_TURNSTILE_SITE_KEY` | El formulario de contacto no se puede verificar                                                 | Ya la tienes: `0x4AAAAAAGrgh8gFVgZoJVUf`   |
| 10  | `TURNSTILE_SECRET_KEY`      | Turnstile rechaza todas las peticiones                                                          | Cloudflare → Turnstile → Secret Key        |

**Las cuatro cadenas aleatorias** (#5–#8): 32 caracteres o más, distintas entre sí.
Se pueden generar en cualquier web de «password generator». No se comparten con
nadie y no se apuntan en el repositorio.

### `ADMIN_PASSWORD_HASH` — **ya no hace falta**

Era la única forma de entrar al panel y obligaba a usar la terminal, que es justo
lo que había que evitar. **Ya se puede crear la contraseña desde el propio panel**
la primera vez. Esta variable solo hace falta si alguien quiere fijar la contraseña
desde fuera. Se puede dejar vacía o no ponerla.

---

## 2. Las que hacen falta para cada función (según lo que vayas a usar)

### Correo (Brevo)

| Variable               | Estado                            | Nota                                                |
| ---------------------- | --------------------------------- | --------------------------------------------------- |
| `BREVO_API_KEY`        | **Bloqueada hasta tener dominio** | Sin dominio verificado, Brevo no deja enviar        |
| `BREVO_SENDER_EMAIL`   | **Bloqueada**                     | Debe ser del dominio verificado (`avisos@cefa.cat`) |
| `BREVO_SENDER_NAME`    | Opcional (por defecto `CEFA`)     | Nombre que ve quien recibe el correo                |
| `BREVO_DAILY_CAP`      | Opcional (por defecto `100`)      | Tope de envíos al día                               |
| `BREVO_WEBHOOK_SECRET` | Cuando se conecte Brevo           | Verifica que el aviso de rebote viene de Brevo      |

> **Estado real: Brevo NO se puede configurar todavía.** Primero hay que comprar
> `cefa.cat` y verificar el dominio. Hasta entonces, la web funciona y el correo
> no se envía. Eso **no es un fallo**: es una pieza pendiente, y la web lo dice.

### Formulario de contacto

| Variable                   | Estado    | Nota                                                                                                                                                        |
| -------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CEFA_CONTACT_INBOX_EMAIL` | Pendiente | Buzón que recibe los mensajes. **Aún no existe ninguno**: mientras no lo haya, el formulario avisa de que está pendiente en vez de inventarse una dirección |
| `PUBLIC_CEFA_EMAIL`        | Pendiente | El correo que se **muestra** en la web. Sin él aparece «Pendent de configurar»                                                                              |

> Se llamaban `CCV_CONTACT_INBOX_EMAIL` y `PUBLIC_CCV_EMAIL`. El código acepta
> todavía los nombres viejos como respaldo, así que un despliegue anterior no se
> rompe el día del cambio.

### Chat informativo (IA)

| Variable                  | Estado                           | Nota                                                                 |
| ------------------------- | -------------------------------- | -------------------------------------------------------------------- |
| `GROQ_API_KEY`            | **Hay que cambiarla**            | La que se pegó está **comprometida**: revocarla en Groq y crear otra |
| `GROQ_MODEL`              | Poner `openai/gpt-oss-120b`      | Sin valor por defecto                                                |
| `DEEPSEEK_API_KEY`        | **Opcional, puede quedar vacía** | Solo si se quiere un segundo proveedor de reserva                    |
| `DEEPSEEK_MODEL`          | Opcional                         | Solo junto con la anterior                                           |
| `ALLOW_DEEPSEEK_REDACTOR` | Opcional                         | Solo si se usa DeepSeek para redactar                                |

Sin `GROQ_API_KEY` el chat usa respuestas preparadas en vez de IA. La web sigue
siendo usable; solo no «piensa».

### Detector de convocatorias (el «Sindicat»)

| Variable               | Estado   | Nota                                                                          |
| ---------------------- | -------- | ----------------------------------------------------------------------------- |
| `SINDICAT_SOURCE_URL`  | Opcional | Página de la que se leen las convocatorias                                    |
| `SINDICAT_SOURCES`     | Opcional | Varias fuentes a la vez                                                       |
| `SOURCE_ALLOWED_HOSTS` | Opcional | Lista blanca de dominios permitidos. **Recomendada** si se activa el detector |

### Telegram

| Variable                    | Estado                     | Nota                               |
| --------------------------- | -------------------------- | ---------------------------------- |
| `TELEGRAM_BOT_TOKEN`        | **Al final**, como pediste | —                                  |
| `TELEGRAM_WEBHOOK_SECRET`   | Al final                   | —                                  |
| `TELEGRAM_CHAT_ID`          | Al final                   | —                                  |
| `TELEGRAM_ALLOWED_USER_IDS` | Al final                   | Quién puede aprobar desde Telegram |

### Publicación de comunicados en GitHub

| Variable               | Estado   | Nota                                             |
| ---------------------- | -------- | ------------------------------------------------ |
| `GITHUB_CONTENT_TOKEN` | Opcional | Solo si el panel va a publicar en el repositorio |
| `GITHUB_REPO`          | Opcional | `usuario/repositorio`                            |
| `GITHUB_BRANCH`        | Opcional | Normalmente `main`                               |

---

## 3. Las 33, de un vistazo

✅ = obligatoria · ⬜ = opcional · ⛔ = bloqueada hasta tener dominio

|     | Variable                    | Cuándo                                       |
| --- | --------------------------- | -------------------------------------------- |
| ✅  | `SITE_URL`                  | Ahora                                        |
| ✅  | `PUBLIC_SITE_URL`           | Ahora                                        |
| ⬜  | `PUBLIC_CEFA_EMAIL`         | Cuando haya correo                           |
| ✅  | `TURSO_DATABASE_URL`        | Ahora                                        |
| ✅  | `TURSO_AUTH_TOKEN`          | Ahora                                        |
| ⛔  | `BREVO_API_KEY`             | Al comprar el dominio                        |
| ⛔  | `BREVO_SENDER_EMAIL`        | Al comprar el dominio                        |
| ⬜  | `BREVO_SENDER_NAME`         | Opcional (defecto `CEFA`)                    |
| ⬜  | `BREVO_DAILY_CAP`           | Opcional (defecto `100`)                     |
| ⛔  | `BREVO_WEBHOOK_SECRET`      | Al conectar Brevo                            |
| ⬜  | `CEFA_CONTACT_INBOX_EMAIL`  | Cuando haya buzón                            |
| ✅  | `PUBLIC_TURNSTILE_SITE_KEY` | Ahora                                        |
| ✅  | `TURNSTILE_SECRET_KEY`      | Ahora                                        |
| ⬜  | `GROQ_API_KEY`              | Recomendada (revocar la comprometida)        |
| ⬜  | `GROQ_MODEL`                | Junto con la anterior                        |
| ⬜  | `DEEPSEEK_API_KEY`          | Solo si se usa                               |
| ⬜  | `DEEPSEEK_MODEL`            | Solo si se usa                               |
| ⬜  | `ALLOW_DEEPSEEK_REDACTOR`   | Solo si se usa                               |
| ⬜  | `SINDICAT_SOURCE_URL`       | Si se activa el detector                     |
| ⬜  | `SINDICAT_SOURCES`          | Si se activa el detector                     |
| ⬜  | `SOURCE_ALLOWED_HOSTS`      | Recomendada con el detector                  |
| ⬜  | `TELEGRAM_BOT_TOKEN`        | Al final                                     |
| ⬜  | `TELEGRAM_WEBHOOK_SECRET`   | Al final                                     |
| ⬜  | `TELEGRAM_CHAT_ID`          | Al final                                     |
| ⬜  | `TELEGRAM_ALLOWED_USER_IDS` | Al final                                     |
| ⬜  | `GITHUB_CONTENT_TOKEN`      | Solo si el panel publica                     |
| ⬜  | `GITHUB_REPO`               | Solo si el panel publica                     |
| ⬜  | `GITHUB_BRANCH`             | Solo si el panel publica                     |
| ⬜  | `ADMIN_PASSWORD_HASH`       | **Ya no hace falta**: se crea desde el panel |
| ✅  | `SESSION_HMAC_SECRET`       | Ahora                                        |
| ✅  | `TOKEN_HMAC_SECRET`         | Ahora                                        |
| ✅  | `EMAIL_HMAC_SECRET`         | Ahora                                        |
| ✅  | `RATE_LIMIT_PEPPER`         | Ahora                                        |

**Resumen:** 10 ahora · 3 al comprar el dominio · el resto cuando toque.
Ninguna es inventada: las 33 se leen en algún sitio del código y hay una prueba
automática que lo comprueba (si alguien añade una variable que nadie lee, o deja
una sin documentar, el proyecto no deja publicar).

---

## 4. Lo que NO hay que poner nunca

- **`ALLOW_EXAMPLES=1` en Vercel.** Publicaría los comunicados de ejemplo como si
  fueran reales. Hay un guardián que lo impide.
- **El secreto de Turnstile en el repositorio.** Va solo en Vercel.
- **Las claves de Brevo, Groq o GitHub** en ningún archivo que se suba a Git.

---

## 5. Orden recomendado

1. **Hoy**: las 10 de la sección 1, con `PUBLIC_SITE_URL` y `SITE_URL` a
   `https://cefa.cat`. El panel ya se puede usar creando la contraseña desde él.
2. **Cuando compres `cefa.cat`**: apuntar el dominio en Vercel, y después Brevo
   (`BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_WEBHOOK_SECRET`).
3. **Cuando haya buzón de correo**: `CEFA_CONTACT_INBOX_EMAIL` y
   `PUBLIC_CEFA_EMAIL`. Hasta entonces, «Pendent de configurar» es la verdad.
4. **Al final**: Telegram, y GitHub si el panel va a publicar solo.

> Mientras `cefa.cat` no esté comprado, la web seguirá funcionando en su dirección
> de Vercel. Lo único que no funcionará son los enlaces del correo, porque el
> correo tampoco está configurado todavía.
