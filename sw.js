// MOMO service worker — Web Push only (no caching, so it can never serve a stale game)
self.addEventListener('install', (e) => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const PLAY_URL = '/mfm-dl-x7k3q9/play/';

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (err) { d = { title: 'لعبة المدير الفني', body: event.data ? event.data.text() : '' }; }

  const title = d.title || 'لعبة المدير الفني';
  const opts = {
    body: d.body || '',
    icon: d.icon || '/mfm-dl-x7k3q9/notify-icon-512.png',
    badge: d.badge || '/mfm-dl-x7k3q9/notify-badge.png',
    tag: d.tag || 'momo',
    renotify: true,
    requireInteraction: false,
    dir: 'rtl',
    lang: 'ar',
    data: { url: d.url || PLAY_URL },
    actions: d.actions || [
      { action: 'play', title: 'العب دلوقتي' },
      { action: 'later', title: 'بعدين' },
    ],
  };
  // the big picture: ignored by browsers that do not support it
  if (d.image) opts.image = d.image;

  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || '';
  const url = (event.notification.data && event.notification.data.url) || PLAY_URL;
  event.notification.close();

  if (action === 'later') return;   // "بعدين" only dismisses

  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.indexOf('/play/') >= 0 && 'focus' in c) return c.focus();
    }
    return self.clients.openWindow(url);
  }));
});
