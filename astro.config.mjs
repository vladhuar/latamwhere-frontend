// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

// Sitio estático para Cloudflare Pages. Las páginas que necesitan datos se
// generan en el build consultando la API pública; el resto (filtros,
// paginación, búsqueda, reportes y panel admin) se hidrata en el navegador.
const nodeGlobal = /** @type {{ process?: { env?: Record<string, string | undefined>; cwd?: () => string } }} */ (
  globalThis
);
const nodeProcess = nodeGlobal.process;
const mode = nodeProcess?.env?.NODE_ENV === 'development' ? 'development' : 'production';
const env = loadEnv(mode, nodeProcess?.cwd?.() || '.', '');
const site = (nodeProcess?.env?.SITE_URL || env.SITE_URL || '').trim() || undefined;

export default defineConfig({
  output: 'static',
  site,
  server: {
    port: 4321,
    host: true,
  },
  vite: {
    plugins: [tailwindcss()],
  },
  // La barra de herramientas de desarrollo de Astro no es parte de la app local.
  devToolbar: { enabled: false },
});
