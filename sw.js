
const CACHE_NAME = "neko-mood-ai-v1";
const APP_SHELL = ["./","./index.html","./style.css","./main.js","./config.js","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png"];
self.addEventListener("install", e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(APP_SHELL))); });
self.addEventListener("activate", e=>{ e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch", e=>{
  e.respondWith(caches.match(e.request).then(cached=>{
    const fetchP = fetch(e.request).then(res=>{ if(e.request.method==="GET" && res && res.status===200){ const clone=res.clone(); caches.open(CACHE_NAME).then(c=>c.put(e.request, clone)); } return res; }).catch(()=>cached);
    return cached||fetchP;
  }));
});
