/**
 * inventario-entorno.ts — QUÉ VARIABLES NECESITA LA WEB, EN UN SOLO SITIO.
 *
 * POR QUÉ EXISTE
 * El usuario no programa y no puede usar terminal. Decirle «pon estas 10
 * variables» en un documento obliga a comparar a ojo contra Vercel, y a ojo se
 * falla: se olvida una, se escribe mal el nombre (una letra de más y la
 * variable deja de existir), o se confunde una pública con una secreta.
 *
 * Aquí la lista vive en código y la consume la página `/ca/admin/config`. La
 * misma lista alimenta el test `inventario-entorno.test.ts`, que comprueba dos
 * cosas que se rompen solas con el tiempo:
 *   1. que toda variable del inventario se lee de verdad en el código;
 *   2. que toda variable leída en el código está en el inventario.
 *
 * SEGURIDAD: aquí NO hay ningún valor, solo NOMBRES y el estado (¿está o no?).
 * La página que lo usa nunca llama a `process.env`, así que no puede filtrar un
 * secreto ni por accidente.
 */

/*
 * `archivos` agrupa lo que solo usa quien genera los PDF y las imágenes de
 * redes desde una máquina o el CI: no son variables de producción y no se
 * ponen en Vercel. Van aparte para que no ensucien la lista de lo urgente.
 */
export type Grupo = 'base' | 'correo' | 'ia' | 'detector' | 'telegram' | 'github' | 'archivos';
/**
 * `solo-pruebas` es una categoría de verdad, no un truco: son variables que NO
 * se ponen en Vercel y solo existen en la máquina de desarrollo (un doble de
 * Groq para comprobar el contexto del chat, por ejemplo).
 */
export type Urgencia = 'ahora' | 'dominio' | 'opcional' | 'solo-pruebas';

export interface VariableEntorno {
  /** Nombre exacto que hay que escribir en Vercel. Sin espacios. */
  readonly nombre: string;
  readonly grupo: Grupo;
  readonly urgencia: Urgencia;
  /** Qué deja de funcionar si falta. En llano, sin jerga. */
  readonly siFalta: string;
  /** De dónde se saca el valor. */
  readonly donde: string;
  /** True si su valor se ve en el navegador: no puede ser un secreto. */
  readonly publica: boolean;
  /* Hay variables que el código acepta vacías porque tienen un valor por
     defecto razonable (un modelo, un tope de envíos). Se marcan para no
     contarlas como fallo en la página. */
  readonly tieneDefecto?: boolean;
  /*
   * RESERVADA: está documentada pero el código todavía NO la lee. No hay que
   * ponerla. Existe la marca para que la página lo diga en vez de pedir una
   * clave que no se usa — inventarse un secreto de 32 caracteres para nada es
   * exactamente el tipo de ruido que hace que luego no se lea ningún aviso.
   */
  readonly reservada?: boolean;
}

