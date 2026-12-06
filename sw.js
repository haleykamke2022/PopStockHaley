/* PopStock service worker: prefer verified current app, never serve stale broken shell. */
const CACHE='cakepop-business-v13';
self.addEventListener('install',event=>{
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith('cakepop-')&&name!==CACHE).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  const url=new URL(request.url);
  const appNavigation=request.mode==='navigate'||/\/index\.html$/.test(url.pathname)||/\/PopStockHaley\/$/.test(url.pathname);
  if(!appNavigation)return;
  event.respondWith((async()=>{
    try{
      const response=await fetch(request,{cache:'no-store'});
      if(response.ok){
        const cache=await caches.open(CACHE);
        await cache.put(request,response.clone()).catch(()=>{});
      }
      return response;
    }catch(error){
      const cached=await caches.match(request,{cacheName:CACHE});
      if(cached)return cached;
      return new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PopStock offline</title><body style="font:16px system-ui;padding:24px"><h1>PopStock needs a connection</h1><p>Connect to the internet and reopen PopStock. Your saved records have not been erased. Do not uninstall or clear website data.</p></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8'},status:503});
    }
  })());
});
