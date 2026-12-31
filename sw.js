"use strict";
/* Guarda os arquivos do app no aparelho para abrir sem internet.
   Não guarda dados do Google: sincronização só com internet e com o seu toque. */
const CACHE = "meu-dia-julio-v128";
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
    /* v.128: SEM skipWaiting. A versão nova espera guardada e só entra
       quando o app é fechado e aberto de novo — nunca recarrega a página
       nem tira o Júlio da tela no meio do uso. */
    caches.open(CACHE).then(function (cache) { return cache.addAll(ARQUIVOS); })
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
  // Com internet, busca a versão nova e guarda; sem internet, usa a guardada.
  ev.respondWith(
    fetch(ev.request).then(function (resposta) {
      const copia = resposta.clone();
      caches.open(CACHE).then(function (cache) { cache.put(ev.request, copia); });
      return resposta;
    }).catch(function () {
      return caches.match(ev.request);
    })
  );
});
