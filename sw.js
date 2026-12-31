const CACHE='sahra-v25';
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','manifest.webmanifest','icon-192.png']).catch(()=>{})));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.protocol!=='http:'&&u.protocol!=='https:')return;
  if(u.hostname.indexOf('peerjs.com')>-1)return;
  if(u.origin!==location.origin&&u.hostname!=='unpkg.com'&&u.hostname!=='www.gstatic.com')return;
  e.respondWith(
    fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{});return res})
      .catch(()=>caches.match(r).then(m=>m||caches.match('./')))
  );
});

self.addEventListener('push',e=>{
  let d={};try{const j=e.data&&e.data.json();d=(j&&j.data)||j||{}}catch(x){}
  const T={msg:'رسالة جديدة',inv:'دعاك للعب 🎮',req:'طلب صداقة جديد'};
  e.waitUntil(self.registration.showNotification(d.n||'سهرة',{body:T[d.k]||'عندك إشعار جديد',icon:'icon-192.png',badge:'icon-192.png',tag:'sahra-'+(d.k||'x')+'-'+(d.from||''),renotify:true,data:{fid:d.from||'',k:d.k||''},dir:'rtl',lang:'ar'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const d=e.notification.data||{};
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const c=cs[0];
    if(c){c.postMessage({t:'open',fid:d.fid,k:d.k});return c.focus()}
    return self.clients.openWindow('./#n='+(d.fid||''));
  }));
});
