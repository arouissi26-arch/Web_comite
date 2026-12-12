# Scripts de prueba locales

Estos scripts existen para **poder verificar el panel sin tocar Turso ni ningún
proveedor real**. No se ejecutan en producción ni forman parte del build.

## Qué hay

| Archivo                                        | Para qué                                                                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `turso-falso.mjs`                              | Turso falso (protocolo Hrana v3) sobre `node:sqlite`. Levanta HTTP en `:8080` y HTTPS en `:8081`. El HTTPS es el que se usa: `db.ts` rechaza `http://` a propósito. |
| `env.mjs`                                      | Carga `.env.desarrollo` en `process.env`, igual que hace el servidor.                                                                                               |
| `sesion.mjs`                                   | Crea una sesión **real** con `createSessionForMember` y la imprime como cabecera `Cookie`. No falsifica nada.                                                       |
| `flujo.mjs`                                    | Recorre el panel como una persona: crear tablas → crear primer admin → pedir enlace.                                                                                |
| `captura-llana.mjs` / `captura-sin-sesion.mjs` | Capturas de pantalla sin sesión.                                                                                                                                    |
| `shot-auth.mjs`                                | Capturas **con** sesión. Se niega a guardar si la página no es el panel.                                                                                            |
| `captura.sh`                                   | Envoltorio: una sola sesión para todas las capturas de una tanda.                                                                                                   |

## Cómo se arranca

```bash
# 1. Turso falso (necesita /tmp/tls/key.pem y cert.pem, ver más abajo)
node scripts/turso-falso.mjs &

# 2. El servidor, con el entorno de pruebas
set -a; . ./.env.desarrollo; set +a
NODE_TLS_REJECT_UNAUTHORIZED=0 npx astro dev --host 0.0.0.0 --port 4321

# 3. Recorrer el arranque en frío
node flujo.mjs

# 4. Capturas con sesión
./scripts/capturas.sh http://127.0.0.1:4321/ca/admin/ capturas/05-admin-ca.png
```

El certificado autofirmado para el HTTPS local:

```bash
mkdir -p /tmp/tls && openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout /tmp/tls/key.pem -out /tmp/tls/cert.pem -days 2 -subj "/CN=127.0.0.1"
```

## Aviso

`.env.desarrollo` **no se versiona** (está en `.gitignore`): lleva secretos de
juguete y rutas locales. Los secretos de verdad van en Vercel, nunca en el repo.