export const VARIABLES: readonly VariableEntorno[] = [
  // ── Base: sin esto no hay web que guarde ni deje entrar ────────────────────
  {
    nombre: 'TURSO_DATABASE_URL',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'Las suscripciones, el chat y el panel no guardan nada.',
    donde: 'Turso → tu base de datos → la URL que empieza por libsql://',
    publica: false,
  },
  {
    nombre: 'TURSO_AUTH_TOKEN',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'Sin la clave, la base de datos no se deja abrir.',
    donde: 'Turso → botón «Create Token»',
    publica: false,
  },
  {
    nombre: 'SITE_URL',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'Las direcciones canónicas y el mapa del sitio salen mal.',
    donde: 'https://cefa.cat',
    publica: false,
  },
  {
    nombre: 'PUBLIC_SITE_URL',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta:
      'El enlace del correo de acceso lleva al sitio equivocado y NADIE puede entrar al panel.',
    donde: 'https://cefa.cat (el mismo valor que SITE_URL)',
    publica: true,
  },
  {
    nombre: 'SESSION_HMAC_SECRET',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'No se puede iniciar sesión en el panel.',
    donde: 'Cadena larga y aleatoria (32 caracteres o más). No se comparte.',
    publica: false,
  },
  {
    nombre: 'TOKEN_HMAC_SECRET',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'Los enlaces de confirmar y de darse de baja no se pueden verificar.',
    donde: 'Otra cadena larga y distinta de la anterior.',
    publica: false,
  },
  {
    nombre: 'EMAIL_HMAC_SECRET',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta:
      'Nada, y esto es un hallazgo: el código NO la lee. El hash de correo usa sha256 sin secreto. ' +
      'Se deja documentada por si algún día se pasa a HMAC; entonces sí habrá que ponerla.',
    donde: 'Todavía no se usa. No la pongas: no cambiaría nada.',
    publica: false,
    reservada: true,
  },
  {
    nombre: 'RATE_LIMIT_PEPPER',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'Se apaga la protección contra el abuso del formulario y del chat.',
    donde: 'Otra cadena larga y distinta.',
    publica: false,
  },
  {
    nombre: 'PUBLIC_TURNSTILE_SITE_KEY',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'El formulario de contacto no se puede verificar y no envía.',
    donde: 'Cloudflare → Turnstile. La tuya: 0x4AAAAAAGrgh8gFVgZoJVUf',
    publica: true,
  },
  {
    nombre: 'TURNSTILE_SECRET_KEY',
    grupo: 'base',
    urgencia: 'ahora',
    siFalta: 'Turnstile rechaza todas las peticiones: el contacto no funciona.',
    donde: 'Cloudflare → Turnstile → Secret Key (NO se pone en el repositorio)',
    publica: false,
  },
  {
    nombre: 'PUBLIC_SHOW_MEMBERS',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta:
      'La lista de miembros NO se publica, que es lo correcto mientras no haya autorización de las familias. Son menores.',
    donde: 'Solo poner «true» cuando estén recogidas TODAS las autorizaciones.',
    publica: true,
  },
  {
    nombre: 'BLOCK_INDEXING',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta: 'Nada: la web se puede indexar en Google (es lo normal en producción).',
    donde: 'Solo «1» para cerrar la web a buscadores temporalmente (robots.txt: Disallow).',
    publica: false,
  },
  {
    nombre: 'DEMO_CONTENT',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta:
      'Nada: sin contenido real la web dice «0 vagues» y no inventa ninguna convocatoria. Es lo correcto en producción.',
    donde:
      'Solo «1» en una demo o preview: rellena una web vacía con los ejemplos marcados. Nunca en la web pública.',
    publica: false,
  },
  {
    nombre: 'PUBLIC_SIMULATE_STATE',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta: 'Nada: el estado del hero sale de los datos reales.',
    donde: 'Solo para demos: fuerza un estado (convocada, desconvocada…). Nunca en producción.',
    publica: true,
  },
  {
    nombre: 'TURNSTILE_DEV_BYPASS',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta: 'Nada: en producción se ignora siempre.',
    donde: 'Solo desarrollo local, para no tener que resolver el captcha. Nunca en Vercel.',
    publica: false,
  },
  {
    nombre: 'MIGRATIONS_ENABLED',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta: 'El botón de «crear las tablas» del panel no hace nada.',
    donde: 'Poner «1» la primera vez que se crean las tablas y quitarla después.',
    publica: false,
  },
  {
    nombre: 'ADMIN_PASSWORD_HASH',
    grupo: 'base',
    urgencia: 'opcional',
    siFalta: 'Nada: ya no hace falta. La contraseña se crea desde el propio panel.',
    donde: 'Solo si alguien quiere fijarla desde fuera del panel.',
    publica: false,
  },

  // ── Correo: necesita el dominio comprado ──────────────────────────────────
  {
    nombre: 'BREVO_API_KEY',
    grupo: 'correo',
    urgencia: 'dominio',
    siFalta: 'No se envía ningún correo: ni confirmaciones, ni avisos, ni el formulario.',
    donde: 'Brevo → Settings → API Keys',
    publica: false,
  },
  {
    nombre: 'BREVO_SENDER_EMAIL',
    grupo: 'correo',
    urgencia: 'opcional',
    siFalta: 'Nada: por defecto se envía desde info@cefa.cat.',
    donde: 'Otro buzón del dominio verificado en Brevo, si se quiere cambiar.',
    publica: false,
    tieneDefecto: true,
  },
  {
    nombre: 'BREVO_SENDER_NAME',
    grupo: 'correo',
    urgencia: 'opcional',
    siFalta: 'Nada: por defecto el remitente se llama «CEFA».',
    donde: 'El nombre que verá quien reciba el correo.',
    publica: false,
    tieneDefecto: true,
  },
  {
    nombre: 'BREVO_DAILY_CAP',
    grupo: 'correo',
    urgencia: 'opcional',
    siFalta: 'Nada: por defecto se permiten 100 envíos al día.',
    donde: 'Tope de envíos diarios. Se baja si el plan gratuito tiene menos.',
    publica: false,
    tieneDefecto: true,
  },
  {
    nombre: 'BREVO_WEBHOOK_SECRET',
    grupo: 'correo',
    urgencia: 'dominio',
    siFalta: 'No se enteran las bajas ni los rebotes que avisa Brevo.',
    donde: 'Brevo → Webhooks. Lo eliges tú y lo pones también allí.',
    publica: false,
  },
  {
    nombre: 'CEFA_CONTACT_INBOX_EMAIL',
    grupo: 'correo',
    urgencia: 'opcional',
    siFalta: 'Nada: los mensajes del formulario llegan a info@cefa.cat.',
    donde: 'Otro buzón, solo si los mensajes deben ir a una dirección distinta.',
    publica: false,
    tieneDefecto: true,
  },
  {
    nombre: 'PUBLIC_CEFA_EMAIL',
    grupo: 'correo',
    urgencia: 'opcional',
    siFalta: 'Nada: la web muestra info@cefa.cat.',
    donde: 'Otro correo para mostrar en la web. Se ve en el navegador: no es secreto.',
    publica: true,
    tieneDefecto: true,
  },

  // ── IA del chat ───────────────────────────────────────────────────────────
  {
    nombre: 'GROQ_API_KEY',
    grupo: 'ia',
    urgencia: 'opcional',
    siFalta:
      'El chat responde con respuestas preparadas en vez de con IA. La web sigue funcionando.',
    donde:
      'Groq → API Keys. OJO: la clave anterior está comprometida; hay que revocarla y crear otra.',
    publica: false,
  },
  {
    nombre: 'GROQ_MODEL',
    grupo: 'ia',
    urgencia: 'opcional',
    siFalta: 'Sin esto, el chat no usa IA aunque haya clave. Valor: openai/gpt-oss-120b',
    donde:
      'El identificador exacto del modelo. Se comprueba contra la lista de Groq antes de usarlo.',
    publica: false,
  },
  {
    /*
     * NO ES PARA PRODUCCIÓN, Y ESTÁ BIEN QUE SALGA AQUÍ.
     * Existe solo para poder comprobar en local que el asistente recibe el
     * contexto correcto: apunta las peticiones a un servidor de pruebas en vez
     * de a Groq, porque las peticiones salen del servidor y un doble del
     * navegador no las vería. Con `NODE_ENV=production` se ignora y da error.
     */
    nombre: 'GROQ_BASE_URL_DEV',
    grupo: 'ia',
    urgencia: 'solo-pruebas',
    siFalta: 'Nada: es solo para pruebas locales del chat. En producción no se usa.',
    donde:
      'Solo en la máquina de desarrollo: dirección de un Groq de mentira (por ejemplo http://127.0.0.1:8787/openai/v1). NUNCA en Vercel.',
    publica: false,
  },
  {
    nombre: 'DEEPSEEK_API_KEY',
    grupo: 'ia',
    urgencia: 'opcional',
    siFalta: 'Nada: es un segundo proveedor de reserva que no está en uso.',
    donde: 'Solo si se decide usar DeepSeek.',
    publica: false,
  },
  {
    nombre: 'DEEPSEEK_MODEL',
    grupo: 'ia',
    urgencia: 'opcional',
    siFalta: 'Nada: solo se usa junto con la clave anterior.',
    donde: 'Solo si se decide usar DeepSeek.',
    publica: false,
  },
  {
    nombre: 'ALLOW_DEEPSEEK_REDACTOR',
    grupo: 'ia',
    urgencia: 'opcional',
    siFalta: 'Nada: por defecto está desactivado.',
    donde: 'Se deja en false salvo que se active el redactor con DeepSeek.',
    publica: false,
    tieneDefecto: true,
  },

  // ── Detector de convocatorias ─────────────────────────────────────────────
  {
    nombre: 'SINDICAT_SOURCE_URL',
    grupo: 'detector',
    urgencia: 'opcional',
    siFalta: 'No se leen convocatorias nuevas; hay que crear los comunicados a mano.',
    donde: 'La página oficial que se quiere vigilar.',
    publica: false,
  },
  {
    nombre: 'SINDICAT_SOURCES',
    grupo: 'detector',
    urgencia: 'opcional',
    siFalta: 'Se vigila sindicatdestudiants.net.',
    donde: 'Varias fuentes separadas por comas.',
    publica: false,
  },
  {
    nombre: 'SOURCE_ALLOWED_HOSTS',
    grupo: 'detector',
    urgencia: 'opcional',
    siFalta: 'El detector solo acepta dominios de su lista mínima. Es una protección.',
    donde: 'Dominios permitidos, separados por comas.',
    publica: false,
  },

  {
    nombre: 'CRON_SECRET',
    grupo: 'detector',
    urgencia: 'opcional',
    siFalta: 'La revisión diaria funciona igual; cualquiera puede adelantarla, sin más efecto.',
    donde: 'Una cadena larga al azar; Vercel la envía sola en la revisión diaria.',
    publica: false,
  },

  // ── Telegram: al final, como pediste ──────────────────────────────────────
  {
    nombre: 'TELEGRAM_BOT_TOKEN',
    grupo: 'telegram',
    urgencia: 'opcional',
    siFalta: 'No hay avisos ni botones de aprobar en Telegram.',
    donde: 'Telegram → BotFather',
    publica: false,
  },
  {
    nombre: 'TELEGRAM_WEBHOOK_SECRET',
    grupo: 'telegram',
    urgencia: 'opcional',
    siFalta: 'Telegram rechaza todas las llamadas: sin esto no se aprueba nada desde allí.',
    donde: 'Lo eliges tú y lo registras al configurar el webhook.',
    publica: false,
  },
  {
    nombre: 'TELEGRAM_CHAT_ID',
    grupo: 'telegram',
    urgencia: 'opcional',
    siFalta: 'No hay dónde enviar los botones de aprobar.',
    donde: 'El chat privado que recibirá los avisos.',
    publica: false,
  },
  {
    nombre: 'TELEGRAM_ALLOWED_USER_IDS',
    grupo: 'telegram',
    urgencia: 'opcional',
    siFalta: 'Nadie puede aprobar por Telegram: falla cerrado.',
    donde: 'Los identificadores de quienes pueden aprobar, separados por coma.',
    publica: false,
  },

  // ── GitHub: publicación automática de comunicados ─────────────────────────
  {
    nombre: 'GITHUB_CONTENT_TOKEN',
    grupo: 'github',
    urgencia: 'opcional',
    siFalta: 'El panel no puede publicar comunicados en el repositorio.',
    donde: 'GitHub → Settings → Developer settings → token con permiso de contenido.',
    publica: false,
  },
  {
    nombre: 'GITHUB_REPO',
    grupo: 'github',
    urgencia: 'opcional',
    siFalta: 'No se sabe en qué repositorio publicar.',
    donde: 'usuario/repositorio, por ejemplo arouissi26-arch/Web_comite',
    publica: false,
  },
  {
    nombre: 'GITHUB_BRANCH',
    grupo: 'github',
    urgencia: 'opcional',
    siFalta: 'Se publica en la rama por defecto del repositorio.',
    donde: 'Normalmente main',
    publica: false,
  },

  // ── Generación de PDF y PNG (solo en la máquina o el CI que los genera) ───
  {
    nombre: 'CHROMIUM_PATH',
    grupo: 'archivos',
    urgencia: 'solo-pruebas',
    siFalta:
      'Se usa el Chromium que descarga Playwright, que es lo normal en CI y en Vercel. Solo hace falta en una máquina donde ya haya un Chromium y no se quiera descargar otro.',
    donde: 'Ruta al binario de Chromium (por ejemplo /usr/bin/chromium). No se pone en Vercel.',
    publica: false,
  },
];

