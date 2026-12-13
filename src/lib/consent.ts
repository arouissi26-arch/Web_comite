/**
 * consent.ts — cookies de la web y consentimiento. SOLO para el navegador.
 *
 * DOS COOKIES, NINGUNA MÁS
 *   · `cefa_consent` («1» / «0»): recuerda la decisión. Es técnica (sin ella el
 *     banner reaparecería en cada página), no necesita consentimiento. 180 días.
 *   · `cefa_vid`: identificador anónimo aleatorio para saber cuántos visitantes
 *     DISTINTOS vuelven. Solo se crea si la persona pulsa «Accepta», se borra
 *     si rechaza, y nunca se crea si el navegador envía DNT / GPC. 395 días.
 *
 * El servidor guarda un HMAC de este id, no el id. Ver /api/track.
 */

export const COOKIE_CONSENT = 'cefa_consent';
export const COOKIE_VID = 'cefa_vid';
export const CONSENT_DAYS = 180;
export const VID_DAYS = 395;

export function leerCookie(nombre: string): string | null {
  for (const parte of document.cookie.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nombre) return v.join('=') || null;
  }
  return null;
}

export function escribirCookie(nombre: string, valor: string, dias: number): void {
  const segura = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${nombre}=${valor}; Max-Age=${dias * 86_400}; Path=/; SameSite=Lax${segura}`;
}

export function borrarCookie(nombre: string): void {
  document.cookie = `${nombre}=; Max-Age=0; Path=/; SameSite=Lax`;
}

/** 16 bytes aleatorios en base64url (22 caracteres). */
export function nuevoVid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** «No me rastrees» o Global Privacy Control: se trata como rechazo. */
export function senalNoRastrear(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

export function consentimiento(): 'si' | 'no' | null {
  const v = leerCookie(COOKIE_CONSENT);
  return v === '1' ? 'si' : v === '0' ? 'no' : null;
}

/** El id anónimo, solo si hay consentimiento vigente y no hay señal DNT/GPC. */
export function vidConConsentimiento(): string | null {
  if (senalNoRastrear() || consentimiento() !== 'si') return null;
  const vid = leerCookie(COOKIE_VID);
  return vid && /^[A-Za-z0-9_-]{22}$/.test(vid) ? vid : null;
}
