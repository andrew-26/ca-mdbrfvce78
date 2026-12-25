// Red primero: si hay conexión siempre carga la última versión publicada; sin conexión usa la copia guardada.
const C='carrera-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 // La página y sus .js/.css se piden siempre al servidor: GitHub Pages deja usar 10 minutos la copia del navegador
 const u=new URL(e.request.url),propio=u.origin===location.origin&&(e.request.mode==='navigate'||/\.(js|css|json)$/.test(u.pathname));
 // Imágenes y letras: sale al momento la copia guardada y se renueva por detrás para la próxima vez
 if(u.origin===location.origin&&/\/assets\/.+\.(png|jpe?g|webp|woff2)$/.test(u.pathname)){e.respondWith(caches.open(C).then(c=>c.match(e.request).then(h=>{const n=fetch(e.request).then(r=>{if(r.status===200)c.put(e.request,r.clone()).catch(()=>{});return r});if(h){e.waitUntil(n.catch(()=>{}));return h}return n})));return}
 // Al abrir la app el móvil puede tardar un instante en tener conexión: se reintenta antes de tirar de la copia guardada
 const pide=()=>fetch(e.request,propio?{cache:'no-cache'}:undefined);
 const red=e.request.mode==='navigate'?pide().catch(x=>self.navigator.onLine===false?Promise.reject(x):new Promise(s=>setTimeout(s,900)).then(pide)):pide();
 e.respondWith(red.then(r=>{if(r.status===200){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request)))});
