/* Kiosk app shell: always try the network first so members see fresh prices and stock;
   fall back to the last saved copy only when offline. Supabase and other hosts are never cached. */
const C='kiosk-v6';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png','icon-512.png'])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kiosk-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/kitchen/')||u.pathname.startsWith('/admin/'))return; // the cooks app and the management app have their own workers
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r.mode==='navigate'?'./':r,cp))}return res})
    .catch(()=>caches.match(r.mode==='navigate'?'./':r).then(m=>m||caches.match('./'))))});
