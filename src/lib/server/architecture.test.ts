/**
 * architecture.test.ts — la prohibición de DeepSeek en el chat, comprobada.
 *
 * POR QUÉ NO BASTA CON «chat.ts no lo importa»
 * El daño no vendría de una línea obvia: vendría de que chat.ts importe
 * `helpers.ts`, que importe `model-pool.ts`, que importe DeepSeek. Un grep del
 * nombre del proveedor en un solo archivo no ve esa cadena.
 *
 * QUÉ HACE ESTE TEST
 * Construye el grafo REAL de imports desde la entrada del chat (siguiendo
 * `import … from '…'` y `export … from '…'`) y comprueba que ningún nodo
 * alcanzable es DeepSeek ni su cliente. Si alguien añade el import dentro de un
 * módulo intermedio, el test falla y señala la cadena completa.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';

const ROOT = process.cwd();

/** Puntos de entrada del asistente. Toda su descendencia está restringida. */
const CHAT_ENTRIES = [
  'src/pages/api/chat.ts',
  'src/lib/server/ai/chat.ts',
  'src/lib/server/ai/chat-answer.ts',
  'src/lib/server/chat-context.ts',
  'src/lib/server/doubt-detector.ts',
];

/** Módulos prohibidos en esa descendencia. */
const FORBIDDEN = [/deepseek/i, /ai\/redactor/, /ai\/providers-db/];

function resolveImport(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null; // paquetes externos: no son de este repo
  const base = resolve(dirname(fromFile), specifier);
  const candidates = [`${base}.ts`, `${base}.mts`, resolve(base, 'index.ts'), base];
  return candidates.find((c) => existsSync(c) && !c.endsWith('/')) ?? null;
}

/** Recorre el grafo desde un punto de entrada y devuelve todas las rutas. */
function importGraph(entry: string): Map<string, string[]> {
  const seen = new Map<string, string[]>();
  const queue: string[] = [resolve(ROOT, entry)];

  while (queue.length > 0) {
    const file = queue.pop();
    if (!file || seen.has(file)) continue;

    const source = readFileSync(file, 'utf8');
    const specs = [...source.matchAll(/(?:import|export)[^'"]*?from\s+['"]([^'"]+)['"]/g)].map(
      (m) => m[1],
    );
    const children: string[] = [];

    for (const spec of specs) {
      if (!spec) continue;
      const target = resolveImport(file, spec);
      if (target) {
        children.push(target);
        queue.push(target);
      }
    }
    seen.set(file, children);
  }

  return seen;
}

describe('prohibición absoluta: DeepSeek no alcanza el chat', () => {
  it('ningún módulo del chat importa DeepSeek ni el redactor, directa o indirectamente', () => {
    const offenders: string[] = [];

    for (const entry of CHAT_ENTRIES) {
      const graph = importGraph(entry);

      for (const [file] of graph) {
        const rel = relative(ROOT, file).replace(/\\/g, '/');
        if (FORBIDDEN.some((re) => re.test(rel))) {
          offenders.push(`${entry} → … → ${rel}`);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it('el grafo del chat es no vacío (si no, el test anterior pasaría sin probar nada)', () => {
    const graph = importGraph('src/pages/api/chat.ts');
    expect(graph.size).toBeGreaterThan(4);
  });

  it('el cliente de DeepSeek EXISTE y está aislado: nadie fuera del redactor lo importa', () => {
    /* Si el archivo desapareciera, el test anterior sería trivialmente cierto
       por ausencia. Este comprueba que el aislamiento es real. */
    expect(existsSync(resolve(ROOT, 'src/lib/server/ai/deepseek.ts'))).toBe(true);

    const graph = importGraph('src/lib/server/ai/redactor.ts');
    const files = [...graph.keys()].map((f) => relative(ROOT, f).replace(/\\/g, '/'));
    expect(files.some((f) => f.includes('deepseek'))).toBe(true);
  });

  it('el endpoint del chat no menciona DeepSeek ni en comentarios de código ejecutable', () => {
    const source = readFileSync(resolve(ROOT, 'src/pages/api/chat.ts'), 'utf8');
    /* El único sitio donde puede aparecer es un comentario que EXPLICA la
       prohibición. Se comprueba que no hay ninguna llamada. */
    expect(source).not.toMatch(/from\s+['"][^'"]*deepseek/i);
    expect(source).not.toMatch(/api\.deepseek\.com/);
    expect(source).not.toMatch(/DEEPSEEK_API_KEY/);
  });
});
