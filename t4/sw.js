/* t4 kill-switch: clears caches left by earlier test builds, unregisters itself, reloads open tabs */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      const ks = await caches.keys();
      await Promise.all(ks.map(function (k) { return caches.delete(k); }));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
    try {
      const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of cs) { try { c.navigate(c.url); } catch (err) {} }
    } catch (err) {}
    try { await self.registration.unregister(); } catch (err) {}
  })());
});
