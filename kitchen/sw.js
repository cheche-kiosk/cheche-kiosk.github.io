/* Kitchen app: shows the order notification (with a long vibration) even when the app is closed,
   brings the app forward on tap, and serves the page from cache when offline. */
const CACHE='kitchen-v14';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'הזמנה חדשה למטבח',body:e.data&&e.data.text()}}
  const title=d.title||'הזמנה חדשה למטבח';
  e.waitUntil((async()=>{
    await self.registration.showNotification(title,{body:d.body||'',tag:d.tag||'order',renotify:true,requireInteraction:true,
      vibrate:[800,200,800,200,800,200,800,200,800,200,800,200,1500],icon:'icon-192.png',badge:'icon-192.png',lang:'he',dir:'rtl',data:{url:d.url||'./#kds',ticket:d.ticket}});
    for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage({type:'order',ticket:d.ticket});
  })())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./#kds',self.registration.scope).href;
  e.waitUntil((async()=>{const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of all)if(c.url.startsWith(self.registration.scope)){await c.focus();c.postMessage({type:'order'});try{await c.navigate(url)}catch(_){}return}
    await self.clients.openWindow(url)})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||!r.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))))});
