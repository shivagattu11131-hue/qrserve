self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'QRServe', body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'QRServe alert';
  const options = {
    body: data.body || 'A customer needs assistance.',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: data.tag || 'qrserve-call',
    renotify: true,
    data: { url: data.url || '/dashboard' },
    vibrate: [200, 100, 200, 100, 300],
    requireInteraction: true,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/dashboard';
  event.waitUntil((async () => {
    const allClients = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of allClients) {
      if ('focus' in client) {
        await client.focus();
        if ('navigate' in client) {
          try { await client.navigate(target); } catch {}
        }
        return;
      }
    }
    if (clients.openWindow) await clients.openWindow(target);
  })());
});
