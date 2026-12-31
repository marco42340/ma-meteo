/* Garde l'appli ouvrable sans réseau : réseau d'abord, copie locale sinon */
const C='ma-meteo-1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(k=>k.put(u.pathname,c)))}return r}).catch(async()=>(await caches.match(u.pathname))||Response.error()))});
