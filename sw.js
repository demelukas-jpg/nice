const CACHE_NAME = 'kalendarz-zadan-pwa-v1';
const APP_SHELL = [
    './todo.html',
    './manifest.webmanifest',
    './icon-192.png',
    './icon-512.png',
    './icon-maskable-512.png',
    './apple-touch-icon.png'
];

// Hosty, których nigdy nie wolno cache'ować (synchronizacja danych z Dyskiem Google)
function isBypassUrl(url) {
    return (
        url.hostname.includes('script.google.com') ||
        url.hostname.includes('script.googleusercontent.com') ||
        url.hostname.includes('drive.google.com')
    );
}

// Zewnętrzne zasoby statyczne (Tailwind CDN, Google Fonts) — cache jako fallback offline
function isCacheableExternal(url) {
    return (
        url.hostname === 'cdn.tailwindcss.com' ||
        url.hostname === 'fonts.googleapis.com' ||
        url.hostname === 'fonts.gstatic.com'
    );
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    if (isBypassUrl(url)) return;

    // App shell (same-origin): network-first, aby po pushu na GitHub Pages szybko łapać aktualizacje
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.status === 200) {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                    }
                    return res;
                })
                .catch(() => caches.match(req).then((cached) => cached || caches.match('./todo.html')))
        );
        return;
    }

    // Zewnętrzny Tailwind / czcionki: cache-first z odświeżaniem w tle
    if (isCacheableExternal(url)) {
        event.respondWith(
            caches.match(req).then((cached) => {
                const networkFetch = fetch(req)
                    .then((res) => {
                        if (res && (res.status === 200 || res.type === 'opaque')) {
                            const copy = res.clone();
                            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                        }
                        return res;
                    })
                    .catch(() => cached);
                return cached || networkFetch;
            })
        );
    }
});
