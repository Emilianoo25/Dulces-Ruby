import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://dulces-ruby.vercel.app',
  // El recetario se retiró el 23/12/2026: los enlaces viejos van a la tienda
  redirects: { '/catalogo': '/' },
  integrations: [
    preact(),
    // El panel es privado: fuera del sitemap
    sitemap({ filter: (page) => !page.includes('/panel') }),
  ],
});
