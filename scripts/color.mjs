/**
 * color.mjs — càlcul de contrast WCAG compartit entre:
 *  - scripts/check-tokens.mjs (auditor de CI)
 *  - src/pages/ca/_sistema.astro (taula de ratios de l'espècim)
 * Zero dependències.
 */

/** Tokens de color de tokens.css: { '--paper': '#f4f3ee', … }. */
export function parseTokens(cssSource) {
  const raw = {};
  for (const m of cssSource.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    raw[m[1]] = m[2].trim();
  }
  const out = {};
  const resolve = (name, seen = new Set()) => {
    if (out[name] !== undefined) return out[name];
    const value = raw[name];
    if (!value || seen.has(name)) return undefined;
    seen.add(name);
    const alias = /^var\((--[a-z0-9-]+)\)$/.exec(value)?.[1];
    const hex = alias ? resolve(alias, seen) : /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : undefined;
    if (hex) out[name] = hex;
    return hex;
  };
  for (const name of Object.keys(raw)) resolve(name);
  return out;
}

/** Lluminança relativa (sRGB) d'un hex. */
export function luminance(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  const n = (i) => parseInt(full.slice(i, i + 2), 16) / 255;
  const f = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(n(0)) + 0.7152 * f(n(2)) + 0.0722 * f(n(4));
}

/** Raó de contrast WCAG 2.2 entre dos hex. */
export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Parells de rols que s'auditen.
 * tipus: 'text' (≥4.5:1) · 'ui' (≥3:1) · 'info' (sense llindar, amb nota).
 */
export const PAIRS = [
  ['--ink', '--paper', 'text', 'cos i titulars sobre paper'],
  ['--ink', '--paper-sunk', 'text', 'text sobre panells'],
  ['--ink-soft', '--paper', 'text', 'text secundari'],
  ['--ink-soft', '--paper-sunk', 'text', 'text secundari sobre panells'],
  ['--ink-mute', '--paper', 'text', 'metadades sobre paper'],
  ['--ink-mute', '--paper-sunk', 'text', 'metadades sobre panells'],
  ['--paper', '--ink', 'text', 'cos en secció invertida (tinta)'],
  ['--paper-mute', '--ink', 'text', 'metadades en secció invertida'],
  ['--ink', '--mark', 'text', 'text DINS la banda marcador'],
  ['--on-alert', '--alert', 'text', 'text en mode urgència (<48 h)'],
  ['--alert', '--paper', 'text', "alerta COM a text sobre paper"],
  ['--focus', '--paper', 'ui', 'anell de focus sobre paper'],
  ['--focus', '--paper-sunk', 'ui', 'anell de focus sobre panell'],
  ['--mark', '--ink', 'ui', 'anell de focus EN superfície invertida (focus→mark) i banda sobre tinta'],
  ['--on-alert', '--alert', 'ui', 'contorn/icona sobre alerta'],
  ['--alert', '--paper', 'ui', "vora de banner d'urgència sobre paper"],
  ['--ink-mute', '--paper-sunk', 'ui', "vora d'input"],
  ['--ink', '--alert', 'ui', 'TINTA sobre alerta: gran text/UI només (prohibit text petit)'],
  ['--mark', '--paper', 'info', 'banda vs paper: no és text; el text ink de dins la banda el sosté (13.4:1)'],
];
