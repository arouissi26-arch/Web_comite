/* Carga .env.desarrollo igual que el servidor, para los scripts de inspeccion. */
import { readFileSync } from 'node:fs';
for (const linea of readFileSync(new URL('../.env.desarrollo', import.meta.url), 'utf8').split(
  '\n',
)) {
  const m = linea.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] ??= m[2];
}
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
