import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const routes = [
  ['/', '1.0'],
  ['/lugat', '0.9'],
  ['/darajalar', '0.9'],
  ['/oyinlar', '0.9'],
  ['/takrorlash', '0.8'],
  ['/ilova', '0.8'],
  ['/profil', '0.5'],
  ['/biz-haqimizda', '0.6'],
  ['/aloga', '0.6'],
  ['/maxfiylik', '0.4'],
  ['/shartlar', '0.4'],
];

const title = 'Worthub — Nemis–o‘zbek lug‘ati va so‘z o‘rganish platformasi';
const description = 'Nemis–o‘zbek lug‘ati, 10 ta o‘yin, takrorlash tizimi va har kuni yangi so‘zlar. Worthub bilan nemis tilini oson o‘rganing.';

function htmlI18n(siteUrl) {
  const values = {
    __WORTHUB_TITLE__: title,
    __WORTHUB_DESCRIPTION__: description,
    __WORTHUB_OG_IMAGE__: `${siteUrl}/og-image.svg`,
    __WORTHUB_CANONICAL__: `${siteUrl}/`,
  };
  const escape = (value) => String(value).replace(/[&<>"]/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
  })[char]);
  return {
    name: 'worthub-html-meta',
    transformIndexHtml(html) {
      return Object.entries(values).reduce((result, [key, value]) => result.split(key).join(escape(value)), html);
    },
  };
}

/** Public sitemap/robots only. The secret admin route is never listed. */
function seoFiles(siteUrl) {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(([route, priority]) => `  <url><loc>${siteUrl}${route}</loc><priority>${priority}</priority></url>`).join('\n')}
</urlset>
`;
  const robots = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;
  const serve = (body, type) => (_req, res) => {
    res.statusCode = 200;
    res.setHeader('Content-Type', `${type}; charset=utf-8`);
    res.end(body);
  };
  return {
    name: 'worthub-seo-files',
    configureServer(server) {
      server.middlewares.use('/sitemap.xml', serve(sitemap, 'application/xml'));
      server.middlewares.use('/robots.txt', serve(robots, 'text/plain'));
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_TARGET || 'http://localhost:5000';
  const siteUrl = (env.VITE_SITE_URL || env.SITE_URL || 'http://localhost:5173').replace(/\/+$/, '');

  return {
    plugins: [react(), htmlI18n(siteUrl), seoFiles(siteUrl)],
    server: {
      fs: { allow: [process.cwd()] },
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/uploads': { target: apiTarget, changeOrigin: true },
      },
    },
    preview: {
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/uploads': { target: apiTarget, changeOrigin: true },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      target: 'es2022',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('pdfjs-dist')) return 'pdfjs';
            if (id.includes('framer-motion')) return 'motion';
            if (id.includes('node_modules/react')) return 'react-vendor';
          },
        },
      },
    },
  };
});
