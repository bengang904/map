const CACHE_NAME='china-pmtiles-range-v2';

// Minimal empty glyphs response (silence 404 for uncovered unicode ranges)
const EMPTY_GLYPH_PBF=new Uint8Array([10,0]);

self.addEventListener('install',event=>{
 event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(
   keys.filter(k=>k.startsWith('china-pmtiles-range-')||k.startsWith('china-mbtiles-range-'))
    .map(k=>caches.delete(k))
  );
  await self.clients.claim();
 })());
});

self.addEventListener('message',event=>{
 if(event.data?.type==='CLEAR_CACHE'){
  event.waitUntil((async()=>{
   try{
    const ok=await caches.delete(CACHE_NAME);
    event.ports[0]?.postMessage({ok:true});
   }catch(e){
    event.ports[0]?.postMessage({ok:false,error:e.message});
   }
  })());
 }
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;

 const url=new URL(request.url);

 // Local font glyphs: missing file → empty 200 (no 404 spam)
 if(url.pathname.includes('/fonts/')&&url.pathname.endsWith('.pbf')){
  event.respondWith((async()=>{
   try{
    const res=await fetch(request);
    if(res.ok)return res;
   }catch(e){}
   return new Response(EMPTY_GLYPH_PBF,{
    status:200,
    headers:{
     'Content-Type':'application/x-protobuf',
     'Cache-Control':'public,max-age=31536000'
    }
   });
  })());
  return;
 }

 // IMPORTANT: do NOT intercept .pmtiles Range requests.
 // PMTiles JS manages its own range reads; SW caching caused blank tiles
 // until zoom back-and-forth forced a retry.
});
