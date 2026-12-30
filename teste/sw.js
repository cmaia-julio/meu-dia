"use strict";
/* TESTE isolado: cache proprio, escopo so desta pasta (/meu-dia/teste/).
   Nao apaga cache do app principal; rede primeiro, cache so de reserva. */
const CACHE = "meu-dia-TESTE-v114";
self.addEventListener("install", function (ev) { self.skipWaiting(); });
self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(chaves
        .filter(c => c.indexOf("meu-dia-TESTE-") === 0 && c !== CACHE)
        .map(c => caches.delete(c)));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (ev) {
  const url = new URL(ev.request.url);
  if (url.origin !== self.location.origin) return; // Google: sempre rede
  if (url.pathname.indexOf("/meu-dia/teste/") === -1) return; // fora do teste: nao mexe
  ev.respondWith(
    fetch(ev.request).then(function (resposta) {
      const copia = resposta.clone();
      caches.open(CACHE).then(function (cache) { cache.put(ev.request, copia); });
      return resposta;
    }).catch(function () { return caches.match(ev.request); })
  );
});
