// Service Worker: macht die App offline nutzbar.
// Bei jeder Änderung VERSION erhöhen, damit iPhone/iPad die neue Version laden.
const VERSION = 'gym-v2.3.0';
const ASSETS = [
  './',
  'css/app.css',
  'data/bls.json',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'js/app.js',
  'js/charts.js',
  'js/core/activity.js',
  'js/core/caffeine.js',
  'js/core/habits.js',
  'js/core/insights.js',
  'js/core/myday.js',
  'js/core/nutrition.js',
  'js/core/offtime.js',
  'js/core/programs.js',
  'js/core/release.js',
  'js/core/runs.js',
  'js/core/settings.js',
  'js/core/training.js',
  'js/data/exercises.js',
  'js/data/foods.js',
  'js/data/info.js',
  'js/data/routines.js',
  'js/data/verses.js',
  'js/db.js',
  'js/off.js',
  'js/router.js',
  'js/scanner.js',
  'js/timer.js',
  'js/ui.js',
  'js/util.js',
  'js/views/common.js',
  'js/views/evening.js',
  'js/views/food.js',
  'js/views/habits.js',
  'js/views/health.js',
  'js/views/lifestyle.js',
  'js/views/mind.js',
  'js/views/morning.js',
  'js/views/myday.js',
  'js/views/more.js',
  'js/views/nutrition.js',
  'js/views/offtime.js',
  'js/views/photos.js',
  'js/views/planedit.js',
  'js/views/planfile.js',
  'js/views/programs.js',
  'js/views/progress.js',
  'js/views/quick.js',
  'js/views/reminders.js',
  'js/views/search.js',
  'js/views/review.js',
  'js/views/runs.js',
  'js/views/shopping.js',
  'js/views/today.js',
  'js/views/training.js',
  'manifest.webmanifest',
  'vendor/zxing.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Open Food Facts: immer direkt übers Netz
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
