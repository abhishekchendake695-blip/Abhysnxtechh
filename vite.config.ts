import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import path from 'node:path';

const SITE_URL = 'https://abhishektechsolutions.com';

const ROUTES = [
  '', 'about', 'services', 'services/website-development', 'services/ai-machine-learning',
  'services/android-development', 'services/business-software', 'services/education-software',
  'services/ecommerce-development', 'portfolio', 'pricing', 'contact', 'faq', 'quote',
  'privacy', 'terms',
];

/** Emits robots.txt and sitemap.xml at build time, so they cannot drift from the routes. */
function seoAssets(): Plugin {
  return {
    name: 'ats-seo-assets',
    apply: 'build',
    generateBundle() {
      const robots = [
        'User-agent: *', 'Allow: /', 'Disallow: /client', 'Disallow: /admin',
        'Disallow: /login', 'Disallow: /register', '', `Sitemap: ${SITE_URL}/sitemap.xml`, '',
      ].join('\n');

      const urls = ROUTES.map((route) => {
        const priority = route === '' ? '1.0' : route.startsWith('services') ? '0.8' : '0.6';
        return `  <url><loc>${SITE_URL}/${route}</loc><changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
      }).join('\n');

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
    },
  };
}

const supabaseUrl = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? '';

export default defineConfig({
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey),
  },
  plugins: [react(), seoAssets()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  css: { postcss: { plugins: [tailwindcss(), autoprefixer()] } },
  server: { port: 5173, proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
  preview: { port: 4173, proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } } },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
});

