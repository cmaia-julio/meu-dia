"use strict";
/* Guarda os arquivos do app no aparelho para abrir sem internet.
   Não guarda dados do Google: sincronização só com internet.
   v.154/v.178: a versão nova se instala e assume sozinha (skipWaiting +
   clients.claim); ela entra na próxima abertura do app, sem
   recarregar a página no meio do uso e sem tocar nos dados do
   aparelho (dados e pendentes do aparelho nunca são apagados aqui). */
const CACHE = "meu-dia-julio-v178";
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
    caches.open(CACHE).then(function (cache) { return cache.addAll(ARQUIVOS.map(function (u) { return new Request(u, { cache: "reload" }); })); })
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
  if (ev.request.method !== "GET") return;
  // Com internet, busca a versão nova sem cache HTTP e guarda;
  // sem internet, usa a guardada (ignorando o ?v= do arquivo).
  ev.respondWith(
    fetch(ev.request, { cache: "no-store" }).then(function (resposta) {
      if (resposta && resposta.ok) {
        const copia = resposta.clone();
        caches.open(CACHE).then(function (cache) { cache.put(ev.request, copia); });
      }
      return resposta;
    }).catch(function () {
      return caches.match(ev.request, { ignoreSearch: true });
    })
  );
});
