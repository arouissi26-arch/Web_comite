/**
 * build-guard.ts — engancha `assertContentIntegrity` al build real.
 *
 * POR QUÉ AQUÍ Y NO EN astro.config.mjs
 * Una integración de Astro corre en Node, fuera del bundle: importar
 * `astro:content` desde ella falla al resolver el esquema `astro:`. Este módulo
 * en cambio se importa desde `PageLayout.astro`, que Astro sí compila con sus
 * módulos virtuales, así que `getCollection` funciona y el guardia puede ver
 * las colecciones antes de que se escriba el HTML.
 *
 * SE EJECUTA UNA VEZ (promesa memoizada): PageLayout se instancia una vez por
 * página; sin la caché, el guardia correría 20 veces.
 *
 * EN DEV NO HACE NADA: los datos de ejemplo son justo lo que se quiere ver
 * mientras se diseña, y el aviso «DADES D'EXEMPLE» ya está visible.
 */
import { getCollection } from 'astro:content';
import { assertContentIntegrity } from './content-guard';

let run: Promise<void> | null = null;

export function assertContentOnce(isProduction: boolean, allowExamples: boolean): Promise<void> {
  if (!isProduction) return Promise.resolve();
  run ??= (async () => {
    const [comunicats, vagues] = await Promise.all([
      getCollection('comunicats'),
      getCollection('vagues'),
    ]);
    assertContentIntegrity(comunicats, vagues, { isProduction, allowExamples });
  })();
  return run;
}
