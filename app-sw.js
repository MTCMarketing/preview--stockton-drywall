/* ============================================================
 *  The owner app's service worker (scope /app).
 *
 *  - Keeps the app's own page and icons so it opens with a weak signal; never keeps answers from Supabase
 *    (the owner must never see an old message count or an old lead as if it were current).
 *  - Shows a push (a new chat message, an estimate request, a review) and, when it is tapped, opens the app
 *    on that exact conversation / request (the push's url carries #/chats/<visitor> or #/leads/<id>).
 * ============================================================ */
const VERSION = "stockton-app-v1";
const SHELL = ["/app", "/app.webmanifest", "/app/icons/icon-192.png", "/app/icons/badge-72.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("stockton-app-") && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, Ably: always the network
  // the app page: the network first (so an update shows at once), the kept copy when offline
  if (req.mode === "navigate" && (url.pathname === "/app" || url.pathname.startsWith("/app/"))) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(VERSION).then((c) => c.put("/app", res.clone()));
          return res;
        })
        .catch(() => caches.match("/app")),
    );
    return;
  }
  // the app's scripts, styles, page data and icons: the kept copy, refreshed behind
  if (/^\/(app\/icons\/|page-data\/(app|app-data)|.*\.(js|css|woff2|ttf)$)/.test(url.pathname)) {
    event.respondWith(
      caches.open(VERSION).then(async (c) => {
        const hit = await c.match(req);
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) c.put(req, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || fresh;
      }),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "Stockton Drywall", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Stockton Drywall";
  event.waitUntil(
    self.registration
      .showNotification(title, {
        body: data.body || "",
        icon: "/app/icons/icon-192.png",
        badge: "/app/icons/badge-72.png",
        tag: data.tag || undefined,
        renotify: Boolean(data.tag),
        data: { url: data.url || "/app", kind: data.kind || "", ref: data.ref || "" },
      })
      .then(() =>
        // an open app updates its counts at once
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: "push", kind: data.kind, ref: data.ref }))),
      )
      .then(() => {
        if (self.navigator && "setAppBadge" in self.navigator) return self.navigator.setAppBadge().catch(() => {});
      }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/app", self.location.origin);
  const local = target.origin === self.location.origin ? target : new URL("/app", self.location.origin);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith("/app"));
      if (open) {
        open.postMessage({ type: "open", hash: local.hash });
        return open.focus();
      }
      return self.clients.openWindow(local.pathname + local.search + local.hash);
    }),
  );
});
