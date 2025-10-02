const CACHE = "pos-shell-v1";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["/","/index.html"])));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  e.respondWith(
    caches.match(r).then(res => res || fetch(r).then(net => {
      const copy = net.clone();
      caches.open(CACHE).then(c => c.put(r, copy)).catch(()=>{});
      return net;
    }).catch(()=>res))
  );
});
