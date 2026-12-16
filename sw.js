<<<<<<< HEAD
const CACHE_NAME = "gxo-driver-checkin-v8";
=======
const CACHE_NAME = "gxo-driver-checkin-v9";
>>>>>>> 03d7fc5 (Show 24h site visit count per driver in Admin Panel)

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/app.js",
  "./js/camera.js",
  "./js/db.js",
  "./js/i18n.js",
  "./data/rules.json",
  "./data/rules-data.js",
  "./assets/logo_1.png",
  "./assets/logo_2.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/flags/bg.png",
  "./assets/flags/cs.png",
  "./assets/flags/de.png",
  "./assets/flags/en.png",
  "./assets/flags/fr.png",
  "./assets/flags/pl.png",
  "./assets/flags/ro.png",
  "./assets/flags/ru.png",
  "./assets/flags/tr.png",
  "./assets/rules/site_map.png",
  "./assets/rules/row1_image2.png",
  "./assets/rules/row1_image3.png",
  "./assets/rules/row1_image4.png",
  "./assets/rules/row1_image5.jpeg",
  "./assets/rules/row2_image6.png",
  "./assets/rules/row3_image7.jpeg",
  "./assets/rules/row4_image8.png",
  "./assets/rules/row5_image9.jpeg",
  "./assets/rules/row5_image10.png",
  "./assets/rules/row6_image11.png",
  "./assets/rules/row7_image12.jpeg",
  "./assets/rules/row7_image13.png",
  "./assets/rules/row8_image14.png",
  "./assets/rules/row9_image15.jpeg",
  "./assets/rules/row10_image16.gif",
  "./assets/rules/row11_image17.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
