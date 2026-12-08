/** Tipus de scripts/color.mjs per a `astro check` (TS estricte). */
export declare function parseTokens(cssSource: string): Record<string, string>;
export declare function luminance(hex: string): number;
export declare function contrast(a: string, b: string): number;
export type PairKind = 'text' | 'ui' | 'info';
export declare const PAIRS: ReadonlyArray<readonly [string, string, PairKind, string]>;
