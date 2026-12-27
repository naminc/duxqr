/* global CACHE, ASSETS */
const known=new Set(ASSETS);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    for(let i=0;i<ASSETS.length;i+=16) await cache.addAll(ASSETS.slice(i,i+16));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(key=>key.startsWith('duxqr-')&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!known.has(url.pathname))return;
  // Next.js adds a cache-busting parameter to immutable static route payloads.
  const routePayload=url.pathname.endsWith('.txt')&&event.request.headers.get('RSC')==='1'
    &&[...url.searchParams.keys()].every(key=>key==='_rsc');
  if(url.search&&!routePayload)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(url.pathname);
    return cached??fetch(event.request);
  })());
});
