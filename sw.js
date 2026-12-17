// MRL Orçamentos — service worker da vitrine (cache versionado).
// Ao publicar uma versão nova, suba o número do cache e o ?v= do app.js no index.html.
const CACHE_NAME = 'mrl-orcamentos-v7';
const ARQUIVOS = ['./', 'index.html', 'js/app.js?v=7', 'manifest.json', 'icon.svg',
  'assets/camada-hexagono.webp', 'assets/camada-conectores-esquerda.webp',
  'assets/camada-conectores-direita.webp', 'assets/camada-antenas.webp',
  'assets/camada-particulas.webp', 'assets/camada-logo.webp',
  'assets/entrada-hexagonal.webp', 'assets/entrada-hexagonal.jpg',
  'assets/logo-circular-sem-fundo.webp', 'assets/logo-circular-sem-fundo.png',
  'assets/icon-192.png', 'assets/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copia));
        return resposta;
      })
      .catch(() => caches.match(event.request))
  );
});
