import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const tokenFile = 'src/styles/tokens.css';
const css = readFileSync(tokenFile, 'utf8');
const names = ['paper','paper-sunk','ink','ink-soft','ink-mute','mark','alert','on-alert'];
const colors = Object.fromEntries(names.map(name => { const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`)); if (!m) throw new Error(`Missing color: ${name}`); return [name,m[1]]; }));
const luminance = hex => { const rgb = hex.slice(1).match(/../g).map(x => parseInt(x,16)/255).map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4); return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]; };
const pairs = [['ink','paper',4.5],['ink','paper-sunk',4.5],['ink-soft','paper',4.5],['ink-soft','paper-sunk',4.5],['ink-mute','paper',4.5],['ink-mute','paper-sunk',4.5],['paper','ink',4.5],['mark','ink',4.5],['ink','mark',4.5],['on-alert','alert',4.5],['ink','alert',3],['ink','paper',3],['mark','alert',3],['paper','alert',3]];
let failed = false;
for (const [fg,bg,min] of pairs) { const a=luminance(colors[fg]), b=luminance(colors[bg]); const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05); const ok=ratio>=min; console.log(`${fg} / ${bg}: ${ratio.toFixed(2)}:1 (≥${min}) ${ok?'OK':'FAIL'}`); if(!ok) failed=true; }
// Scan source files, including component styles and scripts, but not generated output or documentation.
function scan(dir) { for (const entry of readdirSync(dir,{withFileTypes:true})) { const path=join(dir,entry.name); if(entry.isDirectory()) scan(path); else if (/\.(css|astro|ts|js|mjs|tsx|jsx)$/.test(path) && path!==tokenFile) { const text=readFileSync(path,'utf8'); if (/(?:#[0-9a-fA-F]{3,8})(?![\w-])/.test(text)) {console.error(`Literal hex outside tokens: ${path}`);failed=true;} } } }
scan('src'); scan('scripts'); if(failed) process.exitCode=1;
