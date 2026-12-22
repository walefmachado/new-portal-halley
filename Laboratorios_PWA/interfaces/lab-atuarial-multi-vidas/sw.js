// Cache versionado e restrito à pasta deste laboratório.
const VERSION = "cb34f1a3fff170d8";
const PREFIX = 'halley-pwa:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const BASE = self.registration.scope;
const FILES = ["guia-pwa.html", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "multi-vida-doc.html", "multi-vidas-doc.html", "pwa.css", "pwa.js"];
const URLS = new Set(FILES.map(p => new URL(p,BASE).href));

self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // Não ativa uma atualização incompleta.
    await cache.addAll([...URLS].map(url=>new Request(url,{cache:'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if(event.data?.type==='HALLEY_UPDATE') self.skipWaiting();
  if(event.data?.type==='HALLEY_STATUS'&&event.ports[0]) event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const entries=await Promise.all([...URLS].map(u=>cache.match(u)));
    event.ports[0].postMessage({ready:entries.every(Boolean),version:VERSION});
  })());
});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET') return;
  const u=new URL(event.request.url);
  if(u.origin!==self.location.origin||!u.href.startsWith(BASE))return;
  u.search='';u.hash='';
  const key=u.href===BASE?new URL('index.html',BASE).href:u.href;
  if(!URLS.has(key)) return;
  event.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const cached=await c.match(key);
    if(cached)return cached;
    const fresh=await fetch(key);
    if(fresh.ok)await c.put(key,fresh.clone());
    return fresh;
  })());
});
