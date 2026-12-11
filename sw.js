const PREFIX='repulse-shell:'+self.registration.scope+':';
const CACHE=PREFIX+'v0.8';
const shell=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./styles.css','./core.js','./catalog.js','./storage.js','./app.js','./register.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell.map(path=>new Request(path,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;if(event.request.mode==='navigate'){event.respondWith(caches.open(CACHE).then(async c=>await c.match('./index.html')||fetch(event.request)));return;}event.respondWith(caches.open(CACHE).then(async c=>await c.match(event.request)||fetch(event.request)));});
