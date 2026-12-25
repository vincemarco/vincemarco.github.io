/* Fond de carte dont les noms suivent la langue de l'app (OpenFreeMap, données OpenStreetMap, sans clé). Chargé seulement si la langue le demande.
   window.cvStyle(langue, daltonien) : prépare le style. window.cvFond(style, options) : couche Leaflet. */
{const nom=l=>['coalesce',['get','name:'+l],['get','name:latin'],['get','name']];
// Même correction de couleurs que daltTile pour le mode daltonien
const pin=document.createElement('canvas').getContext('2d');
const cou=(s,f)=>{pin.fillStyle='#010203';pin.fillStyle=s;const c=pin.fillStyle;if(c==='#010203')return s;let r,v,b,a=1;if(c[0]==='#'){r=parseInt(c.slice(1,3),16);v=parseInt(c.slice(3,5),16);b=parseInt(c.slice(5,7),16)}else[r,v,b,a=1]=c.match(/[\d.]+/g).map(Number);return'rgba('+f(r,v,b).map(x=>Math.max(0,Math.min(255,Math.round(x)))).join()+','+a+')'};
const dal=(r,v,b)=>{if(v>r&&v>b){const V=v-Math.max(r,b);return dal2(r-.61*V,v-V,b-.24*V)}if(r>v&&r>b){const O=r-Math.max(v,b);return dal2(r,v+.1*O,b-.43*O)}return dal2(r,v,b)},dal2=(r,v,b)=>{const E=Math.min(v,b)-r;return E>0?[r-.81*E,v-.5*E,b+.38*E]:[r,v,b]};
const tout=(x,f)=>typeof x==='string'?(/^(#|rgb|hsl)/.test(x)||/^[a-z]+$/.test(x)&&x!=='zoom'&&x!=='get'?cou(x,f):x):Array.isArray(x)?x.map(y=>tout(y,f)):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,tout(v,f)])):x;
window.cvStyle=async(l,d)=>{const r=await fetch('https://tiles.openfreemap.org/styles/bright');if(!r.ok)throw Error('style');const s=await r.json();
s.layers=s.layers.filter(c=>c.source!=='ne2_shaded'&&!/^poi_r(7|20)$/.test(c.id)&&!/building-3d/.test(c.id));delete s.sources.ne2_shaded;
for(const c of s.layers){const t=c.layout&&c.layout['text-field'];if(t&&/name/.test(JSON.stringify(t)))c.layout['text-field']=nom(l);
if(d&&c.paint)for(const k in c.paint)if(/color/.test(k))c.paint[k]=tout(c.paint[k],dal)}
return s};
window.cvFond=(s,o)=>L.maplibreGL({style:s,pane:'tileP',padding:.1,fadeDuration:150,attributionControl:{customAttribution:o.attribution},...o})}
