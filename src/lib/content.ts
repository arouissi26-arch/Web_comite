import { getCollection } from 'astro:content';
import type { Locale } from '../i18n';
export function translate(value: {ca?: string; es?: string}, lang: Locale) { return { text:value[lang] ?? value[lang === 'ca' ? 'es' : 'ca'] ?? '', fallback:!value[lang] }; }
export async function loadContent() {
 const [strikes, statements] = await Promise.all([getCollection('vagues'),getCollection('comunicats')]);
 const numbers = statements.map(x=>x.data.number).sort((a,b)=>a-b);
 if(numbers.some((n,i)=>n!==i+1)) throw new Error('Los comunicados deben estar numerados de forma correlativa desde 1, sin duplicados.');
 if(import.meta.env.PROD && [...strikes,...statements].some(x=>x.data.example)) throw new Error('Hay datos de ejemplo: retirarlos antes de producción.');
 return {strikes, statements: statements.sort((a,b)=>b.data.number-a.data.number)};
}
