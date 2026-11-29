const BASE='/gta6features/';
const CACHE_PREFIX='leonida-files-';
const CACHE=CACHE_PREFIX+'v2';
const SHELL=[BASE,BASE+'index.html',BASE+'manifest.webmanifest',BASE+'icon.svg'];
const LIVE=new Set([BASE+'news.json',BASE+'feature-updates.json']);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  const url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE)||LIVE.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    // Refresh navigations from the network; only use the shell when offline.
    if(req.mode==='navigate'){
      try{
        const response=await fetch(req);
        if(response.ok&&SHELL.includes(url.pathname)){
          try{await cache.put(url.pathname,response.clone());}catch{}
        }
        return response;
      }catch{
        return await cache.match(url.pathname)||await cache.match(BASE)||Response.error();
      }
    }
    const cached=await cache.match(req);
    if(cached)return cached;
    const response=await fetch(req);
    if(response.ok&&req.cache!=='no-store'){
      try{await cache.put(req,response.clone());}catch{}
    }
    return response;
  })());
});
