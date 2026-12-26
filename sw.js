const V='plongee-v241';
// Tuiles de carte déjà affichées : cache séparé, gardé d'une version à l'autre.
const TUILES='plongee-tuiles-1',TMAX=1200,TAGE=7*864e5;
const FILES=['./','index.html','eu.json','pays.json','manifest.webmanifest','vendor/leaflet.js','vendor/leaflet.css','vendor/leaflet.markercluster.js','vendor/MarkerCluster.css','icons/da-192.png','icons/da-512.png','icons/da-32.png','icons/da-16.png','icons/apple-touch-icon.png','fonts/overpass-latin-400-normal.woff2','fonts/overpass-latin-600-normal.woff2','fonts/overpass-latin-800-normal.woff2','fonts/overpass-latin-ext-400-normal.woff2','fonts/overpass-latin-ext-600-normal.woff2','fonts/overpass-latin-ext-800-normal.woff2'];
const FRESH=/(\/|index\.html|eu\.json|langues\/[\w-]+\.js)$/;
// Seulement OpenStreetMap, et seulement les tuiles affichées (pas de téléchargement en masse). Les conditions d'Esri excluent l'usage hors ligne.
// Fond vectoriel OpenFreeMap : cache à part, limité aux 400 derniers éléments affichés
const VECT='plongee-tuiles-vect-1',vect=u=>u.hostname==='tiles.openfreemap.org';
const isTile=u=>vect(u)||u.hostname==='tile.openstreetmap.org'||u.hostname.endsWith('.tile.openstreetmap.fr');
const after=(ms,v)=>new Promise(r=>setTimeout(()=>r(v),ms));

self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('plongee-v')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});

// Réseau d'abord : la carte est toujours à jour en ligne. Le cache sert hors ligne, ou après 4 s si le réseau est trop faible.
async function fresh(e,u){
  const c=await caches.open(V),key=u.origin+u.pathname;
  const hit=await c.match(key)||(e.request.mode==='navigate'?await c.match('index.html'):undefined);
  const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok)e.waitUntil(c.put(key,r.clone()));return r});
  if(!hit)return net;
  e.waitUntil(net.catch(()=>{}));
  return Promise.race([net.then(r=>r.status>=500?hit:r).catch(()=>hit),after(4000,hit)]);
}
async function fixe(e){
  const c=await caches.open(V),hit=await c.match(e.request);
  const net=fetch(e.request).then(r=>{if(r.ok)e.waitUntil(c.put(e.request,r.clone()));return r});
  if(!hit)return net;
  e.waitUntil(net.catch(()=>{}));return hit;
}
async function trim(c,n){const k=await c.keys();await Promise.all(k.slice(0,Math.max(0,k.length-n)).map(x=>c.delete(x)))}
async function tuile(e){
  const ve=vect(new URL(e.request.url)),c=await caches.open(ve?VECT:TUILES),url=e.request.url,hit=await c.match(url);
  if(hit&&Date.now()-hit.headers.get('x-date')<TAGE)return hit;
  const net=fetch(e.request).then(r=>{
    if(r.ok&&!/no-store|no-cache/.test(r.headers.get('cache-control')||''))
      e.waitUntil(r.clone().blob().then(b=>c.put(url,new Response(b,{headers:{'content-type':b.type,'x-date':Date.now()}}))).then(()=>Math.random()<.03?trim(c,ve?400:TMAX):0).catch(()=>{}));
    return r});
  if(!hit)return net;
  e.waitUntil(net.catch(()=>{}));
  return Promise.race([net.then(r=>r.ok?r:hit).catch(()=>hit),after(3000,hit)]);
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(isTile(u)){if(e.request.mode==='cors')e.respondWith(tuile(e));return}
  if(u.origin!==location.origin)return;
  // Son lu par morceaux (Safari) : directement par le réseau, une réponse entière du cache serait refusée
  if(e.request.headers.has('range'))return;
  e.respondWith(e.request.mode==='navigate'||FRESH.test(u.pathname)?fresh(e,u):fixe(e));
});
