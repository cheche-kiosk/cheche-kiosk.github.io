/* Kiosk app shell: always try the network first so members see fresh prices and stock;
   fall back to the last saved copy only when offline. Supabase and other hosts are never cached. */
const C='kiosk-v15',LIB='/lib/supabase-js-2.45.4.js';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png','icon-512.png']).then(()=>c.add(LIB).catch(()=>{}))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kiosk-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url),home=u.pathname==='/'||u.pathname==='/index.html';
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/kitchen/')||u.pathname.startsWith('/admin/'))return; // the cooks app and the management app have their own workers
  /* the code library has a fixed version: the saved copy is always the right one, also offline */
  if(u.pathname===LIB){e.respondWith(caches.match(r,{ignoreVary:true}).then(m=>m||fetch(r).then(res=>{if(res.ok&&!res.redirected){const c=res.clone();caches.open(C).then(x=>x.put(r,c)).catch(()=>{})}return res})));return}
  /* only real pages of this site are kept (never a filter's or a hotspot's page), and only the shop page itself becomes the offline copy */
  e.respondWith(fetch(r).then(res=>{if(res.ok&&!res.redirected&&res.type==='basic'){const cp=res.clone(),key=r.mode==='navigate'&&home?'./':r;caches.open(C).then(c=>c.put(key,cp)).catch(()=>{})}return res})
    .catch(()=>caches.match(r.mode==='navigate'&&home?'./':r).then(m=>m||caches.match('./'))))});

/* "your food is ready" notification, also when the site is closed */
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'האוכל מוכן!',body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||'האוכל מוכן! 🍽️',{body:d.body||'',tag:d.tag||'ready',renotify:true,requireInteraction:true,
    vibrate:[400,150,400,150,800],icon:'icon-192.png',badge:'icon-192.png',lang:'he',dir:'rtl',data:{url:d.url||'/#shop'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'/#shop',self.location.origin).href;
  e.waitUntil((async()=>{for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))if(new URL(c.url).pathname==='/'){await c.focus();return}
    await self.clients.openWindow(url)})())});
