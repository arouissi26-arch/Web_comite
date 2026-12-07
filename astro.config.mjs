import { defineConfig } from 'astro/config';
export default defineConfig({ output: 'static', site: process.env.SITE_URL || undefined, vite: { server: { allowedHosts: ['.e2b.app'] } } });
