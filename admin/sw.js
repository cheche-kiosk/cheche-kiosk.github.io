/* Management app: the page itself works offline (the data is kept on the device by the page); the server is never cached. */
const CACHE='mgr-v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('mgr-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||!r.url.startsWith(self.registration.scope))return;
  const key=r.mode==='navigate'?'./':r;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&!res.redirected){const c=res.clone();caches.open(CACHE).then(x=>x.put(key,c)).catch(()=>{})}return res}).catch(()=>caches.match(key).then(m=>m||caches.match('./'))))});
