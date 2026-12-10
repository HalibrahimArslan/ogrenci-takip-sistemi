// Öğrenci Takip – servis çalışanı.
// Veriler sunucudadır; sayfalar her zaman ağdan gelir. Ağ yoksa çevrimdışı sayfası gösterilir.
const ONBELLEK = 'ogrenci-takip-v1';
const CEVRIMDISI = '/cevrimdisi.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll([CEVRIMDISI, '/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((anahtarlar) => Promise.all(anahtarlar.filter((a) => a !== ONBELLEK).map((a) => caches.delete(a)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => caches.match(CEVRIMDISI)));
});