/** Todas las que hay que poner sí o sí para que la web funcione entera. */
export const OBLIGATORIAS_AHORA = VARIABLES.filter(
  (v) => v.urgencia === 'ahora' && !v.tieneDefecto,
);

/** Un fallo encontrado al revisar la configuración, ya en llano. */
export interface Hallazgo {
  readonly variable: string;
  readonly gravedad: 'falta' | 'aviso';
  readonly mensaje: string;
}

/**
 * Compara lo que hay con lo que debería haber.
 *
 * `hay` es una función que dice si una variable tiene valor. Se pasa desde
 * fuera para que esta pieza no toque `process.env` y se pueda probar sin
 * montar medio entorno.
 */
export function revisar(
  hay: (nombre: string) => boolean,
  variables: readonly VariableEntorno[] = VARIABLES,
): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];

  for (const v of variables) {
    if (hay(v.nombre)) continue;

    /* Una variable con valor por defecto no es un fallo si falta: la web
       funciona igual. Decir «te falta» cuando no hace falta es la manera más
       rápida de que alguien deje de creerse el aviso. */
    if (v.tieneDefecto) continue;

    /* Una reservada no la lee nadie: pedirla sería mandar a alguien a generar
       una clave para nada. */
    if (v.reservada) continue;

    if (v.urgencia === 'ahora') {
      hallazgos.push({
        variable: v.nombre,
        gravedad: 'falta',
        mensaje: `Falta ${v.nombre}: ${v.siFalta}`,
      });
    } else if (v.urgencia === 'dominio') {
      hallazgos.push({
        variable: v.nombre,
        gravedad: 'aviso',
        mensaje: `${v.nombre} no es un fallo todavía: necesita el dominio comprado. ${v.siFalta}`,
      });
    }
    /* Las opcionales que faltan no generan ruido: se listan en la tabla. */
  }

  return hallazgos;
}
