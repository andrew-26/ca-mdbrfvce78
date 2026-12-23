// Red primero: si hay conexión siempre carga la última versión publicada; sin conexión usa la copia guardada.
const C='carrera-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 // La página y sus .js/.css se piden siempre al servidor: GitHub Pages deja usar 10 minutos la copia del navegador
 const u=new URL(e.request.url),propio=u.origin===location.origin&&(e.request.mode==='navigate'||/\.(js|css|json)$/.test(u.pathname));
 e.respondWith(fetch(e.request,propio?{cache:'no-cache'}:undefined).then(r=>{if(r.status===200){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request)))});
