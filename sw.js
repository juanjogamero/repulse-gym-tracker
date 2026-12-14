importScripts('./media-cache.js');
const PREFIX='repulse-shell:'+self.registration.scope+':';
const CACHE=PREFIX+'v0.11.0-interface-r1';
const shell=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./styles.css','./core.js','./catalog.js','./storage.js','./app.js','./register.js','./exercise-media-a.js','./exercise-media-b.js','./exercise-media-c.js','./exercise-media-d.js','./exercise-media-e.js','./training.js','./exercise-media-f.js','./media-cache.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(shell.map(path=>new Request(path,{cache:'reload'})));for(let i=0;i<MEDIA_CACHE_PATHS.length;i+=24){await cache.addAll(MEDIA_CACHE_PATHS.slice(i,i+24).map(path=>new Request(path,{cache:'reload'})))}}).then(()=>self.skipWaiting())));
self.addEventListener('message',event=>{if(event.data?.type==='REPULSE_ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;if(event.request.mode==='navigate'){event.respondWith(caches.open(CACHE).then(async c=>await c.match('./index.html')||fetch(event.request)));return;}event.respondWith(caches.open(CACHE).then(async c=>await c.match(event.request)||fetch(event.request)));});
