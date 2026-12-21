/*
 * Service worker của DAT:
 *  - PWA: lưu sẵn khung ứng dụng (index.html + JS/CSS) để mở được khi mạng chập chờn / mất mạng;
 *  - Web Push: nhận thông báo đẩy và mở đúng trang khi bấm vào thông báo.
 *
 * BUILD do vite.config.ts (plugin dat-sw-precache) điền khi build: phiên bản + danh sách file trong dist/assets.
 * Mỗi lần build có file mới => sw.js đổi => trình duyệt cài bản mới, xoá cache cũ.
 */
const BUILD = { version: 'dev', assets: [] };

const CACHE_PREFIX = 'dat-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-${BUILD.version}`;
const ASSET_CACHE = `${CACHE_PREFIX}assets-${BUILD.version}`;
const SHELL_URL = '/';
const OFFLINE_URL = '/offline.html';
const STATIC_FILES = [OFFLINE_URL, '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL_CACHE);
      // Thiếu 1 file (vd: đang chạy dev) không làm hỏng việc cài service worker
      await Promise.allSettled([SHELL_URL, ...STATIC_FILES].map((url) => shell.add(url)));
      if (BUILD.assets.length) {
        const assets = await caches.open(ASSET_CACHE);
        await Promise.allSettled(BUILD.assets.map((url) => assets.add(url)));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX) && !keep.has(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // API (kể cả khi cùng tên miền) và tài nguyên tên miền khác: luôn đi thẳng mạng, không cache
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Mở trang: ưu tiên mạng (luôn có bản mới), mất mạng => khung ứng dụng đã lưu (SPA tự vẽ đúng trang)
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok && (response.headers.get('content-type') || '').includes('text/html')) {
            const shell = await caches.open(SHELL_CACHE);
            await shell.put(SHELL_URL, response.clone());
          }
          return response;
        } catch {
          return (
            (await caches.match(SHELL_URL, { cacheName: SHELL_CACHE, ignoreVary: true })) ||
            (await caches.match(OFFLINE_URL, { ignoreVary: true })) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  // File build có hash trong tên (không bao giờ đổi nội dung) => lấy từ cache trước
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      (async () => {
        // ignoreVary: máy chủ hay gửi "Vary: Origin" — import() có header Origin nên sẽ không khớp bản đã lưu
        const cached = await caches.match(request, { ignoreVary: true });
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          const assets = await caches.open(ASSET_CACHE);
          await assets.put(request, response.clone());
        }
        return response;
      })(),
    );
    return;
  }

  // Icon, manifest...: dùng bản đã lưu nếu mất mạng
  if (STATIC_FILES.includes(url.pathname) || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(request, { ignoreVary: true })) || Response.error()),
    );
  }
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'DAT', body: event.data ? event.data.text() : '' };
  }
  const url = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/notifications';
  event.waitUntil(
    self.registration.showNotification(data.title || 'DAT', {
      body: data.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      // Cùng loại (vd: ORDER) => thông báo mới thay thông báo cũ thay vì xếp chồng
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/notifications', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      // Đã mở cửa hàng => dùng lại tab đó
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
          await client.focus();
          if ('navigate' in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
