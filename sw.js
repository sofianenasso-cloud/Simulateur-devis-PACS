const key='pacs-devis-v3-1';
const files=['./v3.css','./base.js','./app.js','./image.js','./qrcode.js','./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./assets/pacs.png','./assets/montserrat-400.woff','./assets/montserrat-700.woff'];
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pacs-devis-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||!files.some(f=>new URL(f,self.registration.scope).href===url.origin+url.pathname))return;
 e.respondWith((async()=>{
   const cache=await caches.open(key);
   const hit=await cache.match(url.origin+url.pathname); if(hit)return hit;
   try{
     const response=await fetch(e.request);
     if(response.ok){await cache.put(url.origin+url.pathname,response.clone());return response}
   }catch{}
   return await cache.match(url.origin+url.pathname)||Response.error();
 })());
});
