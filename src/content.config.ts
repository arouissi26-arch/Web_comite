import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import {
  comunicatSchema,
  membreSchema,
  puntSchema,
  vagaSchema,
} from "./content/schemas";

const vagues = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/vagues" }),
  schema: vagaSchema,
});

const comunicats = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/comunicats" }),
  schema: comunicatSchema,
});

const punts = defineCollection({
  loader: glob({
    pattern: "**/*.{json,yml,yaml}",
    base: "./src/content/punts",
  }),
  schema: puntSchema,
});

const membres = defineCollection({
  loader: glob({
    pattern: "**/*.{json,yml,yaml}",
    base: "./src/content/membres",
  }),
  schema: membreSchema,
});

export const collections = { vagues, comunicats, punts, membres };
