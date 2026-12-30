/* Kitchen app: shows the order notification (with a long vibration) even when the app is closed,
   brings the app forward on tap, and serves the page from cache when offline. */
const CACHE='kitchen-v30',LIB='/lib/supabase-js-2.45.4.js';
/* the page is saved for offline use when a new version installs; copies of older versions are removed */
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>Promise.all(['./',LIB].map(u=>c.add(u).catch(()=>{})))).catch(()=>{}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kitchen-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* every notification that arrives is confirmed to the server (so the admin knows the phone really gets them);
   a 'check' notification is shown quietly for a few seconds and then removed */
const SB='https://myvkbzurhxpqrmmrijmf.supabase.co',KEY='sb_publishable_XaEK7lClGru7h72ycM8SdA_6TcfaCUD';
async function ack(nonce){try{const s=await self.registration.pushManager.getSubscription();if(!s)return;
  await fetch(SB+'/rest/v1/rpc/push_ack',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({p_endpoint:s.endpoint,p_nonce:nonce||null})})}catch(_){}}
const tell=async m=>{for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage(m)};
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(_){d={title:'הזמנה חדשה למטבח',body:e.data&&e.data.text()}}
  const kind=d.kind||'order',title=d.title||'הזמנה חדשה למטבח';
  e.waitUntil((async()=>{
    if(kind==='check'){
      await self.registration.showNotification(title,{body:d.body||'',tag:'check',silent:true,icon:'icon-192.png',badge:'icon-192.png',lang:'he',dir:'rtl',data:{url:d.url||'./'}});
      await Promise.all([ack(d.nonce),tell({type:'check',nonce:d.nonce})]);
      await new Promise(r=>setTimeout(r,4000));
      for(const n of await self.registration.getNotifications({tag:'check'}))n.close();
      return}
    const order=kind==='order';
    await self.registration.showNotification(title,{body:d.body||'',tag:d.tag||kind,renotify:true,requireInteraction:order||kind==='offer'||kind==='remind',
      vibrate:order?[800,200,800,200,800,200,800,200,800,200,800,200,1500]:[500,150,500,150,900],icon:'icon-192.png',badge:'icon-192.png',lang:'he',dir:'rtl',data:{url:d.url||'./#kds',ticket:d.ticket}});
    await Promise.all([ack(),tell({type:order?'order':'note',ticket:order?d.ticket:null,kind})]);
  })())});
/* the browser may replace the registration by itself: register the new one in place of the old */
self.addEventListener('pushsubscriptionchange',e=>{e.waitUntil((async()=>{const old=e.oldSubscription;let ns=e.newSubscription;
  try{if(!ns){const key=old&&old.options&&old.options.applicationServerKey;if(!key)return;ns=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})}
    const j=ns.toJSON();await fetch(SB+'/rest/v1/rpc/push_resub',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({p_old:old?old.endpoint:'',p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth})})}catch(_){}})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./#kds',self.registration.scope).href;
  e.waitUntil((async()=>{const all=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of all)if(c.url.startsWith(self.registration.scope)){await c.focus();try{await c.navigate(url)}catch(_){}return}
    await self.clients.openWindow(url)})())});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  /* the shared code library has a fixed version: the saved copy is always the right one, also offline */
  if(u.pathname===LIB){e.respondWith(caches.match(r,{ignoreVary:true}).then(m=>m||fetch(r).then(res=>{if(res.ok&&!res.redirected){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c)).catch(()=>{})}return res})));return}
  if(!r.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&!res.redirected){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c)).catch(()=>{})}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))))});
