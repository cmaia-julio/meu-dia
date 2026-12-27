"use strict";
/* Guarda os arquivos do app no aparelho para abrir sem internet.
   Não guarda dados do Google: sincronização só com internet e com o seu toque. */
const CACHE = "meu-dia-julio-v1";
const ARQUIVOS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function (ev) {
  ev.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ARQUIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (ev) {
  ev.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(chaves.filter(c => c !== CACHE).map(c => caches.delete(c)));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (ev) {
  const url = new URL(ev.request.url);
  // Google (login, planilhas, tarefas): sempre rede, nunca cache.
  if (url.hostname.indexOf("google") !== -1 || url.hostname.indexOf("googleapis") !== -1) return;
  ev.respondWith(
    caches.match(ev.request).then(function (guardado) {
      return guardado || fetch(ev.request);
    })
  );
});
