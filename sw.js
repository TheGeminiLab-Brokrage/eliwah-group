/* The OLD Eliwah offer generator (until 9 Dec 2026) registered a service worker here, sw.js, that kept the old app
 * in phones' caches. This site is now the Eliwah Group sales app, which has no service worker. A phone that had the
 * old app checks this file on its next visit, finds it changed, and runs this one: it deletes every cache the old
 * app kept, takes itself off the phone, and reloads the open pages so they come from the server: the new app.
 * The old app is kept in the repository branch old-offer-generator-2026-12-09. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.registration.unregister(); })
      .then(function () { return self.clients.matchAll({ type: 'window' }); })
      .then(function (list) { list.forEach(function (c) { try { c.navigate(c.url); } catch (err) { /* it reloads by itself next time */ } }); })
  );
});
/* nothing is served from a cache any more: every request goes to the network */
self.addEventListener('fetch', function () {});
