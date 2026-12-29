const cacheName='saiko-static-v3'
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith('saiko-static-')&&k!==cacheName).map(k=>caches.delete(k)))
 await clients.claim()
})()))
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.add('/saiko.png'))))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return
 if(u.pathname==='/saiko.png'||/^\/assets\/[\w-]+-[\w-]{8}\.(js|css)$/.test(u.pathname)||/^\/(course-icons|icons)\/[\w-]+\.png$/.test(u.pathname)){
  e.respondWith((async()=>{
   const cache=await caches.open(cacheName).catch(()=>null)
   const hit=await cache?.match(r)
   if(hit)return hit
   const response=await fetch(r)
   if(cache&&response.ok&&!response.redirected&&/^(image\/png|text\/css|(text|application)\/javascript)/.test(response.headers.get('Content-Type')||'')){
    cache.put(r,response.clone()).catch(()=>{})
   }
   return response
  })())
 }
 else if(r.mode==='navigate')e.respondWith(fetch(r,{cache:'no-cache'}).catch(()=>new Response(
 '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="text-align:center;padding:12vh 18px;background:#10131f;color:white;font:18px Arial"><img src="/saiko.png" width="82"><h1>SAIKO EDU</h1><p>Internet aloqasi uzildi. Ulanishni tekshiring.</p><button style="padding:14px" onclick="location.reload()">Qayta urinish</button>',
 {headers:{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store'}})))
})
self.addEventListener('push',e=>{
 e.waitUntil(self.registration.showNotification('SAIKO EDU',{body:'Kabinetda yangi xabar bor.',icon:'/saiko.png',tag:'saiko-inbox'}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil(clients.openWindow('/student'))
})
