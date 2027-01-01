/**
 * aviso-alta.ts — avisa a la comisión de que hay un alta CONFIRMADA.
 *
 * Sin la dirección de quien se suscribe: pueden ser menores y una copia en el
 * buzón no se borraría al darse de baja. La lista está en el panel.
 */
import { CORREO_COMISION } from '../correo';
import { plantillaCorreo } from './correo-plantilla';
import type { Db } from './db';
import { reserveQuota, sendEmail, type SendDeps } from './email';
import { siteUrl } from './site-url';

/** Nunca lanza: el alta ya está hecha aunque el aviso no salga. */
export async function avisarAltaConfirmada(db: Db, deps: SendDeps = {}): Promise<void> {
  try {
    if (!(await reserveQuota(db))) {
      console.error('[confirm] aviso de alta no enviado: cuota diaria agotada.');
      return;
    }

    const site = siteUrl();
    const panel = site ? `${site}/ca/admin/subscriptors/` : null;
    const frase = 'Una persona acaba de confirmar la subscripció als avisos.';

    const sent = await sendEmail(
      {
        to: {
          email: process.env['CEFA_CONTACT_INBOX_EMAIL']?.trim() || CORREO_COMISION,
        },
        subject: '[CEFA web] Nova subscripció confirmada',
        text: panel ? `${frase}\n\nLlista al panell: ${panel}` : frase,
        html: plantillaCorreo({
          lang: 'ca',
          titulo: 'Nova subscripció confirmada',
          resumen: frase,
          parrafos: [frase],
          ...(panel ? { boton: { texto: 'Veure la llista al panell', url: panel } } : {}),
          nota: 'Per privacitat, aquest avís no inclou l’adreça. La llista és al panell.',
        }),
        tag: 'aviso-alta',
      },
      deps,
    );
    if (!sent.ok) console.error('[confirm] el aviso de alta NO salió:', sent.reason);
  } catch (error) {
    console.error(
      '[confirm] aviso de alta no enviado:',
      error instanceof Error ? error.message : error,
    );
  }
}
