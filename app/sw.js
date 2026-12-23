/* Ask a Grand offline support: network first (so updates show up), cached copy when offline.
   Files are cached without their ?v= tag, so this list doesn't need changing when the version goes up. */
const CACHE = "granted-offline-3";
const SHELL = ["./", "./index.html", "./styles.css", "./print.css", "./data.js", "./experts.js", "./photos.js", "./app.js", "./manifest.webmanifest", "./icons/icon-192.png"];
const plain = (url) => url.split("?")[0];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(plain(e.request.url), copy)); } return res; })
    .catch(() => caches.match(plain(e.request.url)).then((r) => r || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
