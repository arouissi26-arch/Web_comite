/**
 * analitica.ts — constantes y comprobaciones del contador de visitas.
 *
 * Vive aparte de `/api/track` para que el panel pueda leerlas sin importar una
 * ruta de API, y para que los tests las comprueben sin red ni base.
 */

/** Días que se conserva un contador. Pasado esto, `/api/track` lo borra. */
export const RETENCION_DIAS = 400;

/** Huellas de quien aceptó la cookie empiezan por «k» (no es hexadecimal). */
export const PREFIJO_CONSENTIMIENTO = 'k';

/** Robots y previsualizadores: no son visitas de personas y no se registran. */
export const ES_ROBOT =
  /bot|crawl|spider|slurp|headless|preview|lighthouse|monitor|curl|wget|python/i;

export type EstadoComprobacion = 'ok' | 'aviso' | 'ko';

export interface Comprobacion {
  readonly id: string;
  readonly estado: EstadoComprobacion;
  readonly titulo: string;
  readonly detalle: string;
}

export interface EntradaComprobacion {
  /** Valor de RATE_LIMIT_PEPPER (solo importa su longitud; nunca se muestra). */
  readonly pepper: string | undefined;
  readonly correoContacto: string | null;
  readonly primerDia: string | null;
  readonly ultimoDia: string | null;
  /** Hoy, `YYYY-MM-DD` (UTC). Se inyecta para poder probarlo. */
  readonly hoy: string;
}

const dias = (desde: string, hasta: string): number =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);

/**
 * Lo que SE PUEDE COMPROBAR ahora mismo desde el servidor. No incluye
 * promesas de diseño («no hay cookies»): esas se dicen aparte, como lo que
 * son, y no se presentan como un resultado.
 */
export function comprobarPrivacidadVisitas(e: EntradaComprobacion): Comprobacion[] {
  const out: Comprobacion[] = [];

  const pepperOk = typeof e.pepper === 'string' && e.pepper.trim().length >= 16;
  out.push({
    id: 'clau',
    estado: pepperOk ? 'ok' : 'ko',
    titulo: 'Clau secreta per a l’anonimització',
    detalle: pepperOk
      ? 'RATE_LIMIT_PEPPER està configurada: la IP no es desa, només un HMAC del dia amb aquesta clau.'
      : 'Falta RATE_LIMIT_PEPPER (mínim 16 caràcters). Sense clau, el comptador no desa res: és preferible a desar un hash que es pugui revertir.',
  });

  out.push({
    id: 'correu',
    estado: e.correoContacto ? 'ok' : 'aviso',
    titulo: 'Via per exercir els drets (RGPD)',
    detalle: e.correoContacto
      ? 'Hi ha un correu de contacte configurat i la política de privacitat el mostra.'
      : 'No hi ha correu de contacte (PUBLIC_CEFA_EMAIL). La política remet al formulari; convé tenir una adreça pròpia.',
  });

  if (e.primerDia === null) {
    out.push({
      id: 'retencio',
      estado: 'ok',
      titulo: `Conservació limitada (${RETENCION_DIAS} dies)`,
      detalle: 'Encara no hi ha dades desades.',
    });
  } else {
    const edat = dias(e.primerDia, e.hoy);
    out.push({
      id: 'retencio',
      estado: edat > RETENCION_DIAS + 30 ? 'aviso' : 'ok',
      titulo: `Conservació limitada (${RETENCION_DIAS} dies)`,
      detalle:
        edat > RETENCION_DIAS + 30
          ? `La dada més antiga té ${edat} dies: la neteja automàtica no s’ha executat. Es fa sola quan arriben visites.`
          : `La dada més antiga és del ${e.primerDia} (${edat} dies).`,
    });
  }

  if (e.ultimoDia === null) {
    out.push({
      id: 'rep',
      estado: 'aviso',
      titulo: 'El comptador rep visites',
      detalle:
        'Encara no ha arribat cap visita. Si la web ja és pública, comprova que la base té les migracions aplicades i que RATE_LIMIT_PEPPER existeix. Les visites amb «No em rastregis» activat no es compten.',
    });
  } else {
    const retard = dias(e.ultimoDia, e.hoy);
    out.push({
      id: 'rep',
      estado: retard > 3 ? 'aviso' : 'ok',
      titulo: 'El comptador rep visites',
      detalle:
        retard > 3
          ? `L’última visita comptada és del ${e.ultimoDia} (fa ${retard} dies).`
          : `Última visita comptada: ${e.ultimoDia}.`,
    });
  }

  return out;
}
