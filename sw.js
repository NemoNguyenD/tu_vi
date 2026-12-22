// Cache offline: mở lại tức thì, tự cập nhật khi đổi VERSION.
var VERSION = 'tuvi-v22';
var FILES = ['./', 'index.html', 'assets/app.css', 'assets/app.js', 'assets/am-lich.js', 'assets/an-sao.js', 'assets/sao-luu.js', 'assets/luan-giai.js', 'data/luan-giai/van-mau-web.json', 'assets/icon.svg', 'manifest.webmanifest',
  'data/laso-19012001.json', 'data/luan-giai-19012001.json', 'assets/thuat-ngu.js', 'assets/van-han.js', 'assets/ban-tin.js', 'data/luan-giai/van-han.json'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) {
    var net = fetch(e.request).then(function (res) { if (res.ok && new URL(e.request.url).origin === location.origin) { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, cp); }); } return res; }).catch(function () { return r; });
    return r || net;
  }));
});
