// Shows an alert when the bakery's service wakes this phone. The words are fetched here, so they only appear while signed in.
const lang = async () => (await (await caches.open('bakery')).match('/lang'))?.text().catch(() => 'en');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const hi = (await lang()) === 'hi';
  const list = await fetch('/api/owner/alerts').then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const show = (body, tag) => self.registration.showNotification(hi ? 'मेरी बेकरी' : 'My bakery', { body, tag, icon: '/icon-192.png', badge: '/alert-96.png', vibrate: [200, 100, 200] });
  if (!list.length) return show(hi ? 'कुछ नया आया है। देखने के लिए खोलें।' : 'Something new. Open to see.', 'new');
  const old = new Set((await self.registration.getNotifications()).map((n) => n.tag));
  // Two orders in the same moment: each one gets its own alert, and none is repeated.
  for (const a of list.filter((x, i) => i === 0 || (i < 3 && !old.has(`a${x.id}`) && !shown.has(x.id))).reverse()) { shown.add(a.id); await show(hi ? a.hi : a.en, `a${a.id}`); }
})()));
const shown = new Set();
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((all) => { const open = all.find((c) => c.url.includes('/admin/')); return open ? open.focus() : self.clients.openWindow('/admin/'); })); });
