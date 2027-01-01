/**
 * scripts/turso-falso.mjs — un Turso de mentira para probar de verdad.
 *
 * POR QUÉ EXISTE
 * El panel es una página de servidor: sin base de datos no se puede ni abrir.
 * Para comprobarlo con capturas reales hace falta algo que hable el mismo
 * protocolo que Turso. Esto implementa el subconjunto que usa el proyecto
 * (`@libsql/client/web`: pipeline + baton) sobre SQLite REAL en memoria.
 *
 * NO ES UN DOBLE DE TEST. Es SQLite de verdad ejecutando las migraciones de
 * verdad y las consultas de verdad. Lo único falso es el transporte HTTP.
 *
 * HABLA HRANA v3:
 *   POST /v2/pipeline  { baton, requests: [ {type:'execute'}, {type:'close'} ] }
 *   → { baton, base_url, results: [ {type:'ok', response:{type:'execute', result}} ] }
 *
 * PUERTO: 8080. Auth: cualquier token (es local).
 */
import { createServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.FAKE_TURSO_PORT ?? 8080);
const db = new DatabaseSync(':memory:');

/* --- Conversión de argumentos: Hrana {type:'text'|'integer'|'null'|'float'|'blob'} → JS --- */
function fromHrana(v) {
  if (v === null || v === undefined) return null;
  switch (v.type) {
    case 'null':
      return null;
    case 'text':
      return v.value;
    case 'integer':
      return Number(v.value);
    case 'float':
      return Number(v.value);
    case 'blob':
      return Buffer.from(v.base64 ?? '', 'base64');
    default:
      return null;
  }
}

/** JS → Hrana */
function toHrana(v) {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') {
    /* SQLite puede devolver enteros que no caben en float64; el cliente
       espera text para los que no son seguros. Aquí todos son razonables. */
    return Number.isInteger(v)
      ? { type: 'integer', value: String(v) }
      : { type: 'float', value: v };
  }
  if (typeof v === 'bigint') return { type: 'integer', value: v.toString() };
  if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
  if (v instanceof Uint8Array) {
    return { type: 'blob', base64: Buffer.from(v).toString('base64') };
  }
  return { type: 'text', value: String(v) };
}

const stmtCache = new Map();

function execute(sql, args, wantRows) {
  let stmt = stmtCache.get(sql);
  if (!stmt) {
    stmt = db.prepare(sql);
    stmtCache.set(sql, stmt);
  }

  const params = args.map(fromHrana);
  const esSelect = /^\s*(select|pragma|with)/i.test(sql);

  /* El cliente pide filas también en las escrituras: si se atienden como una
     consulta, `affected_row_count` sale 0 y el código cree que no cambió nada. */
  const escribe = /^\s*(insert|update|delete)/i.test(sql) && !/\breturning\b/i.test(sql);

  if (esSelect || (wantRows && !escribe)) {
    const rows = stmt.all(...params);
    /* Los nombres de columna salen en el orden de la consulta. */
    const cols = rows.length > 0 ? Object.keys(rows[0]) : columnasDe(stmt, params);
    return {
      cols: cols.map((name) => ({ name, decltype: null })),
      rows: rows.map((r) => cols.map((c) => toHrana(r[c]))),
      affected_row_count: 0,
      last_insert_rowid: null,
      rows_read: rows.length,
      rows_written: 0,
    };
  }

  const info = stmt.run(...params);
  return {
    cols: [],
    rows: [],
    affected_row_count: Number(info.changes ?? 0),
    last_insert_rowid: info.lastInsertRowid != null ? String(info.lastInsertRowid) : null,
    rows_read: 0,
    rows_written: Number(info.changes ?? 0),
  };
}

/** Con una tabla vacía, `Object.keys` no da columnas; se deducen del SQL. */
function columnasDe(stmt) {
  try {
    /* `columns()` existe en node:sqlite para sentencias preparadas. */
    return stmt.columns?.().map((c) => c.name) ?? [];
  } catch {
    return [];
  }
}

const server = createServer((req, res) => {
  const send = (status, body) => {
    res.writeHead(status, {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
    });
    res.end(JSON.stringify(body));
  };

  if (req.method === 'OPTIONS') return send(204, {});
  if (!req.url?.includes('/v2/pipeline')) return send(404, { error: 'solo /v2/pipeline' });

  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    let payload;
    try {
      payload = JSON.parse(raw || '{}');
    } catch {
      return send(400, { error: 'json inválido' });
    }

    const results = [];
    for (const r of payload.requests ?? []) {
      if (r.type === 'close') {
        results.push({ type: 'ok', response: { type: 'close' } });
        continue;
      }
      if (r.type !== 'execute') {
        results.push({ type: 'error', error: { message: `tipo no soportado: ${r.type}` } });
        continue;
      }
      try {
        const result = execute(r.stmt.sql, r.stmt.args ?? [], Boolean(r.stmt.want_rows));
        results.push({
          type: 'ok',
          response: { type: 'execute', result: { ...result, type: 'execute' } },
        });
        if (process.env.FAKE_TURSO_LOG === '1') {
          console.log('[sql]', r.stmt.sql.slice(0, 90).replace(/\s+/g, ' '));
        }
      } catch (err) {
        console.error('[sql-error]', err.message, '\n  ', r.stmt.sql.slice(0, 120));
        results.push({ type: 'error', error: { message: err.message } });
      }
    }

    send(200, { baton: 'baton-1', base_url: `http://127.0.0.1:${PORT}`, results });
  });
});

/*
 * SE LEVANTAN DOS SERVIDORES: HTTP y HTTPS.
 * El código exige `https://` porque Turso real lo exige, y esa comprobación
 * está bien: no se toca. Para que el entorno de prueba cumpla la regla, se
 * levanta también en TLS con un certificado autofirmado. El cliente de Node
 * lo acepta con NODE_TLS_REJECT_UNAUTHORIZED=0, sólo en local.
 */
server.listen(PORT, '127.0.0.1', () => {
  console.log(`[turso-falso] http://127.0.0.1:${PORT} · SQLite en memoria`);
});

try {
  const { readFileSync } = await import('node:fs');
  const https = createHttpsServer(
    { key: readFileSync('/tmp/tls/key.pem'), cert: readFileSync('/tmp/tls/cert.pem') },
    server.listeners('request')[0],
  );
  https.listen(PORT + 1, '127.0.0.1', () => {
    console.log(`[turso-falso] https://127.0.0.1:${PORT + 1} · TLS`);
  });
} catch (err) {
  console.warn('[turso-falso] sin TLS (falta el certificado):', err.message);
}
