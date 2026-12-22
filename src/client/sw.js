// Shows turn notifications sent by the server, even when no game page is open.
// Copied as is to /sw.js by vite.config.mts. It never intercepts or caches the site's pages.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  const message = event.data === null ? {} : event.data.json();
  event.waitUntil(self.registration.showNotification(message.title ?? 'Terraforming Mars', {
    body: message.body ?? 'It\'s your turn!',
    tag: message.tag,
    icon: '/assets/my-games/icon-192.png',
    data: {url: message.url ?? '/my-games'},
  }));
});

async function openPage(url) {
  const target = new URL(url, self.location.origin).href;
  const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
  const open = windows.find((client) => client.url === target);
  if (open !== undefined) {
    await open.focus();
    return;
  }
  await self.clients.openWindow(target);
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openPage(event.notification.data?.url ?? '/my-games'));
});
