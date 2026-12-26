// Cache public static shell only. Never cache APIs, cookies, uploads, or authenticated HTML.
const CACHE='shagird-shell-v6';
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.add(new Request('/',{credentials:'omit',cache:'reload'}))}catch{}await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('shagird-shell-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(req.mode==='navigate'&&url.pathname==='/'&&!url.search){event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const res=await fetch(new Request('/',{credentials:'omit',cache:'no-cache'}));if(res.ok&&!res.redirected)await cache.put('/',res.clone());return res}catch{return await cache.match('/')||Response.error()}})());return}
 if(!url.pathname.startsWith('/_next/static/')&&url.pathname!=='/shagird-mark.svg'&&url.pathname!=='/manifest.webmanifest')return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok){await cache.put(req,res.clone());const keys=await cache.keys();for(const k of keys.filter(k=>new URL(k.url).pathname.startsWith('/_next/static/')).slice(0,Math.max(0,keys.length-75)))await cache.delete(k)}return res})());
});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async clients=>{const existing=clients.find(c=>new URL(c.url).origin===self.location.origin);if(existing)return existing.focus();return self.clients.openWindow('/')}))});
