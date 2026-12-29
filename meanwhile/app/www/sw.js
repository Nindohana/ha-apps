// Notifications only: nothing is kept offline.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.title||'Meanwhile',{body:d.body||'',tag:d.tag||'mw',renotify:true,icon:'/icon-192.png',badge:'/badge.png',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(e.notification.data.url,self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{for(const c of l){try{await c.focus();c.postMessage({go:new URL(u).hash});return}catch{}}return self.clients.openWindow(u)}))});
