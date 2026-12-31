/* Service worker: cache app shell sahaja (network-first).
   Data Google Sheet & Apps Script TIDAK pernah dicache di sini —
   data terakhir disimpan oleh app sendiri dalam localStorage. */
const VERSION = "v34-2026-12-31";
const SHELL = "planner-shell-" + VERSION;
const FILES = [
  "./", "./index.html", "./manifest.webmanifest",
  "./css/base.css", "./css/views.css", "./css/print.css",
  "./js/app.js",
  "./js/config.js",
  "./js/data-cuti.js",
  "./js/data-khas.js",
  "./js/data-oncall.js",
  "./js/data-cmehta.js",
  "./js/data-timeoff.js",
  "./js/data-roster.js", "./js/data-kesel.js", "./js/data-latihan.js",
  "./js/data-gantian.js",
  "./js/data.js",
  "./js/gviz.js",
  "./js/store.js",
  "./js/ui.js",
  "./js/util.js",
  "./js/view-admin.js",
  "./js/view-calendar.js",
  "./js/view-settings.js",
  "./js/view-today.js",
  "./js/view-unit.js",
  "./js/view-jadual.js",
  "./js/view-gantian.js", "./js/view-gantian-staf.js", "./js/view-latihan.js",
  "./icons/favicon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"
];
const NEVER = /(^|\.)(docs\.google\.com|script\.google\.com|script\.googleusercontent\.com|googleusercontent\.com)$/;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("planner-") && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (NEVER.test(url.hostname)) return;                 // data: terus ke rangkaian
  const sameOrigin = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !font) return;
  if (sameOrigin && url.searchParams.has("demo")) return;
  // network-first: versi terbaru bila ada internet, cache bila offline
  // cache: "no-cache" = sentiasa semak dengan server (ETag), elak cache HTTP GitHub Pages (10 minit)
  e.respondWith(fetch(req, sameOrigin ? { cache: "no-cache" } : undefined).then(res => {
    if (res.ok && (sameOrigin || font)) { const cp = res.clone(); caches.open(SHELL).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: sameOrigin }).then(r => r || (req.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
