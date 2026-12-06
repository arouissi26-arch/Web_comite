import { ca } from "./ca";
import { es } from "./es";
import { en } from "./en";

export type Locale = "ca" | "es" | "en";
export type Copy = { [Key in keyof typeof ca]: string };

export function getCopy(locale: Locale): Copy {
  return locale === "ca" ? ca : locale === "es" ? es : en;
}
