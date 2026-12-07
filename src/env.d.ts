// Tipos de cliente de Astro y tipos generados de las Content Collections.
// Son referencias de tipos externas (no archivos del proyecto), así que la
// directiva triple-slash es aquí la forma documentada de cargarlas y la
// regla de ESLint no aplica. Sin la segunda línea, `getCollection()`
// devuelve `any` y se pierde toda la comprobación del esquema zod.
/* eslint-disable @typescript-eslint/triple-slash-reference */
/// <reference types="astro/client" />
/// <reference path="../.astro/types.d.ts" />
