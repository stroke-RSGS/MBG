const CACHE='mbg-r9-offline-v1';
const games=['mbg-simulator','kopdes-simulator','nyelip-tol-jakarta','sling-orbit','flow-lock','slipstream-dash','logistik-nusantara','petani-merdeka','warung-nusantara','bus-antarprovinsi','pulau-mandiri','mecha-arena'];
const paths=['./index.html','./index-v8.html','./index-v9.html','./tes-grafis-r9.html','./komunitas.html','./garage.html','./admin.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',...['mbg-sdk-r9.js','mbg-r9.js','platform-r9.js','three-fx-r9.js','three-r128-r9.min.js','expansion-r9.js','expansion-r9.css','community-r9.js','community-r9.css','admin-r9.js','garage-r9.js','ads-r9.js','ads-config-r9.js'].map(f=>'./shared/'+f),...games.flatMap(g=>['./games/'+g+'-r9.html','./games/'+g+'-r8.html']),...games.map(g=>'./thumbnails/'+g+'.png')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(paths)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('mbg-r9-offline-')||k.startsWith('mbg-r8-offline-')||k.startsWith('mbg-r4-offline-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/'))return;
 if(req.mode==='navigate'){e.respondWith(fetch(req).catch(async()=>{const c=await caches.open(CACHE);return (await c.match(req,{ignoreSearch:true}))||(await c.match('./index-v9.html'));}));return;}
 e.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}return res;})));
});
