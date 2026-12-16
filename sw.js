const V='plongee-v63';
const FILES=['./','index.html','eu.json','manifest.webmanifest','vendor/leaflet.js','vendor/leaflet.css','vendor/leaflet.markercluster.js','vendor/MarkerCluster.css','icons/icon-192.png','icons/icon-512.png','icons/favicon-64.png','fonts/overpass-latin-400-normal.woff2','fonts/overpass-latin-600-normal.woff2','fonts/overpass-latin-800-normal.woff2'];
const FRESH=/(\/|index\.html|eu\.json)$/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(e.request.mode==='navigate'||FRESH.test(u.pathname)){
// Réseau d'abord : la carte est toujours à jour en ligne, le cache sert hors ligne.
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(h=>h||caches.match('index.html'))));return}
e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(e.request);const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);return hit||net}))});
