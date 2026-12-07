/**
 * tokens.ts — espejo en TypeScript de los COLORES de tokens.css.
 *
 * Existe solo porque algunos valores deben viajar a atributos HTML
 * (theme-color, og:image, datos del mapa) donde no se puede usar var().
 * Es un espejo, no una segunda fuente de verdad: `npm run check:tokens`
 * falla si este archivo y tokens.css divergen.
 *
 * No añadas colores aquí sin añadirlos antes a tokens.css y DESIGN.md.
 */
export const colors = {
  paper: "#f4f3ee",
  paperSunk: "#e9e8e1",
  ink: "#11110e",
  inkSoft: "#3a3a34",
  inkMute: "#66655c",
  inkMuteOnInk: "#b9b8ae",
  mark: "#ffd60a",
  alert: "#d6281c",
  onAlert: "#ffffff",
} as const;

export type ColorName = keyof typeof colors;
