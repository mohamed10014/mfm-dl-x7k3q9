// MOMO service worker — Web Push only (no caching, so it can never serve a stale game)
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (err) { d = { title: 'لعبة المدير الفني', body: event.data ? event.data.text() : '' }; }
  const title = d.title || 'لعبة المدير الفني';
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: d.icon || '/mfm-dl-x7k3q9/icon-192.png',
    badge: d.badge || d.icon || '/mfm-dl-x7k3q9/icon-192.png',
    tag: d.tag || 'momo',
    dir: 'rtl',
    lang: 'ar',
    data: { url: d.url || '/mfm-dl-x7k3q9/play/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/mfm-dl-x7k3q9/play/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.indexOf('/play/') >= 0 && 'focus' in c) return c.focus();
    }
    return self.clients.openWindow(url);
  }));
});
