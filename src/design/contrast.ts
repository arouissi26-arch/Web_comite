/**
 * contrast.ts — cálculo WCAG reutilizable por la página-espécimen.
 * La lógica es la misma que scripts/check-tokens.mjs (que es autónomo
 * a propósito: se ejecuta sin build). Si cambias una, cambia la otra.
 */
import { colors, type ColorName } from "./tokens";

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  return (
    0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
  );
}

/** Ratio de contraste WCAG entre dos colores. */
export function ratio(a: ColorName, b: ColorName): number {
  const [l1, l2] = [luminance(colors[a]), luminance(colors[b])].sort(
    (x, y) => y - x,
  ) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

export function ratioLabel(a: ColorName, b: ColorName): string {
  return `${ratio(a, b).toFixed(2)}:1`;
}
