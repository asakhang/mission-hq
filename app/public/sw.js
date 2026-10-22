// Mission HQ service worker (adapted from Kamernet Live's sw.js).
// 1) Offline shell: pages are network-first with the last good copy as fallback; built files (hashed names, never
//    change) are cache-first. Only this site's own files are cached; calls to Supabase are never cached.
// 2) Push: shows the notification and opens (or focuses) the app when it is tapped.
const CACHE = "hq-shell-v1";
const SCOPE = self.registration.scope; // https://asakhang.github.io/mission-hq/

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([SCOPE, SCOPE + "manifest.webmanifest", SCOPE + "icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(SCOPE)) return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(CACHE)).put(SCOPE, res.clone());
        return res;
      } catch {
        return (await caches.match(SCOPE)) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && new URL(req.url).pathname.includes("/assets/")) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  })());
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Mission HQ", {
    body: d.body || "Something needs you", tag: d.tag || undefined,
    icon: SCOPE + "icons/icon-192.png", badge: SCOPE + "icons/icon-192.png",
    data: { url: d.url || SCOPE },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || SCOPE;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) if (w.url.startsWith(SCOPE)) { await w.focus(); return; }
    await self.clients.openWindow(url);
  })());
});
