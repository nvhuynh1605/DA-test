import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Trang riêng tư / không có nội dung: chặn máy tìm kiếm (các trang này cũng gắn meta robots noindex) */
const PRIVATE_PATHS = [
  '/admin',
  '/cart',
  '/checkout',
  '/orders',
  '/account',
  '/wishlist',
  '/notifications',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
];

/**
 * robots.txt sinh theo môi trường: sitemap do backend tạo (VITE_API_URL + /seo/sitemap.xml) —
 * Google chấp nhận sitemap ở tên miền khác khi được khai báo trong robots.txt của trang.
 */
function robotsTxt(apiUrl: string | undefined): Plugin {
  const lines = ['User-agent: *', ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`), 'Allow: /'];
  if (apiUrl && /^https?:\/\//.test(apiUrl)) lines.push('', `Sitemap: ${apiUrl.replace(/\/+$/, '')}/seo/sitemap.xml`);
  const content = `${lines.join('\n')}\n`;
  return {
    name: 'dat-robots-txt',
    configureServer(server) {
      server.middlewares.use('/robots.txt', (_req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(content);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: content });
    },
  };
}

/**
 * PWA: điền vào dist/sw.js danh sách file build (JS/CSS/font... trong assets/, trừ trang quản trị) + phiên bản, để service worker
 * lưu sẵn toàn bộ khung ứng dụng khi cài. Nội dung đổi => sw.js đổi => trình duyệt cài bản mới, xoá cache cũ.
 */
function serviceWorkerPrecache(): Plugin {
  const PLACEHOLDER = "const BUILD = { version: 'dev', assets: [] };";
  let outDir = 'dist';
  let assets: string[] = [];
  return {
    name: 'dat-sw-precache',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    generateBundle(_options, bundle) {
      assets = Object.keys(bundle)
        // Trang quản trị (Admin*.js) không lưu sẵn: khách không dùng, nhân viên mở lần đầu sẽ được lưu
        .filter((file) => file.startsWith('assets/') && !file.endsWith('.map') && !file.startsWith('assets/Admin'))
        .sort()
        .map((file) => `/${file}`);
    },
    writeBundle() {
      const file = resolve(outDir, 'sw.js');
      const source = readFileSync(file, 'utf8');
      if (!source.includes(PLACEHOLDER)) throw new Error('public/sw.js: không thấy dòng BUILD để điền danh sách file');
      const version = createHash('sha256').update(assets.join('\n')).digest('hex').slice(0, 12);
      writeFileSync(file, source.replace(PLACEHOLDER, `const BUILD = ${JSON.stringify({ version, assets })};`));
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), tailwindcss(), robotsTxt(env.VITE_API_URL), serviceWorkerPrecache()],
  };
});
