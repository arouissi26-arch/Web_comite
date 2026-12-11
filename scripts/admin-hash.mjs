#!/usr/bin/env node
/**
 * scripts/admin-hash.mjs — genera ADMIN_PASSWORD_HASH y secretos de firma.
 *
 * USO
 *   npm run admin:hash                 # pide la contraseña por stdin
 *   npm run admin:hash -- --secrets    # genera los cuatro secretos HMAC
 *
 * POR QUÉ UN SCRIPT Y NO DOCUMENTACIÓN
 * Un hash copiado a mano acaba siendo un hash débil o una contraseña en claro
 * dentro de un README. Esto usa scrypt de node:crypto con los mismos
 * parámetros que verifica el servidor, así que lo que imprime funciona.
 *
 * SEGURIDAD
 * La contraseña se lee SIN eco en la terminal y NUNCA se escribe en un log ni
 * en el historial del shell (no va como argumento). El script no hace red.
 */
import { createInterface } from 'node:readline';
import { randomBytes } from 'node:crypto';
import { scrypt } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const PARAMS = { N: 16384, r: 8, p: 1, keylen: 32 };

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, PARAMS.keylen, {
    N: PARAMS.N,
    r: PARAMS.r,
    p: PARAMS.p,
  });
  return [
    'scrypt',
    PARAMS.N,
    PARAMS.r,
    PARAMS.p,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$');
}

function readHidden(prompt) {
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    if (stdin.isTTY) stdin.setRawMode?.(true);

    let value = '';
    const onData = (chunk) => {
      const char = chunk.toString('utf8');
      if (char === '\n' || char === '\r') {
        if (stdin.isTTY) stdin.setRawMode?.(wasRaw ?? false);
        stdin.removeListener('data', onData);
        rl.close();
        process.stdout.write('\n');
        resolve(value);
        return;
      }
      if (char === '\u0003') {
        /* Ctrl+C: salir sin dejar el terminal en modo raw. */
        if (stdin.isTTY) stdin.setRawMode?.(wasRaw ?? false);
        process.stdout.write('\n');
        process.exit(130);
      }
      if (char === '\u007f' || char === '\b') {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    stdin.on('data', onData);
  });
}

async function main() {
  if (process.argv.includes('--secrets')) {
    console.log('\nGenera UNO para cada variable. No reutilices el mismo valor.\n');
    for (const name of [
      'SESSION_HMAC_SECRET',
      'TOKEN_HMAC_SECRET',
      'EMAIL_HMAC_SECRET',
      'RATE_LIMIT_PEPPER',
    ]) {
      console.log(`${name}=${randomBytes(32).toString('base64url')}`);
    }
    console.log('');
    return;
  }

  const password = await readHidden('Contraseña de administración (no se muestra): ');
  if (password.length < 12) {
    console.error(
      '\nERROR: mínimo 12 caracteres. Nada de contraseñas cortas: es el panel de publicación.',
    );
    process.exit(1);
  }
  const again = await readHidden('Repite la contraseña: ');
  if (password !== again) {
    console.error('\nERROR: las contraseñas no coinciden.');
    process.exit(1);
  }

  const hash = await hashPassword(password);
  console.log('\nCopia esta línea en ADMIN_PASSWORD_HASH (Vercel → Environment Variables):\n');
  console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
}

main().catch((error) => {
  console.error('Error:', error.message);
  process.exit(1);
});
