const CACHE_VERSION = 'v12';
const SHELL_CACHE = `karya-shell-${CACHE_VERSION}`;
const ASSET_CACHE = `karya-assets-${CACHE_VERSION}`;
const SHELL_FILES = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

const NEVER_CACHE = /^\/(api|socket\.io|uploads)(\/|$)/;

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || NEVER_CACHE.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache.put() throws on a 206 (a Range request, e.g. from a prefetch or a resumed load) — only full responses are cacheable.
          if (response.status === 200) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || Response.error())),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            // response.ok is true for a 206 too, but Cache.put() rejects any non-200 status.
            if (response.status === 200) {
              const copy = response.clone();
              caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.status === 200) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});

const SNOOZE_ACTIONS = {
  snooze10: { choice: '10m', title: 'Snooze 10 min', again: 'in 10 minutes' },
  snooze30: { choice: '30m', title: 'Snooze 30 min', again: 'in 30 minutes' },
  snooze2h: { choice: '2h', title: 'Snooze 2 h', again: 'in 2 hours' },
  snoozeTomorrow: { choice: 'tomorrow', title: 'Until tomorrow', again: 'tomorrow' },
};

// Phones show two buttons next to Open, so an alarm gets its first two snooze choices: 10 or 30 min before a
// daily checklist closes, 30 min or 2 h on a due day. Without a list it keeps the short ones.
const snoozeActionsFor = (choices) => {
  const wanted = Array.isArray(choices) && choices.length ? choices : ['10m', '30m'];
  return Object.entries(SNOOZE_ACTIONS)
    .filter(([, a]) => wanted.includes(a.choice))
    .sort(([, a], [, b]) => wanted.indexOf(a.choice) - wanted.indexOf(b.choice))
    .slice(0, 2)
    .map(([action, a]) => ({ action, title: a.title }));
};

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = data.title || 'KaryaOS';
  const badge = typeof data.badge === 'number' ? data.badge : 0;
  const alarm = !!data.alarm;
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, {
        body: data.body || '',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: data.tag || undefined,
        renotify: !!data.tag,
        vibrate: alarm ? [600, 250, 600, 250, 600, 250, 600] : [200, 100, 200],
        silent: false,
        requireInteraction: alarm || !!data.urgent,
        timestamp: Date.now(),
        actions: alarm && data.snoozeToken ? [{ action: 'open', title: 'Open' }, ...snoozeActionsFor(data.snoozeChoices)] : [{ action: 'open', title: 'Open' }],
        data: { url: data.url || '/', apiUrl: data.apiUrl, snoozeToken: data.snoozeToken },
      }),
      self.navigator && self.navigator.setAppBadge ? (badge > 0 ? self.navigator.setAppBadge(badge) : self.navigator.clearAppBadge()).catch(() => undefined) : Promise.resolve(),
    ]),
  );
});


self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  const snooze = SNOOZE_ACTIONS[event.action];
  if (snooze && data.apiUrl && data.snoozeToken) {
    event.waitUntil(
      fetch(`${data.apiUrl}/checklist-alarms/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: data.snoozeToken, choice: snooze.choice }),
      })
        .then((res) => {
          if (!res.ok) throw new Error('snooze failed');
          return self.registration.showNotification('Snoozed', { body: `We'll remind you again ${snooze.again}.`, icon: '/icon-192.png', tag: event.notification.tag });
        })
        .catch(() => self.registration.showNotification("Couldn't snooze", { body: 'Open the app to snooze it there instead.', icon: '/icon-192.png' })),
    );
    return;
  }

  const target = new URL(data.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
          client.postMessage({ type: 'OPEN_URL', url: target });
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
