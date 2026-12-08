import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = process.cwd();
const tokenFile = 'src/styles/tokens.css';
const codeExtensions = new Set(['.astro', '.css', '.html', '.js', '.mjs', '.ts', '.tsx', '.svg']);
const hexPattern = /#[\da-fA-F]{3,8}\b/g;
const errors = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'dist', '.astro'].includes(entry.name)) return [];
      return walk(path);
    }
    return [path];
  }));
  return files.flat();
}

for (const file of await walk(root)) {
  const ext = file.slice(file.lastIndexOf('.'));
  const relativePath = relative(root, file);
  // Standalone social-card SVGs cannot inherit CSS custom properties; their audited fills mirror tokens.css.
  if (!codeExtensions.has(ext) || relativePath === tokenFile || relativePath.startsWith('public/og/')) continue;
  const source = await readFile(file, 'utf8');
  if (hexPattern.test(source)) errors.push(`${relative(root, file)}: hex color outside ${tokenFile}`);
  hexPattern.lastIndex = 0;
}

const tokenSource = await readFile(join(root, tokenFile), 'utf8');
const colors = Object.fromEntries(
  [...tokenSource.matchAll(/--([\w-]+)\s*:\s*(#[\da-fA-F]{6})\s*;/g)].map((match) => [match[1], match[2]]),
);
function luminance(hex) {
  const rgb = hex.slice(1).match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255);
  const linear = rgb.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

const pairs = [
  ['Ink / paper', 'ink', 'paper', 4.5],
  ['Tinta suau / paper', 'ink-soft', 'paper', 4.5],
  ['Tinta apagada / paper', 'ink-mute', 'paper', 4.5],
  ['Ink / paper enfonsat', 'ink', 'paper-sunk', 4.5],
  ['Tinta apagada / paper enfonsat', 'ink-mute', 'paper-sunk', 4.5],
  ['Paper / ink (superfície invertida)', 'paper', 'ink', 4.5],
  ['Paper enfonsat / ink (superfície invertida)', 'paper-sunk', 'ink', 4.5],
  ['Blanc / alerta (text urgent)', 'on-alert', 'alert', 4.5],
  ['Ink / marcador (UI i dada clau)', 'ink', 'mark', 3],
  ['Paper / ink (focus en paper)', 'paper', 'ink', 3],
  ['Marcador / ink (focus en invertit)', 'mark', 'ink', 3],
];
console.log('Contrast ratios (WCAG 2.2 relative luminance):');
for (const [name, foreground, background, minimum] of pairs) {
  const value = contrast(colors[foreground], colors[background]);
  console.log(`${value >= minimum ? 'PASS' : 'FAIL'} ${name}: ${value.toFixed(2)}:1 (min ${minimum}:1)`);
  if (value < minimum) errors.push(`${name} contrast ${value.toFixed(2)}:1 is below ${minimum}:1`);
}
const inkOnAlert = contrast(colors.ink, colors.alert);
console.log(`NOTE Ink / alert: ${inkOnAlert.toFixed(2)}:1; fails 4.5:1 for normal text. Use --on-alert on --alert.`);
if (errors.length) {
  console.error('\nToken checks failed:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('\nToken checks passed.');
}
