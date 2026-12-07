// Astro's glob loader can retain the final deleted entry when a collection becomes empty.
// Rebuild the generated content store so removed or example entries cannot leak into production.
import { rmSync } from 'node:fs';
rmSync('.astro/data-store.json', { force: true });
rmSync('node_modules/.astro/data-store.json', { force: true });
