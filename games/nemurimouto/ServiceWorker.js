// Refresh the aspect-limit CSS even when the product version is unchanged.
const cacheName = "pachipoi-Nemurimouto-0.11c" + "-aspect-cap-1";
const contentToCache = [
    "Build/web_c.loader.js",
    "Build/web_c.framework.js.unityweb",
    "Build/web_c.data.unityweb",
    "Build/web_c.wasm.unityweb",
    "TemplateData/style.css"

];

self.addEventListener('install', function (e) {
    console.log('[Service Worker] Install');
    
    e.waitUntil((async function () {
      const cache = await caches.open(cacheName);
      console.log('[Service Worker] Caching all: app shell and content');
      await cache.addAll(contentToCache);
    })());
});

self.addEventListener('fetch', function (e) {
    e.respondWith((async function () {
      const cache = await caches.open(cacheName);
      let response = await cache.match(e.request);
      console.log(`[Service Worker] Fetching resource: ${e.request.url}`);
      if (response) { return response; }

      response = await fetch(e.request);
      console.log(`[Service Worker] Caching new resource: ${e.request.url}`);
      cache.put(e.request, response.clone());
      return response;
    })());
});
